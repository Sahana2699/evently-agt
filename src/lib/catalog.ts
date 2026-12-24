/**
 * Catalog reads.
 *
 * Every query that feeds a price lives here so the server and the client price
 * the same rows. Callers get plain data; all money arithmetic happens in
 * pricing.ts.
 *
 * Each function has two paths. With Supabase configured it reads Postgres; with
 * no Supabase it reads `fixtures.ts`, which holds the same catalog. That keeps
 * the read-only screens fully workable before the database exists, and means
 * the fallback exercises the real components rather than a separate mock UI.
 */

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/config";
import {
  FIXTURE_CATEGORIES,
  FIXTURE_OPTIONS,
  FIXTURE_VENUES,
  fixtureOpenDates,
  isFixtureDateOpen,
} from "@/lib/fixtures";
import type {
  ServiceCategoryRow,
  ServiceOptionRow,
  VenueRow,
} from "@/lib/supabase/types";
import { allInFrom, normalizeGuestCount, type PricedOption } from "@/lib/pricing";
import type { Cents } from "@/lib/money";

const VENUE_COLUMNS =
  "id, slug, name, city, region, style, capacity, base_rate_cents, has_outdoor, hero_image_path, description";
const OPTION_COLUMNS =
  "id, venue_id, category_id, name, subtitle, pricing_mode, amount_cents, sort_order";

/** What a couple is booking a venue for. */
export type VenueUse = "ceremony" | "reception";

/**
 * Whether a venue suits a ceremony or a reception. The catalog has no column
 * for this yet, so it's read from what it does have: chapels and venues with
 * outdoor space host ceremonies; anything that isn't a chapel can seat a
 * reception. Venues with outdoor space and a hall do both.
 */
export function venueHosts(venue: Pick<VenueRow, "style" | "has_outdoor">, use: VenueUse): boolean {
  const chapel = /chapel/i.test(venue.style);
  return use === "ceremony" ? chapel || venue.has_outdoor : !chapel;
}

export interface VenueFilters {
  /** ISO date (YYYY-MM-DD). Restricts to venues bookable that day. */
  date?: string;
  guests?: number;
  /** Venue must be able to seat this many. */
  minCapacity?: number;
  maxBaseRateCents?: Cents;
  style?: string;
  outdoor?: boolean;
  use?: VenueUse;
}

export interface VenueSummary extends VenueRow {
  /** Base rate plus the cheapest option in every category, at `guests`. */
  allInCents: Cents;
}

/**
 * Venues for the Discover grid, each with an honest all-in estimate.
 *
 * The estimate is derived from live catalog rows rather than hardcoded, so the
 * headline figure on a card stays a price a couple can actually reach.
 */
export async function listVenues(
  filters: VenueFilters = {},
): Promise<VenueSummary[]> {
  const guests = normalizeGuestCount(filters.guests ?? 100);
  const available = await findVenues(filters);
  if (available.length === 0) return [];

  const categories = await listCategories();
  const options = await listOptions(available.map((v) => v.id));

  return available.map((venue) => ({
    ...venue,
    allInCents: allInFrom(
      venue,
      groupOptionsByCategory(options, categories, venue.id),
      guests,
    ),
  }));
}

async function findVenues(filters: VenueFilters): Promise<VenueRow[]> {
  const matchesFilters = (venue: VenueRow) =>
    (!filters.minCapacity || venue.capacity >= filters.minCapacity) &&
    (!filters.maxBaseRateCents || venue.base_rate_cents <= filters.maxBaseRateCents) &&
    (!filters.style || venue.style === filters.style) &&
    (!filters.outdoor || venue.has_outdoor) &&
    (!filters.use || venueHosts(venue, filters.use));

  if (!isSupabaseConfigured()) {
    return FIXTURE_VENUES.filter(
      (venue) =>
        matchesFilters(venue) &&
        (!filters.date || isFixtureDateOpen(venue.id, filters.date)),
    ).sort((a, b) => a.base_rate_cents - b.base_rate_cents);
  }

  const supabase = await createSupabaseServerClient();
  let query = supabase.from("venues").select(VENUE_COLUMNS).eq("is_published", true);

  if (filters.minCapacity) query = query.gte("capacity", filters.minCapacity);
  if (filters.maxBaseRateCents) {
    query = query.lte("base_rate_cents", filters.maxBaseRateCents);
  }
  if (filters.style) query = query.eq("style", filters.style);
  if (filters.outdoor) query = query.eq("has_outdoor", true);

  const { data, error } = await query.order("base_rate_cents");
  if (error) throw new Error(`Failed to load venues: ${error.message}`);

  const venues = ((data ?? []) as VenueRow[]).filter(
    (venue) => !filters.use || venueHosts(venue, filters.use),
  );
  if (venues.length === 0 || !filters.date) return venues;

  // Date filtering is a second query rather than a join: Supabase's REST layer
  // can't express "venue has an open availability row on date X" in one filter
  // without a view, and the id list is small enough that a follow-up read is
  // cheaper than maintaining one.
  const { data: slots, error: slotError } = await supabase
    .from("venue_availability")
    .select("venue_id")
    .eq("date", filters.date)
    .eq("status", "open")
    .in(
      "venue_id",
      venues.map((v) => v.id),
    );
  if (slotError) {
    throw new Error(`Failed to load availability: ${slotError.message}`);
  }

  const openIds = new Set((slots ?? []).map((s) => s.venue_id as string));
  return venues.filter((v) => openIds.has(v.id));
}

