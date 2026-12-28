# PawBid security

## Secrets

- Never commit `.env`, database passwords, JWT secrets, service-role keys or production dumps.
- `assets/config.js` may contain only public browser configuration: own API URL or Supabase publishable client key.
- Rotate `JWT_SECRET` if exposed. Existing sessions become invalid.
- Rotate the database password if exposed and update `.env`.

## Authentication

- Portable API passwords use Node crypto scrypt with random salt.
- JWTs use HS256 and expire after 7 days.
- Session token hashes are stored server-side for revocation.
- Hosted mode uses Supabase Auth and Row Level Security.

## Authorization

- Request creation requires a complete owner profile on the server.
- Offer creation requires a complete provider profile on the server.
- Only request owners can accept offers.
- Only review authors can update or delete reviews.
- PostgreSQL must not be exposed publicly in self-hosted mode.

## Production checklist

- HTTPS everywhere
- Exact CORS origins, no wildcard in production
- Strong unique database password and JWT secret
- Daily encrypted backups outside the server
- Restore test monthly
- Docker and operating system updates
- Rate limiting at reverse proxy for auth endpoints
- Email verification and password reset before public launch
- Moderation, report and account deletion flows before public launch
- GDPR privacy text, terms, data export and deletion process reviewed for Hungary and EU
- Provider credential verification before claiming verified status

## Reporting

Do not publish security reports with user data or secrets. Contact Wael privately through the repository owner channel.

## Patch 0003: state machine and honesty rules
Applied in portable mode by `db/migrations/0003_state_machine.sql` and in hosted Supabase mode by `docs/migrations/0003_state_machine_hosted.sql` (run once in the Supabase SQL Editor after `schema.sql`; it supersedes `supabase_data_api_grants.sql`).
- Bookings are created only by accepting a submitted offer on an open request that is not the provider's own. Accepting declines the other offers in the same transaction.
- The portable API runs accept in a transaction with explicit status checks. Hosted mode uses the `accept_offer`, `confirm_booking`, `complete_booking`, `cancel_booking`, `cancel_request`, `withdraw_offer`, `submit_offer`, `save_care_instructions` and `my_profile` RPCs.
- `profiles.minimum_complete` and `profiles.verification_status` are server-computed. Self-verification is rejected; an owner profile completes when the required fields are present.
- `requests.status`, `accepted_offer_id`, `offers.status`, booking rows and review status are not client-writable. Column-level grants restrict direct writes to safe columns, and triggers force the protected columns back.
- Reviews require a completed booking and one of its two participants, one review per booking per reviewer. `reviewer_user_id`, `request_id`, `provider_name` and `reviewer_name` are forced by the trigger.
- Anonymous visitors read public profiles through the `public_profiles` view (no pet details or private free text). Signed-in users read only safe public profile columns directly and their own full row through `my_profile()`. Anonymous visitors cannot read `profiles` directly.
- Reports on requests, offers, reviews or profiles are stored in `reports` with insert-own and select-own policies.
- Portable API: JSON body errors return 400/413, rate limits apply to register and login, state conflicts return 409 and missing rows 404.
- Account lifecycle: password reset, resend confirmation, `emailRedirectTo` set to the live site, minimum password length 10 everywhere. Email confirmation stays on. Rate limiting plan: API has built-in fixed-window limits; hosted relies on Supabase Auth limits plus a reverse proxy for the self-hosted API.
- Patch 0004: offers must carry cancellation and rescheduling terms (10 to 300 characters). Enforced by `validateOffer` in the portable API, by the `offers_terms_guard` trigger in the portable migration, and by `pawbid_offers_guard` plus the `submit_offer` RPC in the hosted migration.
- No verification of identity, credentials or reviews exists yet. The public copy claims only what the product does: experience, services and service area shown on profiles, reviews only after a completed booking, and payment agreed directly between owner and provider because PawBid does not take payment.
