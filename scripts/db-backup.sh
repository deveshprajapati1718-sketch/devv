#!/usr/bin/env sh
set -eu
: "${DIRECT_URL:?Set DIRECT_URL to the database owner connection string}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
mkdir -p "$BACKUP_DIR"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
FILE="$BACKUP_DIR/restaurantos-$STAMP.dump"
pg_dump "$DIRECT_URL" --format=custom --no-owner --file "$FILE"
printf 'Backup created: %s\n' "$FILE"
printf 'Store this file outside the application host and verify restore in a separate database.\n'
