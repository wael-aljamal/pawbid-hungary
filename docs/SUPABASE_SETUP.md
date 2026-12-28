# Supabase setup for PawBid

Hosted Supabase is optional. The portable own-server path in `SELF_HOSTING.md` is primary. A free Supabase project has been created for hosted mode: ref `iwozmbzwyeccmcjhwrxh`, region `eu-west-1`, URL `https://iwozmbzwyeccmcjhwrxh.supabase.co`. The public publishable client key is already in `assets/config.js`. SQL still must be run before real hosted use.

## 1. Open the project

1. Open Supabase project `iwozmbzwyeccmcjhwrxh`.
2. Keep the database password in a password manager. Never commit it.
3. Confirm region `eu-west-1`.

## 2. Create tables and security policies

1. Open **SQL Editor**.
2. Create a new query.
3. Paste the complete contents of [`schema.sql`](schema.sql).
4. Run it once.
5. Confirm these tables exist: `countries`, `cities`, `profiles`, `pets`, `requests`, `offers`, `bookings`, `reviews`.
6. Confirm Row Level Security is enabled on every table.

The schema enforces the minimum profile in the database:

- A request can be inserted only by an authenticated owner whose owner profile has `minimum_complete = true`.
- An offer can be inserted only by an authenticated provider whose provider profile has `minimum_complete = true`.
- Reviews can be inserted, updated and deleted only by their author.
- Public visitors can read published profiles, open requests, submitted offers and published reviews.
- Pets and bookings are private to their participants.

## 2b. Apply patch 0003 (required)
Patch 0004 adds one more file for the same SQL Editor: after `0003_state_machine_hosted.sql`, run [`migrations/0004_offer_terms_hosted.sql`](migrations/0004_offer_terms_hosted.sql). It makes cancellation and rescheduling terms required on offers (10 to 300 characters).
After `schema.sql`, open a new query in **SQL Editor**, paste the complete contents of [`migrations/0003_state_machine_hosted.sql`](migrations/0003_state_machine_hosted.sql) and run it once. It adds the booking and review state machine, server-computed profile flags, the `public_profiles` view, column-level grants, the `reports` table and the booking RPCs. It replaces `supabase_data_api_grants.sql`. The frontend needs it for accept, confirm, complete, cancel, withdraw, care instructions and reviews.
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
