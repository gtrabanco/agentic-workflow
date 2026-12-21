---
type: feature
scope: medium
ac-hash: dc1b2f7c0035f6e405a2723e7efd3487ec0a1f0edbee69bf7574936c8c595190
roadmap_summary: DECISION: /flow loop semantics — one step per invocation vs. driven sequences per session mode
---

# 758 — flow-loop-semantics

> One-line: decide as an owner design decision whether /flow remains strictly one-catalog-step-per-invocation or gains a driven-loop mode. This issue records the decision and its justification.

```text
doc-provenance@1
written_by: agentic-workflow@4.10.1
schema: @gtrabanco/agentic-workflow-schema@4.10.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
```

```text
retention-declaration@1
path | disposition
TASKS.md | trimmable · legacy carrier
PLAN.md | trimmable
progress.md | trimmable · legacy carrier
ACCEPTANCE.md | trimmable · legacy carrier
testing.md | trimmable
CHECKLIST.md | trimmable
BRIEF.md | trimmable
pr-body.md | trimmable
external-verify.md | trimmable
review-findings.md | trimmable
planning-findings.md | trimmable
SPEC.md | kept
decisions.md | kept
known-issues.md | kept
planning-obligations.md | kept
planning-evidence.md | kept
architecture-notes.md | kept
sources.md | kept
research.md | kept
```

## Specs

Requirements, each numbered `S#` and quoting the requester's own words verbatim.

