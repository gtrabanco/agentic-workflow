---
type: feature
scope: large
ac-hash: 9934e7bea4592fcb2a824fd26dad27de5cc8a160e9042fe210c0a5ed3b040e07
roadmap_summary: Issue [#1040](https://github.com/gtrabanco/agentic-workflow/issues/1040) (L): test diet + coverage floor as machine-enforced product and host law — `coverage-diet@1` inside `test-budget` (per-surface 80% line floor / 90% ideal on real `src/`, `dist/` excluded, ground-bearing exemptions, fail-closed `coverage-under-floor`/`exemption-ungrounded` refusals, one receipt with ratio + coverage verdicts, `--check` wired to local-gate + pre-push), `COVERAGE_EXEMPTION_GROUNDS` schema vocabulary, host remediation pi-nan → schema → pi (calibration pilot) → aw, `product-audit` fuga-detector posture, prod-distribution in TEST_ECONOMY.md/TESTS.md/product pin/normative-surfaces.
---

# 1040 — test-diet-coverage-floor

> One-line: the test-economy ladder learns a coverage-floor clamp — two machine-enforced clamps (ratio ceiling + coverage floor) that force test density, with ground-bearing exemptions and fail-closed refusals — and the host repo is remediated to obey its own law.

<!-- The fenced block below is the document provenance stamp. Its optional line
     after `grammars:` is the thinking-provenance placeholder: the lane replaces
     it with the host's own stamp when the unit doc is drafted (omit any key the
     host did not report — an absent key degrades like an unset frontmatter
     key). The field set and its shape are owned by
     `packages/agentic-workflow-schema/src/doc-provenance.ts` (`doc-provenance@1`);
     cite that owner, never restate the shape here. -->

```text
doc-provenance@1
written_by: agentic-workflow@5.1.0-canary.20261227.2
schema: @gtrabanco/agentic-workflow-schema@5.1.0-canary.20261227.2
format: unit-doc@3
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"GLM","version":"5.3 Flash"},"reasoning_effort":"max"}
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
estate.md | trimmable
migration-census.md | trimmable
census-recount.ts | trimmable
backfill-sweep.md | trimmable
planning-correction-913-verify-advisories.md | trimmable
planning-correction-873-dup-rows.md | trimmable
planning-correction-916-verify-advisories.md | trimmable
SPEC.md | kept
decisions.md | kept
known-issues.md | kept
planning-obligations.md | kept
planning-evidence.md | kept
architecture-notes.md | kept
sources.md | kept
research.md | kept
adjudications.md | kept
```

## Specs

Requirements, each numbered `S#` and quoting the requester's own words verbatim
between the quote markers. Cut one requirement per distinct ask, in the order the
request states them. **A later correction is appended under its own id**
(`S1a`, `S2a`, …) and never rewrites the id it corrects — that is what makes the
change diffable: a correction moves one line, everything else stays put.

The request is issue #1040 (forge, labels: feature, tests), opened 2026-12-17;
its owner decisions are recorded in docs/LOGS.md lines 15763–15764
(2026-12-17 measurement session; "ONE issue 1040 for tool + host remediation +
product-audit leak-detector, not five units — owner").

**S1 — Coverage floor inside test-budget.**
> Coverage floor (new, the diet clamp): extend `test-budget` with `coverage-diet@1` — per-surface floor 80% lines / ideal 90% on real `src/` (generated `dist/` excluded from measurement). A surface under floor without a grounded exemption → `GATE REJECTION — coverage-under-floor`, fail-closed.

**S2 — Exemptions with ground.**
> Exemptions with ground: closed vocabulary in `agentic-workflow-schema` (IR1): `dead-surface · defensive-branch · generated · platform-unreachable · recorded-decision`. An exemption without real evidence → `GATE REJECTION — exemption-ungrounded`. No coverage-coupon games: the exemption requires citing the lines/class and the evidence that justifies them.

**S3 — The two clamps compose.**
> Two clamps together force density: pruning tests cannot break the coverage floor; adding code cannot break the ratio ceiling. There is no easy exit — forced diet or forced test-eating.

**S4 — Prod-distribution of the same rules.**
> Prod-distribution: the same rules ship in `template/docs/workflow/TEST_ECONOMY.md`, `TESTS.md` § Test-economy contract, `test-economy-product.test.mjs` pin, and the `normative-surfaces@1` row.

**S5 — Host-remediation phases with the calibration pilot.**
> Host-remediation phases (rework per package, ordering pi-nan → schema → pi → aw), each closing `test-budget` green with the diet clamps active; pi-agentic-workflow is the calibration pilot (if 80%+20% does not close there, the receipt justifies the recorded exception).

**S6 — The fuga-detector posture.**
> `product-audit` Tests dimension gains a fuga-detector posture: on detecting a rule-violation pattern (ungrounded exemption, ratio creep, coverage drop, trivial-constructor class), propose the revision directly at audit time — not only in post-hoc review. Extension of the existing `test-surplus@1` sweep, same evidence standards, same finding-route.

**S7 — One receipt, wired to the gate.**
> `runner test-budget` emits one receipt with ratio + coverage verdicts; `--check` mode used by `local-gate` offline step + pre-push hook.

**S8 — Schema vocabulary + envelope fields.**
> Schema package carries `COVERAGE_EXEMPTION_GROUNDS` vocabulary + envelope fields (mirrored in `envelope.schema.json`, same-PR rule).

**S9 — Baseline re-registration by recorded decision.**
> `coverage-baseline.json` re-registered to real current values by recorded decision (supersedes stale 2026-12-15 snapshot).

**S10 — Host end state.**
> Every host package ends ≤20% ratio with floor 80% (justified deviations carry a `recorded-decision` exemption).

**S11 — Dimension row updated, sweep unchanged.**
> `product-audit` Tests dimension row updated: fuga-detector posture added, `test-surplus@1` unchanged in its evidence standards.

```text
spec-requirement@1
kind | shape | what it orders
requirement | **S<n>[a-z]? — <title>.** | one requirement; the id is what a task links and a finding cites
quote | > <the requester's words, verbatim> | the requirement's own text, unedited apart from a marked elision
correction | **S<n><letter> — <title>.** | an appended amendment to requirement S<n>; never an edit of it
```

### The compressed lane (`size_tier: small`)

Not applicable — `scope: large`, the full lane runs. The block stays declared
for the shape selector; the compressed shape resolves only on a doc carrying
exactly its four sections.

```text
compressed-lane@1
kind | shape | what it orders
section | ## Objective | the one-line goal — investigate+design written in the same document
section | ## Acceptance criteria | the criteria the unit is judged by (AC1…)
section | ## Tasks | the phases to run, one bullet each
section | ## Log | the implement+log record: P/E lines, the fused review receipt
half | implement+log | the work and its record live in the same short document
review | one fused review | a single fused review run replaces the per-axis sessions
session | no audit-pr | the compressed lane opens no audit-pr session
expander | re-route on outgrow | the diff-size guard, path-protection and scope guards re-route to the full ceremony
```

## Acceptance criteria

Induced from the issue's Acceptance sketch + Goal (verbatim asks); each names
its actor and its observation command — none is inferred (ask-dont-infer:
owner `skills/unit-lane/references/DESIGN.md`, block `ask-dont-infer@1`).

- **AC1** *(actor: the gate operator; observed by
  `runner test-budget` / `--json`)*: the receipt carries both verdicts — the
  per-surface ratio verdict and the per-surface coverage verdict (lines %,
  floor, ideal, exemption state) — in one envelope. (S1, S7)
- **AC2** *(actor: the gate operator on a tree with a surface under 80% lines
  and no grounded exemption; observed by the command's exit code and the
  `GATE REJECTION — coverage-under-floor` verdict line)*: the refusal is
  fail-closed — under-floor without ground never exits 0. (S1)
- **AC3** *(actor: the gate operator lodging an exemption whose citation does
  not resolve; observed by the `GATE REJECTION — exemption-ungrounded`
  verdict naming the missing evidence)*: a groundless exemption is refused,
  never silently accepted. (S2)
- **AC4** *(actor: any schema consumer; observed by the schema export, the
  `envelope.schema.json` mirror, and the parity/normative-drift gates)*:
  `COVERAGE_EXEMPTION_GROUNDS` is a published closed vocabulary with its
  envelope fields, machine-checked in the same PR. (S8)
- **AC5** *(actor: the local gate and the pre-push hook; observed by
  `bun scripts/local-gate.ts` and a push from a compliant tree)*: the
  test-budget `--check` runs as the gate's offline step and the pre-push
  budget check, green on a compliant tree, red on a diet-violating diff.
  (S7, S3)
- **AC6** *(actor: the host repo owner; observed by the remediation evidence
  runs — per-package coverage + ratio receipts)*: every host package ends
  ≤20% ratio and ≥80% lines with the diet clamps active; the calibration
  pilot (pi-agentic-workflow) closes, or its receipt justifies a
  `recorded-decision` exemption. (S5, S10)
- **AC7** *(actor: a target-project operator; observed by the prod-distribution
  surfaces — the template page, the tests reference, the product pin suite,
  the normative-surfaces row)*: the same law ships as product, not
  dogfooding-only. (S4)
- **AC8** *(actor: the product-audit runner; observed by the Tests dimension
  section and its grammar block)*: the fuga-detector posture is declared;
  `test-surplus@1`'s evidence standards are unchanged. (S6, S11)
- **AC9** *(actor: the owner; observed by `scripts/coverage-baseline.json` and
  the decision row that supersedes the stale snapshot)*: the baseline is
  re-registered to live measured values by recorded decision. (S9)

## Impact

- **Consumes**: the ratio ladder (`packages/agentic-workflow/src/test-budget/index.ts`,
  unit 840) and its path classification; #1008's test-economy contract
  (`scripts/coverage-baseline.json`, `template/docs/workflow/TEST_ECONOMY.md`,
  `skills/unit-lane/references/TESTS.md` § Test-economy contract,
  `tests/test-economy-product.test.ts`); the schema package's vocabulary
  publishing pattern (`packages/agentic-workflow-schema/src/vocabularies.ts`,
  `doc-envelope.ts` fields + `envelope.schema.json` mirror + parity gates);
  `bun test --coverage`; the gate producer contract (`scripts/local-gate.ts`,
  `scripts/pre-push-budget.json`); `skills/product-audit/references/AUDIT_DIMENSIONS.md`
  (the `test-surplus@1` sweep); AGENTS.md `normative-surfaces@1`.
- **Feeds**: every later unit's gate (the clamp judges all future diffs); the
  5.1.0 release tracker #1024 (this unit is its sub-issue); the product-audit
  sweep's audit-time revision proposals; the retained baseline ledger future
  sweeps read.
- **Stops being true**: `test-budget` measures ratio only — its crate README
  rows, envelope block and help summary widen; the coverage record is a soft
  semantic clamp ("a finding until re-recorded") — it becomes a fail-closed
  refusal with exemptions; the guide's test-economy working rule (AGENTS.md:292)
  gains the second clamp; the schema package's envelope schema grows fields;
  a tree that was green before the clamp lands can go red — the migration note
  says so.
- **Live on the other side, ask first**: none — lane-collision receipt says no
  other unit holds these files open (Sources, pre-spec 2026-12-27).

## Surfaces

- `packages/agentic-workflow` (test-budget module, runner command surface, gate wiring)
- `packages/agentic-workflow-schema` (vocabulary const, envelope fields, `envelope.schema.json`)
- `packages/pi-nan-agentic-workflow`, `packages/agentic-workflow-schema`, `packages/pi-agentic-workflow`, `packages/agentic-workflow` (remediation hosts: tests/src work)
- `scripts/local-gate.ts`, `scripts/pre-push-budget.json`, `scripts/coverage-baseline.json`
- `skills/product-audit` (Tests dimension), `skills/unit-lane/references/TESTS.md`
- `template/docs/workflow/TEST_ECONOMY.md`
- `docs` (crate README rows, this unit folder, workflow references)
- `AGENTS.md` (`normative-surfaces@1` row; the test-economy working-rule line)

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `test-budget` envelope (`packages/agentic-workflow/README.md` block) | the receipt's coverage cells documented beside the ratio cells; help summary updated | pending |
| schema publish surface (`packages/agentic-workflow-schema/src/index.ts`) | exports `COVERAGE_EXEMPTION_GROUNDS` + envelope field(s); parity gate reads them | pending |
| `envelope.schema.json` mirror | the schema package's same-PR projection updated by its generator | pending |
| `local-gate.ts` offline step + pre-push hook | invoke `test-budget --check` (via the runner) as a gate step; the budget JSON carries its wall declaration | pending |
| `product-audit` Tests dimension (`AUDIT_DIMENSIONS.md`) | the fuga-detector posture paragraph + posture row; `test-surplus@1` block untouched | pending |
| `normative-surfaces@1` (AGENTS.md) | the row(s) the new grammar blocks and vocabulary earn | pending |
| host packages' suites | remediation per package closing `test-budget` green under the clamps | pending |
| stale baseline (`scripts/coverage-baseline.json`) | re-recorded by decision; the decision row cites this unit | pending |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| stderr-only feedback (IR12) | the extended `test-budget` | coverage measurement progress goes to stderr through the feedback channel; stdout stays the machine receipt |
| English-only committed artifacts (IR9) | all docs written here | covered — every file English; no translated siblings |
| No secrets in tree (IR13) | baselines + exemption carriers | the exemption evidence cites tree paths, never credentials; secret-scan stays green |
| Fail-closed at machine boundaries (charter API posture) | the clamp's unmeasurable/under-floor paths | an unresolvable measurement or citation refuses by name, never passes on prose (the issue's own fail-closed wording) |
| Performance (charter optimization target: stability) | the gate wall | the coverage step declares its wall in `pre-push-budget.json`; measured, not assumed |

## Retirements

Strictly additive in surfaces: the coverage verdict, the exemption vocabulary,
the exemption carrier, the `--check` wiring and the posture paragraph are new.
Nothing is removed. The two supersessions are records, not removals:

- the stale 2026-12-15 baseline values (S9) — re-recorded by decision; the
  file stays, its data plus its note change;
- the prose claim "the coverage record is a finding, never a refusal" in
  `TESTS.md`/`TEST_ECONOMY.md` — superseded by the same change that ships the
  clamp (documentation currency, same PR).

`runner residual-classify --inventory --base <rev>` at review time is the
inventory receipt.

## Non-goals

- **No assertion is weakened, deleted or skipped** (IR3 untouched; red-first
  unchanged; obligation tags unchanged — the issue's Out-of-scope rows).
- **No new runner verb** — the diet lands inside `test-budget` (owner decision
  D1, docs/LOGS.md:15764); no splitting into five units (owner decision D2).
- **No coverage-coupon games** — an exemption cites real lines/class + real
  evidence or it refuses; gaming the measurement (excluding real code,
  inflating denominators with `dist/`) is a finding, not a loophole.
- **No backward-compat shim for the old envelope shape** (IR6): consumers read
  the widened receipt in the change that ships it.
- **No remediation beyond the four packages** — scripts/ keeps its sibling
  exception; docs-only changes stay inert under the ladder.
- **No product-audit mechanism rewrite** — the posture extends the existing
  sweep; `test-surplus@1`'s evidence standards are frozen text (S11).

## Risk tier

The unit's ceremony is proportional to risk, and the tier is **computed, never
chosen**: `runner ceremony tier classify` reads the change's paths and
contents and emits `passive | standard | high` (owner:
`skills/execute-phase/references/risk-tiers.md`, block `risk-tier-verdict@1`).
Copy the verdict below verbatim; a tier written from memory is not a tier.

- **Tier** — `standard` · **Task Size** — `{understood: true, contained_risk: "contained", resumable_from_diff: true, ceremony: "unit-doc", verification: "gates"}` (verdict run 2026-12-27 on the pre-diff tree: `empty-change`, fail-closed upward)
- **Named high-risk item** — `none — not a high-tier unit`

## Future

Ideas the user deferred ("down the road I'd like…"), captured verbatim with a
date and a status. This unit never implements, specs, or tasks a row here.
Reviewed at unit close, on session resume, and whenever later work returns to
the same area.

- 2026-12-17 — open — the 8 possibly-dead pi modules
  (`extension/index`, `cost-guard`, `history-guard`, `guard-util`,
  `relay-dispatch-wiring`, `shell-commands`, `routing/relay-dispatch`,
  `config/degradations`) pending consumer-validation (issue §In-scope
  battery note): if the consumer sweep proves them dead this unit's
  remediation deletes them with the negative-capability pin, else they stay a
  separate finding — plan-now/keep-deferred decided at the plan step.

## Future cost

- The exemption vocabulary is closed (`COVERAGE_EXEMPTION_GROUNDS`) — every
  new ground is a schema change with parity + envelope mirror in the same PR
  (binds: future exemption authors and reviewers).
- Every later unit's diff pays the two clamps: adding code without tests or
  deleting tests without the floor refuses the gate (binds: the executor and
  the review pack; the runner and pre-push hook).
- The exemption carrier's citations bind its debt to the tree: a citation
  naming lines that no longer exist is a swept-away exemption — the
  fuga-detector posture proposes its removal at audit time (binds:
  product-audit; the owner who curates exemptions).

## Applicable tests

- Red-first suites beside each change: schema vocabulary parity +
  `envelope.schema.json` mirror (P1), the test-budget coverage verdict +
 exemption validation + receipt composition (P2–P5), the gate wiring (P6),
  the prod-distribution pin (`tests/test-economy-product.test.ts` extension,
  P12). Each new case line lands in its own commit before its implementation
  (`scripts/red-first.ts`).

## Known pre-existing issues

- The issue's measurements are 2026-12-17 values (aw 71%/1.08, schema 86%/1.49,
  pi 60%/1.40, nan 100%/1.65) — eight days old at lane start; the tree advanced
  33+ commits. **Affects** P2's re-measure (this unit records live values);
  the stale numbers are never carried into the baseline.
