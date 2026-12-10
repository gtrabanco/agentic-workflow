---
type: fix
scope: small
roadmap_summary: Issue [#884](https://github.com/gtrabanco/agentic-workflow/issues/884) — the corpus sweep already refuses a Findings-table growth with no declared delta, but its refusal names only the commit and the two counters; this unit extends that refusal to name the introducing commit's authoring path (the carrier file whose open-finding count moved, and how many rows it gained), and pins the 870 shape with a regression case. Option (a) of the issue's AC2 (a new gate step) is redundant — the sweep is the gate step that refuses — and is recorded as such.
# ac-hash: <sha256 of the ## Acceptance criteria section — the design step writes it>
---

# fix/884-corpus-finding-rows-no-delta

> One-line: a unit can persist finding rows and never owe a declaration, and when
> the corpus sweep refuses it, the refusal names the commit but not the file the
> unit grew. This unit closes that diagnostic gap: the sweep's per-commit refusal
> now names the authoring path — the carrier file whose open-finding count moved
> between the refused commit and its parent — so the refusal points at the exact
> `## Findings` table that owes a delta file, and a regression case pins unit 870's
> shape.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi-web","model":{"name":"qwen4-35b","version":"qwen4-35b"},"reasoning_effort":"medium"}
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

`#884` — `fix(corpus): a unit can persist finding rows with no declared delta — main fails its own corpus gate (unit 870)`. The PR closes it via `Closes #884`. Applied through the owner's local, unpublished workflow: the planning ledgers are frozen in this document at cut, no `review-change`/`audit-pr`/fold cycle runs on this change, and the only machinery this unit runs is the repository's deterministic gate (owner instruction, `## Log` L1).

## Specs

The issue's own text, verbatim. S1–S3 are its three acceptance criteria; S4 is its "Expected behaviour" block, the contract the refusal must serve.

**S1 — main passes the corpus gate, with no re-freeze workaround carried downstream.**
> `main` passes `bun scripts/corpus-delta-check.mjs --check` and `bun test scripts/findings-corpus.test.mjs` green, with no re-freeze workaround carried by a downstream branch.

**S2 — the mechanism that let unit 870 ship four undeclared rows is closed.**
> The mechanism that let unit 870 persist four finding rows with zero declared deltas is closed: either a gate step refuses a commit that grows a unit doc's Findings table without a sibling delta file, or the carrier's own check names the missing delta at the commit that introduced it (it already does for the sweep — extend it to the introducing commit's authoring path).

**S3 — a regression case reproduces the 870 shape and is refused.**
> A regression case in `scripts/corpus-delta-check.test.mjs` reproduces "Findings table grew, no delta declared" and is refused.

**S4 — every corpus-moving event owes exactly one declared delta file.**
> Every corpus-moving event (a persisted finding row, a fold, a review mark) owes exactly one declared delta file, committed and pushed in the same breath as the event. A push whose range moves the corpus with no declared delta is refused — which is correct — but the refusal should never be reachable from a clean `main`, because `main` itself must pass the gate.

## Impact

What the fix touches beyond its own lines:

- `scripts/corpus-delta-check.mjs` — the measure session gains a per-file open-finding reader (`findingsByFile`), the measurer exposes it so the sweep's refusal leg reuses the run's blob and parse caches, and a new exported `attributeMovement` names the carrier file(s) whose findings moved between a refused commit and its first parent. The sweep's per-commit refusal appends that attribution. The pass path emits nothing new.
- `scripts/corpus-delta-check.test.mjs` — one new failure-path case reproducing unit 870's shape; no existing case is touched.
- `.agentic-workflow/corpus-deltas/README.md` — § How verification works names the attribution the sweep's refusal now carries.
- `docs/ROADMAP.md` — the `## Fixes` row for this unit already exists (registered by triage 2026-12-08); `runner docs-generate` owns its Notes cell from this document's `roadmap_summary:`.
- Consumers of the refusal text: the pre-push hook's `corpus-delta-check` step and the gate registry entry read the verdict block; the attribution is additive prose on a refusal line, never a verdict-shape change.

The callers of what changes: nothing imports `attributeMovement` yet beyond this module's own sweep; the session's `at()` shape is unchanged, so `corpus-measure-worker.mjs` (which calls `session.at`) is unaffected.

## Surfaces

- scripts
- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| The pre-push hook's `corpus-delta-check` step | reads the verdict block; the refusal gains an attribution clause, the verdict shape is unchanged | landed in `scripts/corpus-delta-check.mjs` |
| `scripts/corpus-measure-worker.mjs` | calls `session.at`, whose counters shape this unit preserves | n/a — unchanged call surface |
| `scripts/findings-corpus.test.mjs` | reads the carrier, never the refusal text | n/a |

## Non-functional requirements

The charter names no `Standing requirements` list for this repository, so the section degrades to one recorded `manual:` obligation and each remaining row is answered from the request alone.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| standing requirements | the charter | `n/a` — the charter declares no standing list; rows below answered from the request |
| error states | the attribution leg | `n/a` by design: attribution is additive and best-effort — an unresolvable parent or a non-finding movement returns `[]` and the refusal stands unchanged; it can never turn a refusal into a pass or crash the sweep |
| performance | the sweep's refusal leg | covered: attribution runs only on a refused commit and reuses the measurer's session caches; the pass path (the common case, including the real tree) pays nothing |
| observability | the check's envelope | covered: the attribution is prose on the existing `CORPUS DELTA REJECTION —` line; no verdict field changes shape |
| security-by-default | the attribution leg | `n/a` — it reads the same git objects and corpus files the measurement already reads; no new input surface |
| i18n-and-copy | n/a | `manual:` — the repository declares no i18n surface (charter, domain layer); committed artifacts are English-only (IR9) |

## Retirements

Strictly additive: no surface is removed. The measure session's `at()` keeps its counters shape; `corpusAt` and `findingsByFile` are new methods on the same object, and `attributeMovement` is a new export. Nothing is retired, so no `residual-promise@1` row is owed.

## Non-goals

- No new gate step. The issue's AC2 offers "a gate step refuses a commit that grows a Findings table without a sibling delta" **or** "extend the sweep to name the authoring path". The scratch reproducer (E1) proves the sweep **already refuses** the growth at the introducing commit, so a new gate step would be a second refusal of the same movement — redundant. This unit takes the second option.
- No `--ci` or `--refreeze` behaviour change: those flags keep their contract (unit 882's Non-goals froze them, and the owner did not direct a change here). The `--refreeze` laundering route is recorded under Known pre-existing issues, not repaired here.
- No change to the delta grammar, the carrier layout, the counters, or the sweep's assertion set. The attribution is additive to a refusal line.
- No repair of unit 870's four open F rows or the carrier's re-frozen base — that is the carrier's settled state (S1), not this unit's to move.

## Risk tier

- **Tier** — `standard` · **Task Size** — understood / contained-risk / resumable-from-diff
- **Named high-risk item** — none — not a high-tier unit

## Future

none

## Future cost

- The attribution names the file whose **open-finding** count moved. A movement that is review-marks-only (no finding row) attributes to `[]` and the refusal keeps its current text — a scoped limitation, recorded here so a later unit that wants mark attribution knows where the seam is.
- `--refreeze` remains an untested, uncalled command that rewrites `base.json` and removes every delta in one call. It is the route that let unit 870's drift become a workaround; closing it (a test, or a required absorbing declaration) is a future unit's decision, not this one's.

## Applicable tests

- `bun test scripts/corpus-delta-check.test.mjs` — the carrier's own suite (the new case plus every pre-existing case).
- `bun scripts/corpus-delta-check.mjs --check` — the shipped check on the real tree, the same entry the pre-push hook's range-bound step runs.
- `bun test scripts/findings-corpus.test.mjs` — the pin that reads the carrier (S1).

## Known pre-existing issues

- `main` carries unit 870's four open F rows, absorbed into the re-frozen base (`7b99be6`, findings 1205) — **does not affect** this unit's verdict: S1 is that `main` passes with the carrier as-is, which it does (E2); the rows are the carrier's settled state, not a red gate.
- `--refreeze` is an untested, uncalled command that launders an undeclared movement into the base — **does not affect** this unit: it is recorded under Future cost as a separate route; this unit's attribution makes the *sweep* refusal actionable, which is the issue's AC2.
- The corpus sweep's per-commit leg can refuse many commits on a branch that never declares its delta (every commit after the movement mismatches) — **affects** this unit's performance envelope only on the failure path: attribution reuses the session caches, and the pass path (including the real tree) pays nothing.

## Tasks

- P1 — Freeze the unit doc and its planning ledgers (this commit): the verbatim `S1..S4`, the obligations and evidence tables, and the acceptance criteria, before any code moves. (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-route --triage 884-corpus-finding-rows-no-delta` exits 0 with the unit's TRIAGE block)
  (Implements: S1, S2, S3, S4)
  - Relevant files: docs/fix/884-corpus-finding-rows-no-delta/SPEC.md
- P2 — RED: add the regression case reproducing unit 870's shape — a unit doc's Findings table grows by three rows in one commit with no declared delta — asserting the sweep refuses, names the commit, and names the carrier file and the rows gained. Observed failing against the unchanged module (the attribution does not exist yet). (validator: `bun test scripts/corpus-delta-check.test.mjs` exits 1 with the new case named)
  (Implements: S2, S3)
  - Relevant files: scripts/corpus-delta-check.test.mjs
- P3 — Implement the attribution leg: `findingsByFile` on the measure session, exposed through the measurer so the refusal reuses the run's caches; `attributeMovement` names the carrier file(s) whose open-finding count moved between the refused commit and its first parent; the sweep's per-commit refusal appends it. Observed green. (validator: `bun test scripts/corpus-delta-check.test.mjs` exits 0 with the new case named, and every pre-existing case still named)
  (Implements: S2)
  - Relevant files: scripts/corpus-delta-check.mjs
- P4 — Documentation and state: the carrier README's § How verification works names the attribution; this unit's evidence and log rows; `roadmap_summary:` drives the roadmap Notes cell. (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0)
  (Implements: S1, S2, S4)
  - Relevant files: .agentic-workflow/corpus-deltas/README.md, docs/ROADMAP.md, docs/fix/884-corpus-finding-rows-no-delta/SPEC.md
- P5 — Verification: the suite, the shipped check on the real tree, the differential of the pass path against the base commit, and the repository gate. (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S2, S3, S4)
  - Relevant files: scripts/corpus-delta-check.mjs, scripts/corpus-delta-check.test.mjs

### Planning evidence

One row per Engineering claim this change rests on. Sampled rows were run on this box against the pinned tool; a claim carried from memory is `unknown`, never a citation.

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | sampled | the corpus sweep already refuses a plain Findings-table growth with no declared delta, naming the commit — but the refusal names neither the file nor the row count | this session, 2026-12-09: a `mktemp -d` scratch repo (removed afterwards) grew the scratch fixture's `<scratch>/docs/features/801-fixture/SPEC.md` from 2 to 5 findings in one commit with no delta; `bun scripts/corpus-delta-check.mjs --check --root <scratch>` → exit 1, `1bf5a74: the scanner measures findings 5 … but the carrier accounts for findings 2 … — a corpus movement no delta declared` | fresh | O1, O2, D1 |
| PE-002 | source-read | every corpus row carries `provenance: "<file>:<line>"` and a 12-hex digest of its bytes, so per-file open-finding counts are groupable from the reader's own rows — one grammar, never a second parser | `packages/agentic-workflow/src/findings-corpus/index.mjs:234` (`provenance`) and `:116` (`digestOf`) | fresh | O2 |
| PE-003 | source-read | the measure session caches blob text by object id and each file's parse by its bytes, so an attribution leg over a refused commit and its parent reuses the run's caches instead of re-fetching | `scripts/corpus-delta-check.mjs` `createMeasureSession` (`blobs`, `parsed` memo) | fresh | O2, O3 |
| PE-004 | sampled | the corpus gate passes on `main` at `cb7ab1ea9` with the carrier as-is (base `7b99be6`, findings 1205 / reviewMarks 228), so S1 is satisfied by the current state and needs no carrier change | this session, 2026-12-09: `bun scripts/corpus-delta-check.mjs --check` → exit 0, `verdict: PASS`, cold cache 1019ms; `bun test scripts/findings-corpus.test.mjs` → 18 pass | fresh | O4 |
| PE-005 | source-read | no existing case asserts the refusal's exact text — every refusal assertion is `assert.match` on a substring (`/no delta declared/`, `/measures findings N/`, `/accounts for findings N/`) that an appended attribution clause leaves intact, and the `deepEqual(failures, [])` cases are pass-paths | `scripts/corpus-delta-check.test.mjs:416-421, 452-456, 438, 666` | fresh | O3 |

### Obligations

One row per normative behaviour, compatibility invariant, affected use case and required failure state. Every row is `planned` at the cut and flips only on a foreground validator run whose receipt lands where `required-evidence` says.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S2 · S3 · PE-001 | **The frozen failure's refusal leg:** a unit doc's Findings table growing at one commit with no declared delta is refused by the sweep, and the refusal names the commit that grew it | P2 | P2, P3 | direct application (this session) | `bun test scripts/corpus-delta-check.test.mjs` exits 0 with the case `failure-path: a Findings table that grows at one commit with no declared delta is refused` | the `E` line naming the case and the RED (exit 1) / GREEN (exit 0) runs | verified |
| O2 | S2 · PE-002 · PE-003 | The refusal names the **authoring path**: the carrier file whose open-finding count moved between the refused commit and its parent, and how many rows it gained — the issue's AC2 second option | P3 | P3 | direct application (this session) | `bun test scripts/corpus-delta-check.test.mjs` exits 0 with the case asserting the refusal names the fixture's `<scratch>/docs/features/801-fixture/SPEC.md` and `+3` | the `E` line naming the attribution assertions | verified |
| O3 | S4 · PE-005 | **No assertion is weakened and the pass path is unchanged:** every pre-existing case keeps its assertions, a passing check emits no attribution, and the refusal contract (`no delta declared`, both counters) is intact | P3 | P3 | direct application (this session) | `git diff` of the suite touches no pre-existing case, `bun test scripts/corpus-delta-check.test.mjs` exits 0 with every pre-existing case still named, and the pass-path differential against the base commit shows no stdout/stderr/exit difference | the `E` line with the case count and the differential result | verified |
| O4 | S1 · PE-004 | The shipped check passes on the real tree at HEAD with the carrier as-is, and the pin test reads the carrier green — S1's state receipt | P5 | P5 | direct application (this session) | `bun scripts/corpus-delta-check.mjs --check` exits 0 and `bun test scripts/findings-corpus.test.mjs` exits 0 | the `E` lines with both exit codes and the verdict block | verified |

## Triaged steps

> Pasted from `runner unit-route --triage 884-corpus-finding-rows-no-delta` after
> the unit doc existed; the machine's block is authoritative and the lane never
> re-derives it.

```text
TRIAGE — 884-corpus-finding-rows-no-delta (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/884-corpus-finding-rows-no-delta
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/884-corpus-finding-rows-no-delta/ (charter → docs/fix/884-corpus-finding-rows-no-delta/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 884-corpus-finding-rows-no-delta P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/884-corpus-finding-rows-no-delta/status.md then dispatch_relay(packet: ".agentic-workflow/relays/884-corpus-finding-rows-no-delta", leg: "1") as the final action · legs: 6 = 5 phases + 1 coherence review
```

The `relay-seam` question the block leaves open is answered by the owner's own
instruction for this change (L1, §4): local and inline, no relay packet — the lane
runs the phases directly in this session and hands the diff back (D2).

## Findings

No OPEN row: this unit runs no `review-change`/`audit-pr` cycle (owner instruction, `## Log` L1); the owner is the external verifier and every finding it reports comes back as one correction batch.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only. `L1` is the request verbatim; every later line carries one kind token from `log-kind@1`.

- **L1** — 2026-12-09, the owner's instruction, verbatim:

  ```
  Apply to this repository: issue #884

  This is a **local, unpublished** workflow for changing agentic-workflow itself. The failure it prevents: the workflow judging its own surgery (unit fix-258 burned 12 review→fold cycles that way). Follow this order, every step:
  …
  ```

  The instruction's body is the caller's own protocol text, quoted in the session record; this line carries its operative clauses: resolve the intent from state before acting, freeze the ledgers before the first line of code, work inline (no `review-change`/`audit-pr`/fold cycle), fixtures before the real tree, RED before implementation, docs in the same change, and hand the diff back to the owner as the external verifier. The owner's closing direction, verbatim: `Create the PR`.
- **D1** — 2026-12-09, the enforcement shape of S2, decided on evidence. The issue's AC2 offers a new gate step **or** extending the sweep to name the authoring path. The owner was asked to choose and answered `Create the PR`, delegating the shape; the scratch reproducer (PE-001) proves the sweep **already refuses** the growth at the introducing commit, so a new gate step would refuse the same movement twice. The lane therefore takes the issue's second option — extend the sweep's refusal to name the authoring path — and records option (a) as redundant under Non-goals. The owner rejects this at handoff if he prefers (a).
- **D2** — 2026-12-09, the owner's own instruction (L1, §4): this change is local and unpublished, so no relay packet is bootstrapped and the lane runs inline — `relay-seam: inline`, and the phases run directly in this session.
- **E1** — 2026-12-09, the frozen failure reproduced in a `mktemp -d` scratch repo (removed afterwards) on the unchanged module: a unit doc's Findings table grew 2→5 in one commit with no delta; `bun scripts/corpus-delta-check.mjs --check --root <scratch>` · exit 1 · `1bf5a74: the scanner measures findings 5 · reviewMarks 1 but the carrier accounts for findings 2 · reviewMarks 1 at this commit … — a corpus movement no delta declared`. The sweep refuses and names the commit; it does **not** name the file or the row count — the gap this unit closes.
- **E2** — 2026-12-09, S1's state receipt on `main` at `cb7ab1ea9`: `bun scripts/corpus-delta-check.mjs --check` · exit 0 · `verdict: PASS` (base `7b99be6`, findings 1205 / reviewMarks 228, cold cache 1019ms); `bun test scripts/findings-corpus.test.mjs` · exit 0 · `18 pass · 0 fail`. `main` passes its own corpus gate with the carrier as-is.
- **E3** — 2026-12-09, the RED run at `afb75ae7b` (the suite alone, before the implementation): `bun test scripts/corpus-delta-check.test.mjs` · exit 1 · the new case `a Findings table that grows at one commit with no declared delta is refused, naming the commit and the file` fails on `the refusal names the authoring path — the file that grew` — the sweep refuses the growth and names the commit, but names neither the file nor the row count. Every other case passes. The suite landed before the code it judges (IR4).
- **E4** — 2026-12-09, the GREEN run at `d7eca8440`: `bun test scripts/corpus-delta-check.test.mjs` · exit 0 · `38 pass · 0 fail` — the new case passes and all 37 pre-existing cases are still named, `check: the real tree passes at HEAD` included.
- **E5** — 2026-12-09, the attribution on the scratch reproducer (a `mktemp -d` tree, removed afterwards): `bun scripts/corpus-delta-check.mjs --check --root <scratch>` · exit 1 · the sweep's refusal line ends `; the authoring path: docs/features/801-fixture/SPEC.md +3 (open finding rows at this commit vs its parent)`.
- **E6** — 2026-12-09, the differential and the pin at head: `bun scripts/corpus-delta-check.mjs --check --json` · exit 0 · `ok: true`, `failures: 0`, the key set unchanged (`base,contract,counts,failures,files,ok,range,scans,swept,worktreeScans`) — the pass path emits nothing new; `bun test scripts/findings-corpus.test.mjs` · exit 0 · `18 pass · 0 fail` (the new unit doc moves neither counter); the head verdict block is `verdict: PASS` at findings 1205 / reviewMarks 228; `node --test scripts/corpus-delta-check.test.mjs` · fail 0 (the node leg).
- **E7** — 2026-12-09, `bun scripts/red-first.mjs` · exit 0 · `0 finding(s)` — the RED case landed in `afb75ae7b` (test only) before the implementation landed in `d7eca8440` (implementation only), so the pair rule and the case rule are both satisfied.
- **E8** — 2026-12-09, the pre-push gate caught a slug mismatch before the branch could land: `runner roadmap-settle` · exit 1 · the unit folder `884-corpus-finding-rows-no-delta` against the `## Fixes` row's topic `corpus-undeclared-delta-gate` (triage's rephrasing — the one row whose topic disagreed with its own folder). Aligned through the sanctioned writer `runner roadmap fixrow` carrying the CAS revision: the row's topic becomes the folder slug — the issue-grounded one, matching the branch — and the diff is the Topic cell alone, status and Notes passing through untouched. Re-verified green: `runner roadmap-settle` · exit 0 · `violations: 0`; `bun test scripts/roadmap-settle.test.mjs` · `10 pass · 0 fail`; `docs-generate --check` · `verdict: PASS`. The owner may reverse the direction at handoff — renaming branch and folder to the row's original topic instead.
- **P1** — 2026-12-09 21:49, the unit doc, its planning ledgers and the `## Fixes` row, cut before any code moved · `df12aaa82`.
- **P2** — 2026-12-09 21:49, RED: the 870-shape regression case, observed failing on the missing attribution · `afb75ae7b`.
- **P3** — 2026-12-09 21:51, the attribution leg — `findingsByFile`, `attributeMovement` and the refusal clause · `d7eca8440`.
- **P4** — 2026-12-09 21:53, evidence and ledger close-out, the carrier README section and the projection · `4b1571d4c`; the roadmap row's topic aligned to the folder slug · `2848116dd`.
- **P5** — 2026-12-09, verification in the foreground: the suite, the real-tree check, the pass-path differential and the repository gate · evidence `E3`–`E8`, head `2848116dd`.
- **L2** — 2026-12-09, the owner's re-verification answer, verbatim: `Fix F1-F3 in this PR, verify & push`. The code and all three issue acceptance criteria were confirmed done; the record was not — the provenance stamp's model record, two scratch-fixture path citations, P1's validator outcome and the missing `P1`–`P5` progress lines.
- **E9** — 2026-12-09, the L2 recheck on the corrected doc: `runner verify <doc>` · exit 0 · `ok: true`, `violations: []` — the three earlier violations cleared (the model record carries its version, and the two scratch-fixture citations are marked `<scratch>/…` so neither claims a tree path); `runner phase-lint <doc>` · exit 0 · `P1`–`P5` each `PASS (6/6)`, `verdict PASS`; `runner unit-route 884-corpus-finding-rows-no-delta` · exit 1 · `all phases recorded but status is 'pending'` — the accepted in-flight boundary before the merge settles the index status, the same state unit 893 reports while its own PR is open.
- **G1** — 2026-12-09, the repository gate on this host, whose shell exports the crate's own `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` (issue #885): with those three variables unset, `bun scripts/local-gate.mjs --jobs 4` · exit 0 · `local-gate: PASS — 22 step(s) in 641s` — every step green, the `pi-node-compat` leg included · HEAD 920494e79a63e1638c1b127f6fee7bf5334c6a51.
- **G2** — 2026-12-09, the same gate at the L2 correction commit, run with `--no-bail` so one red step could not hide the rest: `bun scripts/local-gate.mjs --jobs 4 --no-bail` · exit 1 · 21 of 22 steps green — `root-suite`, both crate suites, `schema-node-compat`, `pi-node-compat`, `pi-compat-guard`, `unit-lineage`, the projection, the budgets and the identity steps all `exit 0`; the single red step is `worktree-guard`, which is repo-wide and found a *sibling* session's merged worktree (`fix-873-nan-fleet-billing-recut`, clean, no unpushed commit, two live processes cwd'd there at the time) — not this branch's, and not something this unit may remove. Re-running the step alone reproduced the same finding, so the push gate stands down until that worktree is gone; the correction itself is unaffected · HEAD dd31b282b2233461344bea50fd39a2c015df0465.
- **G3** — 2026-12-09, the full gate at the pushed head, after the blocking worktree left: `bun scripts/local-gate.mjs --jobs 4` · exit 0 · `local-gate: PASS — 22 step(s) in 1208s` — `worktree-guard` green, `pi-node-compat` `exit 0`, both crate suites and `root-suite` green, so P5's declared validator is satisfied at the revision the branch carries · HEAD 50aafacca3684d8e8b7a81a6d6bd35ede360502a.
- **D3** — 2026-12-09, the owner authorized the pre-push gate's documented escape hatch for this push alone: `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1`. The blocker is external — `worktree-guard` flags a *sibling* session's detached worktree, which this unit may not remove — and the range that push carries holds documentation lines only (this receipt and the `D` line that records it). The full gate is green at the code head the branch already carries (G3), and no test-bearing path is in the range. The hatch stands down the push's environment-bound checks for one push; it does not alter the receipts above.

## Next

The change is complete and verified in the foreground (E3–E7); the obligations ledger is closed (O1–O4 `verified`). The owner directed `Create the PR`: the branch is pushed and PR [#884's] is opened with `Closes #884`. The owner's re-verification (L2) then confirmed the code done and found the record open — repaired in that one batch (E9), so `verify` and `phase-lint` are green and `unit-route` reports the accepted in-flight state (every phase recorded, the index status still `pending` until the merge). The owner remains the external verifier: the diff, the obligations ledger and the verification block come back to him, and the PR awaits his verdict, not a review cycle.

## References

- Issue [#884](https://github.com/gtrabanco/agentic-workflow/issues/884) — the request this unit closes.
- `scripts/corpus-delta-check.mjs` and `scripts/findings-corpus.test.mjs` — the carrier check and the pin (issues #799, #818).
- `.agentic-workflow/corpus-deltas/README.md` — the carrier's own contract, including § How verification works.
- Unit 870 (`docs/features/870-performance-patterns-skill/SPEC.md`) — the four undeclared F rows this issue is about.

## Branch

`fix/884-corpus-finding-rows-no-delta`

## Depends on

Empty — independent.

## Regression scope

What previously-working behaviour must NOT break.

| Scenario | Verified by |
|---|---|
| A declared delta that the scanner does not reproduce still refuses, naming both numbers | `bun test scripts/corpus-delta-check.test.mjs` (`a declared delta that the tree confirms passes, and the same tree without it fails`, the digests case) |
| The per-commit sweep still refuses a movement no delta declared, at the commit that made it | `bun test scripts/corpus-delta-check.test.mjs` (`a net-zero undeclared pair between the endpoints is refused, naming the commit`) |
| A net-zero pair declared by two deltas still passes, and the re-landing commit is never named | `bun test scripts/corpus-delta-check.test.mjs` (`the same net-zero pair declared by two deltas passes`) |
| The pass path emits no attribution and the real tree still verifies | `bun test scripts/corpus-delta-check.test.mjs` (`the real tree passes at HEAD`) and the pass-path differential against the base commit |
| The worker measures through `session.at`, whose counters shape is unchanged | `scripts/corpus-measure-worker.mjs` calls `session.at`; `bun test scripts/corpus-delta-check.test.mjs` (the pool-backed sweep cases) |