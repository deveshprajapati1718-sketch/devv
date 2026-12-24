import fs from 'node:fs';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node scripts/verify-backup.mjs <backup.dump>');
  process.exit(2);
}
const resolved = path.resolve(file);
if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
  console.error(`Backup file not found: ${resolved}`);
  process.exit(2);
}
const bytes = fs.statSync(resolved).size;
if (bytes === 0) {
  console.error('Backup file is empty.');
  process.exit(2);
}
const result = spawnSync('pg_restore', ['--list', resolved], { encoding: 'utf8' });
if (result.error) {
  console.error(`Could not run pg_restore: ${result.error.message}`);
  process.exit(2);
}
if (result.status !== 0) {
  process.stderr.write(result.stderr || 'pg_restore could not read this archive.\n');
  process.exit(result.status || 2);
}
const hash = await new Promise((resolve, reject) => {
  const digest = crypto.createHash('sha256');
  const stream = fs.createReadStream(resolved);
  stream.on('data', (chunk) => digest.update(chunk));
  stream.on('error', reject);
  stream.on('end', () => resolve(digest.digest('hex')));
});
const entries = result.stdout.split(/\r?\n/).filter((line) => /^\s*\d+;/.test(line)).length;
console.log(JSON.stringify({ file: resolved, bytes, sha256: hash, archiveEntries: entries, readableByPgRestore: true, restoreTested: false }, null, 2));
console.log('Archive readability only. Restore into a separate empty test database and run application smoke tests.');
