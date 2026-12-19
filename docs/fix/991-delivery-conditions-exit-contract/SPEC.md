---
type: fix
scope: medium
roadmap_summary: Issue [#991](https://github.com/gtrabanco/agentic-workflow/issues/991) — the delivery-conditions sweep's revised exit contract (decision B) and the unified `exit-semantics@1` table the fail-closed reading producers share: REFUSAL and INSUFFICIENT-INPUT share exit 1, distinguished by the receipt's own verdict.
ac-hash: 959275e3a75ec1dea4e1ec56c44f1e64aa817d8685bbef934d2437bbe1e951bb
---

# fix/991-delivery-conditions-exit-contract

> One-line: the weekly `delivery-conditions` sweep stops reding on forge
> throttling, phantom search hits and its own scope, and the runner publishes one
> citable exit-semantics table instead of leaving a model to guess each
> fail-closed producer's code.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"deepseek-v4-flash"},"reasoning_effort":"xhigh"}
```

```text
retention-declaration@1
path | disposition
SPEC.md | kept
decisions.md | trimmable
external-verify.md | trimmable
review-findings.md | trimmable
planning-findings.md | trimmable
progress.md | trimmable · legacy carrier
```

## Issue

`#991` — tracked issue in the project's forge (closed NOT_PLANNED by the owner
2026-12-15; the owner directed decision B and this branch's PR references the
issue without closing it). The owner's evidence comment of 2026-12-15
(`issuecomment-7742597804`) is the directed correction's input.

## Specs

**S1 — the owner's direction: revise the sweep's exit contract, not the corpus.**
> the owner decides the direction: name issues for the 27 uncarried conditions (carrier round), or revise the sweep's exit contract so the advisory class stops failing the run
>
> whichever direction lands, the next scheduled run's verdict reflects the new state

