# Baton — 963-relay-crate-ownership

State: Active
Legs: 6 → 7
Phase: P7
Location: branch `feat/963-relay-pi-package` @ b44187424 (local; not pushed)
Progress: P1–P5 complete and committed. P6 landed: `docs/workflow/CONFIG.md`'s `relay` row now carries both keys (`{ "seam": "relays", "transport": "auto" }`), §The Relay seam states the four values (`relays` default, `never`, `ask`, `inline`) and that a decided answer executes by code, a new §Transport section documents `relay.transport` (auto → extension → bridge → subagent, explicit values fail closed named, extension transports ride #859 through `auto` only), the four config-policy questions are answered in the page, and §A complete example file gained the `relay` block; `AGENTS.md`'s `normative-surfaces@1` was re-pinned (all three `block:relay-*@1` rows resolve, no row moved, the drift gate passes). The `relay-route` CONFIG.md case was re-pinned to the moved contract (red-first `7d9827ca0`, green `cfd69dba2`) and `docs/generated/units.md` was regenerated for the 963 roadmap row (`c9e252a47`).
Evidence: `docs/features/963-relay-crate-ownership/SPEC.md` · its `## Log` E1–E32 lines, never copied here
Gaps: P7–P8 open. P7: `bun scripts/local-gate.mjs` exits 0 at the unit's head. One known pre-existing red step: `crate-suite-bun` fails on `packages/agentic-workflow/test/doc.structure.test.mjs` (`owner parity (S11)` 140s timeout under the 120s suite bound; a second run passed) — recorded in the unit doc's Known pre-existing issues, not this unit's. P8: changesets for the three packages (schema minor, crate minor, pi minor) + roadmap row settle (after the PR exists). Pre-existing unrelated: `pi-nan-agentic-workflow` missing dist build.
Checks: relay-route 28 pass · crate relay + unit-route 170 pass · schema 1228 pass / 0 fail · pi package 1377 pass / 0 fail · red-first PASS (0 findings, 44 pairs) · `skill-context` PASS · `docs-generate --check` PASS after regeneration · `unit-doc validate` ok · `phase-lint` PASS (49cb78e1…) · `relay check` PASS
Review: pending
Blockers: none
