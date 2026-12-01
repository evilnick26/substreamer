# 2026-12-01 — Issue #99 — NPS implementation and final validation

## Status
Development and acceptance testing complete. Branch `sanctifi`, application-code HEAD `0905fb79`. All seven final device acceptance tests passed. Owner accepted the full regression results with the qualification below. Documentation commit, push and GitHub issue closure remain outstanding at the time of writing.

Continues `2026-11-30_issue-099_settings-implementation.md`; the three previous diary entries were committed in `47785b54` before today's work.

## Implementation and decisions
- Stage 3A: extracted `applyRepeatMode()` from the existing repeat cycle in `playerService.ts`. Both conventional Repeat and the dedicated RI control use the same transition, native repeat serialization, offline fallback and generation checks. RI remains the fourth Repeat Mode and the sole activation state.
- Stage 3B: added `selectRadioInfiniteProgressionStyle()`. Persist the selected style before activation; when already active, change only the preference, preserving playback, queue, Primary Seed and generation. In-flight refills retain their captured policy. Settings selection alone does not activate RI.
- Stage 3C: shared presentation definitions and lettered infinity icons for S/A/B/C/U. Owner prioritised letter legibility over the infinity motif. Reused existing SVG support and transition readiness hook; no new dependencies.
- Stages 3D/E: added `RadioInfiniteButton`, `RadioInfiniteStyleSelector` and safe-area-aware positioning helper. Anchored transparent modal with five options, selected highlight, outside/back dismissal, orientation handling and stale measurement guards. Selection closes the panel; opening/dismissing alone does not activate RI. Active colour follows the existing theme accent.
- Stage 4: swapped Repeat and Shuffle across the four full-player layouts; restored Play More Like This to player overflow while preserving offline restrictions; replaced its former NPS shortcut with the RI selector. No net increase in NPS buttons. Queue shuffle unchanged. Landscape redesign and artwork playback gestures remain outside #99.
- Stage 5A.1: added configuration diagnostics in `playbackSettingsStore.ts` at owner's request. Eight event types cover style changes, policy changes, individual/all-policy resets, global settings reset, duration changes/reset and offline fallback changes. Log actual effective previous/current values after successful state updates; no-op, invalid and hydration operations do not generate events. No refill engine change.

## Commits and targeted validation
| Commit | Increment | Successful test executions |
|---|---|---:|
| 7366e7b4 | 3A Shared explicit repeat transitions | 890 |
| 4aa044b6 | 3B Dedicated style selection | 768 |
| e68459c8 | 3C Lettered progression icons | 228 |
| 42fa5e2b | 3D/E Anchored selector and tests | 220 |
| d68eaac9 | 4A Swap Repeat and Shuffle | 294 |
| b524dada | 4C Restore PMLT overflow | 310 |
| 8e21c4c3 | 4B Integrate RI into NPS | 150 |
| 0905fb79 | 5A.1 Configuration diagnostics | 934 |

Today's incremental total: 3,794 successful test executions; cumulative across both days: 7,478. These include reruns and both Jest projects, not unique tests. Full regression and coverage runs below are additional. TypeScript passed at each completed increment.

## Investigations
- Selector test harness: `createNodeMock` did not provide the expected host ref in the current React Native test environment. A temporary probe established that spying on the mocked View prototype's `measureInWindow` was appropriate. Corrected test setup, removed probe; no production workaround required.
- Initial final-device log lacked CONFIG events despite successful progression changes and refills. Verified local HEAD, logging strings in the built APK, store action call sites, logger and diagnostics clear/export behaviour. No defect identified by inspection. Later exports contained the expected policy and style events. Owner suspects Syncthing delivered an older APK; installed APK hash equivalence was not established, so root cause remains unproven. No speculative production fix made.
- Logging screen's displayed file size can remain stale after visiting NPS and returning; leaving and re-entering Logging refreshes it. Owner accepted this as an observation, not a defect requiring #99 work. Physical log continued growing.

