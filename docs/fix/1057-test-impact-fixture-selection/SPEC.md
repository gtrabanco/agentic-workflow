---
type: fix
scope: small
ac-hash: ac9aba98178999085b2f6c5ab0bea41f4719c172e3cf133c8f3f0d3d5fec9061
roadmap_summary: Issue [#1057](https://github.com/gtrabanco/agentic-workflow/issues/1057) (bug): filter `test-impact` candidate/suite selection on actual test-file names and guard local-gate's suite argv so no fixture under a test directory can reach `bun test` as a suite filter.
---

# fix/1057-test-impact-fixture-selection

> One-line: a path merely living under a test directory was treated as a suite,
> so a fixture or helper that mentioned a changed path entered `test-impact`'s
> suite list and reached `bun test` as a filter. The candidate set now requires
> an actual test-file naming convention, and `local-gate`'s suite selection
> drops any non-suite path before building suite argv. The change stays in
> `.mjs` (issue #1045 owns the TypeScript conversion).

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"deepseek-v4-flash"},"reasoning_effort":"high"}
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

`#1057` — tracked issue in the project's forge, label `bug`. The PR closes it
via `Closes #1057`. Applied through the owner's local minimal-mode workflow
(`/aw-apply`): the planning ledgers are frozen in this folder at cut, no
`review-change`/`audit-pr`/fold cycle runs on this change, and the owner is the
external verifier.

## Specs

**S1 — never name a non-suite path as a suite.**
> Filter the candidate/suite set in `test-impact` to actual test files (`/\.test\.[cm]?js$|\.spec\./`-equivalent) before returning suites, or have `applySuiteSelection`/`suiteStepArgv` drop non-suite paths a targeted verdict named — either way the fixture must never reach `bun test` as a filter.

**S2 — stay in `.mjs`, red first.**
> Hard limit: nothing is converted to TypeScript; #1045 owns the conversion and its next main integration carries this fix inside `index.ts`. Stay in `.mjs`, with minimal diffs. Red-first reproducer: `runner test-impact --base 0b00e5876` named the fixture `packages/agentic-workflow/test/fixtures/tool-choice-corpus.json` as a suite, and the push gate failed in `crate-suite-bun` handing that path to `bun test`; the red suite is `packages/agentic-workflow/test/test-impact.test.mjs`.

## Acceptance criteria

- **AC1 (S1)** — `test-impact`'s candidate/suite set requires an actual test-file
  naming convention: paths merely living under a test directory (a JSON corpus
  or an `.mjs` fixture/helper) never join the returned suites, while the shipped
  test-file conventions (`x.test.mjs`, `x.spec.ts`, `test_x.py`, `x_test.go`,
  `x_spec.rb`, `FooTest.java`) stay candidates; the red cases in
  `packages/agentic-workflow/test/test-impact.test.mjs` pass and the pre-existing
  cases stay green.
- **AC2 (S1)** — `scripts/local-gate.mjs` `applySuiteSelection`/`suiteStepArgv`
  drop non-suite paths a targeted verdict names before composing suite argv, so
  no fixture path reaches `bun test`; the new case in
  `tests/local-gate.test.mjs` shows the fixture omitted and the real selected
  suite retained.
- **AC3 (S2)** — the change stays in `.mjs` (no `.ts` source added or converted),
  existing verdicts, package boundaries and suite behavior are preserved, and
  the deterministic repository gate passes.

## Impact

- `packages/agentic-workflow/src/test-impact/index.mjs` — `TEST_FILE_PATTERNS`
  drops the location-only `/(^|\/)(tests?|__tests__|spec)\//` pattern so a test
  directory alone no longer makes a fixture or helper a suite candidate; the
  existing data/inert guard and every actual test-file naming convention remain.
- `scripts/local-gate.mjs` — imports `isTestFile` from the test-impact module
  and filters the suites in `applySuiteSelection` and `suiteStepArgv` so a
  targeted verdict naming a non-suite path cannot hand it to `run-root-suite` /
  `bun test`.
- `packages/agentic-workflow/test/test-impact.test.mjs` — red cases for a code
  fixture under a test directory and the test-file naming rule.
- `tests/local-gate.test.mjs` — red case for a targeted verdict naming a
  non-suite fixture alongside a real suite.
- `.changeset/test-impact-fixture-never-suite.md` — the existing patch intent
  updated to describe the naming-based filter and the local-gate guard.
