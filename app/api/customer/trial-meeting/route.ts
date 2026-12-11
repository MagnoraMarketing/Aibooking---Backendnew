import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCustomerAdmin } from "@/lib/auth";
import { getAdminClient } from "@/lib/database/admin";
import { readJsonBody, withErrorHandling } from "@/lib/security";
import { bookTrialMeeting, isAwaitingTrialMeeting, listTrialMeetingSlots } from "@/lib/billing/trial-meeting";
import { getTrialMinutes } from "@/lib/settings/platform";
import { ApiError } from "@/types/errors";
import type { Customer, Subscription } from "@/types/database";

// The dashboard's "book an intro meeting to unlock your free talk time"
// step (components/dashboard/trial-meeting-banner.tsx). See
// lib/billing/trial-meeting.ts for the flow.
export const dynamic = "force-dynamic";

async function loadCustomer(customerId: string) {
  const supabase = getAdminClient();
  const [{ data: customer }, { data: subscription }] = await Promise.all([
    supabase.from("customers").select("*").eq("id", customerId).single<Customer>(),
    supabase
      .from("subscriptions")
      .select("status")
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle<Pick<Subscription, "status">>(),
  ]);
  if (!customer) throw ApiError.notFound("Customer not found");
  const awaiting = await isAwaitingTrialMeeting({
    customerId,
    customerCreatedAt: customer.created_at,
    subscriptionStatus: subscription?.status ?? null,
    widgetLaunchPaidAt: customer.widget_launch_paid_at,
    customerType: customer.customer_type,
    isPlatformOwned: customer.is_platform_owned,
  });
  return { customer, awaiting };
}

export const GET = withErrorHandling(async () => {
  const ctx = await requireCustomerAdmin();
  const { awaiting } = await loadCustomer(ctx.profile.customer_id!);
  if (!awaiting) return NextResponse.json({ awaiting: false, slots: [], trialMinutes: 0 });
  const [slots, trialMinutes] = await Promise.all([listTrialMeetingSlots(), getTrialMinutes()]);
  return NextResponse.json({ awaiting: true, slots, trialMinutes });
});

const bookSchema = z.object({ start: z.string().datetime({ offset: true }) });

export const POST = withErrorHandling(async (request) => {
  const ctx = await requireCustomerAdmin();
  const body = await readJsonBody(request, bookSchema);
  const { customer, awaiting } = await loadCustomer(ctx.profile.customer_id!);
  if (!awaiting) throw ApiError.badRequest("Din gratis taletid er allerede låst op.");
  const email = ctx.email ?? customer.email;
  if (!email) throw ApiError.badRequest("Vi mangler din e-mailadresse.");
  const result = await bookTrialMeeting({
    customerId: customer.id,
    start: body.start,
    name: ctx.profile.full_name || customer.name,
    email,
    company: customer.name,
  });
  return NextResponse.json(result, { status: 201 });
});
