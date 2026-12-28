# PawBid product specification

## Problem

Pet owners often do not know the real price before care begins. Home-visit and specialist services can be expensive, and the final amount may change because medicine, extras or travel were not explained clearly.

Existing providers sell their own service. PawBid reverses the flow: the owner posts the need, and local professionals compete with complete offers.

## Launch market

- Hungary first
- Budapest and every Hungarian city
- English, Hungarian and Arabic
- Hungarian forint at launch
- Country and city architecture ready for worldwide expansion

## Profile types

1. Pet owner
2. Veterinarian
3. Trainer
4. Groomer
5. Breeder
6. Pet sitter
7. Dog walker

A person may later hold more than one role, for example owner and trainer, but each public profile must show the active role clearly.

## Core flow

1. Owner creates a real account.
2. Owner completes the minimum profile: owner type, display name, country, city, languages, services, about of at least 30 characters, pet name, pet type, pet age, pet weight and temperament.
3. Owner selects country, city and district.
4. Owner posts service, pet details, timing, location preference and budget range.
5. Matching professionals in or near the city receive the request.
6. Professionals submit competing offers.
7. Owner compares total price, included care, medicine or materials, extras, travel, experience, reviews and availability.
8. Owner accepts one offer.
9. Both sides confirm care instructions, cancellation terms and meeting details.
10. After completion, both sides can review each other.

## Minimum profile gate

No request can be posted until the owner minimum profile is complete. No offer can be sent until the provider minimum profile is complete: provider type, display name, country, city, languages, services, about of at least 30 characters and experience years. The interface shows a checklist and progress meter. The portable API enforces the same gate server-side, and hosted Supabase Row Level Security enforces it in that mode.

## Reviews

Users can write a 1 to 5 star review with a title, body, provider and request or service context. The marketplace shows individual reviews and the average rating. Demo reviews are labelled. Real reviews require a real account when a backend is configured and sync to the database.

## Offer quality rules

Every offer must show:

- base price
- optional extras, individually explained
- medicine or material type and price where relevant
- travel price
- total price
- available date and time
- what is included
- what is not included
- cancellation and rescheduling terms
- provider experience and verification status

No provider may advertise a low base price and hide mandatory costs later.

## Services

- vaccination
- examination
- dental care
- grooming
- training
- pet sitting
- dog walking
- boarding
- breeding advice
- pet transport
- other care

Emergency symptoms must be directed to urgent veterinary care, not marketplace bidding.

## Trust and safety

- identity verification
- professional credential verification for veterinarians and regulated services
- city and service-area accuracy
- reviews only after completed bookings
- report and moderation tools
- clear animal-welfare rules
- no sale of animals without country-specific legal review and responsible-breeding checks
- privacy controls for home address and pet medical information

## Revenue options to test

- small booking fee shown before acceptance
- provider subscription after marketplace liquidity exists
- featured placement that never hides total price or reviews
- optional insurance or payment protection partner

Do not charge owners to post a request during launch. Liquidity and trust come first.

## Success measures

- requests receiving at least three quality offers
- time to first offer
- accepted-offer rate
- completed-booking rate
- repeat owner rate
- provider response and completion rate
- price-change complaints
- city-level supply and demand balance
