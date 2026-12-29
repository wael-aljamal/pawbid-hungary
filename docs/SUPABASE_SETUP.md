# Supabase setup for PawBid

Hosted Supabase is optional. The portable own-server path in `SELF_HOSTING.md` is primary. A free Supabase project has been created for hosted mode: ref `iwozmbzwyeccmcjhwrxh`, region `eu-west-1`, URL `https://iwozmbzwyeccmcjhwrxh.supabase.co`. The public publishable client key is already in `assets/config.js`. The one canonical `schema.sql` must be run before real hosted use.

## 1. Open the project

1. Open Supabase project `iwozmbzwyeccmcjhwrxh`.
2. Keep the database password in a password manager. Never commit it.
3. Confirm region `eu-west-1`.

## 2. Create the database from one schema

1. Open **SQL Editor**.
2. Create a new query.
3. Paste the complete contents of [`schema.sql`](schema.sql). This one file is the final state after 0001, 0002, 0003, 0004 and 0005.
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
drop function if exists public.my_profiles() cascade;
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

## 3b. Upgrade an existing database with region data (0005)

If the hosted database already holds real data and you are not resetting it, run [`migrations/0005_region_hosted.sql`](migrations/0005_region_hosted.sql) once in the SQL Editor after 0004. It is safe to run again. It adds `region` to `profiles`, `requests` and `public_profiles`, adds `region`, `latitude` and `longitude` to `cities`, fills all 19 Hungarian counties and Budapest for the 48 seeded Hungarian cities, and keeps every existing request and profile working. Existing Hungarian requests without a county are matched by their city's county in the app.

## 3c. Sign in with Google and Apple

The sign-in dialog shows **Continue with Google** and **Continue with Apple** in hosted mode. The browser asks Supabase `GET /auth/v1/settings` which providers are enabled. While a provider is off, the button stays visible, the dialog says plainly that it is not enabled yet, and a click shows the same honest message. Nothing pretends to succeed. Email and password sign-in stays available either way.

### Supabase URL configuration (both providers)

1. Open **Authentication > URL Configuration**.
2. Site URL: `https://wael-aljamal.github.io/pawbid-hungary/`
3. Redirect URLs: add `https://wael-aljamal.github.io/pawbid-hungary/**`
4. For local testing also add `http://localhost:8010/**` (or the local port you use).
5. The app always sends `redirectTo` the live site root, so an allowed redirect brings the visitor back signed in to `https://wael-aljamal.github.io/pawbid-hungary/`.

### Google (Google Cloud Console)

1. Open https://console.cloud.google.com and create or pick a project for PawBid.
2. **APIs and Services > OAuth consent screen**: choose External, set app name PawBid, support email, developer email. Add scopes `openid`, `email`, `profile`. Publish the app (Testing mode limits sign-in to listed test users).
3. **APIs and Services > Credentials > Create credentials > OAuth client ID > Web application**.
4. Authorized JavaScript origins: `https://wael-aljamal.github.io` and, for local testing, `http://localhost:8010`.
5. Authorized redirect URIs: `https://iwozmbzwyeccmcjhwrxh.supabase.co/auth/v1/callback`
6. Create it and keep the Client ID and Client Secret private.
7. In Supabase: **Authentication > Providers > Google**, switch it on, paste the Client ID and Client Secret, save. Do not put the secret in GitHub, browser code or this chat.

### Apple (Apple Developer, paid account)

1. Open https://developer.apple.com/account and note the **Team ID** (10 characters, top right).
2. **Certificates, Identifiers & Profiles > Identifiers**: create an App ID (for example `hu.pawbid.app`) and enable Sign in with Apple for it. A native app ID is only needed for a future iPhone app; for web sign-in the Services ID below is what matters.
3. Still under Identifiers, click **+** and choose **Services IDs**. Use for example `hu.pawbid.web`, enable Sign in with Apple, then **Configure**.
4. In Configure: Domains and Subdomains `iwozmbzwyeccmcjhwrxh.supabase.co`, Return URLs `https://iwozmbzwyeccmcjhwrxh.supabase.co/auth/v1/callback`. Save.
5. **Keys > +**: create a key with Sign in with Apple enabled, download the `AuthKey_XXXXXXXXXX.p8` file once and note the Key ID. Keep the file private.
6. In Supabase: **Authentication > Providers > Apple**, switch it on. Client IDs: the Services ID, for example `hu.pawbid.web`. Team ID: from step 1. Key ID: from step 5. Private Key: the contents of the `.p8` file. Save.
7. Apple's web sign-in secret is generated from that key and expires every 6 months. Set a reminder to rotate it in Supabase (the provider page has a Generate secret tool) or sign-in fails after it expires.
8. Apple only sends the user's name on the first sign-in and Supabase does not receive it from Apple's identity token. PawBid therefore asks for a display name in the profile dialog after the first Apple sign-in, prefilled from the email when no name is available.

### What the visitor sees after a provider is enabled

