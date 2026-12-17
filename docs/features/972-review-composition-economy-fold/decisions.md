# Decisions — 972 review-composition-economy-fold

Append-only. `open-questions@1` block opens the file's first block; entries
below it; decision rows as sub-items when closed.

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
```

## Open questions

- **Q1 — open** (2026-12-17, design-tier): the citation step's evidence source
  — do the synthesizer's ceremony-axes rows cite the `review-state` ledger's
  `GATE-RAN` marks, the `gate-receipt@1` receipts the producer run leaves, or
  both when both exist (and which wins for freshness)? 
  - searched: `rg -n "GATE-RAN" skills/review-change skills/pre-execution-review` + `runner unit-route --triage` receipts pending
  - researched: #825's own text names both carriers ("read the current gate
    receipt (`gate-receipt@1` / `GATER-RAN` marks)") — leaned receipt-first (the
    digest is the evidence the AC asks to fold), marks as the freshness
    fallback when no receipt exists
  - options: (a) receipt-first, marks fall back; (b) marks-first (cheaper, no
    re-derivation); (c) both always, freshness from the receipt's freshness
    codes
  - —
- **Q2 — open** (2026-12-17, design-tier): the compressed template variant's
  grammar home — inside the existing `unit-doc@2` format (a shorter spell of
  the same required fields) or a new versioned format (`unit-doc@3`)? 
  - searched: `rg -n "unit-doc@2" packages/agentic-workflow-schema/src packages/agentic-workflow-schema/README.md`
  - researched: #827's text says "pinned like the lane's other grammars" — a
    shorter spell inside `unit-doc@2` avoids a breaking format bump (IR6 forbids
    keeping both alive, so a new format would force migration of every live unit
    doc); the variant is declared in the doc-provenance grammar's own vocabulary
    if the readers need to distinguish it
  - options: (a) same format, shorter spell + pinned grammar; (b) `unit-doc@3`
  - —
- **Q3 — open** (2026-12-17, design-tier): the one-shot quote's emission point
  in `workflow-status` — the existing `next.alternatives` array, or a new
  field? 
  - searched: `rg -n "alternatives" packages/agentic-workflow-schema/src/index.ts` (line 177: published), `rg -n "alternatives" packages/agentic-workflow/src/runner/sensors/workflow-status.mjs` (written elsewhere)
  - researched: #826's body names the destination (`next.alternatives`); the
    array is the published vehicle — additive widening of its *contents*, never
    a schema break
  - options: (a) existing field, additive-widening entry; (b) new sibling field
  - —

## Decisions log

- **D1** (2026-12-17, unit-only): the unit doc's ACs keep the three origins'
  verbatim numbering mapped to AC1–AC10 as written above — recorded because
  the fold's slices each carry their origin's ACs "verbatim", and the mapped
  ACs are the testable form; the unit doc's AC section is the mapping's one
  home.
- **D2 (closes Q1)** (2026-12-17, unit-only): citation evidence = the
  `gate-receipt@1` receipt first (digest + freshness codes route staleness —
  `current` only passes; `missing/invalid/stale-manifest` → re-run finding);
  the ledger's `GATE-RAN` marks are the fallback carrier when no receipt
  exists, carrying mark provenance; #825's own text names both ("read the
  current gate receipt (`gate-receipt@1` / `GATE-RAN` marks)… with the
  receipt's digest as evidence"). Discarded: marks-first (would put
  re-derivable gate verdicts in an LLM pass's hands); both-always (feeds the
  step two sources for the same fact). Owner answer #825 proposal item 1.
- **D2a (closes Q2)** (2026-12-17, unit-only): the compressed template variant
  stays inside `unit-doc@2` — shorter sections, same required fields minus the
  expanded research/design half; the compressed shape is pinned as a fenced
  grammar (`compressed-lane@1`) declared in the unit doc template's variant
  note; IR6 forbids keeping two live formats; #827: "pinned like the lane's
  other grammars so the slimming is machine-checked, not a tone change".
  Discarded: `unit-doc@3` (a breaking format bump forcing migration of every
  live unit doc for a ceremony reduction).
- **D2b (closes Q3)** (2026-12-17, unit-only): the one-shot quote rides the
  published `next.alternatives` array as an additive-widening entry (`/unit-lane
  --fix <n>` alternative with no new schema field); #826's body names the
  destination; `next.alternatives: string[]` already published (schema
  `index.ts:177`). Discarded: a new sibling field (schema widening for a
  presentation change).
- **D3 (plan ask stage)** (2026-12-17, unit-only): none — no questions: every
  delta claim was settled by provenance (CLAIM-001..005 read from the lane's
  own rules and the triage block); the ACs are the plan's input, not
  re-decided; the empty-backlog line is recorded per PLAN.md §Stage 3.
- **D4 (S6 slot shape)** (2026-12-18, unit-only): the `ceremony-profile@1`
  slot the compressed-lane pieces map to is one scalar piece,
  `compressed-lane`, added to `CEREMONY_PROFILE_PIECES` (`paid | discarded`):
  `paid` = the charter opts into the `size_tier:small` compressed modulation
  (the `compressed-lane@1` grammar's pieces), `discarded` or an undeclared
  slot = the full `standard` ceremony, so no existing install changes
  behaviour. The slot is an adoption on the existing piece vocabulary —
  not a new contract version, not a new key family, not a per-tier map —
  because the block's grammar is `piece: adoption` lines and the compressed
  lane is a piece a charter pays or discards, exactly like `docs-step`.
  Discarded: a `ceremony-profile@2` bump (would force every live block to
  migrate for an additive slot, IR6); a `compressed-lane: <size_tier>` map
  (the size tier is a computed fact, never a charter answer); a catalog
  `stepPieces` entry (the compressed lane discards no catalog step — it
  keeps the same gates condensed).

## Path-protection records (unit 972)

Append-only rows the Tier 1 checkpoint gate verifies. See the
`path-protection-records@1` grammar in the turn contract
(`skills/orchestration-envelope/references/TURN_CONTRACT.md`).

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | tests/risk-tier-ceremony.test.mjs | P4 | 2026-12-18 | execute-phase | the P4 red-first case for S4/S7 lands in the suite that already protects risk-tiers.md (its obligation tag names that surface); it adds cases only and weakens no existing assertion
```

## residual-promise@1

A strictly additive surface this unit lands with no consumer yet: the
`compressed-lane` ceremony-profile piece (#827 S6). Its named planned consumer
is this unit's own `size_tier:small` modulation — the per-tier table's
compressed row (P4) and the `compressed-lane@1` grammar (P5) name the
`ceremony-profile@1` slot as the charter's adoption switch, and the lane reads
the slot from the guide's `## Project charter` block when it runs that row.

```text
residual-promise@1
surface | consumer | date | owner
compressed-lane | unit:docs/features/972-review-composition-economy-fold | 2026-12-18 | issue #827
```
