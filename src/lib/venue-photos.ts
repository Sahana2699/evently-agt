import type { VenueRow } from "@/lib/supabase/types";

/**
 * Venue photos.
 *
 * A venue's photo is its `hero_image_path`, an absolute image URL. The preview
 * catalog uses free-licence Unsplash photos chosen to match each venue's
 * style — they are stand-ins, not pictures of the real venues — so each one is
 * credited to its photographer here. Hosts must be allowed in
 * `images.remotePatterns` in next.config.ts.
 */

export const UNSPLASH = "https://images.unsplash.com";

interface PhotoCredit {
  alt: string;
  photographer: string;
  /** The photo's page on Unsplash. */
  href: string;
}

const CREDITS: Record<string, PhotoCredit> = {
  "room-on-main": {
    alt: "Sunlight through tall factory windows across rows of brick columns",
    photographer: "LISK OBE",
    href: "https://unsplash.com/photos/UMPvB9mI1Mw",
  },
  "marty-leonard-chapel": {
    alt: "A timber chapel with a lattice of wooden beams over the pews",
    photographer: "Yash Mannepalli",
    href: "https://unsplash.com/photos/yI60c6LGpyk",
  },
  "filter-building": {
    alt: "Rows of white ceremony chairs on a lawn at the water's edge",
    photographer: "Patti Black",
    href: "https://unsplash.com/photos/NR7dIkzFGn0",
  },
  "arlington-hall": {
    alt: "A white neoclassical mansion with a long colonnade and clipped hedges",
    photographer: "Nikita Kulikov",
    href: "https://unsplash.com/photos/Y_X69XvQoSE",
  },
  "bowden-events": {
    alt: "An outdoor ceremony with chairs and white florals lining a garden aisle",
    photographer: "Jonathan Borba",
    href: "https://unsplash.com/photos/EQcRRfDLIts",
  },
  "stockyards-ballroom": {
    alt: "A reception hall with dark wooden beams, crystal chandeliers and set tables",
    photographer: "DJFrancisco Perez",
    href: "https://unsplash.com/photos/XG-bLu2bxaI",
  },
};

export interface VenuePhoto {
  src: string;
  alt: string;
  credit: PhotoCredit | null;
}

/** The venue's photo, or null when it has none (the UI shows a placeholder). */
export function venuePhoto(venue: Pick<VenueRow, "slug" | "name" | "hero_image_path">): VenuePhoto | null {
  const src = venue.hero_image_path;
  if (!src || !/^https:\/\//.test(src)) return null;
  const credit = CREDITS[venue.slug] ?? null;
  return { src, alt: credit?.alt ?? venue.name, credit };
}
