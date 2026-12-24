"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BudgetRail } from "@/components/booking/BudgetRail";
import { CategorySwatch, Kicker, cx } from "@/components/ui";
import { tintShadow, tintSurface } from "@/lib/color";
import { formatMoney } from "@/lib/money";
import {
  budgetStatus,
  lineItems,
  optionCost,
  quoteTotal,
  type PricedCategory,
  type PricedOption,
  type PricedVenue,
} from "@/lib/pricing";
import { persistBundle } from "@/app/venues/[slug]/actions";

export interface BuilderCategory extends PricedCategory {
  options: (PricedOption & { subtitle: string })[];
}

/**
 * The bundle builder.
 *
 * Selections are held locally and priced with the same `pricing.ts` the server
 * uses, so the rail responds instantly. Persistence is debounced and fire-and-
 * forget: a dropped save costs the couple nothing, because checkout reads the
 * quote row and recomputes the total from the catalog regardless.
 */
export function BundleBuilder({
  quoteId,
  venue,
  vendorCount,
  categories,
  initialSelections,
  guests,
  capCents,
  eventDate,
  checkoutHref,
}: {
  quoteId: string;
  venue: PricedVenue;
  vendorCount: number;
  categories: BuilderCategory[];
  initialSelections: Record<string, string>;
  guests: number;
  capCents: number;
  eventDate: string;
  checkoutHref: string;
}) {
  const [selections, setSelections] = useState(initialSelections);
  const [isNavigating, startNavigating] = useTransition();
  const router = useRouter();

  const optionById = useMemo(() => {
    const map = new Map<string, PricedOption & { subtitle: string }>();
    for (const category of categories) {
      for (const option of category.options) map.set(option.id, option);
    }
    return map;
  }, [categories]);

  const selected = useMemo(() => {
    const map = new Map<string, PricedOption>();
    for (const [categoryId, optionId] of Object.entries(selections)) {
      const option = optionById.get(optionId);
      if (option) map.set(categoryId, option);
    }
    return map;
  }, [selections, optionById]);

  const total = useMemo(
    () => quoteTotal(venue, [...selected.values()], guests),
    [venue, selected, guests],
  );
  const status = useMemo(
    () => budgetStatus(total, capCents, guests),
    [total, capCents, guests],
  );
  const items = useMemo(
    () => lineItems(venue, categories, selected, guests),
    [venue, categories, selected, guests],
  );

  // Debounce writes so dragging through options doesn't fire a request per click.
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Saves on mount too, not only on change: the date, guests and cap arrive in
  // the URL, and checkout, My event and the dashboard read the saved quote —
  // so stepping there from the rail must find this bundle, not stale defaults.
  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      void persistBundle({
        quoteId,
        selections,
        guestCount: guests,
        budgetCapCents: capCents,
        eventDate,
      });
    }, 600);

    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [quoteId, selections, guests, capCents, eventDate]);

  function pick(categoryId: string, optionId: string) {
    setSelections((prev) => ({ ...prev, [categoryId]: optionId }));
  }

  function reserve() {
    // Flush the pending save before leaving, so checkout reads current state.
    if (timer.current) clearTimeout(timer.current);
    startNavigating(async () => {
      await persistBundle({
        quoteId,
        selections,
        guestCount: guests,
        budgetCapCents: capCents,
        eventDate,
      });
      router.push(checkoutHref);
    });
  }

  return (
    <div className="flex flex-col gap-5 lg:flex-row">
      <div className="min-w-0 flex-1">
        <Kicker className="mb-4 text-[11px] text-[var(--ac-strong)]">
          BUILD YOUR BUNDLE
        </Kicker>

        {categories.map((category) => {
          const chosen = selections[category.id];
          return (
            <fieldset key={category.id} className="mb-5.5 border-0 p-0">
              <legend className="mb-2.5 flex w-full items-baseline justify-between">
                <span
                  className="flex items-center gap-2.5 text-[13px] font-semibold tracking-[0.04em]"
                  style={{ color: category.accent_hex }}
                >
                  <CategorySwatch hex={category.accent_hex} />
                  {category.name}
                </span>
                <span className="font-mono text-xs text-[var(--mut)]">
                  {formatMoney(
                    chosen && optionById.has(chosen)
                      ? optionCost(optionById.get(chosen)!, guests)
                      : 0,
                  )}
                </span>
              </legend>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {category.options.map((option) => {
                  const isSelected = chosen === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => pick(category.id, option.id)}
                      className={cx(
                        "rounded-2xl p-3.5 text-left transition-shadow duration-200",
                        isSelected ? "" : "bg-[var(--sf)] nm-1",
                      )}
                      style={
                        isSelected
                          ? {
                              background: tintSurface(category.accent_hex),
                              boxShadow: `inset 4px 4px 9px ${tintShadow(category.accent_hex)}, inset -4px -4px 9px var(--shl)`,
                            }
                          : undefined
                      }
                    >
                      <span className="mb-1.5 flex items-center gap-2">
                        {/* A filled dot, not just shadow direction, marks the choice. */}
                        <span
                          aria-hidden
                          className="h-[7px] w-[7px] shrink-0 rounded-full"
                          style={
                            isSelected
                              ? { background: category.accent_hex }
                              : { boxShadow: "inset 1px 1px 2px var(--shd)" }
                          }
                        />
                        <span className="text-[13px] font-semibold">
                          {option.name}
                        </span>
                      </span>
                      <span className="block text-[11.5px] font-medium text-[var(--mut)]">
                        {option.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          );
        })}
      </div>

      <BudgetRail
        status={status}
        items={items}
        guests={guests}
        vendorCount={vendorCount}
        onReserve={reserve}
        reserving={isNavigating}
      />
    </div>
  );
}
