# Issue #101 — Stage 2 playback integration

Date: 2026-12-09
Status: Complete
Implementation commit: 60a77a26

## Objective

Integrate the configurable Primary Seed lifespan engine and
persisted progression-style policies into Radio Infinite playback.

## Investigation and decisions

- Initial seed assignment occurs in playerService.
- radioInfiniteService already captures the effective refill policy
  before asynchronous recommendation work.
- Pass that captured policy through the queue append boundary
  rather than rereading mutable settings.
- Retain existing seed generation checks and refill accounting.
- Preserve compatibility defaults for existing seed lifecycle callers.
- Do not resample assigned or restored lifespans.

## Implementation

Three production modules changed:

- radioInfiniteSeed.ts
- playerService.ts
- radioInfiniteService.ts

Initial assignment, natural rotation and emergency replacement now
use the appropriate lifespan configuration.

Diagnostics record the effective range and assigned lifespan when
a new Primary Seed is established.

Five test files were updated to cover configurable lifecycle
behaviour, policy snapshots, persistence, playback integration
and hydration diagnostics.

No user-facing settings controls were introduced.

## Validation

- Targeted acceptance: 18 suites, 1716 tests passed.
- Seed engine coverage: 97.95% statements, 97.72% branches.
- RI service coverage: 95.90% statements, 91.66% branches.
- Player service coverage: 87.71% statements, 75.53% branches.
- TypeScript passed.
- Hydration regression: 28/28 passed.
- Isolated baseline regression: 350/350 passed.
- Internationalisation passed.
- All 13 translation files validated.
- Existing 2754 translation warnings unchanged.
- Madge detected no circular dependencies.
- Git whitespace validation passed.

The initial full-suite run exposed two hydration diagnostic
assertion failures and six unrelated failures.

The hydration assertions were corrected without further
production changes. The unrelated failures passed in isolation.

Final full-suite execution with two Jest workers:

- 698 suites passed, two skipped.
- 13724 tests passed, zero failed, eight skipped.
- Duration: 425.788 seconds.
- Jest exit code: 0.

The previously accepted imperfect baseline exception was not needed.

## Limitations

The existing Jest worker teardown warning remains.
The cause of intermittent unrelated test failures is unconfirmed.
Symdex reindexing was unavailable during this workflow.

## Outstanding work

- Stage 3: user-facing lifespan settings controls.
- Stage 4: final quality gate, APK build and device validation.
- Issue #101 remains open.

## References

- Stage 1A: 0448bf21
- Stage 1B: c7bcb097
- Stage 2: 60a77a26
- Implementation plan:
  plans/issue-101-radio-infinite-primary-seed-lifespan.md
