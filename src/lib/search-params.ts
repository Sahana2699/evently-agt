/**
 * Discover filter state lives in the URL.
 *
 * Two reasons: a filtered search is shareable (a couple sends "these six venues
 * on Oct 17" to their family), and the page stays a Server Component with no
 * client-side filter state to keep in sync.
 */

import { z } from "zod";
import { dollars, type Cents } from "@/lib/money";
import { normalizeGuestCount } from "@/lib/pricing";

export const DEFAULT_GUESTS = 100;
export const DEFAULT_BUDGET_CAP: Cents = dollars(40000);

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const schema = z.object({
  date: isoDate.optional(),
  guests: z.coerce.number().optional(),
  cap: z.coerce.number().optional(),
  style: z.string().min(1).max(60).optional(),
  outdoor: z.enum(["1"]).optional(),
  maxBase: z.coerce.number().optional(),
  use: z.enum(["ceremony", "reception"]).optional(),
});

export interface DiscoverParams {
  date?: string;
  guests: number;
  capCents: Cents;
  style?: string;
  outdoor: boolean;
  maxBaseCents?: Cents;
  /** Ceremony or reception venues; unset lists every venue. */
  use?: "ceremony" | "reception";
}

/**
 * Parse the query string, discarding anything malformed rather than throwing —
 * a hand-edited URL should degrade to the default view, not a 500.
 */
export function parseDiscoverParams(
  raw: Record<string, string | string[] | undefined>,
): DiscoverParams {
  const flat: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(raw)) {
    flat[key] = Array.isArray(value) ? value[0] : value;
  }

  const parsed = schema.safeParse(flat);
  const data = parsed.success ? parsed.data : {};

  return {
    date: data.date,
    guests: normalizeGuestCount(data.guests ?? DEFAULT_GUESTS),
    // Dollars in the URL, cents internally — a shareable link shouldn't read
    // "cap=4000000".
    capCents: data.cap && data.cap > 0 ? dollars(data.cap) : DEFAULT_BUDGET_CAP,
    style: data.style,
    outdoor: data.outdoor === "1",
    maxBaseCents: data.maxBase && data.maxBase > 0 ? dollars(data.maxBase) : undefined,
    use: data.use,
  };
}

/** Build a Discover URL from the current params plus an override. */
export function discoverHref(
  current: DiscoverParams,
  patch: Partial<Record<"date" | "guests" | "cap" | "style" | "outdoor" | "maxBase" | "use", string | number | boolean | undefined>>,
): string {
  const params = new URLSearchParams();

  const merged = {
    date: current.date,
    guests: current.guests,
    cap: current.capCents / 100,
    style: current.style,
    outdoor: current.outdoor,
    maxBase: current.maxBaseCents ? current.maxBaseCents / 100 : undefined,
    use: current.use,
    ...patch,
  };

  if (merged.date) params.set("date", String(merged.date));
  if (merged.guests && merged.guests !== DEFAULT_GUESTS) {
    params.set("guests", String(merged.guests));
  }
  if (merged.cap && dollars(Number(merged.cap)) !== DEFAULT_BUDGET_CAP) {
    params.set("cap", String(merged.cap));
  }
  if (merged.style) params.set("style", String(merged.style));
  if (merged.outdoor) params.set("outdoor", "1");
  if (merged.maxBase) params.set("maxBase", String(merged.maxBase));
  if (merged.use) params.set("use", String(merged.use));

  const qs = params.toString();
  return qs ? `/venues?${qs}` : "/venues";
}

/**
 * A Discover hub URL (or one of its category pages) carrying only the event
 * details — date, guests, budget — not the venue-list filters.
 */
export function hubHref(current: DiscoverParams, path = "/discover"): string {
  const params = new URLSearchParams();
  if (current.date) params.set("date", current.date);
  if (current.guests !== DEFAULT_GUESTS) params.set("guests", String(current.guests));
  if (current.capCents !== DEFAULT_BUDGET_CAP) params.set("cap", String(current.capCents / 100));
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}
