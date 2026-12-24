"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Kicker, NmSurface } from "@/components/ui";
import { getCurrentAccount, signOut, type Account } from "@/lib/account";

function formatDate(iso: string) {
  if (!iso) return "";
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

const editLink =
  "press inline-flex h-10 items-center rounded-[20px] bg-[var(--sf)] px-4 text-[12.5px] font-bold text-[var(--ac-strong)] nm-1";

/** Profile details and event details, each with a way to change them. */
export function ProfileView() {
  const router = useRouter();
  const [account, setAccount] = useState<Account | null>(null);

  useEffect(() => {
    getCurrentAccount().then((current) => {
      if (!current) router.replace("/auth/login?next=/profile");
      else setAccount(current);
    });
  }, [router]);

  // Jump to #details / #event once the content exists to scroll to.
  useEffect(() => {
    if (account && location.hash) document.querySelector(location.hash)?.scrollIntoView({ block: "start" });
  }, [account]);

  if (!account) return <p className="text-[13px] font-medium text-[var(--mut)]">Loading your profile…</p>;

  const { profile } = account;

  return (
    <div className="animate-rise">
      <h1 className="mb-1.5 font-serif text-[34px] leading-tight">Your profile</h1>
      <p className="mb-7 text-[13px] font-medium text-[var(--mut)]">
        What we use to tailor venues, vendors and budgets to you.
      </p>

      <div className="flex flex-col gap-5">
        <Section id="details" kicker="PROFILE DETAILS">
          <Row label="Name" value={[profile.firstName, profile.lastName].filter(Boolean).join(" ")} />
          <Row label="Email" value={account.email} />
          <Row label="Phone" value={profile.phone} />
        </Section>

        <Section id="event" kicker="EVENT DETAILS">
          <Row label="Event" value={profile.eventType} />
          <Row label="Date" value={formatDate(profile.eventDate) || "Still deciding"} />
          <Row label="Guests" value={profile.guestCount ? String(profile.guestCount) : "Still counting"} />
          <Row label="Budget" value={profile.budgetDollars ? `$${profile.budgetDollars.toLocaleString("en-US")}` : "Open"} />
          <Row label="Where" value={profile.city || "Not sure yet"} />
          <Row label="Vibe" value={profile.vibe || "Not chosen"} />
        </Section>

        <div className="flex flex-wrap gap-3">
          <Link href="/onboarding?next=/profile" className={editLink}>
            Edit my answers
          </Link>
          <button
            type="button"
            className="press inline-flex h-10 items-center rounded-[20px] px-4 text-[12.5px] font-semibold text-[var(--tx2)] hover:text-[var(--ac-strong)]"
            onClick={async () => {
              await signOut();
              router.push("/");
              router.refresh();
            }}
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}

function Section({ id, kicker, children }: { id: string; kicker: string; children: React.ReactNode }) {
  return (
    <NmSurface id={id} elevation={2} className="scroll-mt-6 rounded-3xl p-6">
      <Kicker className="mb-4">{kicker}</Kicker>
      <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-3">{children}</dl>
    </NmSurface>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="mb-1 text-[11.5px] font-medium text-[var(--mut)]">{label}</dt>
      <dd className="text-[14px] font-semibold break-words">{value || "—"}</dd>
    </div>
  );
}
