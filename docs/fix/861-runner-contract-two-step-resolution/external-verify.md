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

---

## Delta external verify — correction recheck (2026-12-08)

Scope: the §9 recheck of the batch above — its one blocker and the advisories
the batch triaged as fixable, nothing else. Batch head `072e02103`.

```text
EXTERNAL VERIFY (delta) — base: a14c799e7adc0bcf56749659f8a167af3c1c1043 · head: 072e02103
Blockers re-checked: 1/1 → FIXED — SPEC.md O8 + task P4 named `bun scripts/docs-generate.mjs --check`, which cannot run (retired by #858 in 419d58925, an ancestor of base): RED `error: Module not found`, exit 1; reworded to `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` → exit 0, `verdict: PASS` (E8). O8 stays `verified` with its validator re-run in the foreground.
Advisories re-checked: 1 → FIXED (AC-S1's observable now states the settle rule's two states; `roadmap check` exit 0). 2 → FIXED (counts restated to the head measurement: `test-impact --base a14c799e7` → targeted, 2 executable paths, 7 suites, all seven green — E9). 3 → FIXED (G6–G10 each carry a re-run at `HEAD 6e096b790…`, recorded runs byte-identical per D4; `verify` → `VERIFY PASS`, 0 violations — E10). 4 → does-not-fix (D5: filed-issue narrative, the convention of all 183 `done` rows, no emitter for a fix row). 5 → does-not-fix (D5: roadmap #885's unit, documented knob reproduces the PASS).
Sibling sweep: clean — the stale present-tense claim this batch also found inside the unit doc ("the roadmap row reads `pending` … the gap still reproduces at this head") was amended with its D3 pointer; no other surface asserts the pre-fix gap.
Completeness: S1–S7 unchanged and still resolved by P1–P4; obligations O1–O8 all `verified`, every validator re-run here (O1 1 · O2 1 · O3 1/0 · O4 10/0 · O5 24/0 + canary 0 · O6 2 · O7 PASS · O8 PASS).
Spot check: `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` → match (O8's reworded validator: `verdict: PASS`, 3 files, 0 stale).
Failed check, disclosed: `bun scripts/local-gate.mjs --skip-network` → exit 1 at `worktree-guard` — one STALE finding on `.worktrees/feat-823-fused-inline-review`, a worktree ANOTHER session created at 20:55:59 (mid-batch) on a branch with no commits ahead of origin/main, with live processes in it; not change-caused (the same command passed with 5 worktrees / 0 findings at 20:47, and it fails for every session in this repo). Everything the change touches is green on the batch tree: root-suite exit 0 (390s / 362s), crate-suite-bun and -node exit 0, schema-node-compat exit 0, `test:node` exit 0 with the ambient knob, version-parity PASS, skill-context PASS, drift gates 47/0, verify PASS, phase-lint/scaffold/roadmap/lineage PASS. Remedy outside this change's remit: that session (or the owner) advances or prunes its worktree, then the gate re-runs green.
Verdict: NEEDS-DECISION (1 — the local-gate half of P4, blocked by a foreign live worktree; the batch's own blocker and its fixed advisories all re-verified)
```

---

## Triage notes — `triage-issue` over the finding list (2026-12-08)

Owner instruction: triage the findings; ignore #1 and #2 if already
fixed/reported, ignore every ceremony finding. Rows keep their ids (RECEIPTS.md
§ Rules that do not bend, 3).

| id | finding | verdict | checked / evidence |
|---|---|---|---|
| 1 | `worktree-guard` STALE on `.worktrees/feat-823-fused-inline-review` | **ignored — already fixed** | that session committed at 22:37 (`bec90aaef docs(823): cut the unit doc and freeze its planning ledgers`), so the branch is no longer merged into `origin/main`; `bun scripts/worktree-guard.mjs` → `0 finding(s) · verdict: PASS`. |
| 2 | ambient-embedding red (roadmap #885) | **fix-now — re-confirmed, already reported** | reproduces at `c276e1a49`: `bun run --cwd packages/pi-agentic-workflow test:node` with the ambient vars → 4 `✖` (e2e `false !== true`, `NaN !== 36000`, two `withhold`); same suites under `bun test` green; `env -u …` → exit 0. Not fixed anywhere (`origin/main` = `a14c799e7`, no fix branch/PR) and not a canary matter — the defect is in this repo's fixtures, while `pi-agentic-workflow@canary` is `5.1.0-canary.20261207.1` (2026-12-07, predating the issue). Issue #885 already open (`bug`, fix-index row `pending`, `## Surfaces` declared) → no duplicate; dated comment posted. Criteria: project-declared — "bun scripts/local-gate.mjs green before every merge" (AGENTS.md § Verification · Where the gate runs). |
| 3 | roadmap narrative cell `docs/ROADMAP.md:295` states the pre-fix gap in present tense | **wontfix — bounded by the table's convention** | 183 `done` rows keep the filed-issue narrative in their Notes cell (status carries currency); the catalogue's docs criterion — "Generated projection current (`runner docs-generate --check`)" (AGENTS.md § Docs site) — passes (`3 checked · 0 stale`); a fix row's Notes cell has no emitter, so a rewrite would be the hand edit §7 forbids; no existing issue reports it (`gh issue list --search` empty). Disposition already recorded in the unit doc's D5. |
| 4 | retired `scripts/docs-generate.mjs` citations in other units' frozen ledgers | **ignored — ceremony** | owner instruction 2026-12-08. |
| 5 | `doc.structure` suite-timeout flake under load | **ignored — ceremony** | owner instruction 2026-12-08. |
| 6 | receipt state `NEEDS-DECISION (1)` | **ignored — ceremony** | owner instruction 2026-12-08; its single open item is finding 1, now fixed. |
