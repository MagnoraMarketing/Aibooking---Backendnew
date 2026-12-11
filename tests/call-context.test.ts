import { describe, expect, it } from "vitest";
import { buildCallContext, dateAndLanguageLine, normalizeCallLanguage, upcomingDays } from "@/lib/widgets/call-context";

// Friday 11 December 2026, 23:30 in Copenhagen (22:30 UTC).
const NOW = new Date("2026-12-11T22:30:00.000Z");

describe("call context", () => {
  it("normalizes page and browser language tags", () => {
    expect(normalizeCallLanguage("da-DK")).toBe("da");
    expect(normalizeCallLanguage("en_US")).toBe("en");
    expect(normalizeCallLanguage("PT")).toBe("pt");
    expect(normalizeCallLanguage("sv-SE")).toBeNull();
    expect(normalizeCallLanguage(undefined)).toBeNull();
  });

  it("gives today's Copenhagen date with weekday, not UTC's", () => {
    const { variableValues } = buildCallContext("da", NOW);
    expect(variableValues.today).toBe("fredag den 11. december 2026");
    expect(variableValues.today_iso).toBe("2026-12-11");
    expect(variableValues.now_time).toBe("23:30");
  });

  it("lists the week ahead so a named weekday maps to a real date", () => {
    const days = upcomingDays(NOW, "da");
    expect(days.startsWith("lørdag 12. december = 2026-12-12")).toBe(true);
    expect(days).toContain("mandag 14. december = 2026-12-14");
    expect(days.split("; ")).toHaveLength(7);
  });

  it("follows the page language for the date, greeting and transcriber", () => {
    const context = buildCallContext("en", NOW);
    expect(context.variableValues.today).toContain("Friday");
    expect(context.greeting).toContain("AI assistant");
    expect(context.transcriberLanguage).toBe("en");
  });

  it("keeps Danish strictly Danish", () => {
    expect(buildCallContext("da", NOW).variableValues.language_instruction).toMatch(/dansk/);
    expect(dateAndLanguageLine("da", NOW)).toContain("I dag er fredag den 11. december 2026");
  });
});
