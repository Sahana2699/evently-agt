import { describe, expect, it } from "vitest";
import { dollars, formatMoney } from "./money";
import {
  allInFrom,
  balanceAmount,
  balanceDueDate,
  budgetStatus,
  depositAmount,
  lineItems,
  MAX_GUESTS,
  MIN_GUESTS,
  normalizeGuestCount,
  optionCost,
  quoteTotal,
  type PricedCategory,
  type PricedOption,
  type PricedVenue,
} from "./pricing";

/**
 * Fixtures mirror the click-through prototype exactly, so these tests fail loudly
 * if the engine ever drifts from the numbers the design promises.
 */
const ROOM_ON_MAIN: PricedVenue = {
  id: "room-main",
  name: "The Room on Main",
  base_rate_cents: dollars(6500),
};

const CATEGORIES: PricedCategory[] = [
  { id: "c-catering", key: "catering", name: "Catering", sort_order: 1, accent_hex: "#B4685F" },
  { id: "c-liquor", key: "liquor", name: "Liquor", sort_order: 2, accent_hex: "#C08A3E" },
  { id: "c-photo", key: "photo", name: "Photography", sort_order: 3, accent_hex: "#7C8C6F" },
  { id: "c-decor", key: "decor", name: "Decor & florals", sort_order: 4, accent_hex: "#6E82A0" },
  { id: "c-ent", key: "ent", name: "Entertainment", sort_order: 5, accent_hex: "#9B6E8E" },
];

const PLATED: PricedOption = { id: "plated", name: "Plated dinner", pricing_mode: "per_guest", amount_cents: dollars(92) };
const BUFFET: PricedOption = { id: "buffet", name: "Buffet", pricing_mode: "per_guest", amount_cents: dollars(68) };
const FULL_BAR: PricedOption = { id: "full", name: "Full bar", pricing_mode: "per_guest", amount_cents: dollars(52) };
const DRY_EVENT: PricedOption = { id: "dry", name: "Dry event", pricing_mode: "per_guest", amount_cents: 0 };
const PHOTO_10HR: PricedOption = { id: "p10", name: "10hr + 2nd", pricing_mode: "flat", amount_cents: dollars(5400) };
const PHOTO_8HR: PricedOption = { id: "p8", name: "8 hours", pricing_mode: "flat", amount_cents: dollars(3800) };
const LUSH_FLORALS: PricedOption = { id: "d2", name: "Lush florals", pricing_mode: "flat", amount_cents: dollars(6200) };
const CLASSIC_DECOR: PricedOption = { id: "d1", name: "Classic", pricing_mode: "flat", amount_cents: dollars(2400) };
const DJ: PricedOption = { id: "e1", name: "DJ + MC", pricing_mode: "flat", amount_cents: dollars(1900) };

/** The prototype's default selection — the reference bundle. */
const SIGNATURE = [PLATED, FULL_BAR, PHOTO_10HR, LUSH_FLORALS, DJ];

const selectionOf = (options: PricedOption[]) =>
  new Map(CATEGORIES.map((c, i) => [c.id, options[i]]));

describe("optionCost", () => {
  it("scales a per-guest option with headcount", () => {
    expect(optionCost(PLATED, 100)).toBe(dollars(9200));
    expect(optionCost(PLATED, 200)).toBe(dollars(18400));
  });

  it("holds a flat option constant regardless of headcount", () => {
    expect(optionCost(PHOTO_10HR, 30)).toBe(dollars(5400));
    expect(optionCost(PHOTO_10HR, 400)).toBe(dollars(5400));
  });

  it("treats a zero-cost option (dry event) as included", () => {
    expect(optionCost(DRY_EVENT, 250)).toBe(0);
  });
});

