# Evently — change log

A running record of every change made to this project, newest first. Add an
entry for each change: the date, what changed, which files, and anything the
next person needs to know (setup steps, known gaps).

This project folder is not a git repository, so this file is the only history
of what changed and why. Changes made before 2026-10-22 were not recorded here.

---

## 2026-11-02 — Discover hub (from the "Discover Page UI/UX Specification")

Built from the owner's spec (v1.0, Nov 2 2026). `/discover` previously had no
page — the rail's **Discover** link was a 404.

- **`/discover` — the hub** (`src/app/discover/(hub)/page.tsx`):
  - Header ("EVENTLY DISCOVER · Discover & bundle everything you need") with
    the event facts (guests · date · Dallas–Fort Worth), **Edit** (a small
    date + guests form; plain GET, reloads with new URL params) and **Clear**.
    Soft cream→lavender wash (`discover-hero` in globals.css).
  - **8 category cards** in the spec's colours: Venue & ceremony (#1F3A5F),
    Reception venue (#D4A574), Catering & bar (#FF6B6B), Photography & video
    (#7B3FF2), Music & entertainment (#E95D8A), Florals & decor (#D65F7D),
    Cake & desserts (#F4D8A8), Hair, makeup & styling (#9D7BA8). Inline line
    icons (`CategoryIcon.tsx`, no icon library added); dark icon ink on the
    light colours for contrast. Whole card is the link with an aria-label
    ("Catering & bar, 6 packages"). Hover: lift + 1.02 scale + deeper shadow
    (existing `discover-card` utility) + 5% colour wash. Count badge pulses
    gently (`animate-soft-pulse`, only when motion is allowed).
  - Grid: 1 column under 375px, 2 on phones, 3 on tablets, 4 on wide screens.
    On phones the small cards drop the description line and hyphenate titles.
  - Skeleton loading (`(hub)/loading.tsx`, `skeleton` shimmer utility). It
    lives in a `(hub)` route group so it doesn't wrap the sub-pages — wrapping
    them made 404s and redirects stream as 200s.
- **Counts are real, not the spec's sample numbers** (47, 32, …): venues that
  fit the guest count and date, and the number of packages per category.
  Cake & desserts and Hair & makeup have nothing in the catalog, so their
  cards say "Coming soon" and open the spec's empty state.
- **`/discover/venue` — Ceremony or reception?** Two large solid-navy cards
  (white text), with Back to Discover. Each opens `/venues?use=ceremony|reception`.
- **Ceremony vs reception** (`venueHosts` in `src/lib/catalog.ts`): the catalog
  has no column for it, so it's derived — chapels and venues with outdoor
  space host ceremonies; anything that isn't a chapel hosts receptions.
  Today: 4 ceremony, 5 reception (3 do both). New `use` URL param and filter
  (`search-params.ts`, `listVenues`); the venue list has All / Ceremony /
  Reception chips, a type-specific heading and Back to Discover.
- **`/discover/[category]`** (catering, photo, music, flowers, cake, beauty):
  every package in the category priced for the couple's guest count (e.g.
  Full bar $52/guest → $7,800 for 150), Food / Bar filter chips on Catering &
  bar, and "Choose in my bundle →" (or "Pick a venue to add →" before a
  bundle exists). Unknown categories are a real 404 (`dynamicParams = false`).
- **Keyboard:** Escape goes back to Discover from every sub-page and the venue
  list (`EscapeBack.tsx`; ignored while typing in a field).
- Rail **Discover** now goes to the hub (with the event params) from the hub,
  its sub-pages and the venue list.
- **Deliberate differences from the spec:**
  - Kept the app's clay look and fonts (Plus Jakarta / Instrument Serif)
    instead of white cards, Poppins/Open Sans and the #00A8CC teal buttons;
    the spec's colours are used as each category's accent.
  - Provider cards show packages, not vendors: the catalog has no vendor
    names, photos, ratings, reviews or price tiers, so none are invented.
  - "Add" can't add straight from Discover yet — packages are chosen inside a
    venue's bundle, so the button leads there. No "Load more" (≤6 per page).
- Fixed along the way: the header's Edit popover rendered behind the cards
  (stacking context from the fade-in) — header now sits on its own layer.
- Files: `src/app/discover/(hub)/page.tsx`, `(hub)/loading.tsx`,
  `venue/page.tsx`, `[category]/page.tsx`; `src/components/discover/`
  (`ServiceCard`, `CategoryIcon`, `EventSummary`, `BackLink`, `EscapeBack`);
  `src/lib/discover.ts`; edits to `catalog.ts`, `search-params.ts`,
  `venues/page.tsx`, `globals.css`.
- Verified in the browser at desktop, tablet and phone widths: counts, the
  venue chooser, ceremony list, catering filter and prices, empty state,
  Escape, Edit form, 404 for unknown categories, no sideways scrolling.
  Typecheck, lint and tests pass.

---

## 2026-11-02 — Demo account: new login, signed in automatically

- **Demo credentials (preview mode only, chosen by the project owner):**
  email `Maya@demo.com` (stored lower-case, sign-in is case-insensitive),
  password `90807090`. Profile unchanged (Maya Reyes, garden wedding, Dallas,
  May 15 2027, 120 guests, $45,000). Set in `src/lib/demo-account.ts`.
- **No more signing in for demos:** in preview mode, if nobody is signed in,
  the app signs in to the demo account automatically and goes to the
  dashboard — including on a fresh or wiped browser.
  - Clicking **Sign out** turns this off (cookie `evently_demo_off`), so the
    home page and sign-up flow can still be shown. Signing in again (any
    account, or the demo button) turns it back on.
  - Clearing the browser's cookies and storage turns it back on too.
- Files: `src/lib/account.ts` (`getCurrentAccount` auto-signs in;
  `signOut` sets, `startPreviewSession` clears `DEMO_AUTO_SIGN_IN_OFF`),
  `src/app/page.tsx` (landing page sends visitors to the dashboard unless
  they've signed out).
- The old demo login (`demo@evently.test`) is no longer created; browsers that
  already have it keep it as an ordinary preview account.
- Verified in the browser: wiped storage → `/` lands on Maya's dashboard;
  Sign out → home page stays; typing the credentials → dashboard. Typecheck
  and lint pass.

---

## 2026-10-29 — Venue photos

- Every venue now has a photo, on its Discover card and across the top of its
  bundle page. These are **not** the owner-supplied home-page photos (by
  request): they are free-licence Unsplash photos picked to match each venue's
  style. They are stand-ins, not pictures of the real venues, and the venue
  page says so ("representative image") with a photographer credit.
  - The Room on Main → brick columns and tall factory windows (LISK OBE)
  - Marty Leonard Chapel → timber-lattice chapel (Yash Mannepalli)
  - The Filter Building → ceremony chairs at the water's edge (Patti Black)
  - Arlington Hall → white colonnaded mansion (Nikita Kulikov)
  - Bowden Events → garden ceremony with white florals (Jonathan Borba)
  - Stockyards Hotel Ballroom → beamed hall with chandeliers (DJFrancisco Perez)
- Photos are loaded from `images.unsplash.com` (not stored in the repo) and
  resized by `next/image`. `next.config.ts` now allows that host via
  `images.remotePatterns` — the dev server must restart after config changes.
- Stored in the existing `hero_image_path` field: set in `src/lib/fixtures.ts`
  and, to keep the database in sync, in `supabase/seed.sql`.
- New `src/lib/venue-photos.ts`: `venuePhoto(venue)` returns the URL, alt text
  and credit; venues without a photo still get the old placeholder.
- `src/components/booking/VenueCard.tsx`: photo with a style tag, zooms on
  hover. `src/app/venues/[slug]/page.tsx`: new `VenueHero` with credit.
- To swap a photo: change the id in both `fixtures.ts` and `seed.sql`, and its
  alt/credit in `venue-photos.ts`.
- Verified in the browser: all six photos load on Discover and the chapel page
  shows its hero and credit. Typecheck, lint and tests pass.

---

## 2026-10-29 — Demo account

- **Credentials (preview mode only, test values):** changed on 2026-11-02 —
  see the entry above. Defined in `src/lib/demo-account.ts`.
- Profile is pre-filled and complete: Maya Reyes, garden wedding in Dallas on
  May 15 2027, 120 guests, $45,000 budget — so it lands straight on the
  dashboard with no questionnaire.
- Survives storage resets: the account is created on demand in whichever
  browser uses it. Two ways in:
  - **"Try the demo account"** button on the sign-in page (one click, no typing;
    shown only in preview mode).
  - Typing the credentials into the sign-in form also works on a fresh browser.
- Changes made while signed in (profile edits, password reset) stick in that
  browser until its storage is cleared, then the demo resets to the defaults.
- Files: `src/lib/demo-account.ts` (new), `src/lib/account.ts`
  (`ensureDemoUser`, `signInAsDemo`, `signIn` seeds the demo user),
  `src/components/auth/PasswordAuthForm.tsx` (demo button).
- Not available once Supabase is configured — create a real test user there.
- Verified in the browser: both the button and typed sign-in reach the
  dashboard after wiping preview storage. Typecheck and lint pass.

---

## 2026-10-29 — Photos on the home page

- Added five event photos supplied by the project owner to
  `src/assets/landing/`: `glasshouse-ceremony.jpg`, `white-floral-aisle.jpg`,
  `garden-terrace-ceremony.jpg`, `long-table-florals.jpg`,
  `candlelit-table.webp`. The large JPGs were scaled down to 1600px wide;
  `next/image` serves resized, modern-format copies with blur-up placeholders.
- **Home page (`src/app/page.tsx`):**
  - **Photo mosaic** under the hero buttons: the glasshouse ceremony large on
    the left ("CEREMONY · Glass, greenery and golden light"), the white floral
    aisle top-right ("DECOR & FLORALS · Priced into your bundle"), and a
    "ONE BOOKING · Ceremony to last dance." card with an Explore venues link.
    Photos sit in the same rounded, raised frames as the rest of the UI, with
    a dark gradient so captions stay readable, and zoom slightly on hover.
  - **Promise cards now have photos:** ONE MARKETPLACE → garden terrace,
    ONE PRICE → long table with florals, ONE DEPOSIT → candlelit table. The
    photo zooms gently when the card is hovered (alongside the existing lift
    and accent bar).
  - Stacks into one column on phones with no sideways scrolling; the main
    photo is preloaded (Next 16 `preload` prop — `priority` is deprecated).
- New `Photo` helper component at the bottom of `src/app/page.tsx`.
- Verified in the browser at desktop and phone widths: all five photos load,
  hover zoom works, no console errors. Typecheck and lint pass.
- Note: the browser preview pane restarted with empty storage during this
  session, which wiped the local preview test account (preview accounts live
  only in browser storage until Supabase is connected).

---

## 2026-10-24 — Messages is now support chat; vendor Message buttons removed

- **Removed** the per-vendor **Message** buttons from the My event vendor
  roster (`src/app/events/[bookingId]/page.tsx`) and the dashboard bundle list,
  plus the dashboard's "Message vendors" button
  (`src/components/dashboard/DashboardView.tsx`).
- **Messages (`/messages`) is now support / assistance with Evently**, not
  per-vendor threads. Deleted `src/components/messages/VendorMessages.tsx`;
  added `src/components/messages/SupportChat.tsx`; rewrote
  `src/app/messages/page.tsx`.
  - One conversation with **Evently support**, greeting the user by first
    name.
  - **Quick help** list: How does the deposit work? · When is the balance
    due? · How far ahead do I need to book? · Can I change my bundle? · Are
    there any hidden fees? · What's the cancellation policy? Tapping one
    answers instantly (labelled "Instant answer"). Deposit %, balance-due days
    and booking lead time come from `src/lib/pricing.ts`, so answers always
    match what checkout does.
  - Free-text questions are saved per account in this browser.
  - **Known gap:** no support inbox exists yet, so typed messages don't reach
    anyone and get no reply; the page says so. Needs a support backend
    (e.g. a `support_messages` table + an admin view, or a helpdesk tool).
  - The cancellation answer says the policy is still being finalised — it is
    an open product question in README.md.
- The **Messages** item stays in the left menu.
- Verified in the browser: no Message buttons on My event or dashboard; quick
  question answers instantly; typed message saves. Typecheck and lint pass.

---

## 2026-10-23 — Signed-in users skip the home page

- **The home page (`/`) is now only for visitors who aren't signed in.**
  Anyone signed in (e.g. Maya) who opens `/` — by typing it or clicking the
  Evently logo — goes straight to `/dashboard`. Signing out returns you to the
  home page.
- How: `src/app/page.tsx` checks on the server before rendering, so the home
  page never flashes.
  - *With Supabase:* it reads the real session.
  - *Preview mode:* accounts live in the browser, which the server can't see,
    so `src/lib/account.ts` now sets a small `evently_signed_in` cookie on
    sign-in, sign-up and password reset, and clears it on sign-out. It is only
    a routing hint — no page trusts it for access.
  - `src/components/auth/SignedInRedirect.tsx` is a browser-side backstop
    (covers sessions from before the cookie existed).
- Verified: signed-in `/` → 307 redirect to `/dashboard`; signed-out `/` →
  200 home page; sign out → home page; sign in → dashboard ("Welcome back,
  Maya."). This also covers the sign-out → sign-in check that was left
  untested in the previous entry.

---

## 2026-10-23 — Dashboard, profile menu, vendor messages, all steps clickable

### Dashboard (`/dashboard`)

- **Signing in now lands on the dashboard** (default `next` for login, sign-up,
  questionnaire and welcome is `/dashboard`). Checkout's `?next=/checkout/...`
  still returns people to their order.
- Shows: "Welcome back, {first name}" + personal tag-line; four stats
  (countdown to the date, guests, budget, bundle total + deposit); **Your
  bundle** — venue, date, guests, a budget gauge (bundle total vs. budget,
  "Within/Over budget"), every line item with a **Message** link, and buttons
  for Go to checkout / Edit bundle / Message vendors; **Event details** — event,
  vibe, date, where, with Edit.
- With no bundle yet, it shows a "Find my venue" button pre-filtered with the
  profile's guests, date and budget.
- Files: `src/app/dashboard/page.tsx` (loads + prices the last bundle on the
  server), `src/components/dashboard/DashboardView.tsx` (profile + layout).
- Welcome screen's main button is now **Go to my dashboard**, with
  **Find my venue** beside it.

### Profile menu (top-right)

- `src/components/auth/ProfileMenu.tsx` — initials avatar + first name. Opens a
  menu with name/email, **Profile details**, **Event details**, **Dashboard**
  and **Sign out**. Closes on outside click or Esc. Signed out, it shows
  Sign in / Create account instead.
- Shown on the home page header and at the top-right of every app page
  (Discover, Build bundle, Checkout, My event, Dashboard, Messages, Profile).
- Replaced and deleted `src/components/auth/AccountNav.tsx`.
- **Profile page** `/profile` (`src/app/profile/page.tsx`,
  `src/components/dashboard/ProfileView.tsx`): Profile details (name, email,
  phone) at `#details`, Event details (event, date, guests, budget, where,
  vibe) at `#event`, plus Edit my answers and Sign out.

### Every rail step is clickable

- **Before:** on Discover, "Build bundle", "Checkout" and "My event" were
  greyed-out text; you couldn't step back or forward to change things.
- **Now:** all steps are always links. `src/lib/journey.ts` +
  `src/components/layout/JourneyRecorder.tsx` remember the last bundle,
  checkout and event links (and the quote id) in an `evently_journey` cookie;
  the rail in `src/components/layout/AppShell.tsx` uses those on every page.
  Before anything exists, steps go somewhere sensible: Build bundle/Checkout →
  venue list, My event → dashboard (with a tooltip saying why).
- Rail now has **Dashboard** at the top, **BOOKING STEPS** (the four steps) and
  **Messages** at the bottom.
- Cookie values are re-validated on every read (same-origin paths only, uuid
  quote id), and quotes still load through `getQuote`, which enforces
  ownership.

### Messages (`/messages`)

- New rail section. Lists the venue and each vendor in the current bundle
  (Catering, Liquor, Photography, Decor & florals, Entertainment); pick one to
  open its conversation. Each vendor has suggested starter questions.
- **Message** buttons on each line of the dashboard bundle and the My event
  vendor roster open the right vendor's thread (`/messages?vendor=catering`).
- Files: `src/app/messages/page.tsx`,
  `src/components/messages/VendorMessages.tsx`.
- **Known gap:** vendors have no accounts or inboxes yet (the vendor portal is
  out of scope for the MVP), so messages are **saved in this browser only and
  do not reach vendors**. The page says so; nothing pretends a vendor replied.
  Real delivery needs vendor accounts + a messages table.

### Bugs fixed along the way

- **Bundle date lost on the way to checkout:** the bundle builder never saved
  the event date, so Checkout / My event showed the venue's first open date
  (e.g. Dec 22, 2026) instead of the chosen one (May 15, 2027). The builder
  now saves date, guests and budget cap when the page loads as well as on
  every change (`BundleBuilder.tsx`); the server action
  (`src/app/venues/[slug]/actions.ts`) checks the date is still open before
  saving it.
- **"Back to bundle" from checkout reset guests/date to defaults** — the link
  now carries the quote's guests, date and cap.
- Profile menu spilled off-screen on narrow windows — width now capped to the
  screen.

### Verified

- `npx tsc --noEmit`, `npx eslint src`, `npx vitest run` (45 tests) pass.
- In the browser: profile menu opens with all options; dashboard with and
  without a bundle; rail links on Discover, Bundle, Checkout and My event all
  live and pointing at the remembered bundle; checkout reached from the rail
  shows the bundle's real date and guests; Message buttons open the right
  vendor; sending a message works and persists; profile page shows both
  sections.
- Not clicked through in the browser: sign out → sign in → lands on dashboard
  (the default was changed in code; earlier sign-in testing covered the
  redirect mechanism).

---

## 2026-10-23 — Home page redesign, hover cards, auth animations, forgot password

### Home page (`src/app/page.tsx`)

- **"Evently" is now the big centred headline** (Instrument Serif italic,
  88px on phones / 148px on desktop, in the clay accent colour). It is the
  page's `<h1>`.
- **"Book the whole day in one place."** sits under it as a much smaller
  tag-line (19–22px), followed by the description and the two buttons, all
  centred.
- The small "E Evently" wordmark in the top-left was removed from the home
  page (the big headline replaces it); the header now holds only the
  Sign in / Create account links, top right.
- **ONE MARKETPLACE / ONE PRICE / ONE DEPOSIT cards** are now raised cards
  instead of recessed wells. **On hover** each card lifts 6px, its shadow
  deepens, a clay accent bar slides in along the top edge, and its label turns
  accent-coloured.
- Hero content rises gently into place on page load.

### Animations (`src/app/globals.css`)

New CSS utilities, all switched off for users with "reduce motion" turned on
(existing global rule):

| Utility | Effect | Used on |
|---|---|---|
| `animate-rise` | Fades in and slides up 12px over 0.5s | Home hero, every auth screen (via `AuthFrame`), success messages |
| `press` | Lifts 1px on hover; on click sinks 1px, scales to 97% and presses in | Sign in / Create account / Sign out (home header), home hero buttons, submit buttons on sign-up, sign-in, questionnaire, forgot and reset |
| `promise-card` | Lift + deeper shadow on hover | The three home-page cards |

So clicking **Sign in** or **Create account** presses the button in, and the
auth page then rises into view.

### Forgot password

- **"Forgot password?"** link under the password field on `/auth/login`.
- **`/auth/forgot`** (`src/app/auth/forgot/page.tsx`,
  `src/components/auth/ForgotPasswordForm.tsx`) — enter email, "Send reset
  link". Always says "If an account exists…" so it never reveals which emails
  are registered.
- **`/auth/reset`** (`src/app/auth/reset/page.tsx`,
  `src/components/auth/ResetPasswordForm.tsx`) — new password + confirm. On
  success the user is signed in and sent to the home page.
- `src/lib/account.ts` — added `requestPasswordReset()` and `resetPassword()`.
  - *With Supabase:* sends a real reset email
    (`resetPasswordForEmail`); the link goes through `/auth/callback` to
    `/auth/reset`, which calls `updateUser({ password })`.
  - *Preview mode (no Supabase):* no email can be sent, so the page shows the
    link that would have been emailed. Links expire after 1 hour and work
    only once.
  - In Supabase, add `<site>/auth/callback` to Authentication → URL
    Configuration → Redirect URLs for the reset email link to work.

### Other

- Stopped a leftover `next dev` server (old process on port 3000) that was
  blocking the dev server from starting; Next.js allows only one dev server
  per project folder.

### Verified

- `npx tsc --noEmit` and `npx eslint src` pass.
- In the browser: big centred title and smaller tag-line render; hovering a
  card lifts it, shows the accent bar and recolours its label; buttons carry
  the press transition; forgot → reset link → new password → signed in
  ("Hi, Maya"); the used reset link is removed. No console errors.

---

## 2026-10-22 — Accounts, profile questionnaire and personalised welcome

**Goal:** improve the home page with email-and-password accounts, a profile
questionnaire after sign-up, and a welcome screen that greets the user by first
name with an Evently tag-line customised to their event.

### New user flow

1. **Home page (`/`)** → "Create account" / "Sign in" in the header, plus a
   "Create a free account" button beside "Browse venues".
2. **Sign up (`/auth/signup`)** — email, password (min 8 chars), confirm
   password, show/hide toggle. "Step 1 of 3".
3. **Questionnaire (`/onboarding`)** — three short pages, "Step 2 of 3":
   - *About you:* first name (required), last name, phone (required, ≥10 digits),
     email shown read-only.
   - *Your event:* event type (required — Wedding, Engagement party, Rehearsal
     dinner, Bridal or baby shower, Birthday, Anniversary, Graduation, Other
     celebration), date, guest count, city in DFW.
   - *Your style:* vibe (Romantic, Rustic, Modern, Garden, Glam, Intimate) and
     total budget.
4. **Welcome (`/welcome`)** — "Welcome, {first name}." plus Evently's tag-line
   ("one place, one price, one deposit") rewritten around their answers, e.g.
   *"Your garden wedding for 120 guests in Fort Worth — one place, one price,
   one deposit."* and a countdown line. Shows event / date / guests / budget,
   and "Find my venue" opens `/venues` pre-filtered with their guests, date and
   budget. "Edit my answers" returns to the questionnaire. "Step 3 of 3".
5. **Sign in (`/auth/login`)** — email + password. Sends people who never
   finished the questionnaire back to it; everyone else goes to `next`
   (default `/venues`). Checkout's `?next=/checkout/...` still works and keeps
   the "Almost there." copy.
6. Once signed in, the home header shows **"Hi, {first name}"** and
   **Sign out**.

### Files added

| File | What it does |
|---|---|
| `src/lib/account.ts` | Sign up, sign in, sign out, current account, save profile. Two backends: Supabase when configured, otherwise **preview mode** (localStorage, salted SHA-256 password hash). |
| `src/lib/welcome.ts` | Questionnaire choices (event types, vibes, cities) and `personalTagline()` which builds the welcome copy. |
| `src/lib/welcome.test.ts` | Tests for the tag-line and date countdown. |
| `src/lib/redirect.ts` | `safeNext()` — only same-origin `next` paths are allowed (blocks open redirects). |
| `src/components/auth/AuthFrame.tsx` | Shared centred page frame for the auth screens + the "Preview mode" notice. |
| `src/components/auth/PasswordAuthForm.tsx` | Email/password form used by both sign-up and sign-in. |
| `src/components/auth/ProfileQuestionnaire.tsx` | The 3-page questionnaire. |
| `src/components/auth/WelcomeScreen.tsx` | The personalised welcome screen. |
| `src/components/auth/AccountNav.tsx` | Home-page header account links / greeting. |
| `src/app/auth/signup/page.tsx` | `/auth/signup` route. |
| `src/app/onboarding/page.tsx` | `/onboarding` route. |
| `src/app/welcome/page.tsx` | `/welcome` route. |
| `supabase/migrations/0002_profiles.sql` | `profiles` table (one row per user) with row-level security so users read/write only their own profile. |
| `MEMORY.md` | This change log. |

### Files changed

- `src/app/page.tsx` — header now holds `AccountNav`; added "Create a free
  account" button in the hero.
- `src/app/auth/login/page.tsx` — rewritten: email + password form in the new
  `AuthFrame` instead of the magic-link/Google form inside the checkout shell.

### Not changed / left in place

- `src/components/auth/LoginForm.tsx` (magic link + Google sign-in) is no
  longer used by any page but was kept, not deleted. Remove it if password
  sign-in is the only method you want.
- `src/app/auth/callback/route.ts` is unchanged; Supabase's email-confirmation
  link uses it with `next=/onboarding`.

### Setup / known gaps

- **Without Supabase (current local setup):** accounts work in *preview mode*
  and live only in that browser's localStorage. Every auth screen says so.
  This is for building and demoing, not real security.
- **With Supabase:** run `supabase/migrations/0002_profiles.sql` (e.g.
  `npx supabase db push`). If "Confirm email" is on in Supabase Auth, sign-up
  shows "Confirm your email" and the link continues to the questionnaire.
- ~~No "forgot password" flow yet.~~ Added 2026-10-23 (see above).
- The home page header only shows signed-in state for the browser it was
  signed in on (it reads the account client-side).

### Verified

- `npx tsc --noEmit`, `npx eslint src`, and `npx vitest run` (45 tests) pass.
- Walked the whole flow in the browser on `localhost:3000`: sign up →
  questionnaire → welcome ("Welcome, Maya." with the custom tag-line) → home
  shows "Hi, Maya" → sign out → wrong password rejected → correct password
  signs in.
- Bug found and fixed during testing: the budget field rejected round numbers
  like 45000 (it had `step=500` with `min=1`).
