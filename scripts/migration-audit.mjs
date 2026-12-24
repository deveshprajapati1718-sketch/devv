import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dir = path.join(root, 'prisma', 'migrations');
const lock = path.join(dir, 'migration_lock.toml');
const entries = fs.existsSync(dir)
  ? fs.readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort()
  : [];
const sqlFiles = entries.map((name) => path.join(dir, name, 'migration.sql'));
const missingSql = entries.filter((name, index) => !fs.existsSync(sqlFiles[index]));
const hasBaseline = entries.some((name) => /(^|_)init($|_)|baseline/i.test(name));
const result = {
  migrationDirectoryPresent: fs.existsSync(dir),
  migrationLockPresent: fs.existsSync(lock),
  migrationFolders: entries,
  foldersWithoutSql: missingSql,
  initialBaselineDetected: hasBaseline,
  status: !fs.existsSync(dir) || !fs.existsSync(lock) || missingSql.length ? 'FAIL' : hasBaseline ? 'REVIEW_BASELINE' : 'BLOCKED_NO_BASELINE',
  note: 'This is a read-only inventory. It does not compare migration SQL to a live database or prove that migrate deploy is safe.',
};
console.log(JSON.stringify(result, null, 2));
if (result.status === 'FAIL') process.exitCode = 1;
if (process.argv.includes('--strict') && !hasBaseline) process.exitCode = 2;
