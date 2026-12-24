import Link from "next/link";
import { Kicker, cx } from "@/components/ui";
import { GUEST_STEP, MAX_GUESTS, MIN_GUESTS } from "@/lib/pricing";
import type { DiscoverParams } from "@/lib/search-params";

export function formatEventDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * The Discover header: what the couple is planning, with Edit and Clear.
 *
 * Edit is a plain GET form inside a disclosure, so changing the date or guest
 * count just reloads Discover with new URL params — no client state.
 */
export function EventSummary({
  params,
  action,
  kicker,
  title,
  subtitle,
}: {
  params: DiscoverParams;
  /** Where the edit form submits (the page it sits on). */
  action: string;
  kicker: string;
  title: string;
  subtitle: string;
}) {
  const facts = [
    `${params.guests} guests`,
    params.date ? formatEventDate(params.date) : "Date not set",
    "Dallas–Fort Worth",
  ];
  const edited = Boolean(params.date) || params.guests !== 100;

  return (
    <header className="discover-hero animate-rise relative z-10 mb-7 rounded-3xl p-6 nm-in-sm sm:p-8">
      <Kicker className="mb-3">{kicker}</Kicker>
      <h1 className="mb-1.5 font-serif text-[34px] leading-tight sm:text-[40px]">{title}</h1>
      <p className="mb-5 text-[14px] font-medium text-[var(--tx2)]">{subtitle}</p>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[14px] font-semibold" aria-label="Your event">
          {facts.map((fact, i) => (
            <span key={fact} className="flex items-center gap-2.5">
              {i > 0 && <span aria-hidden className="h-1 w-1 rounded-full bg-[var(--ac)]" />}
              {fact}
            </span>
          ))}
        </p>

        <div className="ml-auto flex items-center gap-2.5">
          <details className="group relative">
            <summary className="press flex h-11 cursor-pointer list-none items-center rounded-[22px] bg-[var(--sf)] px-5 text-[13px] font-bold text-[var(--ac-strong)] nm-1 [&::-webkit-details-marker]:hidden">
              Edit
            </summary>
            <form
              action={action}
              className="absolute right-0 z-20 mt-3 flex w-[min(300px,calc(100vw-64px))] flex-col gap-3 rounded-[22px] bg-[var(--sf)] p-5 nm-3"
            >
              <label htmlFor="discover-date" className="text-[12.5px] font-semibold text-[var(--tx2)]">
                Event date
              </label>
              <input
                id="discover-date"
                type="date"
                name="date"
                defaultValue={params.date}
                className="h-11 rounded-2xl bg-[var(--sf)] px-4 text-[13.5px] nm-in-sm"
              />
              <label htmlFor="discover-guests" className="text-[12.5px] font-semibold text-[var(--tx2)]">
                Guests
              </label>
              <input
                id="discover-guests"
                type="number"
                name="guests"
                min={MIN_GUESTS}
                max={MAX_GUESTS}
                step={GUEST_STEP}
                defaultValue={params.guests}
                className="h-11 rounded-2xl bg-[var(--sf)] px-4 text-[13.5px] nm-in-sm"
              />
              <input type="hidden" name="cap" value={params.capCents / 100} />
              <button
                type="submit"
                className="press mt-1 h-11 rounded-[22px] bg-[var(--ac-strong)] text-[13px] font-bold text-white nm-2"
              >
                Update
              </button>
            </form>
          </details>
          <Link
            href={action}
            aria-disabled={!edited}
            className={cx(
              "press flex h-11 items-center rounded-[22px] px-4 text-[13px] font-semibold",
              edited ? "text-[var(--tx2)] hover:text-[var(--ac-strong)]" : "pointer-events-none text-[var(--mut)] opacity-50",
            )}
          >
            Clear
          </Link>
        </div>
      </div>
    </header>
  );
}
