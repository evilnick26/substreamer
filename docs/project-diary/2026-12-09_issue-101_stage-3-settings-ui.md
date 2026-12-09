# Issue #101 — Stage 3 settings UI

Date: 2026-12-09

## Objective

Expose configurable Primary Seed lifespan policies through
the Radio Infinite settings interface.

## Design decisions

- Display all five Progression Styles as collapsible cards.
- Expand the active style by default.
- Keep card expansion independent of style activation.
- Permit configuration of inactive styles.
- Preserve existing refill policy controls and reset behaviour.
- Provide bounded Base and Variance Amount controls.
- Provide Variance ON/OFF and LOWER/BOTH/HIGHER selection.
- Retain hidden variance values when variance is disabled.
- Provide a textual summary of the effective lifespan range.
- Derive the range from the shared lifespan engine.

## Implementation

- Updated RadioInfiniteProgressionCard.
- Added English translation keys.
- Extended Radio Infinite settings regression tests.
- No additional playback, database or persistence changes.

Implementation commit: 2c6d6935.

## Validation

- TypeScript passed.
- Full Jest: 13747 passed, one failed, eight skipped.
- Full Jest suites: 697 passed, one failed, two skipped.
- Full Jest execution time: 665.45 seconds.
- The sole failure was the previously observed intermittent
  iOS SearchScreen downloaded-album-filter regression.
- Isolated SearchScreen regression: 32/32 passed across
  Android and iOS.
- Previously approved baseline exception applied.
- Intl validation clean.
- All 13 translation files validated successfully.
- Missing translation warnings increased from 2754 to 2923,
  corresponding to 13 new English keys awaiting Crowdin sync.
- Madge processed 935 files with 110 warnings and detected
  no circular dependencies.
- Git whitespace and changed-file scope checks passed.

## Known limitations

- The intermittent SearchScreen test failure remains unresolved.
- The existing Jest worker teardown warning remains.
- Symdex reindexing was unavailable during this session.
- Physical-device acceptance remains outstanding.

## Deferred visual enhancements — Issue #102

The owner approved implementing both dynamic diagrams together
during Issue #102 rather than separately during Issues #101
and #102.

Issue #102 must therefore include:

- Primary Seed lifespan range diagram.
- Recommendation context selection diagram.
- Immediate updates in response to settings changes.
- Shared lifespan range calculation rather than duplicated logic.
- Additional Tracks excludes the Primary Seed.
- Zero additional tracks means Primary Seed only.
- No AudioMuse-AI implementation-detail box.
- Consistent visual language, theming and accessibility.
- Combined physical-device visual acceptance.

The diagrams are no longer required for Issue #101 acceptance.

The future NPS Settings cog should navigate directly to
Radio Infinite Settings, initially expand the active style,
and return directly to the NPS on Back.

The cog itself remains outside Issue #101 scope.

## Outstanding work

- Stage 4 release APK build.
- Physical-device functional acceptance.
- Final Issue #101 acceptance and closure.
- Transfer diagram requirements into the Issue #102 plan
  when that plan is prepared or located.

Issue #101 remains open.
