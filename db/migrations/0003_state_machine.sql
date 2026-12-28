-- PawBid portable PostgreSQL migration 0003: server-enforced state machine
-- Standard PostgreSQL only. The API is the only writer in portable mode; these
-- triggers are defence in depth so the rules also hold if another client writes.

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
create unique index if not exists reviews_one_per_booking_reviewer on reviews(booking_id, reviewer_user_id) where booking_id is not null;
-- 6. Moderation reports (written only through the API; one open report per user and target).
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
-- 7. Care instructions shared by owner and provider on a booking.
alter table bookings add column if not exists care_instructions text check (care_instructions is null or char_length(care_instructions) <= 2000);
