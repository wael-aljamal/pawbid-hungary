#!/usr/bin/env sh
set -eu
file="${1:?Usage: ./scripts/restore.sh backups/pawbid-YYYYMMDD-HHMMSS.dump}"
test -f "$file"
docker compose exec -T db pg_restore -U "${POSTGRES_USER:-pawbid}" -d "${POSTGRES_DB:-pawbid}" --clean --if-exists < "$file"
echo "Restored $file"
