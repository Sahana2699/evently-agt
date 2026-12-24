-- Dallas–Fort Worth launch catalog.
--
-- Venues, categories and prices are the click-through prototype's exact figures
-- (documents/EVENTLY HTML MOCK UP.html:346-376), so the running app can be
-- checked against the design number for number.
--
-- Dollar amounts are written as dollars and multiplied here; this is the only
-- place in the codebase where that conversion happens by hand.

-- Idempotent: re-running replaces the catalog without touching quotes/bookings.
truncate table service_options, venue_availability, service_categories, venues
  restart identity cascade;

-- ---------------------------------------------------------------------------
-- Venues
-- ---------------------------------------------------------------------------

insert into venues
  (slug, name, city, region, style, capacity, base_rate_cents, has_outdoor, description, is_published)
values
  ('room-on-main', 'The Room on Main', 'Downtown Dallas', 'DFW', 'Industrial loft',
   300, 6500 * 100, false,
   'A raw-brick loft on Main Street with 20-foot windows over the downtown core.', true),

  ('marty-leonard-chapel', 'Marty Leonard Chapel', 'Fort Worth', 'DFW', 'Modern chapel',
   250, 3200 * 100, false,
   'A landmark timber chapel in the Fort Worth woods, built for ceremony light.', true),

  ('filter-building', 'The Filter Building', 'White Rock Lake', 'DFW', 'Lakeside',
   200, 5400 * 100, true,
   'A restored 1920s waterworks on the shore of White Rock Lake.', true),

  ('arlington-hall', 'Arlington Hall at Turtle Creek', 'Dallas', 'DFW', 'Historic estate',
   350, 9800 * 100, true,
   'A colonnaded estate in Lee Park, with formal gardens and a terrace.', true),

  ('bowden-events', 'Bowden Events', 'Keller', 'DFW', 'Garden estate',
   400, 7200 * 100, true,
   'Twelve acres of gardens and a glass-walled hall north of Fort Worth.', true),

  ('stockyards-ballroom', 'Stockyards Hotel Ballroom', 'Fort Worth', 'DFW', 'Western heritage',
   180, 4600 * 100, false,
   'Turn-of-the-century ballroom in the heart of the Stockyards district.', true);

-- Stand-in photos (free-licence Unsplash, credited in src/lib/venue-photos.ts).
update venues set hero_image_path = 'https://images.unsplash.com/' || photo
from (values
  ('room-on-main',         'photo-1776090188437-e368bbb75d93'),
  ('marty-leonard-chapel', 'photo-1695151925409-7db973bbf4f1'),
  ('filter-building',      'photo-1559535809-29d44bea1830'),
  ('arlington-hall',       'photo-1755801196803-116edbf46245'),
  ('bowden-events',        'photo-1769812344142-00c7f6584885'),
  ('stockyards-ballroom',  'photo-1717680281618-442cb9c12b6c')
) as p(slug, photo)
where venues.slug = p.slug;

-- ---------------------------------------------------------------------------
-- Service categories
--
-- accent_hex values are the prototype's CAT_HUES, in order. They drive the
-- rail dots, the option tints and the vendor roster keys.
-- ---------------------------------------------------------------------------

insert into service_categories (key, name, sort_order, accent_hex) values
  ('catering', 'Catering',        1, '#B4685F'),
  ('liquor',   'Liquor',          2, '#C08A3E'),
  ('photo',    'Photography',     3, '#7C8C6F'),
  ('decor',    'Decor & florals', 4, '#6E82A0'),
  ('ent',      'Entertainment',   5, '#9B6E8E');

-- ---------------------------------------------------------------------------
-- Service options
--
-- venue_id is null: every option is offered at every venue for launch. A
-- venue-specific row can override one later without a schema change.
-- ---------------------------------------------------------------------------

insert into service_options
  (category_id, name, subtitle, pricing_mode, amount_cents, sort_order)
select c.id, o.name, o.subtitle, o.mode::pricing_mode, o.amount, o.sort_order
from service_categories c
join (values
  -- Catering — priced per guest
  ('catering', 'Buffet',         '$68 / guest',   'per_guest',    68 * 100, 1),
  ('catering', 'Family style',   '$78 / guest',   'per_guest',    78 * 100, 2),
  ('catering', 'Plated dinner',  '$92 / guest',   'per_guest',    92 * 100, 3),

  -- Liquor — a dry event is a real, zero-cost choice, not the absence of one
  ('liquor',   'Dry event',      'included',      'per_guest',           0, 1),
  ('liquor',   'Beer & wine',    '$34 / guest',   'per_guest',    34 * 100, 2),
  ('liquor',   'Full bar',       '$52 / guest',   'per_guest',    52 * 100, 3),

  -- Photography — flat packages
  ('photo',    '8 hours',        '$3,800 flat',   'flat',       3800 * 100, 1),
  ('photo',    '10hr + 2nd',     '$5,400 flat',   'flat',       5400 * 100, 2),
  ('photo',    'Photo + film',   '$8,900 flat',   'flat',       8900 * 100, 3),

  -- Decor & florals
  ('decor',    'Classic',        '$2,400 flat',   'flat',       2400 * 100, 1),
  ('decor',    'Lush florals',   '$6,200 flat',   'flat',       6200 * 100, 2),
  ('decor',    'Statement',      '$11,000 flat',  'flat',      11000 * 100, 3),

  -- Entertainment
  ('ent',      'DJ + MC',        '$1,900 flat',   'flat',       1900 * 100, 1),
  ('ent',      'Live band',      '$6,500 flat',   'flat',       6500 * 100, 2),
  ('ent',      'Band + strings', '$9,400 flat',   'flat',       9400 * 100, 3)
) as o (category_key, name, subtitle, mode, amount, sort_order)
  on o.category_key = c.key;

-- ---------------------------------------------------------------------------
-- Availability
--
-- Every venue is bookable from 60 days out to 18 months, matching the
-- go-to-market window in the memorandum. A scatter of dates is pre-booked so
-- the availability filter visibly does something in a demo.
--
-- The 60-day floor is not cosmetic: the balance falls due 30 days before the
-- event, so anything nearer would create a booking whose balance was already
-- overdue the moment the deposit cleared. Keep in step with
-- MIN_BOOKING_LEAD_DAYS in src/lib/pricing.ts.
-- ---------------------------------------------------------------------------

insert into venue_availability (venue_id, date, status)
select v.id, d::date, 'open'
from venues v
cross join generate_series(
  current_date + interval '60 days',
  current_date + interval '18 months',
  interval '1 day'
) as d;

-- Pre-book roughly one weekend day in six, deterministically, so seeding twice
-- produces the same calendar.
update venue_availability a
   set status = 'booked'
 where extract(isodow from a.date) in (5, 6, 7)
   and (extract(doy from a.date)::int + length(a.venue_id::text)) % 6 = 0;
