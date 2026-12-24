-- Profiles: the details a couple gives at sign-up, one row per auth user.
--
-- Filled by the onboarding questionnaire (/onboarding) and read by the welcome
-- screen and the landing page's account nav. `completed_at` is null until the
-- questionnaire is finished, which is how sign-in decides whether to send
-- someone back through it.

create table profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  first_name     text not null default '',
  last_name      text not null default '',
  phone          text not null default '',
  event_type     text not null default '',
  event_date     date,
  guest_count    integer check (guest_count is null or guest_count > 0),
  budget_dollars integer check (budget_dollars is null or budget_dollars > 0),
  city           text not null default '',
  vibe           text not null default '',
  completed_at   timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

alter table profiles enable row level security;

create policy "own profile is readable"
  on profiles for select using (auth.uid() = id);

create policy "own profile is insertable"
  on profiles for insert with check (auth.uid() = id);

create policy "own profile is writable"
  on profiles for update using (auth.uid() = id)
  with check (auth.uid() = id);

create trigger profiles_touch_updated_at
  before update on profiles
  for each row execute function touch_updated_at();
