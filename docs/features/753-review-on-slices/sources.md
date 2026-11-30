# Sources — 753-review-on-slices

One row per claim; a claim with no source is a defect (owner:
`skills/unit-lane/references/DESIGN.md` §Fixed output contract). Provenance search
receipts (2026-11-30): `rg -n -i "review[-_]due" packages/agentic-workflow/src
packages/agentic-workflow-schema/src skills/execute-phase` → no committed surface
carries the verdict machinery yet (expected: this is the adopt unit; #566's
spec.pender-record rule holds — docs/fix/566-upstream-corrected-instruction-bugs/SPEC.md:75).

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| INV-001 | The unit's acceptance sketch (AC1–AC4, test-enforced, machine-readable verdict, degradation naming) is the requester's own wording, pending the owner's at-planning confirmation | issue #753 §Acceptance criteria (user request) | owner answer | confirmed (as a sketch; acceptance is Q1's) |
| INV-002 | Tier→cadence mapping recommendation: high→progressive at each task boundary, standard→on-demand, passive→none; tier-conditional, never uniform; cut at plan time by a fixed table | docs/research/2026-11-28-review-on-slices-ab/README.md (§ The deterministic integration contract); evaluation verdict recorded on #753 (2026-11-28 comment) | repository + owner commentary | inferred — the owner's own cut is owed (Q2) |
| INV-003 | The verdict CLI lives in the row-97 ceremony family, not a new top-level subcommand; the family is object/op-shaped (`ceremony <object> <op>`) and a `review` object already exists | packages/agentic-workflow/src/runner/ceremony/index.mjs (REGISTRY + CEREMONY_OBJECTS); docs/research/2026-11-28-review-on-slices-ab/README.md §integration contract ("a new subcommand in the row-97 ceremony CLI family (`ceremony review-due <unit>`)") | repository | confirmed (family shape); the exact object/op placement is Q3's |
| INV-004 | Fail-closed-to-away semantics: a missing or failed tier assessment never infers `review_due` nor constructs a preflight transition — the machine reports the missing input as a typed receipt | #566 B3 clause 2 (verbatim in this unit's ## Specs S4); refusal-receipt precedent: schema-published refusal vocabularies (`WRITER_REFUSAL_REASONS`, `DOC_DEGRADATIONS` at docs/architecture/ARCHITECTURAL_INVARIANTS.md machine rows) | repository | confirmed |
| INV-005 | The sensor precedent for projector keys is `detail.risk_tier` (single classifier projected with kind/reason fields, pinned at `sensor-envelope-fields@1`) | packages/agentic-workflow/src/runner/sensors — SENSOR_CORE.md:98-103, 156-158 | repository | confirmed (precedent); the new field's name is coined — document-or-don't-coin applies (Q6) |
| INV-006 | The B3-3 ban is enforceable as a deterministic check over committed surfaces, with a narrow allowlist for known-bug citations; a benign shape is answered by an allowlist entry, never by silence | #753 AC4; IR13's allowlist rule (AGENTS.md Inviolable rules); the scan run this session shows the only `under_budget` hits are the 566 record, the research report, ROADMAP and this unit's own S5 citation | repository | confirmed (feasibility); the check's carrier is Q5's |
| INV-007 | The depth axis and the tier vocabulary already ship; review-due reuses the row-97 classifier and never re-declares a tier vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts:69-70; docs/ROADMAP.md row 97 | repository | confirmed |
| INV-008 | The executor consumes computed verdicts, not model judgment: `execute-phase`'s risk-tiers.md already keys ceremony per tier | skills/execute-phase/references/risk-tiers.md:75-77 | repository | confirmed |
| INV-009 | Enabling preconditions close `exists`: the slices (row 97/PR #387 delivered), the #441 dependency (closed completed), the frozen contract (docs/fix/566…SPEC.md:39-42) | docs/ROADMAP.md rows 97, 566; issue #753 §Dependencies | repository | confirmed |
| INV-010 | No out-of-scope creep: the `/flow` post-plan stop rules are #708's seam; SystemOne judge materiality is #444's substrate; depth stays row 97's | issue #753 §Out of scope (user request); ## Non-goals of this doc | owner answer | confirmed |
| INV-011 | The correction-budget baseline (`min(200, changed/2)`) is the shipped value review-due must be measured against, never the twelve-cycle strawman | docs/research/2026-11-28-review-on-slices-ab/README.md (§ results); unit docs/fix/258-harden-needs-input-contracts fix history | repository | confirmed |
| INV-012 | `#444`'s SystemOne signal is a recorded future consumer, deliberately not in v1 (shadow-only, may only advance, never skip/lower) | issue #753 §Dependencies (last row); issue #444 comment 2026-11-28 | owner answer | confirmed |

## Precondition closure

Every operational prerequisite resolved: classifier exists (packages/agentic-workflow/src/runner/risk-tiers.mjs — path read), schema package publishes vocabularies (packages/agentic-workflow-schema/src/vocabularies.ts:69), the ceremony family registry exists (src/runner/ceremony/index.mjs), the sensor core projects tier fields (SENSOR_CORE.md §process). No confirmed-absent prerequisite — nothing enters the four-option ask.

## Plan delta claims (CLAIM-*, plan stage)

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| CLAIM-001 | The runner/op registry places computation ops under a closed `<object> <op>` shape (`ceremony review due <unit>` cited as the design's chosen placement, D2) | packages/agentic-workflow/src/runner/ceremony/index.mjs (REGISTRY, CEREMONY_OBJECTS) | repository | confirmed |
| CLAIM-002 | A computation validator for the verdict exists in-repo precedent: the encoder/gate-receipt suites are the standard `packages/agentic-workflow/test/` suite per file | packages/agentic-workflow/test (suites beside changes, per the guide's verification section) | repository | confirmed |
| CLAIM-003 | The B3-3 ban candidate scan was run and undecided surfaces carry zero known-bug citation matches | grep recorded in the pre-execution E3 receipt conversation (2026-11-30 scan — and re-run `rg -c -i "under_budget"` pre-execution gate confirmed zero surface matches above the #566 record artifact, the research README and Roadmap.md:291) | repository | confirmed |
| CLAIM-004 | The executor's per-boundary hand-off is consumed at a per-phase boundary (WORKTREES/execute-phase: per-phase e) — a slice boundary is the phase boundary in this repo's executor face | skills/execute-phase (per-phase hand-off contracts); packages/agentic-workflow/src/runner/ceremony/progress.mjs (per-phase advances) | repository | confirmed |
| CLAIM-005 | The `detail.risk_tier` sensor projection precedent exists at SENSOR_CORE.md:98-103,156-158 | skills/workflow-status/references/SENSOR_CORE.md | repository | confirmed |
| CLAIM-006 | The AC-hash freeze (sectionText parser) is this session's recorded freeze token | local conversation ac-hash record 7327c1c7df8dc475b4f5a482b00e6e444093ef6cbb2ac1d9a8ce005cf39e7a60 (2026-11-30) | repository | confirmed |
| CLAIM-007 | The review-due surface sits on the ceremony review seam consumed by the executor, mirroring the relay closeout surface precedent | packages/agentic-workflow/src/runner/ceremony/review.mjs (module contract) | repository | confirmed |
