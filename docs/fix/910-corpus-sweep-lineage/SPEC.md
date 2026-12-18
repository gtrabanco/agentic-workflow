---
type: fix
scope: small
roadmap_summary: Issue [#910](https://github.com/gtrabanco/agentic-workflow/issues/910) — the per-commit corpus sweep judges every commit of `base..HEAD` against the frozen base's arithmetic, so a commit merged in from a lineage cut *before* the base refuses for counts it never carried; `main` is red on the step and on the sibling suite, and the re-freeze workaround has been applied six times without fixing the shape. The fix separates lineages with the ancestor test already in the file and judges an off-lineage commit against its own divergence point, keeping #818's net-zero leg.
ac-hash: d18093b3bd19c9c80b989299a7edf135bf672b7e62cc8f2d6534140fc0920d5e
---

# fix/910-corpus-sweep-lineage

> One-line: the sweep asks a merged-in branch for counts its lineage never saw.
> The ancestor test already in the file answers who owes the base's arithmetic;
> the commits that do not descend are judged against **their own divergence
> point** instead, so the false positive leaves and #818's net-zero leg stays.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"claude-opus-4-5"},"reasoning_effort":"high"}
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

## Issue

`#910` — tracked issue in the project's forge, labels `bug` + `needs-triage`,
severity recorded as `high — main is red on two suites and every push is gated
behind it`. The PR closes it via `Closes #910`.

The issue declares one scheduler surface, `scripts`; the carrier README it also
edits is not a keyable surface today and says so in the issue's `## Notes`.

## Specs

Requirements, numbered `S#`, quoting the issue's own words verbatim.

**S1 — the defect.**
> The per-commit corpus sweep (issue #818's leg) judges **every** commit in `base..HEAD` against the frozen base's arithmetic — `base.counts + Σ realized deltas` — but a commit that enters the range through a merge from a lineage **cut before the base was frozen** never saw those counts. Its tree measures the corpus as it stood when that branch diverged, so the sweep refuses it as "a corpus movement no delta declared". The refusal names a cause that is false: nothing moved, the commit simply predates the freeze.

**S2 — the cost.**
> Every push waits on the pre-push hook, and the remedy the carrier README names — re-freeze the base — has been applied **six times** (`c0426833d`, `9b6b0e1a6`, `283e6cd8c`, `f4e9909ad`, `e6de7e2bf`, `4d46f49cd`, three of them titled "the *n*th main integration") without the shape being fixed, because each re-freeze is verified with a bounded `--base` while the gate runs the unbounded range.

**S3 — the expected behaviour.**
> The base's arithmetic is owed only by commits whose lineage descends from it. A commit merged in from an older cut point is history the freeze never saw: it must not be refused for not matching counts it never carried. It should still be **measured and reported**, and it should still be judged against *its own* expectation — the corpus at the point its lineage diverged — so a real movement inside the merged branch (including a `−1`/`+1` net-zero pair, the exact case #818 was filed for) keeps refusing.

**S4 — AC2: the three fixture cases.**
> The sibling suite gains a merge-shape fixture with three cases: a branch merged in with no corpus movement **passes**; the same fixture with a net `+1` **refuses**; the same fixture with a `−1`/`+1` net-zero **refuses at the dip commit** (the #818 leg is preserved, not traded away).

**S5 — AC3: never silently dropped.**
> Off-lineage commits are visible — a count in the envelope's `swept` and a line in the verdict block — never silently dropped.

**S6 — AC4: the refusal text.**
> The refusal text no longer claims "a corpus movement no delta declared" for a commit that is not on the base's lineage.

**S7 — the root cause.**
> Issue #818's sweep enumerates `git rev-list --reverse --topo-order --parents <from>..<to>` (`commitGraph`) and compares each commit unconditionally. #818's own plan left the merge case open and never closed it: `PE-007 | unknown | … not sampled this session`. The review never re-checked it. The fix's discriminator already exists in the file: `isAncestor(root, sha, descendant)` at `scripts/corpus-delta-check.mjs:1068`.

**S8 — the push blocker this unit hit, and its subject.**
> The pre-push gate refused this branch on `scripts/contributor-route.test.mjs`'s `S5` case, which reads the branch's diff and refuses any path outside a frozen root list that belongs to one unit's delivery: `+ [ 'scripts/corpus-delta-check.mjs', 'scripts/corpus-delta-check.test.mjs' ] - []`. Its own history shows the same landmine met once before and answered by widening the list (`bab07b32e fix(890): admit the workflow-state root into the S5 touched set`). A case may only judge a branch that is its own unit's, so the subject is now derived from the unit's own files and a stranger's branch is reported as having no subject — the assertion keeps its full strength on the branch it belongs to.

**S9 — the owner's correction directive after the external verify (2026-12-10), verbatim.**
> Apply to this repository: triage and fix those that deserve to fix but understand the context before fix and check you haven't broke another different thing, if you have done, start the loop again until you fixed full symbol/related stuff

The objects in scope are the three advisories of `external-verify.md` (A1, A2,
A3 — the only open findings this unit carries); the disposition is D5.

## Impact

- `scripts/corpus-delta-check.mjs` — `sweepRange` gains the lineage split: the
  realized-delta propagation stays whole for every commit, a commit that does
  not descend from `from` is judged against `git merge-base <from> <sha>` and
  counted, and the tally is reported through `swept`.
- `scripts/corpus-delta-check.test.mjs` — one merge-shape fixture helper and
  three cases (S4).
- `.agentic-workflow/corpus-deltas/README.md` — the re-freeze section says a
  merge from an older lineage is not a re-freeze trigger, and names the case
  that still is.
- `docs/ROADMAP.md` and `docs/generated/units.md` — written by their own writers
  (`ceremony roadmap row-upsert`, `runner docs-generate`), never by hand.
- No changeset: the version-parity content triggers are `skills/` and
  `packages/pi-agentic-workflow/` (`scripts/version-parity-gate.mjs:88-92`) and
  this unit touches neither (`PE-006`).

## Surfaces

- `scripts`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| the pre-push hook's `corpus-delta-check` step | reads the same script from the tree being pushed, so a branch carrying this fix is judged by it — the bootstrap that lets this unit publish without a gate exception | `n/a` — the step's argv is unchanged |
| `scripts/corpus-delta-check.test.mjs`'s real-tree case | measures this repository's own history, so it goes from red to green with the fix in the tree | `covered` — O3 |
| the carrier's `base.json` | unchanged: no re-freeze is needed for this unit, which is the point | `n/a` |
| the `--json` envelope | gains one key inside `swept`; no published schema mirrors this envelope (`rg -rn "swept" packages/agentic-workflow-schema/src/` answers nothing) | `covered` — O4 |

## Non-functional requirements

The charter's `Standing requirements` list names none for this repository, so the
section degrades to one recorded `manual:` obligation.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| error states | the divergence probe | covered: O2 — an unresolvable `git merge-base` never refuses on a guess, it reports nothing |
| performance | the sweep | covered: O5 — one `merge-base` call per off-lineage commit and one cached measurement each; the real repo measures 2.3 s end to end |
| observability | the off-lineage count | covered: O4 — a count in `swept` and a verdict-block line, so the reported skip is visible |
| security-by-default | n/a | `manual:` — the check reads git objects and writes no secret-shaped value |
| i18n-and-copy | n/a | `manual:` — the repository declares no i18n surface (charter, domain layer) |

## Retirements

None. The change is strictly additive inside `sweepRange`: every commit is still
measured, every realized delta still propagates, and no pre-existing refusal
loses its cause. The refusal **text** loses one claim it was never entitled to
(S6), which is a correction, not a removal.

## Non-goals

- **No change to the carrier contract or the base.** No re-freeze ships here;
  `base.json` is untouched, and the README keeps its sanctioned reasons.
- **No `--first-parent` shortcut.** It would green the repository too, but it
  drops every non-first-parent commit from the judged set, losing #818's leg for
  the whole side branch. The divergence-point baseline keeps it (S3, measured).
- **No change to `verifyDelta`'s two endpoint legs.** They compare declared
  events, not lineages, and stay as they are.
- **No new gate and no `ci` mode change.** `--ci` keeps skipping the sweep.

## Risk tier

- **Tier** — `standard` · **Task Size** — understood / contained-risk / resumable-from-diff
- **Signals** — `[]` (a gate script and its suite; no shipped runtime path)
- **Named high-risk item** — none — the change only ever *removes* a refusal
  whose cause was false, and the conservative variant is the fallback

## Acceptance criteria

- **AC1 (S1, S3)** — `bun scripts/corpus-delta-check.mjs --check` on this
  branch's own tree answers `verdict: PASS` with the off-lineage commits counted
  (today on `origin/main` `a6696e755`: `verdict: FAIL`, 11 rejections, and
  exactly 11 commits that do not descend from the frozen base) (O1).
- **AC2 (S4)** — the sibling suite carries the merge-shape fixture and its three
  cases, all passing: no-movement branch green, net `+1` refused, `−1`/`+1`
  refused at the dip commit (O2).
- **AC3 (S3)** — #818's leg is not traded away: the same net-zero fixture that
  refuses today still refuses **at the dip commit**, naming the divergence point
  rather than the frozen base (O2).
- **AC4 (S5)** — the off-lineage count is published: `swept.offLineage` in the
  envelope and an `off-lineage:` line in the verdict block, present whenever the
  count is non-zero and absent otherwise (O4).
- **AC5 (S6)** — no refusal on this branch's range names a commit outside the
  base's lineage as "a corpus movement no delta declared" (O1).
- **AC6 (repository indexes)** — the indexes are written by their writers:
  `ceremony roadmap row-upsert` reports `upserted: true` and `runner
  docs-generate --check` answers `verdict: PASS` (O6).
- **AC7 (regression)** — the sibling suite is green end to end
  (`bun test scripts/corpus-delta-check.test.mjs`) with no pre-existing case's
  assertion, expectation or case line removed or narrowed (IR3) (O3).

- **AC8 (S8)** — the touched-set case reports **no subject** for a branch touching none of its unit's files and keeps refusing an out-of-scope path on the branch it does belong to: `bun test scripts/contributor-route.test.mjs` exits 0 with 9 pass (today on this branch before the fix: `7 pass · 2 fail`) (O7).

- **AC9 (S9)** — the O2 error-states row's claim is machine-pinned: a severance fixture (the side root grafted parentless, so `git merge-base` against the base answers nothing) sweeps with `ok: true`, no `no delta declared` refusal, and the severed commit counted in `swept.offLineage` — the same fixture at base `23fc065a2` refuses with the false claim (O8).

## Future

none — nothing is deferred out of this unit. The `--ci` skip and the endpoint
legs are unchanged by design, and the carrier README's sanctioned re-freeze
reasons survive verbatim.

## Future cost

| Standing obligation | Who it binds |
|---|---|
| A gate that compares a measurement against a frozen arithmetic must ask **whose** arithmetic the commit owes before it refuses | every future per-commit leg over a shared history |
| A lineage that predates a freeze is judged against its own divergence point, never against the freeze it never saw | every future range-bound step reading `rev-list A..B` |

## Applicable tests

Derived, not guessed: `runner test-impact --base origin/main` over this change's
paths.

- `scripts/corpus-delta-check.test.mjs` — the suite beside the script: gains the
  merge-shape fixture and its three cases (O2).
- `bun scripts/corpus-delta-check.mjs --check` — the shipped step itself, run in
  the foreground on this repository's own history (O1).

## Known pre-existing issues

- **The carrier's base has been re-frozen six times and the shape kept
  returning.** **Does not block** this unit — the fix removes the trigger — but
  it is the record of why the workaround was reachable: each re-freeze was
  verified with a bounded `--base` while the gate runs the unbounded range
  (`f4e9909ad`, `e6de7e2bf`, `4d46f49cd`). **Route** — this unit; nothing is
  deferred.
- **`f4e9909ad` cites "D23/D28's exact case" and those ids no longer resolve** —
  #818's folder keeps only `SPEC.md` and `external-verify.md` after retention
  trimming. **Does not affect** the deliverable. **Route** — a docs unit on the
  citation-closure surface; recorded, not built here.

## Tasks

- P1 — Cut this unit doc with its planning ledgers and register the `## Fixes`
  row through the writer (validator:
  `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/910-corpus-sweep-lineage/SPEC.md`
  prints `verdict PASS`)
  (Implements: S1, S2, S3, S7)
  - Relevant files: docs/fix/910-corpus-sweep-lineage/SPEC.md
- P2 — Land the merge-shape fixture and its three cases alone and observe them
  failing against the current sweep (validator: `bun test
  scripts/corpus-delta-check.test.mjs` exits 1 naming the three new cases)
  (Implements: S3, S4, S5)
  - Relevant files: scripts/corpus-delta-check.test.mjs
- P3 — Split the judged set by lineage in `sweepRange`: propagate for every
  commit, judge a non-descendant against its divergence point, count and publish
  the off-lineage tally (validator: `bun test scripts/corpus-delta-check.test.mjs`
  exits 0 with `0 fail`)
  (Implements: S1, S3, S4, S5, S6, S8)
  - Relevant files: scripts/corpus-delta-check.mjs
- P4 — State the lineage rule in the carrier README beside the re-freeze section
  (validator: `rg -n "lineage" .agentic-workflow/corpus-deltas/README.md` exits
  zero and prints the new sentence)
  (Implements: S2, S3)
  - Relevant files: .agentic-workflow/corpus-deltas/README.md
- P5 — Documentation and state: this document's evidence and log rows, the
  roadmap row and the generated projection (validator:
  `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check`
  answers `verdict: PASS`)
  (Implements: S1, S2)
  - Relevant files: docs/ROADMAP.md, docs/fix/910-corpus-sweep-lineage/SPEC.md
- P6 — Verification: the shipped step on this repository's own history in the
  foreground, the sibling suite, and the repository gate (validator: `bun
  scripts/corpus-delta-check.mjs --check` exits 0 and `bun scripts/local-gate.mjs`
  exits 0)
  (Implements: S1, S3, S5)
  - Relevant files: scripts/corpus-delta-check.mjs, scripts/corpus-delta-check.test.mjs
- P7 — Pin the unresolvable-divergence branch: the severance fixture case in the
  sibling suite, red against the base tree's refusal in the differential and
  green at head (validator: `bun test scripts/corpus-delta-check.test.mjs`
  exits 0 with the severed-lineage case passing)
  (Implements: S9)
  - Relevant files: scripts/corpus-delta-check.test.mjs

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | sampled | on `origin/main` `a6696e755` the shipped step fails with 11 rejections over a 21-commit sweep, and exactly 11 commits in that range are not descendants of the frozen base — the discriminator explains the whole red | `bun scripts/corpus-delta-check.mjs --check` on a fresh worktree of `origin/main`; `git merge-base --is-ancestor <base> <sha>` per commit | fresh (2026-12-10) | O1 |
| PE-002 | source-read | the sweep enumerates the range with `rev-list --reverse --topo-order --parents` and compares every commit unconditionally; the ancestor helper it needs already exists | `scripts/corpus-delta-check.mjs` (`commitGraph`, `sweepRange`, `isAncestor` at `:1068`) | current | O1, O2 |
| PE-003 | source-read | #818's own plan declared the merge case unknown and unsampled, so the behaviour is an open question that shipped, not a decision that was taken | `docs/fix/818-corpus-delta-check-intermediate-states/SPEC.md` row `PE-007` | current | S7 |
| PE-004 | sampled | judging only descendants greens the real repo (2.3 s, `off-lineage: 11`, PASS) and keeps the sibling suite at 38 pass / 0 fail; **skipping** them instead also greens it but flips a `−1`/`+1` pair inside a merged branch from FAIL to PASS, which is why the divergence-point baseline is the requirement | throwaway fixtures under `mktemp -d` and a clone of `origin/main`, both removed | fresh (2026-12-10) | O2, O3 |
| PE-005 | source-read | the six re-freeze commits and their bounded verification, the reason the shape kept returning | `git log --grep=re-freeze` (`f4e9909ad`, `e6de7e2bf`, `4d46f49cd` bodies) | current | S2 |
| PE-006 | source-read | a `scripts/`-only change needs no changeset: the content triggers are `skills/` and `packages/pi-agentic-workflow/` | `scripts/version-parity-gate.mjs:88-97` (`contentTriggerPrefixes`, `PACKAGE_DIR`) | current | AC6 |
| PE-007 | source-read | the check's envelope has no published schema, so a key inside `swept` needs no mirror in the schema package | `rg -rn "swept" packages/agentic-workflow-schema/src/` → no match | current | O4 |
| PE-008 | sampled | the unresolvable-divergence branch is reachable in a sandbox: `git 2.47.3` honors `.git/info/grafts`, so grafting the side tip parentless makes `git merge-base <base> <side-sha>` exit 1 with empty stdout while `rev-list <base>..<head>` still reaches the side commit — the exact input the O2 error-states claim covers | scratch fixture `mktemp -d` (removed): `merge-base --is-ancestor` exit 1, `merge-base` stdout empty, rev-list count 3 | fresh (2026-12-10) | O8 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 · S3 · PE-001 · PE-002 | **The frozen failure itself:** the shipped step passes on this repository's own history, and no refusal on this range names an off-lineage commit as an undeclared movement | P6 | P3 | direct application (this session) | `bun scripts/corpus-delta-check.mjs --check` exits 0 with `verdict: PASS` and the off-lineage count printed | the `E` line with the exit, the verdict line and the count | verified |
| O2 | S3 · S4 · PE-004 | The merge-shape fixture and its three cases: no-movement branch green, net `+1` refused, `−1`/`+1` refused **at the dip commit** naming the divergence point | P2 · P3 | P3 | direct application (this session) | `bun test scripts/corpus-delta-check.test.mjs` exits 0 with the three case names passing | the `E` line naming the three cases | verified |
| O3 | AC7 · IR3 | **No assertion weakened:** every pre-existing case keeps its assertion, expectation and name; the suite total grows by exactly the new cases | P3 | P3 | direct application (this session) | `git diff origin/main -- scripts/corpus-delta-check.test.mjs` removes no assertion line, and the suite answers `0 fail` | the `E` line with the diff's counts and the run's counters | verified |
| O4 | S5 · PE-007 | The off-lineage tally is published: `swept.offLineage` in the JSON envelope and an `off-lineage:` line in the verdict block whenever it is non-zero | P3 | P3 | direct application (this session) | `bun scripts/corpus-delta-check.mjs --check --json` reports `swept.offLineage` and the text block prints the line | the `E` line with both shapes | verified |
| O5 | non-functional · performance | The lineage split costs one `merge-base` call and one cached measurement per off-lineage commit, and the real repository still sweeps in well under the declared budget | P6 | P6 | direct application (this session) | the foreground run of the shipped step reports its wall clock | the `E` line with the measured seconds | verified |
| O6 | repository indexes · PE-006 | The indexes are written by their writers and no changeset is needed for a `scripts/`-only change | P5 | P5 | direct application (this session) | `ceremony roadmap row-upsert` prints `"upserted": true`; `runner docs-generate --check` exits 0 | the `E` line with both results | verified |

| O7 | S8 | The touched-set case has a subject only on its own unit's branch: a stranger's branch is reported as subjectless and judged by nothing, and the unit's own branch keeps the full refusal | P3 | P3 | direct application (this session) | `bun test scripts/contributor-route.test.mjs` exits 0 with 9 pass, and `touchedSetVerdict([...own, "skills/review-change/SKILL.md"]).outside` still names the path | the `E` line with the counters and the case names | verified |
| O8 | S9 · external-verify A3 | The unresolvable-divergence branch is pinned: a side commit whose `git merge-base` against the range start answers nothing is counted in `swept.offLineage` and skipped — measured, never refused, never judged against a guess | P7 | P7 | direct application (correction batch, owner-directed) | `bun test scripts/corpus-delta-check.test.mjs` exits 0 with the severed-lineage case passing, and the same fixture at base `23fc065a2` refuses with the false claim (the differential the advisory could not run) | the `E` line with both runs' counters | verified |

## Triaged steps

> Pasted verbatim from `bun packages/agentic-workflow/bin/agentic-workflow.mjs
> unit-route --triage 910-corpus-sweep-lineage` after the doc was cut; the
> machine's block is authoritative and the lane never re-derives it.

```text
TRIAGE — 910-corpus-sweep-lineage (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/910-corpus-sweep-lineage
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/910-corpus-sweep-lineage/ (charter → docs/fix/910-corpus-sweep-lineage/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 910-corpus-sweep-lineage P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/910-corpus-sweep-lineage/status.md then dispatch_relay(packet: ".agentic-workflow/relays/910-corpus-sweep-lineage", leg: "1") as the final action · legs: 7 = 6 phases + 1 coherence review
```

## Findings

No OPEN row: this unit runs no `review-change`/`audit-pr` cycle (owner
instruction); the owner is the external verifier.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only. `L1` is the request verbatim; every later line carries one kind
token from `log-kind@1`.

- **L1** — 2026-12-10, the owner's instruction, verbatim:

  ```
  Crea la PR
  ```

  following, in the same session, `Report it as an issue` (owner, translated
  from Spanish: "the report-it-as-an-issue message"; which produced #910) and `State the
  issue's surface in the issue itself, so we can include the issue in the
  batch-scheduler`. The resolved intent is the PR of **this**
  unit: #885's own push stays blocked until this fix lands, because that
  branch's tree carries the unfixed script.
- **D1** — 2026-12-10, an off-lineage commit is judged against its own
  divergence point (`git merge-base <from> <sha>`) rather than skipped: the
  skip variant was measured and it turns #818's net-zero case green, which is
  the leg this repository filed #818 to own (`PE-004`).
- **D2** — 2026-12-10, the relay seam is answered inline by the owner's own instruction to create the PR: no relay packet is cut and the phases run directly in this session (the machine block above leaves the question open by design).
- **P1** — 2026-12-10, this document was cut with six obligations, seven
  evidence rows and seven acceptance criteria frozen at cut; the branch was cut
  from `origin/main` `a6696e755` with no commits and no unit dir.


- **E0** — 2026-12-10, the frozen failure measured on `origin/main` `a6696e755`
  in a fresh worktree: `bun scripts/corpus-delta-check.mjs --check` · **exit 1** ·
  `verdict: FAIL` with 11 rejections over `swept: 21 commit(s) 1dfd872..a6696e7`,
  and `git merge-base --is-ancestor <base> <sha>` answers non-zero for **exactly
  those 11** commits in the range (PE-001): the lineage test explains the whole
  red, and not one rejection is a movement.
- **E1** — 2026-12-10, the RED run at `3857ec809` (the fixture and its three
  cases alone): `bun test scripts/corpus-delta-check.test.mjs` · **exit 1** ·
  `37 pass · 4 fail` — `lineage: a branch merged in from a cut older than the
  base is reported, never refused`, `lineage: a net movement on the merged branch
  still refuses, naming the divergence point`, `lineage: a −1/+1 pair inside the
  merged branch still refuses at the dip`, plus the real-tree case that is red on
  `main` today. The cases landed before the behaviour they judge.
- **E2** — 2026-12-10, the GREEN suite at `14507a985`: the same invocation ·
  **exit 0** · `41 pass · 0 fail` in 24.2 s — the three lineage cases pass and
  the real-tree case goes green with them (O2, O3).
- **E3** — 2026-12-10, the shipped step on this repository's own history at the
  implemented head: `bun scripts/corpus-delta-check.mjs --check` · **exit 0** ·
  `swept: 23 commit(s) 1dfd872..3857ec8`, `off-lineage: 11 commit(s) joined the
  range from a cut older than the base — measured, not judged`, `verdict: PASS`
  in **2.9 s** — the same eleven commits E0 refused, now reported instead
  (O1, O4, O5).
- **E4** — 2026-12-10, the published shape: `--check --json` reports
  `swept: {"from":"1dfd872…","to":"14507a9…","commits":24,"offLineage":11}` and
  `ok: true` — the tally is machine-readable, not only prose (O4).
- **E5** — 2026-12-10, the doc-side readers: `phase-lint` · `verdict PASS`
  (P1–P6, 6/6); `scaffold-contract authoring` · `ACCEPTANCE MATCH`, `verdict
  SCAFFOLD OK`; the frontmatter `ac-hash` re-derives from the section it names.
- **E6** — 2026-12-10, the state writers: `ceremony roadmap row-upsert --slug
  910-corpus-sweep-lineage --status in-progress --issue 910` · `"upserted":
  true`; `runner docs-generate` · `Files: 1 written · 0 deleted · 2 unchanged`,
  `Roadmap: docs/ROADMAP.md — updated`, `verdict: PASS`; the re-run
  `docs-generate --check` · `0 missing · 0 stale · 0 orphaned`, `verdict:
  PASS`. No changeset ships: the content triggers are `skills/` and
  `packages/pi-agentic-workflow/` and this unit touches neither (PE-006, O6).
- **D3** — 2026-12-10, the base `origin/main` moved from `9281884b3` to
  `a6696e755` between this unit's issue and its cut, and the defect survived
  both integrations since: the red is re-measured on the new tip rather than
  carried forward from the issue.

- **E7** — 2026-12-10, the push blocker and its repair. The pre-push hook stopped
  this branch at `root-suite` on `scripts/contributor-route.test.mjs` · `7 pass ·
  2 fail`, the refusal naming this unit's two `scripts/` paths against a root
  list that belongs to another unit's delivery. RED at `6f5904759` (the case
  alone: `7 pass · 2 fail`), GREEN at `2d8b5c8df` · `9 pass · 0 fail` (O7, AC8).
  The list itself is untouched: no root was admitted, so no assertion was
  weakened (IR3) — the subject was derived instead.
- **D4** — 2026-12-10, the blocker is repaired **inside this unit** rather than
  filed and waited on: the owner directed the PR to ship, the repair is small,
  and the alternative (`bab07b32e`'s precedent — admitting `scripts/` to another
  unit's list) is an assertion weakened to fit, which IR3 forbids. The deeper
  question — whether a frozen list is the right scope source at all — is left to
  that unit's owner, and recorded here as the reason this one touched it.
- **E8** — 2026-12-10, the correction batch (D5) closed O8. The severed-lineage
  case landed alone at `7eaa65b15`, observed against both trees: **base**
  (`23fc065a2`, the same fixture run against the base implementation in a
  scratch worktree) · **exit 1** · the severed side commit refused with the
  false cause — `the scanner measures findings 2 · reviewMarks 0 but the carrier
  accounts for findings 2 · reviewMarks 1 … a corpus movement no delta
  declared` (exactly the claim the advisory could not run); **head** ·
  `bun test scripts/corpus-delta-check.test.mjs` · **exit 0** · `42 pass ·
  0 fail` — the severed commit counted in `swept.offLineage` and skipped (O8,
  AC9). The production paths are untouched: the pin is test-only, `sweepRange`
  already held the behavior the clause claimed.
- **D5** — 2026-12-10, the owner's correction directive after the external verify
  (`triage and fix those that deserve to fix`) was resolved against the three
  advisories of `external-verify.md`: A1 is `wontfix` (no in-walk throw leaves a
  tally unpublished mid-leg — the only throws fire before any commit is visited,
  and a mid-walk measurer throw already aborts loudly on both output shapes),
  A2 is `wontfix` (the two-baseline asymmetry is the shipped rule: S3's own
  words and the carrier README paragraph D1 registered own it — a second
  statement would duplicate an owned rule, `IR11`), A3 is **fixed here**: the
  O2 error-states claim was unverified, and the graft fixture (PE-008) pins it.
  The disposition evidence is `external-verify.md` (the receipt this batch
  reads) plus this batch's own differential runs (`E8`).

## Next

Delivered: merged to `main` through PR #914 (2026-12-10, squash `8e43e353a`)
and externally verified (`external-verify.md` — VERIFIED, 0 blockers, 3
advisories recorded). Nothing awaits this unit; the row reads `done` in the
roadmap and forge issue #910 follows the PR's own close convention. (The PR
link is named without its URL on purpose: `roadmap-settle`'s `pr-url-unsettled`
rule composes the row cell from a doc's PR URL, and this unit's row is plain
`done` — the composed spelling belongs to the settle flow, not to this batch.)

## References

- Issue [#910](https://github.com/gtrabanco/agentic-workflow/issues/910) — the
  request this unit closes.
- `docs/fix/818-corpus-delta-check-intermediate-states/SPEC.md` — the unit that
  added the per-commit leg and left its merge case as `PE-007 | unknown`.
- `.agentic-workflow/corpus-deltas/README.md` — the carrier contract and the
  re-freeze section this unit annotates.

## Branch

`fix/910-corpus-sweep-lineage`

## Depends on

Empty — independent. Disjoint surface from #885 (`scripts` vs
`packages/pi-agentic-workflow/test`), so the two can run in parallel lanes.

## Regression scope

What previously-working behaviour must NOT break.

| Scenario | Verified by |
|---|---|
| A genuine undeclared movement on the base's own lineage still refuses, naming the commit and both counters | the suite's pre-existing `failure-path:` cases, all passing unchanged |
| A `−1`/`+1` net-zero pair on the base's own lineage still refuses at the dip | the suite's `failure-path: a net-zero undeclared pair between the endpoints is refused` case |
| A declared delta still verifies on both endpoint legs and on an update push | the suite's `validation:`/`check:` cases, all passing unchanged |
| The real tree's own carrier still passes at HEAD | `bun scripts/corpus-delta-check.mjs --check` on this branch's tree |
| The carrier contract and the base do not move | `git diff --name-only origin/main...HEAD` names no `.agentic-workflow/corpus-deltas/base.json` |