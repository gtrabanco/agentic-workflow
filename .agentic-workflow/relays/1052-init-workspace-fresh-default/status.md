# Baton — 1052-init-workspace-fresh-default

State: Active
Legs: 1 → 2
Phase: P2
Location: branch `feat/1052-init-workspace-fresh-default` @ b664641cf
Progress: P1 landed — `### The route split — the upgrade entry fields` added to `skills/init-workspace/references/UPGRADE.md` before step 1, byte-verbatim from the body's route-split presentation; body keeps detection plus pointer (P2 inverts the default). UPGRADE.md 256 → 270 lines. E11 recorded in the unit doc.
Evidence: `docs/features/1052-init-workspace-fresh-default/SPEC.md` · its `## Log` `E` lines, never copied here
Gaps: phases P2–P11 unrun; review unattempted; no PR
Checks: `bun test packages/agentic-workflow/test/doc-discipline.test.mjs` · exit 0 (21 pass); `bun scripts/skill-lint.mjs --skill init-workspace` · PASS; `runner skill-context --skill init-workspace` · exit 0 (7,573 est / 484 lines / 10 refs); `runner phase-lint` exit 0; `runner diff-guard --base 0b00e5876 --unit 1052-init-workspace-fresh-default` PASS (17 lines, 2 files)
Review: pending
Blockers: none

Note: `bun scripts/reading-coverage.mjs` FAILs 1 finding `unrowed docs/pre-spec/2026-12-18-1052-init-workspace-fresh-default.md` — pre-existing (reproduces on the stashed clean tree, not from P1); P5's ledger row closes it.