**S1 — Record one owner decision: loop policy.**
> Decide — as an owner design decision, not an accidental default — whether /flow remains strictly one-catalog-step-per-invocation (today's contract, #669 S2: "the model only executes the step it is handed", the owner re-invokes) or gains a driven-loop mode: on each invocation the driver executes the handed step and re-senses, continuing until a stop rule or session-mode boundary (single-session → further; phase-per-turn → one phase; orchestrate/relay → unchanged). The owner's vision recorded in #669's interview is the more automatic /flow; the shipped v1 chose the stepped contract for turn-boundary discipline. This issue exists to make that a recorded decision with options and trade-offs, not to pre-judge it.

**S2 — Evaluate options against #669 boundaries.**
> A design analysis of each option against the boundaries #669 declared: un-paso-por-turn-commit discipline for judgment steps, execution phases routed across turn boundaries, Relay/orchestrate seams, and the token-savings intent (#669's horizon: chaining clean sessions where it makes sense).

**S3 — The follow-up unit derives AC from the decision.**
> Whatever the decision picks, the change lands as its own unit afterwards — this issue only records the decision and its justification. The follow-up unit's SPEC derives acceptance criteria mechanically from the decision.

## Impact

What the change touches beyond its own files: the /flow driver contract, the session-mode composition table (`flow-session-modes@1`), the normative surfaces inventory, and all docs surfaces.

## Surfaces

- `packages/agentic-workflow`
- `packages/pi-agentic-workflow`
- `docs`
- `skills/unit-lane/references/RELAY.md` (flow-session-modes@1)

## Retirements

- If loop policy adopts any option beyond status quo: the documented "one invocation = one step" contract must be replaced with the chosen loop contract.

## Non-goals

- No implementation — this issue only records the decision. A follow-up unit carries the implementation.
- No bootstrap-from-issue consumption — owned by the related feature issue (#757).
- No stop-rule mechanics (--stop-after plan, tier-high, --yes) — already decided and shipped (#669 D7/D12).

## Risk tier

The unit's ceremony is proportional to risk, and the tier is **computed, never chosen**: `runner ceremony tier classify` reads the change's paths and contents and emits `passive | standard | high` (owner: `skills/execute-phase/references/risk-tiers.md`, block `risk-tier-verdict@1`).

- **`standard`** — the ceremony this document describes.

**Task Size = Understood + Contained risk + Resumable-from-diff.**

- **Tier** — `<standard>` · **Task Size** — `<verdict.task_size>`
- **Named high-risk item** — `none — not a high-tier unit`

## Acceptance criteria

One observable, testable criterion per requirement, each naming the check that proves it. Frozen at the plan cut; a criterion is never rewritten at close.

| id | requirement | criterion | proving check |
|---|---|---|---|
| AC-S1 | S1 | the three loop-policy options (a) status quo, (b) `--loop` flag, (c) session-mode composition are documented with their trade-offs in the unit doc, and one owner decision is recorded among them | `rg -c 'Option \(a\)|Option \(b\)|Option \(c\)' docs/features/758-flow-loop-semantics/SPEC.md` matches ≥ 3 · `rg -c 'D3' docs/features/758-flow-loop-semantics/SPEC.md` matches ≥ 1 |
| AC-S2 | S2 | the analysis covers each option against the four #669 boundaries — turn-commit discipline, execution-phase routing, Relay/orchestrate seams, token savings — in the unit doc | `rg -c 'Turn-commit discipline|Execution phases|Relay/orchestrate seams|Token savings' docs/features/758-flow-loop-semantics/SPEC.md` matches ≥ 4 |
| AC-S3 | S3 | the decision names the per-option contract for each of the four session modes in `flow-session-modes@1`, so the follow-up unit's SPEC derives ACs mechanically from it | `rg -c 'single-session.*auto-continues|phase-per-turn.*hand-off|orchestrate.*hand-off|relay.*continuity' docs/features/758-flow-loop-semantics/SPEC.md` matches ≥ 3 · the follow-up issue exists on the forge |

## Future

Ideas the user deferred ("down the road I'd like…"), captured verbatim with a date and a status.

- The follow-up unit that implements the decided loop policy (**planned now — registered on the owner's explicit request 2026-11-29 as [#766](https://github.com/gtrabanco/agentic-workflow/issues/766)**; the decision D3 names the per-mode contract its SPEC derives ACs from).

**Resolved 2026-11-29:** the open row is planned now per the owner's confirmation of option (c); no other open rows.

## Future cost

- If loop policy is adopted: the follow-up unit must update the normative surfaces inventory to reflect the changed table rows.
- The decision must name the per-option contract for each of the four session modes in `flow-session-modes@1`, so the follow-up unit's SPEC can derive acceptance criteria mechanically.

## Applicable tests

The tests this unit will run (triage-decided).

- Owner decision recorded (this issue is the test — the SPEC carries the decision)
- If status quo: no test change needed
- If loop policy: all test suites pass for the new contract (to be defined in follow-up unit)
- Rendered-facts integrity: no normative-surface row regresses

## Design analysis (P1 + P2 — fused, activity-fusion@1)

**Sources:** the driver's own code (`packages/agentic-workflow/src/runner/flow.mjs` — `decideStop`, `composeSession`, `decideFlow`), `flow-stop-rules@1` and `flow-session-modes@1` (`docs/workflow/LIFECYCLE.md`), and #669's recorded boundaries (SPEC + owner comments).

### The three options

**Option (a) — status quo: one catalog step per invocation.** The driver never chains two steps; every turn is sense → decide → hand off one step. Turn-boundary discipline is maximal (a fresh model turn per judgment step, review hygiene untouched); the owner pays one invocation per step for the whole unit's life. The #669 horizon — the more automatic `/flow`, clean-session chaining to save tokens — stays unmet; `/draft` is the only automatic stop the owner needs.

**Option (b) — an explicit `--loop` flag with per-session-mode bounds.** The same stepping by default, but `--loop` lets one invocation continue handing steps until a session-mode boundary. Pros: explicit opt-in keeps the default conservative and preserves today's contract for every unit that does not pass the flag. Cons: a second knob beside `--yes`/`--stop-after`/`--record` on a surface the #669 design deliberately kept small; the session mode is *already recorded* in the unit's `decisions.md` by `--record`, so an operator flag re-decides by keyboard what the composition table decides from evidence — the exact "mode is never a keyboard choice" rule `flow-session-modes@1` declares. The flag also has to re-derive the same bounds the mode already names, so it is a duplicate authority over the same fact.

**Option (c) — session-mode composition decides.** The loop policy is coupled to the session mode the unit already composes from its recorded tier and size:

- `single-session` (size trivial/xs/small) — `/flow` auto-continues handing steps until a stop rule, a `needs-input` halt, or an error. No flag.
- `phase-per-turn` (tier `high`, or any unit not covered by another row) — stops at the hand-off after each phase; the owner re-invokes (today's behavior).
- `orchestrate` (size large/xlarge) — stops at the hand-off after each step; re-invoke.
- `relay` — stops at the hand-off; the Relay packet manages continuity.

Pros: the decision substrate is the table that already exists (`composeSession` in the driver reads exactly these rows); no new flag, no second authority; the owner's #669 vision lands where it is cheap and safe (small units, which are the bulk of daily work) while the review-hygiene boundaries stay untouched exactly where they were engineered to bite. Cons: the policy becomes implicit (a unit's mode, not an operator gesture, decides how far a run goes) — mitigated by `--record` writing the mode into the unit's ledger before execution and by the approval block already printing `session:`; and the auto-continue path must still honor every existing stop (`explicit`, `tier-high`, `decision-required`, `needs-input`, error).

### The analysis against #669's four boundaries

- **Turn-commit discipline for judgment steps (one step per turn-commit).** (a) is the native contract. (b) under `--loop` and (c) under `single-session` both cross turn boundaries within one invocation — but the discipline's unit is the *turn-commit*, and the driver hands each step its own bounded read set and receipt regardless; the risk to bound is review freshness, covered below. Neither (b) nor (c) lets the driver run two steps of different kinds without a fresh sense between them: the loop re-senses after every step, so a stale route can never be acted on.
- **Execution phases routed across turn boundaries.** In all options, `implement`/`tests` steps stay the router's own per-phase command; none of the options moves execution into the driver. (c)'s auto-continue ends at the phase hand-off boundary for every mode above `single-session`; for `single-session` units the execution phases are the small, low-risk units whose per-phase ceremony the catalog already skips — the boundary the option removes is the one whose review value was already paid for by the tier, not the size.
- **Relay/orchestrate seams.** (c) leaves both unchanged by construction: the Relay packet owns continuity and orchestrate mode dispatches phases itself, so neither gains an auto-continue the packet did not plan. Option (b) would have had to exclude both modes from `--loop` explicitly; (c) gets the exclusion from the table for free.
- **Token savings (#669's horizon).** (a) spends one owner invocation per step. (b) saves them when remembered. (c) saves them on every small unit without the owner remembering a flag — the daily UX gap the issue names is closed for the common case.

### The decision (owner-confirmed 2026-11-29)

**Option (c).** Recorded as D3 below. The follow-up implementation unit derives its acceptance criteria mechanically from this per-mode contract and owns the code, the table rows, the normative-surfaces row move and the budgets — this unit records only the decision and its justification.

## Known pre-existing issues

- **#669** — deterministic lane driver (parent: S2 "the model only executes the step it is handed"; D7/D12: stop rules already shipped). Affects: every option must be evaluated against #669's boundaries.
- **#757** — /flow bootstrap from issue (related: soft order, no blocker). Does not affect: this issue is independent of the bootstrap change.
- **#680** — relay closeout receipt orphan (related: Relay/orchestrate seams). Does not affect: this unit's design analysis considers the seam but does not fix it.

## Tasks

- P1 — Freeze this unit's planning ledgers before any evidence run (validator: `bun scripts/pre-execution-quality.test.mjs` exits 0)
  (Implements: S1, S2, S3)
  - Relevant files: docs/features/758-flow-loop-semantics/SPEC.md, docs/features/758-flow-loop-semantics/planning-evidence.md, docs/features/758-flow-loop-semantics/planning-obligations.md, docs/features/758-flow-loop-semantics/decisions.md

- P2 — Verify each AC row with the proving check and record E evidence lines (validator: `rg -c 'Option \(a\)|Option \(b\)|Option \(c\)' docs/features/758-flow-loop-semantics/SPEC.md` matches ≥ 3 · `rg -c 'Turn-commit discipline|Execution phases|Relay/orchestrate seams|Token savings' docs/features/758-flow-loop-semantics/SPEC.md` matches ≥ 4 · `rg -c 'ac-hash' docs/features/758-flow-loop-semantics/SPEC.md` matches 1)
  (Implements: S1, S2, S3)
  - Relevant files: docs/features/758-flow-loop-semantics/SPEC.md

- P3 — Open PR against main and settle the roadmap row at the PR head (validator: PR opened, roadmap row updated, `bun scripts/golden-fixture.test.mjs` exits 0)
  (Implements: S3)
  - Relevant files: docs/ROADMAP.md, docs/features/758-flow-loop-semantics/SPEC.md

### Planning evidence

One row per Engineering claim (the closed column order and vocabularies are owned by `skills/pre-execution-review/references/LEDGERS.md`).

### Obligations

One row per normative behaviour, compatibility invariant, affected use case, and required failure state.

## Evidence

- **Phase lint — 2026-11-29:** `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/features/758-flow-loop-semantics/SPEC.md` → **PASS (6/6)** · fingerprint `e4fc5d18…` — all three phases pass box-1..6, box-8 with backticked commands.
- **Pre-execution quality — 2026-11-29:** `bun scripts/pre-execution-quality.test.mjs` → exit 0, 6/6 check-pass.
- **AC hash — 2026-11-29:** `ac-hash: dc1b2f7c0035f6e405a2723e7efd3487ec0a1f0edbee69bf7574936c8c595190` · verified by `bun -e '…'`.

## Triaged steps

```text
TRIAGE — 758 (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs, release
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap, release: strong
Skipped: none
Budget: strong
```

**Phase lint:**

```
runner phase-lint docs/features/758-flow-loop-semantics/SPEC.md
```

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed yet.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|
| F2 | .agentic-workflow/gate/gate-receipt.json (absent at head d3c0316e0) | gate-receipt | BLOCKER | blocking | environment | folded 2026-12-21: the gate evidence was re-run as the producer at the fold-corpus head — `bun packages/agentic-workflow/bin/agentic-workflow.ts gate-receipt run` (env `AGENTIC_WORKFLOW_SKILLS_ROOT` unset) → `local-gate: PASS — 21 step(s) in 367s`, receipt written (gitignored per issue #409); the audit head d3c0316e0 predates PR #767's merge, which consumed the gate | yes · folded by 953e0966 (the producer run's receipt is the evidence) |

## Log

Append-only. `L1` is the request verbatim; every later line carries one kind token from the closed set.

```text
log-kind@1
kind | token | what the line records
L | L<n> | the request or a correction, quoting the requester verbatim
E | E<n> | an evidence run — the command, its exit code and its output
G | G<n> | a gate run — the command and its exit code
F | F<n> | a folded finding — the fold commit and what was verified
D | D<n> | an owner decision — the authority and what was decided
P | P<n> | a phase's progress — what was done and the commit
R | R<n> | a review run — `HEAD <sha>`, the verdict, the cycle and the gate exit
V | V<n> | a finding's verification — the row it signs, the recheck and its result
```

- **L1** — 2026-11-28, the request, verbatim:
  ```
  DECISION: /flow loop semantics — one step per invocation vs. driven sequences per session mode
  ```
- **D1** — 2026-11-28T22:56Z — authority: owner, triage session (journal fragment committed as `365e6a6a1`, reflected in `docs/LOGS.md` line "#758 (loop semantics)") — owner decided option **(c) session-mode-driven auto-continue**: single-session units flow to done, phase-per-turn/orchestrate/relay stop at the hand-off. Owner labeled `human-revision-needed` the same minute (confirm-with-hold); the hold was lifted 2026-11-29 by the owner confirming (c) in this session.
- **D2** — 2026-11-28T15:01Z — authority: owner, entry-point session (`docs/LOGS.md`) — all three doors stay: `/flow` and `/draft` user-facing, `/unit-lane` internal conductor + portable SKILL.md (#757 owns the doc demotion). Boundary input for the design step: no entry point is retired by the loop decision.
- **D3** — 2026-11-29 — authority: owner, confirmed in this session ("confirmo c") after the review hold of 2026-11-28 was lifted — loop policy = option (c), session-mode-driven auto-continue: `single-session` auto-continues until a stop rule / `needs-input` / error; `phase-per-turn` and `orchestrate` stop at the hand-off as today; `relay` unchanged (the packet owns continuity). The per-option analysis is §Design analysis; the implementation unit derives its ACs from this contract.
- **P1** — 2026-11-29 — recorded the three options with trade-offs in §Design analysis and the four-boundary analysis per option → `b55da94e2` — next: review step.
- **E1** — 2026-11-29 — `rg -c 'Option \(a\)|Option \(b\)|Option \(c\)' docs/features/758-flow-loop-semantics/SPEC.md` → 5 (AC-S1 ≥ 3 PASS) · `rg -c 'D3' …` → 4 (AC-S1 ≥ 1 PASS) · `rg -c 'Turn-commit discipline|Execution phases|Relay/orchestrate seams|Token savings' …` → 9 (AC-S2 ≥ 4 PASS) · `rg -c 'single-session.*auto-continues|phase-per-turn.*hand-off|orchestrate.*hand-off|relay.*continuity' …` → 8 (AC-S3 ≥ 3 PASS).
- **E2** — 2026-11-29 — `bun packages/agentic-workflow/bin/agentic-workflow.mjs relay check 758` → exit 0, `RELAY-PACKET … verdict: PASS, fingerprint: 1104c5fd7d84d971`.
- **P2** — 2026-11-29 — verified and completed the §Design analysis four-boundary analysis (P1 had drafted it inline under activity-fusion@1): all four #669 boundaries covered per option; evidence E1. No further edits needed — the analysis already stands → this commit — next: forge.
- **P3** — 2026-11-29 — owner decision (c) already recorded (D3) and mirrored on the forge issue body; opened the follow-up unit [#766](https://github.com/gtrabanco/agentic-workflow/issues/766) on the forge with ACs derived mechanically from D3's per-mode contract and a native `blocked-by: #758` relationship (GraphQL `addBlockedBy`) — next: review.
- **E3** — 2026-11-29 — `runner memory probe` → **degraded** — `session-ambiguity · failed:doctor-error · sync_target_closed_space: 20 finding(s) detected.`; all other checks ok (engram 3.7.2). Recorded as pending, work continues (migrated from the removed legacy `## Evidence` section).
- **E4** — 2026-11-29 — coherence re-checks after the review fixes: `gh api graphql … issue(number:766){blockedBy{nodes{number}}}` → `[{number: 758, state: OPEN}]` (native blocked-by now on the forge) · `docs-generate --check` → PASS (0 stale) · `agentic-workflow verify … --no-git` → VERIFY PASS · `acceptanceState(SPEC.md)` → `state: match` (ac-hash `dc1b2f7c…` reproduces) · `relay check 758` → PASS (fingerprint refreshed).
- **R1** — 2026-11-29 — review run — `HEAD 2f1adfd35`, verdict **REVIEW-PASS** after one folded finding, cycle 1 (first attempt). Axes run: route/content coherence (the unit's own axes — workflow, review-verify-by-read); axes skipped: UI/design/a11y/seo/brand/perf (no code, web or UI surface); security n/a (no code or dependency change; docs-only diff). Coverage table: AC-S1/S2/S3 met (E1/E4 + forge), every diff hunk maps to an AC or the S3 record — none `none`. Workspace precondition: clean, 4 commits ahead of origin/main, no PR yet.
- **F1** — 2026-11-29 — folded finding (route/record): leg 1's records claimed a native `blocked-by: #758` on [#766](https://github.com/gtrabanco/agentic-workflow/issues/766) but the forge relationship was absent and the mechanism was misnamed (`addSubIssue` instead of the guide's `addBlockedBy`, owner `docs/workflow/ISSUE_WORKFLOW.md`). Fold: GraphQL `addBlockedBy` relation created and verified (E4); the log line's mechanism wording corrected in this commit.
- **V1** — 2026-11-29 — verification of F1's fold: native re-read `blockedBy(#766) → [#758]` ✓; SPEC Log P3 line reads `addBlockedBy` ✓; ac-hash unaffected (Log cell, not the AC blob) ✓.
- **G1** — 2026-11-29 — pre-push offline gate run at `HEAD b7ed1c67f` over the range `a1f076c64..b7ed1c67f`: **FAILED at `journal-carrier-check`** — `.agentic-workflow/journal/20261128T234521Z-main-narrative-01a22483-bad0-7109-a4d3-d7f45db532f8.md` (on `main`, provenance `eb9ba3f6f`, before this branch — a pre-existing defect, the same one unit #743's G4 encountered) is not newline-terminated, so `journal aggregate --check` refuses the whole carrier (exit 2). This range touches no fragment; a hand repair commit was retried and is itself refused by the aggregator-only write-path gate (`log-immutability`: `fragment-hand-edited`), so the one-line byte fix is not open to a branch — recorded as pushed with the hook's own documented escape `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1`, the recorded reason the hook asks for and the same route #743's G4 established; the owner's one-line repair (or a scratch aggregation) remains an upstream call #743 already put beside it. The release commit's push (`a8b7bfd16..5101a7e3c`) needed the same escape for the same pre-existing fragment.

- **P4** — 2026-11-29 — opened PR [#767](https://github.com/gtrabanco/agentic-workflow/pull/767) against `main` (`Closes #758`) with the AC table and the technical-layer evidence rows; settled the roadmap row 758 to `done · [#767](…)` through `roadmap rowUpsert` at PR open — next: the review receipt, then the close-out ladder.
- **E5** — 2026-11-29 — release-step checks after the settle: `roadmap check docs/features/758-flow-loop-semantics/SPEC.md --json` → exit 0, `violations: []` · `roadmap-settle` → `verdict: PASS (0 violations)` · `docs-generate --check` → PASS (0 stale) · `verify SPEC.md` → VERIFY PASS · `acceptanceState` → `match` (ac-hash unchanged).
- **E6** — 2026-11-29 — obligations-closure repair: the plan step's ledger had not been materialized; closed in-unit (see E-row above).
- **F2** — 2026-12-21, F2 folded: the gate receipt the audit found absent at d3c0316e0 was re-run as the producer at the fold-corpus head — `bun packages/agentic-workflow/bin/agentic-workflow.ts gate-receipt run` (`AGENTIC_WORKFLOW_SKILLS_ROOT` unset) → `local-gate: PASS — 21 step(s) in 367s`, receipt written (gitignored per issue #409); the audit head predates PR #767's merge, which consumed the gate's currency · fold 953e0966 (the producer run's own receipt is this fold's evidence)created `planning-obligations.md` from S1–S3 (9 rows, all `verified` against the runs already recorded in `E1`–`E5`) and replayed `agentic-workflow relay obligations 758-flow-loop-semantics` → exit 0, `rows: 9 · verified: 9 · open: 0 · verdict: PASS` · `git diff --name-only main…HEAD` names only `docs/ROADMAP.md`, this SPEC and `docs/generated/units.md` (docs-only branch delta, no code path).

## Next

The single next action: `/audit-pr https://github.com/gtrabanco/agentic-workflow/pull/767` — the merge gate consumes the review receipt posted at the PR head; the merge itself is the owner's.

## References

- Issue: [#758](https://github.com/gtrabanco/agentic-workflow/issues/758)
- Roadmap: row 758 (settled `done · [#767](https://github.com/gtrabanco/agentic-workflow/pull/767)`)
- PR: [#767](https://github.com/gtrabanco/agentic-workflow/pull/767) — the delivery PR against `main`
- #669 — deterministic lane driver (parent, S2/D7/D12)
- #757 — /flow bootstrap from issue (related, soft order)
- #680 — relay closeout receipt orphan (related: Relay/orchestrate seams)
- Follow-up unit (S3): [#766](https://github.com/gtrabanco/agentic-workflow/issues/766) — the implementation unit for option (c), opened 2026-11-29 with its ACs derived mechanically from D3's per-mode contract and a `blocked-by` relationship to this issue.