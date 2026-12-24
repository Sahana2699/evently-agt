import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { Kicker, NmInset, NmSurface } from "@/components/ui";
import { FixtureBanner, ServiceNotice } from "@/components/ui/ServiceNotice";
import { DepositForm } from "@/components/booking/DepositForm";
import { createDepositIntent, priceQuote } from "@/lib/booking";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isStripeConfigured, isSupabaseAdminConfigured, isUsingFixtures } from "@/lib/config";
import { formatMoney, formatMoneyExact } from "@/lib/money";

export const metadata = { title: "Reserve with a deposit — Evently" };

function formatEventDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const weekday = date.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
  const month = date.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
  return `${weekday}, ${month} ${d} ${y}`;
}

export default async function CheckoutPage({ params }: PageProps<"/checkout/[quoteId]">) {
  const { quoteId } = await params;

  const priced = await priceQuote(quoteId);
  if (!priced) notFound();

  // Taking payment needs both services. Without them the screen still renders
  // in full — the order summary is real, priced by the same engine — so the
  // layout can be built and reviewed; only the card fields are replaced.
  const canTakePayment = isStripeConfigured() && isSupabaseAdminConfigured();

  if (canTakePayment) {
    // Sign-in is required here and only here: we need someone to attach the
    // booking to and an address to send confirmation to.
    const supabase = await createSupabaseServerClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      redirect(`/auth/login?next=${encodeURIComponent(`/checkout/${quoteId}`)}`);
    }
  }

  let intent: Awaited<ReturnType<typeof createDepositIntent>> | null = null;
  let failure: string | null = null;

  if (canTakePayment) {
    const supabase = await createSupabaseServerClient();
    const { data: auth } = await supabase.auth.getUser();
    try {
      intent = await createDepositIntent(quoteId, auth.user!.id);
    } catch (error) {
      failure = error instanceof Error ? error.message : "Could not start checkout";
    }
  }

  // Carry the quote's own date, guests and cap back, so returning to the
  // bundle to change something reopens it as it was rather than at defaults.
  const venueHref = `/venues/${priced.venue.slug}?${new URLSearchParams({
    guests: String(priced.guests),
    date: priced.quote.event_date,
    cap: String(priced.quote.budget_cap_cents / 100),
  })}`;

  return (
    <AppShell
      current="checkout"
      hrefs={{
        discover: "/discover",
        bundle: venueHref,
        checkout: `/checkout/${quoteId}`,
        // Without payments the confirmation screen previews from the quote.
        ...(canTakePayment ? {} : { event: `/events/${quoteId}` }),
      }}
      quoteId={quoteId}
      eventDate={formatEventDate(priced.quote.event_date)}
      eventLocation={priced.venue.city}
    >
      {isUsingFixtures() && <FixtureBanner />}

      <div className="flex flex-col gap-5.5 lg:flex-row">
        <div className="min-w-0 flex-1">
          <h1 className="mb-1.5 font-serif text-[32px] leading-tight">
            One deposit. Everything held.
          </h1>
          <p className="mb-6.5 text-[13px] font-medium text-[var(--mut)]">
            Stripe secures the venue and every bundled vendor in a single
            transaction.
          </p>

          {!canTakePayment ? (
            <ServiceNotice
              service="Stripe"
              what={`Payment can't be taken yet. Everything up to this point is real — the order summary is priced by the same engine that will charge the card, and the deposit shown (${formatMoneyExact(priced.deposit)}) is the amount Stripe would be authorised for.`}
            >
              <div className="flex flex-wrap gap-3">
                <Link
                  href={venueHref}
                  className="flex h-[50px] items-center rounded-[25px] bg-[var(--sf)] nm-1 px-6 text-[13.5px] font-semibold text-[var(--tx2)]"
                >
                  Back to bundle
                </Link>
                <Link
                  href={`/events/${quoteId}`}
                  className="flex h-[50px] items-center rounded-[25px] bg-[var(--ac-strong)] px-6 text-[13.5px] font-bold text-white nm-1"
                >
                  Preview the confirmation screen
                </Link>
              </div>
            </ServiceNotice>
          ) : failure ? (
            <NmInset className="rounded-3xl p-8">
              <Kicker className="mb-3">CHECKOUT UNAVAILABLE</Kicker>
              <p className="mb-4 text-[15px] font-medium text-[var(--tx2)]">{failure}</p>
              <Link
                href={venueHref}
                className="text-[13px] font-semibold text-[var(--ac-strong)] underline"
              >
                Back to your bundle
              </Link>
            </NmInset>
          ) : (
            <NmSurface elevation={3} className="rounded-3xl p-6.5">
              <Kicker className="mb-4.5">PAYMENT DETAILS</Kicker>
              <DepositForm
                clientSecret={intent!.clientSecret}
                bookingId={intent!.bookingId}
                deposit={intent!.deposit}
                backHref={venueHref}
              />
            </NmSurface>
          )}
        </div>

        <NmInset className="w-full self-start rounded-3xl p-6 lg:w-[330px] lg:shrink-0">
          <Kicker className="mb-3.5">ORDER SUMMARY</Kicker>
          <div className="mb-0.5 text-[17px] font-semibold">{priced.venue.name}</div>
          <div className="mb-4.5 text-xs font-medium text-[var(--mut)]">
            {formatEventDate(priced.quote.event_date)} · {priced.guests} guests
          </div>

          <ul className="mb-4 flex flex-col gap-2.5 border-b border-[rgba(58,52,47,0.1)] pb-4">
            {priced.items.map((item) => (
              <li
                key={`${item.categoryKey ?? "venue"}-${item.name}`}
                className="flex justify-between gap-2.5"
              >
                <span className="text-[12.5px] font-medium text-[var(--tx2)]">
                  {item.name}
                </span>
                <span className="font-mono text-[12.5px] font-semibold">
                  {formatMoney(item.amount_cents)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mb-2 flex justify-between">
            <span className="text-[13px] font-semibold">Event total</span>
            <span className="text-[15px] font-bold">{formatMoney(priced.total)}</span>
          </div>
          <div className="mb-3 flex justify-between text-[var(--ac-strong)]">
            <span className="text-[13px] font-semibold">Due today</span>
            <span className="text-[15px] font-bold">
              {formatMoneyExact(priced.deposit)}
            </span>
          </div>
          <p className="text-[11.5px] font-medium leading-snug text-[var(--mut)]">
            Remaining {formatMoney(priced.balance)} due{" "}
            {formatEventDate(priced.balanceDue)}.
          </p>
        </NmInset>
      </div>
    </AppShell>
  );
}
