/**
 * The Discover hub's eight service categories.
 *
 * Each maps onto what the catalog actually holds: venues (split by ceremony or
 * reception), or one or more service-option categories by `key`. Categories
 * with no `serviceKeys` have nothing bookable yet and show an empty state —
 * the card says "Coming soon" rather than inventing a provider count.
 *
 * `color` is the category's accent from the Discover spec. `ink` is the icon
 * colour that reads on it (3:1 or better): the light accents take dark ink.
 */

export type CategoryId =
  | "venue"
  | "reception"
  | "catering"
  | "photo"
  | "music"
  | "flowers"
  | "cake"
  | "beauty";

export interface DiscoverCategory {
  id: CategoryId;
  title: string;
  tagline: string;
  description: string;
  color: string;
  ink: "light" | "dark";
  /** Catalog category keys this card covers, with a label for each group. */
  serviceKeys: { key: string; label: string }[];
}

export const DISCOVER_CATEGORIES: DiscoverCategory[] = [
  {
    id: "venue",
    title: "Venue & ceremony",
    tagline: "Find your perfect ceremony venue",
    description: "Chapel, garden, lakeside or estate",
    color: "#1F3A5F",
    ink: "light",
    serviceKeys: [],
  },
  {
    id: "reception",
    title: "Reception venue",
    tagline: "Ballrooms, halls, lofts & more",
    description: "Ballroom, loft, estate or lakeside hall",
    color: "#D4A574",
    ink: "dark",
    serviceKeys: [],
  },
  {
    id: "catering",
    title: "Catering & bar",
    tagline: "Food, drinks & staff",
    description: "Buffet, family style or plated, plus bar service",
    color: "#FF6B6B",
    ink: "dark",
    serviceKeys: [
      { key: "catering", label: "Food" },
      { key: "liquor", label: "Bar" },
    ],
  },
  {
    id: "photo",
    title: "Photography & video",
    tagline: "Capture every moment",
    description: "Photographers, second shooters and film",
    color: "#7B3FF2",
    ink: "light",
    serviceKeys: [{ key: "photo", label: "Photo & film" }],
  },
  {
    id: "music",
    title: "Music & entertainment",
    tagline: "Set the mood & vibe",
    description: "DJs, live bands and ceremony strings",
    color: "#E95D8A",
    ink: "light",
    serviceKeys: [{ key: "ent", label: "Music" }],
  },
  {
    id: "flowers",
    title: "Florals & decor",
    tagline: "Blooms & arrangements",
    description: "Centrepieces, installations and styling",
    color: "#D65F7D",
    ink: "light",
    serviceKeys: [{ key: "decor", label: "Decor & florals" }],
  },
  {
    id: "cake",
    title: "Cake & desserts",
    tagline: "Sweet endings",
    description: "Wedding cakes, dessert bars and macarons",
    color: "#F4D8A8",
    ink: "dark",
    serviceKeys: [],
  },
  {
    id: "beauty",
    title: "Hair, makeup & styling",
    tagline: "Look & feel your best",
    description: "Hair and makeup for the couple and wedding party",
    color: "#9D7BA8",
    ink: "light",
    serviceKeys: [],
  },
];

export function findCategory(id: string): DiscoverCategory | undefined {
  return DISCOVER_CATEGORIES.find((c) => c.id === id);
}

/** Ceremony and reception, as the venue chooser presents them. */
export const VENUE_USES = {
  ceremony: {
    title: "Ceremony venue",
    description: "Chapel, garden, lakeside or estate lawn",
    color: "#1F3A5F",
  },
  reception: {
    title: "Reception venue",
    description: "Ballroom, loft, estate or lakeside hall",
    color: "#1F3A5F",
  },
} as const;
