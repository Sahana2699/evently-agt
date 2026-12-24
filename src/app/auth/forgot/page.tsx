import { Kicker, NmSurface } from "@/components/ui";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata = { title: "Reset your password — Evently" };

export default function ForgotPasswordPage() {
  return (
    <AuthFrame>
      <h1 className="mb-1.5 font-serif text-[36px] leading-tight">Forgot your password?</h1>
      <p className="mb-7 text-[13px] font-medium text-[var(--mut)]">
        Enter the email you signed up with and we&rsquo;ll send you a link to set a new one.
      </p>
      <NmSurface elevation={3} className="rounded-3xl p-6">
        <Kicker className="mb-4.5">RESET PASSWORD</Kicker>
        <ForgotPasswordForm />
      </NmSurface>
    </AuthFrame>
  );
}
