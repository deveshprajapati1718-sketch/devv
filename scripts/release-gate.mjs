import { spawnSync } from 'node:child_process';
import process from 'node:process';

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const steps = [
  ['Environment preflight', [npm, ['run', 'preflight']]],
  ['Migration inventory', [process.execPath, ['scripts/migration-audit.mjs']]],
  ['Security configuration inventory', [process.execPath, ['scripts/security-config-audit.mjs']]],
  ['Prisma schema validation', [npm, ['exec', '--', 'prisma', 'validate']]],
  ['TypeScript check', [npm, ['exec', '--', 'tsc', '--noEmit']]],
  ['Unit tests', [npm, ['test']]],
  ['Release guard tests', [npm, ['run', 'test:release']]],
  ['Static source audit', [npm, ['run', 'audit:static']]],
  ['Production build', [npm, ['run', 'build']]],
];
let failed = false;
for (const [label, [command, args]] of steps) {
  console.log(`\n=== ${label} ===`);
  const result = spawnSync(command, args, { stdio: 'inherit', shell: process.platform === 'win32' });
  if (result.error || result.status !== 0) {
    console.error(`FAILED: ${label}`);
    failed = true;
    break;
  }
  console.log(`PASSED: ${label}`);
}
if (failed) {
  console.error('\nRelease gate FAILED. Fix the first failing step and rerun. No database migration or deployment was performed.');
  process.exit(1);
}
console.log('\nLocal verification steps passed. This does not certify live PostgreSQL/RLS, browser flows, provider sandboxes, backup restoration, or production readiness.');
