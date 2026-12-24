import type { ReactNode } from "react";
import { Kicker, NmInset } from "@/components/ui";

/**
 * Notices for screens running without their backing service.
 *
 * The app is built ahead of Supabase and Stripe being provisioned. Rather than
 * hiding that behind a 500 or, worse, behind fake data that looks real, these
 * say plainly which service is missing and what still works without it.
 */

/** Sits above a screen served from `fixtures.ts` instead of Postgres. */
export function FixtureBanner() {
  return (
    <NmInset
      size="xs"
      className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl px-4 py-3"
      role="status"
    >
      <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[var(--ac-strong)]">
        SAMPLE DATA
      </span>
      <span className="text-[12.5px] font-medium text-[var(--tx2)]">
        Supabase isn&rsquo;t connected, so this catalog comes from local
        fixtures. Prices match the design; availability is simulated.
      </span>
    </NmInset>
  );
}

/** Replaces a region of a screen whose service is absent. */
export function ServiceNotice({
  service,
  what,
  children,
}: {
  service: string;
  what: string;
  children?: ReactNode;
}) {
  return (
    <NmInset className="rounded-3xl p-8">
      <Kicker className="mb-3">{service.toUpperCase()} NOT CONNECTED</Kicker>
      <p className="mb-4 text-[15px] font-medium leading-relaxed text-[var(--tx2)]">
        {what}
      </p>
      {children}
    </NmInset>
  );
}
