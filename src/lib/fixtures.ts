/**
 * The Dallas–Fort Worth catalog as local data.
 *
 * Same venues, categories, options and prices as `supabase/seed.sql`, so a
 * screen rendered from fixtures shows the figures the design promises and the
 * database will later reproduce. Kept in sync by `fixtures.test.ts`, which
 * parses the seed file and compares.
 *
 * Ids are fixed and uuid-shaped: quotes and server actions validate uuids, and
 * stable ids mean a bundle URL stays meaningful across restarts.
 */

import { dollars } from "@/lib/money";
import { MIN_BOOKING_LEAD_DAYS } from "@/lib/pricing";
import { UNSPLASH } from "@/lib/venue-photos";
import type {
  ServiceCategoryRow,
  ServiceOptionRow,
  VenueRow,
} from "@/lib/supabase/types";

const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

export const FIXTURE_VENUES: VenueRow[] = [
  {
    id: uuid(101),
    slug: "room-on-main",
    name: "The Room on Main",
    city: "Downtown Dallas",
    region: "DFW",
    style: "Industrial loft",
    capacity: 300,
    base_rate_cents: dollars(6500),
    has_outdoor: false,
    hero_image_path: `${UNSPLASH}/photo-1776090188437-e368bbb75d93`,
    description:
      "A raw-brick loft on Main Street with 20-foot windows over the downtown core.",
  },
  {
    id: uuid(102),
    slug: "marty-leonard-chapel",
    name: "Marty Leonard Chapel",
    city: "Fort Worth",
    region: "DFW",
    style: "Modern chapel",
    capacity: 250,
    base_rate_cents: dollars(3200),
    has_outdoor: false,
    hero_image_path: `${UNSPLASH}/photo-1695151925409-7db973bbf4f1`,
    description:
      "A landmark timber chapel in the Fort Worth woods, built for ceremony light.",
  },
  {
    id: uuid(103),
    slug: "filter-building",
    name: "The Filter Building",
    city: "White Rock Lake",
    region: "DFW",
    style: "Lakeside",
    capacity: 200,
    base_rate_cents: dollars(5400),
    has_outdoor: true,
    hero_image_path: `${UNSPLASH}/photo-1559535809-29d44bea1830`,
    description: "A restored 1920s waterworks on the shore of White Rock Lake.",
  },
  {
    id: uuid(104),
    slug: "arlington-hall",
    name: "Arlington Hall at Turtle Creek",
    city: "Dallas",
    region: "DFW",
    style: "Historic estate",
    capacity: 350,
    base_rate_cents: dollars(9800),
    has_outdoor: true,
    hero_image_path: `${UNSPLASH}/photo-1755801196803-116edbf46245`,
    description:
      "A colonnaded estate in Lee Park, with formal gardens and a terrace.",
  },
  {
    id: uuid(105),
    slug: "bowden-events",
    name: "Bowden Events",
    city: "Keller",
    region: "DFW",
    style: "Garden estate",
    capacity: 400,
    base_rate_cents: dollars(7200),
    has_outdoor: true,
    hero_image_path: `${UNSPLASH}/photo-1769812344142-00c7f6584885`,
    description:
      "Twelve acres of gardens and a glass-walled hall north of Fort Worth.",
  },
  {
    id: uuid(106),
    slug: "stockyards-ballroom",
    name: "Stockyards Hotel Ballroom",
    city: "Fort Worth",
    region: "DFW",
    style: "Western heritage",
    capacity: 180,
    base_rate_cents: dollars(4600),
    has_outdoor: false,
    hero_image_path: `${UNSPLASH}/photo-1717680281618-442cb9c12b6c`,
    description:
      "Turn-of-the-century ballroom in the heart of the Stockyards district.",
  },
];

export const FIXTURE_CATEGORIES: ServiceCategoryRow[] = [
  { id: uuid(201), key: "catering", name: "Catering", sort_order: 1, accent_hex: "#B4685F" },
  { id: uuid(202), key: "liquor", name: "Liquor", sort_order: 2, accent_hex: "#C08A3E" },
  { id: uuid(203), key: "photo", name: "Photography", sort_order: 3, accent_hex: "#7C8C6F" },
  { id: uuid(204), key: "decor", name: "Decor & florals", sort_order: 4, accent_hex: "#6E82A0" },
  { id: uuid(205), key: "ent", name: "Entertainment", sort_order: 5, accent_hex: "#9B6E8E" },
];

const categoryId = (key: string) =>
  FIXTURE_CATEGORIES.find((c) => c.key === key)!.id;