- `docs/ROADMAP.md` and `docs/generated/units.md` — the unit row and projection
  reflect the landed fix through their writers/emitter.

## Surfaces

- packages/agentic-workflow
- scripts
- tests
- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `test-impact` candidate scan (`candidateTestFiles` -> `isTestFile`) | location only is no longer sufficient; actual test naming conventions decide | delivered |
| `scripts/local-gate.mjs` targeted suite selection | `applySuiteSelection`/`suiteStepArgv` call the shared `isTestFile` predicate before building argv | delivered |
| `scripts/test-route-map.json` union in `computeSelection` | route-map suites stay validated by the same suite filter at the argv boundary | covered by the local-gate guard |
| `run-root-suite` / `bun test` filters | never receives a fixture or helper path from a targeted verdict | delivered |

## Non-functional requirements

The charter names no standing requirements list for this slot; each row answers
the request and the repository's inviolable rules (IR3, IR9, IR11, IR12).

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| error states | fixture or helper named by a targeted verdict | covered — dropped before argv composition rather than handed to a runner that refuses it |
| observability | targeted verdict and gate output | covered — the fixed TEST IMPACT block and local-gate plan stay unchanged |
| performance | candidate scan and suite selection | covered — one regex/extension predicate per candidate path, linear in the tree scan |
| i18n-and-copy | committed artifacts | covered — English-only (IR9) |
| one-owner (IR11) | test-file predicate | covered — `local-gate` reuses `isTestFile` from `test-impact` instead of spelling a second pattern |

## Retirements

Nothing is retired: the fix narrows the candidate predicate and adds one guard
at the argv boundary. No command, flag or block line is removed; the existing
data-format guard stays as a narrower safety net.

## Non-goals

- No TypeScript conversion: the source stays `.mjs`; issue #1045 owns the
  conversion and will carry this fix into `index.ts` on its next main integration.
- No new CLI flag, verdict token or report-block field.
- No change to `classifyPath`'s inert/executable direction or to the route map.
- No weakening of the test-file conventions for non-JS stacks.

## Risk tier

The tier is computed, never chosen:
`bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony tier classify --paths packages/agentic-workflow/src/test-impact/index.mjs,scripts/local-gate.mjs,packages/agentic-workflow/test/test-impact.test.mjs,tests/local-gate.test.mjs,docs/fix/1057-test-impact-fixture-selection/SPEC.md,.changeset/test-impact-fixture-never-suite.md`
answered `standard`, `reason_kind: executable-content`, `signals: []`,
`task_size: {understood: true, contained_risk: contained, resumable_from_diff: true, ceremony: unit-doc, verification: gates}`.

- **Tier** — `standard` · **Task Size** — `understood + contained + resumable` (ceremony: unit-doc, verification: gates)
- **Named high-risk item** — none — not a high-tier unit

## Future

none — nothing deferred.

## Future cost

| Standing obligation | Who it binds |
|---|---|
| A suite candidate must match an actual test-file naming convention; location under a test directory alone never qualifies | every future `test-impact` candidate-set change |
| Suite argv producers reuse the shared `isTestFile` predicate rather than handing verdict suites directly to a runner | every future local-gate selection change |

## Applicable tests

- `packages/agentic-workflow/test/test-impact.test.mjs` — the hint's pure rules
  and CLI block, including the frozen-failure fixture cases.
- `tests/local-gate.test.mjs` — the gate's targeted selection and argv plan.
- The package suite (`bun run --cwd packages/agentic-workflow test`) and the
  repository deterministic gate (`bun scripts/local-gate.mjs`).

## Known pre-existing issues

