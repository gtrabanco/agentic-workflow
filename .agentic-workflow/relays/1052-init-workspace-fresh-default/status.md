# Baton — 1052-init-workspace-fresh-default

State: Active
Legs: 2 → 3
Phase: P3
Location: branch `feat/1052-init-workspace-fresh-default` @ 2d5af2b1e
Progress: P1 landed (UPGRADE.md gains `### The route split — the upgrade entry fields`, byte-verbatim from the body) and P2 landed — the route default in `skills/init-workspace/SKILL.md` is inverted: Step 0's detection bullet is the scaffold-present trigger (one-hop pointer to `references/UPGRADE.md`), `## Progressive loading` opens with `**Default route — the fresh bootstrap.**` and the bootstrap chain kept verbatim; the old route-split prose and the upgrade SERENA sentence left the body for their owners (UPGRADE.md §The route split, step 9). `runner skill-context --skill init-workspace` 7,573 → 7,536 est / 484 → 481 lines (10 refs), strictly lower as P2's validator demands. E11 (P1) and E12 (P2) in the unit doc.
Evidence: `docs/features/1052-init-workspace-fresh-default/SPEC.md` · its `## Log` `E` lines, never copied here
Gaps: phases P3–P11 unrun; review unattempted; no PR
Checks: `runner skill-context` · exit 0 PASS over 39 skills · `--routes --json` failures [] · `--documents` exit 0 · `bun scripts/skill-lint.mjs --skill init-workspace` PASS (0 findings) · `bun test journal.surfaces + charter + needs-input + substrate` exit 0 (114 pass) · `bun test promise-coherence + doc-discipline` exit 0 (68 pass) · `runner docs-generate --check` exit 0 · `runner phase-lint docs/features/1052-init-workspace-fresh-default/SPEC.md` PASS (fingerprint 9963e29d) · `runner unit-doc 1052-… validate` ok:true · `runner diff-guard --base 0b00e5876 --unit 1052-…` PASS (92 lines, 5 files)
Review: pending
Blockers: none

Notes: the manifest is NOT re-pinned yet — `docs/workflow/SKILL_CONTEXT_BUDGETS.json` still carries the #748-era ceilings (init-workspace 8,331 est / 533 lines; reference 6,699 / 372). P3 is the re-pin. Every other skill measured green at this head, so the re-pin is a headroom/precision pass, not a breach repair. `bun scripts/reading-coverage.mjs` FAIL 1 finding `unrowed docs/pre-spec/2026-12-18-1052-init-workspace-fresh-default.md` — pre-existing, P5 closes it.
