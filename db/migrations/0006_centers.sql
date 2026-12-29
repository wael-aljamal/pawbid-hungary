-- PawBid portable 0006: center or clinic role profiles, specialist profiles linked to a center
-- on the same account, and in-app notifications for matching provider profiles.
-- Idempotent: safe to run twice. Fresh own-server databases use db/schema.sql alone.
-- 1. The center profile type is already allowed by 0001 on fresh installs; older databases get it here.
alter table profiles drop constraint if exists profiles_profile_type_check;
alter table profiles add constraint profiles_profile_type_check
  check (profile_type in ('owner','vet','trainer','groomer','breeder','sitter','walker','center'));
alter table offers drop constraint if exists offers_profile_type_check;
alter table offers add constraint offers_profile_type_check
  check (profile_type in ('vet','trainer','groomer','breeder','sitter','walker','center'));
-- 2. The link column and index on databases created before 0006. Fresh installs get it from db/schema.sql.
alter table profiles add column if not exists center_profile_id uuid references profiles(id) on delete set null;
create index if not exists profiles_center_idx on profiles(center_profile_id);
-- 3. One guard: verification_status, minimum_complete and the center link. A specialist
--    profile may link only to a center profile with the same user_id; owner/center stay unlinked.
create or replace function pawbid_profiles_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    new.verification_status := 'unverified';
  else
    new.verification_status := old.verification_status;
  end if;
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
  new.minimum_complete := pawbid_profile_complete(new);
  return new;
end;
$$;
drop trigger if exists profiles_center_guard on profiles;
drop function if exists pawbid_profiles_center_guard();
drop trigger if exists profiles_guard on profiles;
create trigger profiles_guard before insert or update on profiles for each row execute function pawbid_profiles_guard();
-- 4. In-app notifications, one per matching provider profile per request.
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
