---
type: fix
scope: standard
ac-hash: pending-design
roadmap_summary: the intent-only-smell check lands as SL-09, report-only, with the closed set at nine and both suite pins followed
---

# fix/834-skill-lint-intent-only-smell

> Fix specification — one single unit document (the re-cut `spec-by-reference`
> shape). The red-first two-commits discipline and the sibling-suite pairing
> stay as AGENTS.md orders them; the owner's `go` and the live probe receipt on
> the issue are the cut inputs.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"qwen4-35b-a3b"},"reasoning_effort":"off"}
```

```text
retention-declaration@1
path | disposition
SPEC.md | kept
decisions.md | not-cut
known-issues.md | not-cut
planning-obligations.md | kept
planning-evidence.md | kept
```

## Objective

Land issue #834's `intent-only-smell` check in the shipped `skill-lint` screen as
the ninth published check (`SL-09`), report-only, with the closed-set pins,
CHECKS.md's row and the CLI contract following the SL-08 precedent — so the
behavioural-rule sentences of the skill surfaces surface as a deletion-queue of
`fix-now (delete)` candidates without ever failing a lane's gate.

## Why

Issue #834 (evidence 2610.04832 — rule sentences carrying exact commands/paths
gain compliance; rules without anchors cost reading without buying behaviour)
was closed by the owner after the live probe (2026-12-07), whose receipt
measured the signal and the noise; the owner's `go` to this unit re-lands the
check the issue designed, with the noise-scoping the probe demanded (the
Governance-Decay guardrail, 2606.22528 — a machine-owned check stays prose).

## User outcome

A skill surface author runs `bun scripts/skill-lint.mjs` and reads, beside the
hard findings, a `warnings:` pane of unanchored rule sentences — every one a
candidate to either gain its anchor (a command, a path, a grammar id, a machine
owner) or be deleted at the fold's authority — and no lane, gate or PR verdict
ever flips because of it.

## Impact

The screen's finding shape gains a `report` field; `screenSkillTree` gains a
`warnings` lane beside `findings` (both consumers — the authoring lint and
`skills discover` — read the same code); the CLI's block gains `REPORT` lines
and one `warnings:` line when warnings exist; CHECKS.md owns the row; the two
suite pins grow to nine; the pi package's bundled tree follows at pack time (no
hand staging). The shipped tree itself now prints ~950 warnings on a scan —
that count is the cleanup queue, not a gate failure.

## Surfaces

- `packages/agentic-workflow`
- `scripts`
- `skills/skill-lint`
- `docs`

## Integration surfaces

- `packages/agentic-workflow/src/skills/screen.mjs` — the check set, the per-line
  detector, the tree-level warnings lane (linked)
- `scripts/skill-lint.mjs` — the block and JSON contract over the engine (linked)
- `packages/agentic-workflow/test/skills.screen.test.mjs` + `scripts/skill-lint.test.mjs`
  — the two suite pins (linked)

## Non-functional requirements

Read-only, pure, offline; the run cost over the live tree stayed inside the
same call the eight checks already paid (the warnings pane costs one more
regex pass per line — no new spawn, no new network).

## Retirements

none — nothing stated anywhere as a runner contract or prose check retires.
The eight-check wording in README/SKILL.md/CHECKS.md upgrades to nine in the
same change (super-sede, not a compatibility copy).

## Non-goals

- No sentence-assembly upgrade: v1 is a line-scoped detector, and its measured
  precision (~49% of flagged lines judged true smells on the held-out sample)
  is recorded in the validation log; the assembly upgrade is the follow-up the
  measurement asks for, not scope smuggled into this unit.
- No auto-deletion: findings land as `fix-now (delete)` candidates only; the
  deletion follows TESTS.md § Deletion authority's analogue — the fold route.
- No hard-gate severity for SL-09: `report-only` is the contract (the issue's
  Governance-Decay scoping preserves every machine-owned prose rule).

## Risk tier

standard (the fix lane's own evidence step re-judges at close).

## Future

- `planned` — sentence-assembly upgrade for SL-09 (continuation-line detection
  against the 8/45 truncated-fragment class the validation measured), when the
  preserve-noise ratio justifies the second commit (owner decides; the probe
  receipt is the input, no new paper reading).

## Future cost

- Every future check-set growth must update both suite pins and the CLI header
  count in the same change (the SL-08 precedent this unit re-follows) — binds
  any author of a tenth check.

## Applicable tests

`bun test packages/agentic-workflow/test/skills.screen.test.mjs` exits 0 ·
`bun test scripts/skill-lint.test.mjs` exits 0 ·
`bun test packages/agentic-workflow/test/skills.cli.test.mjs` exits 0 · the
crate's shipped-tree screens-clean pin stays green (the warnings lane keeps
hard findings empty).

## Known pre-existing issues

- `#868` (if filed later — not assumed) affects this unit: the live tree's
  950 warnings are the queue the check exists to surface, not a defect of the
  unit. Does-not-affect: no assertion in either suite reads a warning count
  against the shipped tree (verified: crate pin asserts `findings === []`).

