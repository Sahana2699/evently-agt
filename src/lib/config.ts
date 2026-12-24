/**
 * Which backing services are actually wired up.
 *
 * The app has to be useful before Supabase and Stripe exist — frontend work
 * shouldn't be blocked on provisioning accounts. These checks let each screen
 * degrade on purpose: catalog reads fall back to local fixtures, and anything
 * that genuinely needs a service says so instead of throwing a 500.
 *
 * Detection is presence-only and never throws, unlike `publicEnv()`, which
 * validates and is meant to fail loudly once a service is expected to be there.
 */

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function isSupabaseAdminConfigured(): boolean {
  return isSupabaseConfigured() && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function isStripeConfigured(): boolean {
  return Boolean(
    process.env.STRIPE_SECRET_KEY &&
      process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
  );
}

/**
 * True when the catalog is being served from `src/lib/fixtures.ts` rather than
 * Postgres. Screens use this to show a build-mode banner, so nobody mistakes
 * fixture data for real inventory.
 */
export function isUsingFixtures(): boolean {
  return !isSupabaseConfigured();
}
