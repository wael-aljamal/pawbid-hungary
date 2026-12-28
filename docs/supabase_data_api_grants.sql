-- Hosted Data API privileges for Supabase. Portable PostgreSQL does not need
-- anon/authenticated roles; run this only where those roles exist.
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    grant select on public.countries, public.cities, public.profiles, public.requests, public.offers, public.reviews to anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant select on public.countries, public.cities, public.profiles, public.requests, public.offers, public.reviews, public.pets, public.bookings to authenticated;
    grant insert, update, delete on public.profiles, public.pets, public.requests, public.offers, public.bookings, public.reviews to authenticated;
  end if;
end $$;