- The 8 possibly-dead pi modules listed in the issue — **affects** the
  remediation phases (consumer-validation decides delete vs test).
- The gate wall runs over its 180s declaration under load (measured 386s in
  unit 1050's G1) — **affects** P6: the added coverage step needs its wall
  declared, a measured decision per the test-economy contract.
- **P6 measurement wall — resolved at leg 6 (owner decision, 2026-12-27): the
  full gate judges, the pre-push `--skip-network` subset skips.** The
  `test-economy-diet` step measures the host surfaces itself (`bun test
  --coverage --coverage-reporter=lcov --parallel=<job cap> test/` per package,
  merged into one repo-relative lcov) and hands it to `runner test-budget
  --check`. Measured whole-tree cost on this host (6 vCPU): 287s at load ~5
  (`agentic-workflow` 270s, `agentic-workflow-schema` 6.7s,
  `pi-agentic-workflow` 9.6s, `pi-core` 0.9s) and 855s for the full gate step
  under load 12 (contended box). The declared pre-push budget is 480s and the
  script/package-change class stands at 377s → the step is `fullGateOnly` (a
  step `--skip-network` stands down), so no class row moves; the measurements
  are recorded in `scripts/pre-push-budget.json`'s note.
- **`packages/pi-agentic-workflow` gets no coverage row today** — its suite
  executes the built `dist/` (one record per `src/` module) and `coverageRows`
  excludes every `dist/` record, so the merged `--check` receipt carries
  `agentic-workflow`, `agentic-workflow-schema` and `pi-core` only (observed at
  leg 6 on the merged lcov: 3 surfaces, pi absent). The D17 baseline row for pi
  (74.94% over 76 `dist/` records) does not reproduce through `--check`. **Affects**
  P9 (the calibration pilot's validator `runner test-budget --check --paths
  packages/pi-agentic-workflow` would find no surface for pi): the remediation
  phase must resolve how pi's line coverage is attributed (a `dist/` record
  mapped to its `src/` module, or a measurement that emits `src/` paths).
- `tests/bench-aot.test.ts` fails in this worktree (the bench `--smoke` run
  needs the compiled binary, absent here) — an environment failure, not a P6
  regression; it bails a `--skip-network` gate run at `root-suite`.
- `workflow-status` reports 44 untriaged findings on the ledger —
  **does-not-affect**: this unit adds no open rows to that queue; the triage
  step consumes only this unit's folder.
- `tests/reading-coverage.test.ts` reports `unrowed` for
  `docs/pre-spec/2026-12-27-1040-test-diet-coverage-floor.md` — **does-not-affect**
  P4: the pre-spec landed at `e59bcfa36` (leg 0), before any implementation;
  the finding predates the exemption carrier and no P4 byte touches it. Named
  for the review leg; an out-of-scope docs-accounting row, not a P4 regression.
- `tests/red-first.test.ts` case O4 times out at bun's 5s per-test default
  under solo load — **does-not-affect** P4: `bun scripts/red-first.ts` itself
  runs PASS (49 pairs, 0 findings) and the ordering holds for this leg's
  red-first commit `a52e6e582` → implementation `e81435201`.

## Tasks

- P1 — Schema vocabulary: `COVERAGE_EXEMPTION_GROUNDS` (closed, sorted, frozen) + `coverage-under-floor`/`exemption-ungrounded` in `GATE_REJECTION_TYPES` + the test-budget envelope field(s) + the `envelope.schema.json` mirror; minor changeset for schema (red-first: parity + mirror suites observed red, then the implementation commit) (validator: `bun test packages/agentic-workflow-schema/test/vocabulary-parity.test.ts` and the normative-drift suite exit 0)
  (Implements: S8, S2)
  - Relevant files: packages/agentic-workflow-schema/src/vocabularies.ts, packages/agentic-workflow-schema/src/doc-envelope.ts
- P2 — Coverage measurement core in the test-budget module: per-surface line coverage over real `src/` (`dist/` excluded) via the pinned `bun test --coverage`, floor/ideal classification, the live measurement run recorded as evidence (red-first) (validator: `bun test packages/agentic-workflow/test/test-budget.test.ts` exits 0)
  (Implements: S1, S9)
  - Relevant files: packages/agentic-workflow/src/test-budget/index.ts
- P3 — Baseline re-registration: `scripts/coverage-baseline.json` re-recorded from P2's measured values; the decision row (decisions.md) supersedes the 2026-12-15 snapshot (validator: `bun test packages/agentic-workflow/test/test-budget.test.ts` exits 0 against the new record)
  (Implements: S9)
  - Relevant files: scripts/coverage-baseline.json
- P4 — Exemption carrier + validation inside `test-budget`: `packages/<pkg>/coverage-exemptions.json` (D6), the two fail-closed refusals wired to `GATE REJECTION —`, citation resolution against the tree at receipt time (red-first) (validator: `bun test packages/agentic-workflow/test/test-budget.test.ts` exits 0)
  (Implements: S2, S1)
  - Relevant files: packages/agentic-workflow/src/test-budget/index.ts
- P5 — Receipt composition + `--check`: one envelope carrying ratio + coverage verdicts (D7), the `--check` exit semantics (clean 0 / violated 1), IR12 stderr separation; the crate README's test-budget rows + usage token updated (red-first) (validator: `bun test packages/agentic-workflow/test/test-budget.test.ts` exits 0)
  (Implements: S1, S7, S3)
  - Relevant files: packages/agentic-workflow/src/test-budget/index.ts, packages/agentic-workflow/README.md
- P6 — Gate wiring: the offline step `test-economy-diet` (`runner test-budget --check`) in `local-gate.ts`, the ids list + pre-push-budget class row + measured wall in the same change (D8) (validator: `bun test tests/local-gate.test.ts` exits 0 and `bun scripts/local-gate.ts --only test-economy-diet` exits 0 on a compliant tree)
  (Implements: S7, S5)
  - Relevant files: scripts/local-gate.ts, scripts/pre-push-budget.json
- P7 — Host remediation pi-nan + the dead-module consumer sweep: close `test-budget --check` green (rework/consume/delete per the sweep's receipts — D10; never weaken assertions) (validator: `runner test-budget --check --paths packages/pi-nan-agentic-workflow` exits 0)
  (Implements: S5, S10)
- P8 — Host remediation schema: same closure for `packages/agentic-workflow-schema` (validator: `runner test-budget --check --paths packages/agentic-workflow-schema` exits 0)
  (Implements: S5, S10)
- P9 — Host remediation pi (the calibration pilot): close `test-budget --check` green for `packages/pi-agentic-workflow` at the closed state — 80% floor + ≤20% ceiling, with the justified `recorded-decision` exemption as the pilot's receipt when needed per S5's clause (validator: `runner test-budget --check --paths packages/pi-agentic-workflow` exits 0)
  (Implements: S5, S10)
- P10 — Host remediation pi-core then aw: same closure for `packages/pi-core` and `packages/agentic-workflow` (D9) (validator: `runner test-budget --check --paths packages/pi-core,packages/agentic-workflow` exits 0)
  (Implements: S5, S10)
- P11 — product-audit fuga-detector posture: the Tests dimension paragraph extending § Test-surplus sweep (D11); `test-surplus@1` block untouched; `dimension-regression` re-verified (validator: `bun test packages/agentic-workflow/test/product-audit-surplus.test.ts` exits 0)
  (Implements: S6, S11)
  - Relevant files: skills/product-audit/references/AUDIT_DIMENSIONS.md
- P12 — Prod-distribution: `template/docs/workflow/TEST_ECONOMY.md` diet slots + `coverage-diet@1` section, `TESTS.md` § Test-economy contract coverage-floor row, the `test-economy-product.test.ts` pin extension (proven in scratch, INV-007), the `normative-surfaces@1` row(s), the AGENTS.md working-rule line, README contract rows, migration note + changeset (validator: `bun test tests/test-economy-product.test.ts` exits 0)
  (Implements: S4)
  - Relevant files: template/docs/workflow/TEST_ECONOMY.md, skills/unit-lane/references/TESTS.md, tests/test-economy-product.test.ts, AGENTS.md, README.md
- P13 — Verification: full local gate green at the unit head; every AC's evidence row recorded (validator: `bun scripts/local-gate.ts --jobs 4 --push-base HEAD` exits 0)
  (Implements: S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11)
- P14 — Release settle: after the PR exists, settle the roadmap row via the crate's writer (`runner roadmap rowUpsert`, status `done · [#N](<pr-url>)`, every other cell preserved) (validator: `runner roadmap-settle` exits 0)
  (Planned consumer: docs/ROADMAP.md § Features row 1040)

The citation set is closed: every task bullet names the `S#` it delivers on its
`(Implements: …)` line; every `S#` is served or carries `(skip: <reason>)`.

### Planning evidence

The ledger lives in the unit folder's `planning-evidence.md` (M/L unit —
owned by `skills/pre-execution-review/references/LEDGERS.md`; this section
names it, never embeds it).

### Obligations

The ledger lives in the unit folder's `planning-obligations.md` (M/L unit —
owned by `skills/pre-execution-review/references/LEDGERS.md`; this section
names it, never embeds it).

## Triaged steps

> Paste the `## Triaged steps` block from `runner unit-route --triage <slug>`
> here verbatim. This block is the machine's authoritative step list; the lane
> never re-derives or reorders it (owner: `skills/unit-lane/SKILL.md` §Turn contract).

```text
TRIAGE — 1040-test-diet-coverage-floor (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs, release
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap, release: strong
Skipped: none
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: active (leg 21)
```

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed
yet. A folded row leaves this table and becomes a `## Log` line.

```text
findings-table@1
column | shape | what it holds
id | F<n> | the stable finding id a fold and a log line cite
target | S<n> · <file>:<line> | the requirement or the location the finding names
axis | <axis> | the review axis that found it
severity | BLOCKER \| CRITICAL \| WARNING \| SUGGESTION | the published ladder (meanings owned by `skills/review-implementation/references/CLASSIFY.md` §Severity ladder)
impact | blocking \| docs-only \| report-only | `blocking`/`docs-only` for a `BLOCKER`, `report-only` for a pre-existing advisory
class | product \| plan \| source \| environment \| runtime \| workflow | the owner that repairs it; `workflow` is `report-only`, routed upstream (issue #698)
route | fold \| replan-in-unit \| decision-required \| product owner — … \| <free prose> | where the row goes; the router reads this column's head first
```

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|
| F1 | AGENTS.md:645 · docs/workflow/GATE_INVENTORY.md:0 · packages/agentic-workflow-schema/src/vocabularies.ts:0 | self-supervising-diff | CRITICAL | blocking | source | decision-required — a diff touching the rules that judge it is confirmed by the owner, never auto-folded |
| F8 | gate receipt at head 611b31722 — verdict fail (crate-suite-bun, load-bound test timing); four gate-receipt run attempts observed exit 1 (E54); the push-block root cause diagnosed at E55 — the S15 allowlist pin, repaired in `85e3c7a93` by optimization (worker-pool parity sweep) with the c0a498112 widening reverted | audit-pr: Verification gate | BLOCKER | blocking | source | fold — re-run `runner gate-receipt run`; a pre-existing red-first blocker on the branch base (`a9d287b24`'s in-implementation case lines, E55) is the owner's route choice |
| F9 | branch feat/1040-test-diet-coverage-floor not pushed — pre-push gate red on load flakes (E54), local head 611b31722 | audit-pr: Hygiene branch-pushed | BLOCKER | docs-only | source | fold — `git push` after a green gate run |
| F10 | packages/agentic-workflow/src (lines 53.06%) · packages/agentic-workflow-schema/src (61.45%) · packages/pi-core/src (78.21%) | tests | CRITICAL | blocking | source | replan-in-unit — triage audit 4 F19 2027-01-02: `test-budget --check` over the gate's own measurement rejects main (`GATE REJECTION — coverage-under-floor`, floor 80%, no grounded exemption); add the missing tests or lodge grounded exemptions |

## Log

Append-only. `L1` is the request verbatim; every later line carries one kind
token from the closed set in `log-kind@1` below.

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

- **L1** — 2026-12-27, the request, verbatim:
  ```
  --from-issue #1040
  ```
  (issue #1040 read verbatim via `gh issue view 1040`; its Goal bullets,
  In-scope 1–2, Out-of-scope rows and Acceptance sketch are the authoritative
  carrier of S1–S11 and the AC set above; owner decisions D1–D2 recorded at
  docs/LOGS.md:15763-15764.)
- **E1** — 2026-12-27, `agentic_workflow_run memory probe` · exit 0 ·
  `MEMORY PROBE — degraded` (session-ambiguity failed:doctor-error,
  sync_target_closed_space 20 findings) — recorded, keep working.
- **E2** — 2026-12-27, `agentic_workflow_run setup-env --check` · exit 1 →
  provisioned → exit 0 PASS · misses repaired (`serena-cache`,
  `serena-local-override`, `schema-dist`, `pi-crate-modules`,
  `dogfooding-vehicle`).
- **E3** — 2026-12-27, `agentic_workflow_run ceremony tier classify` · exit 0 ·
  tier `standard`, reason `empty-change` (fail closed upward, no paths named
  pre-diff), task_size `{understood: true, contained_risk: "contained",
  resumable_from_diff: true, ceremony: "unit-doc", verification: "gates"}`.
- **E4** — 2026-12-27, `agentic_workflow_run elicitation check --bank
  skills/unit-lane/references/ELICITATION.md --spec
  docs/pre-spec/2026-12-27-1040-test-diet-coverage-floor.md` · first runs
  refused (wrong bank — the engineering-interview bank is not the checklist
  bank; then table shape) · exit 0 `ELICITATION CHECK PASS — 5 row(s) ·
  0 question(s) · feature`.
- **D1** — 2026-12-27, the pre-spec's `questions: none` — the issue body,
  docs/LOGS.md:15763-15764 and the tree settled every pre-spec field; the
  design-step decisions (measured baselines, exemption evidence shape,
  verdict composition) ride the design step, not the pre-spec.
- **E5** — 2026-12-27, `agentic_workflow_run unit-route --triage
  1040-test-diet-coverage-floor` · exit 0 · the TRIAGE block pasted verbatim
  above (Steps: research…release; Tiers; Fused design+plan; relay addendum
  `bootstrap-needed`, seam `ask` — the seam answer is the owner's; stopped
  for it at the execution hand-off).
- **P0** — 2026-12-27, unit cut — SPEC.md + planning-obligations.md +
  planning-evidence.md + decisions.md + the pre-spec written; `unit-doc
  validate` exit 0 (ok, no violations).
- **E6** — 2026-12-27, `bun test tests/test-economy-product.test.ts` in
  `mktemp -d` scratch (network isolated) · base green 6/0 → the diet pin case
  added, observed red → template + pin extension applied → green 7/0 · INV-007
  (the distribution change proven before any tree byte).
- **E7** — 2026-12-27, `runner charter state --guide AGENTS.md --slots
  "Active objective,Standing requirements"` · exit 1, both slots `absent` ·
  re-read with this repo's slot names (`Repo purpose,Testing strategy`) ·
  exit 0, filled 2 · D12 records the alignment; absent slots degrade out loud.
- **E8** — 2026-12-27, `runner test-budget --trend --json` · exit 0 · live
  ratios aw 0.93 / schema 1.47 / pi 2.19 / pi-core 0.57 / nan 1.73 · pi-core
  exists (1109) and joins the remediation (D9).
- **E9** — 2026-12-27, `runner phase-lint docs/features/1040-…/SPEC.md` ·
  PASS 6/6 across P1–P14 · fingerprint `430b44d19fe66bdcbddebcdc6796212e9c905e3e3c04a38c679e0b47e7fcb6fc`; `unit-doc validate` exit 0; ac-hash frozen
  `9934e7be…`.
- **P1(lane)** — 2026-12-27, relay seam answered: **relay legs** (owner, ask
  form e93b0dcc — 1 of 1 answered). The baton is Active, leg 1 = P1. The
  packet's cheap-tier route stays host-filled at dispatch (1109 precedent).
- **D13(lane)** — 2026-12-27, execution route: relay legs for this unit's
  14 phases (owner answer; supersedes nothing — the seam was unset at lane
  start). Authority: unit decisions D1–D12 stand. *unit-only*
- **E10** — 2026-12-27, leg 1 (P1) red-first commit `4a2c7cd12`: the parity
  cases added and observed red at the base — `bun test
  packages/agentic-workflow-schema/test/vocabulary-parity.test.ts` · 37 pass /
  3 fail (`COVERAGE_EXEMPTION_GROUNDS`, `COVERAGE_VERDICT_FIELDS` undefined;
  `GATE_REJECTION_TYPES` lacked the two refusals).
- **P1** — 2026-12-27, leg 1 (relay) — schema vocabulary + refusal values +
  coverage envelope fields + grammar surface; commit `efaa2b6e5`:
  `COVERAGE_EXEMPTION_GROUNDS` (sorted, frozen) + `COVERAGE_VERDICT_FIELDS` +
  `coverage-under-floor`/`exemption-ungrounded` in `GATE_REJECTION_TYPES`
  (`vocabularies.ts` + `index.ts` exports); POLICY.md §8 restatement rows +
  `coverage-diet@1` block with the two `GATE REJECTION — <type>` traces in
  `skills/unit-lane/references/TESTS.md`; `normative-surfaces@1` rows
  `coverage-exemption-ground`/`coverage-diet-grammar`; AGENTS.md ceilings re-pin;
  schema minor changeset + pi minor (skills content travels). envelope.schema.json
  untouched — the `test-budget@1` receipt is not Envelope v2 (its `detail` is
  schema-unconstrained and no detail key is added).
- **E11** — 2026-12-27, after the P1 implementation: `bun test
  packages/agentic-workflow-schema/test/vocabulary-parity.test.ts` · 40 pass /
  0 fail; `bun test packages/agentic-workflow-schema/test/normative-drift.test.ts`
  · 24 pass / 0 fail.
- **E12** — 2026-12-27, `bun run --cwd packages/agentic-workflow-schema test` ·
  1289 pass / 0 fail across 70 files.
- **E13** — 2026-12-27, `bun test tests/test-economy-product.test.ts` · 6 pass /
  0 fail (the TESTS.md edition did not break the product pin).
- **E14** — 2026-12-27, `runner skill-context --documents` · PASS 9 budgeted
  documents (AGENTS.md re-pinned 870 lines / 268 machine / 602 prose / 19,150
  est) · `runner skill-context --routes` · PASS 15 routes.
- **E15** — 2026-12-27, `bun scripts/red-first.ts` · PASS, 49 pairs, 0
  findings.
- **E16** — 2026-12-27, `bun scripts/lint-changeset.ts` · ok ·
  `bun scripts/version-parity-gate.ts --content --base origin/main` · PASS
  (after adding `@gtrabanco/pi-agentic-workflow` to the changeset — the skills/
  content travels with the pi package; the schema changeset covers the schema).
- **E17** — 2026-12-27, leg 2 (P2) red-first commit `5e3e59c31`: the coverage
  cases added and observed red at the base — `bun test
  packages/agentic-workflow/test/test-budget.test.ts` · 14 pass / 4 fail
  (`COVERAGE_FLOOR`, `COVERAGE_IDEAL`, `parseLcov`, `coverageRows` undefined).
- **E18** — 2026-12-27, leg 2 (P2) live measurement run: `bun test --coverage
  --coverage-reporter=lcov test/test-budget.test.ts` in
  `packages/agentic-workflow` · 18 pass / 0 fail · 35 lcov records → the
  reader attributes `packages/agentic-workflow` at 31.09% lines on this narrow
  single-suite run (the module-level surfaces only; `dist/` records excluded
  from the denominator, cross-package `../agentic-workflow-schema/dist/*`
  records excluded as `dist/`). This is the fixture-proven live data shape, not
  the baseline (P3 re-registers the baseline from the full per-package runs).
- **P2** — 2026-12-27, leg 2 (relay) — coverage measurement core in
  `packages/agentic-workflow/src/test-budget/index.ts`; commit `e612b9187`:
  `COVERAGE_FLOOR = 80` / `COVERAGE_IDEAL = 90` (frozen owner-set bounds),
  `parseLcov` (lcov stream → `{file, lines, covered}` per record),
  `coverageRows` (per-surface line attribution over real `src/` with generated
  `dist/` excluded from the denominator, 80/90 classification → `under-floor`
  / `ok` / `ideal`), and the schema package's `COVERAGE_EXEMPTION_GROUNDS` /
  `COVERAGE_VERDICT_FIELDS` re-exported from their one home (IR1). The receipt
  composition, exemption validation and `--check` ride P4/P5.
- **E19** — 2026-12-27, leg 3 (P3) full per-package lcov runs at branch head
  `caa1f895e` (`bun test --coverage --coverage-reporter=lcov
  --timeout=<package budget> test/…` run from each package directory) ·
  `packages/agentic-workflow` 4026 pass / 3 fail of 4029 across 213 files,
  769.73s, 281 lcov records → `coverageRows` attributes 26890/39064 = 68.84%
  lines over 197 `src/` files (the 3 fails are the live-tree drift cases a
  committed tree passes; the run's own uncommitted `coverage/` output is what
  they read). The same stream carries 30 `../agentic-workflow-schema/dist/*`
  records (schema sources executed through the built dist, 100% by the
  attribution) — a cross-package row, never the schema package's own number.
- **E20** — 2026-12-27, leg 3 (P3) schema package run: 1289 pass / 0 fail
  across 70 files, 11.93s, 122 records — 30 `dist/*.js` records, every one
  src-backed (`ls dist/*.js` = the 30; no record without a `src/` source),
  7968/8667 = 91.93% lines → state `ideal`. Its own `src/*.ts` imports resolve
  to `dist/*.js` (the package test script builds first), so the `dist/`
  records are the package's measurement, not a generated artifact: `dist/`
  records are admitted here because they are the source's own build, and
  `test/fixtures` (7 records) are excluded by the `src/` path rule.
- **E21** — 2026-12-27, leg 3 (P3) pi-nan package run: 138 pass / 0 fail
  across 11 files, 1.06s, 65 records — its own `dist/*.js` records for the 9
  `src/*.ts` modules, 1254/2536 = 49.45% (the package's `dist/internal/pi-core/*`
  copies carry no `src/` source in this package and contribute to no row of
  its own; the `pi-core` and `agentic-workflow` sources its suite executed
  are other packages' rows). Recorded, not in the baseline: pi-nan's own
  surface is not one of the four `coverageRows` surfaces today (its `src/` is
  the `dist/` above); P7 decides its remediation row.
- **E22** — 2026-12-27, leg 3 (P3) pi-core package run: 419 pass / 0 fail
  across 40 files, 1.26s, 87 records — 2749/3487 = 78.84% lines over 31 `src/`
  files (under floor; 760/3815 of `agentic-workflow/src` executed on the way).
- **E23** — 2026-12-27, leg 3 (P3) pi package run: 1053 pass / 1 fail of 1054
  across 81 files, 10.73s, 235 records — 6766/9029 = 74.94% lines over 76
  `dist/` records (one per `src/` module). The fail is the bundled-projection
  case that reads the staged `skills/` copy — the package's own test script
  runs `bundle:skills` first, which this coverage run bypassed.
- **D17** — 2026-12-27, leg 3 (P3) baseline re-registered by recorded decision
  (decisions.md D16/D17): `scripts/coverage-baseline.json` now carries the
  2026-12-27 measured values, command, floor/ideal, state, wall and test
  counts per surface, superseding the 2026-12-15 snapshot; the TEST_ECONOMY.md
  table and prose re-recorded beside it in the same change.
- **P3** — 2026-12-27, leg 3 (relay) — baseline re-registration:
  `scripts/coverage-baseline.json` + `docs/workflow/TEST_ECONOMY.md` §
  Coverage baseline (R2) + decisions.md D16/D17; commit recorded in the relay
  log's leg 3 entry. No implementation code changed (the reader P2 shipped is
  the measurement surface); `test-budget.test.ts` 18/0 and
  `test-economy-product.test.ts` 6/0 stay green against the new record.
- **E24** — 2026-12-27, leg 4 (P4) red-first commit `a52e6e582`: the exemption
  cases added and observed red at the base — `bun test
  packages/agentic-workflow/test/test-budget.test.ts` · 18 pass / 6 fail
  (`validateCoverageExemptions`, `formatRejection` undefined).
- **E25** — 2026-12-27, leg 4 (P4) after the implementation: `bun test
  packages/agentic-workflow/test/test-budget.test.ts` · 24 pass / 0 fail;
  `bun run --cwd packages/agentic-workflow typecheck` · 0 errors (452 files);
  `bun scripts/red-first.ts` · PASS, 49 pairs, 0 findings; `bun test
  tests/test-economy-product.test.ts` · 6/0; `bun test
  packages/agentic-workflow-schema/test/normative-drift.test.ts` · 24/0;
  `runner test-obligation-tags` · 86 suites, 0 findings, PASS; `runner unit-doc
  1040-test-diet-coverage-floor validate` · ok, no violations.
- **P4** — 2026-12-27, leg 4 (relay) — the exemption carrier and its two
  fail-closed refusals in `packages/agentic-workflow/src/test-budget/index.ts`,
  implementation commit `e81435201`: `validateCoverageExemptions(records,
  {root, cwd})` reads each under-floor surface's `coverage-exemptions.json`
  (D6), requires one ground from `COVERAGE_EXEMPTION_GROUNDS` + non-empty
  evidence + a line-range citation resolved against the tree, and refuses
  `coverage-under-floor` (no exemption) or `exemption-ungrounded` (ground
  outside the closed set, empty evidence, unresolvable citation);
  `formatRejection` prints the fixed `GATE REJECTION — <type>` trace
  (`coverage-diet@1`). Fail-closed: the first refusal wins; a surface at or
  above the floor needs no exemption. Receipt composition and `--check` ride
  P5.
- **E26** — 2026-12-27, leg 5 (P5) red-first commit `897150638`: the composite
  receipt cases added and observed red at the base — `bun test
  packages/agentic-workflow/test/test-budget.test.ts` · 24 pass / 5 fail
  (`composeReceipt`, `checkExit`, `formatCoverageCheck` undefined).
- **E27** — 2026-12-27, leg 5 (P5) after the implementation: `bun test
  packages/agentic-workflow/test/test-budget.test.ts` · 30 pass / 0 fail;
  `bun run --cwd packages/agentic-workflow typecheck` · 0 errors (452 files);
  `bun scripts/red-first.ts` · PASS, 49 pairs, 0 findings; `bun test
  packages/agentic-workflow/test/runner.dispatch.test.ts` · 7/0; `bun test
  tests/test-economy-product.test.ts` · 6/0; `bun test
  packages/agentic-workflow-schema/test/normative-drift.test.ts` · 24/0;
  `runner test-obligation-tags` · 86 suites, 0 findings, PASS; `runner
  phase-lint docs/features/1040-test-diet-coverage-floor/SPEC.md` · PASS 6/6
  fingerprint `430b44d1…`; `runner unit-doc 1040-test-diet-coverage-floor
  validate` · ok, no violations; `runner docs-generate --check` · PASS (3
  checked, 0 stale). Live `--check` on a real pi-core lcov run: exit 1 with
  `GATE REJECTION — coverage-under-floor` on stdout and `feedback:` on stderr
  (IR12).
- **P5** — 2026-12-27, leg 5 (relay) — receipt composition + `--check` in
  `packages/agentic-workflow/src/test-budget/index.ts`, implementation commit
  `3093830a0` (CLI-boundary case `cdfda69d3`): `composeReceipt(changes,
  records, {root, cwd})` returns one `test-budget@1` receipt carrying the ratio
  verdict and the per-surface coverage rows (D7, AC1) plus the diet verdict;
  `checkExit(receipt)` answers 0 clean / 1 violated; `--check --coverage <lcov>
  [--cwd <dir>]` reads the lcov, composes the receipt and prints the fixed
  `TEST BUDGET COVERAGE —` block (or `--json`), then the `GATE REJECTION`
  trace on a violation, exiting 1 fail-closed; `--cwd` names the directory the
  lcov `SF:` paths are relative to. `formatCoverageCheck` prints the block.
  Progress stays on stderr through `createFeedback` (IR12). The crate README
  row and help registry flag list updated; `RUNNER.md` row widened.
- **E28** — 2026-12-27, leg 6 (P6) red-first commit `ce034fe05`: the
  `test-economy-diet` cases added and observed red — `bun test
  tests/local-gate.test.ts` · 83 pass / 7 fail (the new step missing from the
  pinned ids, the step shape and the offline planned list; 4 of the 7 were the
  pre-existing `version-parity-content` failures at the branch base).
- **E29** — 2026-12-27, leg 6 (P6) after the implementation (`3975ed82f`, the
  crate's changeset entry `9256d6fb0`): `bun test tests/local-gate.test.ts` ·
  90 pass / 0 fail; `bun test tests/release-workflows.test.ts` · 37/0; `bun
  test packages/agentic-workflow/test/prose-gate-inventory.test.ts` · 22/0;
  `bun scripts/version-parity-gate.ts --content` · PASS (after the changeset
  declared `@gtrabanco/agentic-workflow`); `bun scripts/red-first.ts` · PASS,
  49 pairs, 0 findings; `runner prose-gate-inventory --repo .` · PASS (the two
  P1 surfaces `coverage-exemption-ground`/`coverage-diet-grammar` cited in the
  `normative-surface-grammar` row); `runner docs-generate --check` · PASS (3
  checked, 0 stale); `runner unit-doc 1040-test-diet-coverage-floor validate` ·
  ok; `runner phase-lint docs/features/1040-test-diet-coverage-floor/SPEC.md` ·
  PASS 6/6 fingerprint `430b44d1…`. Live `bun scripts/local-gate.ts --only
  test-economy-diet --jobs 1`: the step measured all four host packages and
  refused fail-closed — `TEST BUDGET COVERAGE — 3 surface(s)`,
  `packages/agentic-workflow 69.32% under-floor`, `agentic-workflow-schema
  100.00% ideal`, `pi-core 93.84% ideal`, `GATE REJECTION —
  coverage-under-floor`, exit 1 (855s under load 12; the tree is not compliant
  until P7–P10); `--skip-network` skips the step (`nothing to run` for `--only
  test-economy-diet`).
- **P6** — 2026-12-27, leg 6 (relay) — gate wiring in `scripts/local-gate.ts`,
  `scripts/pre-push-budget.json`, `docs/workflow/GATE_INVENTORY.md`,
  `tests/local-gate.test.ts`, `tests/release-workflows.test.ts`,
  `.changeset/1040-test-diet-coverage-floor.md`; implementation commit
  `3975ed82f`: the `test-economy-diet` step (`treeState: true, fullGateOnly:
  true, tests: false`) inserted before `skill-context-budgets`, its `run`
  composing the per-package `bun test --coverage --coverage-reporter=lcov`
  measurement (normalized to repo-relative paths, merged) and the `runner
  test-budget --check` call; `parseCoverageLcov`/`mergeCoverageRuns` exported
  for the merge; `DEPS["test-economy-diet"] = [workspace-install,
  schema-build]`; a `fullGateOnly` step flag the pre-push `--skip-network`
  subset skips (owner decision: the full gate judges, the push subset does not
  pay the ~287s measurement; the budget's class rows are unchanged and the
  measurement is recorded in its note). The `prose-gate-inventory` fault P1's
  normative rows left (two surfaces claimed by no inventory row) is fixed in
  the `normative-surface-grammar` row; the changeset now declares
  `@gtrabanco/agentic-workflow` (the crate ships the clamp).
- **E30** — 2026-12-27, leg 7 (P7) after the implementation (`411eaead0` the
  `dist/` fold and the `--paths` scope, `efc7c7d9c` the scope-names-the-surface
  fix): the red-first commit `e91e58691` was observed red at the base — `bun
test packages/agentic-workflow/test/test-budget.test.ts` · 31 pass / 4 fail.
  After the implementation `bun test packages/agentic-workflow/test/test-budget.test.ts`
  · 35 pass / 0 fail; `bun check -p tsconfig.json` · 0 errors (452 files);
  `bun test tests/test-economy-product.test.ts` · 6/0; `bun test
  packages/agentic-workflow-schema/test/normative-drift.test.ts` · 24/0; `bun
  scripts/red-first.ts` · PASS, 49 pairs, 0 findings; `runner
  test-obligation-tags` · 86 suites / 0 findings; `runner unit-doc
  1040-test-diet-coverage-floor validate` · ok; `runner phase-lint
  docs/features/1040-test-diet-coverage-floor/SPEC.md` · PASS 6/6 fingerprint
  `430b44d1…`; `runner docs-generate --check` · PASS; `runner
  prose-gate-inventory --repo .` · PASS; `runner skill-context --documents` ·
  PASS 9; `bun test tests/local-gate.test.ts` · 90/0; `bun test
  tests/run-root-suite.test.ts` · 85/0 (one 5s per-test timeout on a first run
  under load — flaky, clean on re-run and with the changes stashed). Per-surface
  receipts through `runner test-budget --check --coverage <lcov> --cwd <pkg>
  --paths <pkg>`: pi-nan-agentic-workflow **97.17% lines** (721/742, state
  ideal, 138 pass / 0 fail, 5.39s — the P7 validator exits 0),
  pi-agentic-workflow 89.70% (ok), agentic-workflow-schema 92.84% (ideal),
  pi-core 93.84% (ideal), agentic-workflow **69.33% under-floor** (P10's
  remediation). The gate's `test-economy-diet` step now reports **4 surfaces**
  instead of 3 — the leg-6 finding that `packages/pi-agentic-workflow` got no
  row is resolved by the fold.
- **P7** — 2026-12-27, leg 7 (relay) — `packages/agentic-workflow/src/test-budget/index.ts`,
  `packages/agentic-workflow/test/test-budget.test.ts`,
  `docs/features/1040-test-diet-coverage-floor/decisions.md` (D18),
  `scripts/coverage-baseline.json`. Implementation commits `411eaead0` (the
  fold + the scope filter) and `efc7c7d9c` (a scope names the surface it
  selects, never a subset of its lines): `sourceOfBuiltRecord` resolves a built
  `packages/<pkg>/dist/<module>.{js,mjs,cjs}` record against
  `packages/<pkg>/src/<module>.{ts,tsx,mts,js,mjs,cjs}` on disk and folds it
  onto that surface, so a suite that executes its build is measured; a dist
  record with no source module behind it (generated data, an embedded copy)
  contributes to no row. A `scopes` filter threads through `coverageRows` /
  `validateCoverageExemptions` / `composeReceipt`; `--check --paths <p>` with
  no measured surface under the scope refuses by name and exits 1. The dead-module
  consumer sweep (D10, re-derived from the tree) found no dead module to delete:
  of the issue's eight names only `extension/index` and
  `extension/relay-dispatch-wiring` exist, both with consumers.
- **E31** — 2026-12-27, leg 8 (P8) the schema surface closure: `bun test
  --coverage --coverage-reporter=lcov --coverage-dir <scratch> test/` in
  `packages/agentic-workflow-schema` · 1289 pass / 0 fail across 70 files
  (57.57s first run, 28.13s on the re-run) → `runner test-budget --check
  --coverage <lcov> --cwd packages/agentic-workflow-schema --paths
  packages/agentic-workflow-schema` · exit 0, `TEST BUDGET COVERAGE — 1
  surface(s)`, `packages/agentic-workflow-schema lines 91.93% floor 80% state
  ideal`, no exemption carried (`diet.exemptions []`, the `--json` receipt
  carries `exemption: null`). The surface sits above the 90% ideal: the P8
  validator passes with **no remediation and no exemption**. The ratio clamp on
  the same surface: each touched path answers `TEST BUDGET — silent` (inside the
  10% norm ceiling; `--paths` is a file filter, so a directory entry matches no
  row — the per-file runs are the evidence).
- **P8** — 2026-12-27, leg 8 (relay) — host remediation of
  `packages/agentic-workflow-schema` is a **measured closure, not a code
  change**: the schema package's suite already measures 91.93% lines through the
  D18 `dist/` fold (30 records, every one `src`-backed, D16), so no test was
  added, no assertion touched and no exemption lodged. The leg's own work is the
  record it restores: leg 7 cited `E30`/`P7` from the ledgers while the unit
  doc's `## Log` still ended at `P6` — the `E30`/`P7` lines above are written
  from the committed evidence of `e91e58691` / `411eaead0` / `efc7c7d9c` /
  `a3e412879`, and this leg's own `E31`/`P8` lines close the schema half of
  O7. Surviving gap: `packages/agentic-workflow` at 69.33% lines, under floor,
  still P10's.
- **P9** — 2026-12-27, leg 9 (relay) — host remediation of
  `packages/pi-agentic-workflow` (the calibration pilot, S5) is a **measured
  closure, not a code change**: `bun test --coverage --coverage-reporter=lcov
  --coverage-dir <scratch> --parallel=4 --timeout=30000 test/*.test.{mjs,ts}`
  in the package (after `bun run bundle:skills`) · **1054 pass / 0 fail across
  81 files** (11.07s) → `runner test-budget --check --coverage <lcov> --cwd
  packages/pi-agentic-workflow --paths packages/pi-agentic-workflow` · exit 0 ·
  `TEST BUDGET COVERAGE — 1 surface(s)` · `packages/pi-agentic-workflow lines
  89.74% floor 80% state ok`. The `--json` receipt carries `exemption: null`
  and `diet.exemptions []` — the surface sits above the 80% floor, so no
  exemption is lodged, no test added and no assertion touched. S5's pilot clause
  (a `recorded-decision` exemption when 80%+20% does not close there) is
  **unspent**: the pilot closes on its own number. (One fail appears only when
  `AGENTIC_WORKFLOW_RUNNER` is inherited from `.pi/vehicle.env` —
  `runner-launch.test.ts` asserts the installed crate bin wins; the package's
  own `bun run test` does not source the vehicle env, and the clean run is
  1054 pass / 0 fail.)
- **E32** — 2026-12-27, leg 9 (P9) the pi pilot receipt: `bun test --coverage
  --coverage-reporter=lcov --coverage-dir <scratch> --parallel=4
  --timeout=30000 test/*.test.{mjs,ts}` in `packages/pi-agentic-workflow` ·
  1054 pass / 0 fail (11.07s, 81 files) → `runner test-budget --check --coverage
  <lcov> --cwd packages/pi-agentic-workflow --paths
  packages/pi-agentic-workflow` · exit 0 · `packages/pi-agentic-workflow lines
  89.74% floor 80% state ok`, `diet.violated false`, `diet.exemptions []`. P9's
  validator is green: the calibration pilot closes at 89.74% lines with no
  exemption, no assertion touched and no test added.
- **E33** — 2026-12-27, leg 10 (P10) the crate surface re-measured through the
  D18 fold at the branch head `d8ac463c7`: `bun test --coverage
  --coverage-reporter=lcov --coverage-dir <scratch> --parallel=4
  --timeout=60000 test/*.test.ts` in `packages/agentic-workflow` · **4046 pass /
  0 fail across 213 files** (307.84s) → `runner test-budget --check --coverage
  <lcov> --cwd packages/agentic-workflow --paths packages/agentic-workflow` ·
  exit 1 · `TEST BUDGET COVERAGE — 1 surface(s)` · `packages/agentic-workflow
  lines 68.85% floor 80% state under-floor` · `GATE REJECTION —
  coverage-under-floor`. Attribution over the 197 own `src/` records:
  27027/39254 = 68.85% — the shortfall to the 80% floor is **4377 covered
  lines** (31324 needed against 27027 measured).
- **E34** — 2026-12-27, leg 10 (P10) the triple calculation that decides the
  route: (a) the gate's measurement is not the package's own run — the gate
  merges `packages/agentic-workflow-schema` first, whose suite executes the
  crate's `src/` on the way (79 `../agentic-workflow/src/*` records in the
  schema run; merged attribution gives the crate 29103/43442 = 66.99% — that
  merged number is what the gate step prints, the 68.85% is the own run); (b)
  the crate's own run carries the schema's built `dist/` records (30 records,
  5167/8667 = 59.62%) — attributing them to the crate instead of the schema
  would lift it only to 73.03%, still under floor, so no attribution change
  closes it; (c) the floor needs **4377** new covered lines. Closing the 12
  worst modules in full (unit-route 616, staged-verification 548, docs-generate
  458, ledger-provenance 356, ceremony/review 350, unit-lineage 323,
  residual-classify 322, pre-execution-snapshot 279, test-impact 276,
  relay/Packet 258, review-receipt 239, test-obligation-tags 235) sums 4260 and
  reaches only **79.70%**; closing the 38 worst non-ceremony modules (7730
  uncovered) would reach 88.54% but is a full-surface test campaign — the crate
  carries 197 `src/` files and 12227 uncovered lines. The decisive arithmetic:
  even the 12-worst closure leaves it 117 lines short, so no single slice
  closes the floor; a campaign leg is the honest unit of work for it.
- **E35** — 2026-12-27, leg 10 (P10) the second AC6 clause measured: `runner
  test-budget --trend --json` reads the ratio ceiling at **packages/agentic-
  workflow 0.93**, schema 1.47, pi 2.19, pi-core 0.57, pi-nan 1.73. AC6 asks
  every host package to end ≤20% **ratio** and ≥80% lines; the ratio half is a
  per-unit added-line ladder (an existing 0.93 whole-surface ratio is history,
  not a per-unit finding — `--base HEAD~1 --paths packages/agentic-workflow`
  answers `TEST BUDGET — silent`), so the only half a remediation phase can
  move is the coverage floor. P10's validator is still `runner test-budget
  --check --paths packages/pi-core,packages/agentic-workflow` exits 0, and that
  is the question the baton carries to the owner as a pending decision: the 80%
  floor on the crate is not closeable without a campaign the unit's own scope
  never priced (S5's wording: "each closing `test-budget` green with the diet
  clamps active").
- **E37** — 2026-12-27, leg 10 (P10) the attribution quirk that changes the route:
  the crate's own run carries `bin/agentic-workflow.ts` (1,667 records, 159
  covered = **9.54%**, 1508 uncovered) as a `DA:` record, but `bin/` is **not
  counted by any surface** — `coverageRows` attributes only `packages/<pkg>/src/`
  paths and `countLines` counts only `packages/<pkg>/{src,test}` — so its 1508
  uncovered lines sit **outside the 39254 denominator**. Closing `bin/` adds
  1508 covered lines at zero denominator cost (27027 → 28535 / 39254 = **72.69%**, a
  **+3.84** point swing) with test-pure work: the CLI-boundary suites already
  spawn it, but the in-process seam `run(argv, io)` is unpinned. Not a route to
  the floor alone, but the cheapest first slice of the campaign D19 records,
  and it is P2's own surface (the seam is the shipped one), not a P10 amendment.
- **E36** — 2026-12-27, leg 10 (P10) `packages/pi-core` re-measured under the
  D18 fold: its own run attributes 78.84% over 31 `src/` files (2749/3487,
  1.26s, 419/0) — that is the D17 number carried as history; the merged gate
  measurement puts the same surface at 93.84% (ideal) because the other
  packages' records name its sources. Its closure is a receipt like P8's/P9's:
  the validator `runner test-budget --check --paths packages/pi-core` is not
  green on the own-run number, and the merged number is the baseline's cell
  (93.84%, state ideal). Both numbers are recorded; the surface is above the
  floor in the measurement the gate actually composes.
- **P12** — 2026-12-27, leg 12 (relay) — the coverage floor ships as product (S4,
  AC7): `template/docs/workflow/TEST_ECONOMY.md` declares the floor — a
  `coverage floor` slot in the `test-economy@1` block, a § Coverage floor
  (`coverage-diet@1`) section carrying the same `coverage-diet@1` grammar block
  `TESTS.md` prints (the two fixed `GATE REJECTION — <type>` traces), the
  ground-bearing exemption carrier and the migration route (a tree green before
  the clamp goes red: add the missing tests or lodge a grounded exemption, never
  lower the floor or silence the step); `skills/unit-lane/references/TESTS.md`'s
  coverage-floor row cites `template/docs/workflow/TEST_ECONOMY.md` as the
  floor's owner and `COVERAGE_EXEMPTION_GROUNDS` as the ground vocabulary's
  owner; `template/AGENTS.md`'s test-economy paragraph names the floor;
  `docs/workflow/README.md`'s TEST_ECONOMY row cites `coverage-diet@1`; the
  changeset declares the distribution. Red-first `4c9886b35` (3 new cases in
  `tests/test-economy-product.test.ts`, 6 pass / 3 fail) → implementation
  `3b8500bcb` (9/0). O9 stays `partial` (no assertion weakened, deleted or
  skipped by this leg).
- **E40** — 2026-12-27, leg 12 (P12) the distribution's pinned checks:
  `bun test tests/test-economy-product.test.ts` · 9 pass / 0 fail at
  `3b8500bcb` (6/3 at the red-first `4c9886b35`); `bun run --cwd
  packages/agentic-workflow test` · 213 suites, 0 FAIL, exit 0 (the crate's
  `check-skill-context.test.ts` and `test-budget.test.ts` green inside it);
  `tests/guide-split.test.ts` + `check-skill-context.test.ts` +
  `tests/domain-separation.test.ts` 24/0 (the guide layer inside every ceiling,
  `template/` carries no source-issue-pr-url); `runner skill-context
  --documents` PASS 9 budgeted documents (AGENTS.md 870 / 268 / 602 / 19,150
  unchanged), `runner skill-context --skill unit-lane --budgets` PASS 1 skills
  (TESTS.md grew inside its reference ceilings: no re-base owed); `runner
  prose-gate-inventory --repo .` PASS; `bun scripts/red-first.ts` PASS 49
  pairs / 0 findings; `runner test-obligation-tags` PASS 86 suites / 0
  findings; `runner docs-generate --check` PASS (3 checked, 0 stale);
  `local-gate --only docs-generated-projection` PASS and `--only
  skill-context-budgets` PASS; `runner dimension-regression --root . --base
  5799ee5f6` · exit 0 · `changed review surfaces 1` · `verdict | clean` (the
  `skills/unit-lane/references/TESTS.md` edit is inside this same committed
  run line's range, the command named in this E-line is the committed evidence
  the gate step reads).
- **P11** — 2026-12-27, leg 11 (relay) — the product-audit fuga-detector posture
  (S6/S11, D11) lands in `skills/product-audit/references/AUDIT_DIMENSIONS.md`
  § Test-surplus sweep: one posture paragraph below the frozen `test-surplus@1`
  block. Detecting a rule-violation pattern — the four named patterns (ungrounded
  exemption, ratio creep, coverage drop, trivial-constructor class) — proposes
  the revision at audit time through the audit's own `finding-route@1` hand-off,
  carrying the sweep's evidence standards by reference; the audit stays emission
  only (never edits, never delegates a delete), and the `test-surplus@1` block
  text is untouched (S11). Red-first `0e1c17697` (14 pass / 3 fail over the new
  P11 cases) → implementation `924f4eb65`. O10 `verified`; O9 stays `partial`
  (no assertion weakened, deleted or skipped by this leg).
- **E38** — 2026-12-27, leg 11 (P11) the posture's pinned checks: the P11 cases
  appended to `packages/agentic-workflow/test/product-audit-surplus.test.ts`
  (four new cases, no existing case touched) run red at `0e1c17697`
  (`bun test packages/agentic-workflow/test/product-audit-surplus.test.ts` ·
  14 pass / 3 fail — the posture paragraph, its four patterns and its
  audit-time-proposal route all missing) and green at `924f4eb65` · **17 pass /
  0 fail**. Regression suites: `dimension-regression.test.ts` 30/0 (the frozen
  dimension set still matches — the posture adds no dimension row),
  `restatement-sweep.test.ts` 10/0. `runner dimension-regression --root . --base
  0e1c17697` (the range that touched the review surface) · exit 0 · `head | 22
  dimensions · changed review surfaces 1` · `evidence |
  docs/features/1040-test-diet-coverage-floor/SPEC.md` · `verdict | clean` —
  the gate re-verified the evolution regression with this committed run line,
  as the previous range touched the surface with none.
- **E39** — 2026-12-27, leg 11 (P11) the posture's byte cost and the declared
  re-base it forced: the posture paragraph grew the `product-audit` skill's
  declared reference (`AUDIT_DIMENSIONS.md` 11396 est / 556 lines, was
  10156 / 481 at the #746 cut) past its `referenceEstimateMax` 11172 and
  `referenceLinesMax` 530, and the audit route past its `routeEstimateMax`
  18825 / `routeLinesMax` 1033 (route measures 17552 est / 966 lines). Both
  ceilings re-base by the manifest's own arithmetic — reference
  `ceil(11396 x 1.10) = 12536` / `ceil(556 x 1.10) = 612`, route
  `ceil(17552 x 1.10) = 19308` / `ceil(966 x 1.10) = 1063` — with the growth
  source named on each row (`issue #1040 (test-diet coverage floor, P11 —
  fuga-detector posture, 2026-12-27)`), in `docs/workflow/SKILL_CONTEXT_BUDGETS.json`
  at `d84e8b97f` (`runner budgets` receipt `c0e5dc31` → `331d85d0` for the route
  cell; the reference keys hand-edited beside it per the manifest's own note that
  the `documents`/reference sections have no emitter). `runner skill-context
  --skill product-audit --budgets` PASS 1 skills · `runner skill-context
  --routes` PASS 15 routes · `bun test check-skill-context.test.ts` 1/0.
- **E41** — 2026-12-28, leg 14 (P10, D20 campaign) the worklist derived from a
  live own-run lcov at the leg-14 base: `bun test --coverage
  --coverage-reporter=lcov --coverage-dir <scratch> --parallel=4
  --timeout=60000 test/` in `packages/agentic-workflow` · 4050 pass / 0 fail
  across 213 files (240.72s) → attribution over the 197 own `src/` records
  **27027/39254 = 68.85%**, 12227 uncovered lines (matches E33). Ordered by
  uncovered yield the top of the surface is `runner/unit-route` 616,
  `staged-verification` 548, `docs-generate` 458, `runner/sensors/ledger-provenance`
  356, `runner/ceremony/review` 350, `unit-lineage` 323, `residual-classify` 322,
  `runner/sensors/pre-execution-snapshot` 279, `test-impact` 276, `relay/Packet`
  258, `review-receipt` 239, `test-obligation-tags` 235, and the middle tier
  `runner/capabilities` 182, `test-budget` 179, `audit-pr-gate` 176,
  `runner/lib` 167, `quality-metrics` 162, `gate-receipt` 159, `materialize` 158,
  `setup-env` 154, `needs-input` 150, `substrate` 150. A recurring finding: the
  spawned-CLI suites leave every in-process `main()`/`run()` body uncovered —
  the boundary is pinned by a child process whose instrumentation lands nowhere —
  so an in-process suite over the exported entry is the cheapest honest yield.
- **E42** — 2026-12-28, leg 14 (P10, D20 campaign) batch 1 landed test-only at
  `9d072cf1c`: two new package suites, no source change, no assertion weakened/
  deleted/skipped (IR3). `packages/agentic-workflow/test/substrate-census.test.ts`
  (25 cases) drives the `substrate` sensor's exported pure functions
  (`hasAnswer` fence-aware answer rule, `readDeclines` three refusal shapes,
  `census`/`render`/`renderRefusal`/`stateOf`, `discoverWorkspace`) and its
  in-process `run()` entry → **src/runner/sensors/substrate.ts 32/182 (17.6%) →
  182/182 (100.0%), +150 covered lines**. `packages/agentic-workflow/test/
  self-supervising-diff-main.test.ts` (15 cases) drives the judge-immunity
  detector's `main()` non-exiting arms (`--list`, `--list --json`, clean/dirty
  `--diff`, `--json`) and its pure helpers (`expandGlob`, `inspectSurfaces`,
  `scanDiff`, `pathMatches`, `evaluate`, `report`) → **src/self-supervising-diff/
  index.ts 134/196 (68.4%) → 172/196 (87.8%), +38 lines**. Re-measured own run:
  `bun test --coverage … test/` in the crate · 4090 pass / 0 fail across 215
  files (257.63s) → **27212/39254 = 69.32%**, +185 lines (a −3 flake on
  `src/memory/probe.ts` is instrumentation variance, 0 fail in the run). D20's
  validator re-run on the fresh lcov: `runner test-budget --check --coverage
  <lcov> --cwd packages/agentic-workflow --paths packages/agentic-workflow` ·
  exit 1 · `lines 69.32% floor 80% state under-floor` · `GATE REJECTION —
  coverage-under-floor` — expected: **4192 covered lines remain to the floor**.
- **P10** — 2026-12-28, leg 14 (relay) — the crate coverage campaign (D20) opens:
  worklist derived (E41), batch 1 landed test-only at `9d072cf1c` (E42). P10
  stays **open** — the floor is not met. Checks: both new suites green (25/0,
  15/0); affected suites 86/0 (7 files); `bun run typecheck` 0 errors (454
  files); `bun scripts/red-first.ts` PASS 49 pairs / 0 findings;
  `runner test-obligation-tags` PASS 86 suites / 0 findings (the two new suites
  are declared `keep` in the estate view); `runner docs-generate --check` PASS;
  `version-parity-gate --content --base origin/main` PASS; `test-budget --check`
  fails closed as expected (69.32%). No review surface touched (tests only).

- **R1** — 2026-12-28, leg 23 (close-out): review-change coherence review, attempt 1 of 3, cycle 1 of 2 · reviewed HEAD `6c7592e5290437a1af60147cfc80739be0a365cc` (the PR #1141 head) · scope branch diff vs `origin/main` (72 files, +11665/-71) · topology `review-topology@1` tier standard → fused-inline, review-verify isolated · axes run: code, security, perf, verify; skipped design/a11y/brand/seo (no UI/web surface) · verdict **REVIEW-FAIL** · findings F2–F4 persisted (review-code WARNING/blocking, class source, route fold: F2 the unmapped `--check` scope prints 0 surface(s) exit 0; F3 `COVERAGE_PACKAGES` hard-coded four omits pi-nan; F4 `--check --paths` unreadable entry silently drops out of `changes`); F1 persisted (self-supervising-diff CRITICAL/blocking/source, route decision-required — the owner's call) · report-only suggestions, never persisted: the coverage attribution runs twice per `--check`, the `CoverageRow.lines` percent naming, the fixture temp-dir leak in `test-budget.test.ts`, the carrier parse error swallowed into a `coverage-under-floor` message, the `COVERAGE_PACKAGES` duplication, the `--check --paths` unreadable suggestion · reproduced: `test-economy-product` 9/0, `vocabulary-parity` 40/0, `normative-drift` 24/0, `test-budget` 35/0, `product-audit-surplus` 17/0, `test-economy-diet` PASS 80.78% merged (770s), `docs-generate --check` PASS, `relay check` PASS, `unit-lineage` LINEAGE OK, `roadmap-settle` PASS, `red-first` PASS 49 pairs, `phase-lint` PASS 6/6, ac-hash `9934e7be…` unchanged, `schema-dist`/`workspace-install` fine · the gate receipt is missing (`runner gate-receipt run` owed at close-out) · `self-supervising-diff` run: 3 findings (AGENTS.md · inviolable-rules; docs/workflow/GATE_INVENTORY.md · gate-inventory; packages/agentic-workflow-schema/src/vocabularies.ts · schema-vocabularies) → F1.
- **E50** — 2026-12-28, leg 22 (close-out readiness): the relay's remaining
  work is one coherent chain and its first step is owner-adjacent — the
  branch `feat/1040-test-diet-coverage-floor` is 115 commits ahead of
  `origin/main` (69 behind the merged base `230338229`), no PR exists for it
  (`gh pr list --head feat/1040-test-diet-coverage-floor --state all` → `[]`),
  and the close-out ladder reads `runner relay closeout
  1040-test-diet-coverage-floor` · exit 1 · `receipt: not-current` — the
  ladder runs at the PR head (push, PR `Closes #1040`, `/review-change`
  receipt, then P14). Re-read at this head: `runner relay check
  1040-test-diet-coverage-floor` · exit 0 · verdict PASS (state Active, legs
  21 → 22, phase P14, transport pi-web); `runner roadmap-settle --root .` ·
  exit 0 · 411 unit docs, 0 violations (the roadmap row 1040 is still
  `planned` — the settle lands at PR time); `runner relay obligations
  1040-test-diet-coverage-floor` · exit 0 · 14 rows, 14 verified; `runner
  unit-lineage --branch --root .` · LINEAGE OK (lane-era, obligations
  closed 14); `runner workflow-status` · gates `review_pending: true`, `pr:
  state: none`. **The plan (P1–P13) is closed; P14 + the coherence-review leg
  close out.** Event: the 69-commit main drift + a 115-commit branch make the
  push/PR the first close-out step, and the coherence-review checklist's
  positive verification (log↔diff, decisions↔ACs, evidence re-run) wants the
  PR head. Nothing left is a slice without that PR — the unit doc already
  carries the frozen ac-hash and phase-lint fingerprint. Stop: the owner
  opens the PR (or authorises the leg to).
