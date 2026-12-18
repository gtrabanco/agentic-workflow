# Baton — 1052-init-workspace-fresh-default

State: Active
Legs: 3 → 4
Phase: P4
Location: branch `feat/1052-init-workspace-fresh-default` @ 51a560909
Progress: P1 landed (UPGRADE.md gains `### The route split — the upgrade entry fields`, byte-verbatim from the body); P2 landed (route default inverted in `skills/init-workspace/SKILL.md` — Step 0's detection bullet is the scaffold-present trigger with one hop to `references/UPGRADE.md`, `## Progressive loading` opens with `**Default route — the fresh bootstrap.**`); P3 landed — `docs/workflow/SKILL_CONTEXT_BUDGETS.json` re-pinned for `skills.init-workspace`: `mainEstimateMax` 8331 → 8290, `mainLinesMax` 533 → 530 (ceil of the head measurement 7536 / 481 × 1.10, shrink source declared in `mainSources`); reference ceilings 6699 / 372 stand unchanged — the largest reference is still BOOTSTRAP_WRITE.md 6090 / 338, P1's UPGRADE.md 4635 / 270 fits inside; no other skill's ceiling moved. E11 (P1), E12 (P2), E13 (P3) in the unit doc.
Evidence: `docs/features/1052-init-workspace-fresh-default/SPEC.md` · its `## Log` `E` lines, never copied here
Gaps: phases P4–P11 unrun; review unattempted; no PR
Checks: `runner skill-context` exit 0 PASS 39 skills · `--routes --json` failures [] (14 routes) · `--documents` exit 0 (9 docs) · `runner promise-coherence` exit 0 · `bun test check-skill-context + budgets.route-ceilings` exit 0 (6 pass) · `bun test promise-coherence + journal.surfaces + doc-discipline` exit 0 (82 pass) · `bun test charter + needs-input + substrate` exit 0 (100 pass) · `bun test restatement-sweep` exit 0 (10 pass) · `bun scripts/skill-lint.mjs --skill init-workspace` PASS (0 findings) · `runner docs-generate --check` exit 0 · `runner restatement-sweep` exit 0 (6 rules / 15 files / 0 findings) · `runner phase-lint` PASS (fingerprint 9963e29d) · `runner unit-doc 1052-… validate` ok:true · `runner diff-guard --base 0b00e5876 --unit 1052-…` PASS (124 lines, 8 files)
Review: pending
Blockers: none

Notes: the corpus is still the 6-rule pre-expansion set (P4 seeds the guard-rail rows into `restatement-corpus@1` in `skills/audit-docs/references/RESTATEMENT.md`, D3 rows). `bun scripts/reading-coverage.mjs` FAIL 1 finding `unrowed docs/pre-spec/2026-12-18-1052-init-workspace-fresh-default.md` — pre-existing, P5 closes it. The budgets emitter (`runner budgets`) writes `routes`-shape rows only; the `skills` section has no emitter, so the manifest re-pin is a recorded hand edit.
