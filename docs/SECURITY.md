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
