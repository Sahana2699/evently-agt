import type { Profile } from "@/lib/account";

/**
 * A ready-made account for demos, preview mode only.
 *
 * Preview accounts live in one browser's localStorage, so a cleared browser
 * loses them. This one is seeded on demand instead, and visitors are signed in
 * to it automatically (see `getCurrentAccount`) until they sign out. The "Try
 * the demo account" button and typing these credentials also work on any
 * fresh browser.
 *
 * Test values, not secrets — it never exists once Supabase is configured.
 */
export const DEMO_ACCOUNT = {
  email: "maya@demo.com",
  password: "90807090",
  profile: {
    firstName: "Maya",
    lastName: "Reyes",
    phone: "(214) 555-0142",
    eventType: "Wedding",
    eventDate: "2027-05-15",
    guestCount: 120,
    budgetDollars: 45000,
    city: "Dallas",
    vibe: "Garden",
    completed: true,
  } satisfies Profile,
};
