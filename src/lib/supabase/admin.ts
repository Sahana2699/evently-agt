/**
 * Service-role Supabase client. Bypasses row level security entirely.
 *
 * Only two callers are legitimate: the Stripe webhook (which must write a
 * booking with no user session attached) and the availability hold, which has
 * to mutate rows no couple owns. Anything else should use the server client.
 */
import { createClient } from "@supabase/supabase-js";
import { publicEnv, serverEnv } from "@/lib/env";

export function createSupabaseAdminClient() {
  return createClient(
    publicEnv().NEXT_PUBLIC_SUPABASE_URL,
    serverEnv().SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
