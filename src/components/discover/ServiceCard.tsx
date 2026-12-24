import Link from "next/link";
import { cx } from "@/components/ui";
import { CategoryIcon } from "@/components/discover/CategoryIcon";
import type { CategoryId } from "@/lib/discover";

/**
 * One category on the Discover hub. The whole card is the link. On hover it
 * lifts, its shadow deepens and the surface takes a 5% wash of its colour.
 */
export function ServiceCard({
  href,
  icon,
  title,
  tagline,
  description,
  color,
  ink,
  count,
  cta = "Browse",
  size = "md",
}: {
  href: string;
  icon: CategoryId | "ceremony" | "celebrate";
  title: string;
  tagline: string;
  description: string;
  color: string;
  ink: "light" | "dark";
  /** e.g. "4 venues". Null when there's nothing to book yet. */
  count: string | null;
  cta?: string;
  size?: "md" | "lg";
}) {
  const large = size === "lg";
  return (
    <Link
      href={href}
      aria-label={`${title}, ${count ?? "coming soon"}`}
      style={{ "--card": color } as React.CSSProperties}
      className={cx(
        "discover-card group relative flex flex-col overflow-hidden rounded-3xl nm-2",
        // The large venue-type choices are solid colour with white text, so
        // the choice reads as weightier than an ordinary category.
        large ? "bg-[var(--card)] p-7 text-white sm:p-9" : "bg-[var(--sf)] p-4 sm:p-6",
      )}
    >
      {/* Colour wash on hover (a darker shade on the solid cards) — the lift
          and shadow carry the state too. */}
      <span
        aria-hidden
        className={cx(
          "pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-[250ms]",
          large ? "bg-black group-hover:opacity-[0.12]" : "bg-[var(--card)] group-hover:opacity-[0.05]",
        )}
      />
      <span
        aria-hidden
        className={cx(
          "relative mb-5 flex items-center justify-center rounded-[20px]",
          large
            ? "h-[84px] w-[84px] bg-white/15 text-white"
            : "h-12 w-12 bg-[var(--card)] shadow-[0_6px_14px_-6px_var(--card)] sm:h-16 sm:w-16",
          !large && (ink === "light" ? "text-white" : "text-[#2C2C2C]"),
        )}
      >
        <CategoryIcon name={icon} size={large ? 42 : 32} />
      </span>

      <span
        className={cx(
          "relative mb-1 font-bold leading-snug hyphens-auto break-words",
          large ? "text-[22px]" : "text-[16px] sm:text-[18px]",
        )}
      >
        {title}
      </span>
      <span
        className={cx(
          "relative font-semibold",
          large ? "mb-1.5 text-[14px] text-white/90" : "mb-4 text-[13px] text-[var(--tx2)] sm:mb-1.5 sm:text-[14px]",
        )}
      >
        {tagline}
      </span>
      <span
        className={cx(
          "relative mb-5 text-[13px] font-medium leading-relaxed",
          // Two-up on a phone leaves room for the tagline, not this too.
          large ? "text-white/85" : "hidden text-[var(--mut)] sm:block",
        )}
      >
        {description}
      </span>

      <span className="relative mt-auto flex flex-wrap items-center justify-between gap-3">
        <span
          className={cx(
            "rounded-full px-3 py-1.5 text-[12px] font-semibold",
            large ? "bg-white/15 text-white" : "nm-in-sm",
            !large && (count ? "text-[var(--tx)]" : "text-[var(--mut)]"),
            count && "motion-safe:animate-soft-pulse",
          )}
        >
          {count ?? "Coming soon"}
        </span>
        <span
          className={cx(
            "text-[13.5px] font-bold transition-transform duration-[250ms] group-hover:translate-x-0.5",
            large ? "text-white" : "text-[var(--ac-strong)]",
          )}
        >
          {cta} <span aria-hidden>→</span>
        </span>
      </span>
    </Link>
  );
}
