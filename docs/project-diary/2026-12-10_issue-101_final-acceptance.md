# Issue #101 — Final acceptance

Date: 2026-12-10

## Objective

Complete physical-device acceptance and formally conclude
Issue #101, configurable Primary Seed lifespan.

## Internal build

The owner built the release APK using the established
internal testing workflow:

    cd android
    ./gradlew assembleRelease

The APK was installed and tested on the owner's Android device.

Separate release-distribution signature and checksum
diagnostics were not collected.

## Physical-device acceptance

The owner confirmed all functional acceptance checks passed:

- All five collapsible Progression Style cards display correctly.
- Selection and expansion are intuitive and independent.
- Inactive styles can be configured without activating them.
- Lifespan controls and textual summaries work correctly.
- Hidden variance settings are retained.
- Settings persist across application restarts.
- Individual style reset restores factory defaults.
- Settings changes do not interrupt active RI playback.
- Newly assigned Primary Seeds use the configured lifespan.
- Natural Primary Seed rotation follows the configured lifespan.

The owner explicitly approved the collapsible card presentation.

Final visual refinement is deferred until Issue #102,
when both dynamic diagrams will be implemented together.

No further application changes are required for Issue #101.

## Implementation references

- Stage 1A: 0448bf21
- Stage 1B: c7bcb097
- Stage 2: 60a77a26
- Stage 3: 2c6d6935

## Automated validation

- TypeScript passed.
- Settings regression: 92/92 passed.
- Progression card statement coverage: 100%.
- Progression card branch coverage: 91.66%.
- Full Jest: 13747 passed, one failed, eight skipped.
- Known intermittent SearchScreen failure passed in isolation.
- Isolated SearchScreen regression: 32/32 passed.
- Previously approved baseline exception applied.
- Internationalisation and translation validation passed.
- No circular dependencies detected.
- Repository integrity checks passed.

## Known limitations

- Existing intermittent SearchScreen failure remains unresolved.
- Existing Jest worker teardown warning remains.
- Translation warnings await Crowdin synchronisation.
- Symdex reindexing was unavailable.
- Physical-device acceptance was performed on Android,
  not physical iOS hardware.

None prevents acceptance of Issue #101.

## Carry forward to Issue #102

- Configurable recommendation context.
- Additional Tracks excludes the Primary Seed.
- Source selection for additional tracks.
- Dynamic Primary Seed lifespan diagram.
- Dynamic recommendation context diagram.
- Consistent visual language across both diagrams.
- No AudioMuse-AI implementation-detail box.
- Combined visual refinement and physical-device acceptance.

Additional owner-requested enhancement:

Provide SABC templates within User-defined, allowing users
to copy an existing Progression Style and customise it
independently.

Proposed template semantics for confirmation during #102:

- Copy the complete effective source policy.
- Include lifespan and recommendation context settings.
- Do not modify the source style.
- Do not activate User-defined automatically.
- Do not maintain a live relationship with the source.
- Confirm before overwriting customised User-defined settings.

Whether templates copy factory defaults or current effective
settings remains to be explicitly confirmed.

The future NPS Settings cog remains a separate issue.

## Final verdict

All agreed Issue #101 acceptance criteria have been met,
subject to the explicitly approved baseline exception.

Issue #101 is accepted and ready for closure.
Issue #102 is the next development task.
