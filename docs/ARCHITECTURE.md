# PawBid architecture

## Current prototype

The repository currently contains a dependency-free static web app:

- `index.html` for semantic structure
- `assets/styles.css` for responsive design and RTL support
- `assets/app.js` for translations, demo data, filters, local profiles, requests and offers
- GitHub Pages for hosting

Prototype data is stored in `localStorage`. Demo requests are labelled. No account, password or payment data is collected.

## Production architecture

Recommended first production stack:

- Frontend: the current static app, later migrated only if complexity requires it
- Authentication and database: Supabase Auth and Postgres, or an equivalent managed Postgres provider
- File storage: private object storage for pet photos and credential documents
- Notifications: email first, then push and optional SMS
- Payments: a regulated payment provider only after legal and tax review
- Admin: moderation, verification, dispute and city-launch tools
- Analytics: privacy-respecting product analytics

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

- Row-level security for every user-owned record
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
