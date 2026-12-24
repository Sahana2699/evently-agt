import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Runs before every request. Two jobs.
 *
 * 1. Refresh the Supabase session. Server Components can read cookies but
 *    cannot set them, so token refresh has to happen here — otherwise a couple
 *    mid-checkout gets signed out when their access token expires, losing the
 *    quote they were about to pay for.
 *
 * 2. Issue the anonymous quote token. A couple builds a bundle before they have
 *    an account, and that work is identified by this cookie. Minting it here
 *    rather than in `getOrCreateQuote` matters for the same reason: that runs
 *    inside a Server Component, where setting a cookie throws.
 */

const ANON_COOKIE = "evently_quote_token";
const ANON_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function withAnonToken(request: NextRequest, response: NextResponse): NextResponse {
  if (request.cookies.has(ANON_COOKIE)) return response;

  const token = crypto.randomUUID();
  // Set on the request too, so handlers later in *this* request can read it
  // rather than waiting for the browser to send it back on the next one.
  request.cookies.set(ANON_COOKIE, token);
  response.cookies.set(ANON_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: ANON_COOKIE_MAX_AGE,
    path: "/",
  });
  return response;
}

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Without Supabase configured there is no session to refresh, but the app
  // still runs on fixture data, so the anonymous token is still issued.
  if (!url || !key) return withAnonToken(request, response);

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        for (const { name, value } of toSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of toSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // Touching the user is what triggers the refresh. Do not remove.
  await supabase.auth.getUser();

  return withAnonToken(request, response);
}

export const config = {
  matcher: [
    // Everything except static assets and image optimisation output.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
