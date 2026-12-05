# Project Diary — 2026-12-05 — Issue #113

## Objective
Correct release Version placement before V1. Version describes the release, not its artist. Extend the improvement to sf-Home Recently Uploaded so updated editions are distinguishable.

## Investigation and decisions
- AlbumRow is shared by Artist Details, full Search Results and general album lists. Render Album (Year) Version on the primary line; artist alone on the secondary line.
- AlbumCard (grid) renders Album Version without introducing Year. Preserve existing layout and typography hierarchy.
- Initially investigated upstream Home rather than bespoke `sanctifi-home.tsx`; the first APK confirmed Artist Details but not Recently Uploaded. Corrected the scope in the second implementation.
- Bespoke Home retains artist above Album Version, existing date grouping and 20-release limit.
- Reuse existing ping-pong MarqueeText; Version uses smaller, normal-weight secondary text. Preserve underlying preference handling (#84 forces Version on). Compact Search Overlay, Album Details and Now Playing unchanged.
- Existing SQL projection and AlbumID3 conversion preserve Version. No database migration, additional API calls or dependencies required.

## Implementation
Modified AlbumRow.tsx, AlbumCard.tsx, sanctifi-home.tsx and their three test files. Trim Version and omit blank/missing values. Added SQL round-trip/offline rendering coverage.

## Validation
- Git diff check and TypeScript passed.
- 100/100 targeted tests, six suites across Android and iOS Jest projects (15.99 seconds). No physical iOS validation performed.
- Android APK device checks passed: Artist Details, Search Results, album grid, Recently Uploaded, typography, unversioned releases, marquee and scrolling performance.
- U2 Achtung Baby standard and Über Deluxe editions distinguishable. Home displays Blood Bank and Atrocity Exhibition 10th Anniversary Editions.
- Offline restart passed: Airplane Mode, offline notice, cached releases and Blood Bank Version retained.

## Development workflow decision
Use one consolidated copy-and-paste command block for investigation, implementation and validation; capture stdout/stderr in issue-specific /tmp files with descriptive headings and failure checks. User uploads the resulting file. Avoid redundant commands. Record convention in higher-level Project Instructions (user must apply the proposed text; not verified here).

Exception: ordinary APK builds retain `cd android` followed by `./gradlew assembleRelease`. User-facing releases retain their established dedicated procedure. Do not introduce unnecessary build wrappers.

## Completion
- Commit: `c5cfc06c` — fix: display Version alongside release titles (#113)
- Branch: `sanctifi`; push successful; clean working tree.
- Six files changed, 261 insertions, 65 deletions.
- GitHub issue #113 closed as completed with validation comment.
- No outstanding work within issue scope. Physical iOS validation and user-facing release not performed in this session.
