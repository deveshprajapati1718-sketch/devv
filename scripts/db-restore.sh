#!/usr/bin/env sh
set -eu
: "${RESTORE_DATABASE_URL:?Set RESTORE_DATABASE_URL to an EMPTY restore-test database}"
: "${BACKUP_FILE:?Set BACKUP_FILE to the .dump file to restore}"
if [ ! -f "$BACKUP_FILE" ]; then echo "Backup file not found: $BACKUP_FILE" >&2; exit 1; fi
pg_restore --dbname "$RESTORE_DATABASE_URL" --no-owner --clean --if-exists "$BACKUP_FILE"
printf 'Restore command completed. Run application smoke tests before treating the restore as valid.\n'
