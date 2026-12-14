# sources — feature/919-ac-discriminated-at

Every claim the SPEC or the plan asserts, with its source. The unit folder's
own citation closure (owner: `skills/unit-lane/references/DESIGN.md`,
`ask-dont-infer@1`).

| Claim | Source |
|---|---|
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
