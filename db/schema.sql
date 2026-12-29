-- PawBid canonical portable PostgreSQL schema.
-- ONE fresh-install schema for a new own-server database: final state after
-- 0001 + 0002 + 0003 + 0004, plus reference seeds.
-- Standard PostgreSQL only. No hosted vendor auth, RLS or vendor-specific SQL.
-- Existing production databases use db/migrations/* in order instead; those files are
-- historical upgrade records and must not be edited after production use.
-- Includes countries, cities, users, sessions, profiles, pets, requests, offers, bookings,
-- reviews and reports, with booking/review gates and required cancellation terms.
-- PawBid takes no payment in this schema: owner and provider agree payment directly and
-- confirm the accepted total before care starts.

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
  region text,
  latitude numeric(9,6) check (latitude is null or latitude between -90 and 90),
  longitude numeric(9,6) check (longitude is null or longitude between -180 and 180),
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
  profile_type text not null check (profile_type in ('owner','vet','trainer','groomer','breeder','sitter','walker','center')),
  center_profile_id uuid references profiles(id) on delete set null,
  display_name text not null check (char_length(trim(display_name)) >= 2),
  country_code char(2) not null references countries(code),
  city_id uuid references cities(id),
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

create table if not exists offers (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references requests(id) on delete cascade,
  provider_profile_id uuid references profiles(id) on delete set null,
  provider_user_id uuid not null references users(id) on delete cascade,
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

create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references requests(id) on delete cascade,
  offer_id uuid not null unique references offers(id) on delete cascade,
  owner_user_id uuid not null references users(id) on delete cascade,
  provider_user_id uuid not null references users(id) on delete cascade,
  status text not null default 'pending_confirmation' check (status in ('pending_confirmation','confirmed','in_progress','completed','cancelled_by_owner','cancelled_by_provider','no_show','disputed')),
  scheduled_at timestamptz,
  accepted_total_ft bigint not null check (accepted_total_ft >= 0),
  currency char(3) not null default 'HUF',
  care_instructions text check (care_instructions is null or char_length(care_instructions) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings(id) on delete cascade,
  request_id uuid references requests(id) on delete set null,
  reviewer_user_id uuid not null references users(id) on delete cascade,
  reviewer_profile_id uuid references profiles(id) on delete set null,
  reviewed_profile_id uuid references profiles(id) on delete set null,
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


create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  reporter_user_id uuid not null references users(id) on delete cascade,
  target_type text not null check (target_type in ('request','offer','review','profile')),
  target_id uuid not null,
  reason text not null check (char_length(btrim(reason)) between 5 and 1000),
  status text not null default 'open' check (status in ('open','reviewing','actioned','dismissed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (reporter_user_id, target_type, target_id)
);

create index if not exists bookings_owner_idx on bookings(owner_user_id, created_at desc);
create index if not exists bookings_provider_idx on bookings(provider_user_id, created_at desc);
create index if not exists reviews_provider_idx on reviews(provider_name, created_at desc);
create index if not exists reviews_reviewer_idx on reviews(reviewer_user_id, created_at desc);

-- State-machine guards
-- 1. Profiles: minimum_complete is always computed here, never trusted from input.
create or replace function pawbid_profile_complete(p public.profiles) returns boolean
language sql immutable as $$
  select case when p.profile_type = 'owner' then
    coalesce(char_length(btrim(p.display_name)), 0) >= 2
    and char_length(btrim(p.city_name)) >= 2
    and coalesce(char_length(btrim(array_to_string(p.languages, ','))), 0) >= 2
    and coalesce(char_length(btrim(array_to_string(p.services, ','))), 0) >= 3
    and coalesce(char_length(btrim(p.about)), 0) >= 30
    and coalesce(char_length(btrim(p.pet_name)), 0) >= 1
    and p.pet_type is not null
    and p.pet_age_years is not null and p.pet_age_years >= 0
    and p.pet_weight_kg is not null and p.pet_weight_kg > 0
    and coalesce(char_length(btrim(p.pet_temperament)), 0) >= 3
  else
    coalesce(char_length(btrim(p.display_name)), 0) >= 2
    and char_length(btrim(p.city_name)) >= 2
    and coalesce(char_length(btrim(array_to_string(p.languages, ','))), 0) >= 2
    and coalesce(char_length(btrim(array_to_string(p.services, ','))), 0) >= 3
    and coalesce(char_length(btrim(p.about)), 0) >= 30
    and p.experience_years is not null and p.experience_years >= 0
  end;
$$;

create or replace function pawbid_profiles_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    new.verification_status := 'unverified';
  else
    new.verification_status := old.verification_status;
  end if;
  new.minimum_complete := pawbid_profile_complete(new);
  return new;
end;
$$;
drop trigger if exists profiles_guard on profiles;
create trigger profiles_guard before insert or update on profiles for each row execute function pawbid_profiles_guard();
-- 1b. A specialist profile may link only to a center or clinic profile of the same account.
create or replace function pawbid_profiles_center_guard() returns trigger language plpgsql as $$
begin
  if new.profile_type in ('center','owner') then
    new.center_profile_id := null;
  elsif new.center_profile_id is not null then
    if not exists (
      select 1 from profiles c
      where c.id = new.center_profile_id and c.user_id = new.user_id and c.profile_type = 'center'
    ) then
      raise exception 'A specialist profile can only link to a center or clinic profile on the same account' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists profiles_center_guard on profiles;
create trigger profiles_center_guard before insert or update on profiles for each row execute function pawbid_profiles_center_guard();

-- 2. Requests: new requests always start open with no accepted offer.
create or replace function pawbid_requests_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    new.status := 'open';
    new.accepted_offer_id := null;
  end if;
  return new;
end;
$$;
drop trigger if exists requests_guard on requests;
create trigger requests_guard before insert on requests for each row execute function pawbid_requests_guard();

-- 3. Offers: new offers always start submitted.
create or replace function pawbid_offers_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    new.status := 'submitted';
  end if;
  return new;
end;
$$;
drop trigger if exists offers_guard on offers;
create trigger offers_guard before insert on offers for each row execute function pawbid_offers_guard();

-- 4. Bookings: only created by accepting an offer, always pending confirmation.
create or replace function pawbid_bookings_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    new.status := 'pending_confirmation';
    new.completed_at := null;
  end if;
  return new;
end;
$$;
drop trigger if exists bookings_guard on bookings;
create trigger bookings_guard before insert on bookings for each row execute function pawbid_bookings_guard();

-- 5. Reviews: only the two parties of a completed booking, once each.
create or replace function pawbid_reviews_guard() returns trigger language plpgsql as $$
declare b public.bookings;
begin
  if new.booking_id is null then
    raise exception 'A review needs a completed booking' using errcode = '23514';
  end if;
  select * into b from bookings where id = new.booking_id;
  if not found then
    raise exception 'Booking not found' using errcode = '23503';
  end if;
  if b.status <> 'completed' then
    raise exception 'Reviews are only allowed after the booking is completed' using errcode = '23514';
  end if;
  if new.reviewer_user_id not in (b.owner_user_id, b.provider_user_id) then
    raise exception 'Only booking participants can review' using errcode = '42501';
  end if;
  if tg_op = 'INSERT' then
    new.request_id := b.request_id;
    new.status := 'published';
  end if;
  return new;
end;
$$;
drop trigger if exists reviews_guard on reviews;
create trigger reviews_guard before insert on reviews for each row execute function pawbid_reviews_guard();
create unique index if not exists reviews_one_per_booking_reviewer on reviews(booking_id, reviewer_user_id);

-- Required cancellation and rescheduling terms
create or replace function pawbid_offer_terms_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' or new.cancellation_terms is distinct from old.cancellation_terms then
    if new.cancellation_terms is null or char_length(btrim(new.cancellation_terms)) < 10 or char_length(btrim(new.cancellation_terms)) > 300 then
      raise exception 'Cancellation and rescheduling terms are required (10 to 300 characters)' using errcode = '23514';
    end if;
    new.cancellation_terms := btrim(new.cancellation_terms);
  end if;
  return new;
end;
$$;
drop trigger if exists offers_terms_guard on offers;
create trigger offers_terms_guard before insert or update on offers for each row execute function pawbid_offer_terms_guard();

-- Reference seeds
insert into countries (code,name_en,name_hu,name_ar,default_currency,active) values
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
on conflict (code) do update set
  name_en=excluded.name_en,name_hu=excluded.name_hu,name_ar=excluded.name_ar,
  default_currency=excluded.default_currency,active=excluded.active;

insert into cities (country_code,name,timezone,active) values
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

-- In-app notifications for matching specialist profiles (multi-role center accounts).
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  profile_id uuid references profiles(id) on delete cascade,
  profile_type text not null,
  request_id uuid not null references requests(id) on delete cascade,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  unique (profile_id, request_id)
);
create index if not exists notifications_user_idx on notifications(user_id, created_at desc);
-- Which request services each provider role can serve. Keep in step with roleServices in assets/app.js.
create or replace function pawbid_role_serves(p_profile_type text, p_service text)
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
-- When a request is posted, every complete provider profile whose role serves the service in the
-- same country and city or county gets one in-app notification.
create or replace function pawbid_notify_matching_providers() returns trigger language plpgsql as $$
begin
  insert into notifications(user_id, profile_id, profile_type, request_id)
  select p.user_id, p.id, p.profile_type, new.id
  from profiles p
  where p.profile_type <> 'owner'
    and p.minimum_complete = true
    and p.user_id <> new.owner_user_id
    and pawbid_role_serves(p.profile_type, new.service)
    and p.country_code = new.country_code
    and (lower(p.city_name) = lower(new.city_name)
         or (p.region is not null and new.region is not null and lower(p.region) = lower(new.region)))
  on conflict (profile_id, request_id) do nothing;
  return new;
end;
$$;
drop trigger if exists pawbid_notify_matching_providers on requests;
create trigger pawbid_notify_matching_providers after insert on requests for each row execute function pawbid_notify_matching_providers();