- The original JSON-fixture reproducer is already covered by `c9e788825`
  (a data-format guard landed while issue #1057 stayed open). It does not excuse
  this unit: a non-test-named `.mjs` fixture under a test directory still passes
  the location pattern and still reaches `bun test` through `local-gate`.

## Tasks

- P1 — Cut this unit doc with its embedded planning ledgers, acceptance criteria and computed risk tier; update the existing crate changeset (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/1057-test-impact-fixture-selection/SPEC.md` prints `verdict PASS`)
  (Implements: S1, S2)
  - Relevant files: docs/fix/1057-test-impact-fixture-selection/SPEC.md, .changeset/test-impact-fixture-never-suite.md
- P2 — Land the RED cases in the two sibling suites alone and observe them fail: a non-test-named `.mjs` fixture under `test/`, and a targeted verdict naming a fixture alongside a real suite (validator: `bun test packages/agentic-workflow/test/test-impact.test.mjs tests/local-gate.test.mjs` exits 1 naming the new cases)
  (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow/test/test-impact.test.mjs, tests/local-gate.test.mjs
- P3 — Implement the naming-based `test-impact` filter and the `local-gate` suite guard through the shared predicate (validator: `bun test packages/agentic-workflow/test/test-impact.test.mjs tests/local-gate.test.mjs` exits 0)
  (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow/src/test-impact/index.mjs, scripts/local-gate.mjs
- P4 — Record evidence, update the changeset/unit doc and generated projection, then verify through the deterministic gate (validator: `bun scripts/local-gate.mjs --skip-network --jobs 2` prints PASS)
  (Implements: S1, S2)
  - Relevant files: docs/fix/1057-test-impact-fixture-selection/SPEC.md, .changeset/test-impact-fixture-never-suite.md, docs/generated/units.md

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | repository | `TEST_FILE_PATTERNS` still carries the location-only `/(^\|\/)(tests?\|__tests__\|spec)\//` pattern, so a non-test-named file under a test directory (for example `packages/agentic-workflow/test/fixtures.mjs` or `packages/pi-agentic-workflow/test/fixtures/advance-runner.mjs`) is admitted as a suite candidate | `packages/agentic-workflow/src/test-impact/index.mjs:80-86,173-178`; `find packages scripts tests -path '*/test*' -name '*.mjs'` names 13 non-test-named files under test trees | current at `02819a2a0` | O1 |
| PE-002 | repository | the earlier data-extension guard (`c9e788825`) already keeps the JSON fixture out of the base reproducer: `bun packages/agentic-workflow/bin/agentic-workflow.mjs test-impact --base 0b00e5876` at this head prints 10 real suites and no `tool-choice-corpus.json` | command output read this session; `packages/agentic-workflow/src/test-impact/index.mjs` DATA_EXTENSIONS guard | current at `02819a2a0` | O1, O4 |
| PE-003 | repository | `scripts/local-gate.mjs` imports only `classifyPath`; `applySuiteSelection` groups every targeted suite by package prefix and `suiteStepArgv` appends the suite strings verbatim to `run-root-suite` argv, with no test-file predicate | `scripts/local-gate.mjs:81,942-1010,1195-1222` | current at `02819a2a0` | O2 |
| PE-004 | repository | both sibling suites are green at the cut (`bun test packages/agentic-workflow/test/test-impact.test.mjs`: 21 pass; `bun test tests/local-gate.test.mjs`: 87 pass), so the new red cases are the only expected red | command output read this session | current at `02819a2a0` | O3 |
| PE-005 | tool-behaviour | `ceremony tier classify` over the planned path set answered `tier: standard`, `reason_kind: executable-content`, `signals: []`; the owner ordered the local-minimal route, so the owner is the external verifier | `bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony tier classify --paths …` (read this session) | current at `02819a2a0` | O3, O4 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, PE-001, PE-002 | `test-impact` returns only actual test-file candidates: a file merely under a test directory (JSON corpus or `.mjs` fixture/helper) never joins the suite list, while existing test-file naming conventions remain candidates | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/test-impact.test.mjs` exits 0 | red and green readouts in E lines plus the new fixture case name | verified |
| O2 | S1, PE-003 | `local-gate`'s `applySuiteSelection`/`suiteStepArgv` drop non-suite paths named by a targeted verdict before building suite argv, so a fixture never reaches `bun test` | P3 | P3 | execute-phase | `bun test tests/local-gate.test.mjs` exits 0 | red and green readouts in E lines plus the new targeted fixture case name | verified |
| O3 | S1, S2, PE-004 | no regression: existing test-impact verdicts, test-file conventions and gate selection behavior stay green, and the change stays in `.mjs` (no TypeScript conversion) | P3 | P2, P3 | execute-phase | `bun test packages/agentic-workflow/test/test-impact.test.mjs tests/local-gate.test.mjs` exits 0 AND `git diff --name-only 02819a2a0..HEAD -- '*.ts' '*.tsx'` prints no converted source path | suite readouts and diff output in E lines | verified |
| O4 | S2, PE-005 | documentation and repository state ship in the same change: the unit doc validates, the changeset lints clean, the projection stays current and the deterministic gate passes | P4 | P1, P4 | execute-phase | `bun scripts/local-gate.mjs --skip-network --jobs 2` prints PASS | gate readout and unit-doc/changeset checks in E lines | verified |

## Triaged steps

> Local-minimal apply route (owner-ordered); the router block is pasted after the
> doc cut for provenance and never overrides the owner's route.

```text
TRIAGE — 1057-test-impact-fixture-selection (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/1057-test-impact-fixture-selection
relay-seam: ask (relay.seam; absent = relays) — the question stays open
relay-next: create .agentic-workflow/relays/1057-test-impact-fixture-selection/ (charter → docs/fix/1057-test-impact-fixture-selection/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 1057-test-impact-fixture-selection P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/1057-test-impact-fixture-selection/status.md then agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/1057-test-impact-fixture-selection", leg: "1") as the final action · legs: 5 = 4 phases + 1 coherence review · final duty (coherence-review leg): push the branch, open the PR with `Closes #<issue>` and the unit doc as verification record, post the `/review-change` receipt at the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, and run `runner relay check 1057-test-impact-fixture-selection` to PASS before writing `State: Complete`
```

## Findings

No OPEN row: this unit runs the owner's local inline apply workflow (no
`review-change`, no `audit-pr`); the owner is the external verifier.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-19, the issue, verbatim:
  ```
  ### What happened

  A pre-push gate run on a prose-only branch fails at `crate-suite-bun` with **zero assertion failures**, deterministically.

  ### Root cause

  `test-impact`'s candidate-test-file scan admits **any file under a `test/` directory** — the convention pattern `/(^|\/)(tests?|__tests__|spec)\//` in `packages/agentic-workflow/src/test-impact/index.mjs` (`TEST_FILE_PATTERNS`) matches data files too.

  Concrete chain (branch `feat/1052-init-workspace-fresh-default`, base `0b00e5876`):

  1. The unit edits `docs/workflow/SKILL_CONTEXT_BUDGETS.json` (an executable-classified path in the route map's `skill-context` row).
  2. `test-impact --base 0b00e5876` answers `targeted` with 6 "suites", one of them `packages/agentic-workflow/test/fixtures/tool-choice-corpus.json` — a **JSON fixture**, not a suite. It enters via the `sources: path` matcher because the fixture's bytes quote the changed file's path (`rg -c` → 3 hits).
  3. `scripts/local-gate.mjs` `applySuiteSelection` → `suiteStepArgv` feeds that path to `run-root-suite` → `bun test packages/agentic-workflow/test/fixtures/tool-choice-corpus.json`.
  4. Bun refuses it: `The following filters did not match any test files … note: Tests need ".test", "_test_", ".spec" or "_spec_" in the filename` → exit 1 in ~10s, no test ever ran.

  ### Suggested fix (owner to decide)

  Filter the candidate/suite set in `test-impact` to actual test files (`/\.test\.[cm]?js$|\.spec\./`-equivalent) before returning suites, or have `applySuiteSelection`/`suiteStepArgv` drop non-suite paths a targeted verdict named — either way the fixture must never reach `bun test` as a filter.
  ```
- **L2** — 2026-12-19, the owner's request: local-minimal apply of issue #1057, hard limit `.mjs` only (no TypeScript conversion; #1045 owns the conversion), red-first reproducer in the test-impact suite, minimal diffs.
- **D1** — 2026-12-19, routing decision recorded before any target-surface byte: `local-minimal` — the computed risk tier is `standard` (`executable-content`, no escalating signals), the owner ordered the local-minimal route, the change is a focused predicate + argv guard, and the owner is the external verifier; no `review-change`, `audit-pr` or fold cycle runs.
- **E1** — 2026-12-19, baseline at `02819a2a0`: `bun test packages/agentic-workflow/test/test-impact.test.mjs` · exit 0 · 21 pass / 0 fail; `bun test tests/local-gate.test.mjs` · exit 0 · 87 pass / 0 fail; `bun packages/agentic-workflow/bin/agentic-workflow.mjs test-impact --base 0b00e5876` · exit 0 · 10 suites, no fixture (the JSON fixture is already excluded by `c9e788825`; non-test-named `.mjs` fixtures under test dirs remain admitted by the location pattern).
- **P2** — 2026-12-19, RED cases landed alone in `cbb325d38`: a non-test-named `.mjs` fixture under `test/`, and a targeted verdict naming a fixture alongside a real suite; observed red before implementation (E2).
- **E2** — 2026-12-19, RED run at `cbb325d38`: `bun test packages/agentic-workflow/test/test-impact.test.mjs` · exit 1 · 20 pass / 2 fail — the case pattern rejected `test/fixtures/tool-choice-corpus.mjs` and the CLI case listed `test/fixtures/tool-choice-corpus.mjs` beside `test/budgets.test.mjs`; `bun test tests/local-gate.test.mjs -t "targeted selection drops a non-suite path"` · exit 1 · the planned `selected:` argv carried `packages/agentic-workflow/test/fixtures/tool-choice-corpus.mjs` (O1, O2).
- **P3** — 2026-12-19, implementation landed in `c99e11f9b`: `TEST_FILE_PATTERNS` drops the location-only pattern and `local-gate` filters suites through the shared `isTestFile` predicate in `applySuiteSelection` and `suiteStepArgv` (O1, O2).
- **E3** — 2026-12-19, GREEN run at `c99e11f9b`: `bun test packages/agentic-workflow/test/test-impact.test.mjs` · exit 0 · 22 pass / 0 fail; `bun test tests/local-gate.test.mjs` · exit 0 · 88 pass / 0 fail; `bun packages/agentic-workflow/bin/agentic-workflow.mjs test-impact --base 0b00e5876` · exit 0 · 32 real suites and no fixture in the list (O1, O2).
- **E4** — 2026-12-19, differential against base `02819a2a0` in `/tmp` scratch (removed after): `math --paths`, prose-only `--paths README.md` and missing-path refusal were stdout/stderr/exit byte-identical; the only requested delta is the code-fixture case where the base listed `test/fixtures/tool-choice-corpus.mjs` and the change lists `test/budgets.test.mjs` only; local-gate `--dry-run` on a targeted fixture repo dropped the same fixture from `selected:` argv while retaining the real suite (O1, O2, O3).


- **P4** — 2026-12-19, documentation and state landed in `8f472e63e`: fixture evidence and obligations recorded, the `## Fixes` row slug reconciled through `ceremony roadmap row-upsert --slug 1057-test-impact-fixture-selection` with CAS, and `docs-generate` re-emitted the units projection and roadmap summary.
- **E5** — 2026-12-19, unit and state validators: `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 1057-test-impact-fixture-selection validate docs/fix/1057-test-impact-fixture-selection/SPEC.md` · exit 0 · `{"ok": true, "violations": []}`; `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/1057-test-impact-fixture-selection/SPEC.md` · exit 0 · `verdict PASS` (6/6 per phase); `bun scripts/lint-changeset.mjs .changeset/test-impact-fixture-never-suite.md` · exit 0 · `ok`; `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` · exit 0 · `verdict: PASS`; `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle` · exit 0 · `verdict: PASS` · 393 unit docs, 0 violations; `bun scripts/red-first.mjs` · exit 0 · `verdict: PASS` · 0 findings (O1-O4).
- **G1** — 2026-12-19, `bun scripts/local-gate.mjs --skip-network --jobs 2` at `8f472e63e` · exit 0 · `local-gate: PASS — 16 step(s) in 726s` (including the full `crate-suite-bun` corpus: 286 suites PASS).

## Next

Owner external verification of the local-minimal diff and the obligation validators.

## References

- Issue [#1057](https://github.com/gtrabanco/agentic-workflow/issues/1057) — `Closes #1057`.
- Earlier partial fix `c9e788825` + red-first `a19c2e25f` (PR #1048) for the JSON corpus shape.
- Conversion owner: issue #1045 (TypeScript runner conversion) — this change stays `.mjs`.

## Branch

`fix/1057-test-impact-fixture-selection`

## Depends on

none

## Regression scope

| Scenario | Verification |
|---|---|
| JSON corpus fixture under `test/fixtures/` that mentions a changed path stays out of the suite list | `packages/agentic-workflow/test/test-impact.test.mjs` pre-existing data-fixture case (unchanged) |
| actual test-file conventions (`x.test.mjs`, `x.spec.ts`, `test_x.py`, `x_test.go`, `x_spec.rb`, `FooTest.java`) remain candidates | the same suite's test-file-pattern case |
| a targeted verdict still runs the real selected suite and skips packages with no selected suite | `tests/local-gate.test.mjs` pre-existing targeted-selection cases plus the new fixture-omission case |
| empty and refusing verdicts still fail closed to skip/full as before | the same suite's existing empty/refusal/full-fallback cases |
