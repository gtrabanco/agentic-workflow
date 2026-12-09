# Planning obligations — feat/823-fused-inline-review

One row per normative behaviour, compatibility invariant, affected use case, and
required failure state. Shape owned by
`skills/pre-execution-review/references/LEDGERS.md`. Frozen at the cut except the
`status` cell: a row flips to `verified` only on a **foreground** run of its own
validator, with the evidence recorded where its `required-evidence` cell says.
Every row is `planned` at cut.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S2, S3, S12 | A `standard`-tier unit's review runs its applicable finder axes as **one** fused session, each axis still emitting its own fixed findings table, and the synthesized table's shape is unchanged (the fusion is session composition, never a table or checklist change) | P3, P4 | P3, P4 | crate `src/runner/ceremony/review.mjs` + `catalog.json`; `skills/review-change/SKILL.md` + `references/REVIEW_PROCESS.md` | `bun test packages/agentic-workflow/test/review.topology.test.mjs` exits 0 (the `standard` cases) and `bun test scripts/review-topology.test.mjs` exits 0 (the block and pointer cases) | `E` row in `## Log` naming both runs and their pass counts | verified |
| O2 | S4, S12 | A `high`-tier unit answers `mode: isolated` — one context-clean run per applicable pass, exactly as before this unit — and `--adversarial N` is isolated at every tier, overriding the tier's mode rather than composing with it | P3, P4 | P3, P4 | same as O1 | `bun test packages/agentic-workflow/test/review.topology.test.mjs` exits 0 (the `high` and adversarial cases) and `bun test scripts/review-topology.test.mjs` exits 0 (the adversarial invariant pin) | `E` row naming both runs | verified |
| O3 | S9 | The tier→session-topology mapping lives in machine config (`catalog.json` `reviewTopology`) with exactly one reader (`ceremony review topology <unit>`); a present-but-malformed declaration fails closed with a named receipt and a non-zero ceremonial exit, never a silent default | P3 | P3 | crate `src/runner/ceremony/review.mjs` + `catalog.json` | `bun test packages/agentic-workflow/test/review.topology.test.mjs` exits 0 (the declaration-shape and malformed cases) | `E` row naming the run and the observed exit code of the malformed case | verified |
| O4 | S7, S12 | Compatibility invariant — a unit with **no** recorded tier, and a catalog that declares **no** `reviewTopology`, both answer today's isolated topology; the `review` object's other ops (`create`, `read`, `due`, `read-summary`, `delete`, the append/set families) and `unit-route --triage` are byte-identical to the base | P3, P6 | P3, P6 | crate `src/runner/ceremony/review.mjs` | `bun test packages/agentic-workflow/test/review.topology.test.mjs` exits 0 (the absent cases) and `bun test packages/agentic-workflow/test/ceremony-review-due.test.mjs scripts/catalog.test.mjs scripts/activity-fusion.test.mjs` exits 0 | `E` rows for both runs, plus the differential receipt naming base-vs-change output for the untouched ops | verified |
| O5 | S8 | The fused default contradicts the isolation rule's **default** only: the reason (independence — the reviewing context did not author the diff) survives verbatim in the rule, and the documented fresh-conversation fallback stands | P4 | P4 | `skills/review-change/SKILL.md` | `bun test scripts/review-topology.test.mjs` exits 0 (the independence and fallback pins) | `E` row naming the run | verified |
| O6 | S10, S10a | The `verify` axis keeps its own context-clean session under the fused `standard` mode, and the emitted receipt names it in `isolated_axes` so no reader has to infer it | P3, P4 | P3, P4 | crate `src/runner/ceremony/review.mjs` + `catalog.json`; `skills/review-change/SKILL.md` | `bun test packages/agentic-workflow/test/review.topology.test.mjs` exits 0 (the verify-isolation case) and `bun test scripts/review-topology.test.mjs` exits 0 (the `standard` block row names `verify`) | `E` rows naming both runs | verified |
| O7 | S6 | No axis checklist and no classifier byte changes: the eight finder `SKILL.md` files, `skills/review-implementation/references/*` and `review-debt` are absent from the diff | P4, P6 | P4, P6 | this unit's diff | `git diff --name-only origin/main...HEAD -- 'skills/review-*'` names only the four `review-change` paths the unit doc's AC-S6 names (`SKILL.md` + `references/REVIEW_PROCESS.md`, `references/ADVERSARIAL_SETUP.md`, `references/PORTABILITY.md`) and no other `review-*` skill | the command's output recorded in an `E` row | verified |
| O8 | S5, S12 | The measured token delta is **recorded, never claimed**: the before-corpus is cited from the ledger the repo owns, the after-sample is a dated standing obligation with its trigger, and no fused-vs-per-axis number is asserted before a sample exists | P5, P6 | P5, P6 | this unit's doc | `rg -n "TIER_COST-CORPUS" docs/features/823-fused-inline-review/SPEC.md` exits 0 with ≥1 match | the `rg` receipt plus the ledger command's own output in an `E` row | verified |
| O9 | S11, §7 of the governing request | The declared docs surfaces ship currency through their emitters, never by hand: the `docs-generate` projection and the roadmap row, the changeset intent, the `review-change` row in `docs/workflow/SKILLS.md`, the `AGENTS.md` `normative-surfaces@1` registration, and the golden-fixture run-log row | P4, P5 | P4, P5 | `AGENTS.md`, `docs/workflow/SKILLS.md`, `.changeset/`, `docs/workflow/GOLDEN_FIXTURE.md`, `docs/ROADMAP.md` | `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0, `bun scripts/lint-changeset.mjs` exits 0, `bun scripts/normative-drift.test.mjs` exits 0, and `rg -n "review-topology" docs/workflow/GOLDEN_FIXTURE.md` exits 0 | emitter receipts and the `rg` output in `E`/`G` rows | verified |
| O10 | S7 | Verified **after** the change, not remembered from before it: `size_tier` is still published and `standard` still owes no full review pass — the two checklist items the issue asked to verify before designing | P6 | P6 | nothing (a re-read of the tree) | `rg -n "size_tier\|SIZE_TIER_KINDS" packages/agentic-workflow/src/runner/risk-tiers.mjs packages/agentic-workflow-schema/src/vocabularies.ts` exits 0 and `rg -n "^\| \`standard\` \|" skills/execute-phase/references/risk-tiers.md` exits 0 | both `rg` outputs in one `E` row, beside the cut-time `E1` re-read for comparison | verified |
| O11 | §8 of the governing request | Ledger close discipline: every row above ends `verified` on a foreground run or carries an evidenced `n/a`; a `planned`, `in-progress`, blank or `deferred` row blocks the handoff and its id is named | P6 | P6 | this unit's ledgers | `bun packages/agentic-workflow/bin/agentic-workflow.mjs scaffold-contract authoring docs/features/823-fused-inline-review/SPEC.md` exits 0 with `SCAFFOLD OK`, and `bun packages/agentic-workflow/bin/agentic-workflow.mjs verify docs/features/823-fused-inline-review/SPEC.md` exits 0 | both receipts in one `E` row | verified |

## Status legend

`planned` → `in-progress` → `verified`. A row whose behaviour is reopened by a
correction flips back **before** anything else is touched. `n/a` is allowed only
with the evidence its `required-evidence` cell names — a cited `path:line`, a
ledger row, or a contract — never as a way to close a row quietly.

The status cell carries the token alone (the ledger reader compares it exactly);
the receipts live in the unit doc's `## Log`, and this index is how a reviewer
walks from a row to its run:

