-- Pet Klinikum: şema. day_of_week: 0 = Pazartesi … 6 = Pazar.

create table public.site_settings (
  id boolean primary key default true check (id),
  clinic_name text not null,
  hero_title text not null,
  hero_subtitle text not null,
  phone_display text not null,
  phone_e164 text not null,
  address text not null,
  maps_url text not null,
  instagram_url text,
  youtube_url text,
  updated_at timestamptz not null default now()
);

create table public.opening_hours (
  day_of_week smallint primary key check (day_of_week between 0 and 6),
  opens_at time,
  closes_at time,
  is_closed boolean not null default false,
  check (is_closed or (opens_at is not null and closes_at is not null and opens_at < closes_at))
);

create table public.special_hours (
  id uuid primary key default gen_random_uuid(),
  start_date date not null,
  end_date date not null,
  is_closed boolean not null default true,
  opens_at time,
  closes_at time,
  note text,
  created_at timestamptz not null default now(),
  check (end_date >= start_date),
  check (is_closed or (opens_at is not null and closes_at is not null and opens_at < closes_at))
);

create table public.service_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sort_order integer not null default 0
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.service_groups (id) on delete restrict,
  title text not null,
  description text not null default '',
  icon text not null check (icon in ('stethoscope','scissors','baby','scan-line','bone','flask-conical','sparkles','syringe','bed','bath','house','heart-pulse','paw-print')),
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  updated_at timestamptz not null default now()
);
create index services_group_id_idx on public.services (group_id);

create table public.gallery_images (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null,
  alt_text text not null default '',
  width integer not null check (width > 0),
  height integer not null check (height > 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  message text not null,
  button_label text,
  button_url text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
