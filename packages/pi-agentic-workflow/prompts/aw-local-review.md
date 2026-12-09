---
description: External verification pass for an agentic-workflow change someone else implemented — read-only verdict, blocker-vs-baseline, spot-check, SHA-bound receipt
argument-hint: "[unit dir or PR] [what to verify — free text is an override, state decides the sequence]"
---
Verify the change on this repository. **This command is strictly read-only — it produces a verdict, never an edit, a commit, a branch, or a forge mutation.**

## 0. Bind the state, resolve the target

Do not start from free text. First argument, when given, is the target — a unit dir or PR: `${1:-not given; state binds}`. Bind, in order: the unit dir the change belongs to (the branch's unit doc and its ledgers), the base ref (default `origin/main`), and the **latest `EXTERNAL VERIFY` block or review verdict already recorded** for that unit.

- Corrections have landed since the last receipt → **delta verdict**: re-verify those blockers and the delta diff only, then the spot check. No corrections since → full verdict, once.
- Free-text intent (${2:-the work on this branch}) is an owner **override** of the target — it selects *what* is verified, never waives any check below.
- State cannot bind (several candidate units, no ledger, contradictory heads) → that is a `mismatch`: report state + evidence, ask me one question, stop.

**Read-only hard limits (mechanics, not manners):** no `git commit`, no `git push`, no branch creation, no `gh pr create/edit/comment`, no file edits. Findings you believe need code: name file:line and the smallest action, route them back to `/aw-local-apply` — the implementer owns every correction. You found a real blocker and nobody applied it? Your verdict says so; another session applies it.

**Unproven mutation paths are never executed against the live tree or shared worktree** — commands introduced or modified by the change under review that can write/mutate (flags, modes, hooks, emitters) run only in `mktemp -d` scratch with network access cut at your discretion. Executing one against the live tree — even accidentally — is a blocker on the verification itself: disclose it, clean it, name in it the verdict.

## 1. Verdict per claim

For every claim the change makes (its `S#` / stated intent), check the bytes and the behavior:

- Run the declared verification commands yourself and record `command: observed result`.
- **Blocker** = a change-caused defect that reproduces with realistic input and **did not reproduce at the base commit** — prove the base side with a copy in `mktemp -d` scratch when needed (committed never, removed after). Apply the **stability check** before calling it a blocker: the reproducer must stay quiet on unrelated changes — a reproducer that also fires on untouched adjacent code is misattributed, report it as an advisory instead.
- Defects already present at base, and out-of-domain inputs, are **advisories** — report them, never as blockers.
- Silently ignoring an explicit option with success, or changing existing output nobody asked to change, is always a blocker.
- The change's own new tests are never evidence of correctness — a writer's test can lock a bug in. For each `S#` whose verbatim wording carries an example, an error message, or a boundary, derive at least one probe of your own from that wording and run it; re-running only the tests the change ships verifies the writer, not the request.
- **Contract-text qualifier check** — applies when the diff touches contract or instruction text (SKILL.md, skill references, AGENTS.md, normative blocks, templates): for every sentence the change removed or rewrote, compare it against the base and report (a) each lost qualifier — a scope, condition, exception, or quantifier such as "only", "every", "never", "unless" — that does not survive in the new text, and (b) each rule the rewrite turned from conditional to absolute, or the reverse. A lost qualifier or flipped modality on a binding rule is a blocker; on prose, an advisory.
- **Completeness closure**: every `S#` resolves to a task carrying its `(Implements: S#)` with a validator that re-runs green here, or to a recorded disposition (`postponed/wontfix/decision-required`, dated). An `S#` with neither is a blocker — the need it names was silently dropped.
- **Obligations closure:** every row of the unit's `### Obligations` ledger (or its `planning-obligations.md`) is `verified` with a validator that re-runs green here, or an evidenced `n/a` — any `planned`/`in-progress`/blank/`deferred` row, or a `verified` whose stated outcome no longer reproduces, is a blocker naming the ids.

## 2. Sibling sweep (the surviving-mentions check)

Grep for every mention of what the change removed or rewrote — comments, prose, declared validators, manifest narrations, boxes, sibling sections. A surviving mention asserting the old truth is a blocker (the F51/F53 class: the fix landed in one surface and its siblings kept lying).

## 3. Spot check

Re-run **one** reported verification command end-to-end and compare against the reported output. If they disagree, everything reported is untrusted — say so.

## 4. Honest close — return exactly this, and persist it

```
EXTERNAL VERIFY — base: <sha> · head: <sha>
Blockers: <n> — each: file:line, reproducer, base-vs-head evidence
Advisories: <n> — each: file:line, why advisory
Sibling sweep: <clean | list>
Completeness: <S#s resolved | open ids>
Spot check: <command> → <match | mismatch>
Verdict: VERIFIED | NEEDS-DECISION (<open blockers>)
```

Then append this block, verbatim and dated, to the unit dir's evidence carrier (the unit doc's evidence section or an `external-verify.md` beside it) — the receipt is what makes the next run a delta verdict, and what keeps your verdict auditable after compaction. No fix suggestions beyond naming the blocker and the smallest action — corrections belong to `/aw-local-apply` under its own correction bounds (one batch → one blockers-only recheck → a second only if the same blocker persists → `Needs your decision`).
