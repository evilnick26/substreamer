# Issue #079 — Jump to Now Playing Song in the Queue

Date: 2026-12-08
Status: Implementation and agreed validation complete

## Objective

Provide a quick way to locate the currently playing song within
the playback queue, particularly when browsing large queues or
using Radio Infinite.

## Investigation

- Examined existing queue rendering, player state, icon libraries,
  layout selection and automated test infrastructure.
- Confirmed that currentTrackIndex identifies the active queue
  occurrence, including when the same song appears multiple times.
- Confirmed that FlashList 2.3.2 supports scrollToIndex with
  centred positioning.
- Established that phone portrait and landscape share a queue
  implementation.
- Identified three additional tablet queue presentations:
  portrait, landscape and split view.
- Discovered that the existing phone queue header scrolls away
  with the queue contents.

## Decisions

- Use the Ionicons locate-outline crosshair.
- Position the control immediately before Shuffle where available.
- Centre the active queue entry wherever list boundaries permit.
- Keep the phone queue header permanently accessible.
- Scroll only on explicit user request.
- Do not alter playback, queue contents, playback position,
  repeat mode or Radio Infinite state.
- Disable the control when the active queue index is invalid.
- Develop directly on sanctifi, following the established workflow.
- Prioritise phone functionality over tablet functionality.
- Accept tablet support on a Best Efforts basis, subject to
  automated validation but without requiring physical tablet testing.

## Implementation

Added the crosshair control to all four queue implementations:

- src/screens/player/player-phone-portrait.tsx
- src/components/player/PlayerModeContent.tsx
- src/components/player/PlayerTabletLandscape.tsx
- src/components/player/PlayerTabletSplitview.tsx

Extracted shared queue navigation behaviour into:

- src/hooks/useQueueJump.ts

Each presentation retains its own FlashList reference.

Moved the phone queue header outside the scrollable list.

Added the English accessibility label and translation key,
using the established translation fallback behaviour.

Extended automated player tests to cover queue navigation,
duplicate song occurrences, invalid indices, orientation
and preservation of playback state.

No new application dependencies were introduced.

No changes were required to the playback engine, database,
queue persistence or Radio Infinite implementation.

## Validation

- Initial TypeScript validation: PASS.
- Existing phone regression tests: 136/136 PASS.
- Extended phone tests: 148/148 PASS.
- Initial physical phone acceptance tests: 11/11 PASS.
- Phone regression tests following shared-hook extraction: PASS.
- Existing tablet regression tests: 20/20 PASS.
- Tablet-specific crosshair tests: PASS.
- Final TypeScript validation: PASS.
- Madge circular dependency validation: PASS.

The parallel coverage run produced failures in seven test suites.

All seven affected suites were subsequently retested sequentially
with coverage enabled:

| Suite | Android | iOS |
|---|---:|---:|
| Home Downloaded | 18/18 | 18/18 |
| Search | 16/16 | 16/16 |
| More Options Sheet | 141/141 | 141/141 |
| Normalized Library Sync | Not required | 64/64 |

Sequential retest total: 414/414 PASS.

Resource contention was considered a likely explanation for the
original failures, but was not conclusively established.

No production code changes, weakened assertions or increased
test timeouts were required to obtain the successful retests.

Final release APK build: PASS.

Final physical phone smoke test following tablet integration
and shared-hook extraction: all checks PASS.

## Outstanding work and limitations

Physical tablet validation remains outstanding because no
tablet test device is available.

This limitation was explicitly accepted and is not a release
blocker.

No further implementation work is required for Issue #079.

## Conclusion

The feature meets its agreed acceptance criteria.

The implementation also delivers a persistent phone queue
header, improving access to existing queue controls.

Issue #079 is ready for closure following commit and push.
