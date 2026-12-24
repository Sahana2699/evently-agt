/**
 * Questionnaire choices and the personalised tag-line built from them.
 *
 * Kept free of React and the browser so the copy can be unit tested: the
 * welcome screen is the first thing a new account sees, and a tag-line that
 * reads "Your  for null guests" would be a poor first impression.
 */

import type { Profile } from "@/lib/account";

export const EVENT_TYPES = [
  "Wedding",
  "Engagement party",
  "Rehearsal dinner",
  "Bridal or baby shower",
  "Birthday",
  "Anniversary",
  "Graduation",
  "Other celebration",
] as const;

export const VIBES = [
  { id: "Romantic", blurb: "Candlelight, florals, a slow first dance" },
  { id: "Rustic", blurb: "Barns, string lights, long farm tables" },
  { id: "Modern", blurb: "Clean lines, city views, a sharp menu" },
  { id: "Garden", blurb: "Open air, greenery, golden-hour photos" },
  { id: "Glam", blurb: "Ballrooms, champagne towers, black tie" },
  { id: "Intimate", blurb: "Small guest list, big feeling" },
] as const;

export const CITIES = ["Dallas", "Fort Worth", "Arlington", "Plano", "Frisco", "Elsewhere in DFW"] as const;

/** What each vibe promises, in the welcome screen's second line. */
const VIBE_PROMISE: Record<string, string> = {
  Romantic: "every candle, bloom and toast",
  Rustic: "the barn, the string lights and the long tables",
  Modern: "the view, the menu and every clean line",
  Garden: "the open air, the greenery and the golden hour",
  Glam: "the ballroom, the bar and the black-tie details",
  Intimate: "every small, deliberate detail",
};

function eventNoun(eventType: string): string {
  if (!eventType || eventType === "Other celebration") return "celebration";
  return eventType.toLowerCase();
}

export function daysUntil(isoDate: string, today: Date = new Date()): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const [y, m, d] = isoDate.split("-").map(Number);
  const target = Date.UTC(y, m - 1, d);
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((target - now) / 86_400_000);
}

/**
 * Evently's tag-line — "one place, one price, one deposit" — rewritten around
 * the event this person just described.
 */
export function personalTagline(profile: Profile, today: Date = new Date()) {
  const noun = eventNoun(profile.eventType);
  const vibe = profile.vibe ? `${profile.vibe.toLowerCase()} ` : "";
  const guests = profile.guestCount ? ` for ${profile.guestCount} guests` : "";
  const city = profile.city && !profile.city.startsWith("Elsewhere") ? ` in ${profile.city}` : "";

  const headline = `Your ${vibe}${noun}${guests}${city} — one place, one price, one deposit.`;

  const promise = VIBE_PROMISE[profile.vibe] ?? "the venue and everything around it";
  const days = daysUntil(profile.eventDate, today);
  const countdown =
    days === null || days < 0
      ? "Whenever the date lands, "
      : days === 0
        ? "It's today — "
        : `${days} day${days === 1 ? "" : "s"} to go, and `;

  const sub = `${countdown}we'll keep ${promise} behind a single running total.`;

  return { headline, sub: sub.charAt(0).toUpperCase() + sub.slice(1) };
}