| obligation | foreground receipt |
|---|---|
| O1 | `## Log` `E14` (both suites, 25 pass · 0 fail — the `standard` cases and the block/pointer cases) |
| O2 | `E14` (the `high` and adversarial cases, plus the adversarial invariant pin) |
| O3 | `E14` (the declaration-shape case and the five malformed-declaration cases, exit 2 `review-topology-catalog-malformed`) |
| O4 | `E14` (the absent-tier and absent-declaration cases) + `E6` (the differential: 20 `unit-route` runs and 7 `review` ops byte-identical, the `unknown-op` receipt the only requested delta) + `E14` (the review-object and catalog regression batch, 38 pass · 0 fail) |
| O5 | `E14` (the independence and fallback pins) |
| O6 | `E14` (the verify-isolation case in both suites) |
| O7 | `E14` (`git diff --name-only origin/main...HEAD -- 'skills/review-*'`: four `review-change` paths, no other `review-*` skill, no `review-implementation` path) |
| O8 | `E14` (`rg -n "TIER_COST-CORPUS"` → 2 matches) + `E10` (the corpus command: `insufficient-corpus`, every tier at 0 units — recorded, not claimed) |
| O9 | `E15` (`docs-generate --check` PASS, `lint-changeset` exit 0, `normative-drift` 24 pass) + `E8` (the golden-fixture row) + `E9` (`skill-context --routes`/`--documents`/`--skill` all PASS after the three declared re-bases) |
| O10 | `E14` (both `rg` reads answer identically to their pre-change `E1` counterparts) |
| O11 | `E15` (`scaffold-contract authoring` `SCAFFOLD OK`; `verify` `VERIFY PASS`, no violations) |
