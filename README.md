# PawBid Hungary

PawBid is a Hungary-first, worldwide-ready pet-care marketplace prototype.

Pet owners create an owner and pet profile, post a service request in their city, and compare competing offers from veterinarians, trainers, groomers, breeders, pet sitters and dog walkers. Every offer separates:

- base price
- optional extras
- medicine or materials
- travel
- total price
- experience, availability and included care

The owner chooses based on the complete offer, not a hidden final bill.

## PawBid v2

- English, Hungarian and Arabic interface
- Arabic right-to-left layout
- Seven profile types: owner, veterinarian, trainer, groomer, breeder, pet sitter and dog walker
- Country and city selection, with Hungarian cities ready and custom cities supported
- Marketplace search and filters by country, city, service, pet and budget
- Demo requests clearly marked as demo
- Create a profile, publish a request, send an offer and accept an offer
- Real accounts through the portable PawBid API or hosted Supabase Auth
- Minimum owner profile required before posting a request
- Minimum provider profile required before sending an offer
- Profile completion checklist and progress meter
- Public reviews with 1 to 5 stars, average rating and review form
- Sync for profiles, requests, offers and reviews when a backend is configured
- Clearly labelled demo and local fallback when no backend is configured
- Responsive, accessible static site for GitHub Pages
- Portable Node API and standard PostgreSQL for Wael own server, no vendor lock-in

## Run on Wael own server

Portable mode is the primary long-term path: static web, Node API and standard PostgreSQL in Docker Compose.

```bash
cp .env.example .env
# Edit .env secrets and set apiBaseUrl in assets/config.js
docker compose up --build -d
curl http://localhost:8080/health
```

Open `http://localhost:8000`. Full steps: [Self-hosting](docs/SELF_HOSTING.md).

## Run frontend only

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`. With the current public config it uses hosted Supabase after `docs/schema.sql` has been run. Set `apiBaseUrl` to use Wael own API instead. Clear both backend settings for labelled demo mode.

## Test

```bash
make test
```

- `node tests/validate.mjs`: static checks on the frontend, schemas, migrations and docs.
- `npm --prefix server test`: portable API logic tests, plus the PostgreSQL integration suite when `DATABASE_URL` is set (`DATABASE_URL=postgres://... npm --prefix server test`). It includes the two-account flow: owner request, walker offer from a center account, decline, resubmit, accept, provider confirm, owner complete, both reviews, notifications.
- `bash tests/hosted_e2e_flow.sh`: hosted Supabase two-account flow on a scratch local database loaded with `docs/schema.sql` (needs a local PostgreSQL superuser; `PSQL="psql -U postgres"` to override).

## Repository structure

```text
index.html                 Static frontend
assets/                    CSS, JavaScript and public browser config
server/                    Portable Node API and tests
db/schema.sql              One canonical fresh portable PostgreSQL schema
db/migrations/             Historical production-upgrade migrations
db/seeds.sql               Countries and Hungarian cities
docs/                      Product, architecture, API and operations docs
compose.yaml               Web, API and PostgreSQL for own server
Dockerfile.web             Static web image
Dockerfile.api             API image
scripts/                   Backup, restore and dev scripts
.github/workflows/ci.yml   Tests and Docker build validation
```

## Hosted option

GitHub Pages plus Supabase is supported as an optional hosted mode. The current public Supabase URL and publishable client key are in `assets/config.js`. Run the one canonical `docs/schema.sql` in Supabase before real use. Do not stack hosted migration files on a fresh or reset test database. Never add a service-role key or database password to this repository.

Next production layers are email verification, password reset, provider verification, messaging, notifications, moderation, payments or deposits, and country-specific legal and veterinary rules.

See:

- [Product specification](docs/PRODUCT.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Self-hosting](docs/SELF_HOSTING.md)
- [Database](docs/DATABASE.md)
- [API](docs/API.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Backup and restore](docs/BACKUP_RESTORE.md)
- [Security](docs/SECURITY.md)
- [Supabase setup](docs/SUPABASE_SETUP.md)

## Launch principle

Start in Hungary, city by city. Do not centralise the product around Budapest. The same country, city, language and currency model should support worldwide expansion.
