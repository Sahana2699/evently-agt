"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { NmButton, NmField } from "@/components/ui";
import { MIN_PASSWORD_LENGTH, resetPassword } from "@/lib/account";

/** Sets a new password from a reset link, then signs them in. */
export function ResetPasswordForm({ token }: { token: string | null }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [state, setState] = useState<"idle" | "working" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (password !== confirm) {
      setState("error");
      setMessage("Those passwords don't match.");
      return;
    }
    setState("working");
    const result = await resetPassword(password, token);
    if (!result.ok) {
      setState("error");
      setMessage(result.error);
      return;
    }
    setState("done");
    setTimeout(() => router.push("/"), 1500);
  }

  if (state === "done") {
    return (
      <div role="status" className="animate-rise">
        <p className="mb-1.5 text-[15px] font-semibold">Password updated.</p>
        <p className="text-[13px] font-medium text-[var(--mut)]">
          You&rsquo;re signed in. Taking you home…
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3.5">
      <div className="flex items-baseline justify-between">
        <label htmlFor="password" className="text-[12.5px] font-semibold text-[var(--tx2)]">
          New password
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
        minLength={MIN_PASSWORD_LENGTH}
        autoComplete="new-password"
        placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <label htmlFor="confirm" className="text-[12.5px] font-semibold text-[var(--tx2)]">
        Confirm new password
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
      <NmButton
        variant="solid"
        type="submit"
        disabled={state === "working"}
        className="press mt-2 h-13 rounded-[26px] text-sm"
      >
        {state === "working" ? "Saving…" : "Set new password"}
      </NmButton>
      {state === "error" && (
        <p role="alert" className="text-[12.5px] font-semibold text-[var(--ac-strong)]">
          {message}{" "}
          <Link href="/auth/forgot" className="underline underline-offset-4">
            Request a new link
          </Link>
        </p>
      )}
    </form>
  );
}
