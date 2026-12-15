# decisions.md — 976-telemetry-corpus-fold

open-questions@1
id | date | type | question | blocks | search-receipt | options | route
Q1 | 2026-12-14 | open-question | How does a per-phase row carry its identity so the sink's idempotence dedup never collapses two phases of one session (source spelling vs key change), and does `telemetry-sample` move to `@3` when no field is added? | the emission boundary (S1) and the schema widening (S2) cannot be written without the identity contract; a wrong choice silently drops the second row (issue #946 risk 1, #976 design decision 1) | INV-005 (dedup keys on `sessionKeyOf(source)`, session-only), INV-011 (#946's own wording: "the session's `source` identity carries the phase discriminator"), INV-001/INV-002 (the widening precedent adds fields; here no field is added) | A — source spelling: per-phase rows spell `source` as `pi:session=<id>#<phase>` (or `<id>@<phase>`), the identity string differs per row, no dedup-key change anywhere \| B — key change: `sessionKeyOf` becomes (session, phase) for `@3` sinks while `@1`/`@2` ledgers keep (session) — a versioned identity rule in `ledger.mjs` \| C — new column: a second discriminator column (refused by #946's own wording — `source` carries the discriminator) | Decide for me \| Explain the options | design
Q2 | 2026-12-14 | open-question | Per corpus cell, is the transcript an honest source, and what does the backfill do to an already-reconstructed row's null cells — in-place idempotent fill of reconstructed rows, or write-time-only (old rows keep null until a re-derivation)? | the backfill implementation (S5-S7) and the merge policy cannot be written without both answers; the honesty table is the unit's standing verdict (issue #948 AC1) | INV-009 (the census: tools derivable, mcps not, subcommands/skills partial), INV-012 (the honesty bar), the #624 merge dedups by session id and skips existing rows; #948's own AC3 text says only "a live row the session already wrote is never overwritten" | A — in-place idempotent fill: the merge updates an existing reconstructed row's null cells when the transcript derives values (reconstructed rows are not live; a second run writes the same cells = no-op) \| B — write-time-only: the derivation runs when a reconstructed row is built; already-merged rows keep null until the operator deletes and re-runs the documented re-derivation path \| cells: tools = honest (executed toolCall/toolResult names); mcps = not honest (catalog mentions are offers, not observations) → stays `null`; subcommands = partial (runner-door calls persisted); skills = partial (first-message `<skill>` only) | Decide for me \| Explain the options | design
Q3 | 2026-12-14 | open-question | Which carrier does the elapsed-time rollup take, and what retention policy governs it? | the named aggregate (S8-S10) cannot be written without the carrier; a persisted store without a rebuild rule drifts exactly when the derivation changes (issue #949 risk 1) | INV-007 (the engine derives at read time; its comment names the second-truth tension), INV-013 (the drift risk + absent-window rule), #949's own option list (docs/generated projection · machine-ledger class · named query view · read-time shrink) | A — read-time shrink: name the aggregate in the query engine (a first-class named answer with provenance fields: window, member count, sample set), persist nothing \| B — persisted derived projection under `.pi/.telemetry/rollups.jsonl` (machine-local, rebuilt on demand from the samples, rows cite derivation; retention: derive-only cache, never authoritative) \| C — `docs/generated/` projection (weakened: runtime data under a repo-tree emitter) \| D — machine-ledger class (a second ledger file next to tier-cost) | Decide for me \| Explain the options | design
D1 | 2026-12-14 | decision | Q1 | human-owner | ask_user form 78993f45-5890-4971-9faa-3fc9f519c99c ("explain") + chat answer "Q1 A" | **A — source spelling** — a per-phase row spells `source` as `pi:session=<id>#<phase>`; the identity string differs per row so the sink's dedup guard works unchanged (no `ledger.mjs` change, no versioned key rule); the phase column carries the value and the suite pins the invariant suffix == column; the suffix character `#` is pinned in the schema vocabulary once | discarded B (a version-keyed `sessionKeyOf` splits the identity rule by ledger version, needs a two-branch suite, and leaves two rows of one session sharing a `source` string — any future dedup by source re-introduces the collision bug); a new discriminator column is refused by #946's own wording ("the session's `source` identity carries the phase discriminator", INV-011) | unit-only
```text
recorded-exception (outside the open-questions@1 grammar — a guard-owned record, never a decision):
D4 | 2026-12-14 | guard-owned exception (recorded, never forced) | — | `runner diff-guard --base afdb9a790 --unit 976-telemetry-corpus-fold` exit 1: `DIFF-GUARD BREACH — 976-telemetry-corpus-fold` `Lines: 293 > 400 · Files: 12 > 8` (lines under the bound, files over it) — the range is slice 1 (P1+P2): schema vocabulary + export index + its suite + the regenerated `docs/telemetry/schema.json`, the accumulator + the wiring, and the seven suites that judge the contract | unit-only | no honest split exists: the source spelling `#<phase>` touches the grammar suite, the accumulator suite and the four pi wiring suites at once, and a P1/P2 cut would park a red head; nothing was shrunk, `--max-lines` was never raised, the guard's block is reported verbatim in the unit doc's `## Log` (E5) | splitting the phases further (does not reduce the base→head count); raising `--max-lines` (fix 356's own rule: that is forcing the number); trimming the suite (the anti-gaming failure the guard names) |
```
D2 | 2026-12-14 | decision | Q2 | human-owner | ask_user form 78993f45-5890-4971-9faa-3fc9f519c99c, answer "selected A_in_place_fill" | **A — in-place idempotent fill** — the merge updates an existing reconstructed row's null corpus cells when the transcript derives values; reconstructed rows are not live rows, so the AC "a live row the session already wrote is never overwritten" is untouched; a second run derives the same cells and writes nothing (the no-op AC holds by idempotence); fill only touches null cells — a cell a prior run already filled is never re-written | discarded B (write-time-only: already-merged rows would stay null forever unless the operator deletes and re-runs — the backfill's value would depend on manual re-derivation, and the ACs say a second run adds nothing, not that the first run adds less than it honestly can) | unit-only
D3 | 2026-12-14 | decision | Q3 | human-owner | ask_user form 78993f45-5890-4971-9faa-3fc9f519c99c ("explain") + chat answer "Q3 A" | **A — read-time shrink** — the rollup is a first-class named query answer (`telemetry query --rollup unit|pr`), one row per group carrying its provenance (window earliest-start→latest-end, member count, sample set); nothing persists, so the second-truth tension is dissolved by construction and the retention policy is trivially "nothing retained"; #949's own option list sanctions the shrink ("or the design chooses read-time-only and this unit shrinks to naming the aggregate") | discarded B (a persisted `.pi/.telemetry/rollups.jsonl` rebuilt on every read is decorative — the computation happened anyway; its only value is file access without the engine, a product call the owner did not make), C (`docs/generated/` projects repo sources, not runtime state), D (a ledger implies append-only truth; an aggregate that rebuilds is the opposite) | unit-only

## Decisions

- **D1 (2026-12-14, decided)** — slice 1's per-phase discriminator is the
  source spelling `pi:session=<id>#<phase>`; the dedup guard is untouched; the
  suite pins suffix == phase column.
- **D2 (2026-12-14, decided)** — the backfill fills an existing reconstructed
  row's null corpus cells in place, idempotently; live rows are never touched;
  absence stays `null`. Per-cell honesty verdicts ride the census (INV-009):
  tools honest · mcps `null` · subcommands/skills partial.
- **D3 (2026-12-14, decided)** — slice 3 takes the read-time shrink: the
  elapsed rollup is a named query answer with provenance, nothing persists,
  retention is "nothing retained".
- **D4 (2026-12-14, guard-owned exception)** — the diff guard's file count
  (`12 > 8`) is recorded as an exception, never forced: slice 1's contract
  touches the schema vocabulary, the accumulator, the wiring and seven
  suites in one behaviour change, and no honest split keeps the head green.
  Nothing was shrunk; `--max-lines` was never raised.
- **D5 (2026-12-14, decided in P2)** — the *usage corpus* (`subcommands`,
  `skills`, `tools`, `mcps`) stays session-wide across a phase slice: #855
  S13 asks which commands the session ran, a property of the session, not of
  one phase; slicing it would make a session's own first command invisible
  to its last row. The measured counters (tokens, turns, model_ms, tool_ms,
  the provider breakdown) and the model/provider majority slice per phase;
  the source identity carries the phase discriminator on the spine, never
  the nullable `phase` column (a disabled phase stat keeps its identity).
- **D6 (2026-12-14, decided in P4)** — the identity collision between the two
  writers is *named*, never merged away: `sessionKeyOf` keys the ledger's
  one-row-per-session guard on the source after its producer prefix, so a
  live per-phase row (`pi:session=<id>#<phase>`, D1) and a reconstruction of
  the same session (`pi:reconstruct=<id>`) are two keys and the merge appends
  beside the live row. The write receipt names that in a top-level
  `source_disagreements` list (`{session, existing, incoming}`), sorted, so
  the operator sees the same session spelled two ways before merging; the
  per-destination `jsonl`/`ledger` blocks keep the shape their own cases pin
  (`deepEqual`), and nothing is overwritten (D2 stands: a live row is never
  touched). A per-phase reconstruction stays out of scope (the unit's Future
  row), so a reconstruction keeps the session-id-only spelling.
- **D7 (2026-12-14, decided in P6)** — the write receipt's `jsonl` block carries a
  `filled` count beside `added` and `skipped`: the backfill's in-place fill is an
  observable outcome (how many existing reconstructed rows gained a cell), not a
  silent side effect. The block's other keys and shape are unchanged, and the
  destinations' blocks keep the `deepEqual` shape their own cases pin (D6).
- **D8 (2026-12-14, decided in P7)** — the rollup answer repeats the group key
  as `by` (`--rollup unit` answers `by: "unit"`, `rollup: "unit"`, and `groups`
  in the rollup shape) so a consumer reads one answer shape whatever flag asked
  for the grouping, and adds `elapsed_ms` at the group's top level beside the
  `window` object (a consumer reads the duration without opening the window).
