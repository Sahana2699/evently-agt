import { Kicker, NmSurface } from "@/components/ui";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { PasswordAuthForm } from "@/components/auth/PasswordAuthForm";
import { safeNext } from "@/lib/redirect";

export const metadata = { title: "Create your account — Evently" };

/** Step one of three: account → questionnaire (/onboarding) → welcome. */
export default async function SignupPage({ searchParams }: PageProps<"/auth/signup">) {
  const next = safeNext((await searchParams).next, "/dashboard");

  return (
    <AuthFrame>
      <Kicker className="mb-4">STEP 1 OF 3 · YOUR ACCOUNT</Kicker>
      <h1 className="mb-1.5 font-serif text-[36px] leading-tight">Let&rsquo;s start planning.</h1>
      <p className="mb-7 text-[13px] font-medium text-[var(--mut)]">
        One account holds your venue, your vendors and your budget — and the single
        deposit that locks them all in.
      </p>
      <NmSurface elevation={3} className="rounded-3xl p-6">
        <Kicker className="mb-4.5">CREATE ACCOUNT</Kicker>
        <PasswordAuthForm mode="signup" next={next} />
      </NmSurface>
    </AuthFrame>
  );
}
