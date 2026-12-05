# Issue #084 — Settings housekeeping: implementation and validation

**Date:** 2026-12-05  
**Status:** Implementation complete, validated on Android, pushed; formal issue closure pending.  
**Implementation commit:** `7ecf3ff5` (`sanctifi`)

## Objective and decisions

Complete the seven-category Settings audit begun on 3 December. Reduce clutter without removing underlying capabilities or redesigning Settings. Developer Options must remain untouched. Preserve existing preferences, translations, services and APIs except for two explicitly authorised preference changes.

The scrobbling investigation was separated into #111. Listening History is temporarily hidden, not removed; #111 no longer blocks this issue. Navidrome scrobbling and Pano Scrobbler behaviour are not changed.

## Implementation

- Server & Account: hide Legacy Authentication switch and explanation.
- Appearance & Layout: promote Group Artist Releases by Type to its own section; hide Date Format, Song Cover Art, Artist Play Mode and Filters cards. Rename Display Synced Lyrics in NPS to Lyrics Without Leaving.
- Sound & Playback: hide Player Controls and Skip Intervals cards; retain Remote Controls and existing preferences.
- Radio Infinite: replace redundant subsection heading with Offline Behaviour and Track Duration; retain controls, explanations, reset actions and logic.
- Connectivity: unchanged.
- Storage: hide initiation of Download Full Library; retain active progress, cancellation, error handling and refresh actions.
- Library & Data: move Sync Library above Legacy Sync switch and its explanation, retaining status, transport, pause/resume/restart and offline information. Hide Listening History, Metadata Corrections and Cached Lyrics. Retain Backup & Restore and Shares.

Nine complete cards were hidden. Component implementations and underlying functionality remain in the codebase. No Developer Options changes.

### Preference migration

`layoutPreferencesStore.ts` now uses Zustand persistence version 1. Existing version-0 preferences are migrated once to `dateFormat: 'yyyy/mm/dd'` and `songCoverArtMode: 'perTrack'`; other saved values are preserved. Fresh installations and store resets use the same defaults. Year/month/day was already the date default; the existing slash-separated format was explicitly accepted to avoid unnecessary formatting changes. Per-track artwork replaces album artwork as the default.

Group Artist Releases by Type, Show Album Version and synced lyrics display already defaulted to enabled; no migration or override of existing choices was needed for these.

Investigation established that application backup/restore does not include layout preferences and that the global store reset uses initial state. A store-specific migration avoids altering shared startup migration infrastructure. Downloaded artwork caching already supports both cover tokens; no automatic cache refresh or invalidation was added.

## Validation

- Six new layout preference tests per platform cover fresh defaults, migration, unrelated preference preservation, missing legacy values, one-time migration and reset behaviour. Focused run: 54/54 passed across Android and iOS.
- Initial full sequential Jest run: 690 suites passed, four failed, two skipped; 13,194 tests passed, eight failed, eight skipped. All failures were obsolete UI expectations in DownloadedMusicCard and dedicated Radio Infinite Settings tests, duplicated across platforms. No timeout failures.
- Corrected RI heading assertions and Sound & Playback isolation assertions. Moved the three full-library confirmation pluralisation cases into the existing i18n suite, preserving translation composition coverage but no longer testing the inaccessible button-to-confirmation interaction. Added tests for hidden initiation, active preparation/release/playlist progress and cancellation (real progress store, mocked queue-clearing service). No production changes were needed to resolve these failures.
- Targeted rerun: six suites, 126/126 tests passed in 10.508 seconds.
- TypeScript `npx tsc --noEmit` passed; `git diff --check` passed.
- Final full `npx jest --runInBand`: 694 suites passed, two skipped; 13,208 tests passed, eight skipped, zero failures (13,216 total). Runtime 710.989 seconds; exit code 0. No new skips or relaxed timeouts.
- Android release build and upgrade installation validated by user. All 16 device acceptance checks passed, including Settings visibility/order, date/artwork behaviour, unrelated preferences, Developer Options, phone NPS Sleep Timer overflow and ordinary playback/RI operation. User described Settings as only slightly different and less cluttered. No physical iOS device validation claimed.
- Final implementation inventory: 14 files, 394 insertions, 157 deletions. Commit pushed successfully; local and remote `sanctifi` HEAD matched at `7ecf3ff5`, working tree clean.

## Limitations and deferred work

- Historical or incomplete downloaded artwork caches may need the retained manual Refresh covers action. No automatic refresh was introduced; this residual risk was explicitly accepted.
- Existing Sound & Playback reset logic sets Sleep Timer and skip interval button preferences false despite enabled store defaults. Phone overflow Sleep Timer is independent of this preference; tablet standalone controls are conditional. Hiding Player Controls removes the ordinary Settings route to restore those tablet buttons after reset. Preserve existing behaviour for #084; revisit during tablet NPS housekeeping. This is not a newly introduced reset implementation.
- Listening History restoration depends on the outcome of #111. No scrobbling architecture changes made here.
- No known release-blocking defects. Diary commit and formal issue closure remain administrative work at time of writing.

## References

- [Issue #84](https://github.com/evilnick26/substreamer/issues/84)
- [Issue #111 — scrobbling architecture investigation](https://github.com/evilnick26/substreamer/issues/111)
- [Implementation commit 7ecf3ff5](https://github.com/evilnick26/substreamer/commit/7ecf3ff5)
- Previous HEAD: `306512f8` (NPS implementation and final validation, #99).