describe("quoteTotal — the reference bundle", () => {
  // $6,500 venue + $9,200 plated + $5,200 full bar + $5,400 photo
  // + $6,200 florals + $1,900 DJ = $34,400
  it("matches the prototype at 100 guests", () => {
    expect(quoteTotal(ROOM_ON_MAIN, SIGNATURE, 100)).toBe(dollars(34400));
  });

  it("takes a 20% deposit of $6,880 on that total", () => {
    const total = quoteTotal(ROOM_ON_MAIN, SIGNATURE, 100);
    expect(depositAmount(total)).toBe(dollars(6880));
    expect(formatMoney(depositAmount(total))).toBe("$6,880");
  });

  it("leaves the balance as total minus deposit", () => {
    const total = quoteTotal(ROOM_ON_MAIN, SIGNATURE, 100);
    expect(balanceAmount(total)).toBe(dollars(27520));
    expect(depositAmount(total) + balanceAmount(total)).toBe(total);
  });

  it("scales only the per-guest lines when headcount doubles", () => {
    // Flat lines ($5,400 + $6,200 + $1,900) and the venue base are unchanged;
    // catering and bar double.
    expect(quoteTotal(ROOM_ON_MAIN, SIGNATURE, 200)).toBe(dollars(48800));
  });

  it("is just the base rate when nothing is bundled", () => {
    expect(quoteTotal(ROOM_ON_MAIN, [], 100)).toBe(dollars(6500));
  });
});

describe("depositAmount rounding", () => {
  it("never loses or invents a cent against the balance", () => {
    // An odd guest count that makes 20% land off a whole cent.
    for (const total of [1, 3, 7, 12345, 999_999, 3_440_001]) {
      expect(depositAmount(total) + balanceAmount(total)).toBe(total);
    }
  });

  it("rounds a half-cent up rather than truncating", () => {
    // 20% of 15 cents = 3.0; 20% of 17 cents = 3.4 -> 3
    expect(depositAmount(15)).toBe(3);
    expect(depositAmount(17)).toBe(3);
    // 20% of 18 cents = 3.6 -> 4
    expect(depositAmount(18)).toBe(4);
  });
});

describe("normalizeGuestCount", () => {
  it("clamps below the minimum and above the maximum", () => {
    expect(normalizeGuestCount(0)).toBe(MIN_GUESTS);
    expect(normalizeGuestCount(-500)).toBe(MIN_GUESTS);
    expect(normalizeGuestCount(10_000)).toBe(MAX_GUESTS);
  });

  it("snaps to the 10-guest stepper grid", () => {
    expect(normalizeGuestCount(104)).toBe(100);
    expect(normalizeGuestCount(105)).toBe(110);
    expect(normalizeGuestCount(107)).toBe(110);
  });

  it("rejects non-finite input rather than producing NaN pricing", () => {
    expect(normalizeGuestCount(Number.NaN)).toBe(MIN_GUESTS);
    expect(normalizeGuestCount(Number.POSITIVE_INFINITY)).toBe(MAX_GUESTS);
  });

  it("leaves valid counts untouched", () => {
    expect(normalizeGuestCount(100)).toBe(100);
    expect(normalizeGuestCount(MIN_GUESTS)).toBe(MIN_GUESTS);
    expect(normalizeGuestCount(MAX_GUESTS)).toBe(MAX_GUESTS);
  });
});

describe("budgetStatus", () => {
  const total = quoteTotal(ROOM_ON_MAIN, SIGNATURE, 100);
  const cap = dollars(40000);

  it("reports the prototype's under-budget state", () => {
    const s = budgetStatus(total, cap, 100);
    expect(s.isOverBudget).toBe(false);
    expect(s.remaining).toBe(dollars(5600));
    expect(s.perGuest).toBe(dollars(344));
    expect(s.fillPercent).toBeCloseTo(86, 0);
  });

  it("treats landing exactly on the cap as within budget", () => {
    const s = budgetStatus(cap, cap, 100);
    expect(s.isOverBudget).toBe(false);
    expect(s.remaining).toBe(0);
    expect(s.fillPercent).toBe(100);
  });

  it("flags one cent over the cap as over budget", () => {
    const s = budgetStatus(cap + 1, cap, 100);
    expect(s.isOverBudget).toBe(true);
    expect(s.remaining).toBe(-1);
  });

  it("clamps the gauge at 100% so it cannot overflow its track", () => {
    const s = budgetStatus(dollars(90000), cap, 200);
    expect(s.fillPercent).toBe(100);
    expect(s.isOverBudget).toBe(true);
  });

  it("does not divide by zero when guests or cap are absent", () => {
    const s = budgetStatus(total, 0, 0);
    expect(s.perGuest).toBe(0);
    expect(s.fillPercent).toBe(0);
  });
});

