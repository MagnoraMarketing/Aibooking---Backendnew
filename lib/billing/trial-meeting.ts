import "server-only";
import { getAdminClient } from "@/lib/database/admin";
import { createCalcomBooking, fetchCalcomAvailability, fetchCalcomEventTypes } from "@/lib/calendar/calcom";
import { grantCredits } from "@/lib/credits/ledger";
import { getTrialMinutes, trialGrantDescription } from "@/lib/settings/platform";
import { isWithinTrial } from "./trial";
import { ApiError } from "@/types/errors";
import type { CustomerType } from "@/types/database";

// The free trial, as sold: anyone can create an account and build and test
// for 7 days, free and without obligation. The free talk time, though, is
// unlocked by booking a short intro meeting with us about 7 days out — the
// end of the trial. The customer has the week to play with it, and the
// meeting becomes a follow-up on something they have already tried.
//
// Nothing extra is stored: the trial minutes are granted the moment the
// meeting is booked, and that ledger row (trialGrantDescription) is what
// "has booked" means. The meeting itself lives in AIbooking's own Cal.com
// (CALCOM_API_KEY / CALCOM_EVENT_TYPE_ID, the same account the website
// widget books into, see lib/calendar/platform-calcom.ts).

export const TRIAL_MEETING_TIME_ZONE = "Europe/Copenhagen";
// "About 7 days out": the window the customer can pick a time in.
export const TRIAL_MEETING_FIRST_DAY = 6;
export const TRIAL_MEETING_LAST_DAY = 9;
const MAX_SLOTS = 60;

async function platformMeetingCalendar(): Promise<{ apiKey: string; eventTypeId: number } | null> {
  const apiKey = process.env.CALCOM_API_KEY?.trim();
  if (!apiKey) return null;
  const configured = Number(process.env.CALCOM_EVENT_TYPE_ID?.trim());
  if (Number.isInteger(configured) && configured > 0) return { apiKey, eventTypeId: configured };
  try {
    const [first] = await fetchCalcomEventTypes(apiKey);
    return first ? { apiKey, eventTypeId: first.id } : null;
  } catch (err) {
    console.error("Trial meeting: could not list Cal.com event types:", err);
    return null;
  }
}

export async function hasTrialCreditGrant(customerId: string): Promise<boolean> {
  const supabase = getAdminClient();
  const { data, error } = await supabase
    .from("credit_transactions")
    .select("id")
    .eq("customer_id", customerId)
    .eq("type", "subscription_credit")
    .like("description", "Gratis prøveperiode:%")
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`Failed to read trial grant: ${error.message}`);
  return Boolean(data);
}

// A customer still inside the 7 days who hasn't been given the free talk
// time yet, and isn't on anything that already pays for minutes.
export async function isAwaitingTrialMeeting(params: {
  customerId: string;
  customerCreatedAt: string;
  subscriptionStatus: string | null | undefined;
  widgetLaunchPaidAt?: string | null;
  customerType?: CustomerType | null;
  isPlatformOwned?: boolean | null;
}): Promise<boolean> {
  if (params.isPlatformOwned || params.customerType === "samarbejde") return false;
  if (params.widgetLaunchPaidAt) return false;
  if (params.subscriptionStatus === "active" || params.subscriptionStatus === "trialing") return false;
  if (!isWithinTrial(params.customerCreatedAt)) return false;
  if ((await getTrialMinutes()) <= 0) return false;
  return !(await hasTrialCreditGrant(params.customerId));
}

export async function listTrialMeetingSlots(now: Date = new Date()): Promise<string[]> {
  const calendar = await platformMeetingCalendar();
  if (!calendar) return [];
  const day = 24 * 60 * 60 * 1000;
  const slots = await fetchCalcomAvailability({
    apiKey: calendar.apiKey,
    eventTypeId: calendar.eventTypeId,
    startTime: new Date(now.getTime() + TRIAL_MEETING_FIRST_DAY * day).toISOString(),
    endTime: new Date(now.getTime() + (TRIAL_MEETING_LAST_DAY + 1) * day).toISOString(),
    timezone: TRIAL_MEETING_TIME_ZONE,
  });
  return slots.map((slot) => slot.time).slice(0, MAX_SLOTS);
}

export async function bookTrialMeeting(params: {
  customerId: string;
  start: string;
  name: string;
  email: string;
  company?: string | null;
}): Promise<{ start: string; trialMinutes: number }> {
  const calendar = await platformMeetingCalendar();
  if (!calendar) throw ApiError.badRequest("Mødebooking er ikke sat op endnu. Kontakt os, så åbner vi for din taletid.");

  // Only a time we offered: something in the window, on the minute.
  const offered = await listTrialMeetingSlots();
  const wanted = new Date(params.start).getTime();
  if (!offered.some((slot) => new Date(slot).getTime() === wanted)) {
    throw ApiError.badRequest("Tidspunktet er ikke ledigt længere. Vælg et andet.");
  }

  await createCalcomBooking({
    apiKey: calendar.apiKey,
    eventTypeId: calendar.eventTypeId,
    start: params.start,
    timezone: TRIAL_MEETING_TIME_ZONE,
    name: params.name,
    email: params.email,
    notes: `Intro- og opfølgningsmøde efter 7 dages gratis prøveperiode${params.company ? ` · ${params.company}` : ""}.`,
  });

  const trialMinutes = await getTrialMinutes();
  if (trialMinutes > 0 && !(await hasTrialCreditGrant(params.customerId))) {
    await grantCredits({
      customerId: params.customerId,
      seconds: trialMinutes * 60,
      description: trialGrantDescription(trialMinutes),
    });
  }
  return { start: params.start, trialMinutes };
}
