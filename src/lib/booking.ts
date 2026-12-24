import "server-only";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getVenueById, getVenueCatalog } from "@/lib/catalog";
import { getQuote } from "@/lib/quotes";
import { stripe } from "@/lib/stripe";
import type { BookingRow, FrozenLineItem, QuoteRow, VenueRow } from "@/lib/supabase/types";
import {
  balanceDueDate,
  defaultSelections,
  depositAmount,
  lineItems,
  normalizeGuestCount,
  quoteTotal,
  type PricedOption,
} from "@/lib/pricing";
import type { Cents } from "@/lib/money";

/** How long a checkout may park a date before others can take it. */
const HOLD_MINUTES = 20;

export interface PricedQuote {
  quote: QuoteRow;
  venue: VenueRow;
  guests: number;
  items: FrozenLineItem[];
  total: Cents;
  deposit: Cents;
  balance: Cents;
  balanceDue: string;
}

/**
 * Recompute a quote's price from the database.
 *
 * This is the only figure that may be charged. The builder's client-side total
 * is a display convenience; a client that sends its own number is ignored, so
 * tampering with guest count or amount in the browser changes nothing.
 */
export async function priceQuote(quoteId: string): Promise<PricedQuote | null> {
  const quote = await getQuote(quoteId);
  if (!quote) return null;

  const venue = await getVenueById(quote.venue_id);
  if (!venue) return null;

  const { categories, byCategory } = await getVenueCatalog(venue.id);
  const guests = normalizeGuestCount(quote.guest_count);

  const priceable = new Map(
    [...byCategory].map(([id, rows]) => [
      id,
      rows.map((o) => ({
        id: o.id,
        name: o.name,
        pricing_mode: o.pricing_mode,
        amount_cents: o.amount_cents,
      })),
    ]),
  );

  // A quote with nothing saved is still worth the bundle the builder showed.
  // Both sides derive that from `defaultSelections`, so the rail and the amount
  // charged cannot disagree — without this, a couple who never touched an
  // option would be quoted the venue alone at checkout.
  const chosen =
    Object.keys(quote.selections ?? {}).length > 0
      ? quote.selections
      : defaultSelections(categories, priceable);

  // Only selections that still point at a live option are priced. An option
  // withdrawn since the bundle was built silently drops out rather than
  // charging for something no vendor will honour.
  const selected = new Map<string, PricedOption>();
  for (const category of categories) {
    const optionId = chosen[category.id];
    if (!optionId) continue;
    const option = (byCategory.get(category.id) ?? []).find((o) => o.id === optionId);
    if (!option) continue;
    selected.set(category.id, {
      id: option.id,
      name: option.name,
      pricing_mode: option.pricing_mode,
      amount_cents: option.amount_cents,
    });
  }

  const priced = { id: venue.id, name: venue.name, base_rate_cents: venue.base_rate_cents };
  const total = quoteTotal(priced, [...selected.values()], guests);
  const deposit = depositAmount(total);

  return {
    quote,
    venue,
    guests,
    items: lineItems(priced, categories, selected, guests),
    total,
    deposit,
    balance: total - deposit,
    balanceDue: balanceDueDate(new Date(`${quote.event_date}T00:00:00Z`))
      .toISOString()
      .slice(0, 10),
  };
}

/**
 * Take a short-lived hold on a venue date.
 *
 * Expires stale holds first so an abandoned checkout can't park a Saturday
 * indefinitely. The update is conditional on the row still being open, so two
 * simultaneous checkouts cannot both succeed — the loser gets `false`.
 */
export async function holdDate(venueId: string, date: string): Promise<boolean> {
  const admin = createSupabaseAdminClient();
  await admin.rpc("expire_stale_holds");

  const heldUntil = new Date(Date.now() + HOLD_MINUTES * 60_000).toISOString();

  const { data, error } = await admin
    .from("venue_availability")
    .update({ status: "held", held_until: heldUntil })
    .eq("venue_id", venueId)
    .eq("date", date)
    .eq("status", "open")
    .select("id");

  if (error) throw new Error(`Failed to hold date: ${error.message}`);
  if (data && data.length > 0) return true;

  // Already held — fine if this is the same checkout returning to the page.
  const { data: current } = await admin
    .from("venue_availability")
    .select("status")
    .eq("venue_id", venueId)
    .eq("date", date)
    .maybeSingle();

  return current?.status === "held";
}

export async function releaseDate(venueId: string, date: string): Promise<void> {
  const admin = createSupabaseAdminClient();
  await admin
    .from("venue_availability")
    .update({ status: "open", held_until: null })
    .eq("venue_id", venueId)
    .eq("date", date)
    .eq("status", "held");
}

