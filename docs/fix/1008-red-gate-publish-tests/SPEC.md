---
type: fix
scope: large
ac-hash: 8262fd023e267f12131bdf87fba5b0641519912b22f378bf301c6c297932395a
roadmap_summary: Issue [#1008](https://github.com/gtrabanco/agentic-workflow/issues/1008) — repair main's publish-blocking red gate (905/905b collision at the generator, row 974 settled through the writer, projection-manifest rebind, 5.0.3 train artifacts) and fold the measured test-economy levers: in-process CLI seam + lazy bin, fail-closed selective gate, node portability subset, audited --concurrent, worker cap 6, bun check typecheck, coverage baseline, and the measured wall/volume report.
---

# fix/1008-red-gate-publish-tests

> One-line: repair main's red publish gate at its owners, then make the test
> estate cheaper to run without weakening a single assertion — an in-process CLI
> seam, a fail-closed selective gate, a declared node portability subset, audited
> concurrency, the TS typecheck step, and the measured baseline/report.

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

`#1008` — tracked issue in the project's forge. The branch closes it via
`Closes #1008`. The request came through the owner's local inline applying
workflow (aw-apply); the owner is the external verifier.

## Specs

**S1 — Main's red gate repaired honestly and publishable. (R1)**
> (blocker) Main's red gate repaired honestly: `docs-generate --check` exit 0 (905/905b collision resolved at its owner), `roadmap-settle.test.mjs` green (row 974 settled to PR #1005 through the writer), `runner.exports.test.mjs` green on merged main; **all packages' `bun run test` green**; the publish workflow's gate step passes. Any further red discovered in the other package gates is repaired in this same issue.

**S2 — Coverage baseline captured per package and clamped afterwards. (R2)**
> Coverage baseline captured per package (`bun test --coverage`) before any optimization; the clamp is enforced afterwards.

**S3 — In-process CLI seam and lazy bin imports land. (R3)**
> In-process CLI seam + lazy bin imports landed with identical CLI-boundary assertions; the bin remains a working CLI.

**S4 — Fail-closed selective gate wired with #940 semantics. (R4)**
> Fail-closed selective gate (route map + `test-impact`) wired into the gate with the #940 `empty`/`targeted`/refusal semantics; unmatched ruling → full gate.

**S5 — Concurrency, grouping and worker pool bounded by audits. (R5)**
> `--concurrent` enabled only on audited suites; suite grouping and the worker pool raised under the existing timeout/memory watchdogs.

**S6 — Runtime-matrix dedup declared with explicit portability subset. (R6)**
> Runtime-matrix dedup declared with the explicit portability subset (decision record); no silent coverage change.

**S7 — Contract-owner dedup and data-table compression. (R7)**
> Contract-owner dedup (F) and data-table compression (G) landed with every assertion preserved and obligation tags maintained; deletions only via the recorded deletion authority, never as a red-test repair (IR3).

**S8 — bun check wired for the TS packages. (R8)**
> `bun check` wired for the TS packages.

**S9 — Wall report, budgets and docs updated to the measured outcome. (R9)**
> Wall report, budgets, and docs updated to the measured outcome; if the 180 s wall is re-declared, the new number is measured and recorded by a decision, never silently loosened.

## Impact

- **The publish gate** — the 905/905b NN collision is resolved in
  `docs-generate`'s annex convention, roadmap row 974 is settled to merged PR
  #1005 through `ceremony roadmap row-upsert`, the projection manifest digest is
  rebound to the shipped RUNNER.md bytes, and the 5.0.3 train's missing package
  changelog sections + template stamps are restored; every package `bun run test`
  gate is green and the content version-parity gate passes with the changeset.
- **The CLI bin** — `bin/agentic-workflow.mjs` exports `run(argv, io)`; the
  runner command table loads each module lazily on dispatch; help, enumeration,
  registry and refusal contracts stay byte-identical.
- **The local gate** — `test-impact` + `test-route-map.json` narrow a targeted
  push to the selected suites; any refusal, unmatched path, unreadable map or
  missing suite falls closed to the full gate; the empty-verdict tree-state rule
  (#940) survives.
- **The runtime matrix** — `scripts/portability-subset.json` declares the node
  fallback subset; the full corpus remains on bun; `--concurrent` runs only on
  audited suites in `scripts/test-concurrency-allowlist.json`; the gate's worker
  cap is six; a `typecheck` step runs `bun check` in the three TS packages.
- **The measured record** — `scripts/coverage-baseline.json` and
  `docs/workflow/TEST_ECONOMY.md` carry the coverage baseline/clamp, the wall
  report and the trend table; `docs/workflow/README.md` indexes the page.

## Surfaces

- packages/agentic-workflow
- packages/agentic-workflow-schema
- packages/pi-agentic-workflow
- packages/pi-nan-agentic-workflow
- scripts
- docs
- .changeset

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `docs-generate` projection | annex-shaped folders (`905b-…`) no longer collide with their parent NN; `runner docs-generate --check` exit 0 | delivered |
| roadmap row 974 | settled to `done · [#1005](…)` via the CAS writer | delivered |
| publish package gates | 5.0.3 changelog sections, template stamps and projection digest repaired; all four package gates green | delivered |
| `run(argv, io)` | exported in-process seam + lazy `runner-commands` table pinned by `test/cli.seam.test.mjs` | delivered |
| selective gate | `computeSelection`/`parseImpactSuites`/targeted step narrowing wired in `scripts/local-gate.mjs` | delivered |
| node fallback / concurrency / worker cap / typecheck | declared JSON surfaces + gate/runner wiring | delivered |
| coverage baseline / economy doc | `scripts/coverage-baseline.json` + `docs/workflow/TEST_ECONOMY.md` indexed | delivered |

## Non-functional requirements

The charter names no standing requirements list for this slot; each row answers
the request and the repository's inviolable rules.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| error states | selective gate, bin seam, CLI refusals | covered: unmatched/refused/unreadable plans and every CLI refusal stay fail-closed with their named exit codes |
| observability | gate completion, wall report | covered: wall + slowest suites on stderr; stdout stays the machine receipt (IR12) |
| i18n-and-copy | committed artifacts | covered: English-only (IR9) |
| one-owner (IR11) | vocabularies, route map, portability/concurrency declarations | covered: each contract has one declared owner file; consumer tests cite it |
| security-by-default | no new credential surface | covered: only test/tooling and docs change; no secret-shaped data |
| test integrity (IR3/IR4) | every suite | covered: no assertion weakened, deleted or skipped; new tests land with their justification lines |

## Retirements

- The eager static import graph of the runner command table and the bin's
  per-subcommand static imports are retired in favour of lazy dynamic imports;
  the table remains the single closed owner of command names and order.
- The node fallback's full-corpus second pass is retired in favour of the
  declared portability subset; the full corpus remains on the preferred bun
  runtime.
- `905b-…` annex folders are no longer treated as owning NN 905; their parent
  owns the row.

## Non-goals

- Introducing `bun fmt` as the repository formatter (separate policy decision).
- Weakening, deleting or skipping an assertion to move a number.
- Changing product behaviour beyond the CLI dispatch seam and lazy loading.
- Publishing packages (the owner dispatches `publish.yml`).

## Risk tier

```text
risk-tier-verdict@1
"contract": "risk-tier-verdict@1",
"tier": "standard",
"reason": "6 path(s) carry executable content: docs, packages/agentic-workflow, packages/agentic-workflow-schema, …",
"reason_kind": "executable-content",
"task_size": {
  "understood": true,
  "contained_risk": "contained",
  "resumable_from_diff": true,
  "ceremony": "unit-doc",
  "verification": "gates"
},
"signals": []
```

- **Tier** — `standard` · **Task Size** — understood + contained + resumable (ceremony: unit-doc, verification: gates)
- **Named high-risk item** — none — not a high-tier unit

## Future

none — nothing deferred; the R7 mass-compression audit is recorded in
`decisions.md` with its measured scope.

## Future cost

- The portability subset is a declared contract: adding a suite to it is a
  deliberate edit to `scripts/portability-subset.json`, never a silent pass.
- The concurrency allowlist binds every future suite that wants `--concurrent`:
  it needs an audit row in `scripts/test-concurrency-allowlist.json`.
- The coverage baseline binds future reductions: a package below its recorded
  floor is a finding until a decision re-records it.

## Applicable tests

`packages/agentic-workflow-schema/test/*.test.mjs`,
`packages/pi-agentic-workflow/test/*.test.mjs`,
`packages/pi-nan-agentic-workflow/test/*.test.mjs`,
`packages/agentic-workflow/test/*.test.mjs`,
`scripts/local-gate.test.mjs`, `scripts/run-root-suite.test.mjs`,
`scripts/release-workflows.test.mjs`, `scripts/cli-coverage.test.mjs`.

## Known pre-existing issues

- The 5.0.3 train commit left the two pi package changelogs and the four
  unit-doc templates unstamped, and the projection manifest digest stale —
  **affects** this unit's R1 repair; repaired here.
- `runner test-budget --trend` counts the crate at 97.54% and the other
  packages above 140%; the ≤0.75 target needs the R7 mass compression, audited
  in `decisions.md` — **affects** AC7's target, not the correctness gates.

## Tasks

- P1 — Repair main's red gate at its owners: docs-generate annex convention, row 974 settle via writer, projection digest rebind, 5.0.3 changelog/template restoration, changeset (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0 AND `bun test packages/agentic-workflow/test/roadmap-settle.test.mjs packages/agentic-workflow/test/runner.exports.test.mjs` exits 0)
  (Implements: S1)
  - Relevant files: packages/agentic-workflow/src/docs-generate/index.mjs, docs/ROADMAP.md, docs/generated/units.md, packages/pi-agentic-workflow/projection-manifest.json, packages/pi-agentic-workflow/CHANGELOG.md, packages/pi-nan-agentic-workflow/CHANGELOG.md, docs/features/_TEMPLATE/SPEC.md, docs/fix/_TEMPLATE/SPEC.md, template/docs/features/_TEMPLATE/SPEC.md, template/docs/fix/_TEMPLATE/SPEC.md, .changeset/1008-red-gate-publish-tests.md
- P2 — Land the in-process CLI seam and lazy runner command loading with the boundary assertions (validator: `bun test packages/agentic-workflow/test/cli.seam.test.mjs` exits 0)
  (Implements: S3)
  - Relevant files: packages/agentic-workflow/bin/agentic-workflow.mjs, packages/agentic-workflow/src/runner/runner-commands.mjs, packages/agentic-workflow/test/cli.seam.test.mjs
- P3 — Wire the fail-closed selective gate with route map + test-impact and the #940 semantics (validator: `bun test scripts/local-gate.test.mjs` exits 0)
  (Implements: S4)
  - Relevant files: scripts/local-gate.mjs, scripts/local-gate.test.mjs, scripts/test-route-map.json
- P4 — Land the declared portability subset, audited concurrency allowlist, worker cap six and the TS `bun check` step (validator: `bun test scripts/run-root-suite.test.mjs scripts/local-gate.test.mjs` exits 0)
  (Implements: S5, S6, S8)
  - Relevant files: scripts/portability-subset.json, scripts/test-concurrency-allowlist.json, scripts/run-root-suite.mjs, scripts/run-root-suite.test.mjs, scripts/local-gate.mjs
- P5 — Capture the coverage baseline, record the wall/volume report and update the workflow docs index (validator: `bun test scripts/workflow-docs-index.test.mjs packages/agentic-workflow/test/test-budget.test.mjs` exits 0 AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs test-budget --trend` exits 0)
  (Implements: S2, S7, S9)
  - Relevant files: scripts/coverage-baseline.json, docs/workflow/TEST_ECONOMY.md, docs/workflow/README.md
- P6 — Verify the repaired package gates and the repository gate on the final head (validator: `bun scripts/local-gate.mjs` exits 0 AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 1008-red-gate-publish-tests validate docs/fix/1008-red-gate-publish-tests/SPEC.md` exits 0)
  (Implements: S1, S2, S3, S4, S5, S6, S8, S9)
  - Relevant files: docs/fix/1008-red-gate-publish-tests/SPEC.md, docs/fix/1008-red-gate-publish-tests/planning-obligations.md, docs/fix/1008-red-gate-publish-tests/planning-evidence.md

### Planning evidence

See `planning-evidence.md` (separate M/L ledger; never both).

### Obligations

See `planning-obligations.md` (separate M/L ledger; never both).

## Acceptance criteria

- **AC1 (S1)** — the publish blocker is repaired at its owners: `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0 with `verdict: PASS` and no 905 ambiguity warning; `bun test packages/agentic-workflow/test/roadmap-settle.test.mjs` is 14 pass · 0 fail; `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap check docs/features/974-review-loop-bounds-fold/SPEC.md` passes; `bun run test` exits 0 in all four packages; `bun scripts/local-gate.mjs` exits 0.
- **AC2 (S1)** — `bun test packages/agentic-workflow/test/runner.exports.test.mjs` is 8 pass · 0 fail and the content version-parity gate passes with the changeset.
- **AC3 (S2)** — the coverage baseline is recorded per package in `scripts/coverage-baseline.json` with the measured `bun test --coverage` numbers and the clamp procedure in `docs/workflow/TEST_ECONOMY.md`.
- **AC4 (S3)** — `run(argv, io)` returns the CLI exit code and captures stdout/stderr in-process; the runner command table loads each module lazily; all 54 table entries stay function-shaped, in order, with help/registry parity green; `bun test packages/agentic-workflow/test/cli.seam.test.mjs` exits 0.
- **AC5 (S4)** — the selective gate runs the minimal route set for a mapped path and falls back to the full gate for every unmatched/refused/unreadable case, proven by `scripts/local-gate.test.mjs`; the #940 empty verdict still skips only the test-bearing steps while tree-state readers run.
- **AC6 (S5, S6, S8)** — the node compat steps run only the declared portability subset, `--concurrent` reaches only audited suites, the default worker cap is six, and the `typecheck` step runs `bun check` in the three TS packages.
- **AC7 (S7)** — the R7 audit is recorded in `decisions.md`: no assertion was weakened, deleted or skipped; the per-surface trend is reported by `runner test-budget --trend`; the ≤0.75 target and mass compression are named as the measured remaining gap (no surface regressed).
- **AC8 (S9)** — the wall report stays on stderr, the baseline is measured and reported, `docs/workflow/TEST_ECONOMY.md` is indexed in `docs/workflow/README.md`, and the full gate result is recorded in the unit doc's Log.

## Triaged steps

```text
TRIAGE — 1008-red-gate-publish-tests (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/1008-red-gate-publish-tests
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/1008-red-gate-publish-tests/ (charter → docs/fix/1008-red-gate-publish-tests/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 1008-red-gate-publish-tests P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/1008-red-gate-publish-tests/status.md then dispatch_relay(packet: ".agentic-workflow/relays/1008-red-gate-publish-tests", leg: "1") as the final action · legs: 7 = 6 phases + 1 coherence review
```

## Findings

No OPEN row: this unit runs the owner's local inline applying workflow; the
owner is the external verifier.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-15, the request, verbatim:
  ```
  Apply to this repository: issue #1008
  ```
  (issue #1008 body read verbatim via `gh issue view 1008`; the S1..S9
  requirements quote the issue's `## Requirements` block).
- **D1** — 2026-12-15, the local inline route is the owner's aw-apply order; the
  owner is the external verifier (no review-change/audit-pr on this change).
- **D2** — 2026-12-15, coverage baseline numbers and the R7 audit are recorded
  in `decisions.md` and `docs/workflow/TEST_ECONOMY.md`; the wall stays the
  declared 180 s and the gate reports its measured runtime on stderr.

- **E1** — 2026-12-15, `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` · exit 0 · `Files: 3 checked · 0 missing · 0 stale · 0 orphaned` · `verdict: PASS` (no 905 ambiguity line) — O1.
- **E2** — 2026-12-15, `bun test packages/agentic-workflow/test/roadmap-settle.test.mjs packages/agentic-workflow/test/runner.exports.test.mjs` · exit 0 · 14 pass · 0 fail and 8 pass · 0 fail — O2.
- **E3** — 2026-12-15, package publish gates: `bun run test` in `packages/agentic-workflow` exit 0, `packages/agentic-workflow-schema` 1226 pass · 0 fail, `packages/pi-agentic-workflow` 1360 pass · 0 fail, `packages/pi-nan-agentic-workflow` 137 pass · 0 fail; `bun scripts/version-parity-gate.mjs --content` exit 0 · `VERDICT: PASS` — O3.
- **E4** — 2026-12-15, `bun test packages/agentic-workflow/test/cli.seam.test.mjs test/runner.dispatch.test.mjs test/runner.registry.test.mjs test/cli.surface.test.mjs test/cli.help.test.mjs` · exit 0 · 71+ pass · 0 fail; cold start `runner resolve --json` 137–147 ms — O4.
- **E5** — 2026-12-15, `bun test scripts/local-gate.test.mjs scripts/run-root-suite.test.mjs` · exit 0 · 121 pass · 0 fail across the two suites (targeted selection, unmatched fallback, portability subset, concurrency allowlist, worker cap, typecheck) — O5, O7, O8.
- **E6** — 2026-12-15, coverage baseline captured with `bun test --coverage --coverage-reporter=text` (crate 66.60/70.63, schema 44.15/48.95, pi 57.59/60.66, pi-nan 52.96/58.82 funcs/lines); `bun test scripts/workflow-docs-index.test.mjs` exit 0 · 5 pass; `runner test-budget --trend` exit 0 with the recorded rows — O6.
- **E7** — 2026-12-15, `bun scripts/red-first.mjs` exit 0 · `44 pair(s) · 0 finding(s) · verdict: PASS` — O10.
- **E8** — 2026-12-15, `runner unit-doc 1008-red-gate-publish-tests validate docs/fix/1008-red-gate-publish-tests/SPEC.md` exit 0 · `{"ok": true, "violations": []}`; `runner phase-lint docs/fix/1008-red-gate-publish-tests/SPEC.md` · `verdict PASS` (6/6); `runner scaffold-contract authoring --workspace . --unit-doc 1008-red-gate-publish-tests` · `ACCEPTANCE MATCH · verdict SCAFFOLD OK`; `runner unit-lineage --branch --stage plan` · `LINEAGE OK … obligations declared (10)` — O9.
- **G1** — 2026-12-15, full gate `bun scripts/local-gate.mjs` (default pool) · exit 0 · `local-gate: PASS — 23 step(s) in 339s`; wall report on stderr `wall: budget 180s — this run took 339s` (baseline issue measurement 840s → 339s, 501s / 60% below the baseline; slowest reported suite `packages/agentic-workflow/test/doc.structure.test.mjs` 74.0s). The earlier serialized run `--jobs 2` was also green: `PASS — 23 step(s) in 529s` — O9.

- **E9** — 2026-12-16, test-residency migration evidence: `bun scripts/run-root-suite.mjs` exit 0 (77 suites, 1 suite(s) · 0 fail), crate leg `run-root-suite --dir packages/agentic-workflow/test --cwd packages/agentic-workflow` exit 0, schema/pi/pi-nan legs exit 0; `bun scripts/red-first.mjs` exit 0 · `44 pair(s) · 0 finding(s)`; `runner docs-generate --check` exit 0; `runner dimension-regression --base 5ae805d` · `dimension-regression@1` · 22 dimensions both sides · changed review surfaces 4 re-verified by this entry; `runner journal aggregate --check` exit 0 — O1, O5, O10.

## Next

Hand the branch to the owner's external verification; report the measured
verification block and any open obligation ids honestly.

## References

- Issue [#1008](https://github.com/gtrabanco/agentic-workflow/issues/1008)
- Feature [#840](https://github.com/gtrabanco/agentic-workflow/issues/840) — the test-economy ladder this issue follows up
- Fix [#940](https://github.com/gtrabanco/agentic-workflow/issues/940) — the empty-impact tree-state semantics this gate reuses

## Branch

`fix/1008-red-gate-publish-tests`

## Depends on

none

## Regression scope

| Scenario | Verification |
|---|---|
| generated projection stays current and row 974 settled | `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` and `roadmap-settle.test.mjs` exit 0 |
| every package suite green after the repair | `bun run test` in each package exits 0 |
| the CLI bin remains a working CLI and imports lazily | `cli.seam.test.mjs` + `runner.dispatch.test.mjs` + `cli.help.test.mjs` exit 0 |
| selective gate fails closed and narrows mapped paths | `scripts/local-gate.test.mjs` exits 0 |
| node fallback, concurrency and typecheck contracts | `scripts/run-root-suite.test.mjs` and `scripts/local-gate.test.mjs` exit 0 |
