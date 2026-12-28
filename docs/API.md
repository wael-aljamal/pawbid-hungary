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

## Profiles and pets

- `GET /api/profiles`
- `GET /api/profiles/me`
- `GET /api/profiles/me?type=owner`
- `PUT /api/profiles/me`
- `GET /api/pets`
- `POST /api/pets`
- `DELETE /api/pets/:id`

One user can hold one profile per profile type.

## Requests and offers

- `GET /api/requests`
- `POST /api/requests`
- `GET /api/requests/:id`
- `POST /api/requests/:id/accept` with `offerId`
- `GET /api/offers`
- `GET /api/offers?requestId=:id`
- `POST /api/offers`

Server-side gates:

- Request creation requires a complete minimum owner profile.
- Offer creation requires a complete minimum provider profile.
- Only the request owner can accept an offer.
- Accepting creates or updates the booking snapshot.

## Reviews

- `GET /api/reviews`
- `POST /api/reviews`
- `PATCH /api/reviews/:id`
- `DELETE /api/reviews/:id`

Reviews require a signed-in user, provider name, rating 1 to 5, title and body of at least 20 characters. Only the author can update or delete a review.

## Errors

Errors return JSON:

```json
{"error":"Minimum owner profile is incomplete","completion":{"complete":false,"percent":58,"missing":["petName"]}}
```
