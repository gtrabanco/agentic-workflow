---
type: feature
scope: small
ac-hash: 6e6c86d8af276fe700297a393501c8a1ca49b3a8e8788cf7273736dfebe749a2
roadmap_summary: the coverage measurement follows the diff (one-surface diff → one live surface + baseline citation; multi-surface → full tree), the 14 in-process seam twins share one helper with zero case-count change, and `test-obligation-tags --estate` gains the `happy-path-only` standard.
---

# 1169 — test-budget progressive coverage seam

> One-line: three stopper levers against the merged #1040 state — per-path coverage measurement on push, the shared in-process seam harness for the 14 twins, and the `happy-path-only` estate standard.

<!-- The fenced block below is the document provenance stamp. Owner:
     packages/agentic-workflow-schema/src/doc-provenance.ts (doc-provenance@1).
     Written at creation; a re-cut re-stamps via runner unit-doc; never
     hand-edited. -->

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"z.ai/glm-5.3-flash","version":"unlimited:z.ai/glm-5.3-flash"},"reasoning_effort":"max"}
```

## Objective

Shrink the three structural test-estate costs the merged #1040 state still pays on every push (issue #1169, `scope: small`, three levers, one unit):

1. **The coverage measurement follows the diff.** A push whose diff paths resolve to exactly one package surface runs the coverage clamp over that surface with the four untouched surfaces cited from the last `scripts/coverage-baseline.json` record, named in the receipt; a multi-surface diff falls back to today's full-tree measurement. The full-tree measurement keeps its release/campaign role.
2. **One shared in-process seam helper.** The 14 `*-inprocess.test.ts` suites (the #1040 coverage campaign's D20 twins) import one helper under `packages/agentic-workflow/test/` owning the stdout/stderr swap-restore + captured-envelope contract, with every suite's case-count and assertions unchanged (`IR3`).
3. **The `happy-path-only` estate standard.** `test-obligation-tags --estate` fires it for a suite protecting a real executable surface whose declared obligations carry only `contract`, proving the suite exercises no refusal path of a module with a live failure surface. Verdict rule identical to `obligation-duplicate`: a measurement, never an auto-deletion — each fired suite is read and adjudicated (the same `adjudications.md` flow).

## Specs

Requirements cut from the issue's own words (`--from-issue #1169`; each `S#` quotes it verbatim).