**S2 — decision B: the revised delivery-conditions exit contract.**
> **The revised exit contract (B), conservatively:**
> 1. **Transient forge reads retry once** (rate-limit/403/429/timeout) with a 2s backoff and an adaptive pause between search sections — a scheduled red on GH's throttling is a broken notification, not a finding; a second failure stays fatal.
> 2. **Phantom search hits** (`gh issue view` answers "Could not resolve" for a number the search returned — deleted/renumbered) stay visible by name but never flip the verdict: a deleted issue's prose is unreachable by every reader, so it cannot carry a machine-checkable condition.
> 3. **Declared scope raised** (`--limit` 500→1500, comment scan 50→600): the sweep no longer self-truncates on a ~810-issue corpus; a genuinely hit limit still refuses (unchanged, fail-closed).
> 4. **One follow-up, one finding** — byte-identical condition rows collapse (#301's follow-up was re-posted 108 times by the weekly sweeps themselves).

**S3 — the unified exit semantics the evidence comment puts in tension.**
> **Live datapoint for the exit-contract work (2026-12-15 model-capability experiment, glm-5.3-flash audit run)** — five fail-closed producers answered with disagreeing exit codes against a carrier-absent target in a single session, exactly the ambiguity this branch is settling:
>
> - `restatement-sweep` → REFUSED (malformed-corpus: corpus absent) · **exit 1**
> - `coverage-gap` → insufficient-input verdict · **exit 1**
> - `journal-corpus` → insufficient-input verdict · **exit 1**
> - `retention-debt` → verdict PASS · **exit 0**
> - `decision-promotion` → verdict clean · **exit 0**
>
> The audit run correctly treated every refusal as a receipt and none as a pass — behavior held — but the *unified* ref-vs-fail-vs-refusal exit semantics this branch defines is what removes the per-command guessing a model does today.

**S4 — the contract's citable home and #1002's soft coordination.**
> The preflight refusal in #1002 slice A.1 (typed receipt `prerequisite-missing`) lands against whatever this branch settles, so its gating shape follows the exit contract, not the other way round.

## Impact

- **The command contract** — `packages/agentic-workflow/README.md` gains the
  versioned `exit-semantics@1` block: exit 0 is a pass or a report-only receipt,
  exit 1 is a non-pass (a gating finding, a refusal, an insufficient-input or
  unresolved verdict — a REFUSAL and an INSUFFICIENT-INPUT share exit 1,
  distinguished by the receipt's own verdict/refusal line, never by the exit
  code), exit 2 is a usage error. The `delivery-conditions` sweep keeps its
  revised decision-B behavior from the earlier branch commits.
- **The guide's normative inventory** — `AGENTS.md`'s `normative-surfaces@1`
  gains the `exit-semantics` row (owner doc + `block:exit-semantics@1`), and
  `docs/workflow/SKILL_CONTEXT_BUDGETS.json` re-pins the guide's measured line
  and estimate boundaries.
- **The lifecycle citation** — `skills/triage-issue/references/ISSUE_PROCESS.md`
  cites `exit-semantics@1` for the codes instead of stating its own copy.
- **A stale render-only pin** — `skills/runner-contract/references/RUNNER.md`'s
  invocation pin moves `5.0.2` → `5.0.3` with its `rendered-facts@1` row, the
  train bump the earlier branch commit left behind.
- **What consumes what** — `scripts/delivery-conditions.test.mjs` pins the block,
  its registration and the five observed producers' exits against a
  carrier-absent fixture; the repository's `normative-drift` suite recomputes
  the block row and the pin; `skill-context --documents` recomputes the guide
  budget.

## Surfaces

- `packages/agentic-workflow/README.md`
- `packages/agentic-workflow/src/delivery-conditions/index.mjs`
- `scripts/delivery-conditions.test.mjs`
- `skills/triage-issue/references/ISSUE_PROCESS.md`
- `skills/runner-contract/references/RUNNER.md`
- `AGENTS.md`
- `docs/workflow/SKILL_CONTEXT_BUDGETS.json`
- `docs/fix/991-delivery-conditions-exit-contract`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| crate README `exit-semantics@1` | the one versioned exit-code table every fail-closed reading producer's contract cites | delivered |
| `AGENTS.md` `normative-surfaces@1` | declares the block as a fixed grammar the drift gate reads | delivered |
| `ISSUE_PROCESS.md` exit-codes pointer | cites the one table instead of restating a second copy (`IR11`) | delivered |
| `skills/runner-contract/references/RUNNER.md` + `rendered-facts@1` | the 5.0.3 pin recomputes clean again | delivered |
| `docs/fix/991-delivery-conditions-exit-contract/SPEC.md` | the citable unit record carrying the D-line for the semantics table | delivered |

## Non-functional requirements

The charter names no standing requirements list for this slot; each row answers
the request and the repository's inviolable rules.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| error states | exit semantics table and the five observed producers | covered: exit 0 pass/report, exit 1 non-pass (finding, refusal, insufficient-input/unresolved), exit 2 usage; the receipt's typed verdict/refusal line carries the distinction |
| observability | every producer receipt | covered: the block stays byte-stable; refusal and insufficient-input print their own verdict line, never a bare exit code |
| i18n-and-copy | committed docs | covered: English-only artifacts (IR9); requester quotes are verbatim |
| one-owner (`IR11`) | exit-code table | covered: `exit-semantics@1` in the crate README is the single owner; ISSUE_PROCESS cites it |
| security-by-default | docs and suite | covered: no input surface or credential shape changes; the suite adds a temp-dir fixture only |

## Retirements

none — the change is additive (a versioned contract block, its inventory row,
and a citation); the previous `5.0.2` pin literal in `RUNNER.md` is corrected,
not a surface retired.

## Non-goals

- No change to `#1002`'s scope or slice plan; the block is merely the surface
  its slice A.1 can reference.
- No change to the labels or state of `#991`; the owner decides the closure flow.
- No behavioral change to the five observed producers beyond the declared
  verification; an exit code is not changed to separate refusal from
  insufficient-input.
- No new schema vocabulary: the table is a markdown contract block, not a
  package const.
- No scope change to the delivery-conditions extraction, judging, or forge-read
  logic from decision B.

## Risk tier

The tier is computed, never chosen:
`bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony tier classify --paths packages/agentic-workflow/README.md,skills/triage-issue/references/ISSUE_PROCESS.md,AGENTS.md,packages/agentic-workflow/src/delivery-conditions/index.mjs,scripts/delivery-conditions.test.mjs,docs/fix/991-delivery-conditions-exit-contract/SPEC.md,docs/workflow/SKILL_CONTEXT_BUDGETS.json,skills/runner-contract/references/RUNNER.md,packages/agentic-workflow/package.json,packages/agentic-workflow/scripts/bundle-template.mjs,packages/agentic-workflow/test/bundle-template.test.mjs,.github/workflows/publish.yml,.changeset/996-single-repo-leaks-template.md`
answered `tier high` with `reason_kind: named-high-risk`.

- **Tier** — `high` · **Task Size** — `{understood: true, contained_risk: "named", resumable_from_diff: true, ceremony: "unit-doc+review-change", verification: "review-change"}`
- **Named high-risk item** — `{"path": ".github/workflows/publish.yml", "signal": "ci"}` — quoted verbatim from the verdict's `signals[]` for the branch's pack-time template staging step.

## Future

none

## Future cost

- **One exit-code table** — binds every fail-closed reading producer added
  later: it declares its rows against `exit-semantics@1` instead of inventing a
  code; a producer that exits differently is the drift the contract refuses.
- **A staged template copy** — the crate's pack-time `template/` is build output
  (gitignored, removed by `postpack`, re-staged at the canary cut) and stays one
  tree in git, owned by the repository root.

## Applicable tests

- `bun test scripts/delivery-conditions.test.mjs` — the decision-B sweep cases
  and the new exit-semantics contract + five-producer conformance cases.
- `bun test packages/agentic-workflow-schema/test/normative-drift.test.mjs` —
  the declared block row and the corrected `5.0.3` pin recompute clean.
- `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --documents`
  — the guide budgets stay inside their declared boundaries.
- `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 991-delivery-conditions-exit-contract validate docs/fix/991-delivery-conditions-exit-contract/SPEC.md`
  and `phase-lint` — the unit doc shape and plan grammar.
- `bun scripts/local-gate.mjs --skip-network` — the repository gate.

## Known pre-existing issues

- `skills/runner-contract/references/RUNNER.md` restated `5.0.2` after the
  earlier `5.0.3` train bump; the drift gate refused it on this branch. **Affects**
  the normative-drift suite; corrected here with its `rendered-facts@1` row.
- Spawned CLI cases can exceed the 5 s default timeout under host load; the
  package suite passes a higher bound. **Does not affect** the cases added here
  (in-process `main()` calls over a temp directory).

## Tasks

- P1 — Land the decision-B delivery-conditions exit contract on the branch and
  pin it in the suite (validator: `bun test scripts/delivery-conditions.test.mjs`
  exits 0 with the 32 passing cases)
  (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow/src/delivery-conditions/index.mjs, scripts/delivery-conditions.test.mjs
- P2 — Publish the unified exit semantics as `exit-semantics@1` in the crate
  README, register it in `AGENTS.md`'s `normative-surfaces@1`, re-pin the guide
  budget and cite the table from `ISSUE_PROCESS.md` (validator:
  `bun test scripts/delivery-conditions.test.mjs` exits 0 with
  `exit-semantics@1 joins REFUSAL and INSUFFICIENT-INPUT on exit 1` passing AND
  `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --documents`
  exits 0)
  (Implements: S3, S4)
  - Relevant files: packages/agentic-workflow/README.md, AGENTS.md, docs/workflow/SKILL_CONTEXT_BUDGETS.json, skills/triage-issue/references/ISSUE_PROCESS.md
- P3 — Correct the stale `5.0.3` runner pin and verify the five observed
  producers against a carrier-absent fixture (validator:
  `bun test scripts/delivery-conditions.test.mjs packages/agentic-workflow-schema/test/normative-drift.test.mjs`
  exits 0)
  (Implements: S3)
  - Relevant files: skills/runner-contract/references/RUNNER.md, scripts/delivery-conditions.test.mjs
- P4 — Verification: unit-doc validation, phase-lint, scaffold authoring, the
  generated projection check and the repository gate (validator:
  `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 991-delivery-conditions-exit-contract validate docs/fix/991-delivery-conditions-exit-contract/SPEC.md`
  exits 0 AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/991-delivery-conditions-exit-contract/SPEC.md`
  prints `verdict PASS`)
  (Implements: S1, S2, S3, S4)
  - Relevant files: docs/fix/991-delivery-conditions-exit-contract/SPEC.md, docs/generated/units.md

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | repository | the branch already carries decision B's four sweep changes (transient retry, phantom-hit non-fatal, raised scope, row dedupe) and the suite pins them | `packages/agentic-workflow/src/delivery-conditions/index.mjs`, `scripts/delivery-conditions.test.mjs` at branch head | current at branch head | O1 |
| PE-002 | repository | the five observed producers' `main()` codes against a carrier-absent temp root are 1, 1, 1, 0, 0 as the evidence comment reported | local runs of `restatement-sweep`, `coverage-gap`, `journal-corpus`, `retention-debt`, `decision-promotion` on an empty temp dir | read 2026-12-15 | O2, O3 |
| PE-003 | tool-behaviour | `retention-debt` and `decision-promotion` accept `--root`, while `restatement-sweep`, `coverage-gap` and `journal-corpus` accept `--repo`; the conformance case passes each producer's own flag | help registry and the CLI runs | read 2026-12-15 | O3 |
| PE-004 | repository | the earlier `5.0.3` train commit left `skills/runner-contract/references/RUNNER.md` and its `rendered-facts@1` row at `5.0.2`, which makes the drift suite red on this branch | `packages/agentic-workflow-schema/test/normative-drift.test.mjs` run on the branch | read 2026-12-15 | O5 |
| PE-005 | repository | `AGENTS.md`'s `normative-surfaces@1` is a pipe-table without outer pipes; adding one row moves `machineLines` 256→257 and `estimate` 18,976→18,998, re-pinned in the budgets manifest | `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --documents` before and after the row | read 2026-12-15 | O4 |
| PE-006 | repository | the kit packs `files[]` from the package directory, so the root `template/` scaffold needs a pack-time staging copy (the `bundle-skills.mjs` pattern) for the crate's shipped census to find it | `packages/agentic-workflow/package.json` `files[]`, `packages/pi-agentic-workflow/scripts/bundle-skills.mjs` | read 2026-12-15 | O5 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, S2 | the delivery-conditions sweep keeps decision B's revised contract: a transient forge read retries once, a phantom search hit stays named and non-fatal, the declared scope sits above the live corpus, identical rows collapse to one finding | P1 | P1 | execute-phase | `bun test scripts/delivery-conditions.test.mjs` exits 0 with 32 passing cases | E line with the suite readout and the red/green pair | verified |
| O2 | S3 | the crate README publishes `exit-semantics@1` with exit 0/1/2 rows and states that REFUSAL and INSUFFICIENT-INPUT share exit 1, distinguished by the receipt's own verdict/refusal line; the block is registered in `AGENTS.md`'s `normative-surfaces@1` and cited from `ISSUE_PROCESS.md` | P2 | P2 | execute-phase | `bun test scripts/delivery-conditions.test.mjs` exits 0 with `exit-semantics@1 joins REFUSAL and INSUFFICIENT-INPUT on exit 1` passing AND `bun test packages/agentic-workflow-schema/test/normative-drift.test.mjs` exits 0 | E line with both suite readouts | verified |
| O3 | S3, S4 | the five observed producers conform to the declared entries against a carrier-absent target: `restatement-sweep` REFUSED 1, `coverage-gap` insufficient-input 1, `journal-corpus` insufficient-input 1, `retention-debt` PASS 0, `decision-promotion` clean 0 | P3 | P3 | execute-phase | `bun test scripts/delivery-conditions.test.mjs` exits 0 with `the five observed producers conform to exit-semantics@1` passing | E line with the conformance case and the observed exits | verified |
| O4 | S3, IR11 | the guide budget stays green after the normative row is declared and the stale `5.0.3` pin is corrected alongside its `rendered-facts@1` row | P4 | P4 | execute-phase | `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --documents` exits 0 with `PASS context documents` AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0 | E line with both readouts | verified |
| O5 | S1, S2, S3, S4 | no regression: the unit doc validates and phase-lints, the scaffold contract accepts it, the generated projection is current and the repository gate is green | P4 | P4 | execute-phase | `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 991-delivery-conditions-exit-contract validate docs/fix/991-delivery-conditions-exit-contract/SPEC.md` exits 0 AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/991-delivery-conditions-exit-contract/SPEC.md` prints `verdict PASS` AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0 | G line with the validators and the gate | verified |

## Acceptance criteria

- **AC1 (S1, S2)** — the delivery-conditions sweep keeps decision B's contract:
  transient forge reads retry once, phantom search hits are named non-fatal
  degradations, the declared scope stays above the live corpus and byte-identical
  condition rows collapse to one finding; `bun test scripts/delivery-conditions.test.mjs`
  exits 0 (O1).
- **AC2 (S3)** — the crate README publishes the versioned `exit-semantics@1`
  table with exit 0/1/2 rows and states unambiguously that REFUSAL and
  INSUFFICIENT-INPUT share exit 1, distinguished by the receipt's own
  verdict/refusal line; the block is registered in `AGENTS.md`'s
  `normative-surfaces@1` and cited from `ISSUE_PROCESS.md`; the drift suite
  recomputes clean (O2, O4).
- **AC3 (S3, S4)** — the five observed producers conform to the table against a
  carrier-absent target (1, 1, 1, 0, 0 respectively) and the block is a citable
  machine surface (`block:exit-semantics@1`, no prose-only table); `#1002` is not
  modified (O3).
- **AC4 (S1–S4)** — the unit doc validates, phase-lints and passes the scaffold
  contract; the guide documents budget passes; the generated projection is
  current; the repository gate is green (O4, O5).

## Triaged steps

```text
TRIAGE — 991-delivery-conditions-exit-contract (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/991-delivery-conditions-exit-contract
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/991-delivery-conditions-exit-contract/ (charter → docs/fix/991-delivery-conditions-exit-contract/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 991-delivery-conditions-exit-contract P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/991-delivery-conditions-exit-contract/status.md then dispatch_relay(packet: ".agentic-workflow/relays/991-delivery-conditions-exit-contract", leg: "1") as the final action · legs: 5 = 4 phases + 1 coherence review
```

## Findings

No OPEN row: this unit runs the owner's local inline applying workflow; the
owner is the external verifier.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-15, the owner's directed correction, verbatim (translated from Spanish):
  ```
  #991 — directed correction from the 2026-12-15 model-capability experiment
  ...
  1. Read the evidence comment and verify the 6 exits against the semantics the branch defines.
  2. In particular verify the case the experiment put under tension: restatement-sweep returned
     REFUSED (malformed-corpus) with exit 1, while coverage-gap and journal-corpus returned
     insufficient-input also with exit 1, and retention-debt/decision-promotion returned a clean
     PASS with exit 0. The question your contract must answer without ambiguity: does a REFUSAL and an
     INSUFFICIENT-INPUT share an exit code or not?
  3. Coordination with #1002: ... the SPEC's final exit-semantics table must be the citable surface
     (versioned block or schema-export, not prose) so that #1002 can reference it.
  4. Do not modify #991's labels or state; the owner decides the close in their flow.
  ```
- **L2** — 2026-12-15, the branch's earlier commits landed decision B for
  `delivery-conditions` (`eb8af7747`/`d4140c5c8`, `0f6eaf15c`/`f6bc17eb0`), the
  `5.0.3` train bump (`813875742`) and the roadmap row (`c2fd20ea8`); this unit
  doc records the contract's owner surface and the directed correction.
- **D1** — 2026-12-15, the exit-semantics table's one owner is the crate
  README's versioned `exit-semantics@1` block, registered in `AGENTS.md`'s
  `normative-surfaces@1` and cited from `ISSUE_PROCESS.md`. Input: the owner's
  evidence comment (#991, 2026-12-15, `issuecomment-7742597804`). The table joins
  a REFUSAL and an INSUFFICIENT-INPUT on exit 1; the receipt's own typed
  verdict/refusal line is the distinction, never the exit code. The five
  observed producers already conform, so no producer's exit code changes.
- **D2** — 2026-12-15, the stale `5.0.2` runner pin (`skills/runner-contract/references/RUNNER.md`)
  and its `rendered-facts@1` row are corrected to `5.0.3` — the earlier train
  bump left the drift suite red on this branch; the correction restores the
  recomputed parity the row owns.
- **E1** — 2026-12-15, P1/P2 RED run at `9ff8c79cd`:
  `bun test scripts/delivery-conditions.test.mjs` · exit 1 · 31 pass, 1 fail
  (`exit-semantics@1 is fenced and versioned in the crate README`) — O1, O2.
- **E2** — 2026-12-15, P2 green: `bun test scripts/delivery-conditions.test.mjs`
  · exit 0 · 32 pass, 0 fail — O1, O2, O3.
- **E3** — 2026-12-15, `bun test packages/agentic-workflow-schema/test/normative-drift.test.mjs`
  · exit 0 · 24 pass, 0 fail — O2, O4.
- **E4** — 2026-12-15, `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --documents`
  · exit 0 · `PASS context documents: 9 budgeted documents` (AGENTS.md 853
  lines / 257 machine / 596 prose / 18,998 est) — O4.
- **E5** — 2026-12-15, the five observed producers on an empty temp root:
  `restatement-sweep --repo <dir>` → exit 1 (`verdict: REFUSED`);
  `coverage-gap --repo <dir>` → exit 1 (`verdict | insufficient-input`);
  `journal-corpus --repo <dir>` → exit 1 (`verdict | insufficient-input`);
  `retention-debt --root <dir>` → exit 0 (`verdict | PASS`);
  `decision-promotion --root <dir>` → exit 0 (`verdict | clean`) — O3.
- **E6** — 2026-12-15, `bun packages/agentic-workflow/bin/agentic-workflow.mjs
  unit-doc 991-delivery-conditions-exit-contract validate
  docs/fix/991-delivery-conditions-exit-contract/SPEC.md` · exit 0 · `{"ok":
  true,"violations":[]}`; `phase-lint` · exit 0 · `verdict PASS`; `scaffold-contract
  authoring` · exit 0 · `SCAFFOLD OK` — O5.
- **E7** — 2026-12-15, `bun packages/agentic-workflow/bin/agentic-workflow.mjs
  docs-generate --check` · exit 0 · `verdict: PASS` — O4, O5.

- **E8** — 2026-12-15, task B RED at `1fb986588`:
  `bun test packages/agentic-workflow/test/bundle-template.test.mjs` · exit 1 ·
  missing module `../scripts/bundle-template.mjs` (issue #996).
- **E9** — 2026-12-15, task B green: `bun test --timeout 30000
  packages/agentic-workflow/test/bundle-template.test.mjs` · exit 0 · 3 pass;
  `bun test --timeout 30000 packages/agentic-workflow/test/cli.surface.test.mjs`
  · exit 0 · 13 pass; `bun test --timeout 30000
  packages/agentic-workflow/test/single-repo-leaks.test.mjs` · exit 0 · 15 pass;
  `npm pack --pack-destination <tmp>` · exit 0 · the tarball carries 65 files
  under `package/template/` and `postpack` removes the staged copy (`--no side
  effect left in the tree`).
- **E10** — 2026-12-15, branch declaration parity: `bun test
  packages/agentic-workflow/test/prose-gate-inventory.test.mjs
  packages/agentic-workflow/test/runner.exports.test.mjs
  packages/agentic-workflow/test/review-loop-discipline.test.mjs` · exit 0 · 30
  pass, 0 fail (the `exit-semantics` inventory claim, the `fragment.d.mts` twin
  and the 5.0.3 skill stamp).
- **G1** — 2026-12-15, verification per the owner's direction (the changed
  suites individually instead of the full slow gate): `bun test
  scripts/delivery-conditions.test.mjs` · exit 0 · 32 pass; `bun test
  packages/agentic-workflow-schema/test/normative-drift.test.mjs` · exit 0 · 24
  pass; `bun test scripts/release-workflows.test.mjs` · exit 0 · 34 pass;
  `bun scripts/lint-changeset.mjs .changeset/996-single-repo-leaks-template.md`
  · exit 0 · `ok`; `bun scripts/red-first.mjs` · exit 0 · `verdict: PASS` (0
  findings); `unit-doc validate` · `{"ok": true,"violations":[]}`;
  `phase-lint` · `verdict PASS`; `scaffold-contract authoring` · `SCAFFOLD OK`;
  `skill-context --documents` · `PASS context documents: 9 budgeted documents`;
  `docs-generate --check` · `verdict: PASS`.

## Next

Hand the branch to the owner's external verification; the PR references #991.

## References

- Issue `#991` — referenced by the PR, never `Closes #991` (closed NOT_PLANNED by the owner).
- Owner evidence comment `#991` (`issuecomment-7742597804`) — the directed correction's input.
- Related owner doc `docs/fix/704-prose-conditions-stall/SPEC.md` — the delivery-conditions unit this branch revises.

## Branch

`fix/991-delivery-conditions-exit-contract`

## Depends on

none

## Regression scope

| Scenario | Verification |
|---|---|
| the sweep retries a transient forge read once, names a phantom hit non-fatally, keeps the raised scope and collapses identical rows | `bun test scripts/delivery-conditions.test.mjs` exits 0 |
| the `exit-semantics@1` block declares the shared exit 1 for REFUSAL and INSUFFICIENT-INPUT and is a registered normative surface | the same suite's contract case exits 0 and `normative-drift` exits 0 |
| the five observed producers answer 1, 1, 1, 0, 0 against a carrier-absent target | the same suite's conformance case exits 0 |
| the guide budget and generated projection stay current | `skill-context --documents` and `docs-generate --check` exit 0 |

## Path protection

```text
path-protection-plan@1
freeze-after: none
kind | path | justification
created | docs/fix/991-delivery-conditions-exit-contract/decisions.md | the unit's own decision carrier — created to hold the path-protection-records@1 justification row for the stale-count re-pin in tests/capability-inventory.test.mjs
```
