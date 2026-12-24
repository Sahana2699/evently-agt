"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Kicker, NmInset } from "@/components/ui";
import { getCurrentAccount, type Account } from "@/lib/account";
import { personalTagline } from "@/lib/welcome";

/**
 * Step three of three: greet them by first name and hand back Evently's
 * tag-line rewritten around their event.
 *
 * The primary button carries their answers into Discover as URL filters, so
 * the first venue grid they see is already sized to their guest count, date
 * and budget.
 */
export function WelcomeScreen({ next }: { next: string }) {
  const router = useRouter();
  const [account, setAccount] = useState<Account | null>(null);

  useEffect(() => {
    getCurrentAccount().then((current) => {
      if (!current) router.replace("/auth/signup");
      else if (!current.profile.completed) router.replace(`/onboarding?next=${encodeURIComponent(next)}`);
      else setAccount(current);
    });
  }, [router, next]);

  if (!account) {
    return <p className="text-[13px] font-medium text-[var(--mut)]">Getting things ready…</p>;
  }

  const { profile } = account;
  const tagline = personalTagline(profile);

  const params = new URLSearchParams();
  if (profile.guestCount) params.set("guests", String(profile.guestCount));
  if (profile.eventDate) params.set("date", profile.eventDate);
  if (profile.budgetDollars) params.set("cap", String(profile.budgetDollars));
  const discoverHref = params.size ? `/venues?${params}` : "/venues";
  // Arriving from somewhere specific (e.g. checkout) continues there instead.
  const resuming = next !== "/venues" && next !== "/dashboard";

  const facts = [
    { label: "EVENT", value: profile.eventType },
    {
      label: "DATE",
      value: profile.eventDate
        ? new Date(`${profile.eventDate}T00:00:00`).toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
          })
        : "Still deciding",
    },
    { label: "GUESTS", value: profile.guestCount ? String(profile.guestCount) : "Still counting" },
    { label: "BUDGET", value: profile.budgetDollars ? `$${profile.budgetDollars.toLocaleString("en-US")}` : "Open" },
  ];

  return (
    <div>
      <Kicker className="mb-4">STEP 3 OF 3 · ALL SET</Kicker>
      <h1 className="mb-5 font-serif text-[48px] leading-[1.05] sm:text-[64px]">
        Welcome, {profile.firstName}.
      </h1>
      <p className="mb-3 text-[19px] font-semibold leading-snug tracking-[-0.01em] sm:text-[22px]">
        {tagline.headline}
      </p>
      <p className="mb-9 text-[15px] font-medium leading-relaxed text-[var(--tx2)]">{tagline.sub}</p>

      <dl className="mb-10 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {facts.map((fact) => (
          <NmInset key={fact.label} size="sm" className="rounded-[18px] p-4">
            <dt>
              <Kicker className="mb-[7px] tracking-[0.1em]">{fact.label}</Kicker>
            </dt>
            <dd className="text-[14px] font-semibold">{fact.value}</dd>
          </NmInset>
        ))}
      </dl>

      <div className="flex flex-wrap items-center gap-4">
        <Link
          href={resuming ? next : "/dashboard"}
          className="press flex h-13 items-center rounded-[26px] bg-[var(--ac-strong)] px-8 text-sm font-bold text-white nm-2 hover:brightness-95"
        >
          {resuming ? "Continue" : "Go to my dashboard"}
        </Link>
        <Link
          href={discoverHref}
          className="press flex h-13 items-center rounded-[26px] bg-[var(--sf)] px-7 text-sm font-bold text-[var(--ac-strong)] nm-2"
        >
          Find my venue
        </Link>
        <Link
          href={`/onboarding?next=${encodeURIComponent(next)}`}
          className="text-[13px] font-semibold text-[var(--ac-strong)] underline-offset-4 hover:underline"
        >
          Edit my answers
        </Link>
      </div>
    </div>
  );
}
