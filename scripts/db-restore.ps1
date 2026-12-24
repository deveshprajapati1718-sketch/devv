$ErrorActionPreference = "Stop"
if (-not $env:RESTORE_DATABASE_URL) { throw "Set RESTORE_DATABASE_URL to an EMPTY restore-test database." }
if (-not $env:BACKUP_FILE -or -not (Test-Path $env:BACKUP_FILE)) { throw "Set BACKUP_FILE to an existing .dump file." }
pg_restore --dbname $env:RESTORE_DATABASE_URL --no-owner --clean --if-exists $env:BACKUP_FILE
if ($LASTEXITCODE -ne 0) { throw "pg_restore failed with exit code $LASTEXITCODE" }
Write-Host "Restore command completed. Run application smoke tests before treating the restore as valid."
