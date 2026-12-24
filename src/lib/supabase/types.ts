/**
 * Database row shapes.
 *
 * Hand-written for now and kept deliberately narrow — only the columns the app
 * reads. Once the schema settles, replace with
 * `supabase gen types typescript --linked > src/lib/supabase/types.ts`.
 */

import type { PricingMode } from "@/lib/pricing";

export type AvailabilityStatus = "open" | "held" | "booked";
export type QuoteStatus = "draft" | "pending_payment" | "converted" | "abandoned";
export type BookingStatus = "pending" | "deposit_paid" | "cancelled";

export interface VenueRow {
  id: string;
  slug: string;
  name: string;
  city: string;
  region: string;
  style: string;
  capacity: number;
  base_rate_cents: number;
  has_outdoor: boolean;
  hero_image_path: string | null;
  description: string | null;
}

export interface ServiceCategoryRow {
  id: string;
  key: string;
  name: string;
  sort_order: number;
  accent_hex: string;
}

export interface ServiceOptionRow {
  id: string;
  venue_id: string | null;
  category_id: string;
  name: string;
  subtitle: string;
  pricing_mode: PricingMode;
  amount_cents: number;
  sort_order: number;
}

export interface QuoteRow {
  id: string;
  user_id: string | null;
  anon_token: string | null;
  venue_id: string;
  event_date: string;
  guest_count: number;
  budget_cap_cents: number;
  selections: Record<string, string>;
  status: QuoteStatus;
}

/** A frozen line on a booking. Never recomputed from the live catalog. */
export interface FrozenLineItem {
  categoryKey: string | null;
  name: string;
  amount_cents: number;
  accent_hex: string;
}

export interface BookingRow {
  id: string;
  quote_id: string;
  user_id: string;
  venue_id: string;
  event_date: string;
  guest_count: number;
  line_items: FrozenLineItem[];
  total_cents: number;
  deposit_cents: number;
  balance_cents: number;
  balance_due_date: string;
  stripe_payment_intent_id: string;
  status: BookingStatus;
}
