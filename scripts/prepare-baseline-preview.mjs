import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const schema = path.join(root, 'prisma', 'schema.baseline.prisma');
const out = path.join(root, 'prisma', 'baseline-preview.sql');
const migrationDir = path.join(root, 'prisma', 'migrations', '20261130_init');

if (!fs.existsSync(schema)) {
  console.error('Missing prisma/schema.baseline.prisma. Restore the Phase 18 baseline schema before continuing.');
  process.exit(1);
}
if (fs.existsSync(out)) {
  console.error('Refusing to overwrite prisma/baseline-preview.sql. Review or rename the existing preview first.');
  process.exit(1);
}
if (fs.existsSync(path.join(migrationDir, 'migration.sql'))) {
  console.error('An initial migration already exists. Refusing to generate a second baseline.');
  process.exit(1);
}

const prismaBin = path.join(root, 'node_modules', 'prisma', 'build', 'index.js');
if (!fs.existsSync(prismaBin)) {
  console.error('Prisma CLI is not installed. Run npm ci first.');
  process.exit(1);
}

const result = spawnSync(process.execPath, [
  prismaBin,
  'migrate', 'diff',
  '--from-empty',
  '--to-schema-datamodel', schema,
  '--script',
], { encoding: 'utf8', env: process.env });

if (result.status !== 0) {
  process.stderr.write(result.stderr || 'Prisma schema diff failed.\n');
  process.exit(result.status || 1);
}
if (!result.stdout.trim() || !/CREATE\s+(TABLE|TYPE|SEQUENCE)/i.test(result.stdout)) {
  console.error('Prisma returned an empty or unexpected baseline SQL preview. Nothing was written.');
  process.exit(1);
}

fs.writeFileSync(out, result.stdout, { flag: 'wx' });
console.log(`Created ${path.relative(root, out)} (${result.stdout.length} characters).`);
console.log('Source: prisma/schema.baseline.prisma, captured from the Phase 18 schema before the Phase 19–26 additive migrations.');
console.log('REVIEW ONLY: this command does not create a migration folder, modify a database, or mark migrations as applied.');
console.log('After reviewing the SQL, copy it to prisma/migrations/20261130_init/migration.sql and test on a disposable fresh PostgreSQL database.');
console.log('For an existing database, inspect its actual schema and _prisma_migrations history before using migrate resolve. Never assume the baseline or later migrations are already applied.');
