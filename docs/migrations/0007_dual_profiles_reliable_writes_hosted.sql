-- PawBid hosted migration 0007: dual owner/provider profiles, reliable reconciled writes,
-- participant visibility for decided offers, and resubmission after decline or withdrawal.
-- Run once in the Supabase SQL Editor on the existing test project. Fresh projects use
-- docs/schema.sql alone and must not also run this file.

-- 1. Return every profile belonging to the signed-in account. The older my_profile() remains
-- for compatibility, but the client now uses my_profiles() so creating a provider profile
-- never hides or replaces the owner profile, and vice versa.
create or replace function public.my_profiles()
returns setof public.profiles
language sql stable security definer set search_path = public as $$
  select * from public.profiles where user_id = auth.uid() order by profile_type, updated_at desc;
$$;
revoke all on function public.my_profiles() from public, anon;
grant execute on function public.my_profiles() to authenticated;

-- 2. A decided offer remains visible to its provider and to the request owner. Other visitors
-- still see only submitted and accepted offers.
drop policy if exists offers_public_read on public.offers;
create policy offers_public_read on public.offers for select using (
  status in ('submitted','accepted')
  or auth.uid() = provider_user_id
  or exists (
    select 1 from public.requests r
    where r.id = offers.request_id and r.owner_user_id = auth.uid()
  )
);

-- 3. Resubmitting after a decline or withdrawal reopens the same unique offer row instead of
-- failing forever. Accepted offers still cannot be changed.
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
revoke all on function public.submit_offer(uuid, bigint, bigint, bigint, bigint, text, text, text, text) from public, anon;
grant execute on function public.submit_offer(uuid, bigint, bigint, bigint, bigint, text, text, text, text) to authenticated;

-- 4. Restore least-privilege Data API grants. A previous live repair granted whole-table
-- privileges to make profile saving work; RLS still protected rows, but clients could attempt
-- protected columns. The client now inserts and updates profiles separately and supplies a
-- stable client UUID for requests, pets and reviews so a lost response can be reconciled
-- without creating duplicates.
revoke insert, update, delete on public.profiles, public.requests, public.offers, public.bookings, public.reviews, public.pets from anon, authenticated;
revoke select on public.profiles from anon, authenticated;
grant select on public.countries, public.cities, public.requests, public.offers, public.reviews to anon, authenticated;
grant select (id, user_id, profile_type, display_name, country_code, city_id, city_name, region, languages,
  experience_years, services, about, minimum_complete, verification_status, created_at, updated_at)
  on public.profiles to authenticated;
grant insert (user_id, profile_type, display_name, country_code, city_id, city_name, region, languages,
  experience_years, services, about, pet_name, pet_type, pet_age_years, pet_weight_kg, pet_temperament)
  on public.profiles to authenticated;
grant update (display_name, country_code, city_id, city_name, region, languages, experience_years, services,
  about, pet_name, pet_type, pet_age_years, pet_weight_kg, pet_temperament)
  on public.profiles to authenticated;
grant delete on public.profiles to authenticated;
grant insert (id, owner_profile_id, owner_user_id, owner_name, pet_id, pet_name, pet_type, service, title, details,
  country_code, city_id, city_name, region, district, location_type, preferred_date, budget_min_ft, budget_max_ft, currency)
  on public.requests to authenticated;
grant update (pet_name, pet_type, service, title, details, city_id, city_name, region, district, location_type,
  preferred_date, budget_min_ft, budget_max_ft)
  on public.requests to authenticated;
grant delete on public.requests to authenticated;
grant insert (request_id, provider_profile_id, provider_user_id, provider_name, profile_type,
  experience_years, base_ft, extras_ft, medicine_ft, travel_ft, currency, available_text, available_at,
  included_text, excluded_text, medicine_or_material, cancellation_terms)
  on public.offers to authenticated;
grant update (base_ft, extras_ft, medicine_ft, travel_ft, available_text, available_at, included_text,
  excluded_text, medicine_or_material, cancellation_terms)
  on public.offers to authenticated;
grant delete on public.offers to authenticated;
grant insert (id, booking_id, reviewer_profile_id, reviewed_profile_id, reviewer_name, provider_name, context, rating, title, body)
  on public.reviews to authenticated;
grant update (context, rating, title, body) on public.reviews to authenticated;
grant delete on public.reviews to authenticated;
grant select on public.pets, public.bookings to authenticated;
grant insert (id, owner_profile_id, owner_user_id, name, pet_type, breed, age_years, weight_kg, temperament, medical_notes)
  on public.pets to authenticated;
grant update (name, pet_type, breed, age_years, weight_kg, temperament, medical_notes) on public.pets to authenticated;
grant delete on public.pets to authenticated;
