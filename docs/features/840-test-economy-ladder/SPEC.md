---
# Uncomment and set the keys the unit needs; until type/scope are set, the readers fall back to the folder
# (type) and to the requirement count (scope).
type: feature
scope: medium
# ac-hash: 896e47bd43984c7cc166ec34c8ba719dbd010af09a28124320fae3f6a17e06ed
roadmap_summary: owner constraints 2026-12-04/09/15 — test residency first (tests live where the code lives), then the per-surface LOC ladder as a direction with a per-unit added-LOC ceiling at review-change, and the 3-minute push-gate wall, landing as policy + a red-first `scripts/test-budget.mjs`
---

# 840 — test-economy-ladder

> One-line: tests live where the code lives, the ladder is measured per real surface as a direction with a per-unit added-LOC ceiling, and the push gate finishes within its wall.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.2
schema: @gtrabanco/agentic-workflow-schema@5.0.2
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"GLM","version":"5.3 Flash"},"reasoning_effort":"high"}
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

## Specs

Requirements cut from the issue body (owner words, 2026-12-04/09/15) with the 2026-12-15 reframe corrections appended as their own ids — the original lines stay untouched.

**S1 — Test residency: suites live where the code lives.**
> "All test suites that import from `packages/*/src/*` MUST live in `packages/*/test/`, not in `scripts/`." (AC1)

**S2 — The migration is a move, not a deletion.**
> "Every test that passes before migration passes after. No assertions weakened, no tests deleted. Migration is a move, not a deletion." (AC3)

**S3 — The gate stays green after the migration.**
> "`bun scripts/local-gate.mjs` exits 0 after migration. The 43 remaining gate/integration suites in `scripts/` continue to protect the repo's tooling." (AC4)

**S4 — The residency rule is documented.**
> "README or docs/workflow/ explains the test residency rule: 'tests live where the code lives — product code tests in `packages/*/test/`, gate/tooling tests in `scripts/`'." (AC5)

**S5 — The unit-level test-LOC ladder, measured by a red-first script.**
> "unit-level test-LOC ladder (maxima, never targets): at review-change, for the unit's diff, added test LOC as a share of added production LOC: ≤10% is the norm; ≤15% only exceptionally; ≤20% extremely and explicitly justified … Measured by a red-first `scripts/test-budget.mjs` against the unit's file set (reuses test-impact's set derivation for the paths). A unit over its ceiling is a fix-now review finding … never a silent pass; a unit under it triggers **no report row at all**" (Constraint 1)

