# Supabase setup for PawBid

Hosted Supabase is optional. The portable own-server path in `SELF_HOSTING.md` is primary. A free Supabase project has been created for hosted mode: ref `iwozmbzwyeccmcjhwrxh`, region `eu-west-1`, URL `https://iwozmbzwyeccmcjhwrxh.supabase.co`. The public publishable client key is already in `assets/config.js`. The one canonical `schema.sql` must be run before real hosted use.

## 1. Open the project

1. Open Supabase project `iwozmbzwyeccmcjhwrxh`.
2. Keep the database password in a password manager. Never commit it.
3. Confirm region `eu-west-1`.

## 2. Create the database from one schema

1. Open **SQL Editor**.
2. Create a new query.
3. Paste the complete contents of [`schema.sql`](schema.sql). This one file is the final state after 0001, 0002, 0003 and 0004.
4. Run it once. Do not run any file in `docs/migrations/` or `supabase_data_api_grants.sql` on a fresh or reset test database.
5. Confirm these tables exist: `countries`, `cities`, `profiles`, `pets`, `requests`, `offers`, `bookings`, `reviews`, `reports`, plus view `public_profiles`.
6. Confirm Row Level Security is enabled on every table.

The schema enforces the minimum profile in the database:

- A request can be inserted only by an authenticated owner whose owner profile has `minimum_complete = true`.
- An offer can be inserted only by an authenticated provider whose provider profile has `minimum_complete = true`.
- Reviews require a completed booking, only booking participants can review, and each participant can review once.
- Offers require cancellation and rescheduling terms of 10 to 300 characters.
- Booking status changes go through RPCs: accept, decline, confirm, complete, cancel, withdraw and care instructions.
- PawBid takes no payment yet. Owner and provider agree payment directly and confirm the total before care starts.
- Public visitors can read published profiles, open requests, submitted offers and published reviews.
- Pets and bookings are private to their participants.

## Test reset from scratch

This is a test project, so do not stack migration files on the hosted database. Reset the public PawBid objects, then run the one canonical schema.

1. In **SQL Editor**, run this reset query once. It deletes PawBid marketplace data in `public`, but does not delete Supabase Auth users:

```sql
begin;
drop view if exists public.public_profiles cascade;
drop function if exists public.accept_offer(uuid, uuid) cascade;
drop function if exists public.confirm_booking(uuid) cascade;
drop function if exists public.complete_booking(uuid) cascade;
drop function if exists public.cancel_booking(uuid) cascade;
drop function if exists public.cancel_request(uuid) cascade;
drop function if exists public.withdraw_offer(uuid) cascade;
drop function if exists public.decline_offer(uuid) cascade;
drop function if exists public.submit_offer(uuid, bigint, bigint, bigint, bigint, text, text, text, text) cascade;
drop function if exists public.save_care_instructions(uuid, text) cascade;
drop function if exists public.my_profile() cascade;
drop table if exists public.reports, public.reviews, public.bookings, public.offers,
  public.requests, public.pets, public.profiles, public.cities, public.countries cascade;
commit;
```

2. Open a new query, paste the complete contents of [`schema.sql`](schema.sql), and run it once.
3. Do not run `docs/migrations/*` or `supabase_data_api_grants.sql` after it. Those are historical production-upgrade records only.
4. Existing Auth users remain and must recreate their PawBid profiles. Delete test Auth users separately in the dashboard only if a completely clean account test is wanted.
5. Confirm tables `countries`, `cities`, `profiles`, `pets`, `requests`, `offers`, `bookings`, `reviews`, `reports`, view `public_profiles`, and RLS enabled on every table.

## 3. Configure authentication

In **Authentication** settings:

1. Enable email and password sign-in.
2. Decide whether email confirmation is required. Keeping confirmation on is recommended.
3. Set the Site URL to the GitHub Pages address:

   `https://wael-aljamal.github.io/pawbid-hungary/`

4. Add the same address to redirect URLs.
5. For local testing, also add `http://localhost:8080/` if needed.
6. Customize confirmation and password-reset emails in English, Hungarian and Arabic before public launch.

## 4. Add public browser configuration

`assets/config.js` already contains the project URL and public publishable client key, with `apiBaseUrl` empty so hosted mode is selected. To move to Wael own server, set `apiBaseUrl` to the portable API URL. The frontend then prefers the portable API.

Never put the service-role key, database password or any secret in GitHub, browser code or chat. The publishable client key is designed for browser use only when Row Level Security is enabled, which the schema does.

## 5. Test the real flow

Use two test accounts, one owner and one provider:

1. Create the owner account and confirm email if required.
2. Sign in.
3. Try to post a request before completing the minimum profile. PawBid must block it and show the checklist.
4. Complete owner type, name, country, city, languages, services, about of at least 30 characters, pet name, pet type, pet age, pet weight and temperament.
5. Post a request and confirm it appears in Supabase `requests`.
6. Sign out and create a provider account.
7. Try to send an offer before completing the provider minimum profile. PawBid must block it.
8. Complete provider type, name, country, city, languages, services, about and experience.
9. Send an offer and confirm base, extras, medicine, travel and generated total in Supabase `offers`.
10. Sign in as the owner and accept the offer.
11. Write a review and confirm it appears in Supabase `reviews` and in the public review section.
12. Test English, Hungarian and Arabic, including Arabic right-to-left layout on a phone.

## 6. Before public launch

- Add privacy policy and terms in English, Hungarian and Arabic.
- Add provider credential verification and moderation.
- Add password reset, account deletion and data export flows.
- Add email notifications for new offers, acceptance and reviews.
- Add abuse reporting and review moderation.
- Review Hungarian veterinary, consumer, tax and animal-welfare requirements with qualified professionals.
- Back up the database and test restoring it.
