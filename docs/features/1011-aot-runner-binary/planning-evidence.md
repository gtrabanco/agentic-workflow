# 1011 — runner-aot-binary · planning evidence

One row per Engineering claim this change rests on. `authority-kind` is the closed
cell (`known | assumption | unknown | spec`); `freshness` is
`current | stale | not-applicable`; every row was sampled at the cut head
(`66182ce92`, 2026-12-17). Column order and vocabularies are owned by
`skills/pre-execution-review/references/LEDGERS.md` §1.

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | known | `bin/agentic-workflow.mjs` compiles AOT+trim under bun 1.5.0 (90.1 MB → 70.5 MB trimmed, 969 modules, ~0.9 s) and answers `config list`/`--help` correctly | issue #1011 spike evidence 2026-12-16 (owner answer); roadmap row 1011 | current at cut (host target only — other targets sampled at P5) | D1; O4, O6 |
| PE-002 | known | Bun's cross-compile set contains exactly the 8 targets the release matrix names; `Bun.build({ compile: "<target>" })` is the documented API | Bun single-file-executables docs (supported-targets table); Bun v1.2.21 release notes | current | O5 |
| PE-003 | assumption | bun ≥1.5.0 is required for `--aot`/`--trim` (local 1.4.5 `bun build --help` carries neither flag) | `bun --version` + `bun build --help` 2026-12-17 (INV-013); spike pins 1.5.0 | current at cut; re-verified when the workflow pins the exact minor | D5; O7 |
| PE-004 | known | the trim analyzer's shadow report is the size authority; the declared exception set is the extensions dynamic import | issue #1011 (spike findings + D4); AC2's gate | current | O2 |
| PE-005 | unknown | `bun check --aot --explain=trim`'s exact report shape is cited by third-party write-ups only; the primary source is the binary's own output at bun ≥1.5 | R3 gap (research receipt); ASSUMPTION-UNVERIFIED owner: P7's verification run samples it first | re-sampled at P7 before the trim receipt gate (O3) lands | O3 |
| PE-006 | known | the node gate legs and their dependency-graph rows live at `scripts/local-gate.mjs:278,485,494,627-667`; `scripts/portability-subset.json` declares the fallback subset | sources.md INV-002/INV-003 | current | O1 |
| PE-007 | known | the pi package's runtime resolution (`src/runtime.ts`) is consumed for spawning the runner by flow-command, workflow-tools, log-session-invocation, aw-index-command, conductor-command; pi-nan consumes it via peer dep | sources.md INV-010, INV-004 | current | O8 |
| PE-008 | known | the #1015 defect: argv-resolve main-detection answers silent exit 0 through the standard install path; `import.meta.main` fixes it | `bin/agentic-workflow.mjs:2525`; roadmap row 1011; issue #1015's reproducer table (forge) | current | O9 |
| PE-009 | known | hook installers (`shared-merge`, `docs-generated-merge`) resolve their script via argv[1] today; the execPath rewrite keeps the hook contract's files the same shape on disk | `src/writer/shared-merge.mjs`, `src/telemetry/merge-install.mjs` (INV-009 grep); D3 | current | O10 |
