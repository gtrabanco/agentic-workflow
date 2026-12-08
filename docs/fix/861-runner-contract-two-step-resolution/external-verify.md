# External verify — fix/861-runner-contract-two-step-resolution

Run 2026-12-08 (full verdict — no prior `EXTERNAL VERIFY` receipt existed for
this unit). Read-only run: no commit, no push, no branch, no forge write; the
only file written is this receipt.

```text
EXTERNAL VERIFY — base: a14c799e7adc0bcf56749659f8a167af3c1c1043 · head: 6e096b79007ec94fdf0f18fc1b2d4c4121a61e44
Blockers: 1 — docs/fix/861-runner-contract-two-step-resolution/SPEC.md:361 (Obligation O8) and :326 (task P4's validator): the declared validator `bun scripts/docs-generate.mjs --check` cannot run. Reproducer: `bun scripts/docs-generate.mjs --check` → `error: Module not found "scripts/docs-generate.mjs"`, exit 1. Base-vs-head: `git cat-file -e origin/main:scripts/docs-generate.mjs` fails — the forwarder was deleted in 419d58925 (#858), an ancestor of origin/main, and this SPEC is absent at base, so the claim never held there (change-caused). Stability: the probe reads only this unit's own ledger row and task line; no other file is touched, and the same stale spelling in older merged SPECs is frozen history this probe never reads. The obligation's intent does reproduce through the surviving route `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` → exit 0, `verdict: PASS` (3 files, 0 stale), which is what `## Log` G5 recorded. Smallest action: reword O8's and P4's validator to the runner route (`runner docs-generate --check`), keeping the recorded evidence — route to /aw-local-apply.
Advisories: 5 — (1) docs/fix/861-runner-contract-two-step-resolution/SPEC.md:124 — AC-S1's observable "the roadmap row for issue #861 reads the unit in progress" is false at head: docs/ROADMAP.md:295 reads `done · [#889]`; advisory because the transition is gate-mandated (docs/workflow/LANE_FLOW.md:296 — a unit doc carrying a PR URL must have `done · [#N]`), `roadmap check …/SPEC.md` exits 0 here, and the criterion's intent ("the unit is applied") holds; the frozen wording is prose superseded by the close-out, not a failed check. Smallest action: reword the observable to "names this unit (`in-progress` at cut, `done · #N` once the PR exists)". (2) docs/fix/861-runner-contract-two-step-resolution/SPEC.md:283 and :445 — record `test-impact --base a14c799e7` as `targeted (1 executable path, 6 suites)`; re-run at head answers `targeted`, 2 executable paths, 7 suites (`scripts/release.test.mjs` joins because the changeset and the projection manifest landed after E5 was recorded); the verdict word matches, only the counts are stale, and all seven suites are green here (release.test 68/0, skill-parity 8/0, check-skill-context 1/0, guide-split 17/0, promise-coherence 44/0, shared-doc-merge 18/0). (3) docs/fix/861-runner-contract-two-step-resolution/SPEC.md:487, :506, :511, :524, :530 — receipt lines G6–G10 carry no `HEAD <sha>` (G1–G5 do), so `agentic-workflow verify …/SPEC.md` refuses with 5 `receipt-malformed-head` violations; advisory because no AC, obligation, task or gate step of this unit invokes `verify`, the root suite is green, other merged unit docs refuse the same way, and every command those five lines record reproduced here. Smallest action: put `HEAD <sha>` on the five lines. (4) docs/ROADMAP.md:295 (rendered from SPEC.md:4 `roadmap_summary:`) — the description cell still asserts in present tense "RUNNER.md documents the pin and pi-session mapping but not the two-step resolution flow", false at head; advisory because it is the filed issue narrative, the convention across the table's 183 `done` rows (status carries currency), and the status cell already reads `done · [#889]`. (5) run observation — the first full-gate run failed at `pi-node-compat` on `packages/pi-agentic-workflow/test/embed-profile-*.test.mjs` because this shell exports `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` / `NAN_API_KEY`; pre-existing at base (roadmap #885's row exists at origin/main, no test file is touched by the diff), and the documented knob reproduces G10: the same gate with those variables unset → `local-gate: PASS — 18 step(s) in 903s`.
Sibling sweep: clean — no live skill, gate row, manifest, budget row or sibling section asserts the pre-fix gap; the only surviving old-truth mentions are the filed-issue narrative (advisory 4) and unit #858's frozen log line quoting the old 5,379 ceiling (history this probe does not treat as current); the staged pi bundle carries the pointer line, never a launcher (`rg -c 'bunx @gtrabanco' packages/pi-agentic-workflow/skills/runner-contract/references/RUNNER.md` → 0).
Completeness: S1–S7 all resolve to P1–P4 with their `(Implements: S#)` and validators re-ran green here except P4's docs-generate half (blocker 1); obligations O1–O7 re-ran green, O8 is blocker 1; open ids: none beyond blocker 1.
Spot check: `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --skill runner-contract` → match — reported `PASS, runner-contract 736 est / 67 lines / 1 reference` (G4), observed `runner-contract  736  67  1  56` + `PASS context budgets: 1 skills`, exit 0.
Verdict: NEEDS-DECISION (1)
```

## What was re-run here

| command | observed |
|---|---|
| `bun scripts/local-gate.mjs --skip-network` (ambient embedding vars set) | exit 1 — `FAILED at pi-node-compat` (advisory 5) |
| `bun scripts/local-gate.mjs --skip-network` with `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` / `NAN_API_KEY` unset | exit 0 — `local-gate: PASS — 18 step(s) in 903s`; `root-suite exit 0` (379s), `crate-suite-bun exit 0` (273s), `crate-suite-node exit 0` (212s), `schema-node-compat exit 0`, `pi-node-compat exit 0` |
| `bun test scripts/runner-launcher-drift.test.mjs` / `normative-drift` / `invocation-drift` | 10/0 · 24/0 · 13/0 (G1–G3) |
| `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --skill runner-contract` (twice) | exit 0 — `736 / 67 / 1`, `PASS` (G4) |
| `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` / `--documents` | `PASS context budgets: 35 skills` / `PASS context documents: 8 budgeted documents` |
| `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` | exit 0 — `verdict: PASS`, `3 checked · 0 stale` (G5's recorded evidence) |
| `bun scripts/docs-generate.mjs --check` | exit 1 — `Module not found` (blocker 1) |
| `roadmap check …/SPEC.md`, `scaffold-contract check`, `phase-lint`, `unit-lineage --stage close` | PASS / SCAFFOLD OK / PASS 6/6 per phase / `obligations closed (8)` (G5) |
| `bun test scripts/check-skill-context.test.mjs` · `guide-split` · `promise-coherence` · `shared-doc-merge` | 1/0 · 17/0 · 44/0 · 18/0 (E5) |
| `bun test packages/pi-agentic-workflow/test/skill-parity.test.mjs` | 8/0 (E5) |
| `bun test packages/pi-agentic-workflow/test/runner-prose.test.mjs packages/pi-agentic-workflow/test/projection.test.mjs` | 27/0 (G7's projection half) |
| `bun run --cwd packages/pi-agentic-workflow test` | exit 0 — `1280 pass · 0 fail · 104 files`, `RUNNER-SUBCOMMANDS — pass: 80 names` (G7) |
| `bun packages/agentic-workflow/bin/agentic-workflow.mjs runner resolve unit-route 861` (text and `--json`) | exit 0 — `RUNNER RESOLVED — bunx` / `argv: bunx @gtrabanco/agentic-workflow@5.0.1 unit-route 861`; json carries `source`/`program`/`argv`/`attempts` (E4) |
| refusal probe: `env PATH=/nonexistent bun … runner resolve unit-route 861` | exit 2 — `RUNNER REFUSAL — no runner resolved: … tried: bunx (bun absent); npx (node absent); pnpm dlx (pnpm absent)` — the section's failure state, independently derived |
| base-side reproducers (`git show origin/main:…` for the three `rg -c` probes) | 0 / 0 / 0 — E1's frozen-failure corpus confirmed at base |
| `bun packages/agentic-workflow/bin/agentic-workflow.mjs test-impact --base a14c799e7` | `targeted`, 2 executable paths, 7 suites (advisory 2) |
| `agentic-workflow verify …/SPEC.md` | exit 2 — 5 × `receipt-malformed-head` (advisory 3) |

## Disclosure

The declared gate command (P4's validator) executes the pi package's
`bundle:skills`, which rewrites the gitignored staged bundle at
`packages/pi-agentic-workflow/skills/` in the live tree — build output only;
`git status --porcelain` stayed empty from the first gate run through this
receipt. No tracked byte was written by this verification.