## Acceptance criteria

- [x] Red-first: the suite landed alone (`a846b429f`, observed red: crate 10/4, scripts 21/4), implementation next, observed green.
- [x] The closed-set pins updated on both suites; the schema package untouched (the check id lives in the engine's frozen array, owned by CHECKS.md).
- [x] CHECKS.md owns the SL-09 row with its allowance + report-only semantics.
- [x] The check runs on the discovery consent screen free — a warning cannot block a candidate.
- [x] The owner-ordered validation ran entirely on `nan/qwen4-35b-a3b` via ONE subagent, its numbers recorded (E4).
- [x] The pre-push gate's own exposes (E5) repaired in their own owners within this unit's branch.

## Evidence

| id | what proves the claim | where |
|---|---|---|
| E1 | red observed before the implementation | commit `a846b429f`; runs in the session journal |
| E2 | green after the implementation, both suite pins + CLI contract | in-session runs, post `0bfb25ad7`; count fix in `b45d5ffe2` |
| E3 | the live-tree scan over the shipped tree (950 warnings, PASS) | session journal, 2026-12-07 |
| E4 | the model-judged precision audit (45 positives + 9 allowance negatives, seed 834) | subagent `4c81a4e0`, numbers in Progress log and PR |
| E5 | the two pre-push exposes repaired (sweep walk + declared suite bounds) | commits `2ca243417`, `50ee96a56`, `278a07cb1` |

## Tasks

- P1 — land the red-first suite commit (the closed-set pin to nine, the
  flag/allow/report-only cases) observed red before any engine change (validator:
  `bun test packages/agentic-workflow/test/skills.screen.test.mjs` exits non-0
  at `a846b429f`) (Implements: S1)
  - Relevant files: packages/agentic-workflow/test/skills.screen.test.mjs, scripts/skill-lint.test.mjs
- P2 — implement SL-09 in the crate's screen (check entry, modal + anchor
  regexes, per-line detector, warnings lane, CLI REPORT block) and observe the
  same suites green (validator: `bun test packages/agentic-workflow/test/skills.screen.test.mjs`
  and `bun test scripts/skill-lint.test.mjs` both exit 0) (Implements: S2, S3, S4)
  - Relevant files: packages/agentic-workflow/src/skills/screen.mjs, scripts/skill-lint.mjs
- P3 — docs currency in the same PR: CHECKS.md's ninth row, the SKILL.md/README
  count restate, the pi-package changeset, the roadmap Fixes row (validator:
  `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check`
  exits 0) (Implements: S1, S2)
  - Relevant files: skills/skill-lint/references/CHECKS.md, skills/skill-lint/SKILL.md, packages/agentic-workflow/README.md, .changeset/834-intent-only-smell.md, docs/ROADMAP.md
- P4 — the owner-ordered validation: one subagent on `nan/qwen4-35b-a3b` scores
  a seeded stratified sample of the live warnings + allowance negatives;
  precision and allowance correctness recorded in the Progress log (validator:
  the subagent id `4c81a4e0` in the session journal and its numbers below)
  (Implements: S2)
- P5 — repair the two pre-push gate defects the push surfaced where they sit in
  their own owners (the promise-coherence walk skips the worktrees namespace;
  the history-walk suites carry declared suite bounds) (validator:
  `node scripts/run-root-suite.mjs` exits 0) (Implements: S3)

