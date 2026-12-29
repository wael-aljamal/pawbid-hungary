-- PawBid hosted migration 0009: specialist profiles linked to a center or clinic on the same account.
-- Run once in the Supabase SQL Editor on the existing project, after 0008. Idempotent: safe to
-- run again. Fresh projects use docs/schema.sql alone and must not also run this file.
--
-- Matches the live corrected schema: profiles is keyed by (user_id, profile_type), the single
-- pawbid_profiles_guard trigger owns verification_status, minimum_complete and the center link,
-- and public_profiles exposes center_profile_id last. Live profiles has no is_admin,
-- badge_status or is_demo column, so none is referenced or granted here.
-- 1. Link column. A profile can only link to a center or clinic profile of the same account.
alter table public.profiles add column if not exists center_profile_id uuid references public.profiles(id) on delete set null;
create index if not exists profiles_center_idx on public.profiles(center_profile_id);
-- 2. One guard: verification_status is never client-writable, minimum_complete is computed,
--    owner and center profiles stay unlinked, and a specialist profile may link only to a
--    center profile with the same user_id.
create or replace function public.pawbid_profiles_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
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
      select 1 from public.profiles c
      where c.id = new.center_profile_id and c.user_id = new.user_id and c.profile_type = 'center'
    ) then
      raise exception 'A specialist profile can only link to a center or clinic profile on the same account' using errcode = '23514';
    end if;
  end if;
  new.minimum_complete := public.pawbid_profile_complete(new);
  return new;
end;
$$;
revoke all on function public.pawbid_profiles_guard() from public, anon, authenticated;
drop trigger if exists profiles_center_guard on public.profiles;
drop function if exists public.pawbid_profiles_center_guard();
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before insert or update on public.profiles
  for each row execute function public.pawbid_profiles_guard();
-- 3. Column grants: the signed-in owner of the profile writes the link; direct table SELECT
--    stays revoked apart from the safe columns granted in 0007. Signed-in reads of the full
--    row go through my_profiles().
revoke select (center_profile_id), insert (center_profile_id), update (center_profile_id)
  on public.profiles from public, anon;
grant select (center_profile_id) on public.profiles to authenticated;
grant insert (center_profile_id) on public.profiles to authenticated;
grant update (center_profile_id) on public.profiles to authenticated;
-- 4. Public directory view keeps its safe columns, with center_profile_id last, as live.
drop view if exists public.public_profiles;
create view public.public_profiles
with (security_barrier = true) as
  select id, profile_type, display_name, country_code, city_name, region, languages, experience_years,
         services, left(coalesce(about, ''), 600) as about, minimum_complete, verification_status,
         created_at, updated_at, center_profile_id
  from public.profiles
  where minimum_complete = true;
revoke all on public.public_profiles from anon, authenticated;
grant select on public.public_profiles to anon, authenticated;
