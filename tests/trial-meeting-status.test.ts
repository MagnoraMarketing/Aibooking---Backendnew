import { describe, expect, it } from "vitest";
import { getBillingStatus } from "@/lib/billing/trial";

const justCreated = new Date().toISOString();
const longAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

describe("trial before the intro meeting", () => {
  it("is still the trial while the free minutes wait for the meeting", () => {
    expect(
      getBillingStatus({ customerCreatedAt: justCreated, subscriptionStatus: null, balanceSeconds: 0, trialAwaitingMeeting: true })
    ).toBe("trial");
  });

  it("has ended once the 7 days are over, meeting or not", () => {
    expect(
      getBillingStatus({ customerCreatedAt: longAgo, subscriptionStatus: null, balanceSeconds: 0, trialAwaitingMeeting: true })
    ).toBe("expired");
  });

  it("is still expired without minutes when no meeting is pending", () => {
    expect(getBillingStatus({ customerCreatedAt: justCreated, subscriptionStatus: null, balanceSeconds: 0 })).toBe("expired");
  });
});