## Triaged steps

> Delivery mode: inline — the phases landed before the re-triage cut was pasted
> back (the owner's `go`); no relay packet exists, so the seam verdict notes
> the ask and the branch carries the work.

```text
unit-route@1
command: runner unit-route --triage 834-intent-only-smell
unit: 834-intent-only-smell (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/834-intent-only-smell
relay-seam: ask (relay.seam; absent = ask) — resolved inline by the owner's go
```

relay-next: none — the phases are complete on this branch; the coherence
review remains the unit's closing evidence carrier (step `review`).
## Progress log

- `E1` — red observed at `a846b429f`: crate suite 10 pass / 4 fail, scripts
  suite 21 pass / 4 fail (the count pins and the new cases, nothing old).
- `E2` — green observed after the implementation: crate 14/0, scripts 25/0,
  CLI contract 11/0. Two defects fixed pre-green (the `/i` on the leading-modal
  guard; the mixed-fixture's missing comment), then one expectation correction
  (line 16→17, a sampling miscount) landed in its own commit `b45d5ffe2` per
  the case rule.
- `E3` — live-tree scan recorded: 950 warnings over the shipped `skills/`,
  verdict PASS, exit 0.
- `E4` — the owner-ordered validation: ONE subagent (id `4c81a4e0`, model
  `nan/qwen4-35b-a3b:off`) scored a seeded stratified sample (45 live warnings
  + 9 allowance-released negatives, seed 834): **precision 22/45 ≈ 49%**
  (dominant NOT-SMELL cause: truncated continuation lines — 8 of 45), and
  **allowance correctness 9/9 = 100%** — no released line was judged a real
  smell. Numbers demanded by the owner and recorded here and in the PR.
- `E5` — the pre-push gate's two exposes: `corpus-delta-check` and
  `lane-era-lineage` suite walls (declared suite bounds re-measured and pinned),
  and `expect promise-coherence` walk clipping at the 20,000-entries ceiling on
  the worktree-loaded tree (the `.worktrees` skip list fix), both in their own
  commits.

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed
yet. A folded row leaves this table and becomes a `## Log` line. Rows are appended
by `review-change` and `triage-issue` — the writers the `review-findings` truth
class of the ownership map (`skills/pre-execution-review/references/LEDGERS.md`)
declares; this section is that ledger's collapsed carrier, never a second ledger,
and no other writer touches it.

The carrier grammar (`findings-table@1`): the OPEN rows only, appended by
`review-change` and `triage-issue`. A folded row leaves the table and becomes a
`## Log` line, so this table never grows a history column.

```text
findings-table@1
column | shape | what it holds
id | F<n> | the stable finding id a fold and a log line cite
target | S<n> · <file>:<line> | the requirement or the location the finding names
axis | <axis> | the review axis that found it
severity | BLOCKER \| CRITICAL \| WARNING \| SUGGESTION | the published ladder (meanings owned by `skills/review-implementation/references/CLASSIFY.md` §Severity ladder): `BLOCKER` requires a reproducer and is never a conversion target
impact | blocking \| docs-only \| report-only | whether the finding affects behaviour, only documents, or nothing that blocks: `blocking`/`docs-only` for a `BLOCKER`, and `report-only` for a pre-existing advisory, which never earns a correction round
class | product \| plan \| source \| environment \| runtime \| workflow | the owner that repairs it; `workflow` names the workflow's own scaffold, gate or carrier and is `report-only`, routed upstream (issue #698)
route | fold \| replan-in-unit \| decision-required \| product owner — … \| <free prose> | where the row goes; the router reads this column's head first (`runner unit-route`), and `class` names the owner that repairs it
```

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|


## Log

- `F1` — **F1** folded · fold SHAs below · in `packages/agentic-workflow/src/` · swept: `/eight .{0,25}(check|skill-lint)/` → expected 0 in `packages/agentic-workflow/{src,test}/**/*.mjs` + `skills/{init-workspace,product-audit}/references/*.md`
- `F2` — **F2** folded · in `packages/agentic-workflow/src/skills/screen.mjs` · the three `@returns` blocks now state `report?: true` and the `warnings` lane + `tally.warnings`
- `F3` — **F3** folded · in `skills/skill-lint/references/CHECKS.md` · the row and the changeset now disclose the 16-character floor and the any-backtick admit
- `F4` — **F4** folded · in `packages/agentic-workflow/src/skills/screen.mjs` · `CONTROL`/`quoteSafe` at the `add()` boundary; every check's detail quotes control bytes as `^[`
- `F5` — **F5** folded · in `packages/agentic-workflow/src/skills/screen.mjs` · one `byPathThenLine` comparator imported by `scripts/skill-lint.mjs`, replacing the joined-key sort
- `X` — this section records post-merge review findings if any arrive.
- `R1` — review-change final PR review (PR #878) · reviewer review-change · reviewer qwen4-35b-a3b orchestrator over five isolated subagent passes · HEAD `1558be49efe7dff32f6f95732bd6858cd87da908` · cycle 1 · axes run: code, security, verify, brand, perf (+ inline api-usage) · design/a11y/SEO skipped: no UI/web surface · verdict REVIEW-FAIL: 5 fix-now rows (F1–F5) on the open carrier
- `V1` — F1 · packages/agentic-workflow/src/runner/skills.mjs:8 + src/skills/discovery.mjs:9 + test/skills.discovery.test.mjs:7 · reviewer review-change · HEAD `1558be49efe7dff32f6f95732bd6858cd87da908` · recheck direct read (rg stale "eight" restatements at the head, three files) · confirmed
- `V2` — F2 · packages/agentic-workflow/src/skills/screen.mjs:188,289,302 · reviewer review-change · HEAD `1558be49efe7dff32f6f95732bd6858cd87da908` · recheck direct read (the @returns blocks omit the `report` field and both tree screeners' `warnings`/`tally.warnings`) · confirmed
- `V3` — F3 · skills/skill-lint/references/CHECKS.md:33 · reviewer review-change · HEAD `1558be49efe7dff32f6f95732bd6858cd87da908` · recheck direct read (the row omits the `line.length >= 16` floor and the any-backtick admit the engine applies at screen.mjs:272,274) · confirmed
- `V4` — F4 · packages/agentic-workflow/src/skills/screen.mjs:278 · reviewer review-change · HEAD `1558be49efe7dff32f6f95732bd6858cd87da908` · recheck direct read (SL-03's INVISIBLE class excludes ESC 0x1B; the `add` detail echo reaches console.log verbatim — reproducer-shaped sink, the echo class pre-dates the unit, the REPORT lane multiplies it) · confirmed
- `V5` — F5 · scripts/skill-lint.mjs:108 · reviewer review-change · HEAD `1558be49efe7dff32f6f95732bd6858cd87da908` · recheck reproducer (`bun -e` on rows a.md:1 / a.md-x:5 under the shipped comparator prints a.md-x first, violating the script's documented path-and-line order) · confirmed
- `G1` — HEAD `1558be49efe7dff32f6f95732bd6858cd87da908` | `runner gate-receipt run` (bun packages/agentic-workflow/bin/agentic-workflow.mjs gate-receipt run, 22 local-gate checks) | exit 1 — verdict fail: crate-suite-bun 17 pass / 1 fail / 4 skipped; the failing suites (doc.query + doc.hybrid, 9 degradation-appearance cases) replicate identically at `origin/main` (differential run in a throwaway .worktrees/aw-review-base checkout) — pre-existing at the base, report-only per the baseline-advisory rule, never a correction round of this unit

## Next

→ Next: the PR `fix/834-intent-only-smell` opens against `main`; the external
verify is the owner's; the fold routes the 950 warnings unit by unit as
`fix-now (delete)` decisions.

## References

- Issue: [#834](https://github.com/gtrabanco/agentic-workflow/issues/834)
- Evidence: 2610.04832 (the issue's own citation), 2606.22528 (Governance
  Decay, the GATE_INVENTORY row)
- Paper receipts: the #837 probe (2310.00953-family's repo application,
  arXiv 2606.00953) — unrelated to this unit's core, cited only as the
  validation-probe method precedent.
- The SL-08 precedent: issue #726's addendum commit `8f8a7a9`.

## Branch

`fix/834-intent-only-smell`
