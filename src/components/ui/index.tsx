/**
 * Neumorphic primitives.
 *
 * Everything visual in Evently is built from these six pieces. The elevation
 * classes live in globals.css so the light source stays consistent; these
 * components exist so no feature code has to remember which elevation a card
 * versus a rail versus a page shell uses.
 */

import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react";
import { tintRing } from "@/lib/color";

const ELEVATION = {
  1: "nm-1",
  2: "nm-2",
  3: "nm-3",
  4: "nm-4",
  sm: "nm-sm",
  xs: "nm-xs",
} as const;

export type Elevation = keyof typeof ELEVATION;

const cx = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join(" ");

/** A raised surface: cards, rails, the page shell. */
export function NmSurface({
  elevation = 1,
  as: Tag = "div",
  className,
  children,
  ...rest
}: {
  elevation?: Elevation;
  as?: ElementType;
  className?: string;
  children?: ReactNode;
} & ComponentPropsWithoutRef<"div">) {
  return (
    <Tag
      className={cx("bg-[var(--sf)]", ELEVATION[elevation], className)}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/** A recessed surface: search fields, deposit box, roster well. */
export function NmInset({
  size = "md",
  as: Tag = "div",
  className,
  children,
  ...rest
}: {
  size?: "md" | "sm" | "xs";
  as?: ElementType;
  className?: string;
  children?: ReactNode;
} & ComponentPropsWithoutRef<"div">) {
  const depth = size === "sm" ? "nm-in-sm" : size === "xs" ? "nm-in-xs" : "nm-in";
  return (
    <Tag className={cx("bg-[var(--sf)]", depth, className)} {...rest}>
      {children}
    </Tag>
  );
}

/**
 * A button that physically presses in.
 *
 * `pressed` is the selected/active state and is rendered as an inset — but
 * shadow direction alone is not an accessible signal, so callers must also pass
 * a visible mark (a dot or check) and `aria-pressed` is set here automatically.
 */
export function NmButton({
  pressed = false,
  variant = "raised",
  className,
  children,
  type = "button",
  ...rest
}: {
  pressed?: boolean;
  variant?: "raised" | "solid";
} & ComponentPropsWithoutRef<"button">) {
  if (variant === "solid") {
    return (
      <button
        type={type}
        className={cx(
          "bg-[var(--ac-strong)] text-white font-bold",
          "transition-[filter] duration-200 hover:brightness-95 active:brightness-90",
          "disabled:opacity-50 disabled:pointer-events-none",
          "nm-2",
          className,
        )}
        {...rest}
      >
        {children}
      </button>
    );
  }

  return (
    <button
      type={type}
      aria-pressed={pressed}
      className={cx(
        "bg-[var(--sf)] transition-shadow duration-200",
        pressed ? "nm-in text-[var(--ac-strong)] font-bold" : "nm-1 text-[var(--tx2)]",
        "disabled:opacity-50 disabled:pointer-events-none",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/** A recessed input well. Wraps a real input so the field stays focusable. */
export function NmField({
  className,
  ...rest
}: ComponentPropsWithoutRef<"input">) {
  return (
    <input
      className={cx(
        "h-13 w-full rounded-2xl bg-[var(--sf)] nm-in-sm px-[18px]",
        "text-[13.5px] text-[var(--tx)] placeholder:text-[var(--mut)]",
        "outline-none focus-visible:outline-2",
        className,
      )}
      {...rest}
    />
  );
}

/**
 * The budget pressure gauge.
 *
 * Fill colour carries the budget state — sage under cap, clay over — but colour
 * alone can't be the only signal, so the rail pairs this with a text label.
 */
export function Gauge({
  percent,
  over,
  label,
}: {
  percent: number;
  over: boolean;
  label: string;
}) {
  return (
    <div
      className="h-3.5 rounded-[7px] bg-[var(--sf)] nm-in-xs p-[3px]"
      role="meter"
      aria-valuenow={Math.round(percent)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div
        className="h-full rounded-[5px] transition-[width,background-color] duration-300"
        style={{
          width: `${percent}%`,
          backgroundColor: over ? "var(--ac)" : "var(--ac2)",
        }}
      />
    </div>
  );
}

/** The haloed square that identifies a service category. */
export function CategorySwatch({ hex }: { hex: string }) {
  return (
    <span
      aria-hidden
      className="inline-block h-[9px] w-[9px] shrink-0 rounded-[3px]"
      style={{ background: hex, boxShadow: `0 0 0 3px ${tintRing(hex)}` }}
    />
  );
}

/** The round colour key used in the budget rail and vendor roster. */
export function LineDot({ hex }: { hex: string }) {
  return (
    <span
      aria-hidden
      className="inline-block h-2 w-2 shrink-0 rounded-full"
      style={{ background: hex }}
    />
  );
}

/** Small uppercase mono label: "LIVE BUDGET", "ORDER SUMMARY". */
export function Kicker({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cx(
        "font-mono text-[10px] font-semibold tracking-[0.12em] text-[var(--mut)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export { cx };
