import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { VenueCard } from "@/components/booking/VenueCard";
import { Kicker, NmInset, NmSurface, cx } from "@/components/ui";
import { FixtureBanner } from "@/components/ui/ServiceNotice";
import { isUsingFixtures } from "@/lib/config";
import { listStyles, listVenues } from "@/lib/catalog";
import { formatMoney } from "@/lib/money";
import { GUEST_STEP, MAX_GUESTS, MIN_GUESTS } from "@/lib/pricing";
import { BackLink } from "@/components/discover/BackLink";
import { EscapeBack } from "@/components/discover/EscapeBack";
import { discoverHref, hubHref, parseDiscoverParams } from "@/lib/search-params";

export const metadata = {
  title: "Venues in Dallas–Fort Worth — Evently",
};

/** Formats an ISO date the way the design writes it: "Sat, Oct 17 2026". */
function formatEventDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const weekday = date.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
  const month = date.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
  return `${weekday}, ${month} ${d} ${y}`;
}

export default async function DiscoverPage({
  searchParams,
}: PageProps<"/venues">) {
  const params = parseDiscoverParams(await searchParams);

  const [venues, styles] = await Promise.all([
    listVenues({
      date: params.date,
      guests: params.guests,
      minCapacity: params.guests,
      maxBaseRateCents: params.maxBaseCents,
      style: params.style,
      outdoor: params.outdoor,
      use: params.use,
    }),
    listStyles(),
  ]);

  const bundleHref = (slug: string) => {
    const q = new URLSearchParams({ guests: String(params.guests) });
    if (params.date) q.set("date", params.date);
    q.set("cap", String(params.capCents / 100));
    return `/venues/${slug}?${q.toString()}`;
  };

  return (
    <AppShell
      current="discover"
      hrefs={{ discover: hubHref(params) }}
      eventDate={params.date ? formatEventDate(params.date) : "Date not set"}
      topbar={
        <div className="flex flex-wrap items-center gap-3.5">
          <NmInset
            className="flex h-13 min-w-0 flex-1 items-center gap-3 rounded-[26px] px-5"
            aria-hidden
          >
            <span className="h-[7px] w-[7px] rounded-full bg-[var(--ac)]" />
            <span className="truncate text-sm font-medium text-[var(--mut)]">
              Search venues, catering, photographers…
            </span>
          </NmInset>

          <NmSurface
            className="flex h-13 items-center gap-2.5 rounded-[26px] py-0 pr-2 pl-5"
            aria-label="Guest count"
          >
            <span className="text-[13px] font-semibold">{params.guests} guests</span>
            <GuestStep
              href={discoverHref(params, { guests: params.guests - GUEST_STEP })}
              disabled={params.guests <= MIN_GUESTS}
              label="Fewer guests"
              symbol="–"
            />
            <GuestStep
              href={discoverHref(params, { guests: params.guests + GUEST_STEP })}
              disabled={params.guests >= MAX_GUESTS}
              label="More guests"
              symbol="+"
            />
          </NmSurface>
        </div>
      }
    >
      {isUsingFixtures() && <FixtureBanner />}

      <EscapeBack href={hubHref(params)} />
      <BackLink href={hubHref(params)} />
      <div className="mb-4.5">
        <h1 className="mb-1 font-serif text-[34px] leading-tight">
          {params.use === "ceremony"
            ? "Ceremony venues"
            : params.use === "reception"
              ? "Reception venues"
              : "Venues"}{" "}
          in Dallas–Fort Worth
        </h1>
        <p className="text-[13px] font-medium text-[var(--mut)]">
          {venues.length} {venues.length === 1 ? "venue" : "venues"}
          {params.date ? ` available ${formatEventDate(params.date)}` : " listed"} ·
          every price includes the full service menu
        </p>
      </div>

      <div role="group" aria-label="Venue type" className="mb-3 flex flex-wrap gap-2.5">
        {([undefined, "ceremony", "reception"] as const).map((use) => (
          <FilterChip key={use ?? "all"} href={discoverHref(params, { use })} active={params.use === use}>
            {use === "ceremony" ? "Ceremony" : use === "reception" ? "Reception" : "All venues"}
          </FilterChip>
        ))}
      </div>

      <div className="mb-5 flex flex-wrap gap-2.5">
        <FilterChip
          href={discoverHref(params, { outdoor: !params.outdoor || undefined })}
          active={params.outdoor}
        >
          Indoor + outdoor
        </FilterChip>
        <FilterChip
          href={discoverHref(params, {
            maxBase: params.maxBaseCents ? undefined : 8000,
          })}
          active={Boolean(params.maxBaseCents)}
        >
          Under $8k base
        </FilterChip>
        {styles.map((style) => (
          <FilterChip
            key={style}
            href={discoverHref(params, {
              style: params.style === style ? undefined : style,
            })}
            active={params.style === style}
          >
            {style}
          </FilterChip>
        ))}
      </div>

      {venues.length === 0 ? (
        <NmInset className="rounded-3xl p-10 text-center">
          <Kicker className="mb-3">NO MATCHES</Kicker>
          <p className="mb-4 text-[15px] font-medium text-[var(--tx2)]">
            No venue in Dallas–Fort Worth fits every filter at {params.guests}{" "}
            guests
            {params.maxBaseCents
              ? ` under ${formatMoney(params.maxBaseCents)} base`
              : ""}
            .
          </p>
          <Link
            href={discoverHref({ ...params, style: undefined, outdoor: false, maxBaseCents: undefined }, {})}
            className="text-[13px] font-semibold text-[var(--ac-strong)] underline"
          >
            Clear all filters
          </Link>
        </NmInset>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {venues.map((venue) => (
            <VenueCard key={venue.id} venue={venue} href={bundleHref(venue.slug)} />
          ))}
        </div>
      )}
    </AppShell>
  );
}

function GuestStep({
  href,
  disabled,
  label,
  symbol,
}: {
  href: string;
  disabled: boolean;
  label: string;
  symbol: string;
}) {
  const shape =
    "flex h-[34px] w-[34px] items-center justify-center rounded-full text-[17px] font-semibold leading-none";

  if (disabled) {
    return (
      <span
        aria-disabled="true"
        aria-label={label}
        className={cx(shape, "text-[var(--mut)] opacity-40")}
      >
        {symbol}
      </span>
    );
  }

  return (
    <Link
      href={href}
      aria-label={label}
      scroll={false}
      className={cx(shape, "bg-[var(--sf)] nm-xs text-[var(--tx2)]")}
    >
      {symbol}
    </Link>
  );
}

function FilterChip({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-pressed={active}
      className={cx(
        "rounded-[20px] px-[17px] py-2.5 text-[12.5px] font-semibold transition-shadow duration-200",
        active
          ? "nm-in bg-[var(--sf)] text-[var(--ac-strong)]"
          : "nm-sm bg-[var(--sf)] text-[var(--mut)]",
      )}
    >
      {/* Shadow direction alone can't carry the on/off state. */}
      {active && <span aria-hidden>✓ </span>}
      {children}
    </Link>
  );
}
