# Issue #97 — AMA stale server mapping cleanup investigation

Date: 2026-11-28
Status: Supported non-destructive cleanup verified; remaining investigation deferred.

## Investigation

Following yesterday's stale Skrillex mapping and today's #98 reproduction, queried AMA's track_server_map using a read-only PostgreSQL session. Today's unavailable ID `68vH4845RAHjyKJFD04Osv` mapped to Elton John — This Train Don't Stop There Anymore, from `2002 - Greatest Hits 1970-2002 (Compilation) CD2`, with default match tier and update timestamp 2026-09-18 15:28:42.144353. Product owner believed the compilation had been removed in favour of Super Deluxe releases. A separate pre-cleanup Navidrome absence result for this ID was not recorded in the session.

Yesterday's obsolete Skrillex ID `4M5vPK3MoaUMDtkph0I0iw` and surviving ID `7bCXKF0FSbBwvCA4VotQ1n` mapped to the same analysed item. This supplied a useful positive control for reconciliation.

## Supported cleaning operation

Discovered AMA's Cleaning section and ran per-server cleanup with **Also delete orphans from the catalogue** disabled. Task `ed8b9a5c-28b4-4fe4-8041-fcdc609617cd` completed in 11m12s.

| Reported metric | Count |
|---|---:|
| Media server tracks | 157,551 |
| Unique catalogue tracks | 154,611 |
| Stale server mappings unbound | 1,568 |
| Catalogue tracks on no server, retained | 645 |
| Orphaned tracks deleted | 0 |
| Stale not-analyzable markers removed | 0 |

Post-cleanup read-only verification queried all three known IDs:

```sql
SELECT * FROM track_server_map
WHERE provider_track_id IN (
    '68vH4845RAHjyKJFD04Osv',
    '4M5vPK3MoaUMDtkph0I0iw',
    '7bCXKF0FSbBwvCA4VotQ1n'
);
```

Exactly one record returned: the surviving Skrillex ID, default tier, unchanged item ID `fp_40671691abd9321424a5cbdf5ba149d397b4fdfa711354e762e` and surviving path. Both obsolete mappings were absent. No direct database mutation or full reanalysis was undertaken.

## Decisions and outstanding work

Use supported AMA cleaning manually following significant library deletions or replacements. Product owner confirmed the operation cannot be scheduled in AMA and will undertake this housekeeping manually. No bespoke reconciliation utility or scheduler currently justified.

Retain the 645 orphaned catalogue tracks (approximately 0.42% of catalogue) for now. Potential reuse of analysis on reintroduction and effects on recommendation/clustering behaviour remain unverified. Do not assume orphan deletion is necessary or harmless.

The three subsequent #98 device sessions completed 18 refills and 324 successful metadata lookups without an unavailable candidate. Encouraging evidence, not proof that all future stale IDs are eliminated. Client-side #98 resilience remains necessary.

#97 remains open for proportionate investigation of retained orphan behaviour and any residual reconciliation gaps. Its urgency is reduced by the verified built-in cleanup. #88 is not blocked by this deferred work.
