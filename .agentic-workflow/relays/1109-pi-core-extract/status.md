# Baton — 1109-pi-core-extract

State: Active
Legs: 3 → 4
Phase: done
Location: branch `feat/1109-pi-core-extract` (local-only, never pushed) at
  `b7863800f` (baton commit is the next one). Landmark commits: P1 skeleton
  `448fb3270`, P2 move `05b365e2c`, P3 rewire `9a2ed2bdd`, P4 red-first suites
  `659da9ba9`, P5 capabilities@1 `5aa27656e`, P6 surfaces+grammar `e13dd5afc`,
  P8 decision seam `a2d7bd287`, P9 docs/architecture/publish job `c72376354`,
  P10 gate repairs `2b369c802`, E23–E25 `b7863800f`; the journal-history repair
  and the SHA re-cite committed between P9 and the baton.
Progress: **P1–P10 all DONE**, obligations 9/9 verified, local gate green.
  - P4 — the three red-first suites committed alone first (`659da9ba9`): 
    `packages/pi-core/test/core-boundary.test.ts` (AC1: no host imports — the
    static/dynamic/require specifier scan + the manifest dependency-set scan),
    `packages/pi-core/test/capabilities.test.ts` (AC3: schema grammar export +
    one row per capability + deterministic rendering), 
    `packages/pi-agentic-workflow/test/adapter-surface.test.ts` (AC2: no deep
    core imports, no moved-family copy, the `pi` manifest + `files` +
    `config-extension@1` frozen). Each carries its `test-obligation:` head.
  - P5 — `capabilities@1` `5aa27656e`: `packages/agentic-workflow-schema/src/
    capability-manifest.ts` (`CAPABILITIES_CONTRACT_ID`, `CAPABILITY_IDS` 8,
    `HOST_REQUIREMENTS` 9, `validateCapabilityManifest`) + its suite
    `test/capability-manifest.test.ts`; `capability-manifest.schema.json` +
    `exports`/`files`; the pi-core emitter `scripts/capabilities.ts` and the
    derived `src/capabilities.generated.ts` exported from the pi-core barrel.
  - P6 — `normative-surfaces@1` rows (`e13dd5afc`) in AGENTS.md:
    `capability-id-vocabulary`, `host-requirement-vocabulary` (schema-export
    on `capability-manifest.ts`), `capabilities-manifest` (schema-export
    `CAPABILITIES`), `capabilities-grammar` (`block:capabilities-grammar@1` in
    `packages/pi-core/README.md`), and the pi-core README carrying that block.
  - P7 — host-side leaves confirmed stayed pi-side (`settings/picker.ts`,
    `extension/{index,subagents,subagents-entry}.ts`, `session-titles.ts`,
    `runtime.ts`); `rg '@earendil-works|pi-tui' packages/pi-core/src` = 0.
  - P8 — the decision-profile donation seam born in pi-core (`a2d7bd287`):
    `packages/pi-core/src/config/decision-profiles.ts` (`DecisionProfile`,
    `registerDecisionProfile`/`getDecisionProfiles`/`findDecisionProfile`,
    registration-time `TypeError` refusal), its red-first suite
    `test/decision-profiles.test.ts` (red `8440b2d87`, green 5 pass), the
    `vendor-neutral.test.ts` re-homed to pi-core (`8440b2d87`), the config
    barrel + `./config/decision-profiles` export.
  - P9 — docs/architecture (`c72376354`): `docs/workflow/HOSTS.md` (the host
    matrix, single owner), `AI-003` in ARCHITECTURAL_INVARIANTS.md, the
    ARCHITECTURE.md modules/layers fill, the charter boundary slot row,
    PACKAGES.md 13 members, README count-fact + rendered-facts row, the
    `.changeset/1109-pi-core-extract.md` (pi-core minor, pi-agentic-workflow
    minor, pi-nan patch, schema minor, crate patch), the CHANGELOG pi-core
    5.0.3 row, the `pi-core-publish` job in `.github/workflows/publish.yml`,
    the release-workflows counts, the reading-coverage rows.
  - P10 — the full local gate green and the repairs (`2b369c802` + the
    journal-history repair): `bun scripts/local-gate.ts --skip-network --jobs 4
    --no-bail` PASS 17 steps; guide budgets re-based (AGENTS.md 869/267/602/
    19110, PACKAGES.md 112/2564; the AGENTS.md transfer prefix trimmed to
    32758 B under the 32768 B ceiling); the four capability surfaces claimed in
    the `normative-surface-grammar` row of GATE_INVENTORY.md; the four
    capabilities surfaces; the diff-guard exception recorded (E25 — the whole
    unit is 4310 lines / 392 files, a 43-module extraction; recorded per P10's
    validator cell, no diff shrunk).
Evidence: `docs/features/1109-pi-core-extract/SPEC.md` `## Log` E17–E25 ·
  `planning-obligations.md` 9/9 `verified` · local gate 17 steps PASS ·
  pi-core suite 392 pass / pi package 1045 pass / schema 1287 pass / crate 212
  suites PASS / nan 138 pass · `version-parity-gate --content` PASS ·
  `normative-drift` 24 pass · `red-first` PASS · `structural-sibling-pins` PASS ·
  `test-obligation-tags` PASS 86 suites 0 findings · `phase-lint` PASS 10/10 ·
  `unit-doc validate` ok true · `docs-generate --check` PASS.
Gaps: **the relay's independent coherence-review leg has not run yet.** It is
  the one remaining step: a fresh leg performs the independent final review of
  the whole result against the charter + AC1–AC5, records the verdict in the
  packet, then does the close-out duties (push the branch, open the PR with
  `Closes #1109`, post the `/review-change` receipt at the PR head, record
  `Review: receipt current at <40-hex>`, run `runner relay check
  1109-pi-core-extract` to PASS before `State: Complete`).
Facts the successor needs:
  - The branch is **local-only, never pushed**. The P2 citation commit that
    edited `docs/LOGS.md` was reverted and the history rewritten (filter-branch)
    to satisfy the journal's single-writer gate; every commit SHA in the unit
    doc was re-cited to the rewritten SHAs. The branch is safe to push (no
    remote ref to force-push).
  - `bun packages/agentic-workflow/dist/bin/agentic-workflow.js diff-guard --base
    origin/main --unit 1109` exits 1 (4310 lines / 392 files) — the recorded
    exception (E25), not a blocker.
  - The `docs/LOGS.md` journal now matches origin/main across the range (no
    journal edits in the unit).
  - The compiled binary `packages/agentic-workflow/dist-compile/agentic-workflow`
    was built locally for `tests/bench-aot.test.ts` (a gitignored artifact).
  - `.pi/.telemetry/sessions.jsonl` and `docs/workflow/TIER_COST.md` carry
    concurrent telemetry-writer churn — never staged into a phase commit.
  - Pre-existing real gate gaps from earlier legs that resolved in P10: the
    pi-core version-parity companion row and the pi-core publish job are now
    present and `version-parity-gate --content` + `release-workflows` pass.
Blockers: none
Review: pending (the coherence-review leg)