export async function getVenueBySlug(slug: string): Promise<VenueRow | null> {
  if (!isSupabaseConfigured()) {
    return FIXTURE_VENUES.find((v) => v.slug === slug) ?? null;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("venues")
    .select(VENUE_COLUMNS)
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (error) throw new Error(`Failed to load venue: ${error.message}`);
  return (data as VenueRow) ?? null;
}

export async function listCategories(): Promise<ServiceCategoryRow[]> {
  if (!isSupabaseConfigured()) {
    return [...FIXTURE_CATEGORIES].sort((a, b) => a.sort_order - b.sort_order);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("service_categories")
    .select("id, key, name, sort_order, accent_hex")
    .order("sort_order");
  if (error) throw new Error(`Failed to load categories: ${error.message}`);
  return (data ?? []) as ServiceCategoryRow[];
}

/**
 * Active options relevant to the given venues: global rows (venue_id null) plus
 * anything venue-specific.
 */
export async function listOptions(venueIds: string[]): Promise<ServiceOptionRow[]> {
  if (!isSupabaseConfigured()) {
    return FIXTURE_OPTIONS.filter(
      (o) => o.venue_id === null || venueIds.includes(o.venue_id),
    );
  }

  const supabase = await createSupabaseServerClient();
  const scope =
    venueIds.length > 0
      ? `venue_id.is.null,venue_id.in.(${venueIds.join(",")})`
      : "venue_id.is.null";

  const { data, error } = await supabase
    .from("service_options")
    .select(OPTION_COLUMNS)
    .eq("is_active", true)
    .or(scope)
    .order("sort_order");
  if (error) throw new Error(`Failed to load service options: ${error.message}`);
  return (data ?? []) as ServiceOptionRow[];
}

/**
 * Options for one venue, keyed by category id.
 *
 * A venue-specific option replaces the global set for that category — a venue
 * that names its own caterer shouldn't also advertise the house default.
 */
function optionsForVenue(
  options: ServiceOptionRow[],
  categories: ServiceCategoryRow[],
  venueId: string,
): Map<string, ServiceOptionRow[]> {
  const grouped = new Map<string, ServiceOptionRow[]>();

  for (const category of categories) {
    const inCategory = options.filter((o) => o.category_id === category.id);
    const specific = inCategory.filter((o) => o.venue_id === venueId);
    const chosen =
      specific.length > 0 ? specific : inCategory.filter((o) => o.venue_id === null);
    grouped.set(
      category.id,
      chosen.slice().sort((a, b) => a.sort_order - b.sort_order),
    );
  }

  return grouped;
}

export function groupOptionsByCategory(
  options: ServiceOptionRow[],
  categories: ServiceCategoryRow[],
  venueId: string,
): Map<string, PricedOption[]> {
  const grouped = new Map<string, PricedOption[]>();
  for (const [id, rows] of optionsForVenue(options, categories, venueId)) {
    grouped.set(
      id,
      rows.map((o) => ({
        id: o.id,
        name: o.name,
        pricing_mode: o.pricing_mode,
        amount_cents: o.amount_cents,
      })),
    );
  }
  return grouped;
}

/** Every option row for one venue, with the subtitle the tiles display. */
export async function getVenueCatalog(venueId: string) {
  const categories = await listCategories();
  const options = await listOptions([venueId]);
  return { categories, byCategory: optionsForVenue(options, categories, venueId) };
}

/** The dates a venue can still be booked, from today forward. */
export async function listOpenDates(venueId: string, limit = 90): Promise<string[]> {
  if (!isSupabaseConfigured()) return fixtureOpenDates(venueId, limit);

  const supabase = await createSupabaseServerClient();
  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await supabase
    .from("venue_availability")
    .select("date")
    .eq("venue_id", venueId)
    .eq("status", "open")
    .gte("date", today)
    .order("date")
    .limit(limit);
  if (error) throw new Error(`Failed to load open dates: ${error.message}`);
  return (data ?? []).map((r) => r.date as string);
}

/** Distinct styles present in a region, for the filter chips. */
export async function listStyles(region = "DFW"): Promise<string[]> {
  if (!isSupabaseConfigured()) {
    return [
      ...new Set(FIXTURE_VENUES.filter((v) => v.region === region).map((v) => v.style)),
    ].sort();
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("venues")
    .select("style")
    .eq("region", region)
    .eq("is_published", true);
  if (error) throw new Error(`Failed to load styles: ${error.message}`);
  return [...new Set((data ?? []).map((r) => r.style as string))].sort();
}

/** A single venue by id. Used where a quote or booking references one. */
export async function getVenueById(venueId: string): Promise<VenueRow | null> {
  if (!isSupabaseConfigured()) {
    return FIXTURE_VENUES.find((v) => v.id === venueId) ?? null;
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("venues")
    .select(VENUE_COLUMNS)
    .eq("id", venueId)
    .maybeSingle();
  if (error) throw new Error(`Failed to load venue: ${error.message}`);
  return (data as VenueRow) ?? null;
}

/**
 * Whether a venue can still be booked on a given date.
 *
 * The bundle page accepts a date from the query string, so this has to be
 * checked server-side: a hand-edited URL must not be able to bundle against a
 * date that is taken, in the past, or inside the minimum lead time.
 */
export async function isDateBookable(venueId: string, iso: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return isFixtureDateOpen(venueId, iso);

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("venue_availability")
    .select("status")
    .eq("venue_id", venueId)
    .eq("date", iso)
    .maybeSingle();
  if (error) throw new Error(`Failed to check availability: ${error.message}`);
  return data?.status === "open";
}
