# Issue #98 — Skip unavailable Radio Infinite recommendations

Date: 2026-11-28
Status: Implementation and automated validation complete; device diagnostic acceptance passed. Delivery pending commit and push.

## Objective and investigation

Prevent a single unavailable Navidrome song from aborting an otherwise useful Radio Infinite refill. This is a prerequisite for #88 (Progressive Fallback), not an implementation of fallback itself.

Today's Don Henley — The Boys of Summer session reproduced the failure previously observed on 27 November: refills 9 and 10 aborted while resolving ID `68vH4845RAHjyKJFD04Osv`, despite receiving 20 candidates each. AMA retained a mapping for Elton John — This Train Don't Stop There Anymore, from a compilation believed to have been removed. See today's separate #97 entry for the reconciliation investigation.

Navidrome v0.64.2 reference checkout `101145742f4762164202cb4858c9126258bdc463`: `server/subsonic/browsing.go:245–263` maps GetSong's model.ErrNotFound to ErrorDataNotFound; `responses/errors.go:11` defines code 70. The SDK's `modules/subsonic-api/src/index.ts:194–215,503–509` returns parsed protocol envelopes and throws on unsuccessful HTTP responses. Its base response type omits the error field; `src/services/subsonicService.ts:91` provides precedent for a local type assertion.

## Decisions and implementation

Changed only `src/services/radioInfiniteService.ts` and `src/services/__tests__/radioInfiniteService.test.ts` (229 insertions, four deletions).

- Skip only failed/fail responses carrying numeric error code 70. Other protocol failures, transport exceptions and malformed song responses remain fatal. Require status ok and a matching song ID for success.
- Preserve concurrent resolution and bridge order, existing musical filters, append cap, stale-context guards and seed accounting. Entirely unavailable batches return zero after context validation, without appending or consuming seed lifespan.
- Add controlled metadata-resolution-skipped and metadata-resolved events, enrich metadata-resolution-failed with safe reason/code fields, and report all-unavailable as a distinct outcome. No raw server or transport messages in the new exported events.
- No SDK, database, bridge, dependency, native project or AMA changes. #88 remains deferred until delivery of #98.

The formal pre-implementation plan and adversarial review were inadvertently omitted. A retrospective plan and final diff review were completed and explicitly approved by the product owner before APK acceptance. Local plan: `plans/issue-098-radio-infinite-unavailable-recommendations.md` (gitignored). This does not retroactively satisfy the original sequencing requirement.

## Automated validation

Baseline clean HEAD `36307d4e` on sanctifi. TypeScript passed. Default full Jest baseline: 12,387 passed, seven failed, eight skipped; all 324 tests in the three affected files passed in isolation. Radio Infinite baseline 342 passed.

Added 15 regression cases, executed in both platform projects, covering missing songs, multiple/all missing, protocol and transport failures, malformed responses, order, filtering and stale context. Existing player tests cover actual append accounting and rotation.

- Targeted service: 102/102 passed.
- Radio Infinite family: 372/372 passed.
- Changed service coverage: statements 90.97%, branches 86.31%, functions 94.11%, lines 97.43%.
- Default seven-worker full run: 12,413 passed, 11 failed, eight skipped; recurring screen/favourites failures and a normalizedLibrarySync timeout.
- Full gate with `--maxWorkers=4`: TypeScript passed; 12,424 passed, zero failed, eight skipped; 680 passing suites, two skipped; 401.158 seconds.
- Intl clean; 13 translation files validated, 2,455 existing missing-key warnings. Madge: 911 files, 108 warnings, no circular dependencies. Diff whitespace check clean.

Futwick had eight CPUs, 5.3 GiB available RAM and 15 GiB occupied swap. Resource contention is plausible but not proven. Four-worker runs are recommended locally; no repository configuration or unrelated tests changed.

## Device validation

Release APK exercised on the primary test phone. Three distinct musical seeds, six refills each:

| Seed | Successful refills | Successful metadata lookups | Appended |
|---|---:|---:|---:|
| Bob Dylan — Positively 4th Street | 6 | 107 | 60 |
| 100 gecs — 757 | 6 | 112 | 60 |
| Baxendale — Switzerland | 6 | 105 | 60 |
| Total | 18 | 324 | 180 |

All 18 refills accounted correctly, all three seed rotations succeeded, and the ten-track cap was respected. Existing duplicate, adjacency and duration filtering exercised across the sessions. Explicit selection and queue clearing correctly reset seed context. New metadata-resolved events present throughout. Musical selections differed substantially between sessions; Baxendale yielded two Pet Shop Boys tracks.

Diagnostic exports: `RI-diagnostics-2026-11-28_19-13-49.log`, `RI-diagnostics-2026-11-28_19-17-52.log`, `RI-diagnostics-2026-11-28_19-24-35.log`.

No unavailable candidate occurred on device following AMA cleaning. The code-70 recovery branch is verified by deterministic automated tests, not live reproduction. Do not deliberately reintroduce stale mappings. Logs establish queue append and accounting, not audible playback or retention of every setting; explicit confirmation of these is not recorded here.

## Residual limitations and next steps

Existing Promise.all fail-fast behaviour permits outstanding lookups to emit diagnostics after a fatal refill completion, but cannot append tracks. Existing console warning path may expose raw transport messages; new exported events do not. Neither limitation warrants expanding #98.

Commit implementation with `Closes #98`, commit diary separately, push only with user authorisation and verify closure. #97 remains separate; #88 is next after delivery. No further application changes recommended for #98.
