/**
 * All money in Evently is integer cents. Never floats.
 *
 * Dollar amounts appear in exactly two places: seed data (authored by humans)
 * and rendered output. Everything in between is cents.
 */

/** Cents, branded so a raw number can't be passed where cents are expected. */
export type Cents = number;

export const dollars = (n: number): Cents => Math.round(n * 100);

/** "$34,400" — the whole-dollar form used across the budget rail and cards. */
export function formatMoney(cents: Cents): string {
  return `$${Math.round(cents / 100).toLocaleString("en-US")}`;
}

/** "$34,400.00" — used where cents matter, e.g. the Stripe charge confirmation. */
export function formatMoneyExact(cents: Cents): string {
  return `$${(cents / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
