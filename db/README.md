# PawBid database

The portable database is standard PostgreSQL. It does not require Supabase or any hosted vendor.

## Structure

- `migrations/0001_initial.sql`: countries, cities, users, sessions, profiles, pets, requests and offers.
- `migrations/0002_reviews_bookings.sql`: bookings and reviews.
- `seeds.sql`: countries and Hungarian launch cities. Safe to run repeatedly.

## Migration rules

1. Never edit a migration after it has run on a real database.
2. Add the next numbered file, for example `0003_messages.sql`.
3. Keep migrations standard PostgreSQL where practical.
4. Test every migration on a copy of production data before deployment.
5. Back up before every production migration.

The API migration runner creates `schema_migrations` and records each applied filename once.

## Commands

With Docker Compose:

```bash
docker compose run --rm api npm run migrate
docker compose run --rm api npm run seed
```

With a local PostgreSQL connection string:

```bash
DATABASE_URL=postgres://pawbid:change-me@localhost:5432/pawbid npm --prefix server run migrate
DATABASE_URL=postgres://pawbid:change-me@localhost:5432/pawbid npm --prefix server run seed
```

Do not commit a real `DATABASE_URL`, password or production dump.
