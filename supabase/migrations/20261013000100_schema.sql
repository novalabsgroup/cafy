-- ============================================================================
-- Cafy — core schema
-- Prices are stored as integers in the currency's minor unit (e.g. kuruş for
-- TRY, cents for USD). See src/lib/money.ts for the conversion rules.
-- ============================================================================

create schema if not exists private;
revoke all on schema private from public;
-- Policies run with the caller's privileges, so signed-in users need to be able
-- to reach private.is_admin(). The schema is not exposed through the Data API.
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- A link we are willing to render as <a href>. Only http(s), no whitespace,
-- no credentials. Anything else (javascript:, data:, …) is rejected.
create or replace function private.is_safe_url(value text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select value is null
      or (char_length(value) <= 2048
          and value ~* '^https?://[^\s/@]+(/[^\s]*)?$');
$$;

-- An image reference: either a path inside the site-media bucket or an
-- https URL (used by the seed data and for externally hosted images).
create or replace function private.is_image_ref(value text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select value is null
      or (char_length(value) <= 1024
          and (value ~ '^[a-z0-9][a-z0-9/_.-]*\.(webp|jpe?g|png|avif)$'
               and value !~ '\.\.'
               or value ~* '^https://[^\s/@]+/[^\s]*$'));
$$;

-- ---------------------------------------------------------------------------
-- Admin membership
-- ---------------------------------------------------------------------------

create table public.admin_members (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  role       text not null default 'admin' check (role in ('owner', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.admin_members is
  'Who may manage the site. Rows are written only from the SQL editor or with the service role (scripts/create-admin.mjs); there are no write policies.';

-- ---------------------------------------------------------------------------
-- Site settings (single row)
-- ---------------------------------------------------------------------------

create table public.site_settings (
  id              uuid primary key default gen_random_uuid(),
  singleton       boolean not null default true unique check (singleton),

  cafe_name       text not null check (char_length(btrim(cafe_name)) between 1 and 80),
  tagline         text check (char_length(tagline) <= 160),
  logo_path       text check (private.is_image_ref(logo_path)),
  favicon_path    text check (private.is_image_ref(favicon_path)),
  currency        text not null default 'TRY'
                  check (currency in ('TRY','USD','EUR','GBP','SAR','AED','QAR','KWD','BHD','OMR','JOD','EGP','SYP','IQD','LBP','MAD','TND')),
  theme           text not null default 'espresso'
                  check (theme in ('espresso','caramel','olive','midnight','rose')),

  hero_eyebrow    text check (char_length(hero_eyebrow) <= 80),
  hero_title      text not null check (char_length(btrim(hero_title)) between 1 and 120),
  hero_subtitle   text check (char_length(hero_subtitle) <= 300),
  hero_image_path text check (private.is_image_ref(hero_image_path)),

  about_title       text check (char_length(about_title) <= 120),
  about_body        text check (char_length(about_body) <= 3000),
  about_image_path  text check (private.is_image_ref(about_image_path)),
  -- [{ "title": "...", "body": "..." }, …]
  about_highlights  jsonb not null default '[]'::jsonb
                    check (jsonb_typeof(about_highlights) = 'array' and jsonb_array_length(about_highlights) <= 6),

  phone           text check (phone ~ '^\+?[0-9 ()-]{5,24}$'),
  whatsapp        text check (whatsapp ~ '^\+?[0-9 ()-]{5,24}$'),
  email           text check (char_length(email) <= 254 and email ~* '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  address         text check (char_length(address) <= 300),
  maps_url        text check (private.is_safe_url(maps_url)),

  instagram_url   text check (private.is_safe_url(instagram_url)),
  facebook_url    text check (private.is_safe_url(facebook_url)),
  tiktok_url      text check (private.is_safe_url(tiktok_url)),
  x_url           text check (private.is_safe_url(x_url)),
  youtube_url     text check (private.is_safe_url(youtube_url)),
  snapchat_url    text check (private.is_safe_url(snapchat_url)),

  footer_text     text check (char_length(footer_text) <= 300),

  seo_title       text check (char_length(seo_title) <= 70),
  seo_description text check (char_length(seo_description) <= 200),
  og_image_path   text check (private.is_image_ref(og_image_path)),

  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Home page sections (visibility, order and headings)
-- ---------------------------------------------------------------------------

create table public.page_sections (
  id         uuid primary key default gen_random_uuid(),
  key        text not null unique
             check (key in ('featured','about','gallery','testimonials','contact')),
  title      text check (char_length(title) <= 120),
  subtitle   text check (char_length(subtitle) <= 300),
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Opening hours. day_of_week follows JavaScript: 0 = Sunday … 6 = Saturday.
-- closes_at earlier than opens_at means the shift ends after midnight.
-- ---------------------------------------------------------------------------

create table public.business_hours (
  id          uuid primary key default gen_random_uuid(),
  day_of_week smallint not null unique check (day_of_week between 0 and 6),
  is_closed   boolean not null default false,
  opens_at    time,
  closes_at   time,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint business_hours_times_check check (
    is_closed or (opens_at is not null and closes_at is not null and opens_at <> closes_at)
  )
);

-- ---------------------------------------------------------------------------
-- Menu
-- ---------------------------------------------------------------------------

create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(btrim(name)) between 1 and 80),
  description text check (char_length(description) <= 500),
  image_path  text check (private.is_image_ref(image_path)),
  is_visible  boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index categories_visible_sort_idx on public.categories (is_visible, sort_order);

create table public.products (
  id                uuid primary key default gen_random_uuid(),
  category_id       uuid not null references public.categories (id) on delete restrict,
  name              text not null check (char_length(btrim(name)) between 1 and 120),
  short_description text check (char_length(short_description) <= 200),
  description       text check (char_length(description) <= 2000),
  image_path        text check (private.is_image_ref(image_path)),
  price_minor       integer not null check (price_minor between 0 and 100000000),
  sale_price_minor  integer check (sale_price_minor >= 0),
  status            text not null default 'draft'
                    check (status in ('draft','published','archived')),
  is_available      boolean not null default true,
  is_featured       boolean not null default false,
  sort_order        integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint products_sale_below_price check (
    sale_price_minor is null or sale_price_minor < price_minor
  )
);

create index products_category_sort_idx on public.products (category_id, sort_order);
create index products_status_idx on public.products (status);
create index products_featured_idx on public.products (sort_order)
  where status = 'published' and is_featured;

-- ---------------------------------------------------------------------------
-- Gallery & testimonials
-- ---------------------------------------------------------------------------

create table public.gallery_images (
  id         uuid primary key default gen_random_uuid(),
  image_path text not null check (private.is_image_ref(image_path)),
  alt_text   text not null check (char_length(btrim(alt_text)) between 1 and 200),
  caption    text check (char_length(caption) <= 200),
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index gallery_images_visible_sort_idx on public.gallery_images (is_visible, sort_order);

create table public.testimonials (
  id          uuid primary key default gen_random_uuid(),
  author_name text not null check (char_length(btrim(author_name)) between 1 and 80),
  body        text not null check (char_length(btrim(body)) between 1 and 600),
  rating      smallint not null check (rating between 1 and 5),
  -- Seeded example reviews keep this flag so the site labels them honestly.
  is_sample   boolean not null default false,
  is_visible  boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index testimonials_visible_sort_idx on public.testimonials (is_visible, sort_order);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'admin_members','site_settings','page_sections','business_hours',
    'categories','products','gallery_images','testimonials'
  ]
  loop
    execute format(
      'create trigger set_updated_at before update on public.%I
         for each row execute function private.set_updated_at()', t);
  end loop;
end;
$$;
