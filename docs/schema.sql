-- PawBid production database draft.
-- Money uses minor units. Hungary launch currency is HUF, but currency is explicit.

create table countries (
  code char(2) primary key,
  name_en text not null,
  name_hu text,
  name_ar text,
  default_currency char(3) not null,
  active boolean not null default false
);

create table cities (
  id uuid primary key,
  country_code char(2) not null references countries(code),
  name text not null,
  timezone text not null,
  active boolean not null default false,
  unique (country_code, name)
);

create table profiles (
  id uuid primary key,
  user_id uuid not null,
  profile_type text not null check (profile_type in ('owner','vet','trainer','groomer','breeder','sitter','walker')),
  display_name text not null,
  country_code char(2) not null references countries(code),
  city_id uuid references cities(id),
  city_name text not null,
  languages text[] not null default '{}',
  experience_years integer check (experience_years between 0 and 70),
  services text[] not null default '{}',
  about text,
  verification_status text not null default 'unverified',
  created_at timestamptz not null default now()
);

create table pets (
  id uuid primary key,
  owner_profile_id uuid not null references profiles(id),
  name text not null,
  pet_type text not null,
  breed text,
  birth_date date,
  weight_kg numeric(6,2),
  temperament text,
  medical_notes text,
  created_at timestamptz not null default now()
);

create table requests (
  id uuid primary key,
  owner_profile_id uuid not null references profiles(id),
  pet_id uuid not null references pets(id),
  service text not null,
  title text not null,
  details text not null,
  country_code char(2) not null references countries(code),
  city_id uuid references cities(id),
  city_name text not null,
  district text,
  location_type text not null check (location_type in ('home','provider','either','online')),
  preferred_date date,
  budget_min_minor bigint not null check (budget_min_minor >= 0),
  budget_max_minor bigint not null check (budget_max_minor >= budget_min_minor),
  currency char(3) not null,
  status text not null default 'open',
  created_at timestamptz not null default now(),
  expires_at timestamptz
);

create table offers (
  id uuid primary key,
  request_id uuid not null references requests(id),
  provider_profile_id uuid not null references profiles(id),
  base_minor bigint not null check (base_minor >= 0),
  extras_minor bigint not null default 0 check (extras_minor >= 0),
  medicine_minor bigint not null default 0 check (medicine_minor >= 0),
  travel_minor bigint not null default 0 check (travel_minor >= 0),
  total_minor bigint generated always as (base_minor + extras_minor + medicine_minor + travel_minor) stored,
  currency char(3) not null,
  available_at timestamptz,
  included_text text not null,
  excluded_text text,
  medicine_or_material text,
  cancellation_terms text not null,
  status text not null default 'submitted',
  created_at timestamptz not null default now(),
  unique (request_id, provider_profile_id)
);

create table bookings (
  id uuid primary key,
  request_id uuid not null unique references requests(id),
  offer_id uuid not null unique references offers(id),
  status text not null default 'pending_confirmation',
  scheduled_at timestamptz,
  accepted_total_minor bigint not null,
  currency char(3) not null,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table reviews (
  id uuid primary key,
  booking_id uuid not null references bookings(id),
  reviewer_profile_id uuid not null references profiles(id),
  reviewed_profile_id uuid not null references profiles(id),
  rating integer not null check (rating between 1 and 5),
  body text,
  created_at timestamptz not null default now(),
  unique (booking_id, reviewer_profile_id)
);
