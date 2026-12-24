/**
 * Environment access, validated on first use.
 *
 * Reading process.env inline scatters "it worked locally" failures across the
 * codebase; a missing key should produce one clear error naming the key, not a
 * confusing 500 somewhere downstream.
 *
 * Validation is lazy rather than at module load so that `next build` — which
 * imports every module — doesn't require production secrets to be present. The
 * failure surfaces on the first request that actually needs the value.
 */
import { z } from "zod";

const publicSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z.string().min(1),
  NEXT_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),
});

const serverSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  STRIPE_SECRET_KEY: z.string().min(1),
  STRIPE_WEBHOOK_SECRET: z.string().min(1),
});

function fail(scope: string, error: z.ZodError): never {
  const missing = error.issues.map((i) => i.path.join(".")).join(", ");
  throw new Error(
    `Missing or invalid ${scope} environment variables: ${missing}. ` +
      `Copy .env.example to .env.local and fill it in.`,
  );
}

let publicCache: z.infer<typeof publicSchema> | null = null;

/** Values safe to reach the browser bundle. */
export function publicEnv() {
  if (publicCache) return publicCache;
  // Next.js inlines NEXT_PUBLIC_* only for literal property access, so these are
  // spelled out rather than read from a loop over process.env.
  const parsed = publicSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  });
  if (!parsed.success) fail("public", parsed.error);
  publicCache = parsed.data;
  return publicCache;
}

let serverCache: z.infer<typeof serverSchema> | null = null;

/** Server-only secrets. Throws if reached from the browser bundle. */
export function serverEnv() {
  if (typeof window !== "undefined") {
    throw new Error("serverEnv() must not be called from client code.");
  }
  if (serverCache) return serverCache;
  const parsed = serverSchema.safeParse(process.env);
  if (!parsed.success) fail("server", parsed.error);
  serverCache = parsed.data;
  return serverCache;
}
