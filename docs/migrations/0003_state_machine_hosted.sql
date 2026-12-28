-- PawBid hosted (Supabase) migration 0003: server-enforced state machine, privacy and moderation.
-- Run once in the Supabase SQL editor (Project > SQL editor > New query > paste > Run).
-- Safe to re-run: every object is created or replaced.
-- Model: the browser keeps only narrow, column-limited privileges. Status changes,
-- accept/confirm/complete/cancel/withdraw and reviews go through the functions below.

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

-- 3. Offers: clients may only submit offers on someone else's open request with a complete provider
--    profile. Status is forced to submitted. Direct updates only touch the price/text of a submitted offer.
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
  if auth.uid() not in (b.owner_user_id, b.provider_user_id) then
    raise exception 'Not your booking' using errcode = '42501';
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
  perform set_config('pawbid.internal', 'on', true);
  insert into public.offers(request_id, provider_profile_id, provider_user_id, provider_name, profile_type,
    experience_years, base_ft, extras_ft, medicine_ft, travel_ft, available_text, included_text, excluded_text, cancellation_terms)
  values (p_request_id, p.id, auth.uid(), p.display_name, p.profile_type, p.experience_years,
    greatest(p_base_ft, 0), greatest(coalesce(p_extras_ft, 0), 0), greatest(coalesce(p_medicine_ft, 0), 0),
    greatest(coalesce(p_travel_ft, 0), 0), p_available_text, p_included_text, p_excluded_text, p_cancellation_terms)
  on conflict (request_id, provider_user_id) do update set
    base_ft = excluded.base_ft, extras_ft = excluded.extras_ft, medicine_ft = excluded.medicine_ft,
    travel_ft = excluded.travel_ft, available_text = excluded.available_text,
    included_text = excluded.included_text, excluded_text = excluded.excluded_text,
    cancellation_terms = excluded.cancellation_terms, updated_at = now()
  where public.offers.status = 'submitted'
  returning * into o;
  if o.id is null then
    raise exception 'This offer was already decided and cannot be changed' using errcode = '23514';
  end if;
  perform set_config('pawbid.internal', 'off', true);
  return o;
end;
$$;

-- 6b. Care instructions on a booking: written by the owner or provider while the booking is active.
alter table public.bookings add column if not exists care_instructions text
  check (care_instructions is null or char_length(care_instructions) <= 2000);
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

-- 7. Moderation: reports on requests, offers, reviews or profiles.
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
alter table public.reports enable row level security;
drop policy if exists reports_insert_own on public.reports;
create policy reports_insert_own on public.reports for insert to authenticated
  with check (auth.uid() = reporter_user_id);
drop policy if exists reports_select_own on public.reports;
create policy reports_select_own on public.reports for select to authenticated
  using (auth.uid() = reporter_user_id);
revoke all on public.reports from anon, authenticated;
grant select, insert on public.reports to authenticated;

-- 8. Privacy: stop exposing every profile column (owner pet details, free text) to anonymous visitors.
--    Public pages read the view below; a signed-in user still sees their own full row through RLS.
create or replace view public.public_profiles
with (security_barrier = true) as
  select id, profile_type, display_name, country_code, city_name, languages, experience_years,
         services, left(coalesce(about, ''), 600) as about, minimum_complete, verification_status,
         created_at, updated_at
  from public.profiles
  where minimum_complete = true;
revoke all on public.public_profiles from anon, authenticated;
grant select on public.public_profiles to anon, authenticated;
drop policy if exists profiles_public_read on public.profiles;
drop policy if exists profiles_select_public on public.profiles;
create policy profiles_select_public on public.profiles for select
  using (minimum_complete = true or auth.uid() = user_id);
-- Column-level privileges: the browser can only write safe profile columns.
revoke insert, update, delete on public.profiles, public.requests, public.offers, public.bookings, public.reviews from anon, authenticated;
revoke select on public.profiles from anon, authenticated;
grant select on public.countries, public.cities, public.requests, public.offers, public.reviews to anon, authenticated;
-- Profiles: signed-in users may read only the safe public columns (plus their own row via RLS).
grant select (id, user_id, profile_type, display_name, country_code, city_id, city_name, languages,
  experience_years, services, about, minimum_complete, verification_status, created_at, updated_at)
  on public.profiles to authenticated;
grant insert (user_id, profile_type, display_name, country_code, city_id, city_name, languages,
  experience_years, services, about, pet_name, pet_type, pet_age_years, pet_weight_kg, pet_temperament)
  on public.profiles to authenticated;
grant update (display_name, country_code, city_id, city_name, languages, experience_years, services,
  about, pet_name, pet_type, pet_age_years, pet_weight_kg, pet_temperament)
  on public.profiles to authenticated;
grant delete on public.profiles to authenticated;
grant insert (owner_profile_id, owner_user_id, owner_name, pet_id, pet_name, pet_type, service, title, details,
  country_code, city_id, city_name, district, location_type, preferred_date, budget_min_ft, budget_max_ft, currency)
  on public.requests to authenticated;
grant update (pet_name, pet_type, service, title, details, city_id, city_name, district, location_type,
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
grant insert (booking_id, reviewer_profile_id, reviewed_profile_id, reviewer_name, provider_name, context, rating, title, body)
  on public.reviews to authenticated;
grant update (context, rating, title, body) on public.reviews to authenticated;
grant delete on public.reviews to authenticated;
grant select on public.pets, public.bookings to authenticated;
grant insert, update, delete on public.pets to authenticated;

-- Execute rights: signed-in users call the RPCs; anonymous visitors cannot.
revoke all on function public.accept_offer(uuid, uuid) from public, anon;
revoke all on function public.confirm_booking(uuid) from public, anon;
revoke all on function public.complete_booking(uuid) from public, anon;
revoke all on function public.cancel_booking(uuid) from public, anon;
revoke all on function public.cancel_request(uuid) from public, anon;
revoke all on function public.withdraw_offer(uuid) from public, anon;
revoke all on function public.submit_offer(uuid, bigint, bigint, bigint, bigint, text, text, text, text) from public, anon;
grant execute on function public.accept_offer(uuid, uuid) to authenticated;
grant execute on function public.confirm_booking(uuid) to authenticated;
grant execute on function public.complete_booking(uuid) to authenticated;
grant execute on function public.cancel_booking(uuid) to authenticated;
grant execute on function public.cancel_request(uuid) to authenticated;
grant execute on function public.withdraw_offer(uuid) to authenticated;
grant execute on function public.submit_offer(uuid, bigint, bigint, bigint, bigint, text, text, text, text) to authenticated;
grant execute on function public.save_care_instructions(uuid, text) to authenticated;
grant execute on function public.my_profile() to authenticated;
