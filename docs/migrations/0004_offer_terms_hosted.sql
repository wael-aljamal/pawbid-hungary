-- PawBid patch 0004 (hosted Supabase): required cancellation and rescheduling terms on offers.
-- Run once in the Supabase SQL Editor AFTER 0003_state_machine_hosted.sql, in the same release
-- as the 0004 frontend. Idempotent: safe to run twice. It replaces two functions only
-- (public.pawbid_offers_guard and public.submit_offer), keeps their signatures and grants,
-- and adds no table constraint, so offers created before this patch stay valid and can still
-- be accepted, declined or withdrawn by the RPCs. The frontend labels an old offer without
-- terms "Not stated by the provider" until the provider sends an updated offer.

-- 1. Offers guard: a direct insert or client update must include cancellation terms (10 to 300 characters),
--    stored trimmed. Internal RPC writes (accept, decline, withdraw) set pawbid.internal = on and are not blocked.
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

-- 2. submit_offer: requires p_cancellation_terms and stores it trimmed. Same signature as in 0003,
--    so existing execute/revoke grants still apply.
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
