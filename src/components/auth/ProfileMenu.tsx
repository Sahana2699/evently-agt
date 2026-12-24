"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Kicker, NmSurface } from "@/components/ui";
import { getCurrentAccount, signOut, type Account } from "@/lib/account";

/**
 * Top-right account control. Signed out: sign-in / create-account links.
 * Signed in: an initials avatar that opens a menu with profile details, event
 * details, the dashboard and sign out.
 */
export function ProfileMenu() {
  const router = useRouter();
  // undefined while loading, so the header doesn't flash the signed-out state.
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getCurrentAccount().then(setAccount);
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !root.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  if (account === undefined) return <div className="h-11" aria-hidden />;

  if (!account) {
    return (
      <div className="flex items-center gap-3">
        <Link
          href="/auth/login"
          className="press rounded-[22px] px-4 py-3 text-[13px] font-semibold text-[var(--tx2)] hover:text-[var(--ac-strong)]"
        >
          Sign in
        </Link>
        <Link
          href="/auth/signup"
          className="press flex h-11 items-center rounded-[22px] bg-[var(--sf)] px-5 text-[13px] font-bold text-[var(--ac-strong)] nm-1"
        >
          Create account
        </Link>
      </div>
    );
  }

  const { profile } = account;
  const name = [profile.firstName, profile.lastName].filter(Boolean).join(" ") || account.email;
  const initials =
    ((profile.firstName[0] ?? "") + (profile.lastName[0] ?? "")).toUpperCase() ||
    account.email[0].toUpperCase();

  const item =
    "block rounded-xl px-3.5 py-2.5 text-[13px] font-semibold text-[var(--tx2)] transition-colors hover:bg-[var(--bg)] hover:text-[var(--ac-strong)]";

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="press flex h-11 items-center gap-2.5 rounded-[22px] bg-[var(--sf)] py-1 pr-4 pl-1 nm-1"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--ac-strong)] text-[12.5px] font-bold text-white">
          {initials}
        </span>
        <span className="max-w-[140px] truncate text-[13px] font-semibold">
          {profile.firstName || "Account"}
        </span>
        <span aria-hidden className={`text-[10px] text-[var(--mut)] transition-transform ${open ? "rotate-180" : ""}`}>
          ▼
        </span>
      </button>

      {open && (
        <NmSurface
          elevation={3}
          role="menu"
          className="animate-rise absolute right-0 z-50 mt-3 w-[min(260px,calc(100vw-48px))] rounded-2xl p-2.5 [animation-duration:0.2s]"
        >
          <div className="px-3.5 pt-2 pb-3">
            <div className="truncate text-[14px] font-semibold">{name}</div>
            <div className="truncate text-[12px] font-medium text-[var(--mut)]">{account.email}</div>
          </div>
          <div className="mb-1 h-px bg-[rgba(58,52,47,0.1)]" />
          <Kicker className="px-3.5 pt-2 pb-1">ACCOUNT</Kicker>
          <Link role="menuitem" href="/profile#details" className={item} onClick={() => setOpen(false)}>
            Profile details
          </Link>
          <Link role="menuitem" href="/profile#event" className={item} onClick={() => setOpen(false)}>
            Event details
          </Link>
          <Link role="menuitem" href="/dashboard" className={item} onClick={() => setOpen(false)}>
            Dashboard
          </Link>
          <div className="my-1 h-px bg-[rgba(58,52,47,0.1)]" />
          <button
            role="menuitem"
            type="button"
            className={`${item} w-full text-left`}
            onClick={async () => {
              await signOut();
              setOpen(false);
              setAccount(null);
              router.push("/");
              router.refresh();
            }}
          >
            Sign out
          </button>
        </NmSurface>
      )}
    </div>
  );
}
