/**
 * Email-and-password accounts and the profile behind them.
 *
 * Two backends behind one interface, chosen the same way as the catalog:
 *
 * - Supabase, once it's configured. Auth is `signUp` / `signInWithPassword`;
 *   the profile is a row in `profiles` (supabase/migrations/0002_profiles.sql),
 *   guarded by row level security.
 * - Preview mode, before it is. Accounts live in this browser's localStorage so
 *   sign-up, the questionnaire and the welcome screen can be built and tried
 *   without provisioning anything. Passwords are stored as a salted SHA-256
 *   hash, never in the clear — but this is a stand-in, not real security, and
 *   every screen that uses it says so.
 *
 * Client-only: everything here touches the browser client or localStorage.
 */

import { isSupabaseConfigured } from "@/lib/config";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { publicEnv } from "@/lib/env";
import { DEMO_ACCOUNT } from "@/lib/demo-account";

export interface Profile {
  firstName: string;
  lastName: string;
  phone: string;
  eventType: string;
  /** ISO yyyy-mm-dd, or "" if they haven't picked a date yet. */
  eventDate: string;
  guestCount: number | null;
  budgetDollars: number | null;
  city: string;
  vibe: string;
  completed: boolean;
}

export interface Account {
  id: string;
  email: string;
  profile: Profile;
}

export const EMPTY_PROFILE: Profile = {
  firstName: "",
  lastName: "",
  phone: "",
  eventType: "",
  eventDate: "",
  guestCount: null,
  budgetDollars: null,
  city: "",
  vibe: "",
  completed: false,
};

export const MIN_PASSWORD_LENGTH = 8;

export type SignUpResult =
  | { ok: true; needsEmailConfirmation: boolean }
  | { ok: false; error: string };

export type SignInResult = { ok: true; account: Account } | { ok: false; error: string };

export function isPreviewMode(): boolean {
  return !isSupabaseConfigured();
}

// ---------------------------------------------------------------------------
// Preview backend (localStorage)
// ---------------------------------------------------------------------------

const PREVIEW_USERS = "evently_preview_users";
const PREVIEW_SESSION = "evently_preview_session";

/**
 * Tells the server a preview account is signed in, so the landing page can
 * send them straight to their dashboard before rendering. Routing only — it
 * proves nothing, and no page trusts it for access. (With Supabase the server
 * reads the real session instead.)
 */
export const SIGNED_IN_HINT = "evently_signed_in";

function setSignedInHint(on: boolean) {
  document.cookie = on
    ? `${SIGNED_IN_HINT}=1; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`
    : `${SIGNED_IN_HINT}=; path=/; max-age=0; samesite=lax`;
}

/**
 * Set when someone signs out in preview mode, so they stay signed out instead
 * of being signed straight back in to the demo account. Read by the landing
 * page too, which is why it's a cookie.
 */
export const DEMO_AUTO_SIGN_IN_OFF = "evently_demo_off";

function setDemoAutoSignInOff(off: boolean) {
  document.cookie = off
    ? `${DEMO_AUTO_SIGN_IN_OFF}=1; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`
    : `${DEMO_AUTO_SIGN_IN_OFF}=; path=/; max-age=0; samesite=lax`;
}

function demoAutoSignInOff(): boolean {
  return document.cookie.split("; ").includes(`${DEMO_AUTO_SIGN_IN_OFF}=1`);
}

function startPreviewSession(email: string) {
  localStorage.setItem(PREVIEW_SESSION, email);
  setSignedInHint(true);
  setDemoAutoSignInOff(false);
}

interface PreviewUser {
  id: string;
  email: string;
  salt: string;
  passwordHash: string;
  profile: Profile;
}

function readPreviewUsers(): Record<string, PreviewUser> {
  try {
    return JSON.parse(localStorage.getItem(PREVIEW_USERS) ?? "{}");
  } catch {
    return {};
  }
}

