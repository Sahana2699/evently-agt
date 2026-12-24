import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { dollars } from "./money";
import {
  FIXTURE_CATEGORIES,
  FIXTURE_OPTIONS,
  FIXTURE_VENUES,
  fixtureOpenDates,
  isFixtureDateOpen,
} from "./fixtures";
import {
  BALANCE_DUE_DAYS_BEFORE_EVENT,
  balanceDueDate,
  depositAmount,
  MIN_BOOKING_LEAD_DAYS,
  quoteTotal,
  type PricedOption,
} from "./pricing";

/**
 * Fixtures stand in for the database until Supabase exists, so a screen built
 * against them has to show the figures the database will later produce. These
 * tests parse `supabase/seed.sql` and compare, so the two can't drift silently.
 */

const seed = readFileSync(
  path.join(import.meta.dirname, "..", "..", "supabase", "seed.sql"),
  "utf8",
);

/** Option names carry regex metacharacters — "10hr + 2nd", "Decor & florals". */
const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

describe("fixtures match supabase/seed.sql", () => {
  it("has the same venues at the same base rates", () => {
    for (const venue of FIXTURE_VENUES) {
      // e.g. ('room-on-main', 'The Room on Main', ... 6500 * 100, ...)
      const row = new RegExp(
        `\\('${venue.slug}',\\s*'([^']+)',\\s*'([^']+)',\\s*'DFW',\\s*'([^']+)',\\s*\\n?\\s*(\\d+),\\s*(\\d+) \\* 100`,
      ).exec(seed);

      expect(row, `no seed row for ${venue.slug}`).not.toBeNull();
      expect(row![1]).toBe(venue.name);
      expect(row![2]).toBe(venue.city);
      expect(row![3]).toBe(venue.style);
      expect(Number(row![4])).toBe(venue.capacity);
      expect(dollars(Number(row![5]))).toBe(venue.base_rate_cents);
    }
  });

  it("seeds no venue the fixtures are missing", () => {
    const seededSlugs = [...seed.matchAll(/\('([a-z-]+)', '[^']+', '[^']+', 'DFW'/g)].map(
      (m) => m[1],
    );
    expect(seededSlugs.sort()).toEqual(FIXTURE_VENUES.map((v) => v.slug).sort());
  });

  it("has the same five categories with the same accents", () => {
    for (const category of FIXTURE_CATEGORIES) {
      const row = new RegExp(
        `\\('${category.key}',\\s*'([^']+)',\\s*(\\d+),\\s*'(#[0-9A-Fa-f]{6})'\\)`,
      ).exec(seed);
      expect(row, `no seed row for ${category.key}`).not.toBeNull();
      expect(row![1]).toBe(category.name);
      expect(Number(row![2])).toBe(category.sort_order);
      expect(row![3]).toBe(category.accent_hex);
    }
  });

  it("has the same fifteen options at the same prices", () => {
    expect(FIXTURE_OPTIONS).toHaveLength(15);

    for (const option of FIXTURE_OPTIONS) {
      const key = FIXTURE_CATEGORIES.find((c) => c.id === option.category_id)!.key;
      // e.g. ('catering', 'Plated dinner', '$92 / guest', 'per_guest', 92 * 100, 3)
      const row = new RegExp(
        `\\('${key}',\\s*'${escapeRegex(option.name)}',\\s*'([^']+)',\\s*'(per_guest|flat)',\\s*(\\d+)(?: \\* 100)?,\\s*(\\d+)\\)`,
      ).exec(seed);

      expect(row, `no seed row for ${key}/${option.name}`).not.toBeNull();
      expect(row![1]).toBe(option.subtitle);
      expect(row![2]).toBe(option.pricing_mode);

      // The zero-cost dry event is written as a bare 0, everything else as
      // `<dollars> * 100`.
      const amount = Number(row![3]);
      expect(option.amount_cents).toBe(amount === 0 ? 0 : dollars(amount));
      expect(Number(row![4])).toBe(option.sort_order);
    }
  });
});

describe("fixture pricing reproduces the design's reference bundle", () => {
  it("prices The Room on Main at $34,400 with the prototype's selections", () => {
    const venue = FIXTURE_VENUES.find((v) => v.slug === "room-on-main")!;
    const pick = (name: string): PricedOption => {
      const o = FIXTURE_OPTIONS.find((x) => x.name === name)!;
      return {
        id: o.id,
        name: o.name,
        pricing_mode: o.pricing_mode,
        amount_cents: o.amount_cents,
      };
    };

    const total = quoteTotal(
      venue,
      [
        pick("Plated dinner"),
        pick("Full bar"),
        pick("10hr + 2nd"),
        pick("Lush florals"),
        pick("DJ + MC"),
      ],
      100,
    );

    expect(total).toBe(dollars(34400));
    expect(depositAmount(total)).toBe(dollars(6880));
  });
});

describe("fixture availability", () => {
  const venueId = FIXTURE_VENUES[0].id;

  it("offers open dates within the 18-month window", () => {
    const dates = fixtureOpenDates(venueId, 10);
    expect(dates).toHaveLength(10);
    expect(dates).toEqual([...dates].sort());
  });

  it("reports every returned date as open", () => {
    for (const date of fixtureOpenDates(venueId, 30)) {
      expect(isFixtureDateOpen(venueId, date)).toBe(true);
    }
  });

  it("closes dates in the past and beyond the window", () => {
    expect(isFixtureDateOpen(venueId, "2020-01-01")).toBe(false);
    expect(isFixtureDateOpen(venueId, "2099-01-01")).toBe(false);
  });

  it("takes some weekend dates so the availability filter does something", () => {
    const open = fixtureOpenDates(venueId, 548).length;
    expect(open).toBeGreaterThan(400);
    expect(open).toBeLessThan(548);
  });
});

describe("minimum booking lead time", () => {
  const venueId = FIXTURE_VENUES[0].id;
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const daysFromToday = (n: number) => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + n);
    return iso(d);
  };

  it("exceeds the balance window, so a balance is never due before the deposit", () => {
    // The invariant this whole constant exists to protect.
    expect(MIN_BOOKING_LEAD_DAYS).toBeGreaterThan(BALANCE_DUE_DAYS_BEFORE_EVENT);
  });

  it("refuses today and anything inside the lead time", () => {
    expect(isFixtureDateOpen(venueId, daysFromToday(0))).toBe(false);
    expect(isFixtureDateOpen(venueId, daysFromToday(1))).toBe(false);
    expect(isFixtureDateOpen(venueId, daysFromToday(MIN_BOOKING_LEAD_DAYS - 1))).toBe(false);
  });

  it("never offers a date whose balance would already be overdue", () => {
    const today = iso(new Date());
    for (const date of fixtureOpenDates(venueId, 40)) {
      const due = balanceDueDate(new Date(`${date}T00:00:00Z`)).toISOString().slice(0, 10);
      expect(due > today).toBe(true);
    }
  });
});
