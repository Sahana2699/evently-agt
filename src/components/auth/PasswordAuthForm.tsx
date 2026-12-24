"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { NmButton, NmField } from "@/components/ui";
import { PreviewAccountNotice } from "@/components/auth/AuthFrame";
import { MIN_PASSWORD_LENGTH, isPreviewMode, signIn, signInAsDemo, signUp } from "@/lib/account";

/**
 * Email-and-password form for both creating an account and signing in.
 *
 * A new account always goes on to the questionnaire. A returning one goes to
 * `next` — unless they never finished the questionnaire, in which case they
 * pick it up where they left off.
 */
export function PasswordAuthForm({ mode, next }: { mode: "signup" | "login"; next: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [state, setState] = useState<"idle" | "working" | "confirm-email" | "error">("idle");
  const [message, setMessage] = useState("");
  const preview = isPreviewMode();

  const isSignup = mode === "signup";
  const onboarding = `/onboarding?next=${encodeURIComponent(next)}`;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (isSignup && password !== confirm) {
      setState("error");
      setMessage("Those passwords don't match.");
      return;
    }
    setState("working");

    if (isSignup) {
      const result = await signUp(email, password);
      if (!result.ok) {
        setState("error");
        setMessage(result.error);
        return;
      }
      if (result.needsEmailConfirmation) {
        setState("confirm-email");
        return;
      }
      router.push(onboarding);
      return;
    }

    const result = await signIn(email, password);
    if (!result.ok) {
      setState("error");
      setMessage(result.error);
      return;
    }
    router.push(result.account.profile.completed ? next : onboarding);
  }

  async function tryDemo() {
    setState("working");
    const result = await signInAsDemo();
    if (!result.ok) {
      setState("error");
      setMessage(result.error);
      return;
    }
    router.push(next);
  }

  if (state === "confirm-email") {
    return (
      <div role="status">
        <p className="mb-1.5 text-[15px] font-semibold">Confirm your email.</p>
        <p className="text-[13px] font-medium text-[var(--mut)]">
          We sent a link to {email}. Open it to finish setting up your profile.
        </p>
      </div>
    );
  }

  const switchHref = `${isSignup ? "/auth/login" : "/auth/signup"}?next=${encodeURIComponent(next)}`;

  return (
    <form onSubmit={submit} className="flex flex-col gap-3.5">
      <label htmlFor="email" className="text-[12.5px] font-semibold text-[var(--tx2)]">
        Email address
      </label>
      <NmField
        id="email"
        type="email"
        required
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <div className="flex items-baseline justify-between">
        <label htmlFor="password" className="text-[12.5px] font-semibold text-[var(--tx2)]">
          Password
        </label>
        <button
          type="button"
          onClick={() => setShowPassword((v) => !v)}
          className="text-[12px] font-semibold text-[var(--ac-strong)]"
        >
          {showPassword ? "Hide" : "Show"}
        </button>
      </div>
      <NmField
        id="password"
        type={showPassword ? "text" : "password"}
        required
        minLength={isSignup ? MIN_PASSWORD_LENGTH : undefined}
        autoComplete={isSignup ? "new-password" : "current-password"}
        placeholder={isSignup ? `At least ${MIN_PASSWORD_LENGTH} characters` : "Your password"}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {!isSignup && (
        <Link
          href="/auth/forgot"
          className="-mt-1 self-end text-[12px] font-semibold text-[var(--ac-strong)] underline-offset-4 hover:underline"
        >
          Forgot password?
        </Link>
      )}

      {isSignup && (
        <>
          <label htmlFor="confirm" className="text-[12.5px] font-semibold text-[var(--tx2)]">
            Confirm password
          </label>
          <NmField
            id="confirm"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="new-password"
            placeholder="Type it once more"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </>
      )}

      <NmButton
        variant="solid"
        type="submit"
        disabled={state === "working"}
        className="press mt-2 h-13 rounded-[26px] text-sm"
      >
        {state === "working"
          ? isSignup
            ? "Creating your account…"
            : "Signing in…"
          : isSignup
            ? "Create account"
            : "Sign in"}
      </NmButton>

      {state === "error" && (
        <p role="alert" className="text-[12.5px] font-semibold text-[var(--ac-strong)]">
          {message}
        </p>
      )}

      <p className="pt-1 text-center text-[13px] font-medium text-[var(--mut)]">
        {isSignup ? "Already have an account? " : "New to Evently? "}
        <Link href={switchHref} className="font-semibold text-[var(--ac-strong)] underline-offset-4 hover:underline">
          {isSignup ? "Sign in" : "Create an account"}
        </Link>
      </p>

      {preview && !isSignup && (
        <NmButton
          type="button"
          onClick={tryDemo}
          disabled={state === "working"}
          className="press h-11 rounded-[22px] text-[13px] font-bold text-[var(--ac-strong)]"
        >
          Try the demo account
        </NmButton>
      )}

      {preview && <PreviewAccountNotice />}
    </form>
  );
}
