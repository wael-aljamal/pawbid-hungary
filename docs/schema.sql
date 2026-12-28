-- PawBid Supabase schema v2
-- Run in Supabase SQL Editor. Safe to run once on a new project.
-- Public browser config uses only the anon key. Row Level Security protects user data.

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
  unique (country_code, name)
);

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  profile_type text not null check (profile_type in ('owner','vet','trainer','groomer','breeder','sitter','walker')),
  display_name text not null check (char_length(trim(display_name)) >= 2),
  country_code char(2) not null references public.countries(code),
  city_id uuid references public.cities(id),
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
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings(id) on delete set null,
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

create index if not exists profiles_user_idx on public.profiles(user_id);
create index if not exists profiles_city_type_idx on public.profiles(country_code, city_name, profile_type);
create index if not exists pets_owner_idx on public.pets(owner_user_id);
create index if not exists requests_status_city_idx on public.requests(status, country_code, city_name, service);
create index if not exists requests_owner_idx on public.requests(owner_user_id, created_at desc);
create index if not exists offers_request_idx on public.offers(request_id, total_ft);
create index if not exists offers_provider_idx on public.offers(provider_user_id, created_at desc);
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

drop policy if exists countries_public_read on public.countries;
create policy countries_public_read on public.countries for select using (true);
drop policy if exists cities_public_read on public.cities;
create policy cities_public_read on public.cities for select using (true);

drop policy if exists profiles_public_read on public.profiles;
create policy profiles_public_read on public.profiles for select using (true);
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
create policy offers_public_read on public.offers for select using (status in ('submitted','accepted'));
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

-- Data API privileges. RLS policies above still control which rows are visible.
grant select on public.countries, public.cities, public.profiles, public.requests, public.offers, public.reviews to anon, authenticated;
grant insert, update, delete on public.profiles, public.pets, public.requests, public.offers, public.bookings, public.reviews to authenticated;
grant select on public.pets, public.bookings to authenticated;
