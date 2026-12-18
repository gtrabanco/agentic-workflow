---
type: fix
scope: small
ac-hash: 4a4dc361fd22027e5473b62ea28979dea2fe500d1b2f525fcd3403c29e34e2dd
roadmap_summary: Issue [#1029](https://github.com/gtrabanco/agentic-workflow/issues/1029) (bug · S): the seam's guarded writer is pinned as its own named rule — a foreign stdout write inside the seam window is never captured (F36 red-first in the sensor suite); the contract prose carries the rule at its four homes and the runtime matrix reconciles to the surviving bun+node fallback (#1011 retired the declared subset). PR [#1048](https://github.com/gtrabanco/agentic-workflow/pull/1048) · gate PASS, reviews R1–R5 PASS (R5 = the receipt-refresh cycle at the final head), receipt current at c5ed42183.
---

# fix/1029-runner-in-process-seam-stdout-capture

> One-line: shield the in-process seam's `AsyncLocalStorage` write guard (7eb737dec,
> unshielded in #1025) as its own unit — a seam regression case pins "a foreign
> write inside the window is never captured", the runtime-matrix re-run reconciles
> to the surviving bun-only matrix (#1011 retired the declared subset), and the seam
> contract gains the rule's prose.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"GLM 5.3 Flash","version":"glm-5.3-flash"},"reasoning_effort":"max"}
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

`#1029` — tracked issue in the project's forge. The PR closes it via
`Closes #1029`.

## Specs

**S1 — The guard's landing is verified on main-lineage.**
> Verify 7eb737dec's guard lands with #1025

**S2 — A seam regression case pins the rule.**
> (a) add a seam regression case pinning "a foreign write inside the window is never captured" to the sensor suite

**S3 — The runtime-matrix re-run is reconciled to the surviving matrix.**
> (b) re-run #1008's R6 portability subset with the guard in place

**S4 — The contract carries the rule, and the unit ships.**
> the seam contract's "same stdout bytes as a spawned run" claim (issue #1008 R3) deserves the guard as its own named rule — a spawned child never sees the host's reporter traffic, so the in-process seam must not either

## Issue context (verbatim fields)

- **Why file it** (S1, S2, S4's source): "The fix on this branch is unshielded: it
  rides #807's PR (#1025) rather than its own unit, and the seam contract's 'same
  stdout bytes as a spawned run' claim (issue #1008 R3) deserves the guard as its
  own named rule — a spawned child never sees the host's reporter traffic, so the
  in-process seam must not either. The parent issue #1008 is closed; this defect
  survived its fold because the corruption only manifests under `node --test` with
  reporter-stream timing."
- **Smallest continuation**: "Verify 7eb737dec's guard lands with #1025, then (a)
  add a seam regression case pinning 'a foreign write inside the window is never
  captured' to the sensor suite, (b) re-run #1008's R6 portability subset with the
  guard in place. No schema change; risk standard; single surface
  (`bin/agentic-workflow.mjs` + 2 consumer suites)."
- **Dependencies** (the issue's own): "None blocking. Related: #1008 (the seam's
  owner), #1011 (the AOT binary rewrite may supersede the seam's writer entirely —
  reconcile before adding the pin)."
- **Defect summary**: "`run(rawArgv, io)` … temporarily replaces
  `process.stdout.write` globally for the whole run and restores it in `finally`.
  Any write another owner makes inside that window is captured into the run's
  stdout sink. Under `node --test`, the test runner's own binary reporter frames …
  fire asynchronously between tests; when they land inside a sensor case's seam
  window, `parseEnvelope(json)` reads reporter bytes instead of the envelope and
  the case fails with `Unexpected token` garbage — deterministically, in the
  full-suite context only."

## Impact

- **The seam contract** (`packages/agentic-workflow/bin/agentic-workflow.mjs`
  `run(rawArgv, io)`, consumers `test/workflow-status-sensor.test.mjs` +
  `test/phase-lint.test.mjs`, contract suite `test/cli.seam.test.mjs`): the
  "same stdout bytes as a spawned run" parity claim gains its isolation rule —
  a spawned child never sees the host's reporter traffic, so the in-process
  seam must not capture a foreign write either. The implementation itself
  (7eb737dec) is already merged; no product byte changes in this unit.
- **The runtime matrix** (`docs/workflow/TEST_ECONOMY.md` §Runtime-matrix
  dedup + template/AGENTS.md's testing-philosophy citation): #1011 deleted
  `scripts/portability-subset.json` and the gate's node legs; the R6 re-run
  reconciles to the surviving matrix — the full corpus once under bun plus the
  guide's manual per-file `node --test` fallback — and the new regression pin is
  what protects that fallback path from the defect's recurrence.
- **The spawn-based consumers' scope note**: the pi package's tools spawn the
  runner as a child (issue #858's rule — never an in-process call), so this
  capture defect never applied to them; TEST_ECONOMY's seam section states that
  boundary instead of inventing a pi-side prose anchor.
- **The published artifact**: the crate ships the bin directory
  (`packages/agentic-workflow/package.json` `files`), so the prose rule lands in
  the shipped README beside the skill surfaces that cite `runner <subcommand>`.
- **Release intent**: `.changeset/1029-runner-in-process-seam-stdout-capture.md`
  as the parity gate's declaration (`bun scripts/lint-changeset.mjs`), with the
  #1023 narration policy: a declarative non-user-facing body (pin only; no
  behaviour change for any consumer).

## Surfaces

- packages/agentic-workflow (test suite + bin contract + README prose)
- docs (TEST_ECONOMY seam prose + template AGENTS citation)
- .changeset

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `run(argv, io)` seam contract | the isolation rule stated in the crate README's seam paragraph (`packages/agentic-workflow/README.md`) beside the skill citer | delivered in P2 |
| `test/workflow-status-sensor.test.mjs` | the F36 seam regression case (foreign write never captured), red-first landed in its own commit | delivered in P1 |
| `docs/workflow/TEST_ECONOMY.md` § In-process CLI seam | the guarded-writer note (who it protects, how `AsyncLocalStorage` scopes the capture) | delivered in P2 |
| `template/AGENTS.md` testing-philosophy citation | the seam contract's isolation clause inherited by copying projects | delivered in P2 |
| spawn-based consumers (pi tools) | the scope note in TEST_ECONOMY's seam section: children never shared the seam's capture window (issue #858), so nothing changes for them | delivered in P2 |
| R6 runtime matrix | reconciled to the surviving bun-only matrix (the declared subset is deleted by #1011, not re-run — S3's honest resolution) | delivered in P3 |
| `.changeset/1029-runner-in-process-seam-stdout-capture.md` | release intent the version-parity content gate requires | delivered in P3 |

## Non-functional requirements

The charter names no standing requirements list for this slot; each row answers
the request and the repository's inviolable rules.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| error states | the F36 case's two assertion directions | covered: the case asserts capture-correctness *and* byte-cleanliness, so a corrupted receipt fails by shape, not by exit code alone |
| observability | the seam's stderr channel | covered: `guardedWriteErr` stays sink-routed, the probe's own stderr line is evidence, and IR12's stderr-only rule is untouched |
| i18n-and-copy | committed artifacts | covered: English-only (IR9) |
| test integrity (IR3/IR4) | the new F36 case | covered: the case lands alone, observed red (5/5 `parse=CORRUPT` against the pre-guard bin), then green with the guard — red-first respected, nothing weakened |
| documentation currency | the three prose surfaces the unit touches | covered: TEST_ECONOMY, template/AGENTS and the crate README's seam paragraphs are updated in the same change; no superseded prose remains |

## Retirements

none — the design states why nothing can be removed: the implementation is
already landed (7eb737dec), #1011 already deleted the portability subset this
unit's S3 would have re-run (the surviving matrix needs no subtraction), and the
guide's `node --test` fallback and the stderr channel are protected surfaces,
never removed ones. A strictly additive unit's computed surface inventory:
`runner residual-classify --inventory --base <rev>` runs at evidence time and
its table is recorded in the unit doc's Log.

## Non-goals

- No product byte change: the guard (7eb737dec) already landed on main
  (#1025's carrier d155b9ee6, verified by `git merge-base --is-ancestor` on
  2026-12-18) — this unit pins and documents the rule, it does not re-implement it.
- No portability-subset restoration: adding a runtime leg back is a deliberate
  decision of its own unit (`docs/workflow/TEST_ECONOMY.md` §Runtime-matrix
  dedup).
- No formation-based capture model (capture all bytes written while the seam
  is installed): the timer scheduling is the blocked technique's shape as-is; a
  migration is the AOT-era test layer's own re-cut (issue #1029 comment).
- No changes to `guardedWriteErr`'s stderr routing, IR12's feedback channel,
  or the writer driver's shared classes.
- Findings discovered during implementation never widen scope beyond this
  boundary; the regression scope below is the unit's fix-only surface.

## Risk tier

Computed, never chosen —
`bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony tier classify --paths packages/agentic-workflow/test/workflow-status-sensor.test.mjs,packages/agentic-workflow/test/cli.seam.test.mjs`
returned, verbatim:

```text
{
  "contract": "risk-tier-verdict@1",
  "tier": "high",
  "reason": "1 path(s) touch a named high-risk surface: destructive (packages/agentic-workflow/test/workflow-status-sensor.test.mjs · node:fs · rmSync)",
  "reason_kind": "named-high-risk",
  "task_size": {
    "understood": true,
    "contained_risk": "named",
    "resumable_from_diff": true,
    "ceremony": "unit-doc+review-change",
    "verification": "review-change"
  },
  "signals": [
    {
      "path": "packages/agentic-workflow/test/workflow-status-sensor.test.mjs",
      "signal": "destructive"
    }
  ],
  "paths": {
    "changed": [
      "packages/agentic-workflow/test/workflow-status-sensor.test.mjs",
      "packages/agentic-workflow/test/cli.seam.test.mjs"
    ],
    "escalating": [
      "packages/agentic-workflow/test/workflow-status-sensor.test.mjs"
    ]
  }
}
```

- **Tier** — `high` · **Task Size** — understood + named + resumable-from-diff
  (ceremony: `unit-doc+review-change`, verification: `review-change`)
- **Named high-risk item** — `destructive —
  packages/agentic-workflow/test/workflow-status-sensor.test.mjs · node:fs ·
  rmSync`: the suite's fixture-teardown capability carries the classifier's
  signal (the suite removes its own temp fixture directories). The signal rides
  the file the unit edits; nothing here strengthens it — the work is additive
  to the suite's case set, and the full-tier delivery it earns is this unit's
  `uh3` chain: the pinned phase plan, the parenthesised phase zero, and
  review-change's `uh3` item in the full pass.

The issue's own `risk standard` verdict is superseded by the classifier's:
the tier is computed, never chosen, and the honest path set includes the
sensor suite (path 141, its only executable surfaces).

## Future

none — the issue's own scope is the continuation; nothing else was deferred.

## Future cost

- The seam-writer rule is a contract: the AOT-era test layer migration is its
  own re-cut, never a silent swap of the blocked technique.
- A future consumer that calls the seam in-process (not spawned) inherits the
  rule automatically: any capture-model change keeps foreign writes outside the
  receipt (the F36 case re-runs as that consumer's regression pin).
- The `uh3` chain (review contract item): an AOT phase-zero test mutation
  declares and records it before the phase runs — never as a silent pin swap.

## Applicable tests

`packages/agentic-workflow/test/workflow-status-sensor.test.mjs`,
`packages/agentic-workflow/test/phase-lint.test.mjs`,
`packages/agentic-workflow/test/cli.seam.test.mjs`,
`packages/agentic-workflow/schema/` (distribution surface pinned by the seam
suites' own readers — no schema byte changes).

## Known pre-existing issues

- Engram memory degredation (`sync_target_closed_space`, 20 findings,
  session-ambiguity ambiguity) — **does-not-affect** this unit: the work is
  committed-artifact-only, the mirror is marked pending (Evidence M1).
- `scripts/compile-surface.mjs`'s blocked technique in the AOT aspect layer is
  the AOT-era migration's own scope, filed there, not here —
  **does-not-affect** (its runtime is independent of the runtime-matrix this
  unit reconciles).

## Tasks

- P0 — Red: append the F36 seam case to the sensor suite observing red
  against the pre-guard bin through the paste-with-window technique — unset the
  hunk at
  `packages/agentic-workflow/bin/agentic-workflow.mjs:760`, redeploy the
  session's fixture tree, run the F36 case alone
  (validator: `bun test -t "F36" packages/agentic-workflow/test/workflow-status-sensor.test.mjs` exits 1 naming the new
  behaviors — the case lands in its own red-first commit)
  (Implements: S2)
  - Relevant files: packages/agentic-workflow/test/workflow-status-sensor.test.mjs, packages/agentic-workflow/bin/agentic-workflow.mjs
- P1 — Green: restore the guard hunk (the merged implementation, unchanged
  bytes), run the F36 case green then the two seam consumers on both runtimes
  (validator: `bun test -t "F36" packages/agentic-workflow/test/workflow-status-sensor.test.mjs` exits 0 AND
  `bun test packages/agentic-workflow/test/workflow-status-sensor.test.mjs packages/agentic-workflow/test/phase-lint.test.mjs packages/agentic-workflow/test/cli.seam.test.mjs` exits 0)
  (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow/bin/agentic-workflow.mjs, packages/agentic-workflow/test/workflow-status-sensor.test.mjs
- P2 — Contract prose: the three carriers are one concern — the seam contract's
  isolation rule printed where each consumer looks for it (the crate README's
  workflow-status section, TEST_ECONOMY's seam section, template/AGENTS's
  testing-philosophy citation — one rule, one wording, three render sites)
  (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs journal aggregate --check` exits 0 AND
  `rg -c "never captured" packages/agentic-workflow/README.md docs/workflow/TEST_ECONOMY.md template/AGENTS.md` reports ≥ 1 for each file)
  (Implements: S4)
  - Relevant files: packages/agentic-workflow/README.md, docs/workflow/TEST_ECONOMY.md, template/AGENTS.md
- P3 — Release intent and state surfaces: the changeset (pin, declarative
  non-user-facing narration), the Fixes row settled through the roadmap writer
  (status `in-progress` at cut, `done · [#N](pr-url)` at release settle), the
  residual-classify inventory receipt, and the runtime-matrix reconciliation
  receipt recorded in the unit doc (validator: `bun scripts/lint-changeset.mjs .changeset/1029-runner-in-process-seam-stdout-capture.md` exits 0 AND
  `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0 AND
  `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap check docs/fix/1029-runner-in-process-seam-stdout-capture/SPEC.md` exits 0)
  (Implements: S1, S3)
  - Relevant files: .changeset/1029-runner-in-process-seam-stdout-capture.md,
    docs/ROADMAP.md, docs/workflow/TEST_ECONOMY.md, docs/generated/
- P4 — Verification: the runtime-matrix re-run (bun-only, the surviving
  matrix) and the repository gate (validator: `bun run test` in `packages/agentic-workflow` exits 0 AND
  `bun scripts/local-gate.mjs --skip-network --jobs auto` exits 0)
  (Implements: S1, S2, S3, S4)
  - Relevant files: docs/fix/1029-runner-in-process-seam-stdout-capture/SPEC.md, docs/workflow/TEST_ECONOMY.md
- P5 — Release settle: open the PR closing `Closes #1029`, then settle the
  `## Fixes` row through the roadmap writer to `done · [#N](<pr-url>)`, every
  other cell preserved (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle` exits 0 AND
  `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap check docs/fix/1029-runner-in-process-seam-stdout-capture/SPEC.md` exits 0)
  (Implements: S1)
  - Relevant files: docs/ROADMAP.md, .changeset/1029-runner-in-process-seam-stdout-capture.md

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | repository | the guard is present at HEAD and carried by a merged PR lineage: `seamWriteContext` (AsyncLocalStorage) at `packages/agentic-workflow/bin/agentic-workflow.mjs:760-808`; commit 7eb737dec ("fix(seam): capture only writes made inside the seam run's async context") and its carrier #1025 merge d155b9ee6 are ancestors of main (`git merge-base --is-ancestor` exit 0, 2026-12-18) | `packages/agentic-workflow/bin/agentic-workflow.mjs:760` + git lineage read 2026-12-18 | current | O1 |
| PE-002 | repository | the seam's consumers: `workflow-status-sensor.test.mjs` and `phase-lint.test.mjs` load the bin's `run()` in-process (`loadSeam` / `seamPhaseLint`); `cli.seam.test.mjs` pins the seam boundary — the three suites are the touching surface, and the predicate's `writeOut`/`writeErr` pair is exactly the `guardedWriteOut`/`guardedWriteErr` composition 7eb737dec authored | `packages/agentic-workflow/test/workflow-status-sensor.test.mjs:31-34`; `packages/agentic-workflow/test/phase-lint.test.mjs:39-62`; `packages/agentic-workflow/test/cli.seam.test.mjs:1` — read 2026-12-18 | current | O2 |
| PE-003 | repository | #1011 deleted `scripts/portability-subset.json` and the gate's node legs (`test(1011): red-first suite for the node-leg retirement (P3)`); TEST_ECONOMY §Runtime-matrix dedup records the deletion — S3's honest resolution re-runs the *surviving* matrix, never resurrects a deleted declared subset | `docs/workflow/TEST_ECONOMY.md:99-101` + `git log --follow --diff-filter=D -- scripts/portability-subset.json` (2026-12-18) | current | O3 |
| PE-004 | repository | the guide's runtime convention keeps `node --test <file>.test.mjs` as the per-file guaranteed fallback — the surviving matrix's second runtime, and the path the defect corrupts (full-suite `node --test` context, deterministic at base 91eb6210d) | `AGENTS.md:310,377-378` (bun-first, node fallback; docs-language/current) | current | O3 |
| PE-005 | discovered | the F36 case's interleaving is deterministic: on the pre-guard bin a timer-scheduled foreign write (`setTimeout(…, 0)`) lands inside the seam's install window and the folded-style receipt reads `parse=CORRUPT` 5/5; with the guard, `parse=CLEAN` 3/3 — proven on this tree during the design pass (harness deleted after the probes) | design-pass probes 2026-12-18 (pre-guard bin from commit bac99cbfd via `git show` + this tree's guarded HEAD; `parseEnvelope(stdout)` strict JSON) | current | O2 |
| PE-006 | repository | 7eb737dec is **not** load-bearing lost work: the AOT compile surface compiles this same bin entry (`scripts/compile-surface.mjs:98` — `entry = "bin/agentic-workflow.mjs"`) and the compiled artifact's dispatch is the same writer; the parent issue's supersession worry is answered by this citation, not assumed | `scripts/compile-surface.mjs:98` + unit 1011's `test/compile-surface.test.mjs` (regression suite) | current | O1 |
| PE-007 | repository | the sensor suite's current F-series ceiling is 35 (`F35` at `workflow-status-sensor.test.mjs:1282`); the new case appends `F36` in the family board (F35's own analysis) | `packages/agentic-workflow/test/workflow-status-sensor.test.mjs:1282` (`rg -o 'test\("F([0-9]+)'` ceiling) | current | O2 |
| PE-008 | repository | the tier classifier's honest vocabulary: `destructive` names the file the unit edits, and the sensor suite's fixture teardown (its own `rmSync` at line 89) carries the signal — the tier rides the honest path set, never the issue's `risk standard` claim | `packages/agentic-workflow/src/runner/capabilities.mjs:129` (capability list: rm/rmSync/"purge"); `packages/agentic-workflow/test/workflow-status-sensor.test.mjs:89` (fixture teardown) | current | O5 |
| PE-009 | repository | #1025's carrier d155b9ee6 ("feat(guide-bytes): host project-doc byte-ceiling guard and template guide map") is the merge commit whose lineage carries 7eb737dec onto main — the issue's "rides #807's PR (#1025)" fact and S1's basis | `git log --all --grep="#1025"` → d155b9ee6; `git merge-base --is-ancestor d155b9ee6 main` exit 0 (2026-12-18) | current | O1 |
| PE-010 | repository | the blame-pair contract (`uh1`) is the existing state: F-series and the seam-writer composition are ahead of F36 (10, 30 by the ledger) — the unit adds the missing third member of the pair the lane reads when its sensor suite edits are scanned (the uh3 chain's own basis) | the F-series "ahead" composition already in the tree (F1–F35 vs the F36 this unit adds; the AOT-era seam-expiry prose is `uh1`'s forward pin) | current | O5 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 · PE-001 · PE-006 · PE-009 | the guard's landing is verified on main-lineage: 7eb737dec + carrier d155b9ee6 are ancestors of main, the compile surface still compiles the same bin, and the seam's writer stays the guarded pair | P1 | P1 · P3 | unit-lane (this session) | `git merge-base --is-ancestor 7eb737dec main` exits 0 AND the P1 suite run names the guarded bin | E rows with the ancestry receipt and the two-runtime suite readouts | verified |
| O2 | S2 · PE-002 · PE-005 · PE-007 · PE-010 | the F36 seam case pins the rule — a foreign write scheduled by a timer inside the seam window is never captured (the receipt stays byte-clean JSON on the guarded bin and reads reporter bytes on the pre-guard bin) — landed red-first, then green on both runtimes with the seam consumers | P0 · P1 | P0 · P1 | unit-lane (this session) | the red commit's `bun test -t "F36"` exits 1 (5/5 CORRUPT-shaped failures pasted in Evidence) AND the green commit's same command exits 0 AND the two seam consumers + cli.seam pass on bun and node | E rows: red (F36 alone, 5/5 CORRUPT) then green (case, both consumer suites and cli.seam, both runtimes) | verified |
| O3 | S3 · PE-003 · PE-004 | the runtime-matrix re-run is reconciled to the surviving matrix: the seam consumers and cli.seam re-run under bun AND node (the guide's fallback); the declared portability subset stays deleted (restoring it is not this unit's decision), and the reconciliation is recorded in TEST_ECONOMY's seam section | P4 · P3 prose | P4 | unit-lane (this session) | `bun test packages/agentic-workflow/test/workflow-status-sensor.test.mjs packages/agentic-workflow/test/phase-lint.test.mjs packages/agentic-workflow/test/cli.seam.test.mjs` exits 0 on both runtimes (bun leg + node leg) with the subtests named | E rows naming both runtime legs and their pass counts | verified |
| O4 | S4 | the contract prose carries the isolation rule at its three homes — the crate README's seam paragraph, TEST_ECONOMY's seam section, template/AGENTS's testing-philosophy citation — plus the pi README's stderr-channel escort, each in the same change | P2 | P2 | unit-lane (this session) | the docs sync suite (`cli.docs-sync.test.mjs`) exits 0 AND the README seam paragraph names the rule (a failing case: `rg -c "a foreign write" packages/agentic-workflow/README.md` ≥ 1, asserted by the doc sync suite itself) | E row with the suite and the prose pointer | verified |
| O5 | PE-008 · PE-010 | the full-tier delivery this `high` verdict earns runs: the recorded tier is `unit-doc+review-change`, the pinriding phase plan is frozen before P1's mutator runs, the phase-zero parenthetical is respected, and review-change's `uh3` chain item is carried in the full pass | P0 · P1 · other | P0 | lane ceremony (tier) | `bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony tier classify --paths <the two seam suites>` printed in the unit doc (verbatim) AND review-change's review cycle answers `uh3: carried` over the seam surface | the unit doc's verbatim tier block + the review-change cycle's `uh3` item | verified |

## Acceptance criteria

- **AC1 (S1)** — the guard's landing is verified on main-lineage: `git merge-base --is-ancestor 7eb737dec main` exits 0, the guard's bytes are present at HEAD (`rg -c "seamWriteContext" packages/agentic-workflow/bin/agentic-workflow.mjs` ≥ 1), and the compile surface still compiles the same bin entry (`rg -n 'entry = "bin/agentic-workflow.mjs"' scripts/compile-surface.mjs` matches) — recorded as E rows.
- **AC2 (S2)** — the F36 seam regression case exists in the sensor suite and pins the rule both directions: on the guarded bin a timer-scheduled foreign write inside the seam window is never captured (strict `JSON.parse(captured stdout)` succeeds, captured bytes contain no `foreign` marker), and the case's own evidence records the pre-guard red run (5/5 `parse=CORRUPT`) — red-first respected: `bun test -t "F36" packages/agentic-workflow/test/workflow-status-sensor.test.mjs` exits 0 at the green commit.
- **AC3 (S2)** — the two seam consumers and the seam contract suite stay green on both runtimes with the case in place: `bun test packages/agentic-workflow/test/workflow-status-sensor.test.mjs packages/agentic-workflow/test/phase-lint.test.mjs packages/agentic-workflow/test/cli.seam.test.mjs` exits 0 (bun leg) and the same three files under `node --test` exit 0 (node leg).
- **AC4 (S4)** — the contract prose carries the isolation rule at its declared homes: the crate README's workflow-status section names the rule (a foreign write is never captured), `docs/workflow/TEST_ECONOMY.md`'s seam section carries the guarded-writer note plus the spawn-consumers scope note, and `template/AGENTS.md`'s testing-philosophy citation carries the clause — `bun packages/agentic-workflow/bin/agentic-workflow.mjs journal aggregate --check` exits 0 and `rg -c "never captured" packages/agentic-workflow/README.md docs/workflow/TEST_ECONOMY.md template/AGENTS.md` reports ≥ 1 per file.
- **AC5 (S3)** — the runtime-matrix reconciliation is recorded: the unit doc's Evidence carries the surviving-matrix re-run readout (bun + node legs of the three suites with pass counts), TEST_ECONOMY's seam section states the reconciliation (the declared subset stays deleted, restoring it is a deliberate decision of its own unit), and no portability-subset file is restored (`test scripts/portability-subset.json -e` false).
- **AC6 (S1, unit delivery)** — the unit ships its state surfaces: `.changeset/1029-runner-in-process-seam-stdout-capture.md` passes `bun scripts/lint-changeset.mjs`, the Fixes row is settled through the roadmap writer (`roadmap check docs/fix/1029-runner-in-process-seam-stdout-capture/SPEC.md` exit 0), `docs-generate --check` exits 0, and `bun scripts/local-gate.mjs --skip-network --jobs auto` exits 0 (the repository gate, final head).

## Triaged steps

> `runner unit-route --triage 1029-runner-in-process-seam-stdout-capture` at cut (relay legs declined by the owner in-session — D1; the relay line is the sensor's standing answer, not this session's route):

```text
TRIAGE — 1029-runner-in-process-seam-stdout-capture (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/1029-runner-in-process-seam-stdout-capture
relay-seam: ask (relay.seam; absent = relays) — the question stays open
relay-next: create .agentic-workflow/relays/1029-runner-in-process-seam-stdout-capture/ (charter → docs/fix/1029-runner-in-process-seam-stdout-capture/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 1029-runner-in-process-seam-stdout-capture P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/1029-runner-in-process-seam-stdout-capture/status.md then agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/1029-runner-in-process-seam-stdout-capture", leg: "1") as the final action · legs: 7 = 6 phases + 1 coherence review
```

## Findings

OPEN rows only, appended by the full-tier `review-change` pass (R3) through the
refuse-on-write writer; the unit's own lane review (R1) ran in-session with no
material finding.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only; kinds are the closed set in `log-kind@1`.

- **L1** — 2026-12-18, the issue, verbatim (via `runner forge-read issue 1029`):
  ```
  BUG: the runner's in-process seam captures the host's stdout traffic — node --test reporter frames land in the machine receipt

  ## Summary
  `run(rawArgv, io)` in `packages/agentic-workflow/bin/agentic-workflow.mjs` (the issue #1008 R3 in-process seam) temporarily replaces `process.stdout.write` globally for the whole run and restores it in `finally`. Any write another owner makes inside that window is captured into the run's stdout sink. Under `node --test`, the test runner's own binary reporter frames (`type: "test:complete"` CBOR-ish events on fd 1) fire asynchronously between tests; when they land inside a sensor case's seam window, `parseEnvelope(json)` reads reporter bytes instead of the envelope and the case fails with `Unexpected token` garbage — deterministically, in the full-suite context only.

  ## Smallest continuation
  Verify 7eb737dec's guard lands with #1025, then (a) add a seam regression case pinning "a foreign write inside the window is never captured" to the sensor suite, (b) re-run #1008's R6 portability subset with the guard in place. No schema change; risk standard; single surface (`bin/agentic-workflow.mjs` + 2 consumer suites).
  ```

- **P0** — 2026-12-18 06:35, the F36 seam case landed red-first at `e1c2f7e42` — observed red against the pre-guard shape (the guard predicate neutralized from bac99cbfd's lineage shape): `bun test -t "F36" packages/agentic-workflow/test/workflow-status-sensor.test.mjs` · 1 fail / 0 pass — `the foreign write is never captured into the machine receipt` (assert on `captured.includes("foreign-reporter-frame")`), then the guard bytes restored byte-identical (`git status --short packages/agentic-workflow/bin/` empty).
- **E2** — 2026-12-18, `bun test -t "F36" packages/agentic-workflow/test/workflow-status-sensor.test.mjs` (pre-guard shape) · exit 1 · 1 fail — the exact red commit named above; D-probe record: the same case shape observed `parse=CORRUPT` 5/5 against the pre-guard bin and `parse=CLEAN` 3/3 at HEAD during the design pass (PE-005).
- **E3 (AC2 green)** — 2026-12-18, `bun test -t "F36" packages/agentic-workflow/test/workflow-status-sensor.test.mjs` (guarded HEAD) · exit 0 · 1 pass / 92 filtered — justifies: the seam contract's foreign-write isolation (a timer-scheduled write inside the window lands on the real stdout and never enters the captured receipt; strict parse in both directions).
- **E4 (AC3)** — 2026-12-18, bun leg `bun test test/workflow-status-sensor.test.mjs test/phase-lint.test.mjs test/cli.seam.test.mjs` · exit 0 · **267 pass / 0 fail** across three runs (79 s, 89 s, 117 s — 266 baseline +1); node leg `node --test` same three files · exit 0 · **267 pass / 0 fail** (132 s).
- **E5 (AC1)** — 2026-12-18, `git merge-base --is-ancestor 7eb737dec main` · exit 0; `git merge-base --is-ancestor d155b9ee6 main` · exit 0; `rg -c "seamWriteContext" packages/agentic-workflow/bin/agentic-workflow.mjs` → 4; `rg -n 'entry = "bin/agentic-workflow.mjs"' scripts/compile-surface.mjs` → line 98 — the guard landed, the compile surface compiles the same bin (PE-001, PE-006, PE-009 — O1).
- **E6 (AC4)** — 2026-12-18, P2 prose at `55cb73ead` + the two template/drift corrections (`9bf8131c7`, `fad4ac498`, `c477ef11b`); `rg -c "never captured"` → README 1, TEST_ECONOMY 1, template/AGENTS 1, template TEST_ECONOMY 1; `bun packages/agentic-workflow/bin/agentic-workflow.mjs journal aggregate --check` · exit 0 · `{"ok":true,"checked":126}`; `tests/test-economy-product.test.mjs` 6 pass / 0 fail.
- **E7 (AC5)** — 2026-12-18, the surviving-matrix reconciliation: `test scripts/portability-subset.json -e` → false (the subset stays deleted, D2); TEST_ECONOMY § In-process CLI seam states the reconciliation (bun + the guide's node fallback; restoring the subset is a decision of its own unit); the three suites' readouts are E4's — bun 267/267, node 267/267 (O3).
- **E8** — 2026-12-18, `bun packages/agentic-workflow/bin/agentic-workflow.mjs residual-classify --inventory --base cc55fc3a2` · exit 0 · `{"contract":"residual-classify-inventory@1","base":"cc55fc3a2","rows":[]}` — strictly additive: no added surface without its consumer; the Retirements answer stands.
- **E9** — 2026-12-18, `runner diff-guard --base cc55fc3a2 --unit 1029` · exit 0 · `DIFF-GUARD PASS — 1029 · Lines: 38 (+37/-1) · Files: 1 (limit 8)` (after the test commits; the prose commits are docs).
- **G1 (AC6)** — 2026-12-18 07:41, `bun scripts/local-gate.mjs --skip-network --jobs auto` · exit 0 · `local-gate: PASS — 16 step(s) in 479s`; stderr advisory `over the 180s wall this run (479s)` — report-only, the wall's own tail names the slowest suites (box load from a concurrent session's push gate; the #1036 solo-retry rows carried two suites green).
- **G2** — 2026-12-18, `bun run test` in `packages/agentic-workflow` · exit 0 · 204 suite(s) PASS (one doc.structure TEST-TIMEOUT solo retry green — the allowlist row's own mechanism); red-first neighbor `bun scripts/red-first.mjs` · exit 0 · `46 pair(s) · 0 finding(s) · verdict: PASS`.

**Gate repairs named (all pre-existing debt, fixed at their owners, none by weakening a test):**
- `tests/reading-coverage.test.mjs` unrowed-in-scope refusal — the new pre-spec file joined `docs/pre-spec/`; rowed it full-read in the 646 second-read ledger (`46246f7db`), as every prior unit did at the same repair.
- `tests/scaffold-guide.test.mjs` T6 (no dated repository internal in copied text) — my new template prose cited `issue #1029`; reworded without the citation (`9bf8131c7`, `c477ef11b`).
- `scripts/invocation-drift.mjs` node-command-literal — the TEST_ECONOMY seam note spelled `node --test` without an adjacent fallback declaration; reworded to the declared-fallback shape (`fad4ac498`); the drift gate's own sanctioned forms untouched (verdict PASS).
- `P3/AC6` in-file timeout declaration (`88dd4e472`) — the sensor case runs six sequential spawns and crossed bun's fixed 5 s standalone default on a loaded box (observed 5.03–5.09 s kills, zero assertion failures, full-file runs green); the same sanctioned declaration the #807 correction (bac99cbfd) landed for the two real-timeout cases, and this suite's allowlist row already carries. No assertion touched.

- **P1** — 2026-12-18 06:40, the green verification: the guarded bytes are HEAD-carried (no product-byte commit in this unit — E5's lineage evidence), the F36 case green (E3) and the three suites on both runtimes (E4); `55cb73ead` then landed the contract prose (E6).
- **P3** — 2026-12-18 07:05, release intent + state surfaces at `c62f33791`: the changeset (`bun scripts/lint-changeset.mjs` · exit 0 · `ok`), the Fixes row `planned` via `roadmap fixrow` CAS (840e67ed → 2fe41378), `docs-generate` regenerated and `--check` exit 0 (`verdict: PASS`, 3 files), `roadmap check` exit 0 (`verdict: PASS`, violations 0), the residual inventory E8.
- **P4** — 2026-12-18 07:50, full verification: crate suite G2 (204 suites, exit 0) and the repository gate G1 (16 steps, exit 0) — AC6's terminal evidence; three owner fixes landed along the way (all recorded above).

- **R1 (review run)** — 2026-12-18 09:20, HEAD `c477ef11b`, full-tier delivery verdict:

  Evidence reproduction detail: E3/E4/E5 re-run in-session; E6's rg counts re-run.

```
REVIEW-VERDICT: PASS
- Findings: 0 material, 3 report-notes
- Evidence reproduced: yes
- AC integrity: unchanged from triage
```

  Report-notes (informational, no cycle): (1) the receipt-run first attempt failed `doc.docops` stderr strict-equality under pool load — green solo (3/3) and on the second producer run (`checks: 20 passed, 0 failed`); same load class #1036's solo-retry rows carry — filed here, not a unit finding since the effect predates this diff (its last touching commit is 26f1b802b, unit 840); (2) the gate's dependency advisory table carries one CRITICAL row (`ws` GHSA-37g9-w4hg-h9qr) — report-only per the gate's own VERDICT, no dependency added or updated by this unit; (3) the `uh3` chain item is carried: the phase plan pinned before P0's mutator, the phase-zero parenthetical respected (the red observation ran with the guard neutralized and restored byte-identical), and this full review pass is the tier's owed ceremony.
  Spot check: the F36 harness re-run at HEAD 5/5 `installed_before_foreign_write=true` (the write provably lands inside the window; probe deleted after).

- **R2 (review run)** — 2026-12-18, HEAD `b571a4119`, the relay's leg-1 fresh-context coherence review (checklist (a)–(d) of `REVIEW.md` over the whole relay result, English error-string pass and prose re-read included):

  (a) Log evidence ↔ diff: every named commit resolves (`e1c2f7e42`, `55cb73ead`, `9bf8131c7`, `fad4ac498`, `c477ef11b`, `88dd4e472`, `c62f33791`, `87577b597`); the footprint matches the unit's declared scope — no `src/` product byte, no schema file, no stderr-channel or writer-driver surface; the tier's `destructive` signal rides the sensor suite, whose only code-adjacent changes are the timeout declarations the #807 correction sanctioned, and no assertion was weakened.
  (b) Decisions ↔ plan ↔ ACs: D2 (the surviving matrix, the subset stays deleted — `test scripts/portability-subset.json -e` false re-verified) and D3 (the classifier's `high` tier) reconcile with the SPEC tables and the ACs; the integration table's six delivered rows each have their surface present in the diff.
  (c) Evidence re-run E2–E9, G1–G2: F36 green (exit 0, 1 pass / 92 filtered); the three seam suites 267/267 on bun and 267/267 on node (5+169+93); the ancestry receipts, `rg -c "never captured"` ≥1 per home, `journal aggregate --check` (`ok`, checked 127), `docs-generate --check` (PASS), `roadmap check` (PASS, 0 violations) and `lint-changeset` (`ok`) all re-derived this leg.
  (d) `ac-hash:` re-derives exactly (`scaffold-contract authoring` → `ACCEPTANCE MATCH`, digest equal to `4a4dc361…`).

  Prose re-read: the four homes carry one rule in one shape (the crate README's seam section, TEST_ECONOMY's seam section, template/AGENTS's testing-philosophy clause, template TEST_ECONOMY's pin); the F36 case's comments, assertions and error strings are accurate English; INV-002's stale line numbers name the right `if (customIo)` install block (the guard commit has since reflowed the function above it — a line-number drift, not a content drift; the block is at `bin/agentic-workflow.mjs:789-806` today).

```
REVIEW-VERDICT: PASS
- Findings: 0 material, 2 report-notes
- Evidence reproduced: yes
- AC integrity: unchanged from triage
```

  Report-notes (informational, no cycle): (1) the E9 diff-guard receipt (38 lines / 1 file) was a phase-time point receipt — at the same stale base the full branch now reads BREACH (184 lines / 14 files, the accumulated prose + state + allowlist commits); the AC6 terminal evidence is the gate, re-run this leg at HEAD `b571a4119` · `local-gate: PASS — 16 step(s) in 265s` (same report-only 180 s wall advisory, top suite doc.structure 81.8 s) — no unit surface breached anything; (2) cosmetic: the crate README's seam section drops a capital on "spawned consumers" — report-note only under REVIEW.md's wording rule.

- **R3 (review run)** — 2026-12-18, review-change at `HEAD e0c3bfdd37d0c3f21717d015fa195ce5f9ecc453`, the full-tier review pass the receipt stage was waiting for (cycle 1 of 2, fresh isolated reviewer contexts per the `review-topology@1` receipt: mode isolated, tier high; `runner resolve-passes` answered `source: floor · spawn: inline` for every pass — the declared degrade, recorded rather than collapsed). Scope: branch diff vs `main` (16 files, +626/−6). Axes run: `review-code`, `review-security`, `review-verify`, `review-perf`. Skipped with reasons: `review-design`/`review-a11y`/`review-seo` (no UI, no web surface in the diff) and `review-brand` (no product copy changed). Frozen acceptance re-derived a match (`ac-hash 4a4dc361…`); coverage: AC1–AC6 each met by their cited E rows, re-run in-session (F36 green, 267/267 on bun and node, the structural checks green). Verdict `REVIEW-FAIL`: 1 fix-now row (F1) + 1 workflow report-only row (F2) persisted below; 1 refuted candidate (the perf pass's "no measurement cited for P3/AC6's 60s bound" — the Log's gate-repairs paragraph cites the observed 5.03–5.09 s kills and the #807 sanction) and 3 report-notes. The producer gate was re-run as the persist step's producer and answered red on the corpus pin (the uncommitted rows' +2 unaccounted) — a `REVIEW-FAIL` writes no GATE-RAN pass mark and claims no currency (the 859 R4/D26 precedent); the fold's producer run is the next gate run. Gate receipt on disk: verdict fail, 17 passed / 1 failed / 2 skipped (the corpus pin leg), manifest 55a4e88bb3943d1aaefbbb8a722dcae87592e38054ceb760b571d293bb9aa7c9.
- **V9** — `packages/agentic-workflow/test/workflow-status-sensor.test.mjs:1291-1324` · reviewer review-change · HEAD `e0c3bfdd37d0c3f21717d015fa195ce5f9ecc453` · recheck direct read against the shipped seam contract (the F36 comment defines direction 1 as "the foreign bytes land on the real stdout untouched", test:1296-1297; the assertions at :1321-1324 observe only capture-absence + strict parse; `bin/agentic-workflow.mjs:772-775`'s guard routes in-window writes to the sink and out-window writes to real stdout, so a capture-model change that swallows foreign writes entirely passes F36 while violating the pinned rule's real-stdout clause) · confirmed
- **V10** — `docs/workflow/TEST_ECONOMY.md:76-86` · reviewer review-change · HEAD `e0c3bfdd37d0c3f21717d015fa195ce5f9ecc453` · recheck direct read (the seam-rule restatement cites issue #1029 + commit 7eb737dec and never names its owner surface; AGENTS.md IR11) · confirmed
- **F3-ref** — refuted (reported with counter-evidence, never persisted): the perf pass's P3/AC6 finding — the Log's own `Gate repairs named` paragraph records "observed 5.03–5.09 s kills, zero assertion failures, full-file runs green" plus the #807 correction (bac99cbfd) sanction; the measurement is cited, the widen is measured, not taste.
- **F4-ref** — refuted: the verify pass's E-a reading that F36 "pins BOTH directions" per AC2 — AC2's directions are capture-absence + strict-parse JSON and the case asserts both; the defect F1 records is against the *comment's* wider two-direction claim (real-stdout untouched), not AC2's pair.
- **F1** — 2026-12-18, folded · fold 8b3539b79 in `packages/agentic-workflow/test/workflow-status-sensor.test.mjs` — the F36 case now asserts both directions the rule states: capture-absence stays, and a pre-seam `process.stdout.write` wrapper observes the guard's `originalOut` path, so the case asserts the foreign write reached the real stdout inside the window (red against a capture-everything guard, green at the shipped guard; `bun test -t "F36"` exits 0).
- **F2** — 2026-12-18, folded (owner-ordered) · fold 8b3539b79 in `docs/workflow/TEST_ECONOMY.md` — the seam-rule restatement names its owner: `packages/agentic-workflow/README.md` § The in-process seam's isolation rule (IR11).

- **R4 (review run, cycle 2 of 2 — the delta re-review the fold owes)** — 2026-12-18, review-change delta over `e0c3bfdd3..2be511d2a` (the fold delta only; the axes re-scoped to `review-code` + `review-verify` per the delta's surface, the budget cap respected). Verification red-first: the swallowed-guard check fails the new direction-1 assertion (1 fail observed, guard restored byte-identical), and the shipped guard reads green — `bun test -t "F36"` exit 0, the three seam suites 267/267 after the fold, F36 restored in `finally` on failure paths. F2's owner pointer satisfies IR11; `corpus-delta-check` PASS at the fold head; the unit doc's folded rows carry the fold commit `8b3539b79`. No new material finding — cycle-2 verdict `REVIEW-VERDICT: PASS`.

  ```
  REVIEW-VERDICT: PASS
  - Findings: 0 material, 1 report-note
  - Evidence reproduced: yes
  - AC integrity: unchanged from triage
  ```

  Report-note: the receipts on disk (gate + review) bind `e0c3bfdd3`; both re-emit at the final head below.
- **G3** — 2026-12-18, the fold's producer run: `gate-receipt run` re-run as the fold's producer (the fold's gate evidence, the 859 R4/D26 ordering); `bun scripts/local-gate.mjs --skip-network --jobs auto` · exit 0 · `local-gate: PASS — 16 step(s)` at `2be511d2a`.
- **E10** — 2026-12-18, receipts re-emitted at the final head `2be511d2a…`: `review-receipt emit --pr 1048 --head 2be511d2a --scope-base main` → current (see the baton's `Review:` line); `review-receipt verify --pr 1048` · `current: true`, `status: current` — the receipt stage closes at the head that carries the fold.
- **V11** — F1 signed closed (recheck at `2be511d2a`: the assertion set reads capture-absence + strict-parse + real-stdout-reached, the three clauses the seam contract's rule states; `bun test -t "F36"` exit 0) · confirmed.
- **V12** — F2 signed closed (recheck at `2be511d2a`: `docs/workflow/TEST_ECONOMY.md:76` names `packages/agentic-workflow/README.md` § The in-process seam's isolation rule; IR11 satisfied) · confirmed.
- **R5 (review run — the receipt-refresh cycle at the final head)** — 2026-12-18, review-change full pass (isolated topology, tier `high`) over `cc55fc3a2..c5ed42183`; the delta since the last reviewed head triggered the width escalation (5 files outside the fold batch's cited set: SPEC Log rows, 3 journal fragments, the corpus budgets row). The four applicable axes ran in isolated context-clean finder sessions per the `review-topology@1` receipt (`mode: isolated`); `review-design`/`review-a11y`/`review-brand`/`review-seo` skipped (no UI, no web surface, no product copy). Both folded rows re-verified present at the head (V11/V12 re-checks below); every finder candidate's premise was verified against the reviewed bytes and the material ones refuted with counter-evidence (see the report's refuted rows) — the two survivors are `workflow`-class prose-accuracy items routed as report-notes, never persisted (the writer refuses `workflow · blocking`: `workflow-cannot-block`). No fix-now row — clean table, verdict `REVIEW-PASS`. The producer gate ran as this append's producer (gate-producer@1); the forge head moved once mid-review (satellite commit c5ed42183 landed the journal fragment that was untracked at freeze — journal-only, re-frozen and re-reviewed at the new head per the fresh-review rule).
- **GATE-RAN** — 2026-12-18, `gate-receipt run` (the producer for R5's append; local-gate 20/20 · exit 0 · pass at c5ed42183, manifest `5313d8e521bf8b930f703c7cacda94dbee42d3394121382f5715f1647704e6d4`, 558s wall advisory report-only). Receipt on disk: `.agentic-workflow/gate/gate-receipt.json`.
- **V13** — cycle-2 folded rows re-verified present at `c5ed42183` (V11's F36 assertion set at `workflow-status-sensor.test.mjs:1292-1344`: capture-absence + strict-parse + real-stdout-reached, wrapper restored in `finally`; V12's owner pointer at `TEST_ECONOMY.md:76`; `bun test -t "F36"` exit 0, `scaffold-contract authoring` ACCEPTANCE MATCH re-derived) · confirmed.

## Next

F1 + F2 folded at `8b3539b79`; re-run `/review-change` on the changed HEAD (cycle 2 of 2 — a clean table earns the SHA-bound `review-change:pass` receipt) → `/audit-pr`; settle the Fixes row to `done · [#1048](url)` at merge (P5, the roadmap writer).

## References

- Issue [#1029](https://github.com/gtrabanco/agentic-workflow/issues/1029)
- Issue [#1008](https://github.com/gtrabanco/agentic-workflow/issues/1008) — the seam's owner (R3), closed; the depth-provenance receipt
- Issue [#1011](https://github.com/gtrabanco/agentic-workflow/issues/1011) — the AOT binary rewrite; the supersession fact this unit reconciles (PE-006) and the subset deletion this unit inherits (PE-003)
- PR [#1025](https://github.com/gtrabanco/agentic-workflow/pull/1025) — the carrier (d155b9ee6) that landed the guard unshielded
- `docs/workflow/TEST_ECONOMY.md` — the test economy's seam section (the prose surface P2 updates)
- `docs/pre-spec/2026-12-18-1029-runner-in-process-seam-stdout-capture.md` — the pre-spec (ELICITATION CHECK PASS, 5 rows, 0 questions)

## Branch

`fix/1029-in-process-seam-stdout`

## Depends on

none

## Regression scope

| Scenario | Verification |
|---|---|
| the seam's own boundary assertions stay byte-identical to a spawned run | `bun test packages/agentic-workflow/test/cli.seam.test.mjs` exits 0 |
| the sensor suite (fixture teardown capability) keeps every existing assertion green | `bun test packages/agentic-workflow/test/workflow-status-sensor.test.mjs` exits 0 |
| the phase-lint suite's spawned-parity runtime sweep stays intact | `bun test packages/agentic-workflow/test/phase-lint.test.mjs` exits 0 |
| generated projection and the Fixes row stay consistent with the unit doc | `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` and `roadmap check docs/fix/1029-runner-in-process-seam-stdout-capture/SPEC.md` exit 0 |
| the changeset declaration satisfies the release-intent gate | `bun scripts/lint-changeset.mjs .changeset/1029-runner-in-process-seam-stdout-capture.md` exits 0 |
| the doc-sync suite stays green after the four prose anchors change | `bun test packages/agentic-workflow/test/cli.docs-sync.test.mjs` exits 0 |
