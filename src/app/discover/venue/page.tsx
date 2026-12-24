import { AppShell } from "@/components/layout/AppShell";
import { Kicker } from "@/components/ui";
import { BackLink } from "@/components/discover/BackLink";
import { EscapeBack } from "@/components/discover/EscapeBack";
import { formatEventDate } from "@/components/discover/EventSummary";
import { ServiceCard } from "@/components/discover/ServiceCard";
import { listVenues } from "@/lib/catalog";
import { VENUE_USES } from "@/lib/discover";
import { discoverHref, hubHref, parseDiscoverParams } from "@/lib/search-params";

export const metadata = { title: "Choose a venue type — Evently" };

/**
 * Ceremony or reception? Couples often need two venues, so the choice is made
 * up front with two large cards rather than a dropdown inside a list.
 */
export default async function VenueChooser({ searchParams }: PageProps<"/discover/venue">) {
  const params = parseDiscoverParams(await searchParams);
  const filters = { date: params.date, guests: params.guests, minCapacity: params.guests };
  const [ceremony, reception] = await Promise.all([
    listVenues({ ...filters, use: "ceremony" }),
    listVenues({ ...filters, use: "reception" }),
  ]);
  const back = hubHref(params);
  const count = (n: number) => `${n} ${n === 1 ? "venue" : "venues"}`;

  return (
    <AppShell
      current="discover"
      hrefs={{ discover: back }}
      eventDate={params.date ? formatEventDate(params.date) : "Date not set"}
    >
      <EscapeBack href={back} />
      <div className="animate-rise">
        <BackLink href={back} />
        <Kicker className="mb-3">CHOOSE VENUE TYPE</Kicker>
        <h1 className="mb-1.5 font-serif text-[34px] leading-tight">Where will you say “I do” — and celebrate?</h1>
        <p className="mb-8 max-w-[620px] text-[14px] font-medium text-[var(--tx2)]">
          Many couples book two venues. Start with either; venues with a lawn and a hall appear
          under both.
        </p>

        <div className="grid gap-6 md:grid-cols-2">
          <ServiceCard
            size="lg"
            href={discoverHref(params, { use: "ceremony" })}
            icon="ceremony"
            title={VENUE_USES.ceremony.title}
            tagline="Vows, rings and the walk down the aisle"
            description={VENUE_USES.ceremony.description}
            color={VENUE_USES.ceremony.color}
            ink="light"
            count={count(ceremony.length)}
          />
          <ServiceCard
            size="lg"
            href={discoverHref(params, { use: "reception" })}
            icon="celebrate"
            title={VENUE_USES.reception.title}
            tagline="Dinner, toasts and the last dance"
            description={VENUE_USES.reception.description}
            color={VENUE_USES.reception.color}
            ink="light"
            count={count(reception.length)}
          />
        </div>
      </div>
    </AppShell>
  );
}
