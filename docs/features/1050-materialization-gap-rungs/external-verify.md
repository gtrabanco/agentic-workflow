# External verify — 1050-materialization-gap-rungs (attempt 1 of 3)

Fresh-context final review (relay leg 4). Read-only; this receipt is the one write.
Base `4200d11c9` · head `f69c42a8b` (work tip `71d63d4a4` + machine-ledger commits).

```text
EXTERNAL VERIFY — base: 4200d11c9621cedde7ce4bd8e460261c9e39c2c0 · head: f69c42a8bc928da431d7c5386fb120dc98b59eed
Blockers: 1 —
  1. packages/agentic-workflow/src/materialize-audit/index.ts:93 + 540 (also help.ts:437, crate README Commands row, module header usage line) — the `--guide <path>` flag is advertised in the usage string, the help table and the README row, and `main()` accepts it with success while reading nothing (the value is consumed and discarded). A caller passing a non-default guide path gets a sweep over AGENTS.md anyway and exit 0 — silently ignoring an explicit option with success is a change-caused blocker the base cannot have (the command did not exist). Reproducer: `agentic-workflow materialize-audit <dir> --guide docs/OTHER.md` → exit 0, receipt `guide | AGENTS.md`. Smallest action: either honor it (read the named guide) or refuse with exit 2 (`--guide is not supported; the guide is the target's AGENTS.md`) — one of the two, not a doc note.
Advisories: 1 —
  1. packages/agentic-workflow/src/materialize-audit/index.ts:284-292 (`collectCandidates` `pointers` cell) — for an R4 (`soft-by-design-prose`) row with no bound carrier, pointer2 is the rung name itself (`soft-by-design-prose`), so pointer1 (`AGENTS.md`) and pointer2 are the same fact twice for statements read from AGENTS.md; the "two independent evidence pointers" property is nominally satisfied by a duplicated cell. Advisory because the admission contract reproduces as written in the suite and the live tally behaves (skips counted), and tightening the independence definition is a design touch the blocker's correction batch can carry if the owner wants it.
