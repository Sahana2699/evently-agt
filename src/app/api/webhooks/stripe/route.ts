import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { serverEnv } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * Stripe webhook — the authority on whether a booking is paid.
 *
 * The browser redirect after payment is a convenience; a couple who closes the
 * tab the instant their card clears must still end up with a confirmed booking.
 * So confirmation happens here and only here.
 *
 * Everything is keyed on the PaymentIntent id, which carries a unique index on
 * `bookings`. Stripe retries deliveries and can send the same event more than
 * once; each handler below is written so a repeat delivery is a no-op.
 */

export async function POST(request: NextRequest) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  // Signature verification needs the exact bytes Stripe signed, so the body is
  // read as text before any parsing.
  const payload = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(
      payload,
      signature,
      serverEnv().STRIPE_WEBHOOK_SECRET,
    );
  } catch (error) {
    // An unverifiable payload is not from Stripe. Reject without touching data.
    const message = error instanceof Error ? error.message : "unknown";
    return NextResponse.json(
      { error: `Signature verification failed: ${message}` },
      { status: 400 },
    );
  }

  try {
    switch (event.type) {
      case "payment_intent.succeeded":
        await confirmBooking(event.data.object);
        break;
      case "payment_intent.payment_failed":
      case "payment_intent.canceled":
        await releaseBooking(event.data.object);
        break;
      default:
        // Unhandled event types are acknowledged, not retried.
        break;
    }
  } catch (error) {
    // A 500 tells Stripe to retry, which is what we want for a transient
    // database failure — the idempotent handlers make the retry safe.
    const message = error instanceof Error ? error.message : "unknown";
    console.error(`[stripe-webhook] ${event.type} failed: ${message}`);
    return NextResponse.json({ error: message }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}

/**
 * Mark the booking paid, convert the quote, and take the date off the market.
 *
 * The booking row and its frozen line items were written when the PaymentIntent
 * was created, so nothing is recomputed here — the amount Stripe captured and
 * the amount on record cannot diverge.
 */
async function confirmBooking(intent: Stripe.PaymentIntent): Promise<void> {
  const admin = createSupabaseAdminClient();

  const { data: booking, error } = await admin
    .from("bookings")
    .select("id, quote_id, venue_id, event_date, status, deposit_cents")
    .eq("stripe_payment_intent_id", intent.id)
    .maybeSingle();

  if (error) throw new Error(`Booking lookup failed: ${error.message}`);
  if (!booking) {
    // A payment with no booking row means the intent was created outside this
    // flow. Recording it silently would be worse than surfacing it.
    throw new Error(`No booking for payment intent ${intent.id}`);
  }

  // Second delivery of an event already applied.
  if (booking.status === "deposit_paid") return;

  if (intent.amount_received < (booking.deposit_cents as number)) {
    throw new Error(
      `Underpaid deposit on ${intent.id}: received ${intent.amount_received}, expected ${booking.deposit_cents}`,
    );
  }

  const { error: bookingError } = await admin
    .from("bookings")
    .update({ status: "deposit_paid" })
    .eq("id", booking.id)
    .eq("status", "pending");

  if (bookingError) {
    throw new Error(`Failed to confirm booking: ${bookingError.message}`);
  }

  const { error: availabilityError } = await admin
    .from("venue_availability")
    .update({ status: "booked", held_until: null })
    .eq("venue_id", booking.venue_id)
    .eq("date", booking.event_date);

  if (availabilityError) {
    throw new Error(`Failed to mark date booked: ${availabilityError.message}`);
  }

  const { error: quoteError } = await admin
    .from("quotes")
    .update({ status: "converted" })
    .eq("id", booking.quote_id);

  if (quoteError) {
    throw new Error(`Failed to convert quote: ${quoteError.message}`);
  }
}

/** Give the date back when a payment fails or is abandoned. */
async function releaseBooking(intent: Stripe.PaymentIntent): Promise<void> {
  const admin = createSupabaseAdminClient();

  const { data: booking } = await admin
    .from("bookings")
    .select("id, quote_id, venue_id, event_date, status")
    .eq("stripe_payment_intent_id", intent.id)
    .maybeSingle();

  if (!booking) return;
  // Never unwind a booking that has already been paid.
  if (booking.status !== "pending") return;

  await admin.from("bookings").update({ status: "cancelled" }).eq("id", booking.id);

  await admin
    .from("venue_availability")
    .update({ status: "open", held_until: null })
    .eq("venue_id", booking.venue_id)
    .eq("date", booking.event_date)
    .eq("status", "held");

  await admin.from("quotes").update({ status: "draft" }).eq("id", booking.quote_id);
}
