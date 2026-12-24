"use client";

import { useState } from "react";
import { NmButton, NmField } from "@/components/ui";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { publicEnv } from "@/lib/env";

/**
 * Magic link and Google sign-in.
 *
 * No password field: passwords are the highest-friction, highest-liability part
 * of a checkout flow, and this product sees a couple perhaps twice a year.
 */
export function LoginForm({ next }: { next: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");

  const callbackUrl = `${publicEnv().NEXT_PUBLIC_SITE_URL}/auth/callback?next=${encodeURIComponent(next)}`;

  async function sendMagicLink(event: React.FormEvent) {
    event.preventDefault();
    setState("sending");
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: callbackUrl },
    });
    if (error) {
      setState("error");
      setMessage(error.message);
      return;
    }
    setState("sent");
  }

  async function signInWithGoogle() {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callbackUrl },
    });
    if (error) {
      setState("error");
      setMessage(error.message);
    }
  }

  if (state === "sent") {
    return (
      <div>
        <p className="mb-1.5 text-[15px] font-semibold">Check your email.</p>
        <p className="text-[13px] font-medium text-[var(--mut)]">
          We sent a sign-in link to {email}. Open it on this device to pick up
          where you left off.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5">
      <form onSubmit={sendMagicLink} className="flex flex-col gap-3.5">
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
          disabled={state === "sending"}
          className="h-13 rounded-[26px] text-sm"
        >
          {state === "sending" ? "Sending…" : "Email me a sign-in link"}
        </NmButton>
      </form>

      <div className="flex items-center gap-3 py-1">
        <span className="h-px flex-1 bg-[rgba(58,52,47,0.12)]" />
        <span className="font-mono text-[10px] tracking-[0.12em] text-[var(--mut)]">
          OR
        </span>
        <span className="h-px flex-1 bg-[rgba(58,52,47,0.12)]" />
      </div>

      <NmButton
        onClick={signInWithGoogle}
        className="h-13 rounded-[26px] text-sm font-semibold"
      >
        Continue with Google
      </NmButton>

      {state === "error" && (
        <p role="alert" className="text-[12.5px] font-semibold text-[var(--ac-strong)]">
          {message}
        </p>
      )}
    </div>
  );
}
