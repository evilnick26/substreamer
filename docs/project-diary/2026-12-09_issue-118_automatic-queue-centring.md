# Issue #118 — Automatic Queue centring

Date: 2026-12-09
Parent issue: #79
Implementation commit: e64909de
Status: Implementation and validation complete

## Background

Issue #79 introduced a manual crosshair control to centre
the currently playing song within the Queue.

Following successful physical device testing, an optional
automatic equivalent was proposed as a small follow-up.

Issue #118 was created as a native GitHub sub-issue of #79.

## Decisions

- Automatic Queue centring is configurable.
- Default preference is enabled.
- Setting is located in Sound & Playback, between Playback
  Mode and Playback Cache, under Queue Navigation.
- Preference persists across application restarts.
- Reset to Defaults restores the enabled preference.
- Automatic centring waits for Queue readiness.
- Automatic centring occurs once per Queue opening.
- Playback advancement and Queue mutations do not trigger
  additional automatic scrolling.
- Manual crosshair remains available in both modes.
- Empty queues and invalid active indices are handled safely.

## Investigation

Reviewed the existing Queue jump implementation, all four
player layouts, playback settings persistence, settings
presentation and FlashList readiness callbacks.

Identified the distinction between persistently mounted
phone Queue views and conditionally mounted tablet views.

## Implementation

- Extended the existing shared useQueueJump hook.
- Reused the scrolling mechanism introduced by issue #79.
- Used FlashList readiness notifications rather than timers.
- Added a persistent Boolean playback setting.
- Added QueueNavigationCard to Sound & Playback.
- Integrated the preference into Reset to Defaults.
- Updated all four player layouts.
- Used English translation fallbacks.

No new dependencies, database schema changes, playback
engine changes or Radio Infinite changes were required.

## Validation

Initial implementation:
- TypeScript: PASS.
- Git diff integrity: PASS.
- Translation validation: PASS, with existing warnings.
- Full Android and iOS regression suites: PASS.
- 694 test suites passed.
- 13,248 tests passed; 8 skipped; 0 failed.
- Regression execution time approximately 15 minutes.

The initial targeted test invocation unintentionally ran
the full regression suite. Subsequent validation used
explicit Jest test file paths.

Physical device:
- Release APK installed and tested on Poco F8 Ultra.
- User reported physical acceptance testing as PASS.
- Screenshots confirmed correct settings placement,
  enabled preference and centred currently playing song.
- Existing crosshair remains present.

Dedicated automated tests:
- Added 20 shared Queue hook test cases per platform.
- Added 5 settings persistence test cases per platform.
- Covered readiness, reopening, preference changes,
  playback advancement, Queue mutations, invalid indices,
  manual navigation and persisted settings compatibility.
- Android and iOS: 4 of 4 targeted suites passed.
- 250 of 250 tests passed, including existing store tests.
- Execution time: 7.236 seconds.
- TypeScript and final diff integrity: PASS.

## Outstanding work and limitations

- Physical tablet validation remains outstanding.
- Native iOS device testing has not been performed.
- Additional locale translations may be completed later.

These limitations do not block closure under the existing
project testing approach.

No further functional changes are currently required.

## Outcome

A small quality-of-life enhancement extending issue #79
without introducing another scrolling mechanism or
changing playback semantics.

Opinionated by default. Accommodating by choice.
