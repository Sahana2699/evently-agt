import "server-only";

import { cookies } from "next/headers";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseAdminConfigured } from "@/lib/config";
import { FIXTURE_VENUES, fixtureOpenDates } from "@/lib/fixtures";
import type { QuoteRow } from "@/lib/supabase/types";
import { normalizeGuestCount } from "@/lib/pricing";
import { DEFAULT_BUDGET_CAP } from "@/lib/search-params";

/**
 * Quote lifecycle.
 *
 * A couple builds a bundle before they have an account — forcing sign-up ahead
 * of the budget builder would cut the funnel at its widest point. So a quote
 * starts anonymous, identified by a random token in an httpOnly cookie minted
 * by `src/proxy.ts`, and is claimed onto a user id at sign-in.
 *
 * Anonymous quotes match no RLS policy, which is deliberate: they are readable
 * only here, through the service role, and only after the caller has produced
 * the matching token. A guessed quote uuid gets nothing.
 *
 * Without Supabase, quotes live in a cookie instead. That keeps the bundle
 * builder fully usable — including persistence across reloads — before the
 * database exists.
 */

const ANON_COOKIE = "evently_quote_token";
const FIXTURE_COOKIE = "evently_fixture_quote";
const FIXTURE_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

const QUOTE_COLUMNS =
  "id, user_id, anon_token, venue_id, event_date, guest_count, budget_cap_cents, selections, status";

async function readAnonToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(ANON_COOKIE)?.value ?? null;
}

async function currentUserId(): Promise<string | null> {
  if (!isSupabaseAdminConfigured()) return null;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

// ---------------------------------------------------------------------------
// Fixture-backed quotes
// ---------------------------------------------------------------------------

/**
 * One deterministic quote per venue, so a bundle URL survives a restart.
 * Venue `00000000-…-101` maps to quote `ffffffff-…-101`.
 */
function fixtureQuoteId(venueId: string): string {
  return `ffffffff${venueId.slice(8)}`;
}

function fixtureVenueId(quoteId: string): string | null {
  const venueId = `00000000${quoteId.slice(8)}`;
  return FIXTURE_VENUES.some((v) => v.id === venueId) ? venueId : null;
}

type FixtureStore = Record<string, Partial<QuoteRow>>;

async function readFixtureStore(): Promise<FixtureStore> {
  const store = await cookies();
  const raw = store.get(FIXTURE_COOKIE)?.value;
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as FixtureStore) : {};
  } catch {
    // A malformed cookie should reset the bundle, not break the page.
    return {};
  }
}

/**
 * Writable only from a Server Action or Route Handler — Server Components
 * cannot set cookies, so reads never attempt a write.
 */
async function writeFixtureStore(next: FixtureStore): Promise<void> {
  const store = await cookies();
  store.set(FIXTURE_COOKIE, JSON.stringify(next), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: FIXTURE_COOKIE_MAX_AGE,
    path: "/",
  });
}

