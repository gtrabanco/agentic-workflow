# Baton — 972-review-composition-economy-fold

State: Active
Legs: 8 → 9
Phase: P9
Location: branch `feat/972-review-composition-economy-fold` @ 3048a5d26
Progress: P1 (slice 1 / #825 gate citation), P2 (slice 1 / #825 S2 — spec-drift's
residual judgment surface folded into `review-verify`), P3 (slice 1 / #825 S3 —
`prose-gate-inventory` re-triage), P4 (slice 2 / #827 S4+S7 — the `size_tier:small`
compressed-lane row in `risk-tiers.md`'s per-tier table + the expanders'
fail-closed re-route sentence + the size-tier consumer row), P5 (slice 2 / #827
S5 — the compressed template variant: the fenced `compressed-lane@1` grammar
block in `docs/features/_TEMPLATE/SPEC.md` + its export twin
`template/docs/features/_TEMPLATE/SPEC.md`, the `compressed` shape in the schema
package's `UNIT_DOC_SECTION_SHAPES`, `DOC_SHAPE_FORMAT_ALIASES` mapping it to
`unit-doc@2` per D2a), P6 (slice 2 / #827 S6 — the `ceremony-profile@1` slot:
the `compressed-lane` scalar piece in `CEREMONY_PROFILE_PIECES` per D4, the
README block row, the `docs/workflow/MIGRATION.md` additive-slot entry, the
`residual-promise@1` row, the GATE_INVENTORY ceiling re-base), P7 (slice 3 /
#826 S8+S10 — the one-shot quote first in `triage-issue`'s presentation: the
fenced `one-shot-quote@1` block before `4. **Classify**`, the `**quoted**` /
`**not-quoted**` outcome naming each unmet condition, the per-unit consent gate,
the unchanged six-condition paragraph, the `SKILL.md` pointer one hop from the
reference), P8 (slice 3 / #826 S9 — the sensor half: `workflow-status` gains
`oneShotRouteSignal(sizeTier)` quoted when `detail.size_tier.size_tier
=== "small"` and the newest `docs/pre-spec/*.md` `pre-spec@1` block declares
`questions: none`, the additive `/one-shot` entry appended to
`next.alternatives` after the repair-signal continuations with `recommended` /
`tier` / `reason` / `candidate_count` untouched, the unmet condition named in
`detail.workflow_observations` otherwise; the risk-tier computation hoisted
above the `next` construction so the size tier is read once; `SENSOR_CORE.md`
gains the `next.alternatives` one-shot signal section and `SENSOR_SIGNALS.md`
names it as signal 20; the workflow-status reference ceiling re-based
3212→3552 by ceil(3229 × 1.10) with the growth source named) landed. Red →
green evidence in the unit doc Log (E8–E15, P5–P12). Obligations O1–O12 set
`verified`, O11 (S9) now verified. P9–P11 unexecuted.
Evidence: `docs/features/972-review-composition-economy-fold/SPEC.md` · its
`## Log` `E` lines (E8–E15), never copied here
Gaps: P9–P11 phases unexecuted (P9 next — cross-slice prose + documentation
currency: the touched READMEs, GATE_INVENTORY's citation map, TIER_COST notes,
the lane's STEPS branch, the normative-surfaces/rendered-facts rows; validator
`bun scripts/local-gate.mjs` exits 0 — docs-language, skill-lint,
normative-drift, skill-context budgets inside), then P10 (verification: full
local gate), P11 (release settle after the PR exists), then the leg-12
coherence review. The fold's `triage-issue` presentation + `workflow-status`
Integration-surfaces row now reads `done (S8 … S9 …)`.
Checks (at this head): `bun test packages/agentic-workflow/test/workflow-status-one-shot-route.test.mjs`
6 pass / 0 fail · `workflow-status-sensor.test.mjs` 92 pass / 0 fail ·
`next-step-ranking.test.mjs` 29 pass / 0 fail (`--timeout 30000`) ·
`workflow-status-compact.test.mjs` 13 pass / 0 fail ·
`workflow-status-pre-execution` + `workflow-status-retention` +
`continuation-discipline` 18 pass / 0 fail · `normative-drift` +
`vocabulary-parity` 62 pass / 0 fail · `doc-discipline` (`docs-language`) +
`check-skill-context` 22 pass / 0 fail · `test-obligation-tags` 24 pass / 0
fail · `structural-sibling-pins` 8 pass / 0 fail · `inviolable-rules` +
`runner.sensors` 28 pass / 0 fail · `skill-lint` + `review-topology` +
`budgets.route-ceilings` 42 pass / 0 fail · `review-citation` +
`triage-one-shot-quote` + `triage-rescope` 49 pass / 0 fail ·
`skill-context --skill workflow-status` PASS (reference 3229 est / 212 lines
inside 3552) · `skill-context --documents` PASS (9 budgeted documents) ·
`phase-lint` PASS (11 phases, fingerprint `739b88fc…` unchanged) ·
`unit-doc validate` ok:true · `red-first` PASS (44 pairs, 0 findings) ·
`docs-generate --check` PASS · crate suite `bun run test` 201 files pass (one
load-flake in `doc.docops.test.mjs` on the first parallel run, green standalone
and on re-run).
Review: pending
Blockers: none
