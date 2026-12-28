-- PawBid portable PostgreSQL migration 0001
-- Standard PostgreSQL only. No hosted vendor auth, RLS or vendor-specific SQL.

create extension if not exists pgcrypto;

create table if not exists countries (
  code char(2) primary key,
  name_en text not null,
  name_hu text,
  name_ar text,
  default_currency char(3) not null default 'HUF',
  active boolean not null default false
);

create table if not exists cities (
  id uuid primary key default gen_random_uuid(),
  country_code char(2) not null references countries(code),
  name text not null,
  timezone text not null default 'Europe/Budapest',
  active boolean not null default false,
  unique (country_code, name)
);

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (position('@' in email) > 1),
  password_hash text not null,
  email_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  profile_type text not null check (profile_type in ('owner','vet','trainer','groomer','breeder','sitter','walker')),
  display_name text not null check (char_length(trim(display_name)) >= 2),
  country_code char(2) not null references countries(code),
  city_id uuid references cities(id),
  city_name text not null check (char_length(trim(city_name)) >= 2),
  languages text[] not null default '{}',
  experience_years integer check (experience_years is null or experience_years between 0 and 70),
  services text[] not null default '{}',
  about text check (about is null or char_length(about) <= 2000),
  pet_name text,
  pet_type text check (pet_type is null or pet_type in ('dog','cat','rabbit','bird','small','other')),
  pet_age_years numeric(5,1) check (pet_age_years is null or pet_age_years between 0 and 40),
  pet_weight_kg numeric(6,1) check (pet_weight_kg is null or pet_weight_kg > 0),
  pet_temperament text,
  minimum_complete boolean not null default false,
  verification_status text not null default 'unverified' check (verification_status in ('unverified','pending','verified','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, profile_type)
);

create table if not exists pets (
  id uuid primary key default gen_random_uuid(),
  owner_profile_id uuid not null references profiles(id) on delete cascade,
  owner_user_id uuid not null references users(id) on delete cascade,
  name text not null,
  pet_type text not null check (pet_type in ('dog','cat','rabbit','bird','small','other')),
  breed text,
  age_years numeric(5,1) check (age_years is null or age_years between 0 and 40),
  weight_kg numeric(6,1) check (weight_kg is null or weight_kg > 0),
  temperament text,
  medical_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists requests (
  id uuid primary key default gen_random_uuid(),
  owner_profile_id uuid references profiles(id) on delete set null,
  owner_user_id uuid not null references users(id) on delete cascade,
  pet_id uuid references pets(id) on delete set null,
  owner_name text not null,
  pet_name text not null,
  pet_type text not null check (pet_type in ('dog','cat','rabbit','bird','small','other')),
  service text not null,
  title text not null check (char_length(trim(title)) >= 3),
  details text not null check (char_length(trim(details)) >= 10),
  country_code char(2) not null references countries(code),
  city_id uuid references cities(id),
  city_name text not null,
  district text,
  location_type text not null check (location_type in ('home','provider','either','online')),
  preferred_date date,
  budget_min_ft bigint not null check (budget_min_ft >= 0),
  budget_max_ft bigint not null check (budget_max_ft >= budget_min_ft),
  currency char(3) not null default 'HUF',
  status text not null default 'open' check (status in ('draft','open','accepted','scheduled','completed','cancelled','expired','disputed')),
  accepted_offer_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz
);

create table if not exists offers (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references requests(id) on delete cascade,
  provider_profile_id uuid references profiles(id) on delete set null,
  provider_user_id uuid not null references users(id) on delete cascade,
  provider_name text not null,
  profile_type text not null check (profile_type in ('vet','trainer','groomer','breeder','sitter','walker')),
  experience_years integer check (experience_years is null or experience_years between 0 and 70),
  base_ft bigint not null check (base_ft >= 0),
  extras_ft bigint not null default 0 check (extras_ft >= 0),
  medicine_ft bigint not null default 0 check (medicine_ft >= 0),
  travel_ft bigint not null default 0 check (travel_ft >= 0),
  total_ft bigint generated always as (base_ft + extras_ft + medicine_ft + travel_ft) stored,
  currency char(3) not null default 'HUF',
  available_text text,
  available_at timestamptz,
  included_text text not null check (char_length(trim(included_text)) >= 10),
  excluded_text text,
  medicine_or_material text,
  cancellation_terms text,
  status text not null default 'submitted' check (status in ('draft','submitted','accepted','declined','withdrawn','expired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (request_id, provider_user_id)
);

alter table requests drop constraint if exists requests_accepted_offer_fk;
alter table requests add constraint requests_accepted_offer_fk
  foreign key (accepted_offer_id) references offers(id) on delete set null;

create index if not exists sessions_user_idx on sessions(user_id, expires_at);
create index if not exists profiles_user_idx on profiles(user_id);
create index if not exists profiles_city_type_idx on profiles(country_code, city_name, profile_type);
create index if not exists pets_owner_idx on pets(owner_user_id);
create index if not exists requests_status_city_idx on requests(status, country_code, city_name, service);
create index if not exists requests_owner_idx on requests(owner_user_id, created_at desc);
create index if not exists offers_request_idx on offers(request_id, total_ft);
create index if not exists offers_provider_idx on offers(provider_user_id, created_at desc);
