import { AppShell } from "@/components/layout/AppShell";
import { FixtureBanner } from "@/components/ui/ServiceNotice";
import { EventSummary, formatEventDate } from "@/components/discover/EventSummary";
import { ServiceCard } from "@/components/discover/ServiceCard";
import { isUsingFixtures } from "@/lib/config";
import { listCategories, listOptions, listVenues } from "@/lib/catalog";
import { DISCOVER_CATEGORIES, type DiscoverCategory } from "@/lib/discover";
import { discoverHref, hubHref, parseDiscoverParams } from "@/lib/search-params";

export const metadata = { title: "Discover — Evently" };

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * The Discover hub: eight service categories, each with a real count from the
 * catalog for this couple's date and guest count. Venues open the ceremony /
 * reception chooser; every other category opens its own list.
 */
export default async function DiscoverHub({ searchParams }: PageProps<"/discover">) {
  const params = parseDiscoverParams(await searchParams);
  const filters = { date: params.date, guests: params.guests, minCapacity: params.guests };

  const [venues, receptions, categories, options] = await Promise.all([
    listVenues(filters),
    listVenues({ ...filters, use: "reception" }),
    listCategories(),
    listOptions([]),
  ]);

  const packagesIn = (category: DiscoverCategory) => {
    const ids = new Set(
      categories.filter((c) => category.serviceKeys.some((s) => s.key === c.key)).map((c) => c.id),
    );
    return options.filter((o) => ids.has(o.category_id)).length;
  };

  const card = (category: DiscoverCategory) => {
    switch (category.id) {
      case "venue":
        return { href: hubHref(params, "/discover/venue"), count: plural(venues.length, "venue", "venues") };
      case "reception":
        return {
          href: discoverHref(params, { use: "reception" }),
          count: plural(receptions.length, "venue", "venues"),
        };
      default: {
        const n = packagesIn(category);
        return { href: hubHref(params, `/discover/${category.id}`), count: n ? plural(n, "package", "packages") : null };
      }
    }
  };

  return (
    <AppShell
      current="discover"
      hrefs={{ discover: hubHref(params) }}
      eventDate={params.date ? formatEventDate(params.date) : "Date not set"}
    >
      {isUsingFixtures() && <FixtureBanner />}

      <EventSummary
        params={params}
        action="/discover"
        kicker="EVENTLY DISCOVER"
        title="Discover & bundle everything you need"
        subtitle="Start building your event bundle. Pick a category to see what's available for your day."
      />

      <h2 className="sr-only">Service categories</h2>
      <ul className="grid grid-cols-1 gap-5 min-[375px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
        {DISCOVER_CATEGORIES.map((category, i) => {
          const { href, count } = card(category);
          return (
            <li
              key={category.id}
              className="animate-rise flex"
              style={{ animationDelay: `${0.05 + i * 0.04}s` }}
            >
              <ServiceCard
                href={href}
                icon={category.id}
                title={category.title}
                tagline={category.tagline}
                description={category.description}
                color={category.color}
                ink={category.ink}
                count={count}
              />
            </li>
          );
        })}
      </ul>
    </AppShell>
  );
}
