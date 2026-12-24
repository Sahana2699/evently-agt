import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { Kicker, LineDot, NmInset, NmSurface } from "@/components/ui";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVenueById } from "@/lib/catalog";
import { previewBookingFromQuote } from "@/lib/booking";
import { isSupabaseAdminConfigured, isUsingFixtures } from "@/lib/config";
import { formatMoney } from "@/lib/money";
import type { BookingRow, FrozenLineItem } from "@/lib/supabase/types";

export const metadata = { title: "Your event — Evently" };

function formatEventDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const weekday = date.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
  const month = date.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
  return `${weekday}, ${month} ${d} ${y}`;
}

/**
 * The event dashboard.
 *
 * Every figure here comes from the booking's frozen snapshot, never from the
 * live catalog: a couple who paid $34,400 must keep seeing $34,400 after the
 * venue raises its rates.
 *
 * Without Supabase there are no bookings, so the screen renders a clearly
 * labelled preview built from the quote. That keeps the layout reviewable
 * without inventing a payment that never happened.
 */
export default async function EventPage({ params }: PageProps<"/events/[bookingId]">) {
  const { bookingId } = await params;
  const isPreview = !isSupabaseAdminConfigured();

  let booking: BookingRow | null = null;

  if (isPreview) {
    booking = await previewBookingFromQuote(bookingId);
  } else {
    const supabase = await createSupabaseServerClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      redirect(`/auth/login?next=${encodeURIComponent(`/events/${bookingId}`)}`);
    }

    // Read through the user's own session, so row level security — not this
    // handler — is what enforces ownership.
    const { data, error } = await supabase
      .from("bookings")
      .select(
        "id, quote_id, user_id, venue_id, event_date, guest_count, line_items, total_cents, deposit_cents, balance_cents, balance_due_date, stripe_payment_intent_id, status",
      )
      .eq("id", bookingId)
      .maybeSingle();

    if (error) throw new Error(`Failed to load booking: ${error.message}`);
    booking = (data as BookingRow) ?? null;
  }

  if (!booking) notFound();

  const items = (booking.line_items ?? []) as FrozenLineItem[];
  const venue = await getVenueById(booking.venue_id);
  const venueName = venue?.name ?? "Your venue";
  const paid = booking.status === "deposit_paid";

  return (
    <AppShell
      current="event"
      hrefs={{
        discover: "/discover",
        // A paid booking has nothing left to check out; a preview still does.
        ...(isPreview ? { checkout: `/checkout/${booking.quote_id}` } : {}),
        event: `/events/${booking.id}`,
      }}
      quoteId={booking.quote_id}
      eventDate={formatEventDate(booking.event_date)}
      eventLocation={venue?.city ?? "Dallas–Fort Worth"}
    >
      {isPreview && (
        <NmInset
          size="xs"
          className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl px-4 py-3"
          role="status"
        >
          <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[var(--ac-strong)]">
            PREVIEW
          </span>
          <span className="text-[12.5px] font-medium text-[var(--tx2)]">
            No deposit was taken and nothing is booked. This is the confirmation
            screen rendered from your current bundle.
          </span>
        </NmInset>
      )}
      {isUsingFixtures() && !isPreview && (
        <NmInset size="xs" className="mb-5 rounded-2xl px-4 py-3" role="status">
          <span className="text-[12.5px] font-medium text-[var(--tx2)]">
            Catalog served from local fixtures.
          </span>
        </NmInset>
      )}

      <h1 className="mb-1.5 font-serif text-[32px] leading-tight">Your event</h1>
      <p className="text-[13px] font-medium text-[var(--mut)]">
        {venueName} · {formatEventDate(booking.event_date)} · {booking.guest_count}{" "}
        guests
      </p>

      {!paid && (
        <NmInset size="sm" className="mt-5 rounded-2xl p-4">
          <Kicker className="mb-1.5">PAYMENT PENDING</Kicker>
          <p className="text-[13px] font-medium text-[var(--tx2)]">
            {booking.status === "cancelled"
              ? "This deposit did not go through, so the date has been released."
              : "We're waiting on confirmation from Stripe. This page updates once the deposit clears — usually within a few seconds."}
          </p>
          {booking.status === "cancelled" && (
            <Link
              href="/venues"
              className="mt-2 inline-block text-[13px] font-semibold text-[var(--ac-strong)] underline"
            >
              Start again
            </Link>
          )}
        </NmInset>
      )}

      <div className="my-6 grid gap-4.5 sm:grid-cols-3">
        <Stat label="EVENT TOTAL" value={formatMoney(booking.total_cents)} />
        <Stat
          label={isPreview ? "DEPOSIT DUE" : "PAID"}
          value={formatMoney(paid ? booking.deposit_cents : 0)}
          tone={paid && !isPreview ? "sage" : undefined}
        />
        <Stat
          label={`BALANCE · DUE ${formatEventDate(booking.balance_due_date).toUpperCase()}`}
          value={formatMoney(paid ? booking.balance_cents : booking.total_cents)}
        />
      </div>

      <NmInset className="rounded-3xl p-6">
        <Kicker className="mb-4.5">
          VENDOR ROSTER —{" "}
          {isPreview ? "PENDING DEPOSIT" : paid ? "ALL CONFIRMED" : "AWAITING DEPOSIT"}
        </Kicker>
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li
              key={`${item.categoryKey ?? "venue"}-${item.name}`}
              className="flex items-center gap-3.5 rounded-2xl bg-[var(--sf)] nm-sm px-4.5 py-3.5"
            >
              <LineDot hex={item.accent_hex} />
              <span className="flex-1 text-[13.5px] font-semibold">{item.name}</span>
              <span className="text-[11.5px] font-medium text-[var(--mut)]">
                {isPreview ? "Not booked" : paid ? "Confirmed" : "Pending"}
              </span>
              <span className="min-w-[76px] text-right font-mono text-[13px] font-semibold">
                {formatMoney(item.amount_cents)}
              </span>
            </li>
          ))}
        </ul>
      </NmInset>
    </AppShell>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "sage";
}) {
  return (
    <NmSurface elevation={2} className="rounded-[22px] p-5.5">
      <Kicker className="mb-2.5 tracking-[0.1em]">{label}</Kicker>
      <div
        className={
          tone === "sage"
            ? "text-[30px] font-semibold leading-none tracking-[-0.02em] text-[var(--ac2-strong)]"
            : "text-[30px] font-semibold leading-none tracking-[-0.02em]"
        }
      >
        {value}
      </div>
    </NmSurface>
  );
}
