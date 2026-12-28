# PawBid database

The portable database is standard PostgreSQL. It does not require Supabase or any hosted vendor.

## One fresh schema

- `schema.sql`: canonical fresh-install schema, final state after 0001 to 0004, including countries, cities, users, sessions, profiles, pets, requests, offers, bookings, reviews, reports, guards and reference seeds.
- For a fresh or reset test database, run `schema.sql` only. Do not stack the migration files.
- Hosted Supabase equivalent: `../docs/schema.sql`, run alone after the reset sequence in `../docs/SUPABASE_SETUP.md`.

## Historical migrations

- `migrations/0001_initial.sql`: countries, cities, users, sessions, profiles, pets, requests and offers.
- `migrations/0002_reviews_bookings.sql`: bookings and reviews.
- `migrations/0003_state_machine.sql`: profile, request, offer, booking and review guards, reports and care instructions.
- `migrations/0004_offer_terms.sql`: required cancellation terms trigger.
- `seeds.sql`: countries and Hungarian launch cities. Also included in `schema.sql`.

Migrations are for upgrading an existing production database. Never edit a migration after it has run on a real database. A new production change adds the next numbered migration and updates `schema.sql` in the same change.

The API migration runner creates `schema_migrations` and records each applied filename once. It remains the production-upgrade path; a database created from `schema.sql` should not then run 0001 to 0004.

## Commands

With Docker Compose, production-upgrade path:

```bash
docker compose run --rm api npm run migrate
docker compose run --rm api npm run seed
```

Fresh own-server database: run `db/schema.sql` once with `psql "$DATABASE_URL" -f db/schema.sql`, then start the API without applying 0001 to 0004.

Do not commit a real `DATABASE_URL`, password or production dump.