Known: 0
Sibling sweep: clean — the old-truth mentions checked (`only inside product-audit`, `pass-only-if`, journal-corpus-as-candidate-source, old candidate-kind block, RUNNER.md row, help.ts row, README both blocks, AGENTS.md normative rows) all state the new shape; narrative carriers no longer surface as candidates in the live run
Completeness: S1–S7 resolved to P1–P4 tasks with green validators; obligations O1/O3/O4/O5/O7 verified, O2/O6 verified by this review (O2: no `Enforced by:` row duplicates an existing owner surface — the product-audit section cites IR11 as owner, the README cites IR11, no second copy found; O6: no stack- or host-specific mechanism in the distributable surface — the sweep reads target declarations only, fixture-`n/a` path proves the fail-closed behavior, no carrier path hardcoded)
Spot check: `agentic_workflow materialize-audit` over a clean HEAD checkout (git archive) → candidates 16 / skipped 2 / existing-gate 9 / published-vocabulary 0 / new-suite-gate 0 / soft-by-design-prose 5 / baseline-stale 0, verdict PASS — exact match with the reported E13
Verdict: NEEDS-DECISION (1 blocker: the advertised-and-ignored `--guide` flag)
```

Checks run in this review (all recorded here because this receipt is the evidence carrier):

- `bun test packages/agentic-workflow/test/materialize-audit.test.ts` → 12 pass / 0 fail
- `bun test packages/agentic-workflow-schema/test/materialization.test.ts` → 6 pass / 0 fail
- `bun test packages/agentic-workflow-schema/test/vocabulary-parity.test.ts` → 38 pass / 0 fail
- `bun test packages/agentic-workflow/test/runner.dispatch.test.ts` → 7 pass / 0 fail
- `bun scripts/red-first.ts` → 0 findings; `bun scripts/version-parity-gate.ts --content` → PASS
- `bun packages/agentic-workflow/bin/agentic-workflow.ts materialize-audit` over a git-archive checkout of HEAD → exit 0, tally matches E13 exactly (the spot check)
- Own probes: duplicate soft-by-design statements → distinct rows; missing guide → exit 1 refusal; unknown flag → exit 2; `--guide docs/OTHER.md` → exit 0 but `guide | AGENTS.md` (the blocker)
- `bun scripts/local-gate.ts --jobs 4 --push-base origin/main` → **PASS, 24 step(s)** in 688s (wall note: over the 180s note line at 687s; slowest named in the gate output — load, not a failing step). First run failed at the prelude `machine-ledger-commit` step (pending telemetry rows of this session); the tree committed them itself moments later (concurrent sink) and the re-run passed. Recorded honestly: the gate's pass is at `f69c42a8b` including those two telemetry commits, not at the review target `71d63d4a4`.

Note for the correction route: one batch (`/aw-apply`, blockers only): honor-or-refuse `--guide`, optionally tighten the pointer2 independence cell; then a delta verdict on the delta diff only.

# External verify — 1050-materialization-gap-rungs (attempt 2 of 3, delta)

Relay leg 6, fresh context, delta verdict scoped to review attempt 1's blocker
correction and the delta diff only (supported prior decisions carry forward).
Read-only; this receipt is the one write.

```text
EXTERNAL VERIFY — base: f69c42a8bc928da431d7c5386fb120dc98b59eed · head: 199603d65
Blockers: 0
Advisories: 0 — new findings only
Known: 1 — packages/agentic-workflow/src/materialize-audit/index.ts (collectCandidates pointers cell) → attempt-1 receipt's advisory 1, dispositioned as decisions.md D11 (open advisory for the owner; admission-contract change not carried)
Sibling sweep: clean — `--guide` mentions surviving the delta all belong to other commands' legitimate flags (charter state/land, materialize plan/check/apply/evidence, skills register/inventory, substrate check, guide-bytes) or ADIT's cited `--guide AGENTS.md` form; the materialize-audit row advertises `--root/--baseline/--json` only in help.ts, the crate README and RUNNER.md; no page asserts the old absorb truth
Completeness: S1–S7 carry forward (no new S# in the delta); obligations O1–O7 all `verified`, O2/O6 verified by attempt 1's receipt and unchanged by the delta
Spot check: `materialize-audit .` over the live tree → tally | candidates 16 | skipped 2 | existing-gate 9 | published-vocabulary 0 | new-suite-gate 0 | soft-by-design-prose 5 | baseline-stale 0, verdict PASS — exact match with the recorded E13 / attempt-1 spot check
Verdict: VERIFIED
```

Delta checks run in this review (all recorded here because this receipt is the evidence carrier):

- Blocker reproducer, own probes over the live binary (`bun packages/agentic-workflow/bin/agentic-workflow.ts`): `materialize-audit /tmp --guide docs/OTHER.md` → exit 2, stderr `--guide is not supported; the guide is the target's AGENTS.md` + usage, **stdout empty** (no receipt); `materialize-audit /tmp --guide` (bare) → exit 2 usage; plain `materialize-audit .` → exit 0, receipt renders as before.
- `bun test packages/agentic-workflow/test/materialize-audit.test.ts` → 13 pass / 0 fail (incl. the new refusal case); `bun test packages/agentic-workflow/test/cli.surface.test.ts` → 13 pass; `bun test packages/agentic-workflow/test/runner.dispatch.test.ts` → 7 pass; `bun test packages/agentic-workflow-schema/test/materialization.test.ts` → 6 pass.
- `bun run --cwd packages/agentic-workflow typecheck` → exit 0; `bun scripts/red-first.ts` → 0 findings, PASS (order verified: `13f5d5f38` test-only car, `aa40e975b` fix + un-advertise); `bun scripts/version-parity-gate.ts --content` → PASS; `bun scripts/invocation-drift.ts` → PASS (0 usage strings · 168 skill files · 34 tutorial docs · 2 guides · 2 turn contracts).
- Spot check as above, plus counting by receipt field (not by loose rung-name grep): 9 existing-gate carriers + 5 soft-by-design `-` rows + 2 `skipped` rows — the tally's own arithmetic (16 = 14 classified + 2 skipped) holds.

Note: current HEAD is `de93c90b3` (telemetry-only commits after `199603d65`, per the relay convention); the reviewed work is `f69c42a8b` → `199603d65`.

Verdict clears attempt 1's blocker: relay complete pending no further review (budget: 1 attempt left, unused).
