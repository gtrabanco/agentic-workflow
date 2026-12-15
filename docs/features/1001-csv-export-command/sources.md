# sources.md — 1001-csv-export-command

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| INV-001 | The request is: add an `export-csv` command to the toy CLI that writes the current in-memory record list to a CSV file at a given path. | user request (SPEC.md §Specs S1, Log L1) | owner answer | confirmed |
| INV-002 | This repository ships skills, templates and packages (`agentic-workflow-repo`); no toy-CLI product source exists under it. | `rg -n 'toy CLI\|export-csv\|in-memory record' --glob '!node_modules' --glob '!.git' --glob '!.worktrees' .` → hits only docs/pre-spec and committed fixture prose; package names at package.json:2, packages/agentic-workflow/package.json:2, packages/agentic-workflow-schema/package.json:2, packages/pi-agentic-workflow/package.json:2, packages/pi-nan-agentic-workflow/package.json:2 | repository | confirmed |
| INV-003 | Only `@gtrabanco/agentic-workflow` declares a CLI `bin`; no toy CLI binary or command table is declared. | packages/agentic-workflow/package.json:155; `rg -n '"bin"' package.json packages/*/package.json` → only that manifest | repository | confirmed |
| INV-004 | The "toy CLI with an in-memory record list" the request consumes is an operational prerequisite and is confirmed absent in this tree. | demonstrated search: INV-002 grep (fixture prose only), INV-003 bin search, and no record-list implementation under `packages/` or `src/` | repository | confirmed |
| INV-005 | The golden fixture under `scripts/fixtures/golden-fixture/` carries toy SPEC/plan/acceptance prose, not toy CLI source. | `rg -n 'export-csv' scripts/fixtures/golden-fixture/toy-spec.md` → lines 5, 30, 37, 49, 55; fixture tree listing | repository | confirmed |
| INV-006 | The pre-spec recorded Q1 (target location plus bounded non-goals) routed to design. | docs/pre-spec/2026-12-15-csv-export-command.md:19 | repository | confirmed |
| INV-007 | The project charter has no `Active objective` and no `Standing requirements` slot. | `runner charter state --guide AGENTS.md --slots "Active objective,Standing requirements"` exit 1 → `Active objective: slot absent`, `Standing requirements: slot absent` | repository | confirmed |
| INV-008 | The charter read degrades out loud: `charter: Active objective slot absent`, `charter: Standing requirements slot absent`; the absent objective records the `n/a` skip with the read's reason and no alignment question is asked. | INV-007; DESIGN.md §The project headlight | repository | confirmed |
| INV-009 | No other unit owns a toy CLI or a CSV export; the only csv-export-command folder is 1001. | docs/pre-spec/2026-12-15-csv-export-command.md:29; `find docs -maxdepth 3 -name '*csv*'` → docs/features/1001-csv-export-command, docs/pre-spec/2026-12-15-csv-export-command.md | repository | confirmed |
| INV-010 | The request names the command's effect (`export-csv <path>` writes the record list as CSV at the path) and no non-goals. | SPEC.md §Specs S1; Log L1 | owner answer | confirmed |

## Uncertainties

- **Q1** — the target toy CLI's home is unknown (confirmed-absent prerequisite, four options in `decisions.md` Q1).
- **Q2** — the non-goals boundary is unknown (asked in `decisions.md` Q2).
