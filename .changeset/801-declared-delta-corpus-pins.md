---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
"unit-lane": minor
---

feat(801): declared-delta corpus pins, and the Relay packet home becomes product state

The findings corpus was pinned by a frozen exact-equal block: every unit that
persisted, folded or reviewed a finding re-pinned the same numbers, so two units
in flight rewrote the same lines and every integration resolved the same
conflict. The pin is now data plus arithmetic.

- **`.agentic-workflow/corpus-deltas/`** — `base.json` (the frozen starting
  point, one commit and two counters) plus `deltas/<YYYYMMDD>-<unit>-<event>-<n>.json`,
  one file per corpus-moving event, disjoint by filename. The closed grammar is
  `contract`/`unit`/`event` (`persist`|`fold`|`review`)/`before`/`after`/`counts`
  (`findings`, `reviewMarks`)/`rowDigests`/`rationale`; anything missing,
  unknown or mistyped refuses closed naming the file and the field.
- **`scripts/corpus-delta-check.mjs`** — reproduces every declared delta by
  measuring the scanner (`src/findings-corpus/index.mjs`, imported never copied)
  at the delta's own two commits, then requires `base + Σ deltas` to equal the
  measured tree: a declared `+3` where the scanner measures `+2`, an
  unresolvable commit, a digest that matches no row, or a counted change with no
  declared delta each print one `CORPUS DELTA REJECTION —` line naming the file
  and both numbers. Registered in the local gate beside
  `docs-generated-projection`, offline and range-bound, so a prose-only push is
  covered.
- **The pin test computes** — `packages/agentic-workflow/test/findings-corpus.test.mjs` reads the
  carrier at runtime; the frozen asserts and their ~60-line provenance chain are
  gone, and the event's provenance lives in the delta file's `rationale`.
- **Base compaction** — documented in the carrier's `README.md`: absorb the
  chain into a new base past 24 delta files or when the gate step outruns its
  seconds budget, always as one ordinary unit.
- **The Relay packet home is product state** (owner re-scope) — `RELAY_ROOT` and
  the packet walker's default are `.agentic-workflow/relays/<unit-slug>/`, the
  gate receipt's sweep skips the carrier, and no shipped surface cites a host's
  path. `pi-web.mjs` keeps the integration seam (session marker, daemon
  endpoint); a host displays the packet through a symlink.
