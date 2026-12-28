# PawBid deployment options

## Option 1: Wael's own server, preferred portable path

Use Docker Compose:

- `web`: Nginx static frontend
- `api`: Node PawBid API
- `db`: PostgreSQL with named volume `pawbid-postgres`

Follow `docs/SELF_HOSTING.md`.

## Option 2: GitHub Pages plus hosted Supabase

Current hosted configuration:

- Frontend: GitHub Pages
- Database and Auth: Supabase project `iwozmbzwyeccmcjhwrxh`
- Region: `eu-west-1`
- Public URL: `https://iwozmbzwyeccmcjhwrxh.supabase.co`
- Browser key: publishable client key in `assets/config.js`

The publishable key is public by design and must be protected by Row Level Security. Run `docs/schema.sql` in the Supabase SQL editor before real use. Never put the service-role key or database password in GitHub or browser code.

## Option 3: Static host plus portable API

Any static host can serve `index.html` and `assets/`. Set `apiBaseUrl` in `assets/config.js` to Wael's API and set exact `CORS_ORIGINS` on the API.

## Migration path to own server

1. Provision server and domain.
2. Clone this repository.
3. Create `.env` with new secrets.
4. Start Docker Compose.
5. Export marketplace data from hosted PostgreSQL.
6. Map hosted user IDs to portable `users` rows.
7. Ask users to reset passwords, because hosted Auth password hashes are not portable login credentials for the Node API.
8. Set frontend `apiBaseUrl` to the new API.
9. Verify health, auth, profile gate, request, offer, accept and review flows.
10. Switch DNS.
11. Keep hosted project read-only during a rollback window, then close it when Wael decides.

## Rollback

- Frontend rollback: restore previous `assets/config.js` values.
- API rollback: deploy previous Git commit.
- Database rollback: restore the pre-migration backup. Do not hand-edit production schema.
