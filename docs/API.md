# PawBid portable API

Base URL in local Docker: `http://localhost:8080`

All request and response bodies are JSON. Authenticated requests use:

```http
Authorization: Bearer <token>
```

## Health

- `GET /health`

## Authentication

- `POST /api/auth/register` with `email`, `password`
- `POST /api/auth/login` with `email`, `password`
- `POST /api/auth/logout`
- `GET /api/auth/me`

Passwords need at least 10 characters and are hashed with Node crypto scrypt. Login returns a signed HS256 JWT. The API also stores a hashed session record so logout revokes the token.
`GET /api/auth/me` returns the user as `{id, email, emailVerified}`. The portable API has no Google or Apple provider, and `emailVerified` is false because no portable email confirmation flow sets `users.email_verified_at` yet. Account linking rules in short: `canAutoLinkAccount({existingVerified, providerVerified, sameEmail})` is true only when the same email is verified on both sides; the portable API never auto-links, and a different email is always a separate account. Google and Apple sign-in with verified-email linking is hosted Supabase Auth only; see `docs/SUPABASE_SETUP.md` section 3d.

## Profiles and pets

- `GET /api/profiles`
- `GET /api/profiles/me`
- `GET /api/profiles/me?type=owner`
- `PUT /api/profiles/me` (accepts optional `region`, the county or region; up to 120 characters, and optional `centerId` for a specialist profile, which must be a center or clinic profile of the same account)
- `GET /api/pets`
- `POST /api/pets`
- `DELETE /api/pets/:id`

One user can hold one profile per profile type.
`GET /api/profiles` is the public directory: it lists only profiles with `minimumComplete: true` and never includes owner pet details (pet name, type, age, weight, temperament) or more than 600 characters of `about`. `GET /api/profiles/me` returns the signed-in user's own full profiles, including pet details.

- `GET /api/notifications` (the signed-in user's in-app notifications for open requests matching their specialist profiles)
- `POST /api/notifications/read` (marks the signed-in user's notifications read)
## Requests and offers

- `GET /api/requests`
- `POST /api/requests` (accepts optional `region`, the county or region; up to 120 characters)
- `GET /api/requests/:id`
- `POST /api/requests/:id/accept` with `offerId`
- `GET /api/offers`
- `GET /api/offers?requestId=:id`
- `POST /api/offers`

Server-side gates:

- Request creation requires a complete minimum owner profile.
- Offer creation requires a complete minimum provider profile.
- Every offer must include `cancellation` (cancellation and rescheduling terms, 10 to 300 characters after trimming). Without it `POST /api/offers` returns 400. The field is stored in `offers.cancellation_terms` and returned as `cancellation` on every offer.
- Only the request owner can accept an offer.
- Accepting requires an open request and a submitted offer from another user; it runs in one transaction, declines the other submitted offers and creates a booking in `pending_confirmation` (unique per request and offer).
- Offers can be submitted or updated only while the request is open and the offer is still `submitted`; an accepted or declined offer is never reset by an upsert.
- `POST /api/offers/:id/withdraw` withdraws the provider's own submitted offer.
- `POST /api/requests/:id/cancel` cancels the owner's own open request and declines its submitted offers.
- `POST /api/bookings/:id/confirm` (provider), `/complete` (owner, confirmed bookings only, also completes the request) and `/cancel` (participant, active bookings only).
- `POST /api/offers/:id/decline` (request owner, open request, submitted offer) declines one offer. Pets: `GET/POST /api/pets`, `DELETE /api/pets/:id`, used by the dashboard My pets card.
- Only the provider can confirm a booking; the owner or anyone else gets 403. Completing a booking also sets the request to `completed`. `GET /api/requests` lists open, accepted, scheduled and completed requests.
- `POST /api/bookings/:id/care` saves care instructions (participant, active booking, up to 2000 characters).

## Reviews

- `GET /api/reviews`
- `POST /api/reviews`
- `PATCH /api/reviews/:id`
- `DELETE /api/reviews/:id`

Reviews require a signed-in user, a `bookingId` of a completed booking the user took part in, rating 1 to 5, title and body of at least 20 characters. `provider_name`, `reviewer_name` and `request_id` are copied from the booking, offer, request and the reviewer's profile on the server, never from the request body. When the owner reviews, `providerName` is the provider's offer name; when the provider reviews the owner, `providerName` is the owner's request name. Each review also returns `reviewerUserId`. One review per booking per reviewer. Only the author can update or delete a review, and `PATCH /api/reviews/:id` only needs `context`, `rating`, `title` and `body`.
## Moderation
- `POST /api/reports` with `targetType` (`request`, `offer`, `review`, `profile`), `targetId` and `reason` (5 to 1000 characters). Signed-in users only.
## Errors and limits
- Invalid or oversized JSON bodies return 400 or 413.
- Missing rows return 404, state conflicts (already accepted, not open, not completed) return 409, and forbidden actions return 403.
- Fixed-window rate limits protect register (10 per hour per IP) and login (20 per 15 minutes per IP); excess returns 429.

## Errors

Errors return JSON:

```json
{"error":"Minimum owner profile is incomplete","completion":{"complete":false,"percent":58,"missing":["petName"]}}
```
