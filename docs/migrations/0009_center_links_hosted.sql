-- PawBid hosted migration 0009: specialist profiles linked to a center or clinic on the same account.
-- Run once in the Supabase SQL Editor on the existing project, after 0008. Idempotent: safe to
-- run again. Fresh projects use docs/schema.sql alone and must not also run this file.
--
-- One account can hold a center or clinic profile and specialist profiles (veterinarian, walker,
-- groomer and so on). Each specialist profile may choose the center profile of the same account
-- it belongs to. Every role profile stays a separate row, completed and priced on its own.
-- No table, column or function signature from 0008 is renamed or removed.
-- 1. Link column. A profile can only link to a center or clinic profile of the same account.
alter table public.profiles add column if not exists center_profile_id uuid references public.profiles(id) on delete set null;
create index if not exists profiles_center_idx on public.profiles(center_profile_id);
create or replace function public.pawbid_profiles_center_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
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
  return new;
end;
$$;
revoke all on function public.pawbid_profiles_center_guard() from public, anon, authenticated;
drop trigger if exists profiles_center_guard on public.profiles;
create trigger profiles_center_guard before insert or update on public.profiles
  for each row execute function public.pawbid_profiles_center_guard();
-- 2. Column grants: the signed-in owner of the profile writes the link; direct table SELECT
--    stays revoked (0007). Signed-in reads go through my_profiles(), which returns the full row.
grant select (center_profile_id) on public.profiles to authenticated;
grant insert (center_profile_id) on public.profiles to authenticated;
grant update (center_profile_id) on public.profiles to authenticated;
-- 3. Public directory view keeps its safe columns and adds the center link for specialist profiles.
drop view if exists public.public_profiles;
create view public.public_profiles
with (security_barrier = true) as
  select id, profile_type, display_name, country_code, city_name, region, languages, experience_years,
         services, left(coalesce(about, ''), 600) as about, minimum_complete, verification_status,
         center_profile_id, created_at, updated_at
  from public.profiles
  where minimum_complete = true;
revoke all on public.public_profiles from anon, authenticated;
grant select on public.public_profiles to anon, authenticated;
