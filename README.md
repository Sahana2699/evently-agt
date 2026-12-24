# Evently

A transactable marketplace for booking and budgeting major events. A couple
picks a venue, bundles in everything else the day needs — catering, bar,
photography, decor, entertainment — watches one running total, and locks the
date with a single deposit that holds the venue and every vendor at once.

Launch market: Dallas–Fort Worth.

## Status

Couple-facing MVP. Four screens against a live database:

| Route | Screen |
|---|---|
| `/` | Landing |
| `/venues` | Discover — venue grid, filters in the URL |
| `/venues/[slug]` | Build bundle — options and the live budget rail |
| `/checkout/[quoteId]` | Checkout — Stripe deposit |
| `/events/[bookingId]` | My event — totals and vendor roster |

Out of scope for now: vendor self-serve portal, native apps, the AI features,
corporate events, multi-currency, premium listings. See `docs/` in the parent
folder for the investor memorandum those roadmap items come from.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Supabase (Postgres,
Auth, Storage) · Stripe PaymentIntents · Vitest.

## Getting started

Requires Node 22+.

```bash
npm install
npm run dev
```

**No Supabase or Stripe needed to start.** With `.env.local` absent, the app
runs on the local catalog in `src/lib/fixtures.ts` — the same venues, options
and prices as `supabase/seed.sql`. Discover, the bundle builder and its live
budget all work, and selections persist in a cookie. Screens that genuinely need
a service say so rather than failing: checkout renders its real order summary
with the card fields replaced by a notice, and `/events/<quoteId>` renders the
confirmation screen as a clearly-labelled preview.

`src/lib/fixtures.test.ts` parses `supabase/seed.sql` and compares, so the two
catalogs cannot drift apart silently.

To connect the real services, `cp .env.example .env.local` and fill it in — the
fixture paths switch off as soon as the keys are present.

### Supabase

Create a project, then apply the schema and seed. With the CLI linked to a
hosted project:

```bash
npx supabase link --project-ref <your-ref>
npx supabase db push
```

Then run `supabase/seed.sql` in the SQL editor (or `npx supabase db reset` if
you're running locally under Docker). The seed is idempotent — it truncates and
rebuilds the catalog without touching quotes or bookings.

Enable the Google provider under Authentication > Providers if you want the
Google sign-in button to work; magic links work with no extra setup.

### Stripe

Use test-mode keys. To exercise the webhook locally:

```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

Paste the `whsec_…` it prints into `STRIPE_WEBHOOK_SECRET`. Test card:
`4242 4242 4242 4242`, any future expiry, any CVC.

## Architecture notes

**All money is integer cents.** `src/lib/money.ts` is the only place dollars are
converted, aside from `supabase/seed.sql`.

**`src/lib/pricing.ts` is the single source of truth for every figure.** The
budget rail, venue cards, order summary, checkout and dashboard all call it.
`src/lib/pricing.test.ts` pins it to the numbers in the design prototype, so a
regression in the pricing model fails the suite rather than shipping.

**The client never sends an amount.** The bundle builder prices optimistically
so the rail responds without a round trip, but only option ids and guest count
cross the boundary. `priceQuote()` recomputes the total from the database, and
that figure alone is what Stripe is authorised for.

**Bookings freeze their pricing.** `bookings.line_items`, `total_cents` and
`deposit_cents` are written when the PaymentIntent is created and never
recomputed. A venue that raises its base rate tomorrow does not move a confirmed
order.

**The webhook is the authority on payment.** `POST /api/webhooks/stripe`
confirms bookings; the post-payment redirect is only a convenience. Handlers are
idempotent — a unique index on `stripe_payment_intent_id` makes a repeated
delivery a no-op, and Stripe does repeat deliveries.

**Bookings cannot be made inside 60 days.** `MIN_BOOKING_LEAD_DAYS` must exceed
`BALANCE_DUE_DAYS_BEFORE_EVENT`, or a booking's balance falls due before its
deposit is even taken. `supabase/seed.sql` opens availability on the same floor.

**Dates are held, not reserved optimistically.** Checkout takes a 20-minute hold
via a conditional update, so two simultaneous checkouts for the same Saturday
cannot both succeed. `expire_stale_holds()` releases abandoned ones.

**Payments are platform-account only.** No Stripe Connect yet: splitting a
deposit across a venue and five vendors needs each onboarded as a connected
account, and the escrow/compliance question is still open. `vendors.
stripe_account_id` and the `src/lib/stripe.ts` boundary exist so that migration
is a code change, not a data migration.

## Scripts

```bash
npm run dev     # dev server
npm run build   # production build (also typechecks)
npm test        # pricing engine tests
npm run lint
```

## Open product questions

- **The take rate isn't modelled.** The business plan is an 8–12% commission,
  but nothing in the pricing engine represents it. Is commission baked into
  displayed prices, or added as a visible line? This has to be settled before
  real inventory is onboarded — it changes both `pricing.ts` and vendor
  contracts.
- **Cancellation and refund policy.** A deposit is taken with no terms attached.
