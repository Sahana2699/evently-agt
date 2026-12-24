"use client";

import Link from "next/link";
import { useState } from "react";
import { NmButton, NmField, NmInset } from "@/components/ui";
import { PreviewAccountNotice } from "@/components/auth/AuthFrame";
import { isPreviewMode, requestPasswordReset } from "@/lib/account";

/** Asks for an email and sends a reset link to it. */
export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "working" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");
  const [previewLink, setPreviewLink] = useState<string>();
  const preview = isPreviewMode();

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setState("working");
    const result = await requestPasswordReset(email);
    if (!result.ok) {
      setState("error");
      setMessage(result.error);
      return;
    }
    setPreviewLink(result.previewLink);
    setState("sent");
  }

  if (state === "sent") {
    return (
      <div role="status" className="animate-rise">
        <p className="mb-1.5 text-[15px] font-semibold">Check your email.</p>
        <p className="mb-5 text-[13px] font-medium text-[var(--mut)]">
          If an account exists for {email}, we&rsquo;ve sent a link to reset its
          password. It expires in an hour.
        </p>
        {preview && (
          <NmInset size="sm" className="mb-5 rounded-2xl p-4">
            <p className="mb-2 font-mono text-[10px] font-semibold tracking-[0.12em] text-[var(--ac-strong)]">
              PREVIEW MODE · NO EMAIL SENT
            </p>
            {previewLink ? (
              <Link href={previewLink} className="text-[13px] font-semibold text-[var(--ac-strong)] underline underline-offset-4">
                Open the reset link that would have been emailed
              </Link>
            ) : (
              <p className="text-[13px] font-medium text-[var(--tx2)]">
                No account in this browser uses that email.
              </p>
            )}
          </NmInset>
        )}
        <Link href="/auth/login" className="text-[13px] font-semibold text-[var(--ac-strong)] underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </div>
    );
  }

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
      <NmButton
        variant="solid"
        type="submit"
        disabled={state === "working"}
        className="press mt-2 h-13 rounded-[26px] text-sm"
      >
        {state === "working" ? "Sending…" : "Send reset link"}
      </NmButton>
      {state === "error" && (
        <p role="alert" className="text-[12.5px] font-semibold text-[var(--ac-strong)]">
          {message}
        </p>
      )}
      <p className="pt-1 text-center text-[13px] font-medium text-[var(--mut)]">
        Remembered it?{" "}
        <Link href="/auth/login" className="font-semibold text-[var(--ac-strong)] underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
      {preview && <PreviewAccountNotice />}
    </form>
  );
}
