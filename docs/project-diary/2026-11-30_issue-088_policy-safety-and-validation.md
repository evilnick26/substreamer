# 2026-11-30 --- Issue #088: Policy configuration, safety and final validation

## Objective and starting point

Complete Radio Infinite progressive fallback and adaptive refill recovery (#088), continuing from `2026-11-29_issue-088_progressive-refill-implementation.md`. Yesterday's Bridge deployment (`9a3b79b` in sanctifi-infrastructure) remains in production. Today's work concerns the Client, validation and scope decisions. UI and persistence remain #099 work.

## Investigation and decisions

### Progression policies (Steps 6--7)

Completed the in-memory selector and per-logical-refill policy snapshot tests. Rather than hardcoding a single refill threshold or reducing Spontaneous's target, agreed independent configurable policies for each style, including a fifth User-defined slot.

  ------------------------------------------------------------------------------------------------------
  Style                        Target        Minimum   Request size   Refill threshold (upcoming tracks)
  -------------------- -------------- -------------- -------------- ------------------------------------
  Spontaneous                       3              3              8                                    1

  Adventurous                       5              3             10                                    2

  Balanced (default)               10              5             20                                    3

  Considered                       15             10             30                                    4

  User-defined                     10              5             20                                    3
  ------------------------------------------------------------------------------------------------------

-   Factory defaults and individual policy objects are immutable. Effective overrides are independent, copied, validated and frozen; individual and global resets restore defaults without changing the selected style. User-defined is a single independent slot, not an arbitrary preset collection.
-   Integer validation: target 1--30, minimum 1--target, request size 1--30, threshold 0--15. Invalid policies rejected atomically, not clamped. No extra relationship constraints: request size below target and threshold at or above target are permitted. Threshold zero may introduce a playback gap.
-   Capture effective policy before asynchronous authentication; changes apply to the next logical refill, not the current refill, queue or Primary Seed. Both automatic and direct refill entry points respect the effective threshold. Duration preferences remain dynamic.
-   Investigated trigger paths: active track changes, foregrounding, successful playback selection, entering RI, dispatcher mutation completion and superseded-context reassessment. No periodic polling in inspected paths. Existing in-flight guard prevents recursive refill during append, even if the queue remains below threshold. No new lock or cooldown required.
-   #099 updated to cover dedicated NPS control and progression settings: five lettered infinity icons (S/A/B/C/U), selected letter visible even when RI inactive, single-tap panel above control, outside dismissal. Selecting a style when inactive activates RI via existing path; when active, changes style without interruption. Conventional Repeat deactivates RI. Local per-user persistence, policy editing/reset and duration settings relocation deferred to #099; copying another preset is optional. Behaviour if activation fails remains to be decided there. No UI or persistence added today.

### Final append safety (Step 8)

Investigation identified an asynchronous gap between recommendation filtering and native queue append: duration preferences may change while artwork/playability is prepared. Removing an unplayable or newly duration-ineligible track can also expose adjacent artist/album conflicts.

Reapply the complete existing recommendation filter inside the guarded append operation, after preparation and the final context check, using the actual queue and latest duration preferences. Explicit capacity equals prepared batch size (not the default Balanced cap). Preserve native/Child correspondence by ordered matching of accepted object references, including repeated references. If nothing survives, do not mutate native queue, publish/persist, or advance seed. Stage 4 replacement still requires an actually appended Stage 4 recommendation. No new asynchronous gap before native mutation, schema changes or locking mechanism.

Potential efficiency loss remains if duration preferences change while a stage is awaiting results: a stale virtual queue/capacity can exclude otherwise usable candidates. Final eligibility is protected; no additional requests or complexity introduced to recover this rare opportunity.

### Diagnostics (Step 9)

Existing opt-in logger, rotation/export and diagnostics store retained. Added `accumulated-candidate-rejected` with track identity, reason and current duration limits; added `escalationReason` to final refill event (`minimum-reached`, `stages-exhausted`, `recoverable-bridge-failure`, or null for abnormal termination before a decision). Final append logs distinguish prepared candidates, rejected candidates and accepted tracks. Correlation uses the existing refill ID. No credentials or raw transport errors added; no noisy logging of every automatic trigger.

## Client implementation and commits

  ---------------------------------------------------------------------------------------------------------------------------
  Commit                              Work
  ----------------------------------- ---------------------------------------------------------------------------------------
  `43f51c7e`                          Progression selection and per-refill policy snapshots (completes yesterday's Step 6b)

  `61aae0fc`                          29 November Project Diary

  `6d915858`                          Configurable progression policies and thresholds, User-defined slot and tests

  `491b0b8c`                          Final eligibility revalidation before native append and regression tests

  `f8585ca3`                          Progressive refill diagnostics and assertions
  ---------------------------------------------------------------------------------------------------------------------------

Main production files: `src/services/radioInfinitePolicy.ts`, `radioInfiniteService.ts`, `playerService.ts`; associated service/player tests and new `src/services/__tests__/radioInfinitePolicy.test.ts`. Existing seed, filter and dispatcher foundations reused. No database migration or Bridge redeployment today.

## Automated validation (Steps 6--10)

-   Step 6c: 204 service tests; wider 480 tests passed.
-   Step 7: 116 dedicated policy tests; 248 service tests; combined 640/640 across 10 suite executions. Coverage includes defaults, immutable snapshots, invalid values, resets, style thresholds, zero threshold, custom policies and no recursive refill below threshold.
-   Step 8: 296 player tests; combined 1,070/1,070 across 18 suite executions. Coverage includes tightened/relaxed duration restrictions, all rejected, adjacency after removed tracks, duplicates, repeated object references, Stage 4 provenance and 30-track capacity.
-   Step 9: 248/248 service tests, including escalation reasons and accumulated rejection diagnostics. TypeScript and diff checks passed throughout.
-   Full regression with `npx tsc --noEmit && npx jest --no-coverage --maxWorkers=2`: 12,807 passed, 3 failed, 8 skipped; 679 passed, 3 failed, 2 skipped suite executions (684 total), 605.579 s. All three failures previously observed in baseline: MoreOptionsSheet.actions (song favourite closes sheet), home-downloaded and search (deleted download disappears on revision bump). Sequential rerun of those three paths: 324/324 tests, 6/6 suites, 97.176 s. No new observed failures. Baseline had 19 failures and took 2,002.318 s; resource contention suspected but not proven. Validation accepted following serial retesting, not a single completely green full-suite run. No unrelated timeout/test changes.
-   Intl and translation validation passed; 13 translation sets, unchanged 2,455 missing-key warnings awaiting Crowdin. Madge: 913 files, 108 warnings, no circular dependencies. Diff check and working tree clean after implementation commits.
-   Android `./gradlew assembleRelease`: BUILD SUCCESSFUL in 4m 3s; 1,684 actionable tasks (88 executed, 1,596 up-to-date). Installed build exercised on phone. Explicit apksigner verification output not recorded in this session.

## On-device validation (Step 11)

All four sessions used Balanced (target 10, minimum 5, request size 20, threshold 3). Tester stayed on Queue screen and selected one of the last four tracks to trigger refills; did not repeatedly press Next Track. Duration windows B and C adjusted to available UI options. Results below checked against the four diagnostic exports.

  ------------------------------------------------------------------------------------------------------------
  Metric                           Normal 1:30--8:00   A 3:00--4:00   B 2:30--3:00   C 1:30--2:00        Total
  ------------------------------ ------------------- -------------- -------------- -------------- ------------
  Logical refills                                 45             37             17             13          112

  Refills appending tracks                        45             37             17             12          111

  AMA requests                                    45             41             49             50          185

  Tracks appended                                449            280            105             42          876

  Highest stage 1                                 45             33              1              0           79

  Highest stage 2                                  0              4              4              0            8

  Highest stage 3                                  0              0              7              0            7

  Highest stage 4                                  0              0              5             13           18

  Minimum reached                                 45             37             14              1           97

  Partial append below minimum                     0              0              3             11           14

  Zero-result refills                              0              0              0              1            1

  Stage 4 Primary replacements                     0              0              5              8           13

  Stage duration rejections                       14            392            830            930        2,166
  ------------------------------------------------------------------------------------------------------------

-   Normal session: 44 refills appended ten tracks, one appended nine; all Stage 1. Mean refill 1.364 s (range 1.032--1.648 s), 11 ordinary Primary rotations, 449 unique appended IDs. No escalation required under ordinary restrictions.
-   Test A: four Stage 2 recoveries (#57, #65, #72, #76), accumulating 4+6, 4+6, 3+6 and 4+1 respectively. All reached minimum; 37 accounting events despite 41 requests. Exhaustive individual seed-transition verification was not completed for A because a supplementary parsing script failed.
-   Test B: all four stages exercised; five Stage 4 replacements with fresh 3--5 refill lifespans. Three partial successes below minimum. #96 recovered from zero Stage 1 candidates to ten appended tracks. #83 single-track queue correctly skipped Stage 2 and recovered via Stage 3. All 17 logical refills accounted once; individual seed transitions checked.
-   Test C: all 13 refills reached Stage 4; eight replacements, four ordinary decrements and one zero-result refill. #100 exhausted available stages (`all-filtered`, `stages-exhausted`) without changing queue or seed lifespan; #101 recovered three tracks through Stage 4, retaining ordinary accounting because proposed Primary was already the Primary. Eleven partial successes retained. This is intended graceful degradation, not an implementation failure.
-   Tester observed increasing time to append as restrictions tightened, consistent with extra sequential requests. This is qualitative corroboration, not a measured latency comparison between A/B/C.

**Verdict: PASS, agreed by product owner.** Progressive escalation, accumulation, early stop, target capacity, duration filtering, conditional replacement, single accounting, partial success and zero-result recovery demonstrated. No observed implementation defects or release blockers.

Diagnostic exports (30 November 2026): - `RI-diagnostics-2026-11-30_15-10-01.log` --- normal - `RI-diagnostics-2026-11-30_15-52-15.log` --- A - `RI-diagnostics-2026-11-30_15-58-13.log` --- B - `RI-diagnostics-2026-11-30_16-06-56.log` --- C

## Deferred Stage 5 --- Issue #100

Discussed optional filtered random tracks when all four AMA stages are exhausted below minimum. Benefit: playback continuity; drawback: abandoning AMA relevance. Only one complete exhaustion in 112 device refills, under deliberately extreme restrictions, so no demonstrated ordinary-use need. Agreed to defer and revisit on real-world evidence. Created [#100](https://github.com/evilnick26/substreamer/issues/100), with provisional optional/default-off design, bounded requests, minimum-only supplementation, existing safety constraints and distinct provenance. These are candidate rules, not an approved implementation specification. No changes to #088 or #099 scope; neither depends on #100.

## Outstanding work and finalisation (Step 12)

-   Add this diary to `docs/project-diary/` and commit separately; update #088 to reflect expanded policy architecture and validation; push Client commits and close issue after confirmation. Implementation and validation complete; administrative closure not yet performed at time of writing.
-   Coverage limitations: non-Balanced policies not exercised on-device; explicit non-default counts tested directly against AMA, in deployed Bridge model and automated tests, but not through complete authenticated production Bridge path. Live Bridge failure and in-flight duration changes not deliberately induced; automated coverage exists. Full regression required sequential retesting as documented above. No known reproducible blocker.
-   #099 owns NPS controls, settings and persistence. #100 remains deferred. Consider separate development-quality investigation of intermittent full-suite failures if warranted; no issue created for that here.
