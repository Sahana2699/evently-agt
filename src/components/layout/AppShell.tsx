import Link from "next/link";
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { Kicker, NmInset, NmSurface, cx } from "@/components/ui";
import { JourneyRecorder } from "@/components/layout/JourneyRecorder";
import { ProfileMenu } from "@/components/auth/ProfileMenu";
import { JOURNEY_COOKIE, parseJourney } from "@/lib/journey";

/**
 * The application frame: rail on the left, work area on the right.
 *
 * The rail reads as a progress trail — Discover → Bundle → Checkout → Event —
 * but every step is a live link, so a couple can step back to change their
 * bundle (or forward again) at any point. Steps the current page doesn't know
 * about fall back to the last ones visited, via the journey cookie
 * (src/lib/journey.ts); a step never reached yet goes somewhere sensible
 * rather than rendering inert.
 *
 * Dashboard and Messages sit outside the trail: they aren't steps.
 */

export type Step = "discover" | "bundle" | "checkout" | "event";
export type Section = Step | "dashboard" | "messages" | "profile";

const STEPS: { id: Step; label: string }[] = [
  { id: "discover", label: "Discover" },
  { id: "bundle", label: "Build bundle" },
  { id: "checkout", label: "Checkout" },
  { id: "event", label: "My event" },
];

const itemBase =
  "press block rounded-[15px] px-4 py-3 text-[13.5px] font-semibold transition-shadow duration-200";

function RailItem({ href, label, current, hint }: { href: string; label: string; current: boolean; hint?: string }) {
  if (current) {
    return (
      <li aria-current="page">
        <span className={cx(itemBase, "nm-in bg-[var(--sf)] font-bold text-[var(--ac-strong)]")}>
          {label}
        </span>
      </li>
    );
  }
  return (
    <li>
      <Link href={href} title={hint} className={cx(itemBase, "nm-1 bg-[var(--sf)] text-[var(--tx2)] hover:text-[var(--ac-strong)]")}>
        {label}
      </Link>
    </li>
  );
}

export async function AppShell({
  current,
  hrefs = {},
  quoteId,
  eventDate,
  eventLocation = "Dallas–Fort Worth",
  topbar,
  children,
}: {
  current: Section;
  /** This page's own links for each step; remembered for the other pages. */
  hrefs?: Partial<Record<Step, string>>;
  /** The quote this page is about, so Messages and the dashboard can find it. */
  quoteId?: string;
  eventDate?: string;
  eventLocation?: string;
  topbar?: ReactNode;
  children: ReactNode;
}) {
  const remembered = parseJourney((await cookies()).get(JOURNEY_COOKIE)?.value);
  const bundle = hrefs.bundle ?? remembered.bundle;
  const checkout = hrefs.checkout ?? remembered.checkout;
  const event = hrefs.event ?? remembered.event;

  const links: Record<Step, { href: string; hint?: string }> = {
    discover: { href: hrefs.discover ?? "/discover" },
    bundle: bundle ? { href: bundle } : { href: "/venues", hint: "Pick a venue to start a bundle" },
    checkout: checkout
      ? { href: checkout }
      : bundle
        ? { href: bundle, hint: "Finish your bundle to check out" }
        : { href: "/venues", hint: "Pick a venue first" },
    event: event ? { href: event } : { href: "/dashboard", hint: "Your event appears here once booked" },
  };

  return (
    <div className="flex min-h-full justify-center p-4 sm:p-8">
      <JourneyRecorder journey={{ bundle: hrefs.bundle, checkout: hrefs.checkout, event: hrefs.event, quoteId }} />
      <NmSurface
        elevation={4}
        className="w-full max-w-[1280px] overflow-clip rounded-[20px]"
      >
        <div className="flex flex-col lg:flex-row">
          <aside className="flex flex-col gap-6 p-6 lg:w-[206px] lg:shrink-0">
            <Link href="/" className="flex items-center gap-3 px-1.5">
              <NmSurface
                elevation="sm"
                className="flex h-[38px] w-[38px] items-center justify-center rounded-[13px] font-serif text-[21px] text-[var(--ac-strong)]"
              >
                E
              </NmSurface>
              <span className="text-[17px] font-semibold tracking-[-0.02em]">
                Evently
              </span>
            </Link>

            <nav aria-label="Main" className="flex flex-col gap-5">
              <ul className="flex flex-row flex-wrap gap-2 lg:flex-col lg:gap-[9px]">
                <RailItem href="/dashboard" label="Dashboard" current={current === "dashboard"} />
              </ul>
              <div>
                <Kicker className="mb-2.5 px-1.5">BOOKING STEPS</Kicker>
                <ol className="flex flex-row flex-wrap gap-2 lg:flex-col lg:gap-[9px]">
                  {STEPS.map((step) => (
                    <RailItem
                      key={step.id}
                      href={links[step.id].href}
                      hint={links[step.id].hint}
                      label={step.label}
                      current={step.id === current}
                    />
                  ))}
                </ol>
              </div>
              <ul className="flex flex-row flex-wrap gap-2 lg:flex-col lg:gap-[9px]">
                <RailItem href="/messages" label="Messages" current={current === "messages"} />
              </ul>
            </nav>

            {eventDate && (
              <NmInset size="sm" className="mt-auto rounded-[18px] p-4">
                <Kicker className="mb-[7px] tracking-[0.1em]">EVENT DATE</Kicker>
                <div className="mb-[3px] text-[15px] font-semibold">{eventDate}</div>
                <div className="text-xs font-medium text-[var(--mut)]">
                  {eventLocation}
                </div>
              </NmInset>
            )}
          </aside>

          <div className="flex min-w-0 flex-1 flex-col gap-5 p-6 lg:py-6 lg:pr-[30px] lg:pl-3">
            <div className="flex justify-end">
              <ProfileMenu />
            </div>
            {topbar}
            <div className="min-w-0 flex-1">{children}</div>
          </div>
        </div>
      </NmSurface>
    </div>
  );
}
