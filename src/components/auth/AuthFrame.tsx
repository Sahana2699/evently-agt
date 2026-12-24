import Link from "next/link";
import type { ReactNode } from "react";
import { NmSurface, cx } from "@/components/ui";

/**
 * The page frame for sign-up, sign-in, the questionnaire and the welcome
 * screen: the landing page's shell and wordmark, with the content centred.
 *
 * Deliberately not `AppShell` — its rail is a booking funnel, and someone
 * creating an account hasn't entered that funnel yet.
 */
export function AuthFrame({
  width = "narrow",
  children,
}: {
  width?: "narrow" | "wide";
  children: ReactNode;
}) {
  return (
    <main className="flex min-h-full justify-center p-4 sm:p-8">
      <NmSurface elevation={4} className="w-full max-w-[1280px] rounded-[20px] p-6 sm:p-14">
        <Link href="/" className="mb-10 inline-flex items-center gap-3">
          <NmSurface
            elevation="sm"
            className="flex h-[38px] w-[38px] items-center justify-center rounded-[13px] font-serif text-[21px] text-[var(--ac-strong)]"
          >
            E
          </NmSurface>
          <span className="text-[17px] font-semibold tracking-[-0.02em]">Evently</span>
        </Link>
        <div className={cx("animate-rise mx-auto pb-6", width === "wide" ? "max-w-[640px]" : "max-w-[440px]")}>
          {children}
        </div>
      </NmSurface>
    </main>
  );
}

/** Says plainly that accounts are local-only until Supabase is connected. */
export function PreviewAccountNotice() {
  return (
    <p className="mt-5 text-[12px] font-medium leading-relaxed text-[var(--mut)]">
      <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[var(--ac-strong)]">
        PREVIEW MODE
      </span>{" "}
      Supabase isn&rsquo;t connected, so this account is saved only in this browser.
      Don&rsquo;t reuse a real password.
    </p>
  );
}