describe("lineItems", () => {
  const items = lineItems(ROOM_ON_MAIN, CATEGORIES, selectionOf(SIGNATURE), 100);

  it("puts the venue first, then categories in sort order", () => {
    expect(items.map((i) => i.name)).toEqual([
      "The Room on Main",
      "Catering",
      "Liquor",
      "Photography",
      "Decor & florals",
      "Entertainment",
    ]);
  });

  it("sums to the quote total, so the rail and the charge can never disagree", () => {
    const sum = items.reduce((s, i) => s + i.amount_cents, 0);
    expect(sum).toBe(quoteTotal(ROOM_ON_MAIN, SIGNATURE, 100));
  });

  it("carries each category's accent for the rail dots and roster", () => {
    expect(items[1].accent_hex).toBe("#B4685F");
    expect(items[5].accent_hex).toBe("#9B6E8E");
  });

  it("skips categories with nothing selected", () => {
    const partial = new Map([[CATEGORIES[0].id, PLATED]]);
    const result = lineItems(ROOM_ON_MAIN, CATEGORIES, partial, 100);
    expect(result).toHaveLength(2);
    expect(result[1].name).toBe("Catering");
  });

  it("ignores the order categories are passed in", () => {
    const shuffled = [...CATEGORIES].reverse();
    const result = lineItems(ROOM_ON_MAIN, shuffled, selectionOf(SIGNATURE), 100);
    expect(result.map((i) => i.categoryKey)).toEqual([
      null, "catering", "liquor", "photo", "decor", "ent",
    ]);
  });
});

describe("allInFrom", () => {
  it("uses the cheapest option in every category", () => {
    const byCategory = new Map([
      ["c-catering", [PLATED, BUFFET]],
      ["c-liquor", [FULL_BAR, DRY_EVENT]],
      ["c-photo", [PHOTO_10HR, PHOTO_8HR]],
      ["c-decor", [LUSH_FLORALS, CLASSIC_DECOR]],
      ["c-ent", [DJ]],
    ]);
    // $6,500 + $6,800 buffet + $0 dry + $3,800 photo + $2,400 decor + $1,900 DJ
    expect(allInFrom(ROOM_ON_MAIN, byCategory, 100)).toBe(dollars(21400));
  });

  it("skips empty categories instead of throwing on Math.min of nothing", () => {
    const byCategory = new Map([["c-catering", []], ["c-ent", [DJ]]]);
    expect(allInFrom(ROOM_ON_MAIN, byCategory, 100)).toBe(dollars(8400));
  });
});

describe("balanceDueDate", () => {
  it("falls 30 days before the event", () => {
    const due = balanceDueDate(new Date("2026-10-17T00:00:00Z"));
    expect(due.toISOString().slice(0, 10)).toBe("2026-09-17");
  });

  it("crosses a month boundary correctly", () => {
    const due = balanceDueDate(new Date("2027-01-15T00:00:00Z"));
    expect(due.toISOString().slice(0, 10)).toBe("2026-12-16");
  });

  it("does not mutate the date it was given", () => {
    const event = new Date("2026-10-17T00:00:00Z");
    balanceDueDate(event);
    expect(event.toISOString().slice(0, 10)).toBe("2026-10-17");
  });
});

describe("formatMoney", () => {
  it("renders whole dollars with thousands separators", () => {
    expect(formatMoney(dollars(34400))).toBe("$34,400");
    expect(formatMoney(dollars(6500))).toBe("$6,500");
    expect(formatMoney(0)).toBe("$0");
  });
});