1. Click **Continue with Google** or **Continue with Apple** on sign in or create account.
2. Supabase redirects to the provider, then back to `https://wael-aljamal.github.io/pawbid-hungary/` with a session.
3. PawBid loads the existing profile for that account, or opens the profile dialog prefilled with the provider name (or email prefix for Apple) and the detected country so the visitor completes county, city and pet details.
4. If the visitor cancels at the provider, the app says sign-in was cancelled and keeps email sign-in available.

Never ask for or paste Client Secret, Apple private key or any provider secret in the group chat. They go only into the Supabase provider form.

## 3d. Account linking and sign-in methods
These settings keep one PawBid account per person, with no duplicate profile, pet, request or offer history.
1. **Confirm email stays ON.** In **Authentication > Sign In / Providers > Email**, keep Confirm email enabled and never turn on auto-confirm for the live project. The app relies on the difference between a verified and an unverified email.
2. **Allow manual linking.** In **Authentication > Sign In / Providers**, switch on Allow manual linking. This lets a signed-in visitor connect Google or Apple from the Sign-in methods card on the dashboard. While it is off, the link button shows a plain "not enabled yet" note and no account changes.
3. **Verified email, same address.** When the visitor signs in with Google or Apple and the provider confirms that email, Supabase Auth links the provider identity to the existing email account with the same address. The visitor lands in the same account: same user id, same profiles, pets, requests, offers, bookings and reviews. PawBid writes nothing new and shows no profile dialog.
4. **Unverified existing account.** Supabase Auth's automatic link also covers an existing account whose own email was never confirmed, and during that link it removes the password and the email identity. PawBid does not allow that: after the return, the app detects the unverified existing account, signs that session out at once without writing anything, and tells the visitor in their language to sign in with the password first or confirm the email and then link Google or Apple from Sign-in methods. Nothing is merged, no profile is created.
5. **Unverified provider email.** If the provider does not confirm the email, Supabase returns `provider_email_needs_verification` or an error, and the app signs out, writes nothing and explains that the provider did not confirm that email address. The visitor should confirm it with Google or Apple, or use email and password.
6. **Different email.** A Google or Apple sign-in with a different verified email is a separate account by default. A visitor who wants both in one account signs in with email and password first, opens Sign-in methods on the dashboard and links Google or Apple there; this is the only path that links a different-email provider, and it requires a signed-in session. Apple's Hide My Email addresses (`@privaterelay.appleid.com`) are verified but different, so they start as a separate account unless linked from a signed-in session.
7. **Provider email later changes.** The provider identity is matched by its subject id, not by email, so a changed Gmail or Apple email does not create a second account.
8. **Database guard (0006).** Run [`migrations/0006_identity_link_guard_hosted.sql`](migrations/0006_identity_link_guard_hosted.sql) once in the SQL Editor after 0005. It is safe to run again. The trigger on `auth.identities` refuses, at the database, an identity whose provider email is not verified and an automatic link onto an unconfirmed password account. GoTrue reports that refusal as a generic "Error creating identity" redirect, which the app shows as its plain "could not link this sign-in" message; the app's own check in step 4 stays the friendly first line.
9. **Optional hardening.** If your Supabase project offers `GOTRUE_EXPERIMENTAL_REJECT_UNVERIFIED_EMAIL_IN_USE_ENABLED`, turning it on makes an unverified provider email that matches an existing account fail earlier with `email_exists` instead of creating an empty account. The app already handles both.
10. **Self-hosted API.** The portable API (`server/`) has email and password only, no Google or Apple provider, and every portable user has `users.email_verified_at` empty (unverified). Auto-linking never applies there, and a different email is always a separate account. See `docs/API.md`.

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


## 3g. Existing project upgrade 0009
Run `docs/migrations/0009_center_links_hosted.sql` once in the SQL Editor on the existing project, after 0008. It adds `profiles.center_profile_id`, so a specialist profile (vet, trainer, groomer, breeder, sitter, walker) can link to the center or clinic profile of the same account. A trigger refuses a link to another account or to a non-center profile, and refuses a center profile pointing at anything. The public profile view and column grants include the new link. The script is idempotent and can be run again safely. Fresh projects run `docs/schema.sql` alone instead.
## 3f. Existing project upgrade 0008

Run `docs/migrations/0008_multi_role_center_notifications_hosted.sql` once in the SQL Editor on the existing project, after 0007. It allows the center profile type, adds in-app notifications for specialist profiles matching a new request by role, service, country and city or county, and adds `submit_offer_as` so a center account offers from its chosen vet, walker or other role profile. Fresh projects run `docs/schema.sql` alone instead. Email notifications still need a mail service choice.

## 3e. Existing project upgrade 0007

Run `docs/migrations/0007_dual_profiles_reliable_writes_hosted.sql` once in the SQL Editor on the existing project, after 0005 and 0006. It enables owner plus provider profiles on one account, decided-offer visibility for the two participants, offer resubmission after decline or withdrawal, reconciled client-UUID writes, and least-privilege column grants. Fresh projects run `docs/schema.sql` alone instead.
