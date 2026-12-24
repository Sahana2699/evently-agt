import Image from "next/image";
import { notFound } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import {
  BundleBuilder,
  type BuilderCategory,
} from "@/components/booking/BundleBuilder";
import { Kicker, NmInset, NmSurface, cx } from "@/components/ui";
import { FixtureBanner } from "@/components/ui/ServiceNotice";
import { isUsingFixtures } from "@/lib/config";
import {
  getVenueBySlug,
  getVenueCatalog,
  isDateBookable,
  listOpenDates,
} from "@/lib/catalog";
import { getOrCreateQuote } from "@/lib/quotes";
import { formatMoney } from "@/lib/money";
import {
  defaultSelections,
  GUEST_STEP,
  MAX_GUESTS,
  MIN_GUESTS,
  normalizeGuestCount,
} from "@/lib/pricing";
import { DEFAULT_BUDGET_CAP, DEFAULT_GUESTS } from "@/lib/search-params";
import { dollars } from "@/lib/money";
import { venuePhoto } from "@/lib/venue-photos";

export async function generateMetadata({ params }: PageProps<"/venues/[slug]">) {
  const { slug } = await params;
  const venue = await getVenueBySlug(slug);
  return {
    title: venue ? `${venue.name} — Evently` : "Venue not found — Evently",
  };
}

function formatEventDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const weekday = date.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
  const month = date.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
  return `${weekday}, ${month} ${d} ${y}`;
}

