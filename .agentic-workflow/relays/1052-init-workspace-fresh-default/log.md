# Log — 1052-init-workspace-fresh-default

## Leg 0 (bootstrap — plan, not dispatched)

- Plan closed before this packet: unit doc validated (`ok: true`), scaffold-contract `SCAFFOLD OK` (ac-hash 98182ce4ded11f48), phase-lint PASS 11/11 (fingerprint 9963e29d), triage block pasted verbatim, ledgers frozen (planning-evidence 6 rows, planning-obligations 8 rows planned), decisions D1–D8 recorded.
- Owner answer at the relay seam: **relay legs** (ask_user c1bd39fe-bd2a-49c1-9e2b-9d16c751b376; unit decisions.md D6 records it).
- Model routing resolved (`runner relay tiers`): execute legs tier `cheap` → `nan/deepseek-v4-flash` (thinking off, source commands.execute-phase); coherence-review leg tier `strong` → `qdiv0/unlimited:z.ai/glm-5.3-flash` (thinking high, source commands.review-change).
- Transport resolved: `pi-web (auto: bridge present)`.
- Handover: charter + baton, 366 est / 17 lines (budget PASS, ceiling 1200/120).

## Leg 1 — phase P1 (relocate the upgrade-entry fields into UPGRADE.md)

- **Result:** P1 landed `b664641cf`. `skills/init-workspace/references/UPGRADE.md` gained `### The route split — the upgrade entry fields` before step 1 (line 9), carrying the body's route-split presentation (merge route, adapt-in-place route, abort route, the foreign-scaffold rule) byte-verbatim from `SKILL.md` lines 99–107. Body keeps detection plus pointer; P2 inverts the default. Move-only, zero function change (D2).
- **Checks:** `bun test packages/agentic-workflow/test/doc-discipline.test.mjs` exit 0 (21 pass); `bun scripts/skill-lint.mjs --skill init-workspace` PASS (0 findings); `runner skill-context --skill init-workspace` exit 0 · 7,573 est / 484 lines / 10 refs (unchanged at P1 — main measured only); `runner skill-context --routes --json` exit 0 · `failures: []`; `bun test packages/agentic-workflow/test/promise-coherence.test.mjs packages/agentic-workflow/test/journal.surfaces.test.mjs` exit 0 (61 pass); `runner phase-lint` exit 0 (fingerprint 9963e29d); `runner diff-guard --base 0b00e5876 --unit 1052-init-workspace-fresh-default` PASS (17 lines, 2 files); `runner relevant-files --base 0b00e5876` pass. `bun scripts/reading-coverage.mjs` FAIL 1 finding `unrowed docs/pre-spec/2026-12-18-1052-init-workspace-fresh-default.md` — pre-existing (reproduces on the stashed clean tree); P5's ledger row closes it.
- **Handoff:** leg 2 → phase P2 (invert the route default in `skills/init-workspace/SKILL.md`). Remaining gaps: P2–P11 unrun, review unattempted, no PR.