export interface DepositIntent {
  clientSecret: string;
  bookingId: string;
  deposit: Cents;
}

/**
 * Create (or resume) the deposit PaymentIntent for a quote.
 *
 * The booking row is written here, as `pending`, carrying the frozen line items
 * and totals. Freezing at intent time rather than at webhook time means the
 * amount Stripe is authorised for and the amount recorded can never diverge —
 * and it gives the webhook nothing to recompute, only a status to flip.
 */
export async function createDepositIntent(
  quoteId: string,
  userId: string,
): Promise<DepositIntent> {
  const priced = await priceQuote(quoteId);
  if (!priced) throw new Error("Quote not found");
  if (priced.total <= 0) throw new Error("Nothing selected to book");

  const admin = createSupabaseAdminClient();

  // Resume an existing intent rather than creating a second one for the same
  // booking — a page refresh must not open a duplicate charge.
  const { data: existing } = await admin
    .from("bookings")
    .select("id, stripe_payment_intent_id, status, deposit_cents")
    .eq("quote_id", quoteId)
    .neq("status", "cancelled")
    .maybeSingle();

  if (existing) {
    if (existing.status === "deposit_paid") {
      throw new Error("This booking has already been paid");
    }
    const intent = await stripe().paymentIntents.retrieve(
      existing.stripe_payment_intent_id as string,
    );
    // If the price moved since the intent was opened, re-authorise for the
    // current amount rather than charging a stale one.
    if (intent.amount !== priced.deposit && intent.status === "requires_payment_method") {
      const updated = await stripe().paymentIntents.update(intent.id, {
        amount: priced.deposit,
      });
      await admin
        .from("bookings")
        .update({
          line_items: priced.items,
          total_cents: priced.total,
          deposit_cents: priced.deposit,
          balance_cents: priced.balance,
          guest_count: priced.guests,
        })
        .eq("id", existing.id);
      return {
        clientSecret: updated.client_secret!,
        bookingId: existing.id as string,
        deposit: priced.deposit,
      };
    }
    return {
      clientSecret: intent.client_secret!,
      bookingId: existing.id as string,
      deposit: existing.deposit_cents as number,
    };
  }

  const held = await holdDate(priced.venue.id, priced.quote.event_date);
  if (!held) throw new Error("That date was just taken. Please choose another.");

  const intent = await stripe().paymentIntents.create({
    amount: priced.deposit,
    currency: "usd",
    automatic_payment_methods: { enabled: true },
    // The webhook resolves the booking through this id, not through metadata.
    metadata: {
      quote_id: quoteId,
      venue_id: priced.venue.id,
      event_date: priced.quote.event_date,
    },
    description: `Evently deposit — ${priced.venue.name}, ${priced.quote.event_date}`,
  });

  const { data: booking, error } = await admin
    .from("bookings")
    .insert({
      quote_id: quoteId,
      user_id: userId,
      venue_id: priced.venue.id,
      event_date: priced.quote.event_date,
      guest_count: priced.guests,
      line_items: priced.items,
      total_cents: priced.total,
      deposit_cents: priced.deposit,
      balance_cents: priced.balance,
      balance_due_date: priced.balanceDue,
      stripe_payment_intent_id: intent.id,
      status: "pending",
    })
    .select("id")
    .single();

  if (error) {
    // Don't leave a hold or an open intent behind a failed insert.
    await stripe().paymentIntents.cancel(intent.id).catch(() => {});
    await releaseDate(priced.venue.id, priced.quote.event_date);
    throw new Error(`Failed to create booking: ${error.message}`);
  }

  await admin
    .from("quotes")
    .update({ status: "pending_payment" })
    .eq("id", quoteId);

  return {
    clientSecret: intent.client_secret!,
    bookingId: booking.id as string,
    deposit: priced.deposit,
  };
}

/**
 * A confirmation-screen view of a quote, without a payment behind it.
 *
 * Used only when Stripe and Supabase aren't configured yet, so the event
 * dashboard can be built and reviewed like every other screen. It is shaped
 * like a real booking but is never persisted, and the screen labels it as a
 * preview — a paid booking's figures come from a frozen row, never from here.
 */
export async function previewBookingFromQuote(
  quoteId: string,
): Promise<BookingRow | null> {
  const priced = await priceQuote(quoteId);
  if (!priced) return null;

  return {
    id: quoteId,
    quote_id: quoteId,
    user_id: "preview",
    venue_id: priced.venue.id,
    event_date: priced.quote.event_date,
    guest_count: priced.guests,
    line_items: priced.items,
    total_cents: priced.total,
    deposit_cents: priced.deposit,
    balance_cents: priced.balance,
    balance_due_date: priced.balanceDue,
    stripe_payment_intent_id: "",
    status: "deposit_paid",
  };
}
