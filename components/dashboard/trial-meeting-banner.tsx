"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "@/components/i18n/language-provider";

// Shown across the dashboard while a customer is inside the free 7 days but
// hasn't unlocked the free talk time yet: building and testing is free, and
// booking a short intro meeting about 7 days out (the end of the trial)
// grants the minutes on the spot. See lib/billing/trial-meeting.ts.
const INTL: Record<string, string> = { da: "da-DK", en: "en-GB", es: "es-ES", fr: "fr-FR", pt: "pt-PT", de: "de-DE" };
const ZONE = "Europe/Copenhagen";

export function TrialMeetingBanner({ trialMinutes }: { trialMinutes: number }) {
  const { t, locale } = useTranslation();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [slots, setSlots] = useState<string[] | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!open || slots) return;
    fetch("/api/customer/trial-meeting")
      .then((res) => res.json())
      .then((data: { slots?: string[] }) => setSlots(Array.isArray(data.slots) ? data.slots : []))
      .catch(() => setSlots([]));
  }, [open, slots]);

  const days = useMemo(() => {
    const intl = INTL[locale] ?? "da-DK";
    const groups = new Map<string, { label: string; times: { iso: string; label: string }[] }>();
    for (const iso of slots ?? []) {
      const date = new Date(iso);
      const key = new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(date);
      const label = new Intl.DateTimeFormat(intl, { timeZone: ZONE, weekday: "long", day: "numeric", month: "long" }).format(date);
      const time = new Intl.DateTimeFormat(intl, { timeZone: ZONE, hour: "2-digit", minute: "2-digit" }).format(date);
      if (!groups.has(key)) groups.set(key, { label, times: [] });
      groups.get(key)!.times.push({ iso, label: time });
    }
    return [...groups.values()];
  }, [slots, locale]);

  async function book() {
    if (!chosen) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/customer/trial-meeting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ start: chosen }),
      });
      if (!res.ok) throw new Error();
      setDone(true);
      router.refresh();
    } catch {
      setError(t("dashboardShell.trialMeeting.error"));
      setSlots(null);
      setChosen(null);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="border-b border-emerald-200 bg-emerald-50">
        <p className="mx-auto max-w-7xl px-4 py-3 text-sm font-medium text-emerald-900 sm:px-6">
          {t("dashboardShell.trialMeeting.done", { minutes: trialMinutes })}
        </p>
      </div>
    );
  }

  return (
    <div className="border-b border-brand-200 bg-gradient-to-r from-brand-50 to-amber-50">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold text-slate-900">{t("dashboardShell.trialMeeting.title")}</p>
            <p className="mt-0.5 text-xs text-slate-700">{t("dashboardShell.trialMeeting.body", { minutes: trialMinutes })}</p>
          </div>
          {!open ? (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="shrink-0 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
            >
              {t("dashboardShell.trialMeeting.cta")}
            </button>
          ) : null}
        </div>

        {open ? (
          <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-sm font-semibold text-slate-900">{t("dashboardShell.trialMeeting.pick")}</p>
            {slots === null ? (
              <p className="mt-3 text-sm text-slate-500">…</p>
            ) : days.length === 0 ? (
              <p className="mt-3 text-sm text-slate-600">{t("dashboardShell.trialMeeting.none")}</p>
            ) : (
              <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {days.map((day) => (
                  <div key={day.label}>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{day.label}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {day.times.map((time) => (
                        <button
                          key={time.iso}
                          type="button"
                          onClick={() => setChosen(time.iso)}
                          className={`rounded-lg border px-3 py-1.5 text-sm ${
                            chosen === time.iso
                              ? "border-brand-600 bg-brand-600 text-white"
                              : "border-slate-200 text-slate-700 hover:border-brand-300"
                          }`}
                        >
                          {time.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
            {days.length > 0 ? (
              <button
                type="button"
                disabled={!chosen || busy}
                onClick={book}
                className="mt-4 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
              >
                {t("dashboardShell.trialMeeting.confirm")}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
