# PawBid backup and restore

## Backup

Docker Compose:

```bash
make backup
```

This creates a timestamped PostgreSQL custom-format dump under `backups/`. Backup files are ignored by Git and must never be committed.

Copy backups to a second location outside the server. Encrypt backups before uploading them anywhere.

## Restore

Stop writes first where possible, then:

```bash
make restore FILE=backups/pawbid-YYYYMMDD-HHMMSS.dump
docker compose ps
curl http://localhost:8080/health
```

Restore replaces matching database objects. Test restore on a staging database before using it in production.

## Schedule

Recommended minimum:

- Daily database backup
- Keep 7 daily, 4 weekly and 3 monthly copies
- Monthly restore test
- Backup before every migration and major deployment

Example cron on Wael's server:

```cron
15 3 * * * cd /opt/pawbid-hungary && ./scripts/backup.sh >> /var/log/pawbid-backup.log 2>&1
```

## What to back up

- PostgreSQL dump
- `.env` secrets in a password manager, not Git
- Uploaded files when file storage is added
- Reverse proxy and DNS configuration notes
