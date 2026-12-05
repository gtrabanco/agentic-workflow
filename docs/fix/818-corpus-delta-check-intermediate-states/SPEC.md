---
type: fix
scope: small
roadmap_summary: corpus-delta-check measures every commit in its verification range, so a net-zero undeclared pair (a persist −1 the fold's +1 cancels) is refused instead of passing vacuously
---

# fix/818-corpus-delta-check-intermediate-states

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi-web","model":{"name":"deepseek-v4-flash"},"reasoning_effort":"xhigh"}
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

`#818` — `corpus-delta-check verifies only delta endpoints — a net-zero undeclared pair (persist −1, fold +1) passes undeclared` ([#818](https://github.com/gtrabanco/agentic-workflow/issues/818)). The PR must close it via `Closes #818`.

## Specs

**S1 — The check verifies only delta endpoints and the head; nothing measures in between.**
> `scripts/corpus-delta-check.mjs --check` (unit #799's gate step) verifies two things only: 1. each **declared** delta reproduces at its own `before`/`after` shas, and 2. the **global invariant** `base + Σ deltas == measured(head)`. Nothing measures the corpus in between.

**S2 — A net-zero undeclared pair (−1 inside a persist commit, +1 inside the fold commit) must not pass vacuously.**
> A corpus movement **fully contained between two declared events** moves neither anyone's delta check nor the head invariant … so two undeclared opposing movements can cancel to a net zero that every check sees as 0.

**S3 — The field case must be refused: neither movement was declared, yet every check passed.**
> `1edc5fcc9` re-wrote the unit doc's `## Findings` section and dropped its single open row en route … `1e7f1948c` re-landed the row while folding. Neither movement was declared — the carrier has no persist-2 (−1) and no fold-3 (+1) — yet every check passed: each declared delta reproduced, and the head invariant measured equal because +1 − 1 = 0.

**S4 — The enforcement shape is the owner's decision, not a prescribed change.**
> ## Fix direction (owner decides — a design question, not a prescribed change)
> - sweep per commit: measure the corpus for every commit between the base and the head (docs-only `git archive` is cheap; the memoizing measurer pattern already exists in the check);
> - or bracket: refuse a carrier whose declared events do not cover every corpus-count-changing commit found inside the verification range;
> - or intermediate-state invariant: every corpus state between two declared `after` shas must equal some declared state's measurement, so an unsung dip cannot exist.

**S5 — Same blindness shape in a different gate (context, not a requirement here).**
> Family: #806 (red-first evidence derived at the wrong granularity — introducing commits only) is the same blindness shape in a different gate.

## Acceptance criteria

One observable, testable criterion per `S#`, each naming the check that proves it.

- **AC-S1 (S1)** — the check measures the corpus at every commit of its verification range instead of only at the declared deltas' endpoints and the head — proved by
  `bun test scripts/corpus-delta-check.test.mjs` exiting 0 with the case
  `the sweep measures the state the carrier accounts for at every commit of the range` (E3).
- **AC-S2 (S2)** — a net-zero undeclared pair (−1 in the persist commit, +1 in the fold commit) is refused, and the refusal names the commit that dipped and both numbers — proved by the case
  `a net-zero undeclared pair between the endpoints is refused, naming the commit` (E3), with the field-shape scratch reproducer at the branch point recorded as E1.
- **AC-S3 (S3)** — the same pair, once declared by two delta files, passes, and the fold commit is never named — proved by the case
  `validation: the same net-zero pair declared by two deltas passes, and the re-landing commit is never named` (E3).
- **AC-S4 (S4)** — the chosen enforcement shape is the bracket of the issue's second direction, recorded as an owner-visible decision with its measured cost and the alternative one commit away — proved by `D1`/`D2` in `## Log` and by
  `.agentic-workflow/corpus-deltas/README.md` § How verification works naming the per-commit sweep (E4).
- **AC-S5 (S5)** — #806's red-first granularity is untouched by this unit — recorded as a reasoned skip; no `scripts/red-first.mjs` byte moves (E4).

## Impact

- **The defect is arithmetic, not grammar.** `checkCorpusDeltas` compares two points: each delta's own `(before, after)` pair, and `base + Σ deltas` against the working tree at `HEAD`. A movement that starts and ends between those points is invisible — `+1 − 1 = 0` in the head leg, and no delta's own interval saw it. `1edc5fcc9` (persist −1) and `1e7f1948c` (fold +1) are that pair.
- **The carrier's own state is broken the same way, and this unit must repair it.** `b357c08a5` compacted the 18-delta chain into a base of `sha = e9e552671` with counts `1200 findings / 217 reviewMarks`; the absorbed deltas' events all lie *after* `e9e552671`, so the base froze a *forward* measurement at a *backward* sha (E2). The endpoint-only check cannot see it (measured at `e9e552671` also reads 1200/217 — the round trip). A per-commit sweep does: between `e9e552671` and `360e897cc` there are **11 corpus-moving commits and zero delta files** (E2). The sanctioned repair is the carrier's own compaction path: re-freeze the base at a commit at or after the absorbed events (`360e897cc`, measured equal at its own sha), which is what the README's § Base compaction already requires of a compaction.
- **Callers/consumers:** the pre-push hook (`scripts/local-gate.mjs` step `corpus-delta-check`, `pushBase: true`) is the shipped caller and passes `--base`/`--remote`; `scripts/findings-corpus.test.mjs` consumes the same carrier for the runtime pin and is unchanged; `scripts/local-gate.test.mjs` pins the step's registration. The step is filtered out when no push base can be proven (`local-gate.mjs:1092`), so the sweep always has a real range in the shipped path.
- **Mentions that stop being true:** `.agentic-workflow/corpus-deltas/README.md` § How verification works ("It then requires `base + Σ deltas` to equal the measured tree at `HEAD`"), the `corpus-delta` row of `docs/workflow/GATE_INVENTORY.md`, and the step's comment in `scripts/local-gate.mjs`.
- **Nothing live moves on the forge side:** exit codes (`0` pass · `1` refused · `2` usage) and the `CORPUS DELTA REJECTION —` token are unchanged, so no consumer of the check's output changes.

## Surfaces

- scripts
- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `corpus-delta-check` gate step (pre-push hook, `pushBase: true`) | enabled: the step's verdict now covers every commit of the range it is already handed (`--base <rev>`), no new flag and no registry change | delivered (P2) |
| `findings-corpus` runtime pin (`scripts/findings-corpus.test.mjs`) | imported: the pin keeps reading the same carrier; only the carrier's `base.sha`/`counts` pair is repaired to the state its own contract states | delivered (P3) |

## Non-functional requirements

The project charter declares no `Standing requirements` list (its five always-on pieces are the identity/domain/objectives/posture slots in `AGENTS.md` § Project charter), so this section degrades to its stated `manual:` review obligation: no UI, network or a11y surface exists in a read-only gate script.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| a11y | every surface | n/a — no UI surface |
| security-by-default | the check's `git archive`/`git rev-parse` calls | covered — argument-vector `spawnSync`, no shell interpolation, temp trees removed in a `finally` |
| error states | every new refusal | covered — one `CORPUS DELTA REJECTION —` line on stdout naming the commit and both numbers; `stderr` stays empty (pinned by the existing malformed-carrier case) |
| observability | the verdict block | covered — the block gains a `swept:` line naming the range and the commit count, so a reader sees the sweep ran |
| i18n-and-copy | the committed prose | covered — English-only, `IR9` |
| performance | the per-push cost | covered — measurement is memoized by `docs` tree hash, so a commit whose documentation tree is unchanged is never archived twice; the push range is the branch's own commits (E5 measures both) |

## Retirements

Nothing is retired. The unit is strictly additive on the check's surface: the two existing legs (declared-delta reproduction, head invariant) stay byte-identical, the closed delta grammar is untouched, and the carrier's layout is unchanged. The only replacement is the carrier's *state* — `base.json`'s `sha` moves forward inside the documented compaction path (`docs/workflow/RETENTION.md` does not apply: no file leaves the tree).

## Non-goals

- Not #806: the red-first gate's commit-granularity model is a different gate and stays untouched.
- Not a delta-grammar change: no new field, event or counter, and no new refusal code.
- Not a compaction-threshold change: the 24-file trigger stays as the README states it.
- Not a CI wiring change: the step stays a pre-push/offline step and stays filtered without a provable push base.

## Risk tier

- **Tier** — `standard` · **Task Size** — understood / contained-risk / resumable-from-diff
- **Named high-risk item** — none — not a high-tier unit

`bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony tier classify --base origin/main` reports `standard` at the branch point with an empty changed-path set (`reason_kind: empty-change`, fail-closed upward); the re-run over the landed diff is recorded in `## Log` (E6).

## Future

none

## Future cost

- Every corpus-moving commit inside a push range owes a declaration, including bookkeeping rewrites that only transiently drop a row. The carrier's discipline (`deltas/README.md` § Declaring a delta) is unchanged; what changes is that it is now enforced at commit granularity, so `persist`/`fold` steps must declare the movement their own rewrite made even when a later commit re-lands it.

## Applicable tests

- `scripts/corpus-delta-check.test.mjs` — the suite beside the script (grammar, arithmetic, verification, and the new sweep cases).
- `scripts/local-gate.test.mjs` — the step registry the check rides (its `pushBase` shape and deps graph are unchanged; the suite proves it).

## Known pre-existing issues

- `docs/fix/843-fixes-row-key-capture-group` is open: the Fixes-row pin keys bare-number rows as `undefined` (noted in `docs/ROADMAP.md`). __does-not-affect__ this unit — its roadmap row is added by the generator in the keyed shape the other rows use.
- `#842` (obligations verdict fires only at the merge gate) is open. __does-not-affect__ this unit — the obligations ledger here is closed in the foreground by P5 and read by hand at hand-off.

## Tasks

- P1 — Red first: add the sweep's cases to `scripts/corpus-delta-check.test.mjs` — the net-zero pair refused, the declared pair accepted, the absorbed pre-base event not re-judged, the base's own counts checked at its own sha, and the scan-count assertion widened from the delta endpoints to every distinct `docs` tree of the range — and observe the suite fail against the unmodified check (validator: `bun test scripts/corpus-delta-check.test.mjs` exits 1 with the new case names in the failure)
  (Implements: S1, S2, S3)
  - Relevant files: scripts/corpus-delta-check.test.mjs
- P2 — Implement the per-commit sweep in `scripts/corpus-delta-check.mjs`: enumerate the range in reverse-topological order, resolve each declared delta's `after` once, carry the realized-delta set down the parent graph, compare `base.counts + Σ realized` against the scanner's measurement at every commit, refuse naming the commit and both numbers, and memoize the measurement by `docs` tree hash so an unchanged tree is never archived twice (validator: `bun test scripts/corpus-delta-check.test.mjs` exits 0)
  (Implements: S1, S2, S3, S4)
  - Relevant files: scripts/corpus-delta-check.mjs, scripts/local-gate.mjs
- P3 — Repair the carrier's state through its own compaction path: re-freeze `base.json` at `360e897cc` with the counts the scanner measures there, so the base sits at or after the events the compaction absorbed (validator: `bun scripts/corpus-delta-check.mjs --check` exits 0 and prints `verdict: PASS` with the re-frozen base)
  (Implements: S1, S4)
  - Relevant files: .agentic-workflow/corpus-deltas/base.json, .agentic-workflow/corpus-deltas/README.md
- P4 — Documentation currency in the same change: the carrier README's § How verification works and § Base compaction, the `corpus-delta` row of the gate inventory, and this unit's roadmap row through the generator (validator: `bun scripts/docs-generate.mjs --check` exits 0)
  (Implements: S4)
  - Relevant files: .agentic-workflow/corpus-deltas/README.md, docs/workflow/GATE_INVENTORY.md, docs/ROADMAP.md
- P5 — Verification: the suite on both runtimes, the check against the real tree, the derived test-impact set, and the whole local gate in the foreground (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S2, S3, S4)

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | known | The check compares only two points today: each delta's own endpoints (`verifyDelta`) and the closed sum against the working tree (`checkCorpusDeltas`'s `scan.worktree()` leg); no leg reads a commit between them | `scripts/corpus-delta-check.mjs:333-420,432-470` | current | O1, O2 |
| PE-002 | known | The field shape reproduces on a fixture: base `2 findings / 1 mark`, a commit that rewrites the `## Findings` section down to `1/1`, a commit that re-lands it to `2/1`, zero delta files → the shipped check prints `verdict: PASS` | scratch fixture `/tmp/repro818-lsJb4o` and `bun scripts/corpus-delta-check.mjs --check --root <fixture>` → exit 0 (E1) | current | O1, O2 |
| PE-003 | known | The carrier's base is frozen at a *backward* sha with a *forward* measurement: `b357c08a5` moved `base.json` from `9ca159a` (1197/209, measured equal there) to `e9e552671` (1200/217) while every absorbed delta's event lies after `e9e552671` | `git show b357c08a5 -- .agentic-workflow/corpus-deltas/base.json`; measurements at both shas (E2) | current | O3, O4 |
| PE-004 | known | Between `e9e552671` and `360e897cc` there are 11 corpus-moving commits and 0 delta files; 5 of them move `findings`, 6 move `reviewMarks` only | scanner sweep over `git rev-list e9e552671..360e897cc`, memoized results (E2) | current | O3 |
| PE-005 | known | One commit's corpus measurement costs ≈500 ms because it spawns `git archive | tar` into a temp tree plus the scanner; the real-tree suite case already rides a 30 s declared bound (13.6 s idle) | `scripts/test-timeout-allowlist.json:80-83`; a timed sweep over 44 commits / 25 distinct `docs` trees = 12.5 s (E5) | current | O5 |
| PE-006 | known | `spawnSync`'s default 1 MiB ceiling is already raised to 64 MiB for git calls, and `git rev-parse <sha>:docs` yields the tree object id — a stable identity for the scanner's whole input, since `buildCorpus` reads only under `docs/` | `packages/agentic-workflow/src/findings-corpus/index.mjs:362-390,547-560`; `scripts/corpus-delta-check.mjs:56` | current | O5 |
| PE-007 | unknown | Whether a merge commit's `docs` tree is always one of its parents' or a resolution — no source settles it, so the sweep compares the merge's own measured state and owes it no special case (owner: this unit; re-checked at review) | not sampled this session — the implementation treats a merge as any other commit | current | O1 |
| PE-008 | known | The gate drops every `pushBase` step when no base is provable (`local-gate.mjs:1092`), so the shipped caller always hands the check a real range; the manual no-flag run is the carrier-base fallback | `scripts/local-gate.mjs:1092,254-269` | current | O3, O5 |
| PE-009 | known | node:test's per-test `{ timeout }` option works on both pinned runtimes: bun 1.4.6 honors it on a sync case (without it bun kills the case at its fixed 5s default) and node 26.13.0 accepts the same shape (node has no default per-test timeout), so one declared budget serves the suite's two legs | scratch fixture under `mktemp`: `bun test` and `node --test` on a 7s case with and without `{ timeout: 30000 }` (E12) | current | O1, O2, O3, O5 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, S2 (AC-S1, AC-S2) | every commit in the verification range is measured, and a commit whose state is not `base + Σ declared deltas realized by it` is refused, naming the commit and both numbers | P1 | P2 | `scripts/corpus-delta-check.mjs` (`sweepRange` + the comparison in `checkCorpusDeltas`) | `bun test scripts/corpus-delta-check.test.mjs` exits 0 with the case `the sweep measures the state the carrier accounts for at every commit of the range` | the suite's green run + the scratch reproducer's exit 1 (E1, E3) | verified |
| O2 | S2, S3 (AC-S2, AC-S3) | the net-zero undeclared pair is refused at the dipping commit, and the same pair declared by two deltas passes with the re-landing commit never named | P1 | P1, P2 | the suite's two cases + the sweep leg | `bun test scripts/corpus-delta-check.test.mjs` exits 0 matching the two case names | both cases green in the suite run (E3) | verified |
| O3 | S1, S4 (AC-S4) | the sweep anchors at the carrier's base, so an event the base absorbed is never re-judged, and a base whose counts are not the measurement at its own sha is refused | P1 | P2, P3 | `sweepFrom` selection in `checkCorpusDeltas` + `base.json` | `bun test scripts/corpus-delta-check.test.mjs` exits 0 matching `absorbed` and `at its own sha`; `bun scripts/corpus-delta-check.mjs --check` exits 0 | the two cases + the real-tree run (E3, E4) | verified |
| O4 | S4 (AC-S4) | the carrier's `base.json` names a sha at or after every event it absorbed, and the counts there are the scanner's own measurement | P3 | P3 | `.agentic-workflow/corpus-deltas/base.json` | `bun scripts/corpus-delta-check.mjs --check` exits 0 and prints `base: 360e897` with `verdict: PASS` | the check's own verdict block (E4) | verified |
| O5 | S1 (AC-S1), the pre-push budget | the sweep's cost stays memoized by `docs` tree hash — each distinct tree is archived once per run, and an unchanged tree costs no scan | P1 | P2 | the `measurer` seam | `bun test scripts/corpus-delta-check.test.mjs` exits 0 matching `one scan per run` | the suite's scan-count case + the timed sweep (E3, E5) | verified |
| O6 | S4 (AC-S4) | the enforcement shape and its cost are recorded for the owner with the alternative named, and the carrier's README teaches the per-commit leg beside the head leg it keeps | P4 | P4 | this doc + `.agentic-workflow/corpus-deltas/README.md` + the gate inventory row | `bun scripts/docs-generate.mjs --check` exits 0 · `rg -c "sweeps every commit of its verification range" .agentic-workflow/corpus-deltas/README.md` matches 1 · `rg -c "#818" docs/workflow/GATE_INVENTORY.md` matches 1 | the docs diff + the generator's check (E4) | verified |
| O7 | AC-S5 | #806's red-first granularity is untouched | P4 | P4 | none — reasoned skip | `git diff --stat origin/main...HEAD -- scripts/red-first.mjs` produces no output | the empty diff (E4) | verified |

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-05, the request, verbatim:
  ```
  Apply to this repository: issue #818
  ```
- **E1** — 2026-12-05, the branch-point reproducer, on a scratch fixture under `/tmp` (`§3`): `bun scripts/corpus-delta-check.mjs --check --root <fixture>` · exit **0** · `base: bba5af6 / deltas: 0 / expectation: findings 2 · reviewMarks 1 / measured: findings 2 · reviewMarks 1 / verdict: PASS` — the net-zero pair passes, S2 reproduced.
- **E2** — 2026-12-05, the carrier's state and the real window · `git show b357c08a5^:.agentic-workflow/corpus-deltas/base.json` → `9ca159a` 1197/209 · `git show b357c08a5:…/base.json` → `e9e552671` 1200/217 · measured at each sha: `9ca159a 1197/209`, `e9e5526 1200/217`, `360e897 1200/217` · scanner sweep `e9e552671..360e897cc`: 44 commits, 25 distinct `docs` trees, **11 corpus-moving commits, 0 delta files** (`2cd0351` −3/−8, `6c776ea` +2/0, `9358c07` −2/0, `54941ee` +3/+6, `b357c08` 0/+2, `82aeb8b` 0/−2, `cf8a830` 0/+2, `afd1004` 0/−2, `45667f8` 0/+2, `ceca937` 0/−2, `93c6f20` 0/+2).
- **E3** — 2026-12-05, the suite, red then green · RED at P1 (`bun test scripts/corpus-delta-check.test.mjs` → **6 fail / 24 pass**, the new sweep cases failing against the endpoint-only check) · GREEN after P2: **31 pass / 0 fail** in 4.63 s under bun and `node --test scripts/corpus-delta-check.test.mjs` → `fail 0` in 7.18 s.
- **E4** — 2026-12-05, the shipped check and its docs · `bun scripts/corpus-delta-check.mjs --check` → exit 0, `base: 360e897 / deltas: 0 / expectation: findings 1200 · reviewMarks 217 / measured: findings 1200 · reviewMarks 217 / swept: 2 commit(s) 360e897..1903a0f / verdict: PASS` · `bun scripts/docs-generate.mjs --check` → exit 0, `Files: 3 checked · 0 missing · 0 stale · 0 orphaned` · `bun scripts/roadmap-settle.mjs` → exit 0, `violations: 0` · `bun scripts/test-obligation-tags.mjs` → exit 0, `152 suite(s) · 0 finding(s)`.
- **E5** — 2026-12-05, the sweep's cost · a memoized sweep over the pre-repair window (`e9e552671..360e897cc`, 44 commits, 25 distinct `docs` trees) took **12 479 ms**, i.e. ≈500 ms per distinct tree; the same sweep over the re-frozen carrier's range (`360e897cc..HEAD`) takes **≤1.3 s** end to end, the real-tree suite case included. Three commits that touch no documentation tree cost **one** archive (`validation: the sweep memoizes by docs tree`).
- **E6** — 2026-12-05, `bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony tier classify --base origin/main` · exit 0 · tier `standard`, `reason_kind: executable-content` (4 executable paths), task size understood / contained / resumable — the verdict `## Risk tier` quotes.
- **E7** — 2026-12-05, differential, base script vs this change, same trees · on the real tree both exit 0, and the only stdout difference is the intended new `swept: 2 commit(s) 360e897..1903a0f` line · on the branch-point reproducer (`/tmp/repro818-lsJb4o`) the base script prints `verdict: PASS` exit 0 while this change prints `CORPUS DELTA REJECTION — 83a1caa: the scanner measures findings 1 · reviewMarks 1 but the carrier accounts for findings 2 · reviewMarks 1 at this commit …` exit 1 — the intended difference, and nothing else moved.
- **E8** — 2026-12-05, `runner dimension-regression --base origin/main` (run as `bun packages/agentic-workflow/bin/agentic-workflow.mjs dimension-regression --base origin/main`) · the range touches one review surface (`docs/workflow/GATE_INVENTORY.md`) and the dimension set is unchanged at 22 on both sides · the first run refused with `missing-reverification-evidence`, and after this line → `verdict | clean`, `evidence | docs/fix/818-corpus-delta-check-intermediate-states/SPEC.md`. The edited row states the corpus gate's guarantee; it adds, drops and renames no dimension.
- **E9** — 2026-12-05, `bun scripts/test-impact.mjs --base origin/main` · exit 0 · `TEST IMPACT — targeted`, `changed: 9`, `executable: 4`, `symbols: sweepRange`, `suites (16)` — the derived set the gate's root suite covers.
- **P1** — 2026-12-05, unit opened and the plan ledgers frozen inline (small scope): `S1`–`S5` verbatim, `AC-S1`–`AC-S5`, tasks `P1`–`P5`, `PE-001`–`PE-008`, `O1`–`O7` · the red suite committed at `1903a0fb5`.
- **P2** — 2026-12-05, the sweep landed with its docs: `sweepRange` + `commitGraph` + `docsTreeOf` and the tree-keyed measurer in `scripts/corpus-delta-check.mjs`, the carrier README's § How verification works and § Base compaction, the gate-inventory row, the step comment · `051b657d7`.
- **P3** — 2026-12-05, the carrier re-froze at `360e897cc` with the counts the scanner measures there (`1200 / 217`), instead of `e9e552671` — the sha its compaction had frozen *before* the events it absorbed · `051b657d7`.
- **P4** — 2026-12-05, the roadmap row written through `roadmap fixrow` (never by hand) and the projection regenerated through `docs-generate`.
- **E10** — 2026-12-05, the pre-repair carrier reproduced in a scratch clone (`git clone --no-local`, base rewritten to `e9e552671` with counts `1200 / 217`, nothing in the worktree touched) · `bun scripts/corpus-delta-check.mjs --check --root <clone>` → exit **1**, `swept: 47 commit(s) e9e5526..051b657`, **35** `CORPUS DELTA REJECTION` lines, the first reading `2cd0351: the scanner measures findings 1197 · reviewMarks 209 but the carrier accounts for findings 1200 · reviewMarks 217 at this commit …`. The endpoint legs still pass (`expectation` equals `measured`), which is exactly how the compaction shipped. The re-freeze is what clears it without declaring away a movement nobody made; a declared-delta alternative would need 11 files, one per mover.

- **D1** — 2026-12-05, enforcement shape, taken under the owner's `Create the PR` instruction after the design question (§4 of the request) was put to them and not answered: the **bracket** reading of the issue's second direction — every commit of the verification range must be accounted for by `base.counts + Σ declared deltas realized by it`. Measured cost: 1 commit ≈ 500 ms, memoized by `docs` tree hash; the hook's push range is the branch's own commits. The alternatives stay open: the intermediate-state invariant (the third direction) is one leg's change away, and a per-commit `git archive` without the tree-hash memo is the same code with the cache removed.
- **D2** — 2026-12-05, history policy, decided on evidence rather than taste: the 11 published movers are **not** forgiven by widening time — they are what the carrier's own compaction is supposed to account for, and `b357c08a5` froze the base at a sha *before* the events it absorbed (E2). The base re-freezes at `360e897cc`, the commit at or after every absorbed event, with the counts the scanner measures there; the alternative (retro-declaring 11 movements as delta files, precedent `55f5d0d84` / `7b23fb09b`) is one commit away if the owner prefers it.
- **D3** — 2026-12-05, ledger amendment, recorded rather than silently rewritten: `O6`'s validator was cut before the implementation and asserted that the README sentence naming the head leg would be *retired*. It is not — the head leg stays, and the per-commit leg is taught beside it. The obligation's validator therefore became false by construction, so it is restated against what the change actually owes (the README teaching the sweep, the inventory row naming #818) and the old text is kept here as its history. No other ledger cell moved.
- **G1** — 2026-12-05, the whole gate in the foreground, `bun scripts/local-gate.mjs` → **`local-gate: PASS — 23 step(s) in 1017s`**, every step but `worktree-guard` (red from another session's stale, dirty `fix/842` worktree, untouched here) and with the session's ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*`/`NAN_API_KEY` unset — set, they break the keyless `doc.query`/`doc.hybrid` suites on an unmodified tree (`git diff --stat origin/main...HEAD -- packages/` is empty).
- **G2** — 2026-12-05, the pre-push hook's offline subset, `local-gate … --push-base origin/main` under the same env → **`local-gate: PASS — 20 step(s) in 1394s`**.
- **P5** — 2026-12-05, PR opened: [#850](https://github.com/gtrabanco/agentic-workflow/pull/850), the roadmap row settled to `done` through `roadmap fixrow` and the projection regenerated through `docs-generate`.
- **L2** — 2026-12-05, the correction request, verbatim:
  ```
  Apply to this repository: triage and fix those that deserve to fix but understand the context before fix and check you haven't broke another different thing, if you have done, start the loop again until you fixed full symbol/related stuff
  ```
- **E11** — 2026-12-05, the external-verify advisory 1 recheck · `bun scripts/local-gate.mjs --dry-run` · exit 0 · 22 plan lines = 25 ids − 3 pushBase-filtered − 1 prelude, so the PASS line counts pooled 21 — G1's recorded `23 step(s)` does not reproduce; G2's 20 reproduces (`--dry-run --push-base origin/main --skip-network` → 21 runnable − 1 prelude), and the gate PASS itself re-ran green (receipt spot run: 21 steps, 819s).
- **E12** — 2026-12-05, the cross-runtime budget fixture (`mktemp`, one 7s sync case carrying `{ timeout: 30000 }`, pinned runtimes) · exit 0 · `bun test` → 1 pass in 7.05s (bun 1.4.6 honors the option), `node --test` → pass (node 26.13.0 accepts the shape); controls: bun without the option → exit 1 at 5000ms, node without it → pass (node has no default).
- **E13** — 2026-12-05, the blocker's RED corpus (14 busy loops on 6 cores) · `bun test scripts/corpus-delta-check.test.mjs` · exit 1 · real-tree case timed out after 5000ms (5296.89ms), 30 pass / 1 fail — the literal O1/O2/O3/O5 validator under the box's normal load; base green under the same load (case 215.53ms, receipt blocker 1).
- **E14** — 2026-12-05, the blocker's recheck under E13's identical load (14 busy loops on 6 cores) · `bun test scripts/corpus-delta-check.test.mjs` · exit 0 · 31 pass / 0 fail — the real-tree case ran 13760.49ms inside its declared 30000ms budget where E13 killed it at 5000ms; idle legs: bun 31/0 in 7.06s, `node --test` 31/0.
- **E15** — 2026-12-05, the text folds and their consumers · exit 0 · AC-S3's phantom citation gone (0 matches) with the real case cited (1), 817:130 bare claim gone (0) with the `(issue subject)` qualifier present (1), the allowlist's stale cost driver gone (0) with the sweep driver present (1); `bun scripts/promise-coherence.mjs docs/fix/818-corpus-delta-check-intermediate-states/SPEC.md` → verdict PASS (1 checked · 11 skipped), `bun test scripts/run-root-suite.test.mjs` → 58 pass / 0 fail, `bun test scripts/invocation-drift.test.mjs` → 13 pass / 0 fail, `bun scripts/docs-generate.mjs --check` → PASS.
- **G3** — 2026-12-05, the correction batch's gate · `bun scripts/local-gate.mjs` (embeddings env unset, per G1) · exit 0 · `local-gate: PASS — 21 step(s) in 484s`, corpus-delta-check suite PASS at 8.1s inside root-suite.

## Next

The owner's verdict on PR [#850](https://github.com/gtrabanco/agentic-workflow/pull/850). Two answers are owed and neither blocks the merge: the enforcement shape (`D1` — the intermediate-state invariant is one leg away) and the history policy (`D2` — 11 retro-declared delta files instead of the re-freeze).

## References

- Issue [#818](https://github.com/gtrabanco/agentic-workflow/issues/818) — this unit closes it via `Closes #818`.
- Pull request [#850](https://github.com/gtrabanco/agentic-workflow/pull/850) — this unit's delivery.
- The carrier's owner: `docs/features/801-delta-corpus-pins/SPEC.md` (issue #799) and `.agentic-workflow/corpus-deltas/README.md`.
- The family: issue [#806](https://github.com/gtrabanco/agentic-workflow/issues/806) (out of scope, AC-S5).

## Branch

`fix/818-corpus-delta-check-intermediate-states`

## Depends on

none

## Regression scope

| Scenario | Verified by |
|---|---|
| A declared delta that the scanner does not confirm still refuses, naming the file, the counter and both numbers | `bun test scripts/corpus-delta-check.test.mjs` — the existing case `a declared delta the scanner does not confirm refuses naming both numbers and the file` |
| The head invariant (`base + Σ deltas` vs the working tree) still refuses an undeclared change | the existing case `a counted corpus change with no declared delta refuses (the sum is not the measurement)` and the CLI case asserting `no declared delta` |
| The carrier walk's refusals (closed field set, filename/namespace/ordinal, symlink, binary, non-JSON) are unchanged | the existing grammar/contract cases, untouched |
| The gate step still parses the hook's `--base`/`--remote` shape and is dropped without a provable base | the existing case `the gate's pushBase shape parses` and `bun test scripts/local-gate.test.mjs` |
| A delta published by an earlier push still verifies on an update push | the existing case `a published delta still verifies on an update push` |
