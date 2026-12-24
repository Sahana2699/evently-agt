"use client";

import { Gauge, Kicker, LineDot, NmButton, NmInset } from "@/components/ui";
import { formatMoney } from "@/lib/money";
import type { BudgetStatus, LineItem } from "@/lib/pricing";

/**
 * The live budget rail.
 *
 * This is the product's core claim made visible: one running total, every line
 * itemised, and the deposit stated before anyone is asked to pay. It re-renders
 * on every selection change with no network round trip.
 */
export function BudgetRail({
  status,
  items,
  guests,
  vendorCount,
  onReserve,
  reserving = false,
}: {
  status: BudgetStatus;
  items: LineItem[];
  guests: number;
  vendorCount: number;
  onReserve?: () => void;
  reserving?: boolean;
}) {
  return (
    <div className="flex w-full flex-col rounded-3xl bg-[var(--sf)] nm-3 p-6 lg:w-[318px] lg:shrink-0">
      <Kicker className="mb-3.5">LIVE BUDGET</Kicker>

      <div className="mb-1 text-[40px] font-semibold leading-none tracking-[-0.03em]">
        {formatMoney(status.total)}
      </div>
      <div className="mb-4.5 text-xs font-medium text-[var(--mut)]">
        {formatMoney(status.perGuest)} per guest · {guests} guests
      </div>

      <Gauge
        percent={status.fillPercent}
        over={status.isOverBudget}
        label={`Budget used: ${formatMoney(status.total)} of ${formatMoney(status.cap)}`}
      />

      <div className="mt-2.5 mb-5 flex justify-between text-[11.5px] font-medium text-[var(--mut)]">
        <span>Budget {formatMoney(status.cap)}</span>
        {/* Colour carries the state on the gauge; this text states it outright. */}
        <span
          className={
            status.isOverBudget
              ? "font-semibold text-[var(--ac-strong)]"
              : "font-semibold text-[var(--ac2-strong)]"
          }
        >
          {status.isOverBudget
            ? `${formatMoney(-status.remaining)} over`
            : `${formatMoney(status.remaining)} left`}
        </span>
      </div>

      <ul className="mb-5 flex flex-col gap-2.5">
        {items.map((item) => (
          <li
            key={`${item.categoryKey ?? "venue"}-${item.name}`}
            className="flex items-center justify-between gap-2.5"
          >
            <span className="flex items-center gap-2 text-[12.5px] font-medium text-[var(--tx2)]">
              <LineDot hex={item.accent_hex} />
              {item.name}
            </span>
            <span className="font-mono text-[12.5px] font-semibold">
              {formatMoney(item.amount_cents)}
            </span>
          </li>
        ))}
      </ul>

      <NmInset size="sm" className="mb-4 rounded-[18px] p-4">
        <div className="mb-1.5 flex justify-between gap-2">
          <span className="text-[12.5px] font-semibold">Deposit today (20%)</span>
          <span className="text-sm font-bold text-[var(--ac-strong)]">
            {formatMoney(status.deposit)}
          </span>
        </div>
        <p className="text-[11.5px] font-medium leading-snug text-[var(--mut)]">
          Locks the date and all {vendorCount} vendors. Balance of{" "}
          {formatMoney(status.balance)} due 30 days out.
        </p>
      </NmInset>

      <NmButton
        variant="solid"
        onClick={onReserve}
        disabled={reserving || !onReserve}
        className="mt-auto h-13 rounded-[26px] text-sm"
      >
        {reserving ? "Holding your date…" : "Reserve with deposit"}
      </NmButton>
    </div>
  );
}
