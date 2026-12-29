-- PawBid hosted migration 0008: multi-role center accounts and specialist notifications.
-- Run once in the Supabase SQL Editor on the existing test project. Fresh projects use
-- docs/schema.sql alone and must not also run this file.
--
-- One account may hold many profiles (owner, center, vet, walker, ...), each completed
-- separately. A center covers every specialist service. Notifications are separate from
-- browsing filters: when a request is posted, every complete provider profile whose role
-- serves that service in that country and city or county gets an in-app notification.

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
