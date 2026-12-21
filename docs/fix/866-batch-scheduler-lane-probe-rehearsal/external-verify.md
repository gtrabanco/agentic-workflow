# 866 — external verify · 2026-12-21

> One `EXTERNAL VERIFY` block per run, appended append-only. Produced by the
> repo-internal `aw-review` session bound to unit
> `docs/fix/866-batch-scheduler-lane-probe-rehearsal`, base `origin/main`
> `7bafdc887`, head `96b4c34af` (PR [#1095](https://github.com/gtrabanco/agentic-workflow/pull/1095)).
> Read-only run: no commit, no push, no branch, no forge mutation, no file
> edited except this receipt; scratch copies under `/tmp` (a `git archive` of
> the base for the differential and suite runs) removed after.

2026-12-21 —

```text
EXTERNAL VERIFY — base: 7bafdc8875706ae6c6937156efa40e31eba02dd6 · head: 96b4c34af2b5d5772e1156af37d3b3636f1da6f1
Blockers: 0
Advisories: 1 — docs/workflow/GATE_INVENTORY.md:165 (normative-surface context) · the runner-pin skew, base-side, not change-caused: `skills/runner-contract/references/RUNNER.md:20` renders the resolved invocation as `bunx @gtrabanco/agentic-workflow@5.0.3` (the `rendered-facts@1` literal holds — the source of truth is in the tree), but the registry currently resolves-no-version for 5.0.3 while canary 5.1.0-canary.20261220.1 exists, so the exact command the surface publishes fails to resolve until the train publishes; pinned `ceremony docs-generate --check` cannot be reached at the pin for the same reason. Probed from the canary only: its emitter's `docs/generated/code.md` model drops the `## Scripts` section, so `docs-generate --check` answers DRIFT under 5.1.0-canary where the in-tree 5.0.3-line model answers PASS (0 stale) — the next train bump will flip that gate on this tree unless the projection is regenerated through the new emitter model. Both symptoms are registry/version skew, not defects of this diff (the drift reproduces at base too); owning surface: the train publish + the runner pin's next delta (PI_DELTA method), named here because it will bite the next run.
Known: 0
Sibling sweep: clean — the schema-vocabulary traversal saw `lane-probe` in all four carriers (batch-plan.ts:95, batch-plan.schema.json:135, batch-plan.test.ts:192/317, src/batch-scheduler/index.ts:1780); packages/agentic-workflow-schema/README.md is silent about the finding enumeration (silence is not a finding); no surviving old-truth wording repo-wide (the only "every unbatched non-deferred" hit is the unit doc's own superseded-reading line); the wave order 859→863→855 is recorded where its surface promised (SPEC S4/D2 and the roadmap row); context-budget growth rows are hand-recorded with named sources.
Completeness: S1–S15 resolved (15/15, no skips, no open ids; tasks P1–P7 all carry their (Implements: S#)); obligations O1–O15 verified, every validator re-run green here.
Spot check: differential plain-output base-vs-head over a `git archive` checkout (env-identical) — transports byte-identical modulo the additive envelope fields → match
Verdict: VERIFIED
```

Per-claim evidence (every run recorded this session):

- S1 (AC1) — `gh pr view 1095` (read-only): state OPEN, body carries `Closes #866`; branch is 11 conventional commits, the red corpus (`b6ef22175`, test files only) committed before the vocabulary commit (`6e9801ab1`).
- S2 (AC2, O6) — `LP1` green: exactly one `lane-probe` finding, `numbers` `[20,21]` ascending, detail names `src/shared.txt` and `#20 before #21`; own probe over a 2-branch conflict fixture: `git merge-tree --write-tree --name-only --no-messages` → exit 1, second stdout line = `src/shared.txt`, working tree clean, refs stable.
- S3 (AC3, O11) — `rg -n 'merge --|pr merge|commit\(|fetch\(' packages/agentic-workflow/src/batch-scheduler/index.ts` → exit 1 (no match); the CLI writes findings/degradations only; the emitter's smell test wrote nothing (line counts unchanged).
- S4 (AC4) — decision D2 records 859→863→855 and the deterministic low-first direction (recorded-claim validated as claimed; the SPEC's own traversal of its promise is complete at SPEC.md:143/409).
- S5 (AC5, O9) — `LP6` green: `git status --porcelain` empty, `for-each-ref` byte-identical, HEAD unchanged after a full CLI run over real branches.
- S6 (AC6, O5) — the RED run was reproduced here over the base implementation in the base scratch: 14 fails naming the corpus cases (the two pre-existing `905b/S4` fails are a scratch-archive artifact — `b6ef22175`'s sandbox needs the live `.git` my `git archive` copy lacks; at the head tree the same suites are 161+ green); the commit pair order is verified (`git log`).
- S7 (AC7) — three outcomes covered: `LP1` conflict, `LP2` clean (summary line), `LP3/lp4/lp5` pair-named degradations.
- S8 (AC8) — `bun test packages/agentic-workflow-schema/test/batch-plan.test.ts` → 27 pass / 0 fail, `validateBatchPlan` accepts `lane-probe`, refuses `lane-probe-x`; `batch-plan@4` version unchanged.
- S9 (AC9) — `LP3` (tip-unresolved degradation with no fabricated conflict), `LP4` (`unavailable-git-rehearsal-no-repository`), `LP5` (orphan histories degrade, grammar matching).
- S10 (AC10, O12) — TIER_COST.md:161 ATTRIBUTION row present; `bun scripts/tier-cost.ts read --ledger docs/workflow/TIER_COST.md` exit 0; the 6.56 ms/call property reproduces at 4.07 ms/call here (20 calls, Linux).
- S11 (AC11, O13) — GATE_INVENTORY.md:165 row present; `bun test packages/agentic-workflow/test/prose-gate-inventory.test.ts` 22/22; row's 13 cells parse against the 12-column header; token count = 1.
- S12 (AC12) — the S12 lowering re-run (scratch repo, 1045 live, 201→1045, 202→201): findings `[]`, both waiters `blocked[]` (`unit in flight`), batches 1045/201/202 — never a batch.
- S13 (AC13) — the eight `cycle:` cases green; own probe of the mixed boundary: genuine loop + in-flight wait → `cycle` `[202,203]`, the in-flight waiter not a member, all three in `blocked[]`; own standalone corpus `[501↔502], 503 downstream` → one `cycle` `[501,502,503]` (the probe's no-back-edge bug is not [202]-only).
- S14 (AC14) — `cycle: file-overlap and blind-spot diagnostics stay independent` green; the blocked tracker stays blocked in the same graph.
- S15 (AC15) — source-level: no `git merge`/`commit`/`fetch`/`worktree add` tokens; `degraded[]` ride the plan; output shape unchanged outside the additive payloads (differential pinpoint confirms).
- AC-wide — `bun test packages/agentic-workflow-schema/test/batch-scheduler.test.ts` 134/0; `bun test packages/agentic-workflow-schema/test/batch-plan.test.ts` 27/0; `bun run --cwd packages/agentic-workflow typecheck` exit 0; `unit-doc 866-batch-scheduler-lane-probe-rehearsal validate` → `{ok:true}`; `phase-lint` PASS 6/6; `ceremony tier classify` → standard / executable-content / signals [] (D1 reproduced); `dimension-regression --base 7bafdc887` → clean, 22→22, 1 changed review surface; `skill-context` PASS 40 skills; `skill-context --documents` PASS 9; `check-skill-context` 1/1; changeset lint ok; `docs-generate --check` PASS (in-tree model).
- Spot check — differential plain-run base(`git archive 7bafdc887` + built schema in scratch) vs head, same scratch repo/env/argv: byte-identical transports; the only envelope deltas are additive (`lane-probe` vocabulary available, in-flight deferred layering); both `--infer-surfaces 201` and plain runs exit 0 (E6's merged reading).
- Stability check — the blocker hunt stayed quiet on unrelated surfaces: a plain run with no co-live pair prints the pre-change degradation (`unavailable-forge-pr-list-no-origin`) and no new finding — no unrelated output was changed by this diff (E6's non-regression claim).
- Runner note — `runner resolve --json` (canary, this session's ambient) answered `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261220.1`; the pin RUNNER.md renders (5.0.3) is the train this unit applied against, so validators were run from the in-tree runner (`bun packages/agentic-workflow/bin/agentic-workflow.ts`) at its 5.0.3 build. The one advisory names the residual skew.