function writePreviewUsers(users: Record<string, PreviewUser>) {
  localStorage.setItem(PREVIEW_USERS, JSON.stringify(users));
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const bytes = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

/** Creates the demo account in this browser if it isn't there yet. */
async function ensureDemoUser(users: Record<string, PreviewUser>): Promise<PreviewUser> {
  const existing = users[DEMO_ACCOUNT.email];
  if (existing) return existing;
  const salt = crypto.randomUUID();
  const user: PreviewUser = {
    id: crypto.randomUUID(),
    email: DEMO_ACCOUNT.email,
    salt,
    passwordHash: await hashPassword(DEMO_ACCOUNT.password, salt),
    profile: DEMO_ACCOUNT.profile,
  };
  users[DEMO_ACCOUNT.email] = user;
  writePreviewUsers(users);
  return user;
}

function previewAccount(user: PreviewUser): Account {
  return { id: user.id, email: user.email, profile: user.profile };
}

// ---------------------------------------------------------------------------
// Supabase profile mapping
// ---------------------------------------------------------------------------

interface ProfileRow {
  first_name: string;
  last_name: string;
  phone: string;
  event_type: string;
  event_date: string | null;
  guest_count: number | null;
  budget_dollars: number | null;
  city: string;
  vibe: string;
  completed_at: string | null;
}

const PROFILE_COLUMNS =
  "first_name, last_name, phone, event_type, event_date, guest_count, budget_dollars, city, vibe, completed_at";

function fromRow(row: ProfileRow | null): Profile {
  if (!row) return EMPTY_PROFILE;
  return {
    firstName: row.first_name,
    lastName: row.last_name,
    phone: row.phone,
    eventType: row.event_type,
    eventDate: row.event_date ?? "",
    guestCount: row.guest_count,
    budgetDollars: row.budget_dollars,
    city: row.city,
    vibe: row.vibe,
    completed: Boolean(row.completed_at),
  };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export async function signUp(email: string, password: string): Promise<SignUpResult> {
  email = normalizeEmail(email);
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.` };
  }

  if (isPreviewMode()) {
    const users = readPreviewUsers();
    if (users[email]) {
      return { ok: false, error: "An account with that email already exists. Sign in instead." };
    }
    const salt = crypto.randomUUID();
    users[email] = {
      id: crypto.randomUUID(),
      email,
      salt,
      passwordHash: await hashPassword(password, salt),
      profile: EMPTY_PROFILE,
    };
    writePreviewUsers(users);
    startPreviewSession(email);
    return { ok: true, needsEmailConfirmation: false };
  }

  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // If the project requires email confirmation, the link lands them
      // straight in the questionnaire.
      emailRedirectTo: `${publicEnv().NEXT_PUBLIC_SITE_URL}/auth/callback?next=/onboarding`,
    },
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true, needsEmailConfirmation: !data.session };
}

export async function signIn(email: string, password: string): Promise<SignInResult> {
  email = normalizeEmail(email);
  const invalid = { ok: false as const, error: "That email and password don't match an account." };

  if (isPreviewMode()) {
    const users = readPreviewUsers();
    const user = email === DEMO_ACCOUNT.email ? await ensureDemoUser(users) : users[email];
    if (!user || (await hashPassword(password, user.salt)) !== user.passwordHash) {
      return invalid;
    }
    startPreviewSession(email);
    return { ok: true, account: previewAccount(user) };
  }

  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return error.status === 400 ? invalid : { ok: false, error: error.message };
  const account = await getCurrentAccount();
  return account ? { ok: true, account } : invalid;
}

/**
 * Signs in as the demo account, creating it first if this browser doesn't
 * have it. Preview mode only — there's no shared demo login with Supabase.
 */
export async function signInAsDemo(): Promise<SignInResult> {
  if (!isPreviewMode()) {
    return { ok: false, error: "The demo account is only available in preview mode." };
  }
  const user = await ensureDemoUser(readPreviewUsers());
  startPreviewSession(user.email);
  return { ok: true, account: previewAccount(user) };
}

export async function signOut(): Promise<void> {
  if (isPreviewMode()) {
    localStorage.removeItem(PREVIEW_SESSION);
    setSignedInHint(false);
    setDemoAutoSignInOff(true);
    return;
  }
  await createSupabaseBrowserClient().auth.signOut();
}

/** The signed-in account with its profile, or null when nobody is signed in. */
export async function getCurrentAccount(): Promise<Account | null> {
  if (isPreviewMode()) {
    const email = localStorage.getItem(PREVIEW_SESSION);
    let user = email ? readPreviewUsers()[email] : undefined;
    // Nobody signed in and they haven't signed out on purpose: use the demo
    // account, so a demo never starts at a sign-in form.
    if (!user && !demoAutoSignInOff()) {
      user = await ensureDemoUser(readPreviewUsers());
      startPreviewSession(user.email);
    }
    // Keep the hint in step with the real session (e.g. sessions from before
    // the hint existed, or storage cleared by hand).
    setSignedInHint(Boolean(user));
    return user ? previewAccount(user) : null;
  }

  const supabase = createSupabaseBrowserClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: row } = await supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", data.user.id)
    .maybeSingle<ProfileRow>();
  return { id: data.user.id, email: data.user.email ?? "", profile: fromRow(row) };
}

export async function saveProfile(profile: Profile): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isPreviewMode()) {
    const email = localStorage.getItem(PREVIEW_SESSION);
    const users = readPreviewUsers();
    if (!email || !users[email]) return { ok: false, error: "Your session has ended. Sign in again." };
    users[email].profile = profile;
    writePreviewUsers(users);
    return { ok: true };
  }

  const supabase = createSupabaseBrowserClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { ok: false, error: "Your session has ended. Sign in again." };
  const { error } = await supabase.from("profiles").upsert({
    id: data.user.id,
    first_name: profile.firstName,
    last_name: profile.lastName,
    phone: profile.phone,
    event_type: profile.eventType,
    event_date: profile.eventDate || null,
    guest_count: profile.guestCount,
    budget_dollars: profile.budgetDollars,
    city: profile.city,
    vibe: profile.vibe,
    completed_at: profile.completed ? new Date().toISOString() : null,
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

// ---------------------------------------------------------------------------
// Password reset
// ---------------------------------------------------------------------------

const PREVIEW_RESETS = "evently_preview_resets";
const RESET_TTL_MS = 60 * 60 * 1000; // 1 hour, matching Supabase's default

export type ResetRequestResult =
  /** `previewLink` is set only in preview mode, where no email can be sent. */
  { ok: true; previewLink?: string } | { ok: false; error: string };

/**
 * Starts a reset. Always reports success for a well-formed email, whether or
 * not an account exists — otherwise this form tells anyone which emails are
 * registered.
 */
export async function requestPasswordReset(email: string): Promise<ResetRequestResult> {
  email = normalizeEmail(email);

  if (isPreviewMode()) {
    if (!readPreviewUsers()[email]) return { ok: true };
    const token = crypto.randomUUID();
    const resets = JSON.parse(localStorage.getItem(PREVIEW_RESETS) ?? "{}");
    resets[token] = { email, expires: Date.now() + RESET_TTL_MS };
    localStorage.setItem(PREVIEW_RESETS, JSON.stringify(resets));
    return { ok: true, previewLink: `/auth/reset?token=${token}` };
  }

  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    // The callback exchanges the emailed code for a session, then lands on the
    // reset form, where `updateUser` sets the new password.
    redirectTo: `${publicEnv().NEXT_PUBLIC_SITE_URL}/auth/callback?next=/auth/reset`,
  });
  // Rate limits are the one error worth surfacing; anything else stays vague.
  if (error && error.status === 429) {
    return { ok: false, error: "Too many attempts. Wait a minute and try again." };
  }
  return { ok: true };
}

/**
 * Sets a new password. In preview mode `token` is the one from the simulated
 * email link; with Supabase the recovery session from the real link is used.
 */
export async function resetPassword(
  password: string,
  token: string | null,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.` };
  }
  const expired = {
    ok: false as const,
    error: "This reset link has expired or was already used. Request a new one.",
  };

  if (isPreviewMode()) {
    const resets = JSON.parse(localStorage.getItem(PREVIEW_RESETS) ?? "{}");
    const entry = token ? resets[token] : undefined;
    if (!entry || entry.expires < Date.now()) return expired;
    const users = readPreviewUsers();
    const user = users[entry.email];
    if (!user) return expired;
    user.salt = crypto.randomUUID();
    user.passwordHash = await hashPassword(password, user.salt);
    writePreviewUsers(users);
    delete resets[token!];
    localStorage.setItem(PREVIEW_RESETS, JSON.stringify(resets));
    startPreviewSession(entry.email);
    return { ok: true };
  }

  const supabase = createSupabaseBrowserClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return expired;
  const { error } = await supabase.auth.updateUser({ password });
  return error ? { ok: false, error: error.message } : { ok: true };
}
