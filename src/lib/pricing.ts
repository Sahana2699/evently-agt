/**
 * The pricing engine — the single source of truth for every number Evently shows.
 *
 * Ported from the click-through prototype (documents/EVENTLY HTML MOCK UP.html:397-404),
 * converted from floating-point dollars to integer cents.
 *
 * The budget rail, venue cards, order summary, checkout, and event dashboard all
 * call these functions. Nothing recomputes money on its own — an all-in price we
 * can't reproduce identically on the server is the one bug this product cannot ship.
 */

import type { Cents } from "./money";

export const DEPOSIT_RATE = 0.2;
/** Balance falls due 30 days before the event (prototype: "Balance due 30 days out"). */
export const BALANCE_DUE_DAYS_BEFORE_EVENT = 30;

/**
 * How far out the nearest bookable date sits.
 *
 * This **must** exceed `BALANCE_DUE_DAYS_BEFORE_EVENT`, or a booking's balance
 * falls due before the deposit is even taken. It also reflects reality: no
 * venue turns around a 200-guest wedding on a fortnight's notice, and every
 * bundled vendor needs lead time of their own.
 */
export const MIN_BOOKING_LEAD_DAYS = 60;

export const MIN_GUESTS = 30;
export const MAX_GUESTS = 400;
export const GUEST_STEP = 10;

export type PricingMode = "per_guest" | "flat";

export interface PricedOption {
  id: string;
  name: string;
  pricing_mode: PricingMode;
  amount_cents: Cents;
}

export interface PricedVenue {
  id: string;
  name: string;
  base_rate_cents: Cents;
}

export interface PricedCategory {
  id: string;
  key: string;
  name: string;
  sort_order: number;
  accent_hex: string;
}

export interface LineItem {
  /** `null` for the venue line, which has no category. */
  categoryKey: string | null;
  name: string;
  amount_cents: Cents;
  accent_hex: string;
}

/** The venue line always renders in the primary clay accent. */
export const VENUE_ACCENT_HEX = "#B4685F";

/**
 * Clamp a guest count into the bookable range and onto the stepper grid.
 *
 * Guest count is a price input, so this runs on the server too — a tampered
 * client value must never be able to lower the deposit.
 */
export function normalizeGuestCount(guests: number): number {
  // Only NaN needs an early exit — it survives every comparison below. ±Infinity
  // is left to the clamp, which resolves it to the nearer bound.
  if (Number.isNaN(guests)) return MIN_GUESTS;
  const snapped = Math.round(guests / GUEST_STEP) * GUEST_STEP;
  return Math.max(MIN_GUESTS, Math.min(MAX_GUESTS, snapped));
}

/** A flat option costs the same at any headcount; a per-guest option scales. */
export function optionCost(option: PricedOption, guests: number): Cents {
  return option.pricing_mode === "flat"
    ? option.amount_cents
    : option.amount_cents * guests;
}

/** Venue base rate plus one selected option per category. */
export function quoteTotal(
  venue: PricedVenue,
  options: PricedOption[],
  guests: number,
): Cents {
  return options.reduce(
    (sum, option) => sum + optionCost(option, guests),
    venue.base_rate_cents,
  );
}

/** 20% of the event total, taken as a single deposit at checkout. */
export function depositAmount(total: Cents): Cents {
  return Math.round(total * DEPOSIT_RATE);
}

/** What's owed after the deposit clears. */
export function balanceAmount(total: Cents): Cents {
  return total - depositAmount(total);
}

/**
 * The rail and roster read top-to-bottom: venue first, then categories in
 * `sort_order`. `selected` maps a category id to the chosen option.
 */
export function lineItems(
  venue: PricedVenue,
  categories: PricedCategory[],
  selected: Map<string, PricedOption>,
  guests: number,
): LineItem[] {
  const items: LineItem[] = [
    {
      categoryKey: null,
      name: venue.name,
      amount_cents: venue.base_rate_cents,
      accent_hex: VENUE_ACCENT_HEX,
    },
  ];

  for (const category of [...categories].sort((a, b) => a.sort_order - b.sort_order)) {
    const option = selected.get(category.id);
    if (!option) continue;
    items.push({
      categoryKey: category.key,
      name: category.name,
      amount_cents: optionCost(option, guests),
      accent_hex: category.accent_hex,
    });
  }

  return items;
}

export interface BudgetStatus {
  total: Cents;
  perGuest: Cents;
  deposit: Cents;
  balance: Cents;
  cap: Cents;
  /** 0-100, clamped — the gauge never overflows its track. */
  fillPercent: number;
  isOverBudget: boolean;
  /** Positive when under cap, negative when over. */
  remaining: Cents;
}

/** Everything the budget rail needs, derived in one place. */
export function budgetStatus(
  total: Cents,
  cap: Cents,
  guests: number,
): BudgetStatus {
  const deposit = depositAmount(total);
  return {
    total,
    perGuest: guests > 0 ? Math.round(total / guests) : 0,
    deposit,
    balance: total - deposit,
    cap,
    fillPercent: cap > 0 ? Math.min(100, (total / cap) * 100) : 0,
    // Landing exactly on the cap is within budget, not over.
    isOverBudget: total > cap,
    remaining: cap - total,
  };
}

/** Balance due date, 30 days before the event. */
export function balanceDueDate(eventDate: Date): Date {
  const due = new Date(eventDate);
  due.setUTCDate(due.getUTCDate() - BALANCE_DUE_DAYS_BEFORE_EVENT);
  return due;
}

/**
 * The "ALL-IN" figure on a venue card: base rate plus the cheapest active
 * option in every category.
 *
 * The prototype hardcoded this to specific options (mockup line 480). Deriving
 * it from live inventory keeps the promise honest as the catalog changes — the
 * number a card advertises is one a couple can actually reach.
 */
export function allInFrom(
  venue: PricedVenue,
  optionsByCategory: Map<string, PricedOption[]>,
  guests: number,
): Cents {
  let total = venue.base_rate_cents;
  for (const options of optionsByCategory.values()) {
    if (options.length === 0) continue;
    total += Math.min(...options.map((o) => optionCost(o, guests)));
  }
  return total;
}

/**
 * The bundle a quote starts on: the cheapest option in every category.
 *
 * Chosen so the builder's opening total equals the "all-in from" figure the
 * venue card advertised — opening on a pricier default would make that price
 * read as bait.
 *
 * Both the builder and the server-side pricing call this, which is the point:
 * a quote with no saved selections is still worth a real bundle, and the two
 * sides must agree on which one. If they didn't, a couple could see one total
 * on the rail and a smaller one at checkout.
 */
export function defaultSelections(
  categories: PricedCategory[],
  optionsByCategory: Map<string, PricedOption[]>,
): Record<string, string> {
  const selections: Record<string, string> = {};
  for (const category of categories) {
    const options = optionsByCategory.get(category.id) ?? [];
    if (options.length === 0) continue;
    selections[category.id] = options.reduce((cheapest, option) =>
      option.amount_cents < cheapest.amount_cents ? option : cheapest,
    ).id;
  }
  return selections;
}
