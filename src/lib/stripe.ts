/**
 * Stripe access, kept behind one module.
 *
 * The MVP takes the deposit into the platform account as a single PaymentIntent
 * and pays vendors off-platform. Introducing Connect (destination charges or
 * separate transfers) should be a change here and nowhere else, which is why no
 * route handler constructs a Stripe client of its own.
 */
import Stripe from "stripe";
import { serverEnv } from "@/lib/env";

let cached: Stripe | null = null;

export function stripe(): Stripe {
  if (!cached) {
    cached = new Stripe(serverEnv().STRIPE_SECRET_KEY, {
      typescript: true,
    });
  }
  return cached;
}
