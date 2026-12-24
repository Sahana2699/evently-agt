/**
 * Where the couple has been in the booking funnel.
 *
 * The rail used to link only the steps a page knew about, so on Discover the
 * "Build bundle", "Checkout" and "My event" steps were dead text — there was
 * no way back to a bundle without re-picking the venue. Each booking page now
 * records its own links in a cookie, and every page reads them back, so all
 * steps stay clickable and return to the last bundle, checkout or event.
 *
 * A cookie rather than localStorage because the rail and the dashboard are
 * Server Components and need it during render. It holds only same-origin
 * paths and a quote id — no prices — and every value is re-validated on read,
 * since the browser can edit it freely. Pages that use the quote id go through
 * `getQuote`, which still enforces ownership.
 */

export const JOURNEY_COOKIE = "evently_journey";
export const JOURNEY_MAX_AGE = 60 * 60 * 24 * 30;

export interface Journey {
  bundle?: string;
  checkout?: string;
  event?: string;
  quoteId?: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function safePath(value: unknown, prefix: string): string | undefined {
  return typeof value === "string" &&
    value.startsWith(prefix) &&
    !value.startsWith("//") &&
    value.length < 300
    ? value
    : undefined;
}

export function parseJourney(raw: string | undefined): Journey {
  if (!raw) return {};
  try {
    const data = JSON.parse(decodeURIComponent(raw));
    return {
      bundle: safePath(data.bundle, "/venues/"),
      checkout: safePath(data.checkout, "/checkout/"),
      event: safePath(data.event, "/events/"),
      quoteId: typeof data.quoteId === "string" && UUID.test(data.quoteId) ? data.quoteId : undefined,
    };
  } catch {
    return {};
  }
}

export function serializeJourney(journey: Journey): string {
  return encodeURIComponent(JSON.stringify(journey));
}
