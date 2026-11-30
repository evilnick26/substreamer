# 2026-11-29 — Issue #088: Progressive refill implementation

## Objective
Implement Radio Infinite progressive fallback and adaptive refill recovery, building on the Primary Seed lifecycle (#087), diagnostics (#096) and preceding #098 work. User-facing progression selection and persistence remain deferred to #099.

## Investigation and baseline
- Client branch `sanctifi` started clean at `01e5fffe`. Reviewed seed, filter, dispatcher, player append, recommendation service, random-song API and tests, plus infrastructure Bridge source and project engineering guidance.
- Baseline TypeScript passed. Full Jest run: 12,405 passed, 19 failed, 8 skipped; 11 failed suite executions, 669 passed, 2 skipped. All eight affected test paths subsequently passed serially (16 suites, 562 tests). Resource contention suspected, not proven; no reproducible baseline failures. Full-suite clean run still outstanding.
- Internationalisation validation passed; all 13 translation sets validated, with 2,455 missing keys awaiting Crowdin. Madge: 911 files, 108 warnings, no circular dependencies.

## Decisions

| Style | Target | Minimum | Candidates per request |
|---|---:|---:|---:|
| Spontaneous | 3 | 3 | 8 |
| Adventurous | 5 | 3 | 10 |
| Balanced (default) | 10 | 5 | 20 |
| Considered | 15 | 10 | 30 |

- One logical refill may use up to four stages: Primary plus last two queue tracks; Primary plus earlier queue context; Primary plus random library tracks; queue tail as proposed replacement Primary plus new random tracks. Skip stages without distinct usable context. Single-track initial queue retains single-Primary Stage 1. Random seed pool size 10; select up to two distinct seeds, excluding previously used seeds.
- Accumulate eligible recommendations against a virtual queue; stop at cumulative minimum, cap at target, request full policy candidate count at every stage. Append partial success after exhaustion. Preserve duplicate, adjacency and duration rules; revalidate accumulated tracks against latest duration preferences before append.
- Recoverable Bridge transport/5xx failures stop escalation and retain earlier eligible recommendations when safe. Other HTTP errors, malformed responses, fatal metadata errors and stale context remain fatal; obsolete song IDs (Subsonic code 70) are skipped.
- Stage 4 replacement is conditional on actual successful append of at least one Stage 4 recommendation, with a different Primary. Replacement receives a fresh 3–5 refill lifespan without immediate decrement. Otherwise ordinary lifecycle accounting applies. One append/accounting operation per logical refill; no changes to queue locking or database schema.
- Agreed simple in-memory progression selector, Balanced on startup. Capture policy before first await; style changes affect next refill only, not queue, seed or current refill. Duration settings remain dynamic. No settings persistence or UI in #088.

## Client implementation and commits

| Commit | Work |
|---|---|
| `320707b3` | Progression policies and configurable filter capacity |
| `9e51234a` | Progressive fallback seed selection |
| `1f0dbaa3` | Extract reusable recommendation stage processing |
| `955b8e36` | Progressive refill orchestration |
| `4a667193` | Partial success recovery on recoverable Bridge failures |
| `0710599a` | Conditional Stage 4 Primary replacement |
| `1fd14902` | Integrate replacement into guarded player append |
| `d106d16d` | Native queue race regression coverage |
| `d5eb5974` | Connect Stage 4 provenance to replacement |
| `1e905f54` | Forward policy request sizes to Bridge |

Step 6b implemented but intentionally **uncommitted** at session end: `src/services/radioInfinitePolicy.ts` and `src/services/radioInfiniteService.ts`. Added get/set selector, synchronous policy snapshot and policy fields in refill-start diagnostics. Stage-start diagnostics include request size. Dedicated selector tests are next.

## Infrastructure implementation and deployment
- Separate repository `evilnick26/sanctifi-infrastructure`, commit `9a3b79b` merged to main and pushed. Bridge request model accepts optional strict integer `count` (1–30, default 20), forwards to AMA `n`. No authentication or response schema changes. Added unittest coverage and README instructions.
- Isolated Docker tests: 13/13 passed. Starlette TestClient HTTPX deprecation warning noted; dependency changes deferred. Live AMA tests using Baxendale — Switzerland as seed returned HTTP 200 and exactly 8/10/20/30 unique candidates respectively (0.246/0.201/0.278/0.324 s).
- Production on obscurity, `/home/evilnick/docker/sanctifi-radio`, is a manual deployment, not Git checkout. Original source and requirements checksums matched original commit `6f017f3`. Preserved original source in `$HOME/docker/sanctifi-radio-backups/issue-088-pre-deployment/app/` and original image tagged `sanctifi-radio:pre-issue-088` (`4738e63ce329…`). Transferred only main.py and alchemy.py; verified checksums. Compose configuration, credentials, dependencies and network unchanged.
- Built replacement image `217b9dcf4058…`; missing Buildx warning non-blocking (classic builder succeeded). Recreated container in 0.6 s. Health endpoint passed; deployed model default 20 and explicit 8/10/20/30 validated.
- Existing installed Client production smoke test: Andy Shauf — Satan, single seed, 20 returned, 20 resolved, one duration rejection (Josh Ritter — Third Arm, 56 s against 90 s minimum), 10 accepted/playable/appended. Primary lifespan 5→4, generation unchanged (37), no rotation, total refill 1.042 s. Log `RI-diagnostics-2026-11-29_20-39-04.log`. Backwards compatibility passed. Explicit counts through complete authenticated Bridge path still to be exercised.

## Validation and stopping point
- Incremental targeted tests passed throughout: policy/filter 72, seed/filter 194, stage extraction 422, orchestration 122, failure recovery 152, replacement seed 154, player integration 600, race coverage 606, provenance integration 620 (counts refer to differing targeted suites, not cumulative totals).
- Step 6a: 442 targeted tests passed; strengthened payload and four-stage request-count assertions, 166 service tests passed. Committed `1e905f54`.
- Step 6b: 442/442 targeted tests passed across 8 Android/iOS suite executions in 5.458 s; TypeScript and diff checks clean. No dedicated style-switch tests yet.

## Resume next session — Step 6c
1. Add dedicated regression tests: default and all four styles, request sizes/targets/minima, multi-stage consistency, style change before authentication completes and during fallback, next refill adopts new style, seed and queue unaffected by selection. Reset selector to Balanced between tests. Commit Step 6b with tests.
2. Review diagnostics and remaining edge cases, including duration changes during asynchronous append preparation and refill trigger behaviour with Spontaneous target 3. These are review items, not confirmed defects.
3. Run broader quality gates with bounded Jest concurrency; obtain a clean full-suite result, TypeScript, intl/translation and circular-dependency checks. Build APK and perform device validation, including authenticated explicit counts and fallback behaviour. Push client commits when appropriate.
4. Keep #099 UI/persistence deferred. No known reproducible blockers; #088 is not yet complete.
