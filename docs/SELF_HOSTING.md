# PawBid self-hosting

PawBid is portable. Wael can run the complete website, API and PostgreSQL database on his own server without Supabase or another vendor account.

## Requirements

- Linux server or VPS
- Docker Engine
- Docker Compose plugin
- A domain name for production
- HTTPS reverse proxy, for example Caddy, Nginx or Traefik

## First run

```bash
git clone https://github.com/wael-aljamal/pawbid-hungary.git
cd pawbid-hungary
cp .env.example .env
```

Edit `.env` and replace both example secrets:

- `POSTGRES_PASSWORD`: long random database password
- `JWT_SECRET`: at least 32 random characters
- `CORS_ORIGINS`: exact public web origin, for example `https://pawbid.example.com`

Never commit `.env`.

Set the frontend to the portable API in `assets/config.js`:

```js
window.PAWBID_CONFIG = {
  apiBaseUrl: "https://api.pawbid.example.com",
  supabaseUrl: "",
  supabaseAnonKey: ""
};
```

For local Docker testing, use:

```js
apiBaseUrl: "http://localhost:8080"
```

Start:

```bash
docker compose up --build -d
docker compose ps
curl http://localhost:8080/health
```

Open `http://localhost:8000`.

The API runs migrations and seeds on first start when `RUN_MIGRATIONS_ON_START=true` and `RUN_SEEDS_ON_START=true`. Both operations are repeat-safe.

## Manual database commands

```bash
make migrate
make seed
```

Or:

```bash
docker compose run --rm api npm run migrate
docker compose run --rm api npm run seed
```

## Production reverse proxy

Recommended public routes:

- `https://pawbid.example.com` to web container port 8000
- `https://api.pawbid.example.com` to API container port 8080

Keep PostgreSQL private. Do not publish port 5432 to the internet. Terminate HTTPS at Caddy, Nginx or Traefik and renew certificates automatically where possible.

Example Caddy:

```caddyfile
pawbid.example.com {
    reverse_proxy 127.0.0.1:8000
}

api.pawbid.example.com {
    reverse_proxy 127.0.0.1:8080
}
```

## Update

```bash
git pull
docker compose build
docker compose up -d
docker compose ps
curl https://api.pawbid.example.com/health
```

Back up before every production update that includes a migration.