export default async function BundlePage({
  params,
  searchParams,
}: PageProps<"/venues/[slug]">) {
  const { slug } = await params;
  const query = await searchParams;

  const venue = await getVenueBySlug(slug);
  if (!venue) notFound();

  const readParam = (key: string): string | undefined => {
    const value = query[key];
    return Array.isArray(value) ? value[0] : value;
  };

  const guests = normalizeGuestCount(Number(readParam("guests") ?? DEFAULT_GUESTS));
  const capParam = Number(readParam("cap"));
  const capCents =
    Number.isFinite(capParam) && capParam > 0 ? dollars(capParam) : DEFAULT_BUDGET_CAP;

  const { categories, byCategory } = await getVenueCatalog(venue.id);

  // A venue with no bookable date left can't be bundled against.
  const openDates = await listOpenDates(venue.id, 1);

  // The date arrives from the query string, so it is checked rather than
  // trusted: a hand-edited URL must not bundle against a date that is taken,
  // in the past, or inside the minimum booking lead time.
  const requestedDate = readParam("date");
  const requestedIsBookable =
    requestedDate && (await isDateBookable(venue.id, requestedDate));
  const eventDate = requestedIsBookable ? requestedDate : openDates[0];

  if (!eventDate) {
    return (
      <AppShell current="bundle" hrefs={{ discover: "/discover" }}>
        <NmInset className="rounded-3xl p-10 text-center">
          <Kicker className="mb-3">FULLY BOOKED</Kicker>
          <p className="mb-4 text-[15px] font-medium text-[var(--tx2)]">
            {venue.name} has no open dates in the next 18 months.
          </p>
          <Link href="/venues" className="text-[13px] font-semibold text-[var(--ac-strong)] underline">
            Back to venues
          </Link>
        </NmInset>
      </AppShell>
    );
  }

  const quote = await getOrCreateQuote({
    venueId: venue.id,
    eventDate,
    guestCount: guests,
    budgetCapCents: capCents,
  });

  const builderCategories: BuilderCategory[] = categories.map((category) => ({
    id: category.id,
    key: category.key,
    name: category.name,
    sort_order: category.sort_order,
    accent_hex: category.accent_hex,
    options: (byCategory.get(category.id) ?? []).map((option) => ({
      id: option.id,
      name: option.name,
      subtitle: option.subtitle,
      pricing_mode: option.pricing_mode,
      amount_cents: option.amount_cents,
    })),
  }));

  // A fresh quote opens on the cheapest option in every category. The server
  // prices an empty quote the same way (see `priceQuote`), so what the rail
  // shows and what checkout charges are always the same bundle.
  const selections =
    Object.keys(quote.selections ?? {}).length > 0
      ? quote.selections
      : defaultSelections(
          builderCategories,
          new Map(builderCategories.map((c) => [c.id, c.options])),
        );

  const vendorCount = builderCategories.filter((c) => c.options.length > 0).length;

  const stepHref = (next: number) => {
    const q = new URLSearchParams({
      guests: String(next),
      cap: String(capCents / 100),
      date: eventDate,
    });
    return `/venues/${slug}?${q.toString()}`;
  };

  return (
    <AppShell
      current="bundle"
      hrefs={{ discover: "/discover", bundle: stepHref(guests), checkout: `/checkout/${quote.id}` }}
      quoteId={quote.id}
      eventDate={formatEventDate(eventDate)}
      eventLocation={venue.city}
      topbar={
        <div className="flex flex-wrap items-center gap-3.5">
          <NmInset className="flex h-13 min-w-0 flex-1 items-center gap-3 rounded-[26px] px-5">
            <span className="h-[7px] w-[7px] rounded-full bg-[var(--ac)]" />
            <span className="truncate text-sm font-medium text-[var(--mut)]">
              {venue.name}
            </span>
          </NmInset>

          <NmSurface
            className="flex h-13 items-center gap-2.5 rounded-[26px] py-0 pr-2 pl-5"
            aria-label="Guest count"
          >
            <span className="text-[13px] font-semibold">{guests} guests</span>
            <GuestStep
              href={stepHref(guests - GUEST_STEP)}
              disabled={guests <= MIN_GUESTS}
              label="Fewer guests"
              symbol="–"
            />
            <GuestStep
              href={stepHref(Math.min(guests + GUEST_STEP, venue.capacity))}
              disabled={guests >= Math.min(MAX_GUESTS, venue.capacity)}
              label="More guests"
              symbol="+"
            />
          </NmSurface>
        </div>
      }
    >
      {isUsingFixtures() && <FixtureBanner />}

      <VenueHero venue={venue} />

      <h1 className="mb-1.5 font-serif text-[32px] leading-tight">{venue.name}</h1>
      <p className="mb-6 text-[13px] font-medium text-[var(--mut)]">
        {venue.city} · seats {venue.capacity} · {venue.style} · base rate{" "}
        {formatMoney(venue.base_rate_cents)} · no hidden add-ons
      </p>

      {guests > venue.capacity && (
        <NmInset size="sm" className="mb-5 rounded-2xl p-4">
          <p className="text-[13px] font-semibold text-[var(--ac-strong)]">
            {venue.name} seats {venue.capacity}. Lower the guest count or pick a
            larger venue.
          </p>
        </NmInset>
      )}

      <BundleBuilder
        quoteId={quote.id}
        venue={{
          id: venue.id,
          name: venue.name,
          base_rate_cents: venue.base_rate_cents,
        }}
        vendorCount={vendorCount}
        categories={builderCategories}
        initialSelections={selections}
        guests={guests}
        capCents={capCents}
        eventDate={eventDate}
        checkoutHref={`/checkout/${quote.id}`}
      />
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

/** The venue's photo across the top of the page, credited to its photographer. */
function VenueHero({ venue }: { venue: Parameters<typeof venuePhoto>[0] }) {
  const photo = venuePhoto(venue);
  if (!photo) {
    return (
      <div className="mb-6 flex h-[190px] items-center justify-center rounded-[22px] nm-placeholder">
        <span className="font-mono text-[10px] tracking-[0.08em] text-[var(--mut)]">
          VENUE PHOTO
        </span>
      </div>
    );
  }
  return (
    <figure className="relative mb-6 h-[220px] overflow-hidden rounded-[22px] nm-2 sm:h-[280px]">
      <Image
        src={photo.src}
        alt={photo.alt}
        fill
        preload
        sizes="(min-width: 1024px) 760px, 100vw"
        className="object-cover"
      />
      {photo.credit && (
        <figcaption className="absolute right-3 bottom-3 rounded-full bg-[rgba(30,24,20,0.55)] px-3 py-1 text-[10.5px] font-medium text-white/90 backdrop-blur-sm">
          Photo:{" "}
          <a href={photo.credit.href} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">
            {photo.credit.photographer}
          </a>{" "}
          / Unsplash · representative image
        </figcaption>
      )}
    </figure>
  );
}
