import { Kicker, NmSurface } from "@/components/ui";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export const metadata = { title: "Set a new password — Evently" };

/**
 * Where a reset link lands. With Supabase, /auth/callback has already turned
 * the emailed code into a session; in preview mode the link carries `token`.
 */
export default async function ResetPasswordPage({ searchParams }: PageProps<"/auth/reset">) {
  const raw = (await searchParams).token;
  const token = (Array.isArray(raw) ? raw[0] : raw) ?? null;

  return (
    <AuthFrame>
      <h1 className="mb-1.5 font-serif text-[36px] leading-tight">Set a new password.</h1>
      <p className="mb-7 text-[13px] font-medium text-[var(--mut)]">
        Choose something you haven&rsquo;t used here before.
      </p>
      <NmSurface elevation={3} className="rounded-3xl p-6">
        <Kicker className="mb-4.5">NEW PASSWORD</Kicker>
        <ResetPasswordForm token={token} />
      </NmSurface>
    </AuthFrame>
  );
}
