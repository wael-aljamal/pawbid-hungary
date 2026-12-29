-- PawBid canonical hosted Supabase schema.
-- ONE fresh-install schema for the test project: final state after 0001 + 0002 + 0003 + 0004 + 0005 + 0007.
-- Account linking guard (optional hosted migration 0006_identity_link_guard_hosted.sql) lives on
-- Supabase Auth's own auth.identities table and is documented in docs/SUPABASE_SETUP.md section 3d.
-- Run this file alone in the Supabase SQL Editor on a new project, or after the test reset
-- sequence in docs/SUPABASE_SETUP.md. Do not also run docs/migrations/* or
-- docs/supabase_data_api_grants.sql; those files are historical production-upgrade records.
-- Includes countries, cities, profiles, pets, requests, offers, bookings, reviews, reports,
-- public_profiles, state-machine guards and RPCs, required cancellation terms, RLS and grants.
-- PawBid takes no payment in this schema: owner and provider agree payment directly and
-- confirm the accepted total before care starts.
-- Public browser config uses only the publishable key. RLS and column grants protect user data.

create extension if not exists pgcrypto;

create table if not exists public.countries (
  code char(2) primary key,
  name_en text not null,
  name_hu text,
  name_ar text,
  default_currency char(3) not null default 'HUF',
  active boolean not null default false
);

create table if not exists public.cities (
  id uuid primary key default gen_random_uuid(),
  country_code char(2) not null references public.countries(code),
  name text not null,
  timezone text not null default 'Europe/Budapest',
  active boolean not null default false,
  region text,
  latitude numeric(9,6) check (latitude is null or latitude between -90 and 90),
  longitude numeric(9,6) check (longitude is null or longitude between -180 and 180),
  unique (country_code, name)
);

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  profile_type text not null check (profile_type in ('owner','vet','trainer','groomer','breeder','sitter','walker','center')),
  center_profile_id uuid references public.profiles(id) on delete set null,
  display_name text not null check (char_length(trim(display_name)) >= 2),
  country_code char(2) not null references public.countries(code),
  city_id uuid references public.cities(id),
  city_name text not null check (char_length(trim(city_name)) >= 2),
  region text check (region is null or char_length(region) <= 120),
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

create table if not exists public.pets (
  id uuid primary key default gen_random_uuid(),
  owner_profile_id uuid not null references public.profiles(id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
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

create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  owner_profile_id uuid references public.profiles(id) on delete set null,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  pet_id uuid references public.pets(id) on delete set null,
  owner_name text not null,
  pet_name text not null,
  pet_type text not null check (pet_type in ('dog','cat','rabbit','bird','small','other')),
  service text not null,
  title text not null check (char_length(trim(title)) >= 3),
  details text not null check (char_length(trim(details)) >= 10),
  country_code char(2) not null references public.countries(code),
  city_id uuid references public.cities(id),
  city_name text not null,
  region text check (region is null or char_length(region) <= 120),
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

create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  provider_profile_id uuid references public.profiles(id) on delete set null,
  provider_user_id uuid not null references auth.users(id) on delete cascade,
  provider_name text not null,
  profile_type text not null check (profile_type in ('vet','trainer','groomer','breeder','sitter','walker','center')),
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
  cancellation_terms text not null check (char_length(btrim(cancellation_terms)) between 10 and 300),
  status text not null default 'submitted' check (status in ('draft','submitted','accepted','declined','withdrawn','expired')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (request_id, provider_user_id)
);

alter table public.requests
  drop constraint if exists requests_accepted_offer_fk;
alter table public.requests
  add constraint requests_accepted_offer_fk
  foreign key (accepted_offer_id) references public.offers(id) on delete set null;

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.requests(id) on delete cascade,
  offer_id uuid not null unique references public.offers(id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  provider_user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending_confirmation' check (status in ('pending_confirmation','confirmed','in_progress','completed','cancelled_by_owner','cancelled_by_provider','no_show','disputed')),
  scheduled_at timestamptz,
  accepted_total_ft bigint not null check (accepted_total_ft >= 0),
  currency char(3) not null default 'HUF',
  care_instructions text check (care_instructions is null or char_length(care_instructions) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  request_id uuid references public.requests(id) on delete set null,
  reviewer_user_id uuid not null references auth.users(id) on delete cascade,
  reviewer_profile_id uuid references public.profiles(id) on delete set null,
  reviewed_profile_id uuid references public.profiles(id) on delete set null,
  reviewer_name text not null check (char_length(trim(reviewer_name)) >= 2),
  provider_name text not null check (char_length(trim(provider_name)) >= 2),
  context text,
  rating integer not null check (rating between 1 and 5),
  title text not null check (char_length(trim(title)) >= 3),
  body text not null check (char_length(trim(body)) >= 20),
  status text not null default 'published' check (status in ('published','hidden','reported')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);


create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_user_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null check (target_type in ('request','offer','review','profile')),
  target_id uuid not null,
  reason text not null check (char_length(trim(reason)) >= 5 and char_length(trim(reason)) <= 1000),
  status text not null default 'open' check (status in ('open','reviewing','actioned','dismissed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (reporter_user_id, target_type, target_id)
);

create index if not exists profiles_user_idx on public.profiles(user_id);
create index if not exists profiles_city_type_idx on public.profiles(country_code, city_name, profile_type);
create index if not exists pets_owner_idx on public.pets(owner_user_id);
create index if not exists requests_status_city_idx on public.requests(status, country_code, city_name, service);
create index if not exists requests_owner_idx on public.requests(owner_user_id, created_at desc);
create index if not exists offers_request_idx on public.offers(request_id, total_ft);
create index if not exists offers_provider_idx on public.offers(provider_user_id, created_at desc);
create index if not exists bookings_owner_idx on public.bookings(owner_user_id, created_at desc);
create index if not exists bookings_provider_idx on public.bookings(provider_user_id, created_at desc);
create unique index if not exists reviews_one_per_booking_reviewer on public.reviews(booking_id, reviewer_user_id);
create index if not exists reviews_provider_idx on public.reviews(provider_name, created_at desc);
create index if not exists reviews_reviewer_idx on public.reviews(reviewer_user_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles for each row execute function public.set_updated_at();
drop trigger if exists pets_set_updated_at on public.pets;
create trigger pets_set_updated_at before update on public.pets for each row execute function public.set_updated_at();
drop trigger if exists requests_set_updated_at on public.requests;
create trigger requests_set_updated_at before update on public.requests for each row execute function public.set_updated_at();
drop trigger if exists offers_set_updated_at on public.offers;
create trigger offers_set_updated_at before update on public.offers for each row execute function public.set_updated_at();
drop trigger if exists bookings_set_updated_at on public.bookings;
create trigger bookings_set_updated_at before update on public.bookings for each row execute function public.set_updated_at();
drop trigger if exists reviews_set_updated_at on public.reviews;
create trigger reviews_set_updated_at before update on public.reviews for each row execute function public.set_updated_at();

alter table public.countries enable row level security;
alter table public.cities enable row level security;
alter table public.profiles enable row level security;
alter table public.pets enable row level security;
alter table public.requests enable row level security;
alter table public.offers enable row level security;
alter table public.bookings enable row level security;
alter table public.reviews enable row level security;
alter table public.reports enable row level security;

drop policy if exists countries_public_read on public.countries;
create policy countries_public_read on public.countries for select using (true);
drop policy if exists cities_public_read on public.cities;
create policy cities_public_read on public.cities for select using (true);

drop policy if exists profiles_select_public on public.profiles;
create policy profiles_select_public on public.profiles for select
  using (minimum_complete = true or auth.uid() = user_id);
drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists profiles_delete_own on public.profiles;
create policy profiles_delete_own on public.profiles for delete to authenticated using (auth.uid() = user_id);

drop policy if exists pets_select_own on public.pets;
create policy pets_select_own on public.pets for select to authenticated using (auth.uid() = owner_user_id);
drop policy if exists pets_insert_own on public.pets;
create policy pets_insert_own on public.pets for insert to authenticated with check (auth.uid() = owner_user_id);
drop policy if exists pets_update_own on public.pets;
create policy pets_update_own on public.pets for update to authenticated using (auth.uid() = owner_user_id) with check (auth.uid() = owner_user_id);
drop policy if exists pets_delete_own on public.pets;
create policy pets_delete_own on public.pets for delete to authenticated using (auth.uid() = owner_user_id);

drop policy if exists requests_public_read on public.requests;
create policy requests_public_read on public.requests for select using (status in ('open','accepted','scheduled','completed'));
drop policy if exists requests_insert_own on public.requests;
create policy requests_insert_own on public.requests for insert to authenticated with check (
  auth.uid() = owner_user_id
  and exists (
    select 1 from public.profiles p
    where p.id = owner_profile_id and p.user_id = auth.uid() and p.profile_type = 'owner' and p.minimum_complete = true
  )
);
drop policy if exists requests_update_own on public.requests;
create policy requests_update_own on public.requests for update to authenticated using (auth.uid() = owner_user_id) with check (auth.uid() = owner_user_id);
drop policy if exists requests_delete_own on public.requests;
create policy requests_delete_own on public.requests for delete to authenticated using (auth.uid() = owner_user_id);

drop policy if exists offers_public_read on public.offers;
create policy offers_public_read on public.offers for select using (
  status in ('submitted','accepted')
  or auth.uid() = provider_user_id
  or exists (select 1 from public.requests r where r.id = offers.request_id and r.owner_user_id = auth.uid())
);
drop policy if exists offers_insert_own on public.offers;
create policy offers_insert_own on public.offers for insert to authenticated with check (
  auth.uid() = provider_user_id
  and exists (
    select 1 from public.profiles p
    where p.id = provider_profile_id and p.user_id = auth.uid() and p.profile_type <> 'owner' and p.minimum_complete = true
  )
);
drop policy if exists offers_update_own on public.offers;
create policy offers_update_own on public.offers for update to authenticated using (auth.uid() = provider_user_id) with check (auth.uid() = provider_user_id);
drop policy if exists offers_delete_own on public.offers;
create policy offers_delete_own on public.offers for delete to authenticated using (auth.uid() = provider_user_id);

drop policy if exists bookings_select_participants on public.bookings;
create policy bookings_select_participants on public.bookings for select to authenticated using (auth.uid() in (owner_user_id, provider_user_id));
drop policy if exists bookings_insert_owner on public.bookings;
create policy bookings_insert_owner on public.bookings for insert to authenticated with check (auth.uid() = owner_user_id);
drop policy if exists bookings_update_participants on public.bookings;
create policy bookings_update_participants on public.bookings for update to authenticated using (auth.uid() in (owner_user_id, provider_user_id)) with check (auth.uid() in (owner_user_id, provider_user_id));

drop policy if exists reviews_public_read on public.reviews;
create policy reviews_public_read on public.reviews for select using (status = 'published');
drop policy if exists reviews_insert_own on public.reviews;
create policy reviews_insert_own on public.reviews for insert to authenticated with check (auth.uid() = reviewer_user_id);
drop policy if exists reviews_update_own on public.reviews;
create policy reviews_update_own on public.reviews for update to authenticated using (auth.uid() = reviewer_user_id) with check (auth.uid() = reviewer_user_id);
drop policy if exists reviews_delete_own on public.reviews;
create policy reviews_delete_own on public.reviews for delete to authenticated using (auth.uid() = reviewer_user_id);

drop policy if exists reports_insert_own on public.reports;
create policy reports_insert_own on public.reports for insert to authenticated
  with check (auth.uid() = reporter_user_id);
drop policy if exists reports_select_own on public.reports;
create policy reports_select_own on public.reports for select to authenticated
  using (auth.uid() = reporter_user_id);

insert into public.countries (code,name_en,name_hu,name_ar,default_currency,active) values
  ('HU','Hungary','Magyarország','المجر','HUF',true),
  ('AT','Austria','Ausztria','النمسا','EUR',false),
  ('DE','Germany','Németország','ألمانيا','EUR',false),
  ('SK','Slovakia','Szlovákia','سلوفاكيا','EUR',false),
  ('RO','Romania','Románia','رومانيا','RON',false),
  ('RS','Serbia','Szerbia','صربيا','RSD',false),
  ('HR','Croatia','Horvátország','كرواتيا','EUR',false),
  ('UA','Ukraine','Ukrajna','أوكرانيا','UAH',false),
  ('SY','Syria','Szíria','سوريا','SYP',false),
  ('AE','United Arab Emirates','Egyesült Arab Emírségek','الإمارات','AED',false),
  ('GB','United Kingdom','Egyesült Királyság','المملكة المتحدة','GBP',false),
  ('US','United States','Egyesült Államok','الولايات المتحدة','USD',false)
on conflict (code) do update set name_en=excluded.name_en,name_hu=excluded.name_hu,name_ar=excluded.name_ar,default_currency=excluded.default_currency,active=excluded.active;

insert into public.cities (country_code,name,timezone,active) values
  ('HU','Budapest','Europe/Budapest',true),('HU','Debrecen','Europe/Budapest',true),
  ('HU','Szeged','Europe/Budapest',true),('HU','Miskolc','Europe/Budapest',true),
  ('HU','Pécs','Europe/Budapest',true),('HU','Győr','Europe/Budapest',true),
  ('HU','Nyíregyháza','Europe/Budapest',true),('HU','Kecskemét','Europe/Budapest',true),
  ('HU','Székesfehérvár','Europe/Budapest',true),('HU','Szombathely','Europe/Budapest',true),
  ('HU','Érd','Europe/Budapest',true),('HU','Szolnok','Europe/Budapest',true),
  ('HU','Tatabánya','Europe/Budapest',true),('HU','Kaposvár','Europe/Budapest',true),
  ('HU','Veszprém','Europe/Budapest',true),('HU','Békéscsaba','Europe/Budapest',true),
  ('HU','Zalaegerszeg','Europe/Budapest',true),('HU','Sopron','Europe/Budapest',true),
  ('HU','Eger','Europe/Budapest',true),('HU','Szentendre','Europe/Budapest',true)
on conflict (country_code,name) do update set timezone=excluded.timezone,active=excluded.active;
-- Hungary: all 19 counties plus Budapest, the county every listed city belongs to, and approximate
-- coordinates used only for nearest-first ordering after the visitor taps "Use my location".
-- Other countries keep region as free text until a verified list exists.
alter table public.cities add column if not exists region text;
alter table public.cities add column if not exists latitude numeric(9,6);
alter table public.cities add column if not exists longitude numeric(9,6);
insert into public.cities (country_code,name,timezone,active,region,latitude,longitude) values
  ('HU','Budapest','Europe/Budapest',true,'Budapest',47.4979,19.0402),('HU','Debrecen','Europe/Budapest',true,'Hajdú-Bihar',47.5316,21.6273),
  ('HU','Szeged','Europe/Budapest',true,'Csongrád-Csanád',46.2530,20.1414),('HU','Miskolc','Europe/Budapest',true,'Borsod-Abaúj-Zemplén',48.1035,20.7784),
  ('HU','Pécs','Europe/Budapest',true,'Baranya',46.0727,18.2323),('HU','Győr','Europe/Budapest',true,'Győr-Moson-Sopron',47.6875,17.6504),
  ('HU','Nyíregyháza','Europe/Budapest',true,'Szabolcs-Szatmár-Bereg',47.9554,21.7167),('HU','Kecskemét','Europe/Budapest',true,'Bács-Kiskun',46.8964,19.6897),
  ('HU','Székesfehérvár','Europe/Budapest',true,'Fejér',47.1860,18.4221),('HU','Szombathely','Europe/Budapest',true,'Vas',47.2307,16.6218),
  ('HU','Érd','Europe/Budapest',true,'Pest',47.3919,18.9136),('HU','Szolnok','Europe/Budapest',true,'Jász-Nagykun-Szolnok',47.1621,20.1825),
  ('HU','Tatabánya','Europe/Budapest',true,'Komárom-Esztergom',47.5846,18.3937),('HU','Kaposvár','Europe/Budapest',true,'Somogy',46.3594,17.7968),
  ('HU','Veszprém','Europe/Budapest',true,'Veszprém',47.0929,17.9086),('HU','Békéscsaba','Europe/Budapest',true,'Békés',46.6736,21.0877),
  ('HU','Zalaegerszeg','Europe/Budapest',true,'Zala',46.8417,16.8416),('HU','Sopron','Europe/Budapest',true,'Győr-Moson-Sopron',47.6817,16.5845),
  ('HU','Eger','Europe/Budapest',true,'Heves',47.9025,20.3772),('HU','Szentendre','Europe/Budapest',true,'Pest',47.6694,19.0756),
  ('HU','Nagykanizsa','Europe/Budapest',true,'Zala',46.4590,16.9910),('HU','Dunakeszi','Europe/Budapest',true,'Pest',47.6326,19.1386),
  ('HU','Hódmezővásárhely','Europe/Budapest',true,'Csongrád-Csanád',46.4181,20.3292),('HU','Dunaújváros','Europe/Budapest',true,'Fejér',46.9619,18.9355),
  ('HU','Szigetszentmiklós','Europe/Budapest',true,'Pest',47.3466,19.0479),('HU','Cegléd','Europe/Budapest',true,'Pest',47.1726,19.7983),
  ('HU','Baja','Europe/Budapest',true,'Bács-Kiskun',46.1746,18.9564),('HU','Salgótarján','Europe/Budapest',true,'Nógrád',48.1035,19.8079),
  ('HU','Mosonmagyaróvár','Europe/Budapest',true,'Győr-Moson-Sopron',47.8700,17.2680),('HU','Gödöllő','Europe/Budapest',true,'Pest',47.5965,19.3595),
  ('HU','Vác','Europe/Budapest',true,'Pest',47.7759,19.1347),('HU','Pápa','Europe/Budapest',true,'Veszprém',47.3301,17.4674),
  ('HU','Gyöngyös','Europe/Budapest',true,'Heves',47.7826,19.9237),('HU','Ajka','Europe/Budapest',true,'Veszprém',47.1019,17.5565),
  ('HU','Ózd','Europe/Budapest',true,'Borsod-Abaúj-Zemplén',48.2167,20.2917),('HU','Szekszárd','Europe/Budapest',true,'Tolna',46.3500,18.7038),
  ('HU','Esztergom','Europe/Budapest',true,'Komárom-Esztergom',47.7859,18.7406),('HU','Hajdúböszörmény','Europe/Budapest',true,'Hajdú-Bihar',47.6725,21.5090),
  ('HU','Kiskunfélegyháza','Europe/Budapest',true,'Bács-Kiskun',46.7122,19.8445),('HU','Kazincbarcika','Europe/Budapest',true,'Borsod-Abaúj-Zemplén',48.2532,20.6208),
  ('HU','Orosháza','Europe/Budapest',true,'Békés',46.5667,20.6667),('HU','Szentes','Europe/Budapest',true,'Csongrád-Csanád',46.6589,20.2622),
  ('HU','Makó','Europe/Budapest',true,'Csongrád-Csanád',46.2167,20.4833),('HU','Keszthely','Europe/Budapest',true,'Zala',46.7681,17.2432),
  ('HU','Paks','Europe/Budapest',true,'Tolna',46.6265,18.8563),('HU','Fót','Europe/Budapest',true,'Pest',47.6179,19.1897),
  ('HU','Balatonfüred','Europe/Budapest',true,'Veszprém',46.9585,17.8895),('HU','Siófok','Europe/Budapest',true,'Somogy',46.9041,18.0580)
on conflict (country_code,name) do update set timezone=excluded.timezone,active=excluded.active,region=excluded.region,latitude=excluded.latitude,longitude=excluded.longitude;

-- ---------------------------------------------------------------------------
-- State machine, RPCs, privacy view and final grants
-- ---------------------------------------------------------------------------
-- ---------------------------------------------------------------------------
-- 0. Helpers
-- ---------------------------------------------------------------------------
create or replace function public.pawbid_profile_complete(p public.profiles) returns boolean
language sql immutable as $$
  select case when p.profile_type = 'owner' then
    char_length(btrim(p.display_name)) >= 2
    and char_length(btrim(p.city_name)) >= 2
    and char_length(btrim(array_to_string(p.languages, ','))) >= 2
    and char_length(btrim(array_to_string(p.services, ','))) >= 3
    and char_length(btrim(coalesce(p.about, ''))) >= 30
    and char_length(btrim(coalesce(p.pet_name, ''))) >= 1
    and p.pet_type is not null
    and p.pet_age_years is not null and p.pet_age_years >= 0
    and p.pet_weight_kg is not null and p.pet_weight_kg > 0
    and char_length(btrim(coalesce(p.pet_temperament, ''))) >= 3
  else
    char_length(btrim(p.display_name)) >= 2
    and char_length(btrim(p.city_name)) >= 2
    and char_length(btrim(array_to_string(p.languages, ','))) >= 2
    and char_length(btrim(array_to_string(p.services, ','))) >= 3
    and char_length(btrim(coalesce(p.about, ''))) >= 30
    and p.experience_years is not null and p.experience_years >= 0
  end;
$$;

-- 1. Profiles: minimum_complete is computed here; verification_status is never client-writable.
create or replace function public.pawbid_profiles_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    new.verification_status := 'unverified';
  else
    new.verification_status := old.verification_status;
  end if;
  new.minimum_complete := public.pawbid_profile_complete(new);
  return new;
end;
$$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before insert or update on public.profiles
  for each row execute function public.pawbid_profiles_guard();
-- 1b. A specialist profile (veterinarian, walker, groomer and so on) may link to the center or
--     clinic profile of the same account. Every role stays a separate row with its own services.
create or replace function public.pawbid_profiles_center_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.profile_type in ('center','owner') then
    new.center_profile_id := null;
  elsif new.center_profile_id is not null then
    if not exists (
      select 1 from public.profiles c
      where c.id = new.center_profile_id and c.user_id = new.user_id and c.profile_type = 'center'
    ) then
      raise exception 'A specialist profile can only link to a center or clinic profile on the same account' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.pawbid_profiles_center_guard() from public, anon, authenticated;
drop trigger if exists profiles_center_guard on public.profiles;
create trigger profiles_center_guard before insert or update on public.profiles
  for each row execute function public.pawbid_profiles_center_guard();

-- 2. Requests: clients may only insert open requests for themselves (with a complete owner profile).
--    Status, accepted_offer_id and owner columns are fixed at insert; later changes go through RPCs.
create or replace function public.pawbid_requests_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is null or new.owner_user_id is distinct from auth.uid() then
      raise exception 'Requests must belong to the signed-in owner' using errcode = '42501';
    end if;
    if not exists (
      select 1 from public.profiles p
      where p.id = new.owner_profile_id and p.user_id = auth.uid()
        and p.profile_type = 'owner' and p.minimum_complete = true
    ) then
      raise exception 'A complete owner profile is required' using errcode = '23514';
    end if;
    new.status := 'open';
    new.accepted_offer_id := null;
    new.owner_user_id := auth.uid();
    new.owner_name := (select display_name from public.profiles where id = new.owner_profile_id);
  elsif current_setting('pawbid.internal', true) is distinct from 'on' then
    -- Direct client updates are limited to harmless text edits of an open request.
    if old.status <> 'open' then
      raise exception 'This request is no longer editable' using errcode = '42501';
    end if;
    new.status := old.status;
    new.accepted_offer_id := old.accepted_offer_id;
    new.owner_user_id := old.owner_user_id;
    new.owner_profile_id := old.owner_profile_id;
    new.owner_name := old.owner_name;
  end if;
  return new;
end;
$$;
drop trigger if exists requests_guard on public.requests;
create trigger requests_guard before insert or update on public.requests
  for each row execute function public.pawbid_requests_guard();

-- 3. Offers: complete provider profile, someone else's open request, required cancellation terms.
create or replace function public.pawbid_offers_guard() returns trigger language plpgsql as $$
declare r public.requests;
begin
  if tg_op = 'INSERT' then
    if auth.uid() is null or new.provider_user_id is distinct from auth.uid() then
      raise exception 'Offers must belong to the signed-in provider' using errcode = '42501';
    end if;
    if not exists (
      select 1 from public.profiles p
      where p.id = new.provider_profile_id and p.user_id = auth.uid()
        and p.profile_type <> 'owner' and p.minimum_complete = true
    ) then
      raise exception 'A complete provider profile is required' using errcode = '23514';
    end if;
    select * into r from public.requests where id = new.request_id;
    if not found then
      raise exception 'Request not found' using errcode = '23503';
    end if;
    if r.owner_user_id = auth.uid() then
      raise exception 'You cannot send an offer on your own request' using errcode = '23514';
    end if;
    if r.status <> 'open' then
      raise exception 'This request is no longer open for offers' using errcode = '23514';
    end if;
    if new.cancellation_terms is null or char_length(btrim(new.cancellation_terms)) < 10 or char_length(btrim(new.cancellation_terms)) > 300 then
      raise exception 'Cancellation and rescheduling terms are required (10 to 300 characters)' using errcode = '23514';
    end if;
    new.cancellation_terms := btrim(new.cancellation_terms);
    new.status := 'submitted';
    new.provider_user_id := auth.uid();
    new.provider_name := (select display_name from public.profiles where id = new.provider_profile_id);
    new.profile_type := (select profile_type from public.profiles where id = new.provider_profile_id);
  elsif current_setting('pawbid.internal', true) is distinct from 'on' then
    if old.status <> 'submitted' then
      raise exception 'This offer was already decided and cannot be changed' using errcode = '42501';
    end if;
    if (select status from public.requests where id = old.request_id) <> 'open' then
      raise exception 'This request is no longer open for offers' using errcode = '23514';
    end if;
    if new.cancellation_terms is null or char_length(btrim(new.cancellation_terms)) < 10 or char_length(btrim(new.cancellation_terms)) > 300 then
      raise exception 'Cancellation and rescheduling terms are required (10 to 300 characters)' using errcode = '23514';
    end if;
    new.cancellation_terms := btrim(new.cancellation_terms);
    new.status := old.status;
    new.request_id := old.request_id;
    new.provider_user_id := old.provider_user_id;
    new.provider_profile_id := old.provider_profile_id;
    new.provider_name := old.provider_name;
    new.profile_type := old.profile_type;
  end if;
  return new;
end;
$$;

drop trigger if exists offers_guard on public.offers;
create trigger offers_guard before insert or update on public.offers
  for each row execute function public.pawbid_offers_guard();


-- 4. Bookings: never inserted or updated by clients directly; only the RPCs below write them.
create or replace function public.pawbid_bookings_guard() returns trigger language plpgsql as $$
begin
  if current_setting('pawbid.internal', true) is distinct from 'on' then
    raise exception 'Bookings are created only by accepting an offer' using errcode = '42501';
  end if;
  if tg_op = 'INSERT' then
    new.status := 'pending_confirmation';
    new.completed_at := null;
  end if;
  return new;
end;
$$;
drop trigger if exists bookings_guard on public.bookings;
create trigger bookings_guard before insert or update on public.bookings
  for each row execute function public.pawbid_bookings_guard();

-- 5. Reviews: only the two parties of a completed booking, once each. reviewer_user_id is forced
--    to the signed-in user and provider_name to the accepted offer, so a client cannot fake them.
create or replace function public.pawbid_reviews_guard() returns trigger language plpgsql as $$
declare b public.bookings;
declare o public.offers;
begin
  if tg_op = 'INSERT' then
    if auth.uid() is null then
      raise exception 'Sign in required' using errcode = '42501';
    end if;
    if new.booking_id is null then
      raise exception 'A completed booking is required to review' using errcode = '23514';
    end if;
    select * into b from public.bookings where id = new.booking_id;
    if not found then
      raise exception 'Booking not found' using errcode = '23503';
    end if;
    if b.status <> 'completed' then
      raise exception 'Reviews are only allowed after the booking is completed' using errcode = '23514';
    end if;
    if auth.uid() not in (b.owner_user_id, b.provider_user_id) then
      raise exception 'Only booking participants can review' using errcode = '42501';
    end if;
    select * into o from public.offers where id = b.offer_id;
    new.reviewer_user_id := auth.uid();
    new.request_id := b.request_id;
    new.status := 'published';
    new.provider_name := o.provider_name;
    if auth.uid() = b.owner_user_id then
      new.provider_name := o.provider_name;
    else
      -- Provider reviewing the owner: name the owner, not the provider.
      new.provider_name := (select owner_name from public.requests where id = b.request_id);
    end if;
    new.reviewer_name := (select display_name from public.profiles where user_id = auth.uid() order by updated_at desc limit 1);
  elsif current_setting('pawbid.internal', true) is distinct from 'on' then
    -- Authors may edit text and rating only; never identity, booking or status fields.
    new.booking_id := old.booking_id;
    new.request_id := old.request_id;
    new.reviewer_user_id := old.reviewer_user_id;
    new.reviewer_profile_id := old.reviewer_profile_id;
    new.reviewed_profile_id := old.reviewed_profile_id;
    new.reviewer_name := old.reviewer_name;
    new.provider_name := old.provider_name;
    new.status := old.status;
  end if;
  return new;
end;
$$;
drop trigger if exists reviews_guard on public.reviews;
create trigger reviews_guard before insert or update on public.reviews
  for each row execute function public.pawbid_reviews_guard();
create unique index if not exists reviews_one_per_booking_reviewer
  on public.reviews(booking_id, reviewer_user_id) where booking_id is not null;

-- ---------------------------------------------------------------------------
-- 6. State-changing RPCs (security definer, fixed search_path)
-- ---------------------------------------------------------------------------
create or replace function public.accept_offer(p_request_id uuid, p_offer_id uuid)
returns public.bookings
language plpgsql security definer set search_path = public as $$
declare r public.requests;
declare o public.offers;
declare b public.bookings;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  select * into r from public.requests where id = p_request_id for update;
  if not found or r.owner_user_id <> auth.uid() then
    raise exception 'Request not found or not yours' using errcode = 'P0002';
  end if;
  if r.status <> 'open' then
    raise exception 'Request is no longer open' using errcode = '23514';
  end if;
  select * into o from public.offers where id = p_offer_id and request_id = p_request_id for update;
  if not found then raise exception 'Offer not found' using errcode = 'P0002'; end if;
  if o.status <> 'submitted' then
    raise exception 'Only submitted offers can be accepted' using errcode = '23514';
  end if;
  if o.provider_user_id = auth.uid() then
    raise exception 'You cannot accept your own offer' using errcode = '23514';
  end if;
  perform set_config('pawbid.internal', 'on', true);
  update public.offers set status = 'declined', updated_at = now()
    where request_id = p_request_id and id <> p_offer_id and status = 'submitted';
  update public.offers set status = 'accepted', updated_at = now() where id = p_offer_id;
  update public.requests set status = 'accepted', accepted_offer_id = p_offer_id, updated_at = now()
    where id = p_request_id;
  insert into public.bookings(request_id, offer_id, owner_user_id, provider_user_id, accepted_total_ft, currency)
    values (p_request_id, p_offer_id, r.owner_user_id, o.provider_user_id, o.total_ft, o.currency)
    returning * into b;
  perform set_config('pawbid.internal', 'off', true);
  return b;
end;
$$;

create or replace function public.confirm_booking(p_booking_id uuid)
returns public.bookings
language plpgsql security definer set search_path = public as $$
declare b public.bookings;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  select * into b from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'Booking not found' using errcode = 'P0002'; end if;
  if b.provider_user_id <> auth.uid() then
    raise exception 'Only the provider can confirm a booking' using errcode = '42501';
  end if;
  if b.status <> 'pending_confirmation' then
    raise exception 'Booking is not waiting for confirmation' using errcode = '23514';
  end if;
  perform set_config('pawbid.internal', 'on', true);
  update public.bookings set status = 'confirmed', updated_at = now() where id = p_booking_id returning * into b;
  perform set_config('pawbid.internal', 'off', true);
  return b;
end;
$$;

create or replace function public.complete_booking(p_booking_id uuid)
returns public.bookings
language plpgsql security definer set search_path = public as $$
declare b public.bookings;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  select * into b from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'Booking not found' using errcode = 'P0002'; end if;
  if b.owner_user_id <> auth.uid() then
    raise exception 'Only the owner can mark a booking completed' using errcode = '42501';
  end if;
  if b.status not in ('confirmed', 'in_progress') then
    raise exception 'Only confirmed bookings can be completed' using errcode = '23514';
  end if;
  perform set_config('pawbid.internal', 'on', true);
  update public.bookings set status = 'completed', completed_at = now(), updated_at = now()
    where id = p_booking_id returning * into b;
  update public.requests set status = 'completed', updated_at = now() where id = b.request_id;
  perform set_config('pawbid.internal', 'off', true);
  return b;
end;
$$;

create or replace function public.cancel_booking(p_booking_id uuid)
returns public.bookings
language plpgsql security definer set search_path = public as $$
declare b public.bookings;
declare next_status text;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  select * into b from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'Booking not found' using errcode = 'P0002'; end if;
  if auth.uid() not in (b.owner_user_id, b.provider_user_id) then
    raise exception 'Not your booking' using errcode = '42501';
  end if;
  if b.status not in ('pending_confirmation', 'confirmed', 'in_progress') then
    raise exception 'Booking cannot be cancelled now' using errcode = '23514';
  end if;
  next_status := case when auth.uid() = b.owner_user_id then 'cancelled_by_owner' else 'cancelled_by_provider' end;
  perform set_config('pawbid.internal', 'on', true);
  update public.bookings set status = next_status, updated_at = now() where id = p_booking_id returning * into b;
  update public.requests set status = 'cancelled', updated_at = now() where id = b.request_id;
  perform set_config('pawbid.internal', 'off', true);
  return b;
end;
$$;

create or replace function public.cancel_request(p_request_id uuid)
returns public.requests
language plpgsql security definer set search_path = public as $$
declare r public.requests;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  select * into r from public.requests where id = p_request_id for update;
  if not found or r.owner_user_id <> auth.uid() then
    raise exception 'Request not found or not yours' using errcode = 'P0002';
  end if;
  if r.status <> 'open' then
    raise exception 'Only open requests can be cancelled' using errcode = '23514';
  end if;
  perform set_config('pawbid.internal', 'on', true);
  update public.offers set status = 'declined', updated_at = now()
    where request_id = p_request_id and status = 'submitted';
  update public.requests set status = 'cancelled', updated_at = now() where id = p_request_id returning * into r;
  perform set_config('pawbid.internal', 'off', true);
  return r;
end;
$$;

create or replace function public.withdraw_offer(p_offer_id uuid)
returns public.offers
language plpgsql security definer set search_path = public as $$
declare o public.offers;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  select * into o from public.offers where id = p_offer_id for update;
  if not found or o.provider_user_id <> auth.uid() then
    raise exception 'Offer not found or not yours' using errcode = 'P0002';
  end if;
  if o.status <> 'submitted' then
    raise exception 'Only submitted offers can be withdrawn' using errcode = '23514';
  end if;
  perform set_config('pawbid.internal', 'on', true);
  update public.offers set status = 'withdrawn', updated_at = now() where id = p_offer_id returning * into o;
  perform set_config('pawbid.internal', 'off', true);
  return o;
end;
$$;

create or replace function public.decline_offer(p_offer_id uuid)
returns public.offers
language plpgsql security definer set search_path = public as $$
declare o public.offers;
declare r public.requests;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  select * into o from public.offers where id = p_offer_id for update;
  if not found then raise exception 'Offer not found' using errcode = 'P0002'; end if;
  select * into r from public.requests where id = o.request_id;
  if not found or r.owner_user_id <> auth.uid() then
    raise exception 'Offer not found on your request' using errcode = 'P0002';
  end if;
  if r.status <> 'open' then
    raise exception 'Request is no longer open' using errcode = '23514';
  end if;
  if o.status <> 'submitted' then
    raise exception 'Only submitted offers can be declined' using errcode = '23514';
  end if;
  perform set_config('pawbid.internal', 'on', true);
  update public.offers set status = 'declined', updated_at = now() where id = p_offer_id returning * into o;
  perform set_config('pawbid.internal', 'off', true);
  return o;
end;
$$;

create or replace function public.submit_offer(
  p_request_id uuid, p_base_ft bigint, p_extras_ft bigint, p_medicine_ft bigint, p_travel_ft bigint,
  p_available_text text, p_included_text text, p_excluded_text text default null,
  p_cancellation_terms text default null
) returns public.offers
language plpgsql security definer set search_path = public as $$
declare o public.offers;
declare p public.profiles;
declare r public.requests;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  select * into p from public.profiles where user_id = auth.uid() and profile_type <> 'owner'
    order by updated_at desc limit 1;
  if not found or not p.minimum_complete then
    raise exception 'A complete provider profile is required' using errcode = '23514';
  end if;
  select * into r from public.requests where id = p_request_id;
  if not found then raise exception 'Request not found' using errcode = 'P0002'; end if;
  if r.owner_user_id = auth.uid() then
    raise exception 'You cannot send an offer on your own request' using errcode = '23514';
  end if;
  if r.status <> 'open' then
    raise exception 'This request is no longer open for offers' using errcode = '23514';
  end if;
  if p_cancellation_terms is null or char_length(btrim(p_cancellation_terms)) < 10 or char_length(btrim(p_cancellation_terms)) > 300 then
    raise exception 'Cancellation and rescheduling terms are required (10 to 300 characters)' using errcode = '23514';
  end if;
  perform set_config('pawbid.internal', 'on', true);
  insert into public.offers(request_id, provider_profile_id, provider_user_id, provider_name, profile_type,
    experience_years, base_ft, extras_ft, medicine_ft, travel_ft, available_text, included_text, excluded_text, cancellation_terms)
  values (p_request_id, p.id, auth.uid(), p.display_name, p.profile_type, p.experience_years,
    greatest(p_base_ft, 0), greatest(coalesce(p_extras_ft, 0), 0), greatest(coalesce(p_medicine_ft, 0), 0),
    greatest(coalesce(p_travel_ft, 0), 0), p_available_text, p_included_text, p_excluded_text, btrim(p_cancellation_terms))
  on conflict (request_id, provider_user_id) do update set
    provider_profile_id = excluded.provider_profile_id,
    provider_name = excluded.provider_name,
    profile_type = excluded.profile_type,
    experience_years = excluded.experience_years,
    status = 'submitted',
    base_ft = excluded.base_ft, extras_ft = excluded.extras_ft, medicine_ft = excluded.medicine_ft,
    travel_ft = excluded.travel_ft, available_text = excluded.available_text,
    included_text = excluded.included_text, excluded_text = excluded.excluded_text,
    cancellation_terms = excluded.cancellation_terms, updated_at = now()
  where public.offers.status in ('submitted','declined','withdrawn')
  returning * into o;
  if o.id is null then
    raise exception 'This offer was already decided and cannot be changed' using errcode = '23514';
  end if;
  perform set_config('pawbid.internal', 'off', true);
  return o;
end;
$$;

-- 6b. Care instructions on a booking: written by the owner or provider while the booking is active.
create or replace function public.save_care_instructions(p_booking_id uuid, p_text text)
returns public.bookings
language plpgsql security definer set search_path = public as $$
declare b public.bookings;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  if char_length(coalesce(p_text, '')) > 2000 then
    raise exception 'Care instructions are limited to 2000 characters' using errcode = '23514';
  end if;
  select * into b from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'Booking not found' using errcode = 'P0002'; end if;
  if b.owner_user_id <> auth.uid() and b.provider_user_id <> auth.uid() then
    raise exception 'Only the booking participants can edit care instructions' using errcode = '42501';
  end if;
  if b.status not in ('pending_confirmation', 'confirmed', 'in_progress') then
    raise exception 'Care instructions can only be edited on an active booking' using errcode = '23514';
  end if;
  perform set_config('pawbid.internal', 'on', true);
  update public.bookings set care_instructions = nullif(p_text, ''), updated_at = now()
    where id = p_booking_id returning * into b;
  perform set_config('pawbid.internal', 'off', true);
  return b;
end;
$$;
revoke all on function public.save_care_instructions(uuid, text) from public, anon;

-- 6c. Full own profile row (including pet details) without granting those columns to other users.
create or replace function public.my_profile()
returns setof public.profiles
language sql stable security definer set search_path = public as $$
  select * from public.profiles where user_id = auth.uid() order by updated_at desc limit 1;
$$;
revoke all on function public.my_profile() from public, anon;
grant execute on function public.my_profile() to authenticated;
create or replace function public.my_profiles()
returns setof public.profiles
language sql stable security definer set search_path = public as $$
  select * from public.profiles where user_id = auth.uid() order by profile_type, updated_at desc;
$$;
revoke all on function public.my_profiles() from public, anon;
grant execute on function public.my_profiles() to authenticated;

-- 7. Privacy and final Data API grants: stop exposing every profile column (owner pet details, free text) to anonymous visitors.
--    Public pages read the view below; a signed-in user still sees their own full row through RLS.
create or replace view public.public_profiles
with (security_barrier = true) as
  select id, profile_type, display_name, country_code, city_name, region, languages, experience_years,
         services, left(coalesce(about, ''), 600) as about, minimum_complete, verification_status,
         center_profile_id, created_at, updated_at
  from public.profiles
  where minimum_complete = true;
revoke all on public.public_profiles from anon, authenticated;
grant select on public.public_profiles to anon, authenticated;
-- Column-level privileges: the browser can only write safe profile columns.
revoke insert, update, delete on public.profiles, public.requests, public.offers, public.bookings, public.reviews from anon, authenticated;
revoke select on public.profiles from anon, authenticated;
grant select on public.countries, public.cities, public.requests, public.offers, public.reviews to anon, authenticated;
-- Profiles: signed-in users may read only the safe public columns (plus their own row via RLS).
grant select (id, user_id, profile_type, display_name, country_code, city_id, city_name, region, languages,
  experience_years, services, about, minimum_complete, verification_status, center_profile_id, created_at, updated_at)
  on public.profiles to authenticated;
grant insert (user_id, profile_type, display_name, country_code, city_id, city_name, region, languages,
  experience_years, services, about, pet_name, pet_type, pet_age_years, pet_weight_kg, pet_temperament, center_profile_id)
  on public.profiles to authenticated;
grant update (display_name, country_code, city_id, city_name, region, languages, experience_years, services,
  about, pet_name, pet_type, pet_age_years, pet_weight_kg, pet_temperament, center_profile_id)
  on public.profiles to authenticated;
grant delete on public.profiles to authenticated;
grant insert (id, owner_profile_id, owner_user_id, owner_name, pet_id, pet_name, pet_type, service, title, details,
  country_code, city_id, city_name, region, district, location_type, preferred_date, budget_min_ft, budget_max_ft, currency)
  on public.requests to authenticated;
grant update (pet_name, pet_type, service, title, details, city_id, city_name, region, district, location_type,
  preferred_date, budget_min_ft, budget_max_ft)
  on public.requests to authenticated;
grant insert (request_id, provider_profile_id, provider_user_id, provider_name, profile_type,
  experience_years, base_ft, extras_ft, medicine_ft, travel_ft, currency, available_text, available_at,
  included_text, excluded_text, medicine_or_material, cancellation_terms)
  on public.offers to authenticated;
grant update (base_ft, extras_ft, medicine_ft, travel_ft, available_text, available_at, included_text,
  excluded_text, medicine_or_material, cancellation_terms)
  on public.offers to authenticated;
-- reviewer_user_id, request_id, status, reviewer_name and provider_name are set by the reviews guard.
grant insert (id, booking_id, reviewer_profile_id, reviewed_profile_id, reviewer_name, provider_name, context, rating, title, body)
  on public.reviews to authenticated;
grant update (context, rating, title, body) on public.reviews to authenticated;
grant delete on public.reviews to authenticated;
grant delete on public.requests to authenticated;
grant delete on public.offers to authenticated;
grant select on public.pets, public.bookings to authenticated;
revoke all on public.reports from anon, authenticated;
grant select, insert on public.reports to authenticated;
grant insert (id, owner_profile_id, owner_user_id, name, pet_type, breed, age_years, weight_kg, temperament, medical_notes)
  on public.pets to authenticated;
grant update (name, pet_type, breed, age_years, weight_kg, temperament, medical_notes) on public.pets to authenticated;
grant delete on public.pets to authenticated;

-- Execute rights: signed-in users call the RPCs; anonymous visitors cannot.
revoke all on function public.accept_offer(uuid, uuid) from public, anon;
revoke all on function public.confirm_booking(uuid) from public, anon;
revoke all on function public.complete_booking(uuid) from public, anon;
revoke all on function public.cancel_booking(uuid) from public, anon;
revoke all on function public.cancel_request(uuid) from public, anon;
revoke all on function public.withdraw_offer(uuid) from public, anon;
revoke all on function public.decline_offer(uuid) from public, anon;
revoke all on function public.submit_offer(uuid, bigint, bigint, bigint, bigint, text, text, text, text) from public, anon;
grant execute on function public.accept_offer(uuid, uuid) to authenticated;
grant execute on function public.confirm_booking(uuid) to authenticated;
grant execute on function public.complete_booking(uuid) to authenticated;
grant execute on function public.cancel_booking(uuid) to authenticated;
grant execute on function public.cancel_request(uuid) to authenticated;
grant execute on function public.withdraw_offer(uuid) to authenticated;
grant execute on function public.decline_offer(uuid) to authenticated;
grant execute on function public.submit_offer(uuid, bigint, bigint, bigint, bigint, text, text, text, text) to authenticated;
grant execute on function public.save_care_instructions(uuid, text) to authenticated;
grant execute on function public.my_profile() to authenticated;
grant execute on function public.my_profiles() to authenticated;

-- Multi-role center accounts and specialist notifications (migration 0008, folded in).
-- 1. Allow the center profile type on profiles and offers.
alter table public.profiles drop constraint if exists profiles_profile_type_check;
alter table public.profiles add constraint profiles_profile_type_check
  check (profile_type in ('owner','vet','trainer','groomer','breeder','sitter','walker','center'));
alter table public.offers drop constraint if exists offers_profile_type_check;
alter table public.offers add constraint offers_profile_type_check
  check (profile_type in ('vet','trainer','groomer','breeder','sitter','walker','center'));

-- 2. Which services each provider role serves. Keep in step with roleServices in assets/app.js.
create or replace function public.pawbid_role_serves(p_profile_type text, p_service text)
returns boolean language sql immutable as $$
  select case p_profile_type
    when 'vet' then p_service in ('vaccination','examination','dental','other')
    when 'trainer' then p_service in ('training','other')
    when 'groomer' then p_service in ('grooming','other')
    when 'breeder' then p_service in ('breeding','other')
    when 'sitter' then p_service in ('sitting','boarding','other')
    when 'walker' then p_service in ('walking','other')
    when 'center' then p_service in ('vaccination','examination','dental','grooming','training','sitting','walking','boarding','breeding','transport','other')
    else false
  end;
$$;

-- 3. In-app notifications, one per matching provider profile per request.
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  profile_id uuid references public.profiles(id) on delete cascade,
  profile_type text not null,
  request_id uuid not null references public.requests(id) on delete cascade,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  unique (profile_id, request_id)
);
create index if not exists notifications_user_idx on public.notifications(user_id, created_at desc);
alter table public.notifications enable row level security;
drop policy if exists notifications_select_own on public.notifications;
create policy notifications_select_own on public.notifications for select to authenticated
  using (auth.uid() = user_id);
drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own on public.notifications for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
revoke all on public.notifications from anon, authenticated;
grant select, update (read_at) on public.notifications to authenticated;

create or replace function public.pawbid_notify_matching_providers()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.notifications(user_id, profile_id, profile_type, request_id)
  select p.user_id, p.id, p.profile_type, new.id
  from public.profiles p
  where p.profile_type <> 'owner'
    and p.minimum_complete = true
    and p.user_id <> new.owner_user_id
    and public.pawbid_role_serves(p.profile_type, new.service)
    and p.country_code = new.country_code
    and (lower(p.city_name) = lower(new.city_name)
         or (p.region is not null and new.region is not null and lower(p.region) = lower(new.region)))
  on conflict (profile_id, request_id) do nothing;
  return new;
end;
$$;
drop trigger if exists pawbid_notify_matching_providers on public.requests;
create trigger pawbid_notify_matching_providers
  after insert on public.requests
  for each row execute function public.pawbid_notify_matching_providers();

-- 4. Read and mark-read RPCs for the notification center.
create or replace function public.my_notifications()
returns table(id uuid, request_id uuid, profile_type text, request_title text,
              city_name text, service text, created_at timestamptz, read_at timestamptz)
language sql stable security definer set search_path = public as $$
  select n.id, n.request_id, n.profile_type, r.title, r.city_name, r.service, n.created_at, n.read_at
  from public.notifications n
  join public.requests r on r.id = n.request_id
  where n.user_id = auth.uid() and r.status = 'open'
  order by n.created_at desc
  limit 50;
$$;
revoke all on function public.my_notifications() from public, anon;
grant execute on function public.my_notifications() to authenticated;

create or replace function public.mark_notifications_read()
returns void language sql security definer set search_path = public as $$
  update public.notifications set read_at = now()
  where user_id = auth.uid() and read_at is null;
$$;
revoke all on function public.mark_notifications_read() from public, anon;
grant execute on function public.mark_notifications_read() to authenticated;

-- 5. Offer from a chosen role profile, so a center account offers as its vet or its walker.
create or replace function public.submit_offer_as(
  p_request_id uuid, p_base_ft bigint, p_extras_ft bigint, p_medicine_ft bigint, p_travel_ft bigint,
  p_available_text text, p_included_text text, p_excluded_text text default null,
  p_cancellation_terms text default null, p_profile_type text default null
) returns public.offers
language plpgsql security definer set search_path = public as $$
declare o public.offers;
declare p public.profiles;
declare r public.requests;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  select * into r from public.requests where id = p_request_id;
  if not found then raise exception 'Request not found' using errcode = 'P0002'; end if;
  -- Prefer the chosen role, then a role that serves this request, then any provider profile.
  select * into p from public.profiles
    where user_id = auth.uid() and profile_type <> 'owner' and minimum_complete = true
    order by (profile_type = p_profile_type) desc,
             public.pawbid_role_serves(profile_type, r.service) desc,
             updated_at desc
    limit 1;
  if not found then
    raise exception 'A complete provider profile is required' using errcode = '23514';
  end if;
  if r.owner_user_id = auth.uid() then
    raise exception 'You cannot send an offer on your own request' using errcode = '23514';
  end if;
  if r.status <> 'open' then
    raise exception 'This request is no longer open for offers' using errcode = '23514';
  end if;
  if p_cancellation_terms is null or char_length(btrim(p_cancellation_terms)) < 10 or char_length(btrim(p_cancellation_terms)) > 300 then
    raise exception 'Cancellation and rescheduling terms are required (10 to 300 characters)' using errcode = '23514';
  end if;
  perform set_config('pawbid.internal', 'on', true);
  insert into public.offers(request_id, provider_profile_id, provider_user_id, provider_name, profile_type,
    experience_years, base_ft, extras_ft, medicine_ft, travel_ft, available_text, included_text, excluded_text, cancellation_terms)
  values (p_request_id, p.id, auth.uid(), p.display_name, p.profile_type, p.experience_years,
    greatest(p_base_ft, 0), greatest(coalesce(p_extras_ft, 0), 0), greatest(coalesce(p_medicine_ft, 0), 0),
    greatest(coalesce(p_travel_ft, 0), 0), p_available_text, p_included_text, p_excluded_text, btrim(p_cancellation_terms))
  on conflict (request_id, provider_user_id) do update set
    provider_profile_id = excluded.provider_profile_id,
    provider_name = excluded.provider_name,
    profile_type = excluded.profile_type,
    experience_years = excluded.experience_years,
    status = 'submitted',
    base_ft = excluded.base_ft, extras_ft = excluded.extras_ft, medicine_ft = excluded.medicine_ft,
    travel_ft = excluded.travel_ft, available_text = excluded.available_text,
    included_text = excluded.included_text, excluded_text = excluded.excluded_text,
    cancellation_terms = excluded.cancellation_terms, updated_at = now()
  where public.offers.status in ('submitted','declined','withdrawn')
  returning * into o;
  if o.id is null then
    raise exception 'This offer was already decided and cannot be changed' using errcode = '23514';
  end if;
  perform set_config('pawbid.internal', 'off', true);
  return o;
end;
$$;
revoke all on function public.submit_offer_as(uuid, bigint, bigint, bigint, bigint, text, text, text, text, text) from public, anon;
grant execute on function public.submit_offer_as(uuid, bigint, bigint, bigint, bigint, text, text, text, text, text) to authenticated;
