$ErrorActionPreference = "Stop"
if (-not $env:DIRECT_URL) { throw "Set DIRECT_URL to the database owner connection string." }
$dir = if ($env:BACKUP_DIR) { $env:BACKUP_DIR } else { ".\backups" }
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$stamp = (Get-Date).ToUniversalTime().ToString("yyyyMMddTHHmmssZ")
$file = Join-Path $dir "restaurantos-$stamp.dump"
pg_dump $env:DIRECT_URL --format=custom --no-owner --file $file
if ($LASTEXITCODE -ne 0) { throw "pg_dump failed with exit code $LASTEXITCODE" }
Write-Host "Backup created: $file"
Write-Host "Store it outside the application host and verify restore in a separate database."
