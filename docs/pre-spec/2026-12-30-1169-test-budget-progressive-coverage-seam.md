# pre-spec — 1169-test-budget-progressive-coverage-seam

```text
pre-spec@1
id: 2026-12-30-1169-test-budget-progressive-coverage-seam
request: "--from-issue #1169 and use relay legs to fullfill the feature"
shape: performance
elicitor: z.ai/glm-5.3-flash (glm family)
implementer: qdiv0/subscription:deepseek/deepseek-v4.1-flash-1214 (deepseek family — the installed pi package's configured `commands.execute-phase` cheap-tier route)
same-family: n/a — the families differ; the resolved `RELAY-TIERS` reference carries the execute leg's model, and `relay check`'s model-discipline advisory keeps the coherence-review leg distinct
questions: none — the issue is a design-ready brief: it names the three levers with their deterministic changes, the observable acceptance per lever (§ Acceptance 1–3), the dependencies (#1040 merged at cc589a432, no open concurrent editor of the three surfaces), the out-of-scope list, and each lever's cost; the relay-or-inline question is the lane's own seam procedure (`relay.seam: ask`), asked at the packet-bootstrap step per the bootstrap contract, never a design decision
```

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | The repository's own push pipeline and its test estate: a push whose diff resolves to one package surface runs the coverage measurement over that surface alone with the untouched surfaces cited from `scripts/coverage-baseline.json` (named in the receipt); the 14 in-process seam suites share one helper with case counts changing by 0; a fixture suite proves the `happy-path-only` standard fires and one real all-happy suite is adjudicated through `adjudications.md` | request | issue #1169 § Acceptance 1–3 via `runner forge-read issue 1169` |
| measurement | Today: `test-economy-diet` measures all five host surfaces on every full-gate-only run (~287 s idle at load ~5, ~386 s contended); the 14 in-process suites re-implement the same stdout/stderr swap-restore seam (~184 duplicated scaffolding cases) | repository | scripts/pre-push-budget.json:26; rg -l inprocess packages/agentic-workflow/test |
| budget | The offline pre-push subset stays in its 480 s budget; `scripts/pre-push-budget.json`'s wall row re-pins to the measured delta; the coverage floors 80/90 may not regress | request | issue #1169 §Lever1 Cost + §Acceptance1; scripts/pre-push-budget.json:budgetSeconds |
| lane-collision | The branch `feat/1169-test-budget-progressive-coverage` is this unit's own worktree at the origin/main tip (`c245a9dbf`), tree clean; sibling worktrees do not edit the three surfaces | repository | docs/ROADMAP.md:347 |
| reversibility | Yes — each lever reverts by its own diff: g1 restores the gate step, g2 removes the helper imports, g3 unregisters the standard rows | repository | scripts/local-gate.ts:125 |

## Ladder (bank rows applied)

- **PER-01 (measurement)** — the numbers are already measured by the issue's own analysis at the merged #1040 head: the 287 s/386 s diet walls, the 14 suites' duplicated seam (~184 cases, named file list), and the 13 all-happy suites (named file list). The acceptance binds the measured deltas, never a guess; lever 2's evidence is one `test-budget --trend` row before/after.
- **PER-02 (budget)** — the budget row is named: `scripts/pre-push-budget.json` re-pins its full-gate-only diet step note from a fixed 287 s wall to the diff-proportional delta measured at the unit's base, keeping the 480 s offline budget unchanged.
- **ANY-01 (lane-collision)** — the lane is this unit's own worktree; #1161 and fix/1157 live in other worktrees; no issue edits any of the three surfaces concurrently (the issue's own Dependencies note, corroborated by the worktree list).
- **ANY-02 (reversibility)** — each lever reverts by its own diff (verified shape above); no credential, migration or pin move rides this change.

## Cross-family note

No same-family degradation: the elicitor is glm (z.ai), the implementation legs resolve to the deepseek cheap-tier route (`commands.execute-phase` in the installed pi package's global config), and the coherence-review leg resolves to the strong-tier glm route — the model-distinctness floor holds unless the owner records an exception.

## Open questions block

none; no questions — the request was cut by its own issue into three verified levers with deterministic changes, named validators, a dependency census and an out-of-scope list; every acceptance criterion names its validator (a command plus its expected outcome); the provenance search below answers the remaining shape questions (the estate standard's vocabulary home, the seam helper's residency beside the suites it serves, the baseline-citation receipt's field set). The relay-or-inline question is procedure, not design; the seam asks it at the bootstrap step.
