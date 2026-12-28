# PawBid architecture

## Architecture decision: portable first

PawBid must run on Wael own server without vendor lock-in. The primary production architecture is therefore:

- Frontend: dependency-free static HTML, CSS and JavaScript in `index.html` and `assets/`
- API: portable Node.js service in `server/`, one runtime dependency, `pg`
- Database: standard PostgreSQL with versioned SQL migrations in `db/migrations/`
- Seeds: `db/seeds.sql`
- Deployment: Docker Compose with web, API and PostgreSQL services
- Configuration: `.env` on the server, `.env.example` in Git with no secrets
- Operations: Makefile, backup and restore scripts, healthchecks and GitHub Actions CI

The frontend selects a backend in this order:

1. `apiBaseUrl`: Wael own PawBid API. Preferred portable mode.
2. `supabaseUrl` plus publishable client key: optional hosted Supabase mode.
3. Neither configured: clearly labelled demo and local browser fallback.

Supabase is not the only path and must not become a dependency of the portable schema or API. Hosted SQL with `auth.users` and Row Level Security lives separately in `docs/schema.sql`. Portable `db/schema.sql` uses standard PostgreSQL only. Migration files are historical production upgrades.

## Migration path

GitHub Pages plus hosted Supabase can launch quickly. Moving to Wael server later means cloning this repository, starting Docker Compose, importing marketplace data, mapping users, asking users to reset passwords, setting `apiBaseUrl`, verifying the full flow and switching DNS. Full steps are in `docs/DEPLOYMENT.md`.

## Components

- `assets/app.js`: translations, demo data, filters, minimum-profile gates, reviews, local fallback, portable API client and optional Supabase client
- `server/src/logic.mjs`: pure validation, profile gates, scrypt password hashing and JWT signing
- `server/src/server.mjs`: HTTP API, authorization and database transactions
- `server/src/db.mjs`: migration and seed runner
- `db/schema.sql`: canonical fresh portable schema
- `db/migrations/`: append-only production-upgrade history
- `compose.yaml`: web, API, PostgreSQL volume and healthchecks

## Data principles

- Country, city, language, currency and timezone are first-class fields.
- Hungary is launch configuration, not hard-coded business logic.
- Money is stored in minor units with an ISO currency code.
- Offer totals are calculated from stored line items.
- Accepted offers become immutable snapshots.
- Medical details and home addresses have restricted access.
- Reviews require a completed booking.
- Provider credentials have verification status and expiry dates.

## Security requirements

- API authorization for every user-owned record, plus Row Level Security in hosted Supabase mode
- Server-side validation for prices, roles and state transitions
- Rate limits and abuse detection
- Audit log for verification, acceptance, cancellation and moderation
- Encrypted transport and managed secrets
- Backups and restore testing
- GDPR data export and deletion flows
- Arabic, Hungarian and English privacy and terms text reviewed by qualified translators

## State machines

Request:

`draft -> open -> offer_review -> accepted -> scheduled -> completed`

Alternative endings: `cancelled`, `expired`, `disputed`.

Offer:

`draft -> submitted -> accepted | declined | withdrawn | expired`

Booking:

`pending_confirmation -> confirmed -> in_progress -> completed`

Alternative endings: `cancelled_by_owner`, `cancelled_by_provider`, `no_show`, `disputed`.

## City expansion

Each city launch needs:

- local provider supply by service
- local language and currency settings
- emergency veterinary guidance
- legal review for regulated services
- moderation coverage
- quality thresholds before public promotion
