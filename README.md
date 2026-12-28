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

## Current prototype

- English, Hungarian and Arabic interface
- Arabic right-to-left layout
- Seven profile types: owner, veterinarian, trainer, groomer, breeder, pet sitter and dog walker
- Country and city selection, with Hungarian cities ready and custom cities supported
- Marketplace search and filters by country, city, service, pet and budget
- Demo requests clearly marked as demo
- Create a profile, publish a request, send an offer and accept an offer
- Local browser storage for prototype data
- Responsive, accessible static site for GitHub Pages
- No password, payment or personal account data collected

## Run locally

Open `index.html` directly, or serve the folder:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

## Test

```bash
node tests/validate.mjs
```

## Production direction

The static prototype proves the marketplace flow. Production needs authenticated accounts, a database, provider verification, messaging, notifications, reviews, moderation, payments or deposits, and country-specific legal and veterinary rules.

See:

- [Product specification](docs/PRODUCT.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Database schema draft](docs/schema.sql)

## Launch principle

Start in Hungary, city by city. Do not centralise the product around Budapest. The same country, city, language and currency model should support worldwide expansion.
