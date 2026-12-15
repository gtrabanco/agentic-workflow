# Research — 840-test-economy-ladder

## Sources inspected (repo-first; the request is a repo-internal policy change, so the domain is the repository's own evidence)

- **R1** — repo-answered — *the migration set's real size* — `rg -l "packages/agentic-workflow|packages/pi-agentic-workflow" scripts/*.test.mjs | wc -l` → **111** files reference package paths (the issue claimed "112 test `packages/*/src/*`", "64 to migrate"); the derived set is the plan step's job, reconciled against this count.
- **R2** — repo-answered — *the ladder's measuring surface already exists in pieces* — `scripts/red-first.mjs` owns the commit-order gate (IR4's); `scripts/test-impact.mjs` (imported by the runner's `test-impact` service) owns the set derivation the ceiling reuses; `scripts/structural-sibling-pins.test.mjs` pins the sibling pairing. `scripts/test-budget.mjs` is absent — confirmed.
- **R3** — repo-answered — *the wall's current shape* — `scripts/local-gate.mjs` runs a bounded worker pool (`--jobs`, one worker per CPU capped at 4 by default, `--bail` default) with per-suite 120s wall-clock bounds and the `scripts/test-timeout-allowlist.json` measured-evidence escape; the guide (`AGENTS.md` § Where the gate runs) documents the wall context. No wall report naming slowest suites exists yet (`rg -n "slowest" scripts/local-gate.mjs` → none).
- **R4** — repo-answered — *the issue's numbers against today's tree* — `ls scripts/*.test.mjs | wc -l` → 160 suites in `scripts/`; package test dirs hold 279 suites total. The issue's "155/43/112/266" counts drifted since 2026-12-09; the derived set must be re-derived from imports, never copied.

## Uncertainties stated

- Which of the 111 package-importing suites are the documented CLI-integration exceptions (the issue's "8 pairs") — a per-suite read at plan, never assumed from the issue's names.
- Whether `packages/pi-agentic-workflow/test/` (staged/bundled copies read by its suites) can absorb scripts-side suites without breaking its staging rules — checked at plan before any move into it.

## Gaps recorded

- None blocking: every design question the issue leaves open is either owner-settled (the honest conflict, the ladder semantics) or design-tier (Q1's trend-report home — routed to design).