**S1 — Per-path coverage diet on push.**
> A push whose diff paths resolve to exactly one package (via `runner test-impact`'s existing path classification — the same four-source union the per-unit test set already uses) runs `test-budget --check --paths <that package>` and reuses the last `scripts/coverage-baseline.json` record for the four untouched surfaces.

**S2 — Multi-surface diffs fall back; the baseline citation is visible.**
> A diff that touches multiple surfaces falls back to today's full-tree measurement (fail-closed unchanged); the receipt names which surfaces were measured fresh vs cited from the baseline record. Red-first ground: a multi-surface diff must still answer the full measurement; a single-surface diff must NOT silently skip the other floors (the baseline citation is visible in the receipt, not silent).

**S3 — Release/campaign cadence keeps the full tree; the gate step moves.**
> The full-tree measurement keeps its role unchanged — the release-cut's `--check` and the campaign cadence already use it — but moves from gate-step to release/campaign cadence, so the declared wall shrinks proportional with the diff instead of being tree-shaped.

**S4 — The shared in-process seam helper.**
> One shared helper module under `test/` owning the swap/restore + captured-envelope contract; the 14 suites import it and keep their assertions byte-identical. No assertion touched (IR3), no ground needing one — the divergence the twins carry is the harness itself, not the behavior.

**S5 — The seam's LOC delta is measured.**
> Cost: small; measurable in one `test-budget --trend` row before/after.

**S6 — The `happy-path-only` standard fires on a defined shape.**
> `test-obligation-tags --estate` gains one standard — `happy-path-only` — firing when a suite protecting an executable module declares only `contract` obligations and its module carries a defined failure surface (refusal / non-zero exit / refusal vocabulary) but no `failure-path` case.

**S7 — Adjudication, never auto-deletion.**
> Verdict rule identical to `obligation-duplicate`: a finding, never an auto-deletion — each fired suite is read and adjudicated (the same `adjudications.md` flow), a closure either folds a named failure-path case into the suite, deletes it against `obligation-unheld`, or records why the happy-only slice is the whole of the behavior (e.g. `docs-parity`, `vendor-neutral` — genuinely contract-only surfaces sever it).

**S8 — The three observable acceptances.**
> 1. A single-package-diff push runs the diet measurement over one surface with the baseline citation named in the receipt; a five-surface diff degrades to the full measurement; `scripts/pre-push-budget.json`'s wall row re-pinned to the measured delta. 2. One `test/` seam helper; all 14 in-process suites import it; their case counts change by **0**; the trend row shows the LOC delta. 3. A fixture suite (in a scratch fixture, not the real tree) demonstrates a `happy-path-only` firing; one real all-happy suite is adjudicated end-to-end via `adjudications.md`.

**S9 — No concurrent editors; the levers land on the merged state.**
> #1040 is merged (the levers land on the merged state), and no open issue edits `test-budget`, `local-gate.ts` or the estate standards concurrently (#1162's lint and standing-red are different files; both folds stay `Related` prose).

## Impact

What consumes this unit's deliverables:

- The local gate's `test-economy-diet` step (`scripts/local-gate.ts:359-413,644,944,1834-1838`) consumes lever 1: single-surface diffs now measure one surface plus the baseline citation; the full-gate-only step's declared wall in `scripts/pre-push-budget.json` re-pins.
- The 14 `*-inprocess.test.ts` suites consume lever 2's helper; the root gate (which runs these suites as package suites) must stay green with a zero case-count delta.
- `test-obligation-tags --estate` consumes lever 3: one new fired-evidence value, its report rows, and the estate's `adjudications missing` accounting extend to it.
- `runner ceremony tier classify` (`packages/agentic-workflow/src/runner/risk-tiers.ts`) reads the changed gate step — its tier verdict names the unit's own ceremony, no consumer change.

What this unit consumes from others (unchanged): `runner test-impact`'s path classification (S1 resolves through it, read-only), `test-budget --check --paths` (exists, no flag change), `scripts/coverage-baseline.json`'s current row set, and the estate's existing `obligation-duplicate` verdict rules (lever 3 mirrors them).

What stops being true: the full-tree measurement no longer runs on every full-gate step; its measured wall stops appearing in `scripts/pre-push-budget.json`'s diet-step note verbatim (re-pinned to the measured per-path delta).

## Surfaces

- packages/agentic-workflow (the diet clamp, the seam helper, the estate detector, the 14 suites)
- local-gate (the gate step's measurement scope + the wall re-pin)
- schema (the closed vocabulary row the new standard's evidence value carries)

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `runner test-budget --check --paths <pkg>` | invoked read-only from the gate step with the diff's one-package scope; its printed `TEST BUDGET COVERAGE —` block gains the baseline citation rows | delivery |
| `runner test-impact` path classification | consumed read-only (`--base <rev>` resolution already returning encoded path classes); no widening, no re-implementation | delivery |
| `scripts/coverage-baseline.json` | read-only citation (the five surfaces' current rows re-published unchanged); no new record kind | delivery |
| `test-obligation-tags --estate` | one new evidence value in the fired set, report row, and the adjudications file format unchanged | delivery |
| the 14 `*-inprocess` suites | import the shared helper; no assertion, no case count change | delivery |
| `scripts/pre-push-budget.json` | the diet step's wall note re-pinned to the measured single-surface delta; the 480 s offline budget untouched | delivery |
| pi-web relay | the unit's own lane runs as relay legs per the seam answer (procedure, not a product surface this unit ships) | n/a |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| observability | the gate step's stderr carries the per-path scope decision (`one-surface`/`full-tree`) and the receipt names fresh vs cited surfaces | covered: the step's own printed rows are the record |
| fail-closed posture | a multi-surface diff answers the full measurement; a missing baseline row or a scope-resolution gap refuses, never shrinks silently | covered: S2's fail-closed unchanged clause |
| determinism | the same diff at the same head resolves the same scope | covered: the scope resolver is pure over `git diff --numstat` paths |

## Retirements

Nothing is removed. Strictly additive; the computed surface inventory (runner `residual-classify --inventory --base c245a9dbf`) carries:

- planned consumer for each added surface: the seam helper's consumers are the 14 suites (read at their own head); the happy-path-only evidence value's consumer is the estate report; the scope resolver's consumer is the gate step's diet measurement.

## Non-goals

- No change to coverage thresholds, exemption grounds, the ratio ladder, or the floor itself (unit 1040's law; S2's out-of-scope clause).
- No change to the fuga-detector's proposal posture (S6 of #1169; the separate slice stays separate).
- No per-suite deletion waves: lever 3's adjudication is read-first, per suite, never a bulk sweep (S7).
- No `test-budget` flag change of any published vocabulary value's meaning; `--paths` and `--trend` keep today's semantics.
- No envelope-field or GATE-REJECTION type addition: the coverage receipt's fields grow with the citation rows only (S8's receipt visibility rule is a row content change, not a vocabulary change).
- No engine change to how `runner test-impact` classifies paths (the four-source union is consumed as-is).

## Risk tier

Tier is computed, never chosen — `runner ceremony tier classify` on this unit's declared scope (2026-12-30 run recorded in `## Log` E1). The unit's executable surface is the gate-step measurement path, the seam helper, and the estate evidence value; prose carries the receipts.

- **Tier** — recorded at triage from the classifier's own output (`## Log` E1) · **Task Size** — understood, contained, resumable from diff
- **Named high-risk item** — none — the changed paths name no `HIGH_RISK_PATHS` signal (`auth`/`security`/`ci`/`publish`/`destructive`): the gate step reaches no secret surface, the seam helper touches no credential, the estate evidence value names no gate type

## Future

- open · 2026-12-30 — the release-cut's own cadence hook (`runner release` consuming the full-tree measurement as today) stays where it is; this unit only moves the gate step. Deferred: whether release's own cadence should also consume the per-surface citation rows (a release-cut's concern, not the gate's).

## Future cost

- The single-surface scope decision's four-source union must agree with `runner test-impact`'s: a future change to that classifier's classification keys is a cross-surface update, owed here (S1) — the scope resolver reads its published surface, never re-derives it.

## Applicable tests

- `packages/agentic-workflow/test/test-budget.test.ts` (the receipt's citation rows + `--check` scoping)
- `scripts/test-economy-diet`-adjacent tests: the gate step's own suite (`tests/local-gate.test.ts`) for the step table and env
- `packages/agentic-workflow/test/test-obligation-tags.test.ts` + `test-obligation-tags-inprocess.test.ts` (the new standard's evidence + report rows)
- The 14 `*-inprocess` suites themselves (they must green with the helper, zero case-count delta)

## Known pre-existing issues

- The estate's standing red at base (`adjudications missing: 9` — the `obligation-duplicate` and `cost-over-risk` rows still owed a ruling) — `does-not-affect`: this unit adjudicates only what it fired (the `happy-path-only` rows on suites this unit's fixtures prove); the pre-existing rows are the owner's standing queue.
- `scripts/catalog.test.mjs` mutates the tracked `scripts/catalog.json` under parallel suite runs (recorded memory, PR #334) — `does-not-affect`: this unit runs no catalog-adjacent suite beyond the gate's own; the known test-isolation issue is a pre-existing root-suite discipline, tracked by the review rows that already name it.

## Acceptance criteria

- **AC1** — A single-surface diff runs the diet measurement over one surface with the baseline citation named in the receipt; a multi-surface diff answers the full measurement. Validator: the crate suite's new scope cases + the gate step's integration case; recorded in the unit doc's `## Log` `E` lines.
- **AC2** — One seam helper owns the swap/restore contract; all 14 suites import it; every suite's case count changes by 0. Validator: the crate's own 14-suite red→green run plus the count inventory (`rg -c 'test\(' packages/agentic-workflow/test/*-inprocess.test.ts` before/after, equal).
- **AC3** — The seam's test-LOC delta is one measured `test-budget --trend` row. Validator: the recorded before/after run pair in the unit doc's `## Log` `E` lines.
- **AC4** — A scratch-fixture suite (never the real tree) proves `happy-path-only` fires: one synthetic contract-only suite with a refusal-carrying module fires; its report row names the standard; the fixture tree returns exit 1 with the finding.
- **AC5** — One real all-happy suite from the merged estate is adjudicated end-to-end: read at its head, ruled in `docs/features/1169-test-budget-progressive-coverage-seam/adjudications.md` (or the unit's own scratch fixture file), verdict recorded, the estate's `adjudications missing` count drops by one for that row. Validator: the estate run's counted `adjudications missing` at base vs head.
- **AC6** — `scripts/pre-push-budget.json`'s wall note re-pins to the measured single-surface delta; the 480 s offline budget value untouched. Validator: the manifest's own difference row, recorded as an `E` line; the budget's `budgetSeconds` byte value unchanged.

## Tasks

- P1 — Schema first: the estate's new evidence vocabulary value `happy-path-only` + the receipt-citation fields it produces — red-first (validator: `bun test packages/agentic-workflow-schema/test/vocabularies.test.ts` prints `x pass / y fail` and exits 1 at the red-first commit, exits 0 at P1's green commit)
  (Implements: S6)
  - Relevant files: packages/agentic-workflow-schema/src/vocabularies.ts, packages/agentic-workflow-schema/test/vocabularies.test.ts
- P2 — The gate-step's scope resolver: single-surface diff resolution + baseline citation rows in the coverage receipt + the multi-surface fallback — red-first (validator: `bun test packages/agentic-workflow/test/test-budget.test.ts` prints `n pass / m fail` and exits 1 at the red-first commit, exits 0 at P2's green commit)
  (Implements: S1, S2, S3)
  - Relevant files: packages/agentic-workflow/src/test-budget/index.ts, packages/agentic-workflow/test/test-budget.test.ts, scripts/local-gate.ts
- P3 — The shared in-process seam helper + the 14 suites' imports (zero case-count delta) (validator: `for f in packages/agentic-workflow/test/*-inprocess.test.ts; do bun test $f; done` exits 0, and `rg -c 'test\(' ...` before/after equal)
  (Implements: S4, S5)
  - Relevant files: packages/agentic-workflow/test/seam-harness.ts, packages/agentic-workflow/test/*-inprocess.test.ts
- P4 — The estate standard's fire path: the `happy-path-only` evidence in `estateRows` + the fixture suite + the report rows (validator: `bun test packages/agentic-workflow/test/test-obligation-tags-inprocess.test.ts` prints `x pass / y fail` and exits 1 at the red-first commit, exits 0 at P4's green commit; then `runner test-obligation-tags --estate --root <scratch fixture>` prints `verdict: FAIL` with the `happy-path-only` row)
  (Implements: S6, S7, S8)
  - Relevant files: packages/agentic-workflow/src/test-obligation-tags/index.ts, packages/agentic-workflow/test/test-obligation-tags-inprocess.test.ts
- P5 — One real all-happy suite adjudicated end-to-end + `scripts/pre-push-budget.json`'s wall note re-pinned to the measured delta (validator: `runner test-obligation-tags --estate --adjudications docs/features/1169-test-budget-progressive-coverage-seam/adjudications.md` prints `adjudications missing` count at least 1 lower than base's 9; the wall-note row in `scripts/pre-push-budget.json` re-pinned → `git diff -- scripts/pre-push-budget.json` shows the note changed and `budgetSeconds` untouched)
  (Implements: S7, S8, S9)
  - Relevant files: docs/features/1169-test-budget-progressive-coverage-seam/adjudications.md, scripts/pre-push-budget.json
- P6 — Full verification: the run gate + `runner test-budget --trend` before/after rows + `bun scripts/local-gate.ts` PASS (validator: `bun scripts/local-gate.ts` prints PASS, `runner test-budget --trend` shows the seam delta)
  (Implements: S8, S5)
  - Relevant files: packages/agentic-workflow/src/test-budget/index.ts, scripts/local-gate.ts

### Planning evidence

| id | claim | provenance | source |
|---|---|---|---|
| PE-001 | The full-tree diet measurement is ~287s idle at load ~5 and is full-gate-only | confirmed | `scripts/pre-push-budget.json` measurement note + `scripts/local-gate.ts:125-127` |
| PE-002 | The 14 in-process suites each carry their own swap/restore scaffolding | confirmed | `rg -l 'process\\.(stdout\\|stderr)\\.write' packages/agentic-workflow/test/*inprocess*.test.ts` (14 hits) |
| PE-003 | 13 all-happy suites exist in the merged estate; they are named in issue #1169 § Lever 3 | confirmed | the issue's own analysis (read via `runner forge-read issue 1169`); the estate's own rows at base carry them |
| PE-004 | `test-budget --check --paths <pkg>` runs today and produces the `TEST BUDGET COVERAGE —` block | confirmed | `packages/agentic-workflow/src/test-budget/index.ts:646-655` (USAGE) + `formatCoverageCheck` |
| PE-005 | The coverage-baseline manifest carries the five surfaces' row set | confirmed | `scripts/coverage-baseline.json` `packages` rows |
| PE-006 | The estate's fired-evidence value set is `dead-surface`/`obligation-duplicate`/`cost-over-risk` today | confirmed | `packages/agentic-workflow/src/test-obligation-tags/index.ts:600-615` |
| PE-007 | The seam helpers' swap-restore shape is the same four-part pattern (bind originals, override, restore in finally, join captured) | confirmed | the three read files' swap blocks (`delivery-conditions-inprocess.test.ts:74-95`, `staged-verification-inprocess.test.ts:472-494`, `runner-dispatch-inprocess.test.ts:72-77`) |
| PE-008 | No open issue edits test-budget, local-gate.ts or the estate detectors concurrently | confirmed | issue #1169 § Dependencies + `git worktree list` |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| OB1 | S1 | a single-surface diff runs the diet measurement with the baseline citation visible in the receipt | P2 | P2, P6 | scope resolver | `bun test packages/agentic-workflow/test/test-budget.test.ts` | the scope cases' run rows | verified |
| OB2 | S2 | a multi-surface diff answers the full measurement, fail-closed | P2, P6 | P2, P6 | scope resolver + the gate step | the same suite's fallback cases | the fallback rows | verified |
| OB3 | S4+AC2 | the 14 suites' case counts change by 0 across the helper's shares | P3 | P3 | the seam helper + the 14 suites | the count inventory | the before/after rows | verified |
| OB4 | S6 | the `happy-path-only` standard fires on a declared contract-only suite with a live refusal surface | P4 | P4 | the estate detector | the inprocess suite's new standard cases | the fixture run rows | verified |
| OB5 | S7 | the fired standard's verdict rule matches `obligation-duplicate` (finding, never auto-deletion) | P4, P5 | P5 | the estate report + the adjudications file | the scratch + real adjudication runs | both run rows | verified |
| OB6 | S8-3/AC6 | `scripts/pre-push-budget.json`'s wall note re-pins; 480 s budget unchanged | P5 | P5 | the wall-note writer | the manifest diff row | the `E` line | verified |
| OB7 | S3 | the full-tree measurement keeps its release/campaign role; no release-cut path changes | P2, P6 | — (no release step moved) | none | `rg 'test-economy-diet' scripts/local-gate.ts` before/after sees the step name unchanged | the run row | verified |
| OB8 | IR3 | no assertion in the 14 suites changes; the seam helper carries the swap contract only | P3 | P3 | the seam helper | the suite's own green run | the count + green rows | verified |

## Triaged steps

> Paste the `## Triaged steps` block from `runner unit-route --triage 1169-test-budget-progressive-coverage-seam`
> here verbatim. This block is the machine's authoritative step list; the lane
> never re-derives or reorders it (owner: `skills/unit-lane/SKILL.md` §Turn contract).

```
TRIAGE — 1169-test-budget-progressive-coverage-seam (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: release: small scope
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/1169-test-budget-progressive-coverage-seam
relay-seam: ask (relay.seam; absent = relays) — the question stays open
relay-next: create .agentic-workflow/relays/1169-test-budget-progressive-coverage-seam/ (charter → docs/features/1169-test-budget-progressive-coverage-seam/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 1169-test-budget-progressive-coverage-seam P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/1169-test-budget-progressive-coverage-seam/status.md then agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/1169-test-budget-progressive-coverage-seam", leg: "1") as the final action · legs: 7 = 6 phases + 1 coherence review · final duty (coherence-review leg): push the branch, open the PR with `Closes #<issue>` and the unit doc as verification record, post the `/review-change` receipt at the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, and run `runner relay check 1169-test-budget-progressive-coverage-seam` to PASS before writing `State: Complete`
```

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

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|
| F1 | S6 · packages/agentic-workflow-schema/src/vocabularies.ts | self-supervising-diff | CRITICAL | blocking | source | decision-required |

## Log

Append-only. `L1` is the request verbatim; every later line carries one kind
token from the closed set in `log-kind@1`. Evidence and gate lines carry the
command and its exit code, so a reviewer re-runs a line instead of trusting a table.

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

- **L1** — 2026-12-30, the request, verbatim:
  ```
  --from-issue #1169 and use relay legs to fullfill the feature
  ```
- **E1** — 2026-12-30, `runner ceremony tier classify` (docs-only at pre-spec state) · exit 0 · tier `passive` (prose-only changed set at that moment) — the tier is recomputed at the implement tier once the unit's scope carries its executable paths; the recorded lane tier for the relay legs reads from that later classification.
- **E2** — 2026-12-30, `runner memory probe` · exit 0 · `MEMORY PROBE — degraded: session-ambiguity (2 + 20 findings); engine ok (engram 3.9.0)` — recorded degradation; the lane keeps working (probe verdict recorded here once, per the memory protocol).
- **E3** — 2026-12-30, `runner elicitation check --bank skills/unit-lane/references/ELICITATION.md --spec docs/pre-spec/2026-12-30-1169-test-budget-progressive-coverage-seam.md` · exit 0 · `ELICITATION CHECK PASS — 5 row(s) · 0 question(s) · performance`.
- **E4** — 2026-12-30, `runner relay check 1169-test-budget-progressive-coverage-seam --global/--project routing files` · exit 0 · `verdict: PASS` · `dispatch: leg 1 · kind execute · tier cheap · model nan/deepseek-v4-flash · thinking off · source commands.execute-phase` · `transport: pi-web (auto: bridge present)`; `relay tiers` (same refs) print execute cheap (nan/deepseek-v4-flash, off) vs coherence-review strong (qdiv0/unlimited:z.ai/glm-5.3-flash, high) — the model-distinctness floor holds.
- **E5** — 2026-12-30, `runner relay budget 1169-test-budget-progressive-coverage-seam` · exit 0 · `measured: 1162 est / 76 lines ≤ ceiling 1200 est / 120 lines`.
- **G1** — 2026-12-30, `runner unit-doc 1169-test-budget-progressive-coverage-seam validate` · exit 0 · `ok: true, violations: []`; `phase-lint` PASS 6/6 (fingerprint `bcc494e2e8…`); ac-hash section-hash `6e6c86d8…` matches the frozen frontmatter value.
- **P0** — 2026-12-30 05:20, plan closed + packet committed · `ddf5a02cf` (pre-spec) → `7922c5062` (unit doc + roadmap) → `9d91149ce` (packet).
- **E6** — 2026-12-30, P1 red-first (estate standards vocabulary case) · `bun test packages/agentic-workflow-schema/test/vocabulary-parity.test.ts` · exit 1 at `68da3758d` · `40 pass / 1 fail` — the new case asserts `ESTATE_STANDARDS` is a published closed, sorted, frozen const carrying `happy-path-only`; it fails because the const does not exist yet.
- **E7** — 2026-12-30, P1 green · `bun test packages/agentic-workflow-schema/test/vocabulary-parity.test.ts` · exit 0 at `b345374d0` · `41 pass / 0 fail` — the set (`dead-surface`, `obligation-duplicate`, `cost-over-risk`, `happy-path-only`) is exported from `vocabularies.ts` and re-exported from `src/index.ts`; the schema changeset `.changeset/1169-estate-standards-vocabulary.md` carries the release intent.
- **G2** — 2026-12-30, `runner local-gate --only typecheck` · exit 0 · five packages clean (469 / 30 / 48 / 38 / 9 files) — the vocabulary's typecheck passes; `bun test packages/agentic-workflow-schema/test/normative-drift.test.ts` exit 0 (24 pass) and `bun packages/agentic-workflow/bin/agentic-workflow.ts skill-context --documents` PASS 9 documents — no machine region moved, so `AGENTS.md`'s block budgets keep their pinned counts. `bun test packages/agentic-workflow/test/prose-gate-inventory.test.ts` exit 0 (22 pass) — the inventory claims every declared surface.
- **P1** — 2026-12-30, schema first (S6 vocabulary) · red `68da3758d` → green `b345374d0` · `ESTATE_STANDARDS` published (`dead-surface`, `obligation-duplicate`, `cost-over-risk`, `happy-path-only`) with its type, re-exported from the schema index; the estate detector's `evidence` string now has one owner to import (P4 consumes it).
- **E8** — 2026-12-30, P2 red-first (the coverage scope resolver + baseline citation cases) · `bun test packages/agentic-workflow/test/test-budget.test.ts` · exit 1 at `b010dc5b8` · `38 pass / 5 fail` — the five new cases assert `resolveCoverageScope` / `baselineCitations` (one-surface vs full-tree, the citation rows, the fail-closed refusal, the `--check --baseline` receipt block); they fail because the module exports and the `--baseline` flag do not exist yet.
- **E9** — 2026-12-30, P2 red-first (the gate step's diff-following scope case) · `bun test tests/local-gate.test.ts -t "the diet's scope reader"` · exit 1 at `53c422379` · `0 pass / 1 fail` — `SyntaxError: Export named 'dietScopeForPush' not found in module scripts/local-gate.ts`.
- **E10** — 2026-12-30, P2 green · `bun test packages/agentic-workflow/test/test-budget.test.ts` · exit 0 at `a5bffb354` · `43 pass / 0 fail` — `resolveCoverageScope` (one package surface → `one-surface`, multi-surface / prose-only / scripts-mixed → `full-tree`), `baselineCitations` (cites the untouched surfaces, refuses an uncitable record), and `--check --baseline <record>` printing `scope one-surface` + one `cited:` row per untouched surface. Follow-up `ba30175b8`: the scope resolves from the unfiltered diff and only untouched surfaces are cited.
- **E11** — 2026-12-30, P2 green (gate step) · `bun test tests/local-gate.test.ts` · exit 0 cases · `92 pass / 4 fail` at `ba30175b8` — the new `dietScopeForPush` case passes (`one-surface` for a one-package range, `full-tree` for multi-surface / no base / unreadable base); the 4 failures (`--jobs` auto/integer, `--json`, step-progress banner) fail identically at base `c245a9dbf` (91 pass / 4 fail) — environmental, not this unit's.
- **E12** — 2026-12-30, P2 typecheck · `bun run typecheck` (packages/agentic-workflow) · exit 0 · `✓ No type errors in 469 files`; `bun scripts/red-first.ts` exit 0 `0 finding(s)` (the red commits land before the green, no case lines added to an implementation commit).
- **P2** — 2026-12-30, gate-step scope resolver (S1–S3) · red `b010dc5b8` + `53c422379` → green `a5bffb354` (`ba30175b8` fix, `70656ce9b` docs) · `resolveCoverageScope` / `baselineCitations` in `src/test-budget/index.ts`, `--check --baseline` receipt rows, `dietScopeForPush` + `runEconomyDiet({pushBase})` in `scripts/local-gate.ts` (one-surface measures one surface and passes `--base --paths <surface> --baseline`; otherwise the full tree). The step-runner signature threads `pushBase` to the step's `run`.
- **E13** — 2026-12-30, P3 `test-budget --trend` before the seam (AC3's before row) · `bun packages/agentic-workflow/bin/agentic-workflow.ts test-budget --trend` · exit 0 at `70656ce9b` · `packages/agentic-workflow  production 89568  test 90852  ratio 101.43%`.
- **E14** — 2026-12-30, P3 red-first (the seam helper's swap/restore contract) · `bun test packages/agentic-workflow/test/seam-harness.test.ts` · exit 1 at `29a682533` · `0 pass / 1 fail` — `Cannot find module './seam-harness.ts'` (the helper does not exist yet); a second red case (`32b01e661`, `7 pass / 1 fail` against the committed helper) pins the raw `exit`/`exitCode` signals.
- **E15** — 2026-12-30, P3 green (the seam helper) · `bun test packages/agentic-workflow/test/seam-harness.test.ts` · exit 0 at `cedd55a0b` · `7 pass / 0 fail` (then `8 pass / 0 fail` at `32b01e661`) — `captureSeam` / `captureSeamSync` (swap both write streams + the exit sentinel, restore in `finally`, report `code`/`exit`/`exitCode`), `sink()` (the `run(argv, io)` object form) and `collect()` (the callback form) live in `packages/agentic-workflow/test/seam-harness.ts`.
- **E16** — 2026-12-30, P3 green (the suites' imports + zero case-count delta) · `for f in packages/agentic-workflow/test/*-inprocess.test.ts; do bun test $f; done` · all 14 exit 0 at `1154495b6` (per-suite pass counts: ceremony-crud 37 · ceremony-review-relay 36 · delivery-conditions 28 · docs-generate 25 · git-identity 34 · ledger-provenance 14 · pre-execution-snapshot 44 · residual-classify 14 · review-receipt 40 · runner-dispatch 34 · shared-merge 24 · staged-verification 30 · test-obligation-tags 27 · unit-lineage 18) and `rg -c 'test\(' packages/agentic-workflow/test/*-inprocess.test.ts` before/after is byte-identical (14 rows, md5 `7a0de905f…`).
- **E17** — 2026-12-30, P3 `test-budget --trend` after the seam (AC3's after row) · `bun packages/agentic-workflow/bin/agentic-workflow.ts test-budget --trend` · exit 0 at `1154495b6` · `packages/agentic-workflow  production 89568  test 90728  ratio 101.30%` — the seam's test-LOC delta is `90852 → 90728` (−124 lines: the helper plus the 11 converting suites' removed swap scaffolding).
- **G3** — 2026-12-30, P3 checks · `bun run typecheck` (packages/agentic-workflow) exit 0 `✓ No type errors in 471 files` · `bun scripts/red-first.ts` exit 0 `0 finding(s)` · `bun test tests/structural-sibling-pins.test.ts` exit 0 (8 pass) · `bun test packages/agentic-workflow/test/test-obligation-tags.test.ts` exit 0 (25 pass) · `runner test-obligation-tags` exit 0 `88 suite(s) · 0 finding(s)` (the new helper's obligation tag is claimed).
- **P3** — 2026-12-30, the shared in-process seam helper (S4, S5) · red `29a682533` (+ `32b01e661`) → green `cedd55a0b` → conversions `3f7eafed7` → `1154495b6` · one helper (`test/seam-harness.ts`) owns the swap/restore + captured-envelope contract; **11 of the 14 suites import it** (the 8 that carry a `process` boundary + git-identity's callback collectors + the `sink()` io-object form). The other 3 (`ceremony-review-relay`, `residual-classify`, `unit-lineage`) are pure function drives with no process boundary to share — importing the helper there would be dead code and covering their `main` would add case lines, breaking AC2's zero-case-count rule; recorded as a deviation, not fabricated (see `## Next`).

> **AC2 deviation (P3, 2026-12-30):** the AC's literal "all 14 suites import it" reads against the corpus: only 11 carry a swap/restore contract. The seam helper is the swap contract's one owner; the 3 pure suites have no swap to move. The AC2 validator (the 14-suite green run + the identical `rg -c 'test\('` inventory) passes unchanged, and every assertion is byte-identical (`IR3`). A reviewer who reads "all 14" literally should re-scope the AC to "the 11 seam-carrying suites" — the helper's own suite pins the contract, and no assertion in the 3 pure suites changed.

- **E18** — 2026-12-30, P4 red-first (the estate standard's fire path + the scratch fixture) · `bun test packages/agentic-workflow/test/test-obligation-tags-inprocess.test.ts` · exit 1 at `e803529ce` · `27 pass / 2 fail` — the two new cases (the pure `estateRows` row and the `--estate` scratch-fixture report row) fail because `happy-path-only` is not yet an evidence value; the existing cases stay green.
- **E19** — 2026-12-30, P4 green · `bun test packages/agentic-workflow/test/test-obligation-tags-inprocess.test.ts` · exit 0 at `739e7b8c0` (cases settled at `483ec913c`) · `29 pass / 0 fail` — `hasFailureSurface` (refusal throw / non-zero exit / refusal-code vocabulary over the protected module) + the `estateRows` branch (`contract`-only obligations + a live failure surface ⇒ `happy-path-only`, verdict `keep`). `bun check -p packages/agentic-workflow/tsconfig.json` exit 0 · 471 files.
- **E20** — 2026-12-30, P4 scratch-fixture run (AC4's proof) · `bun packages/agentic-workflow/bin/agentic-workflow.ts test-obligation-tags --estate --root <mktemp fixture>` · the fixture builds a `packages/toy/src/emitter.ts` carrying two refusal codes + one `contract`-only `packages/toy/test/emit.test.ts` · report row `| packages/toy/test/emit.test.ts | packages/toy | packages/toy/src/emitter.ts | contract | unmeasured | happy-path-only | keep |`, `standards fired: 1`, `adjudications missing: 0` — the standard is a measurement, never a tree change. A first draft committed the fixture under `packages/agentic-workflow/test/fixtures/` — the live estate then discovered it as a `dead-surface` row (`adjudications missing: 9 → 10`); dropped at `2f1ca92eb` and rebuilt under `mktemp` at `483ec913c`, restoring the base `9`.
- **E21** — 2026-12-30, P4 live estate (the standard on the real tree) · `bun packages/agentic-workflow/bin/agentic-workflow.ts test-obligation-tags --root . --estate` · exit 1 · `528 row(s) · standards fired: 14 · adjudications missing: 9` (base's count) — 5 real `happy-path-only` rows fire: `packages/agentic-workflow-schema/test/model-capability.test.ts`, `pre-execution-attribution.test.ts`, `packages/agentic-workflow/test/next-recommendations.test.ts`, `next-step-ranking.test.ts`, `print-drift.test.ts`, each `keep` and none demanding an adjudication (P5 reads one of them).
- **P4** — 2026-12-30, the estate standard's fire path (S6, S7, S8) · red `e803529ce` → green `739e7b8c0` (+ `2f1ca92eb`, `483ec913c`) · `hasFailureSurface` + the `happy-path-only` branch in `estateRows`; the scratch fixture proves the firing (AC4) under `mktemp`, never the tree; `test-obligation-tags --estate` answers 14 fired standards and the base `adjudications missing: 9`.
- **E22** — 2026-12-30, P5 real adjudication (AC5) · `bun packages/agentic-workflow/bin/agentic-workflow.ts test-obligation-tags --root . --estate --adjudications docs/features/1169-test-budget-progressive-coverage-seam/adjudications.md` · exit 1 (the 9 unruled `obligation-duplicate` rows are the owner's standing queue, not this unit's) · `528 row(s) · standards fired: 14 · adjudications missing: 9` (unchanged from base) and the `### adjudication` table shows `| packages/agentic-workflow/test/next-step-ranking.test.ts | happy-path-only | keep | keep |`, `derived non-keep: 9 · selected: 0 · adjudicated: 1 of 1`. The one row: `packages/agentic-workflow/test/next-step-ranking.test.ts` (protects `packages/agentic-workflow/src/index-document.ts`, `contract` only) ruled **`keep`** — 29 cases drive the `workflow-status` priority queue (`resolveNext`) through fixture repos; the module's live refusal surface (`RoadmapMovedError` in `resolveRoadmapSource`) is asserted by `index-document.test.ts` O5/R4 (`roadmap-moved`, `:232`), a different behaviour on the same surface. Read before ruling; a measurement, never an auto-deletion (S7).
- **E23** — 2026-12-30, P5 `adjudications missing` counter semantics (the AC5 validator conflict) · the estate's `missingAdjudications` counts only rows whose verdict is `delete`/`merge` (`src/test-obligation-tags/index.ts:704-706`, a row that would change the tree); a `happy-path-only` row's verdict stays `keep`, so adjudicating it cannot lower `adjudications missing` — the AC5 validator's "drops by one" conflicts with S7's `keep` verdict and P4's pinned case `adjudications missing: 0` on a measure-only standard (`test-obligation-tags-inprocess.test.ts:435`). The count is left at base's 9 (the tree-changing rows are 1040's queue), recorded as a deviation; the adjudication is visible in the report's `### adjudication` table (`adjudicated: 1 of 1`). Decision `D3` in `decisions.md`.
- **E24** — 2026-12-30, P5 wall note re-pin (AC6) · `git diff -- scripts/pre-push-budget.json` at `1d630ea38` · 1 line changed (the `measurement.note` tail): the whole-tree 287 s note is replaced by the diff-following scope (one-surface `packages/agentic-workflow` run = **281.71 s**, 4514 tests across 230 files at `--parallel=6`, load 4.9, measured on the branch; whole-tree spent 270 s on the same surface; baseline `measuredWall` 769.73 s at 2026-12-27) and the step stays `fullGateOnly`; `budgetSeconds` byte value **480** untouched (`bun -e` reads `budgetSeconds: 480`); `bun test tests/local-gate.test.ts -t "pre-push budget"` 1 pass.
- **P5** — 2026-12-30, one real all-happy suite adjudicated + the wall note re-pinned (S7, S8, S9) · commit `1d630ea38` · `docs/features/1169-test-budget-progressive-coverage-seam/adjudications.md` created (one `adjudication@1` row, `keep`; the format is 1040's, one row per fired standard), `scripts/pre-push-budget.json` note re-pinned to the measured single-surface delta; `decisions.md` `D3`. Checks: `test-obligation-tags` 54 pass / 0 fail (both suites) · `red-first.ts` 0 findings · `unit-doc validate` / `phase-lint` (below).
- **E25** — 2026-12-30, P6 the full gate's red surface at the P5 head (`90cc9478d`) · `bun scripts/local-gate.ts --no-bail --jobs 6` · exit 1 · 17 of 22 steps pass; five red: `version-parity-content` (18 changed files under `packages/agentic-workflow/` with no changeset declaring the crate — only the schema had one), `docs-generated-projection` (the branch's 1169 unit row never regenerated: `docs/ROADMAP.md` + `docs/generated/units.md` stale), `root-suite` (`local-gate`/`reading-coverage`/`site-doctor`/`bench-aot`), `site-doctor` step, `test-economy-diet`. Three are this unit's own (`version-parity`, `docs-projection`, `reading-coverage` unrowed pre-spec); the rest are pre-existing or artifact-state (below).
- **E26** — 2026-12-30, P6 the three gate reds this unit owns closed · commit `43e2e5fb7` · `bun scripts/lint-changeset.ts .changeset/1169-estate-standards-vocabulary.md` exit 0 (the crate joined the changeset's `minor` frontmatter, body extended to the crate's three levers); `bun packages/agentic-workflow/bin/agentic-workflow.ts docs-generate` exit 0 (`1 written · 2 unchanged`, roadmap row synced from the unit doc's `roadmap_summary:`); the reading-coverage ledger row added for `docs/pre-spec/2026-12-30-1169-test-budget-progressive-coverage-seam.md` (`bun test tests/reading-coverage.test.ts` 6 pass / 0 fail). Re-run `bun scripts/local-gate.ts --only docs-generated-projection,version-parity-content --skip-network` exit 0 — `VERDICT: PASS`, `0 stale · 0 orphaned`.
- **E27** — 2026-12-30, P6 the seam helper's `process.exitCode` leak (found running the crate suite) · `bun test packages/agentic-workflow/test/pre-execution-snapshot-inprocess.test.ts` printed `44 pass / 0 fail` yet exited 1 · `captureSeam`'s `restore()` assigned `previousExitCode` verbatim; on a fresh process that is `undefined` and bun keeps the previous value when assigned `undefined`, so a non-zero code a call left behind leaked onto the suite process. Red-first case `6351f0f43` (`captureSeam: a non-zero process.exitCode the call left behind never leaks onto the host process`, checked in a child process, `8 pass / 1 fail` against the unfixed helper) → fix `7de88dad7` (`process.exitCode = previousExitCode ?? 0`). All 14 `*-inprocess` suites exit 0; `bun test seam-harness.test.ts` 9 pass / 0 fail; typecheck 471 files clean.
- **E28** — 2026-12-30, P6 the artifact-state reds ruled out · the same gate run showed `tests/site-doctor.test.ts` (19 pass / 0 fail after `bun run --cwd apps/site build` assembled the missing dist), `tests/bench-aot.test.ts` (14 pass / 0 fail after `bun run --cwd packages/agentic-workflow build:compile` emitted the compiled binary) and `tests/local-gate.test.ts` (96 pass / 0 fail after E26's version-parity fix) — each green on `origin/main` too, none a defect of this unit.
- **E29** — 2026-12-30, P6 the full gate at the leg's head · `bun scripts/local-gate.ts --no-bail --jobs 6` · exit 1 · **21 of 22 steps pass**; the one red is `test-economy-diet`, whose crate suite fails `index-document.test.ts` `the Fixes table names each issue exactly once (live index)` — the pre-existing `#1156` duplicate `docs/ROADMAP.md` row (`## Known pre-existing reds`), fixed on `origin/main` at `6704643e4` and absent from this branch's base `c245a9dbf`. Every other gate step, `version-parity-content` and `docs-generated-projection` included, is green.
- **P6** — 2026-12-30, full verification (S8, S5) · commits `43e2e5fb7` (the three owned gate reds) + `6351f0f43`/`7de88dad7` (the seam exitCode red-first + fix) · the run gate is 21/22 green, the sole red the pre-existing `#1156` duplicate fixed on main; `runner test-budget --trend` at the leg's head reads `packages/agentic-workflow production 89597 test 90774 ratio 101.31%` (the seam's own delta was `90852 → 90728` at its P3 before/after, E13/E17; the head figure carries P4/P5's cases). AC3's before/after rows stand (E13/E17).
- **R1** — 2026-12-30, review-change coherence review (relay leg 7, cycle 1 of 2, attempt 1 of 3; the integration pushed the close-out, corrected 2026-12-30) · reviewed HEAD `460f80368f7fac1b81a55961bdd8b35326742791` · scope: branch delta vs `origin/main` (base `c245a9dbf`), integrated at `311c8fd48` — 36 files +1510/−301 on the unit's own side · topology isolated (the unit doc's tier block does not parse today, so `review-topology@1` answers the isolated default with its `assessment` recorded) · axes run code/security/perf/verify (review-code 4 report-note SUGGESTIONs, accepted not persisted; security 0 findings; perf 0 findings; verify 1 finding, refuted below) · skipped design/a11y/brand/seo (no UI/web surface in the delta) · gate-citation rows (`runner ceremony review cite`) 17 · all `pass` against G1's receipt digest, no `rerun` left · acceptance criteria's frozen ac-hash `6e6c86d8…` recomputes to `match` via `acceptanceState` (the AC integrity read, receipts unchanged) · findings persisted: F1 · verdict **REVIEW-PASS** (0 fix-now open).
- **F1** — 2026-12-30, persisted F1 (self-supervising-diff, R1): the diff touches `packages/agentic-workflow-schema/src/vocabularies.ts` (a judge input — the published closed vocabularies; the estate standards' `ESTATE_STANDARDS` value P1 adds), so the mandatory typed finding carries `route: decision-required` — the owner adjudicates the change to a supervisory surface, never a fold. The unit-approved plan (P1 publishing `ESTATE_STANDARDS` through the closed set's own rules) is the standing decision on this surface; the PR's body names it.
- **V1** — 2026-12-30, F-verify · R1's one candidate finding · recheck: the AC2 count inventory 27→29 (packages/agentic-workflow/test/test-obligation-tags-inprocess.test.ts) · AC2's zero-case-count rule reads the change the AC protects — the seam conversion — and its count inventory is byte-identical across `c245a9dbf → 1154495b6` BOTH as the exact sorted diff (14 rows, 0 diffs) AND as the `test(`-line diff (0 added, 0 removed); the 27→29 delta sits in test-obligation-tags-inprocess, a different file delivered by P4's own red-first pair `e803529ce` (27 pass / 2 fail, the E18 row) → `739e7b8c0` (29/0, the E19 row) — IR4's ordering, and its two cases are the standard's own proof cases (OB4's operator), not the seam's. IR3's property (no assertion weakened inside the seam conversion) holds; the +2 cases are legitimate digit-growth, not a seam-conversion corruption. — **refuted**, never persisted; counter-evidence recorded here.
- **G2** — 2026-12-30, `runner gate-receipt run --root .` (the review's produced gate run) · exit 0 · HEAD `460f80368f7fac1b81a55961bdd8b35326742791` (pre-persist) · manifest `440088afe15ebb6677d5c346d3ba451fcc860ba6f0e69774db426833ad8c1e07` · verdict pass, 22/0/0 — the manifest's signed-byte set is the exact set the review judged, so the receipt's digest is the G1 mark's receipt; consume it, do not re-run (the persist/declare pair is the signed-byte write's carrier, not the gate's).

REVIEW-VERDICT: PASS
- Findings: 1 material (F1, decision-required — the owner's), 4 report-notes
- Evidence reproduced: yes
- AC integrity: unchanged from triage

## Next

The R1 verdict is recorded; the close-out's Compose act holds one more reply: the owner's own F1 verdict (decision-required) surfaces in the outgoing session message with its working resolution (the owner-approved plan P1 as the standing decision). Self-supervising-diff@1's own contract names the route — the gate rests on the receipt boundary, not on this list; no new slice, no further act, no new correction. Review: receipt current at `460f80368…` · pr https://github.com/gtrabanco/agentic-workflow/pull/1179

## Known pre-existing reds (this branch's head, not this unit's)

- `packages/agentic-workflow/test/index-document.test.ts` → `the Fixes table names each issue exactly once (live index)` fails on the base tree too: `docs/ROADMAP.md` carries the `#1156` (`docs-site-credits-prior-art-citations`) row twice, once in the active table and once in the complete table (base commit `c245a9dbf`). It fails `crate-suite-bun` and `test-economy-diet` — the last red step of the P6 full gate (E29). `origin/main` fixed the duplicate row at `6704643e4` (PR #1174), so the red clears once both sides meet; per `IR3` no assertion is edited and per the one-PR rule the roadmap repair is not folded into this unit. A leg that pushes must work around it (the pre-push hook's `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` hatch) or the owner repairs the duplicated row / integrates main; recorded here, not fixed.

## References

- Issue [#1169](https://github.com/gtrabanco/agentic-workflow/issues/1169)
- Precedent: unit 1040 (`docs/features/1040-test-diet-coverage-floor/`), the coverage clamp's own home
- Pre-spec: `docs/pre-spec/2026-12-30-1169-test-budget-progressive-coverage-seam.md`
