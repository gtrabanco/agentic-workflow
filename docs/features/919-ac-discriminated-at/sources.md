# sources — feature/919-ac-discriminated-at

Every claim the SPEC or the plan asserts, with its source. The unit folder's
own citation closure (owner: `skills/unit-lane/references/DESIGN.md`,
`ask-dont-infer@1`).

| Claim | Source |
|---|---|
| INV-001 | The discriminated-at record is one annotation on the row the unit doc already writes, not a new carrier | design decision reasoned from the census receipt (INV-005); pending owner ratification (Q3) | repository | inferred |
| INV-002 | The annotation's three states: present / present-with-red / absent→advisory | design proposal shaped on the issue's two-state description (broken→red + restored green) | owner answer (issue #919 §What rule 2) | confirmed |
| INV-003 | The lane already writes E-lines citing commit shas — unit 556's E1/E5/E6 exemplify the red-commit → green-commit shape | `docs/features/556-engineering-interview/SPEC.md:180,207,208` | repository | confirmed |
| INV-004 | S5's admission rule is extendable prose — "no command, no claim" | `skills/verification-contract/SKILL.md` §Every criterion names its demonstrating command (S5) | repository | confirmed |
| INV-005 | The ad-hoc practice is thin: 40 E-lines, 4 discrimination-shaped | grep `rg -n "^- E[0-9]+ —" docs/features/*/SPEC.md docs/fix/*/SPEC.md`, 2026-12-14 | repository | confirmed |
| INV-006 | The check's verdict surface matches `test-obligation-tags`'s shape (exit 0/1, verdict line) | `packages/agentic-workflow/src/test-obligation-tags/index.mjs:719` | repository | confirmed |
| INV-007 | An obligation row's `verified` status is judged at review; the LEDGERS row contract owns the shape | `skills/pre-execution-review/references/LEDGERS.md` §2; `skills/verification-contract/SKILL.md` §Validation ladder | repository | confirmed |
| INV-008 | The graduation rule recomputes tiers arithmetically from the row's own scores | `docs/workflow/GATE_INVENTORY.md` §The rule; `packages/agentic-workflow/src/prose-gate-inventory/index.mjs:357-397` | repository | confirmed |
| INV-009 | A runner subcommand is wired via `RUNNER_COMMANDS` + `help.mjs` + an `export function main(argv, context)` module | `packages/agentic-workflow/src/runner/runner-commands.mjs:101`; `packages/agentic-workflow/src/test-obligation-tags/index.mjs:665` | repository | confirmed |
| INV-010 | The census's re-trigger: the findings corpus (or the single-repo-leak census) observing a second E2/E3-shaped false green in this repo's own history moves the row's tier | `docs/fix/383-measured-acceptance/SPEC.md` (the census that measured the class); D4's re-trigger | repository | confirmed |
| The two contract rules, verbatim | Issue #919 body §What (`runner forge-read issue 919`, 2026-12-14, owner gtrabanco, trusted-author) |
| Field data F1/F2 (montra-hr units 02/03) | Issue #919 body §What |
| Shape: grammar beside Evidence rows; machine check per #833's graduation table or a new GATE_INVENTORY row | Issue #919 body §Shape |
| Non-goals (no whole-suite mandate; no automatic mutation tooling) | Issue #919 body §Non-goals |
| Verify-before-designing items (S5 wording; E-line census; obligation interplay) | Issue #919 body §"Verify before designing (IR10)"; census executed 2026-12-14: `rg -n "^- E[0-9]+ —" docs/features/*/SPEC.md docs/fix/*/SPEC.md` → 40 total, 4 discrimination-shaped (e.g. `docs/features/558-quality-sensor/SPEC.md` E13) |
| S5's "no command, no claim" admission rule | `skills/verification-contract/SKILL.md` §Every criterion names its demonstrating command (S5) |
| Graduation rule (safety × recurrence ≥ 6 with checkability 3 → migrate; `cli` = deterministic check + per-run input) | `docs/workflow/GATE_INVENTORY.md` §The rule |
| #918 relationship ("does not depend mechanically, carriers converge") | Issue #919 §Shape bullet 3; roadmap rows 268–269 (`docs/ROADMAP.md`) |
| Tier `standard`, task size understood/contained/resumable | `runner ceremony tier classify` (empty-change → fail-closed upward), 2026-12-14 |
| Lane-collision: #919 in surface-unknown degraded rows; PRs #936/#941 occupy different surfaces | `runner batch-scheduler --json-only` output (source_revision eba487a0), 2026-12-14 |
| Roadmap 942 row already settled at PR #951 | `docs/ROADMAP.md` line 27; `runner docs-generate --check` exit 0, 2026-12-14 |
| Sensor NEEDS_INPUT names feat/855, not this branch | `runner workflow-status` stdout `needs_input.question`, 2026-12-14 |
| Memory probe degraded (session-ambiguity) | `runner memory probe`, 2026-12-14 — recorded per the memory protocol |
| The annotation grammar proposal and the `cli` carrier decision | SPEC §Design record (2026-12-14); owner ratification pending (Q3) |
| scripts/ naming convention (hyphenated `.mjs`) and the root-suite runner | `scripts/` listing; `AGENTS.md` §Verification "Running the root suite" |