async function fixtureQuote(
  quoteId: string,
  defaults?: { eventDate: string; guestCount: number; budgetCapCents: number },
): Promise<QuoteRow | null> {
  const venueId = fixtureVenueId(quoteId);
  if (!venueId) return null;

  const saved = (await readFixtureStore())[quoteId] ?? {};
  const eventDate =
    saved.event_date ?? defaults?.eventDate ?? fixtureOpenDates(venueId, 1)[0];
  if (!eventDate) return null;

  return {
    id: quoteId,
    user_id: null,
    anon_token: await readAnonToken(),
    venue_id: venueId,
    event_date: eventDate,
    guest_count: normalizeGuestCount(saved.guest_count ?? defaults?.guestCount ?? 100),
    budget_cap_cents:
      saved.budget_cap_cents ?? defaults?.budgetCapCents ?? DEFAULT_BUDGET_CAP,
    selections: saved.selections ?? {},
    status: "draft",
  };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Load a quote the caller is entitled to see: their own if signed in, or an
 * anonymous one whose token matches their cookie.
 */
export async function getQuote(quoteId: string): Promise<QuoteRow | null> {
  if (!isSupabaseAdminConfigured()) return fixtureQuote(quoteId);

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("quotes")
    .select(QUOTE_COLUMNS)
    .eq("id", quoteId)
    .maybeSingle();

  if (error) throw new Error(`Failed to load quote: ${error.message}`);
  if (!data) return null;

  const quote = data as QuoteRow;
  const userId = await currentUserId();

  if (quote.user_id) {
    return quote.user_id === userId ? quote : null;
  }

  const token = await readAnonToken();
  return token && quote.anon_token === token ? quote : null;
}

/**
 * The couple's working quote for a venue — reused if one exists, so revisiting
 * a venue restores the bundle rather than starting over.
 */
export async function getOrCreateQuote(input: {
  venueId: string;
  eventDate: string;
  guestCount: number;
  budgetCapCents?: number;
}): Promise<QuoteRow> {
  if (!isSupabaseAdminConfigured()) {
    const quote = await fixtureQuote(fixtureQuoteId(input.venueId), {
      eventDate: input.eventDate,
      guestCount: input.guestCount,
      budgetCapCents: input.budgetCapCents ?? DEFAULT_BUDGET_CAP,
    });
    if (!quote) throw new Error("Unknown venue");
    return quote;
  }

  const admin = createSupabaseAdminClient();
  const userId = await currentUserId();
  const token = await readAnonToken();

  const existing = userId
    ? await admin
        .from("quotes")
        .select(QUOTE_COLUMNS)
        .eq("user_id", userId)
        .eq("venue_id", input.venueId)
        .eq("status", "draft")
        .maybeSingle()
    : token
      ? await admin
          .from("quotes")
          .select(QUOTE_COLUMNS)
          .eq("anon_token", token)
          .eq("venue_id", input.venueId)
          .eq("status", "draft")
          .maybeSingle()
      : { data: null, error: null };

  if (existing.error) {
    throw new Error(`Failed to load quote: ${existing.error.message}`);
  }
  if (existing.data) return existing.data as QuoteRow;

  const { data, error } = await admin
    .from("quotes")
    .insert({
      user_id: userId,
      anon_token: userId ? null : token,
      venue_id: input.venueId,
      event_date: input.eventDate,
      guest_count: normalizeGuestCount(input.guestCount),
      budget_cap_cents: input.budgetCapCents ?? DEFAULT_BUDGET_CAP,
      selections: {},
    })
    .select(QUOTE_COLUMNS)
    .single();

  if (error) throw new Error(`Failed to create quote: ${error.message}`);
  return data as QuoteRow;
}

/**
 * Persist bundle state. Call only from a Server Action or Route Handler — the
 * fixture path writes a cookie, which a Server Component may not do.
 *
 * Guest count is re-normalised here rather than trusted: it is a price input,
 * and this path is reachable from the browser.
 */
export async function saveQuote(
  quoteId: string,
  patch: {
    selections?: Record<string, string>;
    guestCount?: number;
    budgetCapCents?: number;
    eventDate?: string;
  },
): Promise<void> {
  if (!isSupabaseAdminConfigured()) {
    const venueId = fixtureVenueId(quoteId);
    if (!venueId) throw new Error("Quote not found");

    const store = await readFixtureStore();
    const current = store[quoteId] ?? {};
    store[quoteId] = {
      ...current,
      ...(patch.selections ? { selections: patch.selections } : {}),
      ...(patch.guestCount !== undefined
        ? { guest_count: normalizeGuestCount(patch.guestCount) }
        : {}),
      ...(patch.budgetCapCents !== undefined && patch.budgetCapCents >= 0
        ? { budget_cap_cents: Math.round(patch.budgetCapCents) }
        : {}),
      ...(patch.eventDate ? { event_date: patch.eventDate } : {}),
    };
    await writeFixtureStore(store);
    return;
  }

  const quote = await getQuote(quoteId);
  if (!quote) throw new Error("Quote not found");
  if (quote.status !== "draft") {
    // A converted quote backs a paid booking; editing it would desynchronise
    // the frozen line items from the record they came from.
    throw new Error("This quote has already been used for a booking");
  }

  const admin = createSupabaseAdminClient();
  const update: Record<string, unknown> = {};

  if (patch.selections) update.selections = patch.selections;
  if (patch.guestCount !== undefined) {
    update.guest_count = normalizeGuestCount(patch.guestCount);
  }
  if (patch.budgetCapCents !== undefined && patch.budgetCapCents >= 0) {
    update.budget_cap_cents = Math.round(patch.budgetCapCents);
  }
  if (patch.eventDate) update.event_date = patch.eventDate;
  if (Object.keys(update).length === 0) return;

  const { error } = await admin.from("quotes").update(update).eq("id", quoteId);
  if (error) throw new Error(`Failed to save quote: ${error.message}`);
}

/**
 * Attach any anonymous quotes to the user who just signed in.
 *
 * Called after auth so a couple who built a bundle, then signed in at checkout,
 * finds their work intact.
 */
export async function claimAnonymousQuotes(userId: string): Promise<void> {
  if (!isSupabaseAdminConfigured()) return;

  const token = await readAnonToken();
  if (!token) return;

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("quotes")
    .update({ user_id: userId, anon_token: null })
    .eq("anon_token", token)
    .is("user_id", null);

  if (error) throw new Error(`Failed to claim quotes: ${error.message}`);
}
