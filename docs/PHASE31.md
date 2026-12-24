# Phase 31 — Master requirements audit

- Compared the Phase 30 source inventory against the user-provided RestaurantOS master prompt.
- Added `docs/MASTER_REQUIREMENTS_AUDIT.md` with per-area coverage, remaining gaps, release blockers and verification status.
- Added `scripts/phase31-audit.mjs` and `npm run audit:static` to check expected page/API/document/model source locations.
- Updated the project checklist and blueprint to make clear that source presence is not proof of a working or production-verified workflow.

## Verification

- Static inventory: 37/37 expected paths/model groups found.
- `npm test`: blocked because dependencies are not installed (`tsx` missing).
- Global `tsc --noEmit`: not a valid project check because Next.js/React and other project dependencies/types are absent.
- Prisma, PostgreSQL migrations/RLS, production build, browser QA and provider sandboxes: not run.

## Release decision

Not production-ready yet. See `docs/MASTER_REQUIREMENTS_AUDIT.md` for P0 blockers and the recommended validation sequence. No business feature code or database schema was changed in Phase 31.
