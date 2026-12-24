import { Kicker, NmSurface } from "@/components/ui";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { PasswordAuthForm } from "@/components/auth/PasswordAuthForm";
import { safeNext } from "@/lib/redirect";

export const metadata = { title: "Sign in — Evently" };

/**
 * Email-and-password sign-in.
 *
 * Reached from the landing page and from checkout. `next` carries where they
 * were headed so a couple mid-checkout lands back on their own order rather
 * than a generic page.
 */
export default async function LoginPage({ searchParams }: PageProps<"/auth/login">) {
  const next = safeNext((await searchParams).next, "/dashboard");
  const fromCheckout = next.startsWith("/checkout");

  return (
    <AuthFrame>
      <h1 className="mb-1.5 font-serif text-[36px] leading-tight">
        {fromCheckout ? "Almost there." : "Welcome back."}
      </h1>
      <p className="mb-7 text-[13px] font-medium text-[var(--mut)]">
        {fromCheckout
          ? "Sign in so we can hold your date and send your booking confirmation. Your bundle is saved."
          : "Sign in to pick up your venue, your bundle and your budget where you left them."}
      </p>
      <NmSurface elevation={3} className="rounded-3xl p-6">
        <Kicker className="mb-4.5">SIGN IN</Kicker>
        <PasswordAuthForm mode="login" next={next} />
      </NmSurface>
    </AuthFrame>
  );
}
