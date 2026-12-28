#!/usr/bin/env sh
set -eu
mkdir -p backups
stamp=$(date +%Y%m%d-%H%M%S)
file="backups/pawbid-${stamp}.dump"
docker compose exec -T db pg_dump -U "${POSTGRES_USER:-pawbid}" -d "${POSTGRES_DB:-pawbid}" -Fc > "$file"
echo "$file"