/** venue_id is null throughout: every option is offered at every venue. */
export const FIXTURE_OPTIONS: ServiceOptionRow[] = [
  // Catering — per guest
  { id: uuid(301), venue_id: null, category_id: categoryId("catering"), name: "Buffet", subtitle: "$68 / guest", pricing_mode: "per_guest", amount_cents: dollars(68), sort_order: 1 },
  { id: uuid(302), venue_id: null, category_id: categoryId("catering"), name: "Family style", subtitle: "$78 / guest", pricing_mode: "per_guest", amount_cents: dollars(78), sort_order: 2 },
  { id: uuid(303), venue_id: null, category_id: categoryId("catering"), name: "Plated dinner", subtitle: "$92 / guest", pricing_mode: "per_guest", amount_cents: dollars(92), sort_order: 3 },

  // Liquor — a dry event is a real, zero-cost choice
  { id: uuid(311), venue_id: null, category_id: categoryId("liquor"), name: "Dry event", subtitle: "included", pricing_mode: "per_guest", amount_cents: 0, sort_order: 1 },
  { id: uuid(312), venue_id: null, category_id: categoryId("liquor"), name: "Beer & wine", subtitle: "$34 / guest", pricing_mode: "per_guest", amount_cents: dollars(34), sort_order: 2 },
  { id: uuid(313), venue_id: null, category_id: categoryId("liquor"), name: "Full bar", subtitle: "$52 / guest", pricing_mode: "per_guest", amount_cents: dollars(52), sort_order: 3 },

  // Photography — flat
  { id: uuid(321), venue_id: null, category_id: categoryId("photo"), name: "8 hours", subtitle: "$3,800 flat", pricing_mode: "flat", amount_cents: dollars(3800), sort_order: 1 },
  { id: uuid(322), venue_id: null, category_id: categoryId("photo"), name: "10hr + 2nd", subtitle: "$5,400 flat", pricing_mode: "flat", amount_cents: dollars(5400), sort_order: 2 },
  { id: uuid(323), venue_id: null, category_id: categoryId("photo"), name: "Photo + film", subtitle: "$8,900 flat", pricing_mode: "flat", amount_cents: dollars(8900), sort_order: 3 },

  // Decor & florals
  { id: uuid(331), venue_id: null, category_id: categoryId("decor"), name: "Classic", subtitle: "$2,400 flat", pricing_mode: "flat", amount_cents: dollars(2400), sort_order: 1 },
  { id: uuid(332), venue_id: null, category_id: categoryId("decor"), name: "Lush florals", subtitle: "$6,200 flat", pricing_mode: "flat", amount_cents: dollars(6200), sort_order: 2 },
  { id: uuid(333), venue_id: null, category_id: categoryId("decor"), name: "Statement", subtitle: "$11,000 flat", pricing_mode: "flat", amount_cents: dollars(11000), sort_order: 3 },

  // Entertainment
  { id: uuid(341), venue_id: null, category_id: categoryId("ent"), name: "DJ + MC", subtitle: "$1,900 flat", pricing_mode: "flat", amount_cents: dollars(1900), sort_order: 1 },
  { id: uuid(342), venue_id: null, category_id: categoryId("ent"), name: "Live band", subtitle: "$6,500 flat", pricing_mode: "flat", amount_cents: dollars(6500), sort_order: 2 },
  { id: uuid(343), venue_id: null, category_id: categoryId("ent"), name: "Band + strings", subtitle: "$9,400 flat", pricing_mode: "flat", amount_cents: dollars(9400), sort_order: 3 },
];

/** Today in UTC, as an ISO date. */
function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/** The earliest bookable date: far enough out that the balance is not already due. */
function earliestBookable(): string {
  return addDays(today(), MIN_BOOKING_LEAD_DAYS);
}

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function dayOfYear(iso: string): number {
  const d = new Date(`${iso}T00:00:00Z`);
  const start = Date.UTC(d.getUTCFullYear(), 0, 0);
  return Math.floor((d.getTime() - start) / 86_400_000);
}

/** ISO weekday, 1 = Monday through 7 = Sunday. */
function isoWeekday(iso: string): number {
  const day = new Date(`${iso}T00:00:00Z`).getUTCDay();
  return day === 0 ? 7 : day;
}

/**
 * Mirrors the seed's calendar: bookable for 18 months, with roughly one weekend
 * day in six already taken so the availability filter visibly does something.
 */
export function isFixtureDateOpen(venueId: string, iso: string): boolean {
  const start = earliestBookable();
  if (iso < start || iso > addDays(today(), 548)) return false;
  const weekend = [5, 6, 7].includes(isoWeekday(iso));
  if (!weekend) return true;
  return (dayOfYear(iso) + venueId.length) % 6 !== 0;
}

export function fixtureOpenDates(venueId: string, limit: number): string[] {
  const dates: string[] = [];
  const start = earliestBookable();
  for (let i = 0; i < 548 && dates.length < limit; i++) {
    const iso = addDays(start, i);
    if (isFixtureDateOpen(venueId, iso)) dates.push(iso);
  }
  return dates;
}
