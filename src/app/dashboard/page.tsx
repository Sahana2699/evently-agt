import { cookies } from "next/headers";
import { AppShell } from "@/components/layout/AppShell";
import { DashboardView, type DashboardBundle } from "@/components/dashboard/DashboardView";
import { priceQuote } from "@/lib/booking";
import { JOURNEY_COOKIE, parseJourney } from "@/lib/journey";
import { formatMoney, formatMoneyExact } from "@/lib/money";

export const metadata = { title: "Dashboard — Evently" };

/**
 * Where a signed-in couple lands: their event, budget and bundle on one page.
 *
 * The bundle is the one last worked on (journey cookie), priced by the same
 * engine as checkout so the totals here never disagree with what's charged.
 * Profile details are read client-side, where the account lives.
 */
export default async function DashboardPage() {
  const journey = parseJourney((await cookies()).get(JOURNEY_COOKIE)?.value);
  const priced = journey.quoteId ? await priceQuote(journey.quoteId) : null;

  const bundle: DashboardBundle | null = priced && {
    venueName: priced.venue.name,
    eventDate: priced.quote.event_date,
    guests: priced.guests,
    items: priced.items.map((item) => ({
      key: item.categoryKey ?? "venue",
      name: item.name,
      amount: formatMoney(item.amount_cents),
      accentHex: item.accent_hex,
    })),
    totalCents: priced.total,
    total: formatMoney(priced.total),
    deposit: formatMoneyExact(priced.deposit),
    capCents: priced.quote.budget_cap_cents,
    bundleHref:
      journey.bundle ??
      `/venues/${priced.venue.slug}?${new URLSearchParams({
        guests: String(priced.guests),
        date: priced.quote.event_date,
        cap: String(priced.quote.budget_cap_cents / 100),
      })}`,
    checkoutHref: `/checkout/${priced.quote.id}`,
  };

  return (
    <AppShell current="dashboard">
      <DashboardView bundle={bundle} />
    </AppShell>
  );
}
