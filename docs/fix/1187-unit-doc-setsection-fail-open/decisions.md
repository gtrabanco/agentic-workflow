# decisions — 1187-unit-doc-setsection-fail-open

Append-only open-questions ledger. The `open-questions@1` block is unfenced
(the reader skips fenced examples — the block must be raw pipe rows). Grammar
and route owner: `skills/orchestration-envelope/references/TURN_CONTRACT.md`
§Open questions; the reader is the `needs-input` sensor.

open-questions@1
id | date | type | question | blocks | search-receipt | options | route
D1 | 2026-12-31 | decision | (design, no-question) The face-set the contract declares: the four unit-doc editing ops (create, setSection, evidence, progress) wired with validate-before-write, or only setSection? Siblings from the same defect family (the `manifest` skillAdd/skillRemove and `changelog rowAdd` arms print a fail receipt and exit 0) — re-point them or leave them? | P2/P3's scope — one file extra in the diff either way | probes E1/E2 (Session, /tmp/aw1187*) — all four unit-doc writers are write-then-validate; `Manifest.ts:109/172` + `Changelog.ts:92` do write-then-validate with no exit wiring; the `section` service has its own refusal contract (`SECTION REFUSAL —`, exit 2) | four unit-doc ops + CLI exit wiring only (recommended: the issue's own two faces live exactly here; the siblings are a 2-line grep away but their arms are separate services) \| also the manifest/changelog arms (scope grow, needs a separate unit per D1's narrow-scope answer) \| the `section` service too (already refuses up front, nothing to do) | design
D2 | 2026-12-31 | decision | (design, no-question) The wire form the writer takes on a bad body: fill-then-refuse (validate the merged content before writing, refuse with a typed refusal and byte-unchanged file), or refuse-then-fill (a named post-state, writing only what validates)? | P2's shape and the suite's assertions | S1's own quote (the issue's Expected section) names both: "refuses (throw or receipt `ok:false` with a nonzero exit ...)" and "The splice windows are computed from line-anchored indexes"; the locator's contract (`replace` returns `{text, range}`; a refusal happens on {}\B or BAD_SELECTOR before any write) | fill-then-refuse (recommended: the issue names a receipt; the merged content is validated before the write; a bad body answers `ok:false` with the file byte-unchanged; the CLI turns it into a nonzero exit; a fully-corrupted doc (`NO_MATCH`) refuses like `doc edit` does (`SECTION REFUSAL`, exit 2)) \| refuse-then-fill (degrades: the caller cannot see the body it was refused) \| only repair in the CLI (leaves the SDK seam fail-open again, the exact defect S1/S4 name) | design

decision-scope@1 (assumptions)

## Assumptions

- assumed 2026-12-31 — Reasoning effort recorded in the stamp's `created_by`
  is "maximum" (the Shipping block's host value; correctable).
- assumed 2026-12-31 — The `docs/fix/17-…/SPEC.md` field corroboration needs
  no further work in this unit: the corruption was already repaired by hand in
  that carrier; the unit's re-read at P3 confirms no residual corruption (E5).

## Decision rows

- **D1 (2026-12-31) — the face-set + wire form, the design gap resolved.**
  The owner answered the SPEC this turn, narrowing the scope: the four
  unit-doc editing ops + the CLI exit wiring; the `manifest` and `changelog`
  arms stay out (OB7's pinned boundary). Wire form D2: fill-then-refuse.
- **D2 (2026-12-31) — the diff-size exception, recorded in advance** (the
  shape fix 285's D-285-2 models). P0's three docs commits already exceed the
  400-line ceiling on docs alone (519 lines / 5 files at the guard run this
  turn); P1–P3 add the paired red-first suite, the writer seam and the CLI
  wiring, all in the same two source files the issue names plus the sibling
  suite — an honest split was attempted (SPEC / ledger / row are separate
  commits already) and the remainder is irreducible without deleting
  comments, docs or tests, which is forbidden. The real count is recorded in
  the Evidence rows per phase; no budget was gamed and nothing is shrunk.
