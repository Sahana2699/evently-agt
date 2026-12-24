"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Gauge, Kicker, LineDot, NmInset, NmSurface } from "@/components/ui";
import { getCurrentAccount, type Account } from "@/lib/account";
import { daysUntil, personalTagline } from "@/lib/welcome";

/** What the server could load about the bundle last worked on. */
export interface DashboardBundle {
  venueName: string;
  eventDate: string;
  guests: number;
  items: { key: string; name: string; amount: string; accentHex: string }[];
  totalCents: number;
  total: string;
  deposit: string;
  capCents: number;
  bundleHref: string;
  checkoutHref: string;
}

function formatDate(iso: string) {
  if (!iso) return "";
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

const dollars = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

const button =
  "press flex h-11 items-center rounded-[22px] px-5 text-[13px] font-bold";

export function DashboardView({ bundle }: { bundle: DashboardBundle | null }) {
  const router = useRouter();
  const [account, setAccount] = useState<Account | null>(null);

  useEffect(() => {
    getCurrentAccount().then((current) => {
      if (!current) router.replace("/auth/login?next=/dashboard");
      else if (!current.profile.completed) router.replace("/onboarding?next=/dashboard");
      else setAccount(current);
    });
  }, [router]);

  if (!account) {
    return <p className="text-[13px] font-medium text-[var(--mut)]">Loading your dashboard…</p>;
  }

  const { profile } = account;
  const tagline = personalTagline(profile);
  const eventDate = bundle?.eventDate ?? profile.eventDate;
  const days = daysUntil(eventDate);

  // The budget the couple gave us wins; otherwise the cap on their bundle.
  const budgetCents = profile.budgetDollars ? profile.budgetDollars * 100 : bundle?.capCents ?? 0;
  const over = bundle && budgetCents ? bundle.totalCents > budgetCents : false;
  const percent = bundle && budgetCents ? Math.min(100, (bundle.totalCents / budgetCents) * 100) : 0;

  const discover = new URLSearchParams();
  if (profile.guestCount) discover.set("guests", String(profile.guestCount));
  if (profile.eventDate) discover.set("date", profile.eventDate);
  if (profile.budgetDollars) discover.set("cap", String(profile.budgetDollars));

  return (
    <div className="animate-rise">
      <Kicker className="mb-3">DASHBOARD</Kicker>
      <h1 className="mb-1.5 font-serif text-[38px] leading-tight">Welcome back, {profile.firstName}.</h1>
      <p className="mb-7 text-[14px] font-medium text-[var(--tx2)]">{tagline.headline}</p>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="COUNTDOWN" value={days === null ? "—" : days < 0 ? "Past" : `${days} days`} note={formatDate(eventDate) || "Date not set"} />
        <Stat label="GUESTS" value={String(bundle?.guests ?? profile.guestCount ?? "—")} note={profile.eventType} />
        <Stat label="BUDGET" value={budgetCents ? dollars(budgetCents / 100) : "Open"} note={profile.budgetDollars ? "From your profile" : "Bundle cap"} />
        <Stat label="BUNDLE TOTAL" value={bundle?.total ?? "—"} note={bundle ? `${bundle.deposit} deposit` : "No bundle yet"} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <NmSurface elevation={2} className="rounded-3xl p-6">
          <Kicker className="mb-4">YOUR BUNDLE</Kicker>
          {bundle ? (
            <>
              <div className="mb-0.5 text-[18px] font-semibold">{bundle.venueName}</div>
              <div className="mb-5 text-[12.5px] font-medium text-[var(--mut)]">
                {formatDate(bundle.eventDate)} · {bundle.guests} guests
              </div>

              <div className="mb-2 flex justify-between text-[12.5px] font-semibold">
                <span>{over ? "Over budget" : "Within budget"}</span>
                <span className="font-mono">
                  {bundle.total} of {budgetCents ? dollars(budgetCents / 100) : "—"}
                </span>
              </div>
              <Gauge percent={percent} over={over} label="Bundle total against budget" />

              <ul className="mt-5 flex flex-col gap-2.5">
                {bundle.items.map((item) => (
                  <li key={item.key} className="flex items-center gap-3">
                    <LineDot hex={item.accentHex} />
                    <span className="flex-1 text-[13px] font-medium text-[var(--tx2)]">{item.name}</span>
                    <span className="font-mono text-[12.5px] font-semibold">{item.amount}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link href={bundle.checkoutHref} className={`${button} bg-[var(--ac-strong)] text-white nm-2`}>
                  Go to checkout
                </Link>
                <Link href={bundle.bundleHref} className={`${button} bg-[var(--sf)] text-[var(--ac-strong)] nm-1`}>
                  Edit bundle
                </Link>
              </div>
            </>
          ) : (
            <>
              <p className="mb-5 text-[14px] font-medium text-[var(--tx2)]">
                You haven&rsquo;t started a bundle yet. Pick a venue and we&rsquo;ll price
                catering, bar, photography, decor and entertainment alongside it.
              </p>
              <Link href={`/venues?${discover}`} className={`${button} inline-flex bg-[var(--ac-strong)] text-white nm-2`}>
                Find my venue
              </Link>
            </>
          )}
        </NmSurface>

        <NmInset className="self-start rounded-3xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <Kicker>EVENT DETAILS</Kicker>
            <Link href="/profile#event" className="text-[12px] font-semibold text-[var(--ac-strong)] underline-offset-4 hover:underline">
              View all
            </Link>
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
            <Detail label="Event" value={profile.eventType} />
            <Detail label="Vibe" value={profile.vibe || "Not chosen"} />
            <Detail label="Date" value={formatDate(profile.eventDate) || "Still deciding"} />
            <Detail label="Where" value={profile.city || "Not sure yet"} />
          </dl>
          <Link
            href="/onboarding?next=/dashboard"
            className={`${button} mt-6 inline-flex bg-[var(--sf)] text-[var(--ac-strong)] nm-1`}
          >
            Edit event details
          </Link>
        </NmInset>
      </div>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <NmSurface elevation={2} className="rounded-[22px] p-5">
      <Kicker className="mb-2.5 tracking-[0.1em]">{label}</Kicker>
      <div className="text-[24px] font-semibold leading-none tracking-[-0.02em]">{value}</div>
      {note && <div className="mt-2 truncate text-[12px] font-medium text-[var(--mut)]">{note}</div>}
    </NmSurface>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="mb-1 text-[11.5px] font-medium text-[var(--mut)]">{label}</dt>
      <dd className="text-[14px] font-semibold">{value}</dd>
    </div>
  );
}