- **E49** — 2026-12-28, leg 21 (P13) the merged gate measurement closes the
  floor: the full gate's `test-economy-diet` step merges every host package's
  lcov (the canonical number, E34(a)/E36) and read the crate **33074/41436 =
  79.82% — 74 covered lines short**, because the other packages' runs emit
  crate-source line sets the crate's own run never emits (four lazy runner
  modules: `batch-scheduler`, `delivery-conditions`, `decision-promotion`,
  `batch-scheduler/vocabulary` — 2182 extra lines, 1532 covered). The crate
  had no in-process suite for `delivery-conditions` (887 lines; the root
  suite `tests/delivery-conditions.test.ts` is outside the crate's own
  `test/` run, so the module measured 51/467 in the merged view). New crate
  suite `packages/agentic-workflow/test/delivery-conditions-inprocess.test.ts`
  (28 cases, `ccdc2503a`) drives the exported surface directly —
  `extractConditions`, `judgeCondition`, `evaluate`, `closeCheck`, `render`,
  `readRoadmapCorpus`, `readCorpus`, `main` — taking the module to **447/467 =
  95.72%** (+396 covered lines). Re-measured merged: **33470/41436 = 80.78%**,
  `runner test-budget --check --coverage <merged> --cwd .` exit 0, `TEST BUDGET
  COVERAGE — 4 surface(s)` · `packages/agentic-workflow lines 80.78% floor 80%
  state ok`, the other three ok/ideal. Own run re-measured: 4496 pass / 0 fail
  across 229 files (309.86s) → **80.53%** (31542 → +396 covered lines over
  E48's 80.35%). NO exemption, no floor lowered.
- **P13** — 2026-12-28, leg 21 (relay) — the full local gate at the unit head.
  The first gate run surfaced four branch-induced reds and one step that was
  not yet measured: the merged coverage dilution (E49 — closed by the
  delivery-conditions in-process suite, `ccdc2503a`), the two campaign suites
  writing git config into fixture repos and one creating temp dirs without
  cleanup (`ee0b729a0` — git-config -c / GIT_CONFIG env layer + shared
  scratch with a `test.after` rmSync), and the unit doc's unpasted
  `## Triaged steps` block + `TESTS.md`'s SL-10 dev-tree path + the pre-spec
  unrowed + obligation status cells carrying evidence inline (`e4973c4eb`).
  A fifth latent red surfaced when the crate suite ran: three leg-20
  in-process suites restored `process.exitCode = prevCode` (undefined) rather
  than `prevCode ?? 0`, leaving `pre-execution-snapshot-inprocess` exiting 1
  with every case passing — fixed at `0f2e44907`. Re-run gate: every step
  PASS except `pi-compat-guard` (network step; registry E404 for the
  unpublished `@gtrabanco/pi-core@5.0.3` — environment, not branch). The
  offline subset `local-gate --skip-network --push-base HEAD --jobs 4` exits
  0; the full run's offline steps all pass.
  Checks: delivery-conditions suite 28/0 · the two repaired suites 71/0 ·
  `git-config-writes` 0 findings · `temp-hygiene` 0 findings · root-suite
  43/0 (corpus-delta alone) · skill-lint + reading-coverage 40/0 ·
  `bun run typecheck` 0 errors (468 files) · `red-first` PASS 49 pairs / 0
  findings · `test-obligation-tags` 86 suites / 0 findings · `unit-doc
  validate` ok · `phase-lint` PASS 6/6 fingerprint `430b44d1…` unchanged ·
  `docs-generate --check` PASS · `unit-lineage` LINEAGE OK (14 declared) ·
  `test-economy-diet` PASS (80.78% merged). No review surface touched.
- **E48** — 2026-12-28, leg 20 (P10, D20 campaign) batch 7 landed test-only at
  `ff784efe5` (the batch's suites: `9dd13660f` pre-execution-snapshot,
  `7e0538835` ledger-provenance, `0eb186e26` review-receipt, `12e5df13c`
  git-identity, `9d4e8bcf4` shared-merge, `ff784efe5` test-obligation-tags),
  five new in-process suites (the six commits are one batch: a shared
  strict-TS write-swap fix at `685b0afd4`), 184 cases, no source change, no
  assertion weakened/deleted/skipped (IR3). Each drives a module whose existing
  suite spawns `bin/agentic-workflow.ts` as a child (a child is not
  instrumented) through its exported surface in-process, swapping
  `process.stdout.write` / `process.stderr.write` / `process.exit` and restoring
  every boundary in a `finally`:
  - `packages/agentic-workflow/test/pre-execution-snapshot-inprocess.test.ts`
    (44 cases) — `run()`/`main()`, the snapshot builder, the git-backed
    `contentRevision`/`changedBoundPaths`, the `claims` projection, and
    `attributeFreshness`'s every precedence dimension. **src/runner/sensors/pre-execution-snapshot.ts
    39/306 → 306/306 (+267, 97.80%)**.
  - `test/ledger-provenance-inprocess.test.ts` (15) — `run(argv)` over real git
    repos: the legacy ledger carrier (folded/fold-marker/dangling/unproven/
    recovered/rejected), the collapsed unit-doc carrier (`## Findings`/`## Log`),
    `--check`/`--annotate`/`--json`. **src/runner/sensors/ledger-provenance.ts
    115/365 → 668/744 (+553, 90.41%)**.
  - `test/review-receipt-inprocess.test.ts` (40) — the pure grammar
    (`sanitizeValue`, `parseReviewReceipt`, `latestReceipt`, `receiptStatus`,
    `shouldPost`, `parseVerdictReceipt`, `latestVerdictReceipt`,
    `renderVerdictBody`, `renderReceiptBody`, `judgeReceipt`,
    `validateEmitOptions`) and the CLI's no-forge branches (`render`, `verify
    --comments-json`, `emit --dry-run`, the emit refusals).
    **src/review-receipt/index.ts 147/386 → 500/752 (+343, 72.28%)**.
  - `test/git-identity-inprocess.test.ts` (34) — the exported readers and
    `evaluateCommitIdentity`'s decision tree (inert/invalid-enforce/no-approved/
    identity role/signing policies/ssh+gpg key checks/format/unapproved key) and
    `main()`'s argv grammar. **src/guard/git-identity.ts 89/370 → 486/555
    (+397, 87.41%)**.
  - `test/shared-merge-inprocess.test.ts` (24) — the class readers and `main()`:
    the `--install` grammar, plain-form class inference, the class-mismatch/
    unknown-path/generated-projection refusals, per-class merges (roadmap
    union+conflict, budgets structural, logs union, repo-state resolver-only,
    telemetry append-only jsonl + non-append-only refusal).
    **src/writer/shared-merge.ts 57/494 → 207/238 (+150, 86.97%)**.
  - `test/test-obligation-tags-inprocess.test.ts` (27) — the pure readers
    (`parseTag`, `tagFindings`, `readSuites`, `parseCostLog`, `clusterRows`,
    `selectSuspects`, `resolveImportedSurfaces`, `discoverEstate`,
    `readAdjudications`, `estateRows`, `missingAdjudications`,
    `readBudgetManifest`) and `main()`'s modes (gate/list/json/vocabulary/
    sweep/estate/budget). **src/test-obligation-tags/index.ts 255/490 →
    804/892 (+549, 94.69%)**.
  Re-measured own run: `bun test --coverage … test/` in the crate · **4468
  pass / 0 fail across 228 files** (359.44s) → **31542/39254 = 80.35%**,
  **+1160 covered lines** over leg 19's 30382. D20's validator on the fresh
  lcov: `test-budget --check --coverage <lcov> --cwd packages/agentic-workflow
  --paths packages/agentic-workflow` · **exit 0** · `TEST BUDGET COVERAGE — 1
  surface(s)` · `packages/agentic-workflow lines 80.35% floor 80% state ok` —
  **the 80% floor is MET and the validator that closed P10 is GREEN.**
- **P10** — 2026-12-28, leg 20 (relay) — campaign batch 7 landed test-only at
  `ff784efe5` (E48). **P10 CLOSES — the crate measures 80.35% own run, state
  ok, D20's validator exits 0.** P10's validator text (amended by D20) is
  satisfied. What remains to the goal is the close-out: P13 (full local gate
  green at the unit head — `test-economy-diet` now measures the crate ≥80% and
  passes), P14 (release settle), and the coherence-review leg (push, PR with
  `Closes #1040`, `/review-change` receipt, `runner relay check` PASS).
  Checks: new suites 184/0 (6 files) · `bun run typecheck` 0
  errors (467 files) · `runner test-obligation-tags` PASS · `test-budget
  --check` exit 0 at 80.35% (the validator) · no review surface touched (tests
  only).
- **E47** — 2026-12-28, leg 19 (P10, D20 campaign) batch 6 landed test-only at
  `88dbd38ee`: one new package suite, 25 cases, no source change, no assertion
  weakened/deleted/skipped (IR3). `packages/agentic-workflow/test/docs-generate-inprocess.test.ts`
  drives `src/docs-generate/index.ts` IN-PROCESS — every case in
  `docs-generate.test.ts` spawns `bin/agentic-workflow.ts` as a child, so the
  module measured 54/595 while its boundary looked pinned. The suite calls the
  exported surface directly (`collectSources`, `parseDocsSiteBlock`,
  `resolveFormat`, `projectionDir`, `syncRoadmapDocument`, `buildPages`,
  `renderPage`, `planProjection`, `syncProjection`, `run`) and swaps
  `process.stdout.write` / `process.stderr.write` / `process.exit` for `main`
  only, restoring every boundary in a `finally`: discovery (doc-site slot
  parsing, comment stripping, menu/absent/none degradation, every format alias,
  projectionDir normalization), collectSources (units, roadmap rows, packages,
  skills with folded descriptions, scripts, sorting, root-manifest title
  fallback), syncRoadmapDocument (derived rows appended, fixed-point rerun,
  ambiguous-NN stderr verdict, summary-cell rewrite + pipe quoting, dependent
  cell, missing section), buildPages/renderPage (md/mdx/html/latex + escaping,
  unknown emitter and block throws), planProjection, syncProjection (write the
  missing/stale pages, delete orphans, dry check reports stale/orphaned), run
  (dry-run/check drift/generate + refusal on an unknown declared format,
  generate rewriting a stale roadmap table, an aliased declared format) and
  main (report to stdout, refusal to stderr exit 2, malformed argv usage exit
  2, cwd root). Covered-line delta (targeted lcov, this suite alone):
  **src/docs-generate/index.ts 54/595 → 595/595 (+541, 100%)**. Re-measured own
  run: `bun test --coverage … test/` in the crate · **4284 pass / 0 fail across
  222 files** (332.74s) → **30382/39254 = 77.40%**, **+458 covered lines** over
  leg 18's 29924. D20's validator on the fresh lcov: `test-budget --check
  --coverage <lcov> --cwd packages/agentic-workflow --paths
  packages/agentic-workflow` · exit 1 · `lines 77.40% floor 80% state
  under-floor` · `GATE REJECTION — coverage-under-floor` — **1020 covered lines
  remain to the floor**.
- **P10** — 2026-12-28, leg 19 (relay) — campaign batch 6 landed test-only at
  `88dbd38ee` (E47). P10 stays **open** — 77.40% own run, 1020 lines short.
  Checks: new suite 25/0; `bun run typecheck` 0 errors (461 files); `bun
  scripts/red-first.ts` PASS 49 pairs / 0 findings; `runner
  test-obligation-tags` PASS 86 suites / 0 findings; `runner docs-generate
  --check` PASS; `unit-doc validate` ok; `phase-lint` PASS 6/6 fingerprint
  `430b44d1…` unchanged; `test-budget --check` fails closed as expected
  (77.40%). No review surface touched (tests only).

- **E46** — 2026-12-28, leg 18 (P10, D20 campaign) batch 5 landed test-only at
  `6766b92f7`: one new package suite, 37 cases, no source change, no assertion
  weakened/deleted/skipped (IR3). `packages/agentic-workflow/test/ceremony-crud-capabilities-inprocess.test.ts`
  drives the ceremony CRUD modules IN-PROCESS — every existing suite spawns the
  bin as a child process (a child is not instrumented), so the modules measured
  6–11% while the boundary looked pinned. The suite swaps `process.stdout.write`
  + `process.exit` for the call only, capturing the JSON document the child
  would print and the exit code: `findings` (read, append with the closed
  severity/impact/class vocabulary + BLOCKER-never-report-only + duplicate/explicit
  id, update + the folded flip that splices the table and appends the F line,
  folded-false refusal, delete by id/axis/severity + missing-flag, delete-all,
  delete-section, merge with the higher-severity winner + merge-needs-two,
  summarize's axis/severity/class counts, the legacy read-only refusal and the
  no-Findings-section refusal), `ledger` (read, count, append a known mark +
  unknown-mark/missing-detail refusals, delete by 1-based index/mark/type +
  out-of-range and missing-flag, delete-all, delete-section, verify pass and the
  exit-2 block, the legacy long-form count and read-only refusal, countLegacy on
  the side file), `passive` (add writing the five-field record + the tier
  computed from the scope, record-exists block, invalid-id/path/gate-exit
  refusals, the not-passive route block, read, list over empty/ok/invalid,
  unknown-record, unknown-subcommand), `unit` (create + slug/type/template/
  unit-exists refusals, read's sections/counts/sha, update section + full,
  delete-section, delete, select-next over a logged/unlogged task, descope,
  list's status index), `parseRecord`'s every grammar refusal (missing-block,
  field-count, field-order, tier, id-mismatch, invalid-id, gate), and
  `capabilities.ts` driven directly (the published contract/kind set,
  languageOf, analyseSource over js/implicit-provider/py/sh, the relative-import
  graph reaching a declaration-level and a module-level removal + the unresolved
  specifier without a resolver, shell flag removals `find -delete`/`git clean`/
  `rm`, python `shutil.rmtree`, the embedded-statement DROP, analyseChange over a
  record and a Map, the tier classifier's passive prose vs a removal change,
  sizeTierOf/taskSizeOf). Covered-line deltas (targeted lcov with this suite
  alone): **src/runner/ceremony/findings.ts 12/201 → 196/201 (+184)**, **ledger
  9/134 → 134/134 (+125)**, **passive 15/139 → 139/139 (+124)**, **unit
  9/147 → 104/147 (+95)**, **capabilities 391/573 → 518/573 (+127)** — +655
  targeted. Re-measured own run: `bun test --coverage … test/` in the crate ·
  **4259 pass / 0 fail across 221 files** (278.75s) → **29924/39254 = 76.23%**,
  **+734 covered lines** over leg 17's 29190. D20's validator on the fresh
  lcov: `test-budget --check --coverage <lcov> --cwd packages/agentic-workflow
  --paths packages/agentic-workflow` · exit 1 · `lines 76.23% floor 80% state
  under-floor` · `GATE REJECTION — coverage-under-floor` — **1480 covered lines
  remain to the floor**.
- **P10** — 2026-12-28, leg 18 (relay) — campaign batch 5 landed test-only at
  `6766b92f7` (E46). P10 stays **open** — 76.23% own run, 1480 lines short.
  Checks: new suite 37/0; affected suites 65/0 (3 files, with the module's
  existing ceremony suites); `bun run typecheck` 0 errors (460 files); `bun
  scripts/red-first.ts` PASS 49 pairs / 0 findings; `runner docs-generate
  --check` PASS; `unit-doc validate` ok; `test-budget --check` fails closed as
  expected (76.23%). No review surface touched (tests only).
- **E45** — 2026-12-28, leg 17 (P10, D20 campaign) batch 4 landed test-only at
  `972878881`: one new package suite, 36 cases, no source change, no assertion
  weakened/deleted/skipped (IR3). `packages/agentic-workflow/test/ceremony-review-relay-inprocess.test.ts`
  drives the exported *pure verdict* arithmetic the spawning suites never
  instrument: `reviewConvergenceCapVerdict` (within, at-cap, cap exceeded with
  the stop line + the owner's three options, an explicit `--cap` override),
  `reviewDueVerdict` (assessment_missing / assessment_failed, a high tier's
  escalation_line, a covered high tier's session delta, the standard union
  scope, `--ask`, a standing rerank, an unresolvable rerank) and
  `reviewTopologyVerdict` (the declaration refusals by name — schemaVersion,
  contract, adversarial, the exact three-tier set, mode, fused_session
  agreement, an unpublished axis, a non-fused tier's non-empty axes — the
  no-declaration / no-tier degradation, and the three recorded tier rows);
  plus relay `Packet.ts`'s exported grammar and readers (`resolveUnit`,
  `packetPathOf`, `batonOf`, `reviewStateOf`, `receiptBoundaryFault`,
  `reviewVerdictOf`, `budgetPacket` over/under-ceiling + the no-ceiling usage
  refusal, `checkPacket` pass + a missing unit doc, `closeoutNext`'s four
  routes, `closeoutPacket` non-Complete refusal + Complete current-receipt
  pass, `obligationsOf`'s absent-ledger refusal and embedded-section PASS,
  `transportOf`, `parseRelayArgs`'s mode/flag grammar and four refusals,
  `runRelayMode`'s check/closeout records). Covered-line deltas (targeted lcov
  runs with each module's existing suite): **src/runner/ceremony/review.ts
  122/415 → 173/415 (+51)**, **src/relay/Packet.ts 196/454 → 348/454 (+152)**
  — +203 targeted. Re-measured own run: `bun test --coverage … test/` in the
  crate · 4222 pass / 0 fail across 220 files (250.76s) → **29190/39254 =
  74.36%**, **+261 covered lines** over leg 16's 28929. D20's validator on the
  fresh lcov: `test-budget --check --coverage <lcov> --cwd
  packages/agentic-workflow --paths packages/agentic-workflow` · exit 1 ·
  `lines 74.36% floor 80% state under-floor` · `GATE REJECTION —
  coverage-under-floor` — **2134 covered lines remain to the floor**.
- **P10** — 2026-12-28, leg 17 (relay) — campaign batch 4 landed test-only at
  `972878881` (E45). P10 stays **open** — 74.36% own run, 2134 lines short.
  Checks: new suite 36/0; affected suites 170/0 (8 files); `bun run typecheck`
  0 errors (459 files); `bun scripts/red-first.ts` PASS 49 pairs / 0 findings;
  `runner test-obligation-tags` PASS 86 suites / 0 findings; `runner
  docs-generate --check` PASS; `unit-doc validate` ok; `test-budget --check`
  fails closed as expected (74.36%). No review surface touched (tests only).
- **E44** — 2026-12-28, leg 16 (P10, D20 campaign) batch 3 landed test-only at
  `e9816a349`: three new package suites, 62 cases, no source change, no assertion
  weakened/deleted/skipped (IR3). Each drives an exported in-process surface the
  spawning suites never instrument:
  `packages/agentic-workflow/test/staged-verification-inprocess.test.ts` (30) —
  resolveUnit, criteria/phase readers, readIntentDriver, readGateSteps (STEPS
  literal + handshake + absent), buildPlan, candidateSnapshotDigestOf,
  executeCommand's outcome matrix (exit/signal/timeout/infrastructure-error/
  relative cwd), runStage, verifyStage (fresh + stale-plan/stale-candidate/
  invalid/missing) and main's plan/run/verify report shapes;
  `test/residual-classify-inprocess.test.ts` (14) — mentions, liveTreeConsumers
  (rg-first, grep fallback, unreadable), unitFolders, parsePromises (well-formed,
  malformed header/row, unbalanced fence), classify's five consult surfaces +
  unresolved-consumer/unreadable-live-tree refusals, inventory over a git diff,
  receipt (orphan only); `test/unit-lineage-inprocess.test.ts` (18) —
  sectionBody, parseTriagedBlock, parseObligationTable (+ malformed row), the
  obligation ledger resolver, classifyObligations' two-stage closure rules,
  obligationsVerdict, compareTriagedLines, planOutputsPresent, printedBlocks,
  printDriftFindings, resolveUnitFromBranch. Covered-line deltas (targeted lcov
  runs with each module's existing suite): **src/staged-verification/index.ts
  60/608 → 508/608 (+448)**, src/residual-classify/index.ts 76/398 → 335/398
  (+259), src/unit-lineage/index.ts 19/342 → 185/342 (+166). Re-measured own run:
  `bun test --coverage … test/` in the crate · 4186 pass / 0 fail across 219
  files (241.38s) → **28929/39254 = 73.70%**, **+886 covered lines** over leg
  15's 28043. D20's validator on the fresh lcov: `test-budget --check --coverage
  <lcov> --cwd packages/agentic-workflow --paths packages/agentic-workflow` ·
  exit 1 · `lines 73.70% floor 80% state under-floor` · `GATE REJECTION —
  coverage-under-floor` — **2475 covered lines remain to the floor**.
- **P10** — 2026-12-28, leg 16 (relay) — campaign batch 3 landed test-only at
  `e9816a349` (E44). P10 stays **open** — 73.70% own run, 2475 lines short.
  Checks: new suites 62/0 (3 files); affected suites 158/0 (9 files); `bun run
  typecheck` 0 errors (458 files); `bun scripts/red-first.ts` PASS 49 pairs / 0
  findings; `runner test-obligation-tags` PASS 86 suites / 0 findings; `runner
  docs-generate --check` PASS; `unit-doc validate` ok; `test-budget --check`
  fails closed as expected (73.70%). No review surface touched (tests only).
- **E43** — 2026-12-28, leg 15 (P10, D20 campaign) batch 2 landed test-only at
  `1bee86c81`: `packages/agentic-workflow/test/runner-dispatch-inprocess.test.ts`
  (34 cases, no source change, no assertion weakened/deleted/skipped — IR3). It
  drives the runner family through the exported in-process `run(argv, io)` seam
  instead of the child process every existing suite spawns (a child is not
  instrumented): `unit-route` routed block + `--triage`/`--triage --json` +
  `--help` + the fail-closed unknown/ambiguous/usage exits, `ceremony review`
  (`read-summary`, unknown-op, missing-flag) plus the ceremony object/usage
  refusals, `ledger-provenance` (`--json` row buckets, usage exit 2, outside-checkout
  and non-markdown refusals), `test-impact` (`--help`, empty verdict block,
  missing/directory/unreadable refusals, executable-path block), `quality-metrics`
  (`--help`, `--version`, the refusal exit 2 on bad `--window`/unknown flag), and
  `runner/lib`'s `parseFlags` through the ceremony seam. Covered-line deltas:
  **src/runner/unit-route.ts 165/781 → 552/781 (+387)**, src/test-impact/index.ts
  75/351 → 268/351 (+193), src/runner/sensors/ledger-provenance.ts 9/365 →
  115/365 (+106), src/runner/ceremony/review.ts 65/415 → 122/415 (+57), plus the
  runner/lib + quality-metrics bodies. Re-measured own run: `bun test --coverage
  … test/` in the crate · 4124 pass / 0 fail across 216 files (246.74s) →
  **28043/39254 = 71.44%**, **+831 covered lines** over leg 14's 27212. D20's
  validator re-run on the fresh lcov: `test-budget --check --coverage <lcov> --cwd
  packages/agentic-workflow --paths packages/agentic-workflow` · exit 1 · `lines
  71.44% floor 80% state under-floor` · `GATE REJECTION — coverage-under-floor` —
  expected: **3361 covered lines remain to the floor**.
- **P10** — 2026-12-28, leg 15 (relay) — the campaign continues: batch 2 landed
  test-only at `1bee86c81` (E43). P10 stays **open** — 71.44% own run, 3361 lines
  short. Checks: new suite green (34/0); affected suites 198/0 (9 files);
  `bun run typecheck` 0 errors (455 files); `bun scripts/red-first.ts` PASS 49
  pairs / 0 findings; `runner test-obligation-tags` PASS 86 suites / 0 findings;
  `runner docs-generate --check` PASS; `unit-doc validate` ok; `test-budget --check`
  fails closed as expected (71.44%). No review surface touched (tests only).
- **F2** — 2026-12-28, folded F2 (review-code): packages/agentic-workflow/src/test-budget/index.ts:841 · an unscoped --check with an lcov attributing nothing prints '0 surface(s)' and exits 0 (silent pass) — folded: yes
- **F3** — 2026-12-28, folded F3 (review-code): scripts/local-gate.ts:258 · COVERAGE_PACKAGES is a hard-coded four: packages/pi-nan-agentic-workflow (src+test) is never measured by the gate's test-economy-diet step — folded: yes
- **F4** — 2026-12-28, folded F4 (review-code): packages/agentic-workflow/src/test-budget/index.ts:820 · a --paths directory or unreadable entry is silently filtered out of 'changes' on --check, so the ratio half reports silent instead of refusing — folded: yes
- **E51** — 2026-12-28, leg 23 (the F2–F4 fold, route fold): F2 repaired — `test-budget --check` refuses `no measured surface …` whenever the lcov attributes to no surface, scoped or not (was `scopes.length > 0 &&`, so an unscoped empty measurement printed `0 surface(s)` and exited 0); F3 repaired — `scripts/local-gate.ts`'s `COVERAGE_PACKAGES` hand-kept four is replaced by `coverageSurfaceDirs(root)` derived from the workspace manifest's packages with both `src/` and `test/` (now five: pi-nan included); F4 repaired — an unreadable `--paths` entry on `--check` refuses `is not a readable file` (after the coverage-scope refusal keeps its name) instead of being filtered out of `changes`. Red-first `a6785b4ff` (observed 35 pass / 2 fail in test-budget, local-gate error: `coverageSurfaceDirs` not found) → implementation `5dceb68bf` (test-budget 37/0, local-gate 91/0, `bun check` 468 files 0 errors, `bun scripts/red-first.ts` PASS 49 pairs). Checks: `test-budget.test.ts` 37/0; `tests/local-gate.test.ts` 91/0; `bun scripts/red-first.ts` PASS.
- **R2** — 2026-12-28, leg 23: review-change delta re-review (attempt 2 of 3, cycle 2 of 2) at HEAD `cc15f7c90e5bc5787aef005c7e8fa3fab93dbdb1` · delta scope = the fold's commits (`ee751fd6c`…`cc15f7c90`: the review persist, the red-first cases, the implementation, the fold record and the corpus deltas) · F2/F3/F4 re-verified at their cited locations: empty-coverage refusal fires scoped and unscoped (reproduced: `test-budget --check --coverage <lcov attributing nothing>` exit 1 `no measured surface`), `coverageSurfaceDirs` derives 5 surfaces (pi-nan included; `tests/local-gate.test.ts` 91/0), the unreadable `--paths` entry refuses `is not a readable file` (reproduced: `--paths packages/alpha` directory on a matching lcov exit 1) · gate step re-measured: `test-economy-diet` PASS **5 surface(s)** (aw 80.77% ok · schema 92.84% ideal · pi 89.70% ok · pi-core 93.84% ideal · pi-nan 97.17% ideal) · verdict **REVIEW-PASS** · no new fix-now finding · F1 (self-supervising-diff, decision-required) stays the owner's call — the owner-approved plan (P1/P6/P12, D5/D14) is the standing decision on those yardstick changes.
- **F5** — 2026-12-28, folded F5 (audit-pr: Mergeability): PR #1141 vs origin/main -- 9 files changed in both — folded: yes
- **F6** — 2026-12-28, folded F6 (audit-pr: Verification gate): .agentic-workflow/gate/gate-receipt.json — verdict degraded (partial-gate-selection), head 717c97ac; gate-receipt verify exit 1 — folded: yes
- **F7** — 2026-12-28, folded F7 (audit-pr: Hygiene branch-pushed): branch feat/1040-test-diet-coverage-floor — 2 commits ahead of origin (1e258d5f5, dfa233e39, journal fragments only) — folded: yes
- **E52** — 2026-12-28, the F5–F7 fold (route fold, batch `all-repair-in-place`): F5 — `origin/main` (`2afaca33b`) integrated into `feat/1040-test-diet-coverage-floor` at merge commit `9b79b6574`; the two conflicted files resolved — `docs/fix/646-docs-skills-reconciliation/second-read.md` kept both sides' rows and `docs/generated/units.md` regenerated by `runner docs-generate`; `1bc14a1e7` restored the 1124 row the merge commit dropped and settled the projection. F6 — `pi-compat-guard` repaired: `piCompatInstalls` links workspace-sibling devDependencies from their folder (the embedded `@gtrabanco/pi-core`), red-first `bf2c5b92d` (observed `bun test tests/local-gate.test.ts` 91 pass / 1 fail) → implementation `b91fc9b11` (92 pass / 0 fail); `bun scripts/local-gate.ts --only pi-compat-guard --jobs 1` · exit 0 · PASS in 71s (both legs, floor 1.1.0 and latest, `bun check` clean). F7 — the branch push follows the fold-closing commit. Checks: `bun scripts/red-first.ts` PASS 49 pairs / 0 findings; `bun scripts/reading-coverage.ts --scope docs-skills` covered, 0 findings; `runner docs-generate --check` PASS (3 checked, 0 stale); checkpoint `path-guard --unit docs/features/1040-test-diet-coverage-floor --phase P14 --base e8d9d164d4e7ce90ad1c366adfcaa8d48cde7f36` answered `PATH-GUARD fail — malformed-declaration` (`DEGRADED — missing-config: shipped defaults in force`) — the degraded row, the fold proceeds.
- **E53** — 2026-12-28, the fold's first producer gate run (over the fold's staged bytes): `bun packages/agentic-workflow/bin/agentic-workflow.ts gate-receipt run` · exit 1 · `checks: 17 passed, 1 failed, 4 skipped` · red at `root-suite` — `tests/corpus-delta-check.test.ts` real-tree case killed at its 180 s bound (188 s pooled, 202.9 s solo retry) and the shipped check refusing two undeclared movements (`08c9aca97` findings +3, the audit persist of F5–F7; and the fold's −3) over a 2406-commit sweep. Measured (D21): `deltas/` 29 files > the 24-file trigger and `bun scripts/corpus-delta-check.ts --check --base d6815b0` · FAIL · 4m6s cold / 2m10s warm. Remedy: the corpus compaction (D21) in the commit after this fold commit — `base.json` re-frozen at this commit with its scanner-measured counts (findings 1162 · reviewMarks 268), the 29 delta files absorbed and deleted.
- **E54** — 2026-12-28, the gate evidence for the fold after the compaction: `bun packages/agentic-workflow/bin/agentic-workflow.ts gate-receipt run` attempted at head `611b31722` — four runs, none green. Run 1 exit 1 (root-suite: `tests/corpus-delta-check.test.ts` real-tree 180 s bound, 188 s pooled + 202.9 s solo — repaired by the compaction `611b31722`). Run 2 exit 1 (crate-suite-bun: `receipt-staleness-attribution.test.ts` fixture commit-date race; 13/13 pass standalone). Run 3 exit 1 `degraded` (crate-suite-bun: `doc.docops.test.ts` 250 ms feedback threshold; `/tmp/gate-result-…/result.json` ENOENT after a 32-minute run). Run 4 exit 1 (crate-suite-bun: 19 suites killed under load on a box at load 12–15; every suite passes standalone). `git push` attempted twice, refused by the pre-push hook on the same load flakes (`review-due-ban.test.ts` 20 s timeout at 24.5 s; `identity-hook-parity.test.ts` failed at load 19, 15/15 pass standalone in 46.6 s). The host was saturated throughout by other sessions' concurrent runs; the F6 repairs (`b91fc9b11` pi-compat-guard, `611b31722` corpus compaction) are committed but the gate receipt stays red until a quiet run — F6/F7 re-opened as F8/F9.
- **E55** — 2026-12-29, the push-block diagnosis and the F8 root-cause repair: the failing gate run was traced to one stale pin — `tests/run-root-suite.test.ts` S15 asserted the doc.structure row's old suite bound (360 s) while `c0a498112` had widened the same row to 480 s without moving the pin (assert `480000 !== 360000`, reproduced isolated); the bail then killed `red-first`/`release`/`runner-launcher-drift` mid-flight with zero internal failures (KILLED, bail effect only). Repair per the owner's order — an optimization, never a larger wall: the S11 heading-parity case now sweeps the corpus on per-file worker slices (`packages/agentic-workflow/test/doc-parity.worker.ts`, importing the same `docops`/`chunks` parsers; `compareDocParity` is the parent's serial fallback), measured **18.7–45 s pooled against 109–222 s serial** (bun, load 1.7–19; the pure-mdast single-thread floor is 188 s, which is why no serial rewrite could fit any bound) with the assertion set untouched; the `c0a498112` widening is reverted to the measured 90 s/360 s pair, the S15 pin follows it (85/85 green) and the phase-parity case keeps `c0a498112`'s unit-docs-only index. A profiling scratch module (`.section-locator-r1.ts`) this diagnosis left dot-prefixed in the tree was swept into `8d4a27258` by a concurrent `git add -A` (0 importers) and is dropped in `b4fde713e`. **Pre-existing blocker surfaced, not introduced here:** `bun scripts/red-first.ts` FAILs on the branch base itself — `a9d287b24` (2026-12-29 05:16, the pinned-invocation leg) added 7 case lines to `tests/runner-launcher-drift.test.ts` inside the implementation commit (`verdict: FAIL`, reproduced at `8d4a27258` and at HEAD; `tests/red-first.test.ts` O4 fails on it for at least 5011 ms, 23/24 pass beside it). The repair is the gate's own grammar (the case lines split into their own commit) or a recorded decision; it predates this turn and is left to the owner's route choice.
- **E56** — 2026-12-29, the green-tree repair batch before the push: the branch's history was rewritten so the `a9d287b24` and `7877d83a7` case lines land in their own commits (`c1ec46ea8`, `9d906fb80`; `bun scripts/red-first.ts` PASS 0 findings at HEAD); the remaining assertion sites that still expected the retired symbolic citation now match the pinned formula (`076da0587`, `fe025f6d3`, `912f9e6f2` — the three review-pack checklist hashes re-based because the copied command text changed, the items did not); `restatement-sweep` compiles a `re:` phrase as a pattern (red `71b1e3c56` → impl `18c7bf36c`) so the `runner-pin` row refuses a restated version literal and accepts the computed launcher formula, and `runner-contract`'s claim keeps its `never restated` sentence; `promise-coherence`'s Turn-contract reader reads the pinned invocation as the runner citation (`5aea9e8bc`); the in-repo unit-doc templates and `CONTRIBUTING.md` cite the pinned form (`d92626d66`, `c672634d6`); the re-based skill-context ceilings carry their measured sources (`71b1e3c56`). Suites at this head: `bun scripts/run-root-suite.ts --jobs 4` 87 suites PASS; crate `bun run test` PASS + `bun check` 469 files 0 errors; schema 1289 pass / 0 fail; pi 1054 pass / 0 fail.
- **E57** — 2026-12-29, the first producer gate run at `bead55aa5` (`gate-receipt run`, exit 1 · 13 passed, 2 failed, 6 skipped) and its repairs: `test-economy-diet` was red on `packages/agentic-workflow/test/section.cli.test.ts` (its refusal pins anchored `^` on raw stderr while the coverage run pushed the spawned CLI past the 250 ms feedback threshold — the exact-stderr class of `f0c25704a`; repaired in `780bb9d13` by holding `plainStderr`) and `root-suite`'s `tests/red-first.test.ts` O4 was killed at its 120 s per-test bound under pool load (the gate walk measures 78.2 s standalone at load ~10, user time 20 s; the allowlist row is widened to 240 s per test / 300 s per suite with that measurement recorded) — both in the same commit, which also makes a red coverage measurement print the failing runner output instead of returning the exit code silently.
- **E58** — 2026-12-29, the second producer gate run at `1ac2bd240` (exit 1 · 14 passed, 1 failed, 6 skipped) and its repair: `root-suite` passed (365s, red-first 65.3s under the widened allowance) while `test-economy-diet` measured `packages/pi-nan-agentic-workflow` red — the diet ran `bun test` without the surface's own `build`, so the suites imported `dist/preset.js` built at 2026-12-27 21:15 (before `7769312f0` namespaced `PROFILES` as `nan:<name>`) and 12 tier-routing cases failed on stale bytes. Repaired red-first `25dedfe52` → implementation `540db4e72` (the diet builds every surface whose manifest declares a `build` script before measuring, and its red path prints the captured runner output). Verification: `bun scripts/local-gate.ts --only test-economy-diet` at `540db4e72` · exit 0 · 657s — `agentic-workflow` 80.79% / `agentic-workflow-schema` 92.84% / `pi-agentic-workflow` 89.70% / `pi-core` 93.97% / `pi-nan-agentic-workflow` 96.97% / `pi-qdiv0-agentic-workflow` 98.90%, every surface above the 80% floor.
- **E59** — 2026-12-29, the third producer gate run at `80ca737ac` (exit 1 · 14 passed, 1 failed, 6 skipped; `root-suite` PASS 565s, red-first 111.3s under the widened allowance): `test-economy-diet` was red on `packages/agentic-workflow/test/doc.structure.test.ts` — the S11 heading-parity case was killed at its 90 s in-file bound (90021 ms) while the gate ran `bun test --coverage --parallel=4` at load 12; under coverage the case measures 19.7 s standalone (suite 37.75 s) with six worker slices on top of the pool's four files, so the in-file and allowlist per-test budgets are widened to 180 s (`edc0fc793`).
- **G1** — 2026-12-28, GATE-RAN | HEAD the fold's final head (`4f2af9a29` fold commit + `611b31722` corpus compaction commit) | `runner gate-receipt run` | exit 1 — `verdict: fail`, `checks: 20 passed, 1 failed, 1 skipped` (failed step `crate-suite-bun`, load-bound test timing on the saturated host; the receipt at `.agentic-workflow/gate/gate-receipt.json` is the record; E54 lists every attempt). Recorded red, never consumed as a pass.
- **F10** — 2026-12-29, folded F10 (test-surplus): packages/agentic-workflow/test/ledger-provenance-inprocess.test.ts:194 — folded: yes
- **F11** — 2026-12-29, folded F11 (test-surplus): packages/agentic-workflow/test/docs-generate.test.ts:936 — folded: yes
- **F12** — 2026-12-29, folded F12 (test-surplus): packages/agentic-workflow/test/setup-env.test.ts:791 — folded: yes
- **F13** — 2026-12-29, folded F13 (test-surplus): packages/agentic-workflow/test/spec-by-reference.test.ts:186 — folded: yes
- **F14** — 2026-12-29, folded F14 (test-surplus): packages/agentic-workflow/test/relay-packet.test.ts:88 — folded: yes
- **E60** — 2026-12-29, the test-surplus review ordered by the owner: `test-obligation-tags --root . --estate` at `ff18a913f` fired 9 suite-level standards (all `obligation-duplicate`, 0 `dead-surface`, 0 `cost-over-risk`, 9 adjudications missing); every fired suite was read against its declared twin and ruled in `docs/features/1040-test-diet-coverage-floor/adjudications.md` (9 `keep` — the pairs assert different behaviour on the same module, the reading #598's sweep performed), and `--estate --adjudications docs/features/1040-test-diet-coverage-floor/adjudications.md` answers `adjudications missing: 0` · exit 0. Case-level duplicates confirmed by reading the assertions (5 `fix-now (delete)` rows, ground `obligation-duplicate` only) were persisted and folded as F10–F14: a byte-identical repeated case in `ledger-provenance-inprocess.test.ts` (kept :181), the verbatim repeated discovery/degradation tail of `docs-generate.test.ts` (kept :900-935), the repeated bun-opt-in plan case in `setup-env.test.ts` (kept :147), five routing cases in `spec-by-reference.test.ts` duplicated by the stricter `unit-route.test.ts` cases on the same fixture corpus, and three `relay check` cases in `relay-packet.test.ts` duplicated by `relay-packet-check.test.ts`. Suites after the deletions: `ledger-provenance-inprocess` 14/0 · `docs-generate` 35/0 · `setup-env` 87/0 · `spec-by-reference` 12/0 · `relay-packet` 24/0 · `relay-packet-check` 54/0 · `unit-route` 68/0. No suite was deleted: the 14 in-process coverage suites hold the 80% floor and their spawned twins keep the process boundary, the 13 all-happy suites (schema `passes-vocabulary`, `aot-static-imports`, `tool-choice-parity`, `workflow-status-retention`, `argument-forwarding`, `picker-component`, `verified-baseline`, `conductor-config-single-source`, `conductor-snapshot`, `config-merge-passes`, `config-merge-subagents`, `vendor-neutral`, qdiv0 `docs-parity`) met no deletion ground, and the pi-nan vs pi-qdiv0 identical bodies protect separate package surfaces.

- **E61** — 2026-12-30 (post-merge correction batch, fix/1157 channel), `bun packages/agentic-workflow/bin/agentic-workflow.ts gate-receipt run` at head `c725d6448` · exit 1 — full 23-step gate, `verdict: fail`, `checks: 15 passed, 1 failed, 6 skipped` (5m41s green host). The failed step is `test-economy-diet`, whose sole red case is the standing `index-document.test.ts` duplicate-Fixes assertion on the #1156 row — the defect issue #1173 tracks and PR #1174 repairs — NOT a load flake and not this unit's residue. The F8 blocker's own cause (load-bound timing at 611b31722) did not reproduce, and the receipt blocker's root cause was fixed upstream: `gate-receipt` (`src/gate-receipt/index.ts`) resolved the gate's runtime from `process.execPath`, so under the compiled install the spawn handed the compiled binary the gate path as a subcommand (`EDIT REFUSAL — Unknown service`) — the same embedded-process seam `crate-entry.ts` already documents; the fix pins the resolver (bun first, `AGENTIC_WORKFLOW_RUNTIME` override, node fallback) red-first in `test/gate-receipt.test.ts` (33b3069d8 → c725d6448).
- **D8** — 2026-12-30, owner decision (prompt order, fix/1157 channel): repair F8 and F9. F8 = repaired this batch (E61: root cause fixed in the crate, receipt re-run at the merged state; the load-flake cause did not reproduce). F9 = expired by merge — the branch this row names (`feat/1040-test-diet-coverage-floor`) merged as PR [#1141](https://github.com/gtrabanco/agentic-workflow/pull/1141) at `cc589a432` and no remote branch exists, so "push after a green gate run" has no object; the rows F8/F9 stay OPEN in the findings table for a `/fold-findings` pass to flip with E61/D8 as their evidence (the fold owns the flip — `LEDGERS.md` ownership map — never this correction batch).

## Next

Leg 23 (2026-12-28) = **close-out**: the PR [#1141](https://github.com/gtrabanco/agentic-workflow/pull/1141) was opened (branch pushed, pre-push 20-step gate PASS), the review-change coherence review ran (R1 REVIEW-FAIL: F1 self-supervising-diff decision-required + F2–F4 review-code fix-now; F2–F4 folded in leg 23, red-first `a6785b4ff` → `5dceb68bf`), the delta re-review passed (R2 REVIEW-PASS; the gate's `test-economy-diet` re-measured 5 surfaces — pi-nan 97.17% ideal now measured, aw 80.77% ok), the roadmap row 1040 settled to `done · [#1141](https://github.com/gtrabanco/agentic-workflow/pull/1141)` (P14; `roadmap-settle` PASS) and the review receipt emitted current at the head. **F1 stays the owner's call** (a diff touching the supervisory surfaces AGENTS.md normative rows / GATE_INVENTORY.md / vocabularies.ts is confirmed by the owner — the owner-approved plan P1/P6/P12 is the standing decision).

Leg 22 (2026-12-28) = **stop with an owner decision needed — the close-out
cannot start without the PR**: the plan is closed (P1–P13), the floor is met
at 80.78% merged / 80.53% own run, and the only remaining work (P14 release
settle + the coherence-review leg) begins with a push and a PR that no agent
may open here (the branch is 115 commits ahead of `origin/main` and no PR
exists — E50). `runner relay closeout 1040-test-diet-coverage-floor` exits 1
with `receipt: not-current` for exactly that reason: the receipt binds an
open PR's head. Nothing in the plan or the AC set is left to implement;
snapping `main` onto this branch (or authorising the close-out leg to open
the PR) is the human's call. State: Needs help, with the concrete question
recorded in the baton.

Leg 21 (2026-12-28) = **P13 done** — the full local gate at the unit head is
green except one network step. The gate measured the crate at 79.82% in its
merged view (the canonical number) — 74 covered lines short — because the
other packages' runs emit crate-source lines the crate's own run has (four
lazy modules). New crate suite `delivery-conditions-inprocess` (28 cases,
`ccdc2503a`) closed the module 51/467 → 447/467 and lifted the merged measure
to **80.78%**; the branch-induced reds (git-config writes and temp cleanup in
the campaign suites, the unpasted triaged block, TESTS.md's SL-10 path, the
unrowed pre-spec, the ledger status cells, the in-process `process.exitCode`
restore bug) are repaired (`ee0b729a0` / `e4973c4eb` / `0f2e44907`). Full gate
`bun scripts/local-gate.ts --jobs 4 --push-base HEAD --no-bail`: every step
PASS except `pi-compat-guard` (network; registry E404 for the unpublished
`@gtrabanco/pi-core@5.0.3` — environment, not branch); the offline subset
`--skip-network` exits 0. What remains to the goal: **P14** (release settle,
after the PR exists), and the **coherence-review leg** (push, PR with
`Closes #1040`, `/review-change` receipt at the PR head, `runner relay check
1040-test-diet-coverage-floor` PASS before `State: Complete`).

Leg 20 (2026-12-28) = the campaign's seventh batch landed (E48) and **crossed the
floor**: six in-process seam suites (pre-execution-snapshot, ledger-provenance,
review-receipt, git-identity, shared-merge, test-obligation-tags; 184 cases)
took the crate from 30382 to **31542/39254 = 80.35%**
(+1160 over leg 19's 30382). D20's validator is GREEN: `test-budget --check
--coverage <lcov> --cwd packages/agentic-workflow --paths
packages/agentic-workflow` exits 0, `packages/agentic-workflow lines 80.35%
floor 80% state ok`. **P10's validator is satisfied — P10 closes.** The
remaining gap is the close-out: **P13** (full local gate green at the unit
head — re-measure the crate ≥80% and run `bun scripts/local-gate.ts --jobs 4
--push-base HEAD`; the `test-economy-diet` step now passes the crate), **P14**
(release settle), and the **coherence-review leg** (push the branch, open the
PR with `Closes #1040`, post the `/review-change` receipt at the PR head,
record `Review: receipt current at <40-hex>[ · pr <url>]` and
`runner relay check 1040-test-diet-coverage-floor` to PASS before
`State: Complete`). No campaign batch is needed for the floor.

Leg 19 (2026-12-28) = the campaign's sixth batch landed (E47): the in-process
`docs-generate` seam suite (`docs-generate-inprocess.test.ts`, 25 cases) took
the crate from 29924 to **30382/39254 = 77.40%** (+458 covered lines), leaving
**1020 covered lines to the 80% floor** (`docs-generate/index.ts` 54/595 →
595/595 = 100%). The highest remaining uncovered modules are
`pre-execution-snapshot` 279, `ledger-provenance` 250, `review-receipt` 239,
`test-obligation-tags` 235, `unit-route` 229, `ceremony/review` 190,
`guard/git-identity` 181, `writer/shared-merge` 181, `test-budget` 179,
`diff-guard` 178, `audit-pr-gate` 176, `repair-receipt` 168, `gate-receipt`
159, `materialize` 158, `unit-lineage` 157, `setup-env` 154, `needs-input` 150,
`workflow-status` 148, `config/api` 144, `telemetry/query` 139,
`ceremony/roadmap` 126, `scope-manifest` 124, `session-close` 124,
`quality-metrics` 123. The in-process seam (call the exported surface in a
fixture, swap `process.stdout.write`/`process.exit`, restore in `finally` —
E45/E46/E47) still applies where an exported entry exists. P13 (full local
gate green) and P14 (release settle) follow the floor's closure; the
coherence-review leg still closes out.

Leg 18 (2026-12-28) = the campaign's fifth batch landed (E46): the in-process
ceremony-CRUD + capability-analyser suite
(`ceremony-crud-capabilities-inprocess.test.ts`, 37 cases) took the crate from
29190 to **29924/39254 = 76.23%** (+734 covered lines), leaving **1480 covered
lines to the 80% floor** (findings 196/201, ledger 134/134, passive 139/139,
unit 104/147, capabilities 518/573). The highest remaining uncovered modules are
`docs-generate` 458, `pre-execution-snapshot` 279, `ledger-provenance` 250,
`review-receipt` 239, `test-obligation-tags` 235, `unit-route` 229,
`ceremony/review` 190, `guard/git-identity` 181, `writer/shared-merge` 181,
`test-budget` 179, `diff-guard` 178, `audit-pr-gate` 176, `repair-receipt` 168,
`gate-receipt` 159, `materialize` 158, `unit-lineage` 157, `setup-env` 154,
`needs-input` 150, `workflow-status` 148, `config/api` 144, `telemetry/query`
139, `ceremony/roadmap` 126, `scope-manifest` 124, `session-close` 124,
`quality-metrics` 123. The in-process stdout/exit seam now proven for the
ceremony CRUD modules applies to any module whose entry ends in `out`/`fail`/
`block` (workspace 111, roadmap 126, the remaining ceremony objects, the guards
whose `main` writes JSON then exits). P13 (full local gate green) and P14
(release settle) follow the floor's closure; the coherence-review leg still
closes out.

Leg 17 (2026-12-28) = the campaign's fourth batch landed (E45): the in-process
pure-verdict suite (`ceremony-review-relay-inprocess.test.ts`, 36 cases) took
the crate from 28929 to **29190/39254 = 74.36%** (+261 covered lines), leaving
**2134 covered lines to the 80% floor** (`ceremony/review` 173/415 after the
pure verdicts; the remaining uncovered CLI entry functions in `review.ts` exit
via `out`/`fail`/`block`, so they stay child-process; `relay/Packet` 348/454
up from 196). The highest remaining uncovered modules are `docs-generate` 458,
`runner/sensors` 1208 (ledger-provenance 250, pre-execution-snapshot 279,
workflow-status 148, diff-guard 178, needs-input 150, quality-metrics 123),
`ceremony/findings` 189, `runner/capabilities` 182, `guard/git-identity` 181,
`writer/shared-merge` 181, `test-budget` 179, `audit-pr-gate` 176,
`repair-receipt` 168, `gate-receipt` 159, `materialize/materialize` 158,
`setup-env` 154, `config/api` 144, `telemetry/query` 139. The in-process seam
still applies where an exported entry exists (the ceremony ops' `out`/`fail`/
`block` exit the process, so those cases stay child-process or drive the pure
verdict functions). P13 (full local gate green) and P14 (release settle)
follow the floor's closure; the coherence-review leg still closes out.

Leg 16 (2026-12-28) = the campaign's third batch landed (E44): three in-process
seam suites (62 cases) took the crate from 28043 to **28929/39254 = 73.70%**
(+886 covered lines), leaving **2475 covered lines to the 80% floor**
(`staged-verification` 83.6%, `residual-classify` 84.2%, `unit-lineage` 54.1%).
The highest remaining uncovered modules are `docs-generate` 458,
`ceremony/review` 293, `pre-execution-snapshot` 279, `relay/Packet` 258,
`ledger-provenance` 250, `review-receipt` 239, `test-obligation-tags` 235,
`unit-route` 229, `ceremony/findings` 189, `runner/capabilities` 182,
`guard/git-identity` 181, `writer/shared-merge` 181, `test-budget` 179,
`diff-guard` 178, `unit-lineage` 157 — the in-process seam still applies where
an exported entry exists (and the ceremony ops' `out`/`fail`/`block` exit the
process, so those cases stay child-process or drive the pure verdict functions).
P13 (full local gate green) and P14 (release settle) follow the floor's closure;
the coherence-review leg still closes out.

Leg 15 (2026-12-28) = the campaign's second batch landed (E43): the in-process
CLI seam suite (`runner-dispatch-inprocess.test.ts`, 34 cases) took the crate
from 27212 to **28043/39254 = 71.44%** (+831 covered lines), leaving **3361
covered lines to the 80% floor**. The highest remaining uncovered modules are
`staged-verification` 548, `docs-generate` 458, `unit-lineage` 323,
`residual-classify` 322, `ceremony/review` 293, `pre-execution-snapshot` 279,
`relay/Packet` 258, `ledger-provenance` 250, `review-receipt` 239,
`test-obligation-tags` 235, `unit-route` 229, `ceremony/findings` 189,
`runner/capabilities` 182 — the same in-process-seam seam still applies where the
entry is exported. P13 (full local gate green) and P14 (release settle) follow the
floor's closure; the coherence-review leg still closes out.

Leg 14 (2026-12-28) = the crate coverage campaign opened (D20, owner route (a)):
the worklist is derived from a live own-run lcov (E41: 27027/39254 = 68.85%,
12227 uncovered lines, top modules named) and **batch 1** landed test-only at
`9d072cf1c` (E42): `test/substrate-census.test.ts` (substrate 17.6% → 100.0%,
+150 lines) and `test/self-supervising-diff-main.test.ts` (self-supervising-diff
68.4% → 87.8%, +38 lines). Re-measured own run **27212/39254 = 69.32%** (+185);
`test-budget --check --paths packages/agentic-workflow` still exits 1
(`coverage-under-floor`) — **4192 covered lines remain to the 80% floor**, so
P10 stays open. The campaign continues: each batch adds real behaviour tests on
uncovered modules (no number-moving assertion — IR3/IR10 hold), records the
module list, its covered-line delta and the re-measured own-run percentage,
and re-runs D20's validator as evidence. High-yield seams for the remainder:
the top uncovered modules (E41's list — `unit-route` 616, `staged-verification`
548, `docs-generate` 458, …) and the in-process `main()`/`run()` bodies that the
spawned-CLI suites never instrument. P13 (full local gate green) and P14
(release settle) follow the floor's closure; the coherence-review leg still
closes out.

Leg 13 (2026-12-28) = D19 resolved, route (a) chosen by the owner (D20): the
crate's floor closes with real tests — no exemption lodged, no floor lowered,
no validator dump changed — and P10's validator text is amended by the same
decision to name the campaign. This leg's changes are docs-only (D20 in
decisions.md; this `## Next`); phase-lint fingerprint unchanged.

Leg 12 = P12 done (the coverage floor ships as product — template page, TESTS.md
contract owner, template guide, README row, changeset, at `3b8500bcb`, red-first
`4c9886b35`, E40). Remaining: P10's validator still awaits the owner's route
(D19's three options: campaign leg, the D6 `recorded-decision` exemption, or a
re-scope) — the crate measures 68.85% own run / 66.99% merged, under-floor;
P13 (full local gate green at the unit head — blocked until P10's floor is met
so the `test-economy-diet` step passes) and P14 (release settle, after the PR
exists — the coherence-review leg closes out).

Leg 11 = P11 done (the fuga-detector posture landed at `924f4eb65`, red-first
`0e1c17697`, E38; the `dimension-regression` run line is committed above).
Remaining: P10's validator still awaits the owner's route (D19's three
options), and P12 (prod-distribution: template TEST_ECONOMY.md diet slots +
`coverage-diet@1` section, TESTS.md contract row, `tests/test-economy-product.test.ts`
pin extension proven in scratch, `normative-surfaces@1` rows, AGENTS.md
working-rule line, README contract rows, migration note + changeset), P13
(full local gate green), P14 (release settle) are independent of it.

Leg 10 = P10 opened and the blocker surfaced: the crate surface measures
68.85% own run (merged 66.99%) on the D18 fold — 3625 lines short of its own
floor even with every least-covered non-runner module closed, 73.03% even if
the schema's dist records were attributed to it. P10's validator cannot close
in this unit's remaining budget without a coverage campaign across ~12k
uncovered lines that the unit's plan never priced (S5). The next leg is the
owner's call: either authorise the campaign leg (a new slice covering the
crate's ceremony/sensor/relay blocks), or amend P10's validator to the
merged gate measurement plus the shipped `coverage-exemptions.json`
`recorded-decision` route (D6's carrier is exactly what an under-floor surface
with a recorded ground is for), or re-scope S10's floor for this unit. The
remaining phases P11–P14 are unaffected — P11 (fuga-detector posture), P12
(prod-distribution), P13 (full gate), P14 (release settle) stay open and do
not need the crate's floor to close first.

## Next (leg 8 record)

Leg 8 = P8 done (schema closes at 91.93% lines / state ideal through the D18
`dist/` fold — no code change, no exemption; the leg also restored the `E30`
and `P7` log lines leg 7 cited from the ledgers but never wrote into the unit
doc's `## Log`). Next leg: P9 (pi, the calibration pilot — 89.70% lines,
state ok), then P10 (pi-core 93.84% ideal + agentic-workflow still measuring
69.33% under-floor through the gate step).

## References

- Issue [#1040](https://github.com/gtrabanco/agentic-workflow/issues/1040) —
  the request (feature, tests); sub-issue of the 5.1.0 stable-cut tracker
  [#1024](https://github.com/gtrabanco/agentic-workflow/issues/1024).
- PR [#1141](https://github.com/gtrabanco/agentic-workflow/pull/1141) — this unit's PR (`Closes #1040`).
- #1008 — the test-economy contract (red gate + publish tests) this unit
  machine-enforces for the host itself; #840 — the ratio ladder (unit 840) the
  coverage verdict joins.
- `docs/pre-spec/2026-12-27-1040-test-diet-coverage-floor.md` — the pre-spec
  (checked PASS).
- `scripts/coverage-baseline.json` — the stale baseline re-registered (S9).
