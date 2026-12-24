-- Evently initial schema.
--
-- Money is integer cents everywhere. A date that identifies an event day is
-- `date` (an event happens on a calendar day in the venue's locale, not at an
-- instant); audit timestamps are `timestamptz`.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Supply side
-- ---------------------------------------------------------------------------

create table venues (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique,
  name             text not null,
  city             text not null,
  region           text not null default 'DFW',
  style            text not null,
  capacity         integer not null check (capacity > 0),
  base_rate_cents  integer not null check (base_rate_cents >= 0),
  has_outdoor      boolean not null default false,
  hero_image_path  text,
  description      text,
  is_published     boolean not null default false,
  created_at       timestamptz not null default now()
);

create index venues_region_published_idx on venues (region, is_published);

-- Vendors exist now, unused by the MVP checkout, so that adding Stripe Connect
-- later is a code change rather than a data migration. `stripe_account_id`
-- stays null until a vendor is onboarded as a connected account.
create table vendors (
  id                uuid primary key default gen_random_uuid(),
  name              text not null,
  contact_email     text,
  stripe_account_id text unique,
  created_at        timestamptz not null default now()
);

-- One row per venue per bookable day. Absence of a row means "not bookable",
-- which keeps the calendar explicit rather than inferred.
create type availability_status as enum ('open', 'held', 'booked');

create table venue_availability (
  id          uuid primary key default gen_random_uuid(),
  venue_id    uuid not null references venues (id) on delete cascade,
  date        date not null,
  status      availability_status not null default 'open',
  -- Set when status = 'held'. A hold past this instant is expired and may be
  -- taken by another checkout; see expire_stale_holds().
  held_until  timestamptz,
  unique (venue_id, date)
);

create index venue_availability_lookup_idx on venue_availability (date, status);

-- ---------------------------------------------------------------------------
-- Service catalog
-- ---------------------------------------------------------------------------

create table service_categories (
  id          uuid primary key default gen_random_uuid(),
  key         text not null unique,
  name        text not null,
  sort_order  integer not null,
  accent_hex  text not null
);

create type pricing_mode as enum ('per_guest', 'flat');

create table service_options (
  id            uuid primary key default gen_random_uuid(),
  -- Null means the option is offered at every venue. A venue-specific row
  -- overrides the global one for that venue.
  venue_id      uuid references venues (id) on delete cascade,
  category_id   uuid not null references service_categories (id) on delete cascade,
  vendor_id     uuid references vendors (id) on delete set null,
  name          text not null,
  subtitle      text not null,
  pricing_mode  pricing_mode not null,
  amount_cents  integer not null check (amount_cents >= 0),
  sort_order    integer not null default 0,
  is_active     boolean not null default true
);

create index service_options_lookup_idx
  on service_options (category_id, venue_id, is_active);

-- ---------------------------------------------------------------------------
-- Demand side
-- ---------------------------------------------------------------------------

create type quote_status as enum ('draft', 'pending_payment', 'converted', 'abandoned');

-- A quote is the bundle builder's working state. It is deliberately mutable and
-- carries no frozen pricing: the total is recomputed from live catalog rows
-- until the moment a deposit is charged.
create table quotes (
  id                uuid primary key default gen_random_uuid(),
  -- Null while the couple is browsing anonymously; claimed at sign-in.
  user_id           uuid references auth.users (id) on delete cascade,
  -- Random token held in a cookie so an anonymous quote can be reclaimed.
  anon_token        text,
  venue_id          uuid not null references venues (id) on delete cascade,
  event_date        date not null,
  guest_count       integer not null check (guest_count between 30 and 400),
  budget_cap_cents  integer not null check (budget_cap_cents >= 0),
  -- { "<category_id>": "<service_option_id>" }
  selections        jsonb not null default '{}'::jsonb,
  status            quote_status not null default 'draft',
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index quotes_user_idx on quotes (user_id);
create index quotes_anon_idx on quotes (anon_token) where anon_token is not null;

create type booking_status as enum ('pending', 'deposit_paid', 'cancelled');

-- A booking is a settled record. line_items, total_cents and deposit_cents are
-- frozen at payment time: if a venue raises its base rate tomorrow, a confirmed
-- order must not move. Nothing recomputes these from the live catalog.
create table bookings (
  id                        uuid primary key default gen_random_uuid(),
  quote_id                  uuid not null references quotes (id) on delete restrict,
  user_id                   uuid not null references auth.users (id) on delete restrict,
  venue_id                  uuid not null references venues (id) on delete restrict,
  event_date                date not null,
  guest_count               integer not null,
  line_items                jsonb not null,
  total_cents               integer not null check (total_cents >= 0),
  deposit_cents             integer not null check (deposit_cents >= 0),
  balance_cents             integer not null check (balance_cents >= 0),
  balance_due_date          date not null,
  stripe_payment_intent_id  text not null,
  status                    booking_status not null default 'pending',
  created_at                timestamptz not null default now(),

  constraint deposit_and_balance_sum_to_total
    check (deposit_cents + balance_cents = total_cents)
);

-- Stripe retries webhooks. This index is what makes delivering the same
-- payment_intent.succeeded event twice produce one booking, not two.
create unique index bookings_payment_intent_idx
  on bookings (stripe_payment_intent_id);

create index bookings_user_idx on bookings (user_id);

-- One live booking per venue per day.
create unique index bookings_venue_date_idx
  on bookings (venue_id, event_date)
  where status <> 'cancelled';

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table venues              enable row level security;
alter table vendors             enable row level security;
alter table venue_availability  enable row level security;
alter table service_categories  enable row level security;
alter table service_options     enable row level security;
alter table quotes              enable row level security;
alter table bookings            enable row level security;

-- The catalog is world-readable, but only what is published/active. No policy
-- grants insert or update to anon/authenticated: the catalog is seeded and,
-- later, written through the service role from an admin surface.
create policy "published venues are public"
  on venues for select using (is_published);

create policy "availability is public"
  on venue_availability for select using (true);

create policy "categories are public"
  on service_categories for select using (true);

create policy "active options are public"
  on service_options for select using (is_active);

-- Vendor rows carry contact details and payout identifiers, so they are not
-- public. Vendor names reach the client through a booking's frozen line items.

-- A couple owns their quote. Anonymous quotes match no policy and are reachable
-- only server-side by token, so a guessed uuid cannot expose one.
create policy "own quotes are readable"
  on quotes for select using (auth.uid() = user_id);

create policy "own quotes are writable"
  on quotes for update using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "signed-in users create their own quotes"
  on quotes for insert with check (auth.uid() = user_id);

-- Bookings are read-only to their owner. They are created solely by the Stripe
-- webhook using the service role key, which bypasses RLS: a client must never
-- be able to write a paid booking.
create policy "own bookings are readable"
  on bookings for select using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- Releases holds whose TTL has passed. Called before reading availability and
-- before taking a new hold, so an abandoned checkout cannot park a date forever.
create or replace function expire_stale_holds() returns void
language sql
security definer
set search_path = public
as $fn$
  update venue_availability
     set status = 'open', held_until = null
   where status = 'held'
     and held_until is not null
     and held_until < now();
$fn$;

create or replace function touch_updated_at() returns trigger
language plpgsql
set search_path = public
as $fn$
begin
  new.updated_at = now();
  return new;
end;
$fn$;

create trigger quotes_touch_updated_at
  before update on quotes
  for each row execute function touch_updated_at();
