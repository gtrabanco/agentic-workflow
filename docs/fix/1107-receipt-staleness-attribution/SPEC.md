---
type: fix
scope: standard
---

# fix/1107-receipt-staleness-attribution

> Fix specification — one single unit document. Issue #1107: a stale `verify`
> on a review or gate receipt names changed paths but never their origin. This
> unit adds a staleness-attribution step in the crate so the stale block
> answers *where each changed path came from* — origin, introducing commit,
> merge-conflict resolution, closed class — and fails nothing: attribution
> explains, never exempts.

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

## Issue

`#1107` — tracked issue in the project's forge
(https://github.com/gtrabanco/agentic-workflow/issues/1107). The PR must close
it via `Closes #1107` in the body.

## Specs

Requirements quoted verbatim from the issue. Later corrections are appended
under their own id and never rewrite an id.

**S1 — Staleness attribution in both verify commands.**
> A staleness-attribution step in the crate (both `review-receipt verify` and `gate-receipt verify`; surfaced too in `audit-pr-gate`'s blocked marker) that, per changed path, answers:
> 1. **Origin** — `main` (introduced by a commit already on the base) vs `branch` (born on this unit's side), via commit-walk over the delta range.
> 2. **Introducing commit** — short sha + subject, the same data `git log -- <path>` already answers.
> 3. **Merge resolution flag** — the path differs from both parents of an intervening merge commit → `conflict-resolved`, the signal a human touched it while integrating.
> 4. **Class** — `non-affecting` / `ceremony-bookkeeping` / `affecting`, straight from the existing closed matchers. The stale block then prints one grouped summary (`main-integrated: N paths · bookkeeping: M · branch-substantive: K`) instead of (or beside) the flat list.

**S2 — Fail-closed preserved: attribution never exempts.**
> Fail-closed preserved: attribution **explains**, it never exempts. A current/stale verdict never changes because of the attribution — the grouping only makes the next action (re-run gate, repair receipt, or genuine re-review) obvious.

## Impact

- Consumers: the merge gate (`audit-pr-gate`'s BLOCKED marker), the review and gate receipt verify commands, and every operator reading a stale reason today (field case: PR #1095, receipts at `64a32fbe…` voided at head `7e832bf9…` — three provenances, one of them a hand-resolved merge).
- Callers: `judgeGateReceipt` (gate-receipt) and `judgeReceipt`/`receiptStatus` (review-receipt) fail exactly as before; only the *reason* grows. `audit-pr-gate` re-uses both judges, so no verdict moves.
- `main`-integrated paths are re-reviewed work in their own PR — the grouped summary makes that legible. `docs/research/ATTRIBUTION.md` and `docs/passive/` (naming them was the field case) are **not** closed classes — class stays as the matchers say; extending inert classes is #1055’s, quoted by the issue itself.

## Surfaces

- packages/agentic-workflow
- docs/workflow

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---|---|---|
| `runner review-receipt verify` stale block | per-path attribution lines + grouped summary appended to `reason` | done |
| `runner gate-receipt verify` stale block | same | done |
| `audit-pr-gate` BLOCKED marker + `reason` | same | done |
| schema: `staleness-attribution` class vocabulary | export from `packages/agentic-workflow-schema/src/vocabularies.ts` | done |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| observability (stderr progress, stdout machine receipt) | both verify-CLI layers + the module | done |
| error states (unresolvable delta / ambiguous conflict → attribution omitted, `attribution: n/a`) | same | done |
| performance | batched git calls; no per-path spawn | done |
| security-by-default | attribution class names come from the matchers' published vocabulary, never paths | n/a |
| a11y | n/a | n/a |
| i18n-and-copy | English-only | n/a |

## Retirements

None — strictly additive. The flat path list is not removed anywhere; the grouped summary is added *beside* it. No surface, token or contract is retired; no consumer changes shape.

## Non-goals

- Extending the inert/ceremony classes (`NON_AFFECTING_*`, `CEREMONY_BOOKKEEPING_*`) — #1055 owns the config-tracked extension, quoted by the issue.
- Changing any verdict, exit code or receipt marker. Receipt emitters, `shouldPost`, `receiptStatus`, the merge gate's receipt protocol are untouched.
- A `verify` subprocess exit-code change: current/absent/stale/invalid/missing codes unchanged (issue #991 owns the exit contract).
- Fixing or tracking *why* a receipt was emitted; only diagnosing a delta being diagnosed today.
- `scope-manifest` 's behavior unchanged (its judge answers byte-identically; only stale reasons change downstream).
- No change to the `docs/research/ATTRIBUTION.md`/`docs/passive/` classes — the issue names them as the *observed* trigger, not as classes to add.

## Risk tier

- **Tier** — `standard` (runner ceremony tier classify --paths: 5 executable paths, no escalating signals, fail-closed-upward on empty diff) · **Task Size** — understood + contained + resumable-from-diff

## Future

- 2026-12-21 — `open` — The issue names #1074 (failure-attribution contract for decisions) as a broader, item-aligned surface — a general attribution contract for decisions. Deferred by the issue itself ("broader; item-aligned in spirit, different surface").

Reviewed at unit close: 2026-12-21, one open row (the #1074 idea the issue itself defers) — kept as an `open` Future row, not planned here.

## Future cost

- The attribution vocabulary lives in the schema package now; a class a future unit adds must extend it there, and every consumer reads the exported constant, never a local string (owner: the schema package's README block `staleness-attribution@1`).

## Applicable tests

- `packages/agentic-workflow/test/receipt-staleness-attribution.test.ts` — fixture attributions (3 provenance classes, conflict flag, grouped summary), pure-contract.
- `packages/agentic-workflow/test/review-receipt.test.ts` — the layered integration: attribution output alongside the fail-closed guarantee; scope-judge integration unchanged.
- `packages/agentic-workflow/test/gate-receipt.test.ts` — the judge layer integration.
- `packages/agentic-workflow/test/audit-pr-receipt.test.ts` — the blocked marker carries the grouped line.
- `packages/agentic-workflow-schema/test/` — vocabulary parity.

## Known pre-existing issues

- Review-receipt and gate-receipt verify both running the whole per-commit walk **twice** when the two commands run in one audit-pr-gate evaluate call: the layered `evaluateAttribution({deep:false})` step avoids a duplicate walk in practice (named here, not fixed — the shared module is the design).
- The verify commands fail closed on an unresolvable delta today (`changedPaths: null`); the unit does not change that guarantee, only enriches the stale reason.

## Tasks

- P1 — `getHeadSubject`/`mergeBase`/`changedPathsBetween` exist and are imported by the new module; fix the `merge-branch-a` fixture bug (validator: `bun test test/receipt-staleness-attribution.test.ts` red-first commit lands green at that moment)
  (Implements: S1)
  - Relevant files: packages/agentic-workflow/src/review-receipt/index.ts, packages/agentic-workflow/test/receipt-staleness-attribution.test.ts
- P2 — the attribution module: pure functions `originOf`, `introducingCommitFor`, `conflictResolvedPaths`, `attachAttribution`, `groupAttribution`, `renderGroupedLine`, `originOfCommand`, `introduceCommitOfCommand`, `conflictResolvedPathsCommand`, `forgeAttributionBlock` (validator: `bun test test/receipt-staleness-attribution.test.ts` exits 0)
  (Implements: ```S1```, S2)
  - Relevant files: packages/agentic-workflow/src/review-receipt/attribution.ts, packages/agentic-workflow/test/receipt-staleness-attribution.test.ts
- P3 — wire the module into `judgeReceipt`'s stale branch: append the grouped line to `reason`, add `attribution` to the report shape; scope-judge path unchanged (validator: `bun test test/review-receipt.test.ts` exits 0)
  (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow/src/review-receipt/index.ts
- P4 — wire into `judgeGateReceipt`'s stale branch: same additive fields (validator: `bun test test/gate-receipt.test.ts` exits 0)
  (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow/src/gate-receipt/index.ts
- P5 — wire into `audit-pr-gate`'s BLOCKED marker + evaluate report: the grouped line carried beside the blockers (validator: `bun test test/audit-pr-receipt.test.ts` exits 0)
  (Implements: S1)
  - Relevant files: packages/agentic-workflow/src/audit-pr-gate/index.ts
- P6 — schema vocabularies: export `STALENESS_ATTRIBUTION_CLASSES` + review the schema package README's staleness-attribution block (validator: cd packages/agentic-workflow-schema && bun test test/vocabularies.test.ts exits 0)
  (Implements: S1)
  - Relevant files: packages/agentic-workflow-schema/src/vocabularies.ts
- P7 — end-to-end verification: the layered-integration suite + the project gate (validator: `bun run test` in packages/agentic-workflow, schema parity, typecheck)
  (Implements: S1, S2)

### Planning evidence

| claim | source | verified | verdict |
|---|---|---|---|
| The fix must land in the crate both verify commands share | issue #1107, "What and why (mechanism)" | cited issue text | cited issue |
| `judgeReceipt` and `judgeGateReceipt` never invent a stale reason | scope-manifest/index.ts bookkeeping guarantees; review-receipt/index.ts judge rules | cited issue | cited issue |
| Existing classes drive the matching | `NON_AFFECTING_PATHS`/`CEREMONY_BOOKKEEPING_*` in scope-manifest/index.ts | read | verified |
| `merge-branch-a` fixture bug exists | P1's own validator (red-first) | P1 run | verified |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S2 | attribution never exempts — verdict set, exit codes, marker shapes byte-identical | P3-P6 | P3, P4, P5 | lane | suites green | E rows | verified |
| O2 | issue | class names come from the matchers' vocabulary, never a second copy | P2 | P2 | lane | vocabularies parity | E rows | verified |
| O3 | issue | conflict-resolved flag: a hand-resolved file named by the introducing merge commit | P2 | P2 | lane | fixture test | E rows | verified |
| O4 | issue | grouped summary `main-integrated: N · bookkeeping: M · branch-substantive: K` readable in one line | P2 | P2 | lane | fixture test | E rows | verified |
| O5 | issue | batched git: zero per-path spawns in the attribution walk | P2 | P2 | lane | fixture test | code review | verified |
| O6 | S2 | unresolvable delta → attribution omitted, reason unchanged (fail closed) | P3-P5 | P3, P4, P5 | lane | suites green | E rows | verified |

## Triaged steps

> Paste the `## Triaged steps` block from `runner unit-route --triage <slug>`
> here verbatim (owner: skills/unit-lane/SKILL.md §Turn contract).

```text
TRIAGE — 1107-receipt-staleness-attribution (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
```

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-21, the issue, verbatim:
  ```
  DIAGNOSTIC: receipt staleness attribution — a stale verify names changed paths but never their origin, introducing commit or merge-conflict resolution

  ## Goal

  When a review or gate receipt goes `stale`, the judge's output is **a path list with no attribution**. The consumer learns *which files* changed but never *where the change came from*: which commits introduced it, whether the path arrived through a `main` integration (already reviewed and gated in its own PR), whether it was a hand-resolved merge-conflict fix, or which closed class it belongs to. Debugging a stale receipt today is manual git archaeology repeated by every session that hits it.

  Observed on PR #1095 (feat/866-…, 2026-12-21): both receipts staled simultaneously and the operator spent a full session re-deriving by hand what the judge already had within reach.

  ## The field case (10 minutes of manual archaeology the machine could do)

  - `runner review-receipt verify --pr 1095` → `stale`, reason: `receipt at 64a32fbe…, head is 7e832bf93…` + `the head delta touches the reviewed surface: <27 paths>`. No commits, no origin, no classes.
  - `runner gate-receipt verify` → `stale` + `changed: <23 paths>` + `route: re-run runner gate-receipt run`. Same opacity.
  - Manual derivation (what the output should have said):
    - Head delta = **three distinct provenances**:
      1. `main` integrations, already gated in their own PRs: `fix(1045)` crate build-order changes (…), `fix(719)/(743)/(644)/(84)/(942)/(816)/(758)/(65)` fold batches, find-corpus re-pin — every one merged into `main` and reviewed there.
      2. Same-branch log/relay bookkeeping: ten `docs(log)` / `docs(1071)` / passive-carrier commits from the 4-leg relay… — ceremony-shaped, but … don't match any closed class, so they read as "affecting".
      3. An integration merge with hand-resolved conflicts: `7e832bf93 Merge branch 'main' into feat/866-…` resolved 4 files against both parents (…) — exactly the case the operator suspected (…).
    - Only provenance class 3 is *this PR's own* substantive change; class 1 is re-reviewed main work; class 2 is ceremony bookkeeping.

  ## What and why (mechanism)

  - `changedManifestPaths` (schema pkg, gate receipt) already computes the per-path diff between the signed manifest and current bytes, but emits bare `string[]` — no origin, no commit, no class.
  - `judgeReceipt` (review receipt) + `changedPathsBetween` + `isNonAffecting`/`isCeremonyBookkeeping` (scope-manifest) classify paths internally and then throw the classification away: the stale reason flattens affecting paths into one comma list.
  - The merge-conflict fact is one `git log`/`git rev-parse` away on both sides of a merge commit (a file that differs from both parents was hand-resolved) yet nothing asks.
  - Cost: every false-stale triggers a full receipt re-production cycle + re-review route (`/review-change`) even when the delta is provably foreign or bookkeeping — the #698/#1055 economics problem re-entering through the diagnostics door.

  ## Proposed shape

  A staleness-attribution step in the crate (both `review-receipt verify` and `gate-receipt verify`; surfaced too in `audit-pr-gate`'s blocked marker) that, per changed path, answers:
  1. **Origin** — `main` (introduced by a commit already on the base) via commit-walk over the delta range, `branch` (born on this unit's side).
  2. **Introducing commit** — short sha + subject, the same data `git log -- <path>` already answers.
  3. **Merge resolution flag** — the path differs from both parents of an intervening merge commit → `conflict-resolved`, the signal a human touched it while integrating.
  4. **Class** — `non-affecting` / `ceremony-bookkeeping` / `affecting`, straight from the existing closed matchers. The stale block then prints one grouped summary (`main-integrated: N paths · bookkeeping: M · branch-substantive: example-surface`) instead of (or beside) the flat list.

  Fail-closed preserved: attribution explains, it never exempts. A current/stale verdict never changes because of the attribution — the grouping only makes the next action (re-run gate, repair receipt, or genuine re-review) obvious. #1055 owns extending the inert classes; this issue owns *diagnosing* the delta, a separate, smaller surface.

  ## Workaround (confirmed, exists but manual)

  `git diff --name-only <receipt-sha>..HEAD`, filter closed classes by hand, then per-path `git log … -1 -- <path>` + `git merge-base --is-ancestor <c> main` for origin, and a both-parents diff on the merge commit for conflict resolution. Re-derivable (this session did it), but unrecorded, untyped and repeated every time. No machine workaround exists.

  ## Acceptance shape

  A stale `verify` on a delta of → grouped, attributed paths where "all main-integrated + bookkeeping, zero branch-substantive" (or its converse "2 branch-substantive files, hand-resolved in merge X") is readable in one line; tests pin each provenance class on fixture repos (existing suites in `packages/agentic-workflow/test/` are the precedent).

  ## Surfaces

  - `docs`
  - `packages/agentic-workflow`
  ```
- **P1** — 2026-12-21, red-first suite + attribution module: the fixture pins
  origin (`main`/`branch`), introducing commit, the hand-resolved merge flag,
  the closed class and the grouped line; the class vocabulary exported by the
  schema package · commit `2d3931420` (red) → `39142a279` (green).
- **E1** — 2026-12-21, `bun test test/receipt-staleness-attribution.test.ts` ·
  exit 0 · 13 pass · 0 fail · the module, the schema vocabulary, and the
  review-receipt verify wiring all green.
- **E2** — 2026-12-21, `bun test test/review-receipt.test.ts test/gate-receipt.test.ts test/audit-pr-receipt.test.ts test/scope-manifest.test.ts`
  · exit 0 · 95 pass · 0 fail.
- **E3** — 2026-12-21, `cd packages/agentic-workflow && bun run test` · exit 0
  · 206 suites PASS.
- **E4** — 2026-12-21, `cd packages/agentic-workflow-schema && bun test` · exit
  0 · 1247 pass · 0 fail.
- **E5** — 2026-12-21, `bun run typecheck` (agentic-workflow) · exit 0 (the
  branch's pre-existing `config-text.ts` async/Promise defect and the
  `bun:test` import fixed in the same leg).
- **R1** — 2026-12-21, coherence review (relay leg 2, fresh context, whole-result
  review against the charter and `## Acceptance criteria` S1/S2 + O1–O6) · HEAD
  `f73ddccbd` (base `c5bbd2e54`, 18 files / 1214 insertions) · S1 resolves to
  P1–P6 in the `## Tasks` list (origin/introducing commit/conflict flag/class +
  grouped line, three surfaces: `review-receipt verify`, `gate-receipt verify`,
  `audit-pr-gate` blocked body) · S2 holds: the verdict text, exit codes and
  marker bytes are computed before attribution and never rewritten; attribution
  appends to `reason` and `attribution: n/a` omits it on an unresolvable delta
  (fail closed, O6) · O1–O6 all `verified` with green validators re-run here ·
  class names read the schema-published `STALENESS_ATTRIBUTION_CLASSES`, never a
  local literal (O2) · one batched `git log` walk + one `git diff` per merge
  parent, zero per-path spawn (O5) · `forgeAttributionBlock` renders the grouped
  line plus one attribution line per path (O4) · findings: none in the change's
  own contract; the coherence sweep is clean · checks re-run: `bun run --cwd
  packages/agentic-workflow typecheck` exit 0 · `bun test` over the attribution +
  review-receipt + gate-receipt + audit-pr-receipt + scope-manifest suites · 108
  pass / 0 fail · `local-gate` root-suite exit 0 after `build:compile` rebuilt
  the gitignored AOT binary the suite needs (the earlier bench-aot failure was
  environmental, not a branch defect) · `unit-lineage --branch --stage plan`
  LINEAGE OK. Remaining: the PR + the `/review-change` receipt at its head.
- **G1** — 2026-12-21, GATE-RAN · HEAD `feeebb68d0ac959f038ab6af92f611f04bdc88f0`
  · `runner gate-receipt run` (the producer chain: run 1 at `951d8c2a2` after the
  delivery edits exited 0, manifest
  `39d22b153243a10007351b9719cfc86e43e8df7f4014673435762b19d925b582`; run 2 at
  `feeebb68d` after this record's own bytes moved, exit 0, manifest
  `5944f14dcd5571ac73c1fb909e50a7c91924772c6f6ce6f775f4eac336f851f3`) · exit 0
  · local-gate PASS 21/0/0 · `gate-receipt verify` answers `current`+`pass`.

## Next

Coherence review done (R1, leg 2); PR [#1108](https://github.com/gtrabanco/agentic-workflow/pull/1108)
opened; the `/review-change` receipt posts at the PR head, then `State: Complete`.


## References

- Closes #1107
- PR: https://github.com/gtrabanco/agentic-workflow/pull/1108
- Issue [#1107](https://github.com/gtrabanco/agentic-workflow/issues/1107) — this unit's tracked issue.
- Issue #1055 — inert classes as config (classification extension; orthogonal owner).
- Issue #1074 — failure-attribution contract for decisions (broader; different surface — Future row).
- Issue #698 — repair receipt / ceremony economics (the consumer of better diagnostics).
- Issue #991 — delivery-conditions exit contract (the verify exit codes stay untouched).
- Field case: PR #1095, receipts at `64a32fbe75…` voided at head `7e832bf931…`.
- roadmaps: `docs/ROADMAP.md` § Fixes (row registered 2026-12-21, commit 1f1e5a307).

## Branch

`fix/1107-receipt-staleness-attribution`

## Depends on

None — independent. #1055's class extension is its own unit; both land without ordering.

## Regression scope

- The current/stale verdict, the verify exit codes, `shouldPost`, `judgeReceipt`/`judgeGateReceipt`'s shape and the receipt markers stay byte-identical — regression suite: `packages/agentic-workflow/test/review-receipt.test.ts`, `test/gate-receipt.test.ts`, `test/audit-pr-receipt.test.ts` green at each phase.
- The scope-judge's fail-closed guarantees stay untouched (`changedPaths: null` is never current; a legacy scope-less receipt stays head-bound) — same suites.
- `scope-manifest`'s judge answers byte-identically — `test/scope-manifest.test.ts` green.
- The merge gate's receipt protocol and marker regexes stay byte-identical — `test/audit-pr-receipt.test.ts` green.