## Final regression, coverage and build
- Full sequential Jest run: 13,189 passed, 1 failed, 8 skipped; 693 passed suites, 1 failed, 2 skipped (696 total), 1,033.975 seconds. Failure was `MoreOptionsSheet.actions.test.tsx`, song favourite toggle waiting for sheet closure, also observed before #99. Isolated sequential rerun of that file: 282/282 across both projects. All 13,190 non-skipped tests passed across the full run and rerun, not in one clean run. Owner explicitly accepted this result; intermittent failure cause remains unproven.
- Changed-file coverage: consolidated 1,624/1,624 tests across 32 suites; 22 production TS/TSX files in scope. Statements 80.45%, branches 72.98%, functions 78.29%, lines 82.84%. New RI button, icon, selector, stepper, progression card, policy modules, positioning helper, deferred restore hook and RI Settings screen each achieved 100% line coverage. Playback settings store 99.07%, player service 90.65%, MoreOptionsSheet 98.64% lines. Root layout and route alias not directly covered; startup behaviour tested via extracted hook and physical restart. Coverage accepted proportionate to changes.
- Final TypeScript and intl validation passed; all 13 translation files valid, 2,715 missing-key warnings awaiting Crowdin. Madge: 930 files, 109 warnings, no cycles in resolved graph. Unresolved imports limit completeness of graph. Diff checks clean.
- Final Android release build: BUILD SUCCESSFUL in 7m20s; 1,684 actionable tasks, 88 executed, 1,596 up-to-date. Installed and tested on F8 Ultra. No production code corrections required after final build.

## Physical device acceptance
Initial APK review confirmed portrait and landscape control placement, active/inactive appearance, selector behaviour, PMLT overflow, dedicated Settings and live progression changes. Dark artwork-derived accent readability identified as separate potential enhancement, not a #99 blocker.

Final seven tests, all owner-reported PASS:
1. Independent progression configurations.
2. Parameter validation (invalid target/minimum combinations prevented).
3. Individual preset reset.
4. Persistence and queue restoration after force-stop/relaunch.
5. Offline fallback to Repeat All, retained style, no automatic RI reactivation.
6. Inactive selector dismissal without activation.
7. Global RI reset without interrupting playback or disabling RI.

### Diagnostic corroboration
- `RI-diagnostics-2026-12-01_18-35-22.log`: Balanced appended 10 tracks per refill; switching to Spontaneous with two upcoming tracks correctly did not meet its threshold of one. Following queue clear and new 100 gecs — 757 Primary Seed, Spontaneous appended three tracks and Adventurous appended five, preserving seed identity during the live style switch.
- `RI-diagnostics-2026-12-01_18-48-23.log` and `RI-diagnostics-2026-12-01_19-00-54.log`: policy threshold edits and NPS style changes recorded independently of refill activity, with correct previous/current values.
- `RI-diagnostics-2026-12-01_19-12-46.log`: Adventurous target changed to 7 and threshold to 3; Balanced target changed to 12. Individual Adventurous reset restored 5/3/10/2 without affecting Balanced. At 19:09:47 UTC Primary Seed restored with three remaining refills. At 19:10:21 Balanced refill used persisted 12/5/20/3, queue length 18, upcoming 3; appended 12 tracks and decremented seed lifespan to two without rotation/replacement. At 19:11:00 seed cleared on RI disable; subsequent selection from Repeat All established Frost Children — Ralph Lauren and appended five tracks using Adventurous factory policy. At 19:11:57 global reset restored all five factory policies, Balanced selection, duration 90/480 seconds (previous maximum 360), and Repeat All fallback, while repeat mode remained radio. Subsequent style changes remained active.
- Disabled stepper behaviour, selector dismissal and uninterrupted playback rely on direct device observation rather than configuration log events. Physical iOS/tablet testing not performed.

## Outstanding work and prioritisation
- #99 accepted: no unresolved functional blockers identified. Commit this diary separately, push local branch, update and close GitHub issue. These housekeeping actions have not yet been performed.
- #84 remains the only other currently identified blocker for limited Alpha distribution to Sheila and Dave. #101 and #102 still require classification; either or both may become blockers. Minimum one-week natural listening remains part of Alpha readiness planning.
- Separate issue numbers needed for the previously identified playback default inconsistency (Skip Interval and Sleep Timer intended disabled; Estimate Content Length default unresolved), intermittent test reliability if pursued, and theme-aware artwork-derived accent contrast improvement. No fixes included in #99.
- Preserve existing translation and Madge qualifications; physical iOS/tablet validation remains outstanding. Do not extend #99 solely for deferred visual refinements or preset-copy functionality.

## References
- GitHub issue #99: https://github.com/evilnick26/substreamer/issues/99
- Engine foundation #88: https://github.com/evilnick26/substreamer/issues/88
- Approved local plan: `plans/issue-099-radio-infinite-controls.md` (not committed).
- Previous diary checkpoint: `2026-11-30_issue-099_settings-implementation.md`.
