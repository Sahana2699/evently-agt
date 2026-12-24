import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { claimAnonymousQuotes } from "@/lib/quotes";

/**
 * Completes sign-in and attaches the couple's anonymous work to their new account.
 *
 * Claiming here rather than lazily elsewhere means the bundle they built before
 * signing in is theirs from the first authenticated request onward.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const rawNext = searchParams.get("next");

  // Same-origin paths only. An attacker-supplied absolute URL here would send a
  // freshly authenticated couple somewhere else entirely.
  const next =
    rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/venues";

  if (!code) {
    return NextResponse.redirect(`${origin}/auth/login?error=missing_code`);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    return NextResponse.redirect(`${origin}/auth/login?error=exchange_failed`);
  }

  await claimAnonymousQuotes(data.user.id);

  return NextResponse.redirect(`${origin}${next}`);
}
