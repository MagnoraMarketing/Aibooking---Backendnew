import type { CustomerType } from "@/types/database";

export const TRIAL_DAYS = 7;

// New customers get a small free trial — TRIAL_MINUTES of usable minutes
// (voice and widget draw from the same shared credit pool, see
// lib/credits/ledger.ts), good for TRIAL_DAYS — so they can set an agent up
// and try it live before deciding to subscribe. Either limit running out
// ends the trial: 7 days pass, or the 10 minutes are used, whichever comes
// first (see hasEmbedCodeAccess below).
//
// TRIAL_MINUTES is the default only: the master admin sets the actual number
// under Indstillinger (getTrialMinutes in lib/settings/platform.ts).
export const TRIAL_MINUTES = 10;
export const TRIAL_SECONDS = TRIAL_MINUTES * 60;

export function isWithinTrial(customerCreatedAt: string): boolean {
  const createdAt = new Date(customerCreatedAt).getTime();
  return Date.now() - createdAt < TRIAL_DAYS * 24 * 60 * 60 * 1000;
}

export function trialDaysRemaining(customerCreatedAt: string): number {
  const createdAt = new Date(customerCreatedAt).getTime();
  const remainingMs = TRIAL_DAYS * 24 * 60 * 60 * 1000 - (Date.now() - createdAt);
  return Math.max(0, Math.ceil(remainingMs / (24 * 60 * 60 * 1000)));
}

const ACTIVE_SUBSCRIPTION_STATUSES = ["active", "trialing"];

// Generating the embed code (the "go live on a real website" step) requires
// a paid subscription in good standing, a paid Voice Widget launch offer, or
// still being inside the free trial window with trial minutes left. Building
// and testing an agent stays free indefinitely; only publishing it is gated.
// Once the trial window or its minutes run out, the only way back in is
// paying — a leftover balance from some other source (e.g. a manual credit)
// does NOT substitute for that on its own, unlike the trial-era version of
// this check. The Inbound page's "30 dage til 499 kr" intro offer
// (app/api/billing/intro-offer) is a real paid subscription, so it already
// satisfies this via subscriptionStatus — no separate bypass needed.
//
// The wizard's closing payment step (lib/billing/widget-launch.ts) is a
// one-off purchase of 150 minutes rather than a subscription, so it leaves
// nothing in `subscriptions` to check: widgetLaunchPaidAt is how that
// purchase keeps the embed code unlocked once the minutes are spent. The
// minutes still run out like any others — this only governs whether the
// snippet is visible, not whether calls can be made.
export function hasEmbedCodeAccess(params: {
  customerCreatedAt: string;
  subscriptionStatus: string | null | undefined;
  balanceSeconds: number;
  widgetLaunchPaidAt?: string | null;
  customerType?: CustomerType | null;
  trialAwaitingMeeting?: boolean;
}): boolean {
  return getBillingStatus(params) !== "expired";
}

export type BillingStatus = "paid" | "trial" | "expired" | "partner";

// The client portal's green/orange/red indicator (spec: grøn for betalt
// pakke, orange for prøveperiode, rød hvis betaling mangler). Same inputs
// and precedence as hasEmbedCodeAccess above, just split into states
// instead of collapsed to a boolean. Samarbejde (partnership) customers are
// never billed, so they get their own "partner" state and never expire.
export function getBillingStatus(params: {
  customerCreatedAt: string;
  subscriptionStatus: string | null | undefined;
  balanceSeconds: number;
  widgetLaunchPaidAt?: string | null;
  customerType?: CustomerType | null;
  // Inside the 7 days, before the intro meeting that unlocks the free talk
  // time is booked (lib/billing/trial-meeting.ts): still the trial, just
  // without minutes yet.
  trialAwaitingMeeting?: boolean;
}): BillingStatus {
  if (params.customerType === "samarbejde") return "partner";
  if (params.subscriptionStatus && ACTIVE_SUBSCRIPTION_STATUSES.includes(params.subscriptionStatus)) {
    return "paid";
  }
  if (params.widgetLaunchPaidAt) return "paid";
  if (isWithinTrial(params.customerCreatedAt) && (params.balanceSeconds > 0 || params.trialAwaitingMeeting)) return "trial";
  return "expired";
}
