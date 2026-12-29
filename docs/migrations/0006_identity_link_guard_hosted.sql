-- PawBid patch 0006 (hosted Supabase): database-level guard for Google and Apple account linking.
-- Run once in the Supabase SQL Editor AFTER 0005_region_hosted.sql. Idempotent: safe to run twice.
--
-- Supabase Auth (GoTrue) automatically links a verified provider email to an existing account with the
-- same email. PawBid allows that only when the existing account's email is verified too. GoTrue wipes
-- the password and email identity of an unconfirmed account while linking, so this trigger refuses
-- the two cases the app must never auto-link:
--   1. The provider says the email is not verified (identity_data.email_verified is not true).
--   2. The target auth.users row is an unconfirmed email/password account (email_confirmed_at is null
--      and a password is set).
-- New provider-only accounts (no password yet), confirmed password accounts, and a signed-in confirmed
-- user linking a different provider email are all allowed.
-- GoTrue reports a trigger failure as a redirect error (server_error, "Error creating identity");
-- the app maps that to its plain "we could not link this sign-in" message and keeps the existing
-- account untouched. The app's own post-return check remains the friendly first line of defence.
create or replace function public.pawbid_guard_identity_link()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  provider_verified boolean;
  target_confirmed timestamptz;
  target_password text;
begin
  if new.provider is null or new.provider in ('email', 'phone', 'anonymous') then
    return new;
  end if;

  provider_verified := lower(coalesce(new.identity_data->>'email_verified', '')) = 'true';
  if not provider_verified then
    raise exception 'PAWBID_PROVIDER_EMAIL_UNVERIFIED: the provider did not confirm this email address'
      using errcode = 'PT422';
  end if;

  select u.email_confirmed_at, u.encrypted_password
    into target_confirmed, target_password
    from auth.users u
   where u.id = new.user_id;

  if target_confirmed is null and target_password is not null and length(target_password) > 0 then
    raise exception 'PAWBID_EXISTING_EMAIL_UNVERIFIED: the existing account email is not verified yet'
      using errcode = 'PT422';
  end if;

  return new;
end;
$$;

revoke all on function public.pawbid_guard_identity_link() from public, anon, authenticated;
grant execute on function public.pawbid_guard_identity_link() to supabase_auth_admin;

drop trigger if exists pawbid_guard_identity_link on auth.identities;
create trigger pawbid_guard_identity_link
  before insert on auth.identities
  for each row
  execute function public.pawbid_guard_identity_link();