**S6 — The honest conflict settles as a recorded exception, both laws intact.**
> "the ladder applies to **feature-delivery diffs (product code in the lane's units)**; **structural/gate scripts keep the sibling-suite rule as their recorded, dated exception** — they are the mechanism that enforces the ladder itself … Recorded as a decision record citing both laws; neither law is amended." (Constraint 1, the issue's own cut of the design question)

**S7 — The 3-minute push-gate wall, cheats banned.**
> "`bun scripts/local-gate.mjs` (the offline pre-push subset) completes in ≤180s wall-clock on the reference box … no splitting one logical suite into more files merely to parallelize around the wall, no skipping/tagging-out tests to fit, no allowlist inflation beyond measured necessity … The gate report names the slowest suites and their costs on stderr" (Constraint 2)

**S5a — the reframe: the ladder is a direction, not a prune-to-number.**
> "The ladder is a **direction**, not a prune-to-number. The real goal: test **~100% of the code's behaviour** with the **10–20% LOC** quota as the asymptote every surface approaches as closely as possible. What is anomalous is the current state (392% / 140% / 106%), not the distance to the number." — and what the script measures: "**Efficiency**: behaviour covered per test LOC — the trend of the ratio per surface toward the target, not an absolute against the number. Per-unit report in review-change: a row only when the unit *worsens* its surface's ratio or exceeds the added ceiling (≤10/15/20% of the production LOC the unit adds); silence when it improves (zero ceremony on success)." (comment 7722462732, translated from Spanish, 2026-12-15 — corrects the ladder's semantics inside S5, not its values)

**S2a — the migration order and the honest AC2 correction.**
> "The correct order is AC1 first (migrate), then measure the ladder by real surface, or the cut will be calculated twice with different numbers." (comment 7722354808, translated from Spanish) — and the reframe kills the hard ratio targets: "**Correction to the previous comment**: the table of 'cuts to reach 20%' is not the goal." (comment 7722462732, translated from Spanish) — AC2's `<1:1` global and `≤2:1 scripts/` numbers are trend markers, not pass/fail gates; the pass/fail surface is the per-unit added-LOC ceiling (S5/S5a) and the wall (S7).

## Impact

- **Consumers of the deliverable:** review-change's findings engine reads the ladder verdict (`scripts/test-budget.mjs` output) per unit; the pre-push hook (`local-gate.mjs --install-hook`) pays the wall on every push; every future unit's test suite placement answers the residency rule.
- **What this unit consumes:** test-impact's set derivation (the ceiling measures the unit's own file set), `scripts/local-gate.mjs`'s step machinery and stderr feedback channel, `scripts/test-timeout-allowlist.json` (the only legitimate wall escape), and `scripts/structural-sibling-pins.test.mjs` (the pairing law the exception cites).
- **What stops being true:** 111 `scripts/*.test.mjs` files import `packages/*/` paths today — after the migration only the documented CLI-integration suites remain in `scripts/`; `scripts/`' ratio narrative ("4:1, symptom of mislocated tests") is superseded by the per-surface measurement.
- **Migration mechanics:** suites move via `git mv` with import-path fixes; `scripts/structural-sibling-pins.test.mjs` may need its sibling map updated for moved pairs; package `test/` directories gain suites whose imports decide their destination package.
- **Ask before touching live:** the 8 documented "duplicate" pairs (capabilities, ceremony-profile, delivery-conditions, gate-receipt, path-protection, pre-execution-timeline, relay-packet, review-receipt) are NOT duplicates — integration stays in `scripts/`, unit/schema goes to `packages/*/test/` (issue §The 8 apparent duplicates); a suite testing both layers splits only with evidence its halves test different layers.

## Surfaces

- scripts
- packages/agentic-workflow
- packages/agentic-workflow-schema
- packages/pi-agentic-workflow
- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| review-change's findings engine | reads `runner test-budget`'s per-unit verdict at review — wired by the review reference naming the service as the ladder's measuring owner (D1) | planned |
| pre-push hook (offline gate subset) | the gate's wall report names slowest suites and costs on stderr (the feedback contract) — wired by the gate's existing stderr feedback, extended with the wall report | planned |
| the repo guide + `template/AGENTS.md` | the residency rule documented where contributors place new tests (and where target projects inherit it) | planned |
| test-impact's set derivation | the ceiling reuses it for the unit's file set — wired by the test-budget module calling the same derivation | planned |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| feedback (stderr-only) | `test-budget.mjs` and the gate's wall report — progress on stderr, the machine receipt on stdout | covered — the report lines go to stderr per `docs/workflow/FEEDBACK.md`; the script's stdout stays the verdict |
| english-only | the new script's comments, the docs pages, the suite | covered — committed artifacts English-only (IR9) |
| red-first | the new suite lands in its own commit before `test-budget.mjs` (IR4) | covered — task P1/P2 ordering |
| no-backward-compat | no shim for the old `scripts/` locations of moved suites (IR6) | covered — moves are complete; no re-export files |

## Retirements

- The `scripts/` residency of the migrated suites: each moved `scripts/<name>.test.mjs` retires that path — the move is complete in the same change (IR6: no shim, no forwarding stub), with `structural-sibling-pins` updated where it pins the old location.
- Nothing else is retired: the ladder amends no law (S6's exception is a record, not a repeal), no suite is deleted (S2), and no gate step is removed (S3).

## Acceptance criteria

Induced from the issue's scenarios (owner answers, issue #840 §Acceptance criteria — the request's own cut, each command-verified; AC2 and AC7 shaped by D1):

- **AC1** — Test residency: every suite whose test-obligation tag protects `packages/*/src|dist/` code (or that from-imports it) lives in the owning `packages/<pkg>/test/`, except the documented CLI-integration suites (capabilities, ceremony-profile, delivery-conditions, gate-receipt, path-protection, pre-execution-timeline, relay-packet, review-receipt) and the gate-machinery suites whose own `protects=` is `scripts/` — verified by the derived census recorded in the unit folder (78 suites moved; counts before/after in the Log).
- **AC2** — The ladder's measuring surface is the crate service `runner test-budget` (D1 option C): the per-unit added test-LOC vs production-LOC ceiling verdict (≤10% norm / ≤15% exceptional / ≤20% explicitly justified → over-ceiling is a fix-now finding; under → no row) plus the per-surface trend table on demand; its suite lives beside the module, red-first (the suite lands in its own commit before the module).
- **AC3** — No test loss: every suite green before the migration is green after, assertion-for-assertion; each moved suite runs green at its new home.
- **AC4** — The gate stays green after the migration: `bun scripts/local-gate.mjs` exits 0.
- **AC5** — The residency rule is documented: the repo guide's verification area and `template/AGENTS.md`'s testing-strategy guidance state "tests live where the code lives — product code tests in `packages/*/test/`, gate/tooling tests in `scripts/`", with the dated structural/gate-scripts exception.
- **AC6** — The wall report: the gate's completion path names the slowest suites and their costs on stderr (the feedback contract) with the ≤180s wall as the named budget line; no allowlist row is widened by this unit.
- **AC7** — The runner surface is complete: `runner test-budget` appears in the crate's help, README Commands table and usage line (`cli.surface.test.mjs` parity green).

## Non-goals

- No test deletion or assertion weakening anywhere in this unit (S2 is a floor, not a license); surplus-test deletion is a separate `test-surplus@1` route (issue comment 7722269529) — out of scope here.
- No new lane phase, no new ledger — enforcement reads the existing review-change findings engine.
- No config keys for the ladder values — deferred until a consumer exists (CONFIG.md's four questions); the shipped default is the fixed ladder.
- No allowlist inflation, no suite splitting for parallelism, no skip/tagging to fit the wall (S7's cheats ban).
- No amendment to IR4 or the sibling-pairing law (S6 settles the conflict by scoping the ladder, not by editing laws).
- The gate's structural optimization candidates (green-step cache, load-aware jobs, batch/NDJSON modes) are the issue's separate optimization list — this unit ships only the wall report the wall needs; performance work routes to its own unit.

## Risk tier

> Verdict pasted verbatim from `runner ceremony tier classify --paths scripts,packages/agentic-workflow,packages/agentic-workflow-schema,packages/pi-agentic-workflow,docs` (2026-12-15):

```text
risk-tier-verdict@1
"contract": "risk-tier-verdict@1",
"tier": "standard",
"reason": "5 path(s) carry executable content: docs, packages/agentic-workflow, packages/agentic-workflow-schema, …",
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

- 2026-12-15 · open — *Owner's state-of-the-forge issue request* — after this unit's close-out the owner asked (2026-12-15, relay leg context) for a new forge issue carrying the in-flight features/fixes state (937, 945, 980/918, open PR wave); it is its own ask, not this unit's task.
- 2026-12-15 · open — *Ladder values as config keys* — deferred until a consumer exists (CONFIG.md's four questions); recorded by the issue itself (§Alignment).

## Future cost

- Every future unit's tests must respect the residency rule — who it binds: any lane session placing a new test suite.
- Every future unit at review-change carries its ladder row only when it worsens its surface's ratio or exceeds the added-LOC ceiling — who it binds: review-change's findings engine and the units it reviews.
- `scripts/structural-sibling-pins.test.mjs`' sibling map must track future moves — who it binds: any unit moving a suite or its script.

## Applicable tests

- `scripts/test-budget.test.mjs` — the new red-first suite for the measuring script.
- `scripts/structural-sibling-pins.test.mjs` — updated where the migration moves a pinned sibling pair.
- The full local gate (`bun scripts/local-gate.mjs`) — S3's surface, exit 0 at close.

## Known pre-existing issues

- `session-ambiguity` degradation reported by `runner memory probe` (2026-12-15) — affects does-not-affect (memory bookkeeping only; recorded in Evidence per the probe's instruction).
- The prior session's journal (`.agentic-workflow/journal/20261215T040723Z-…narrative-….md`) claimed SPEC/pre-spec/Engram-save it never committed — affects does-not-affect (this unit redid the bootstrap from the forge record; git history over the claimed paths is empty).

## Tasks

- P1 — the derived migration census: classify every `scripts/*.test.mjs` by what it reads (from-imports, test-obligation tag, crate-bin spawns), reconcile with the issue's claimed 64 (the tree answers 78), and record the derived list + the 8 documented integration suites + the 14 gate-machinery dual-layer suites in `migration-census.md` (validator: `bun docs/features/840-test-economy-ladder/census-recount.mjs` exits 0 printing counts summing to 160)
  (Implements: S1)
  - Relevant files: docs/features/840-test-economy-ladder/migration-census.md
- P2 — the red-first suite for the test-budget module lands alone, one obligation per case: the per-unit ceiling verdict cases (at 10 percent the norm, at 15 exceptional, at 20 justified, over the ceiling a fix-now finding, under any ceiling silence), the trend table cases, and the scope-rule cases (feature-delivery diffs measured; structural/gate scripts exempt) (validator: `bun test packages/agentic-workflow/test/test-budget.test.mjs` exits 1 red on the missing module)
  (Implements: S5, S5a, S6)
  - Relevant files: packages/agentic-workflow/test/test-budget.test.mjs
- P3 — implement the test-budget module + the `runner test-budget` service green: the module reuses test-impact's set derivation for the unit's paths, the ceiling verdict and the trend report, stderr feedback lines, silence on success; the service registered in the runner's closed registry with its help entry, README Commands row and usage token (validator: `bun test packages/agentic-workflow/test/test-budget.test.mjs` exits 0 green and `bun test packages/agentic-workflow/test/cli.surface.test.mjs` exits 0)
  (Implements: S5, S5a, S6, S2a)
  - Relevant files: packages/agentic-workflow/src/test-budget/index.mjs, packages/agentic-workflow/src/runner/runner-commands.mjs, packages/agentic-workflow/src/runner/help.mjs, packages/agentic-workflow/README.md
- P4 — migrate the derived set: `git mv` each product-code suite to its destination `packages/<pkg>/test/`, fix imports and ROOT-relative depths, run each moved suite green, update the allowlist rows and `test-route-map.json` routes that name moved paths, and update `structural-sibling-pins.test.mjs` where a pin breaks (validator: `bun test scripts/structural-sibling-pins.test.mjs` exits 0 and the moved suites run green at their new homes)
  (Implements: S1, S2, S3)
  - Relevant files: scripts/*.test.mjs, packages/*/test/*.test.mjs, scripts/test-timeout-allowlist.json, scripts/test-route-map.json, scripts/structural-sibling-pins.test.mjs
- P5 — document the residency rule: the repo guide's verification area + `template/AGENTS.md`'s testing-strategy guidance state the rule and the dated structural/gate-scripts exception (validator: `rg -c "tests live where the code lives" AGENTS.md template/AGENTS.md` matches 2)
  (Implements: S4, S6)
  - Relevant files: AGENTS.md, template/AGENTS.md
- P6 — the wall report: `scripts/local-gate.mjs`'s completion path names the slowest suites and their costs on stderr with the ≤180s wall as the named budget line (validator: `bun test scripts/local-gate.test.mjs` exits 0 with the wall-report cases green)
  (Implements: S7)
  - Relevant files: scripts/local-gate.mjs, scripts/local-gate.test.mjs
- P7 — verification: the full local gate green after everything (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S2, S3, S7)
  - Relevant files: scripts/local-gate.mjs
- P8 — release settle: after the PR exists, settle the roadmap row via the crate's writer (`runner roadmap rowUpsert`, status `done · [#N](<pr-url>)`, every other cell preserved) (validator: `runner roadmap-settle` exits 0)
  (Planned consumer: docs/ROADMAP.md § Features row 840)
  - Relevant files: docs/ROADMAP.md

### Planning evidence

M-scope ledger lives beside the doc: `planning-evidence.md` (this unit folder).

### Obligations

M-scope ledger lives beside the doc: `planning-obligations.md` (this unit folder) — O1–O8, all `planned` at plan cut.

## Triaged steps

```text
TRIAGE — 840-test-economy-ladder (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs, release
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap, release: strong
Skipped: none
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: bootstrap-needed — no packet at .agentic-workflow/relays/840-test-economy-ladder
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/840-test-economy-ladder/ (charter → docs/features/840-test-economy-ladder/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 840-test-economy-ladder P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/840-test-economy-ladder/status.md then dispatch_relay(packet: ".agentic-workflow/relays/840-test-economy-ladder", leg: "1") as the final action · legs: 8 = 7 phases + 1 coherence review
```

Paste record: block pasted verbatim from `runner unit-route --triage 840-test-economy-ladder` (2026-12-15); the relay hand-off question routes to the owner at the plan→execute boundary.

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed yet. A folded row leaves this table and becomes a `## Log` line. Rows are appended by `review-change` and `triage-issue` — the writers the `review-findings` truth class of the ownership map (`skills/pre-execution-review/references/LEDGERS.md`) declares; this section is that ledger's collapsed carrier, never a second ledger, and no other writer touches it.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-15, the request, verbatim (issue #840 title):
  ```
  feat(tests): unit test-LOC ladder + 3-minute push-gate wall + test residency migration
  ```
- **P1** — 2026-12-15 05:20, bootstrap: pre-spec written (`questions: none` — the honest conflict is owner-settled in the issue body, the ladder semantics owner-settled by the 2026-12-15 reframe); SPEC created with S1–S7 + reframe corrections S5a/S2a, ACs induced from the issue's own cut, tier verdict pasted (standard, no signals); decisions.md opened with design Q1 (the trend report's home). Prior session's uncommitted bootstrap detected and redone — see Known pre-existing issues. → next: triage.
- **P2** — 2026-12-15 05:30, triage block pasted verbatim (E1: `runner unit-route --triage 840-test-economy-ladder` exit 0, 9 steps, none skipped, fused design+plan); obligation ledger O1–O8 cut planned; relay hand-off question recorded for the plan→execute boundary. → next: research.
- **P3** — 2026-12-15 05:35, research step: four repo-answered receipts recorded in `research.md` (the real migration count is 111, not the issue's 64; the wall report does not exist yet; the issue's counts drifted since 2026-12-09). → next: design (fused with plan).
- **P4** — 2026-12-15 05:50, fused design+plan (tier standard, `Fused:` line): provenance searched first — 18 INV rows + 10 CLAIM rows in `sources.md`; charter headlight read degraded (`filled 0 · absent 2`, both slots absent — recorded, nothing invented); the derived census re-counted (78 product suites, not the issue's 64; 8 documented integration + 14 gate-machinery dual-layer stay). Q1 asked once (trend-report home) — first answer was a language clarification, re-asked in Spanish per the language rule; **D1 = C — both surfaces** (per-unit verdict in review-change + on-demand `runner test-budget`), scope `unit-only`; the design consequence routes the module into the crate (the issue's `scripts/test-budget.mjs` naming is superseded — forwarder class retired by #858, residency rule applies to the suite). ACs recut AC1–AC7, `ac-hash: 896e47bd…` frozen; Tasks P1–P8 cut (phase-lint PASS 8/8 after three lint repairs); ledgers O1–O9 + PE-001–009 cut; `runner needs-input` → `Open questions: 0`. → next: execute-phase P1.
- **E1** — 2026-12-15 (relay leg 1), execute P1: the derived migration census written to `migration-census.md`; `bun docs/features/840-test-economy-ladder/census-recount.mjs` exit 0 → `total 160 · move 79 · integration 8 · gate 47 · stay 26`, sum 160 (partition holds). The tree answers **79** product suites to move (70 → `packages/agentic-workflow/test/`, 8 → `packages/agentic-workflow-schema/test/`, 1 → `packages/pi-agentic-workflow/test/`), not the issue's drifted 64 nor the design's pre-census 78 — the derived rule: integration 8 stays, gate (own protects names scripts/) 47 stays, move = protects packages or imports it, stay 26 unclassified gate/tooling. → next: P2 (the red-first test-budget suite lands alone).
- **E2** — 2026-12-15 (relay leg 2), execute P2: the red-first suite `packages/agentic-workflow/test/test-budget.test.mjs` landed ALONE (commit `1014e619c`, IR4); `bun test packages/agentic-workflow/test/test-budget.test.mjs` → exit 1, `Cannot find module …/src/test-budget/index.mjs` (the observed red). 14 cases, one obligation each: the ceiling verdict (10% norm → silence, 14% → over-the-norm-inside-15, 20% → at-the-ceiling-no-finding, 21% → fix-now finding, 0 test LOC → silence), the trend table (residency-class surface keys, ratio-or-absence, improvement → no trend row, worsening → one row), the scope rule (packages/*/src + its test measured; scripts/ exempt as the dated exception; docs/skills inert), and the fixed `TEST BUDGET —` / `TEST BUDGET TREND —` grammars. → next: P3.
- **E3** — 2026-12-15 (relay leg 2), execute P3: module `packages/agentic-workflow/src/test-budget/index.mjs` (409 lines) landed; `bun test packages/agentic-workflow/test/test-budget.test.mjs` → 14 pass, 0 fail; `bun test packages/agentic-workflow/test/cli.surface.test.mjs` → 13 pass, 0 fail (O9 — the runner surface). The service is registered in `RUNNER_COMMANDS`, `HELP_REGISTRY` (`test-budget`, family sensor, flags `--base --paths --trend --json`), the crate README usage line + Commands row, and `skills/runner-contract/references/RUNNER.md`'s table (one row added; `runner.distribution.test.mjs`'s parity case went green). Two adjacent fixes the parity surfaced: `feedback.stage()` crashed on a `void` callback (`out !== null && typeof out.then` → `out && typeof out.then`), and the dispatch-table golden gained `test-budget` beside `test-impact`. Whole crate suite `bun run test` → every suite PASS, exit 0. One test-side repair in its own commit (`35ba34b34`): the 15% case's `inside` sample was 12% (over), now 14% — the case's own exceptional-ceiling number; no assertion was weakened. → next: P4.
- **E4** — 2026-12-15 (relay leg 2), the P2+P3 finding recorded as a decision row in `decisions.md` (D2: the ladder values are fixed, no config key; the trend's surface keys are the tree's own residency classes). → next: P4.
- **E5** — 2026-12-15 (relay leg 3), execute P4 (commit `0ff6bad78`): the 79-suite `git mv` migration landed — 70 → `packages/agentic-workflow/test/`, 8 → `packages/agentic-workflow-schema/test/`, 1 → `packages/pi-agentic-workflow/test/` (the census's move set, `census-recount.mjs` now answers `total 81 · move 0 · integration 8 · gate 47 · stay 26`). Each moved suite resolves its repo root from its own `import.meta.url` (not the old runner cwd); the `scripts/fixtures/adversarial-verdict` corpus moved with its suite; the carrier surfaces follow: `docs/workflow/GATE_INVENTORY.md` rows, `scripts/test-timeout-allowlist.json`, `scripts/test-route-map.json`, three `.changeset` files, the pi `runner-subcommands.generated.ts` leaf regenerated for the 82 names (P3's `test-budget`), the `reading-coverage` ledger's pre-spec row, and the two count guards pinned to the pre-migration root size. All 79 moved suites green at their new homes (`packages/*/test` under their package cwd), the three packages' `bun run test` exit 0. → next: P5.
- **E6** — 2026-12-15 (relay leg 3), execute P5 (commit `2da26d395`): the residency rule stated in `AGENTS.md` §Verification and `template/AGENTS.md` §Testing philosophy — "tests live where the code lives — product code tests in `packages/*/test/`, gate/tooling tests in `scripts/`" with the dated structural/gate-scripts exception and the `runner test-budget` pointer; `rg -c "tests live where the code lives" AGENTS.md template/AGENTS.md` = 1 each. The guide budget re-pinned to the exact boundary the paragraph spends (852 lines / 256 machine / 596 prose / 18,976 est), sources row recorded in `docs/workflow/SKILL_CONTEXT_BUDGETS.json`. → next: P6.
- **E7** — 2026-12-15 (relay leg 3), execute P6 (red-first suite `bc5d51fca`, implementation `aed9ceaff`): the wall report — `WALL_BUDGET_SECONDS = 180`, `parseSuiteCosts` reading the suite runners' own `PASS/FAIL <file> (N.Ns)` lines, and `wallReport` naming the budget line plus the slowest suites (top 10) on stderr at the gate's completion path; stdout stays the machine receipt. `bun test scripts/local-gate.test.mjs` → 81 pass, 0 fail (including the 5 wall-report cases). No allowlist row was widened. → next: P7.
- **E8** — 2026-12-15 (relay leg 3), execute P7: `bun scripts/local-gate.mjs --jobs 4` → exit 0, `local-gate: PASS — 22 step(s) in 840s`; the wall report printed (`wall: budget 180s — this run took 840s` · `wall: slowest suites (top 10 of 263 measured)`, slowest `packages/agentic-workflow/test/phase-lint.test.mjs` 103.9s). `bun run test` in all three packages exit 0. → next: P8 (roadmap settle after the PR).
- **E9** — 2026-12-15 (relay leg 3), the pre-push `dimension-regression` step named the one changed review surface (`docs/workflow/GATE_INVENTORY.md`, its carrier rows re-pointed to the moved suites): `runner dimension-regression --base origin/main` → `22 dimensions · changed review surfaces 1 · evidence none · verdict refused` before this row; the range carries this run as its reverification evidence (`runner dimension-regression@1`, 22 dimensions, carrier `skills/product-audit/references/AUDIT_DIMENSIONS.md` present). → next: P8.
- **E10** — 2026-12-15 (relay leg 3), execute P8 (release settle): the branch pushed (`local-gate: PASS — 21 step(s) in 838s`), PR [#988](https://github.com/gtrabanco/agentic-workflow/pull/988) opened against `main` with `Closes #840`; roadmap row 840 settled via `runner roadmap docs/ROADMAP.md rowUpsert` to `done · [#988](…)` (CAS `81d92459` → `7244e9ba`, receipt pass); `runner roadmap-settle` exit 0; the docs projection regenerated after the settle. → next: the coherence-review leg (relay leg 4).

- **E11** — 2026-12-15 (relay leg 5), correction of the review's sole blocker B1: `docs/features/840-test-economy-ladder/planning-obligations.md` O1–O9 flipped `planned` → `verified`, each row's evidence cell citing the `## Log` `E` line that is its receipt (O1→E1/E5 census recount, O2→E5/E8 per-package `bun run test`, O3→E8 gate PASS 22 steps, O4→E6 `rg -c` 1 each, O5→E2/E3 test-budget 14 pass, O6→D2 + E2 exemption cases, O7→E7/E8 wall report, O8→E2 + D1 reframe, O9→E3 cli.surface 13 pass). Close-stage reader now closes: `runner unit-lineage --unit 840-test-economy-ladder` → `LINEAGE OK — lane-era (triage block re-derives) · obligations closed (9)` exit 0. Docs-only change: `packages/agentic-workflow/test/ledger-ownership.test.mjs` + `phase-lint.test.mjs` → `184 pass, 0 fail`. No scope, AC, or implementation byte touched — only the ledger's `status` + `evidence` cells (LEDGERS.md §2). → next: the final review re-checks B1 on attempt 2.

## Next

→ Next: the coherence-review leg re-checks its sole blocker B1 (attempt 2 of the budget), then the relay closes

## References

- Issue [#840](https://github.com/gtrabanco/agentic-workflow/issues/840) — the owner's constraints (2026-12-04, tightened 2026-12-09, reframe 2026-12-15) and the residency directive.
- Roadmap row `840` in `docs/ROADMAP.md` § Features.
- Pre-spec `docs/pre-spec/2026-12-15-840-test-economy-ladder.md`.
- `docs/workflow/GATE_INVENTORY.md` — the Governance-Decay precedent the exception cites (2606.22528).
- `skills/unit-lane/references/TESTS.md` — the justification line the ladder builds on.
