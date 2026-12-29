-- PawBid patch 0005 (hosted Supabase): country, county or region, and city everywhere.
-- Run once in the Supabase SQL Editor AFTER 0004_offer_terms_hosted.sql, in the same release
-- as the 0005 frontend. Idempotent: safe to run twice.
-- Adds optional region (county) to profiles and requests, and region plus optional coordinates
-- to cities. Existing Hungarian rows stay valid with an empty region; the frontend fills the
-- county from the city when it knows it. Other countries use region as free text.
alter table public.cities add column if not exists region text;
alter table public.cities add column if not exists latitude numeric(9,6);
alter table public.cities add column if not exists longitude numeric(9,6);
alter table public.profiles add column if not exists region text;
alter table public.requests add column if not exists region text;
do $$ begin
  alter table public.profiles add constraint profiles_region_len check (region is null or char_length(region) <= 120);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.requests add constraint requests_region_len check (region is null or char_length(region) <= 120);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.cities add constraint cities_latitude_range check (latitude is null or latitude between -90 and 90);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.cities add constraint cities_longitude_range check (longitude is null or longitude between -180 and 180);
exception when duplicate_object then null; end $$;

-- All 19 Hungarian counties plus Budapest, the county every listed city belongs to, and
-- approximate coordinates used only for nearest-first ordering after "Use my location".
-- Existing city rows are updated in place; any missing listed city is added only when Hungary
-- is already a country row, so this also runs safely on an empty database before seeds.
update public.cities c set region = v.region, latitude = v.latitude, longitude = v.longitude
from (values
  ('HU','Budapest','Budapest',47.4979,19.0402),('HU','Debrecen','Hajdú-Bihar',47.5316,21.6273),
  ('HU','Szeged','Csongrád-Csanád',46.2530,20.1414),('HU','Miskolc','Borsod-Abaúj-Zemplén',48.1035,20.7784),
  ('HU','Pécs','Baranya',46.0727,18.2323),('HU','Győr','Győr-Moson-Sopron',47.6875,17.6504),
  ('HU','Nyíregyháza','Szabolcs-Szatmár-Bereg',47.9554,21.7167),('HU','Kecskemét','Bács-Kiskun',46.8964,19.6897),
  ('HU','Székesfehérvár','Fejér',47.1860,18.4221),('HU','Szombathely','Vas',47.2307,16.6218),
  ('HU','Érd','Pest',47.3919,18.9136),('HU','Szolnok','Jász-Nagykun-Szolnok',47.1621,20.1825),
  ('HU','Tatabánya','Komárom-Esztergom',47.5846,18.3937),('HU','Kaposvár','Somogy',46.3594,17.7968),
  ('HU','Veszprém','Veszprém',47.0929,17.9086),('HU','Békéscsaba','Békés',46.6736,21.0877),
  ('HU','Zalaegerszeg','Zala',46.8417,16.8416),('HU','Sopron','Győr-Moson-Sopron',47.6817,16.5845),
  ('HU','Eger','Heves',47.9025,20.3772),('HU','Szentendre','Pest',47.6694,19.0756),
  ('HU','Nagykanizsa','Zala',46.4590,16.9910),('HU','Dunakeszi','Pest',47.6326,19.1386),
  ('HU','Hódmezővásárhely','Csongrád-Csanád',46.4181,20.3292),('HU','Dunaújváros','Fejér',46.9619,18.9355),
  ('HU','Szigetszentmiklós','Pest',47.3466,19.0479),('HU','Cegléd','Pest',47.1726,19.7983),
  ('HU','Baja','Bács-Kiskun',46.1746,18.9564),('HU','Salgótarján','Nógrád',48.1035,19.8079),
  ('HU','Mosonmagyaróvár','Győr-Moson-Sopron',47.8700,17.2680),('HU','Gödöllő','Pest',47.5965,19.3595),
  ('HU','Vác','Pest',47.7759,19.1347),('HU','Pápa','Veszprém',47.3301,17.4674),
  ('HU','Gyöngyös','Heves',47.7826,19.9237),('HU','Ajka','Veszprém',47.1019,17.5565),
  ('HU','Ózd','Borsod-Abaúj-Zemplén',48.2167,20.2917),('HU','Szekszárd','Tolna',46.3500,18.7038),
  ('HU','Esztergom','Komárom-Esztergom',47.7859,18.7406),('HU','Hajdúböszörmény','Hajdú-Bihar',47.6725,21.5090),
  ('HU','Kiskunfélegyháza','Bács-Kiskun',46.7122,19.8445),('HU','Kazincbarcika','Borsod-Abaúj-Zemplén',48.2532,20.6208),
  ('HU','Orosháza','Békés',46.5667,20.6667),('HU','Szentes','Csongrád-Csanád',46.6589,20.2622),
  ('HU','Makó','Csongrád-Csanád',46.2167,20.4833),('HU','Keszthely','Zala',46.7681,17.2432),
  ('HU','Paks','Tolna',46.6265,18.8563),('HU','Fót','Pest',47.6179,19.1897),
  ('HU','Balatonfüred','Veszprém',46.9585,17.8895),('HU','Siófok','Somogy',46.9041,18.0580)
) as v(country_code, name, region, latitude, longitude)
where c.country_code = v.country_code and c.name = v.name;
insert into public.cities (country_code, name, timezone, active, region, latitude, longitude)
select 'HU', v.name, 'Europe/Budapest', true, v.region, v.latitude, v.longitude
from (values
  ('HU','Budapest','Budapest',47.4979,19.0402),('HU','Debrecen','Hajdú-Bihar',47.5316,21.6273),
  ('HU','Szeged','Csongrád-Csanád',46.2530,20.1414),('HU','Miskolc','Borsod-Abaúj-Zemplén',48.1035,20.7784),
  ('HU','Pécs','Baranya',46.0727,18.2323),('HU','Győr','Győr-Moson-Sopron',47.6875,17.6504),
  ('HU','Nyíregyháza','Szabolcs-Szatmár-Bereg',47.9554,21.7167),('HU','Kecskemét','Bács-Kiskun',46.8964,19.6897),
  ('HU','Székesfehérvár','Fejér',47.1860,18.4221),('HU','Szombathely','Vas',47.2307,16.6218),
  ('HU','Érd','Pest',47.3919,18.9136),('HU','Szolnok','Jász-Nagykun-Szolnok',47.1621,20.1825),
  ('HU','Tatabánya','Komárom-Esztergom',47.5846,18.3937),('HU','Kaposvár','Somogy',46.3594,17.7968),
  ('HU','Veszprém','Veszprém',47.0929,17.9086),('HU','Békéscsaba','Békés',46.6736,21.0877),
  ('HU','Zalaegerszeg','Zala',46.8417,16.8416),('HU','Sopron','Győr-Moson-Sopron',47.6817,16.5845),
  ('HU','Eger','Heves',47.9025,20.3772),('HU','Szentendre','Pest',47.6694,19.0756),
  ('HU','Nagykanizsa','Zala',46.4590,16.9910),('HU','Dunakeszi','Pest',47.6326,19.1386),
  ('HU','Hódmezővásárhely','Csongrád-Csanád',46.4181,20.3292),('HU','Dunaújváros','Fejér',46.9619,18.9355),
  ('HU','Szigetszentmiklós','Pest',47.3466,19.0479),('HU','Cegléd','Pest',47.1726,19.7983),
  ('HU','Baja','Bács-Kiskun',46.1746,18.9564),('HU','Salgótarján','Nógrád',48.1035,19.8079),
  ('HU','Mosonmagyaróvár','Győr-Moson-Sopron',47.8700,17.2680),('HU','Gödöllő','Pest',47.5965,19.3595),
  ('HU','Vác','Pest',47.7759,19.1347),('HU','Pápa','Veszprém',47.3301,17.4674),
  ('HU','Gyöngyös','Heves',47.7826,19.9237),('HU','Ajka','Veszprém',47.1019,17.5565),
  ('HU','Ózd','Borsod-Abaúj-Zemplén',48.2167,20.2917),('HU','Szekszárd','Tolna',46.3500,18.7038),
  ('HU','Esztergom','Komárom-Esztergom',47.7859,18.7406),('HU','Hajdúböszörmény','Hajdú-Bihar',47.6725,21.5090),
  ('HU','Kiskunfélegyháza','Bács-Kiskun',46.7122,19.8445),('HU','Kazincbarcika','Borsod-Abaúj-Zemplén',48.2532,20.6208),
  ('HU','Orosháza','Békés',46.5667,20.6667),('HU','Szentes','Csongrád-Csanád',46.6589,20.2622),
  ('HU','Makó','Csongrád-Csanád',46.2167,20.4833),('HU','Keszthely','Zala',46.7681,17.2432),
  ('HU','Paks','Tolna',46.6265,18.8563),('HU','Fót','Pest',47.6179,19.1897),
  ('HU','Balatonfüred','Veszprém',46.9585,17.8895),('HU','Siófok','Somogy',46.9041,18.0580)
) as v(country_code, name, region, latitude, longitude)
where exists (select 1 from public.countries where code = 'HU')
on conflict (country_code, name) do update set timezone = excluded.timezone, active = excluded.active,
  region = excluded.region, latitude = excluded.latitude, longitude = excluded.longitude;

-- Public directory view: add region. A view cannot gain a column in the middle with
-- create or replace, so it is dropped and recreated with the same safe columns and grant.
drop view if exists public.public_profiles;
create view public.public_profiles
with (security_barrier = true) as
  select id, profile_type, display_name, country_code, city_name, region, languages, experience_years,
         services, left(coalesce(about, ''), 600) as about, minimum_complete, verification_status,
         created_at, updated_at
  from public.profiles
  where minimum_complete = true;
revoke all on public.public_profiles from anon, authenticated;
grant select on public.public_profiles to anon, authenticated;

-- Column grants: add region to the safe profile and request columns.
grant select (region) on public.profiles to authenticated;
grant insert (region) on public.profiles to authenticated;
grant update (region) on public.profiles to authenticated;
grant insert (region) on public.requests to authenticated;
grant update (region) on public.requests to authenticated;
