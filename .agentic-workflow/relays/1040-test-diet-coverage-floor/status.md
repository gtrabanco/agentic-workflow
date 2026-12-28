# Baton — 1040-test-diet-coverage-floor

State: Active
Legs: 21 → 22
Phase: P14

> Leg 21 landed **P13** — the full local gate at the unit head is green except
> one network step. The gate's canonical **merged** measurement read the crate
> **79.82%** (33074/41436) — 74 covered lines short, because the other
> packages' runs emit crate-source line sets the crate's own run never emits
> (four lazy runner modules). The new crate in-process suite
> `delivery-conditions-inprocess` (28 cases, `ccdc2503a`) drove the exported
> surface in-process: **delivery-conditions 51/467 → 447/467 (95.72%), +396
> lines** → **merged 33470/41436 = 80.78%** (state ok; `test-budget --check
> --coverage <merged> --cwd .` exit 0, 4 surfaces pass). The branch-induced
> reds from the gate are repaired: git-config-writes + temp-hygiene in the
> campaign suites (`ee0b729a0`), the unpasted triaged block + TESTS.md SL-10 +
> the unrowed pre-spec + ledger status cells (`e4973c4eb`), the in-process
> `process.exitCode` restore bug (`0f2e44907`), and E49 + P13 recorded
> (`d48f01304`). Gate: `bun scripts/local-gate.ts --jobs 4 --push-base HEAD
> --no-bail` — every step PASS except `pi-compat-guard` (network; registry
> E404 for the unpublished `@gtrabanco/pi-core@5.0.3` — environment, not
> branch); the offline pre-push subset `--skip-network` exits 0 (20 steps,
> 466s).
> What remains to the finish line: **P14** (release settle, after the PR
> exists) and the **coherence-review leg** (push, PR `Closes #1040`,
> `/review-change` receipt at the PR head, `runner relay check
> 1040-test-diet-coverage-floor` PASS before `State: Complete`).

## Progress (leg 20 — P10 campaign batch 7 landed; 80.35% own run; floor MET, P10 closes)

- **Batch 7 landed test-only at `ff784efe5`** (E48) — six new package suites,
  184 cases, no source change, no assertion weakened/deleted/skipped (IR3);
  each drives an exported surface in-process (every existing suite spawns
  `bin/agentic-workflow.ts` as a child — a child is not instrumented). The
  commits: `9dd13660f` pre-execution-snapshot (44 cases; **src/runner/sensors/
  pre-execution-snapshot.ts 39/306 → 306/306 = 97.80%**), `7e0538835`
  ledger-provenance (15; **115/365 → 668/744 = 90.41%**), `0eb186e26`
  review-receipt (40; **147/386 → 500/752 = 72.28%**), `12e5df13c` git-identity
  (34; **89/370 → 486/555 = 87.41%**), `9d4e8bcf4` shared-merge (24;
  **57/494 → 207/238 = 86.97%**), `685b0afd4` strict-TS write-swap casts,
  `ff784efe5` test-obligation-tags (27; **255/490 → 804/892 = 94.69%**).
- **Re-measured own run**: `bun test --coverage --coverage-reporter=lcov
  --coverage-dir <scratch> --parallel=4 --timeout=60000 test/` in the crate ·
  **4468 pass / 0 fail across 228 files** (359.44s) → **31542/39254 = 80.35%**,
  **+1160 covered lines** over leg 19's 30382. D20's validator on the fresh
  lcov: `test-budget --check --coverage <lcov> --cwd packages/agentic-workflow
  --paths packages/agentic-workflow` · **exit 0** · `TEST BUDGET COVERAGE — 1
  surface(s)` · `packages/agentic-workflow lines 80.35% floor 80% state ok`.
- Checks: new suites 184/0 (6 files) · `bun run typecheck` 0 errors (467 files)
  · `bun scripts/red-first.ts` PASS 49 pairs / 0 findings · `runner
  test-obligation-tags` PASS 86 suites / 0 findings · `runner docs-generate
  --check` PASS (3 checked, 0 stale) · `unit-doc validate` ok · `phase-lint`
  PASS 6/6 fingerprint `430b44d1…` unchanged · `test-budget --check` exit 0 at
  80.35%. No review surface touched (tests only).
- Commits: `9dd13660f` → `7e0538835` → `0eb186e26` → `12e5df13c` → `9d4e8bcf4`
  → `685b0afd4` → `ff784efe5` (the six suites + casts) → `4cffe8c38` (unit doc
  E48/P10 + `## Next`) → `f8208a763` (obligations O7/O9) → packet baton+log.
  Tree clean.

## Progress (leg 19 — P10 campaign batch 6 landed; 77.40% own run, 1020 to floor)

- **Batch 6 landed test-only at `88dbd38ee`** (E47) — one new package suite, 25
  cases, no source change, no assertion weakened/deleted/skipped (IR3):
  `packages/agentic-workflow/test/docs-generate-inprocess.test.ts` drives
  `src/docs-generate/index.ts` IN-PROCESS (every case in `docs-generate.test.ts`
  spawns the bin as a child, so the module measured 54/595 while the boundary
  looked pinned). The suite calls the exported surface directly
  (`collectSources`, `parseDocsSiteBlock`, `resolveFormat`, `projectionDir`,
  `syncRoadmapDocument`, `buildPages`, `renderPage`, `planProjection`,
  `syncProjection`, `run`) and swaps `process.stdout.write` /
  `process.stderr.write` / `process.exit` for `main` only, restoring every
  boundary in a `finally`: discovery (slot parsing, comment stripping,
  menu/absent/none degradation, every format alias, projectionDir
  normalization), collectSources (units, roadmap rows, packages, skills with
  folded descriptions, scripts, sorting, root-manifest title fallback),
  syncRoadmapDocument (derived rows appended, fixed-point rerun, ambiguous-NN
  stderr verdict, summary-cell rewrite + pipe quoting, dependent cell, missing
  section), buildPages/renderPage (md/mdx/html/latex + escaping, unknown emitter
  and block throws), planProjection, syncProjection (write missing/stale pages,
  delete orphans, dry check reports stale/orphaned), run (dry-run/check
  drift/generate + refusal, generate rewriting a stale roadmap table, aliased
  declared format) and main (report to stdout, refusal to stderr exit 2,
  malformed argv usage exit 2, cwd root). Covered-line delta (targeted lcov,
  this suite alone): **src/docs-generate/index.ts 54/595 → 595/595 (+541,
  100%)**.
- **Re-measured own run**: `bun test --coverage … test/` · 4284 pass / 0 fail /
  222 files (332.74s) → **30382/39254 = 77.40%** (+458 lines over leg 18's
  29924). D20's validator on the fresh lcov: `test-budget --check --coverage
  <lcov> --cwd packages/agentic-workflow --paths packages/agentic-workflow` ·
  exit 1 · `lines 77.40% floor 80% state under-floor` · `GATE REJECTION —
  coverage-under-floor` — **1020 covered lines remain to the floor**.
- Checks: new suite 25/0 · `bun run typecheck` 0 errors (461 files) · `red-first`
  PASS 49 pairs / 0 findings · `test-obligation-tags` PASS 86 suites / 0
  findings · `docs-generate --check` PASS · `unit-doc validate` ok · `phase-lint`
  PASS 6/6 fingerprint `430b44d1…` unchanged · `test-budget --check` fails closed
  as expected (77.40%). No review surface touched (tests only).
- Commits: `88dbd38ee` (the suite) → `26015afcb` (unit doc E47/P10 + `## Next`,
  obligations O7/O9) → packet baton+log. Tree clean.
- **Leg 20's gap:** continue the campaign — land the next batch on the remaining
  uncovered modules; top remaining uncovered: `pre-execution-snapshot` 279,
  `ledger-provenance` 250, `review-receipt` 239, `test-obligation-tags` 235,
  `unit-route` 229, `ceremony/review` 190, `guard/git-identity` 181,
  `writer/shared-merge` 181, `test-budget` 179, `diff-guard` 178,
  `audit-pr-gate` 176, `repair-receipt` 168, `gate-receipt` 159, `materialize`
  158, `unit-lineage` 157, `setup-env` 154, `needs-input` 150, `workflow-status`
  148, `config/api` 144, `telemetry/query` 139, `ceremony/roadmap` 126,
  `scope-manifest` 124, `session-close` 124, `quality-metrics` 123. The
  in-process seam (call the exported surface in a fixture, swap
  `process.stdout.write`/`process.exit`, restore in `finally` — E45/E46/E47)
  still applies where an exported entry exists. P10 stays open until the crate
  measures ≥80% own run (1020 lines to go at leg 19). P13/P14 follow the floor's
  closure; the coherence-review leg closes out.

## Progress (leg 17 — P10 campaign batch 4 landed; 74.36% own run, 2134 to floor)

- **Batch 4 landed test-only at `972878881`** (E45) — one new package suite,
  36 cases, no source change, no assertion weakened/deleted/skipped (IR3):
  `packages/agentic-workflow/test/ceremony-review-relay-inprocess.test.ts`
  drives the exported pure-verdict arithmetic the spawning suites never
  instrument:
  - `reviewConvergenceCapVerdict` (within / at-cap / cap exceeded + the stop
    line and the owner's three options + an explicit `--cap` override);
  - `reviewDueVerdict` (assessment_missing / assessment_failed, a high tier's
    escalation_line, a covered high tier's session delta, the standard union
    scope, `--ask`, a standing rerank, an unresolvable rerank);
  - `reviewTopologyVerdict` (every named declaration refusal, the
    no-declaration / no-tier degradation, the three recorded tier rows);
  - relay `Packet.ts`'s exported grammar/readers: `resolveUnit`, `packetPathOf`,
    `batonOf`, `reviewStateOf`, `receiptBoundaryFault`, `reviewVerdictOf`,
    `budgetPacket` (over/under-ceiling + the no-ceiling usage refusal),
    `checkPacket` (pass + missing unit doc), `closeoutNext`'s four routes,
    `closeoutPacket` (non-Complete refusal + Complete current-receipt pass),
    `obligationsOf` (absent-ledger refusal + embedded-section PASS),
    `transportOf`, `parseRelayArgs`, `runRelayMode`'s check/closeout records.
  Covered-line deltas (targeted lcov runs with each module's existing suite):
  **src/runner/ceremony/review.ts 122/415 → 173/415 (+51)**, **src/relay/
  Packet.ts 196/454 → 348/454 (+152)** — +203 targeted. The remaining uncovered
  in `review.ts` are the CLI entry functions (`out`/`fail`/`block` exit the
  process), so those cases stay child-process.
- **Re-measured own run**: `bun test --coverage … test/` · 4222 pass / 0 fail /
  220 files (250.76s) → **29190/39254 = 74.36%** (+261 lines over leg 16's
  28929). D20's validator on the fresh lcov: `test-budget --check --coverage
  <lcov> --cwd packages/agentic-workflow --paths packages/agentic-workflow` ·
  exit 1 · `lines 74.36% floor 80% state under-floor` · `GATE REJECTION —
  coverage-under-floor` — **2134 covered lines remain to the floor**.
- Checks: new suite 36/0 · affected suites 170/0 (8 files) · `bun run typecheck`
  0 errors (459 files) · `bun scripts/red-first.ts` PASS 49 pairs / 0 findings ·
  `runner test-obligation-tags` PASS 86 suites / 0 findings · `runner
  docs-generate --check` PASS · `unit-doc validate` ok · `phase-lint` PASS 6/6
  fingerprint `430b44d1…` unchanged · `test-budget --check` fails closed as
  expected (74.36%). No review surface touched (tests only).
- Commits: `972878881` (the suite) → `9e1629622` (unit doc E45/P10 + `## Next`,
  obligations O7/O9) → packet baton+log. Tree clean.
- **Leg 18's gap:** continue the campaign — land the next batch on the remaining
  uncovered modules; top remaining uncovered: `docs-generate` 458,
  `pre-execution-snapshot` 279, `ledger-provenance` 250, `review-receipt` 239,
  `test-obligation-tags` 235, `unit-route` 229, `ceremony/findings` 189,
  `runner/capabilities` 182, `guard/git-identity` 181, `writer/shared-merge`
  181, `test-budget` 179, `diff-guard` 178, `audit-pr-gate` 176,
  `repair-receipt` 168, `gate-receipt` 159, `materialize` 158, `setup-env` 154,
  `config/api` 144, `telemetry/query` 139. The in-process seam still applies
  where an exported entry exists (ceremony ops' `out`/`fail`/`block` exit the
  process, so those cases stay child-process or drive the pure verdict
  functions). P10 stays open until the crate measures ≥80% own run (2134 lines
  to go at leg 17). P13/P14 follow the floor's closure; the coherence-review
  leg closes out.

## Progress (leg 16 — P10 campaign batch 3 landed; 73.70% own run, 2475 to floor)

- **Batch 3 landed test-only at `e9816a349`** (E44) — three new package suites,
  62 cases, no source change, no assertion weakened/deleted/skipped (IR3), each
  driving an exported in-process surface the spawning suites never instrument:
  - `packages/agentic-workflow/test/staged-verification-inprocess.test.ts` (30):
    `resolveUnit`, `readAcceptanceCriteria`/`acceptanceInputsOf`/`readPhases`,
    `readIntentDriver`, `readGateSteps` (STEPS literal + handshake + absent),
    `buildPlan`, `candidateSnapshotDigestOf`, `executeCommand`'s outcome matrix
    (exit/signal/timeout/infrastructure-error/relative cwd), `runStage`,
    `verifyStage` (fresh + stale-plan/stale-candidate/invalid/missing) and
    `main`'s plan/run/verify report shapes. **src/staged-verification/index.ts
    60/608 → 508/608 (+448, 83.6%)**.
  - `test/residual-classify-inprocess.test.ts` (14): `mentions`,
    `liveTreeConsumers` (rg-first, grep fallback, unreadable), `unitFolders`,
    `parsePromises` (well-formed, malformed header/row, unbalanced fence),
    `classify`'s five consult surfaces + unresolved-consumer/unreadable-live-tree
    refusals, `inventory` over a git diff, `receipt` (orphan only).
    **src/residual-classify/index.ts 76/398 → 335/398 (+259, 84.2%)**.
  - `test/unit-lineage-inprocess.test.ts` (18): `sectionBody`,
    `parseTriagedBlock`, `parseObligationTable` (+ malformed row), the obligation
    ledger resolver, `classifyObligations`' two-stage closure rules,
    `obligationsVerdict`, `compareTriagedLines`, `planOutputsPresent`,
    `printedBlocks`, `printDriftFindings`, `resolveUnitFromBranch`.
    **src/unit-lineage/index.ts 19/342 → 185/342 (+166, 54.1%)**.
- **Re-measured own run**: `bun test --coverage … test/` · 4186 pass / 0 fail /
  219 files (241.38s) → **28929/39254 = 73.70%** (+886 lines over leg 15's
  28043). D20's validator on the fresh lcov: `test-budget --check --coverage
  <lcov> --cwd packages/agentic-workflow --paths packages/agentic-workflow` ·
  exit 1 · `lines 73.70% floor 80% state under-floor` · `GATE REJECTION —
  coverage-under-floor` — **2475 covered lines remain to the floor**.
- Checks: new suites 62/0 (3 files) · affected suites 158/0 (9 files) · `bun run
  typecheck` 0 errors (458 files) · `bun scripts/red-first.ts` PASS 49 pairs / 0
  findings · `runner test-obligation-tags` PASS 86 suites / 0 findings · `runner
  docs-generate --check` PASS · `unit-doc validate` ok · `phase-lint` PASS 6/6
  fingerprint `430b44d1…` unchanged · `test-budget --check` fails closed as
  expected (73.70%). No review surface touched (tests only).
- Commits: `e9816a349` (the three suites) → `4f91e1152` (unit doc E44/P10 +
  `## Next`, obligations O7/O9) → packet baton+log. Tree clean.
- **Leg 17's gap:** continue the campaign — land the next batch on the remaining
  uncovered modules; top remaining uncovered: `docs-generate` 458,
  `ceremony/review` 293, `pre-execution-snapshot` 279, `relay/Packet` 258,
  `ledger-provenance` 250, `review-receipt` 239, `test-obligation-tags` 235,
  `unit-route` 229, `ceremony/findings` 189, `runner/capabilities` 182,
  `guard/git-identity` 181, `writer/shared-merge` 181, `test-budget` 179,
  `diff-guard` 178, `unit-lineage` 157. The in-process seam still applies where
  an exported entry exists (ceremony ops' `out`/`fail`/`block` exit the process,
  so those cases stay child-process or drive the pure verdict functions). P10
  stays open until the crate measures ≥80% own run (2475 lines to go at leg 16).
  P13/P14 follow the floor's closure; the coherence-review leg closes out.

## Progress (leg 15 — P10 campaign batch 2 landed; 71.44% own run, 3361 to floor)

- **Batch 2 landed test-only at `1bee86c81`** (E43) — one new package suite, no
  source change, no assertion weakened/deleted/skipped (IR3):
  `packages/agentic-workflow/test/runner-dispatch-inprocess.test.ts` (34 cases)
  drives the runner family through the exported in-process `run(argv, io)` CLI
  seam (the boundary every existing suite spawns a child process for — a child
  is not instrumented): `unit-route` routed block + `--triage`/`--triage --json`
  + `--help` + fail-closed unknown/ambiguous/usage exits; `ceremony review`
  (`read-summary`, unknown-op, missing-flag) + ceremony object/usage refusals;
  `ledger-provenance` (`--json` row buckets, usage exit 2, outside-checkout and
  non-markdown refusals); `test-impact` (`--help`, empty verdict block,
  missing/directory/unreadable refusals, executable-path block); `quality-metrics`
  (`--help`, `--version`, refusal exit 2 on bad `--window`/unknown flag);
  `runner/lib`'s `parseFlags` through the ceremony seam. Covered-line deltas:
  **src/runner/unit-route.ts 165/781 → 552/781 (+387)**, src/test-impact/index.ts
  75/351 → 268/351 (+193), src/runner/sensors/ledger-provenance.ts 9/365 →
  115/365 (+106), src/runner/ceremony/review.ts 65/415 → 122/415 (+57), plus
  runner/lib + quality-metrics bodies.
- **Re-measured own run**: `bun test --coverage … test/` · 4124 pass / 0 fail /
  216 files (246.74s) → **28043/39254 = 71.44%** (+831 lines over leg 14's
  27212). D20's validator on the fresh lcov: `test-budget --check --coverage
  <lcov> --cwd packages/agentic-workflow --paths packages/agentic-workflow` ·
  exit 1 · `lines 71.44% floor 80% state under-floor` · `GATE REJECTION —
  coverage-under-floor` — **3361 covered lines remain to the floor**.
- Checks: new suite 34/0 · affected suites 198/0 (9 files) · `bun run typecheck`
  0 errors (455 files) · `bun scripts/red-first.ts` PASS 49 pairs / 0 findings ·
  `runner test-obligation-tags` PASS 86 suites / 0 findings · `runner
  docs-generate --check` PASS · `unit-doc validate` ok · `phase-lint` PASS 6/6
  fingerprint `430b44d1…` unchanged · `test-budget --check` fails closed as
  expected (71.44%). No review surface touched (tests only).
- Commits: `1bee86c81` (the suite) → `04849e3fb` (unit doc E43/P10 + `## Next`,
  obligations O7/O9). Tree clean.
- **Leg 16's gap:** continue the campaign — land more campaign batches on the
  remaining uncovered modules (E41's list at the leg-15 base; the in-process
  `run()`/`main()` seams remain the cheapest honest yield), each a real
  behaviour suite with the module list, covered-line delta and re-measured
  own-run percentage recorded; re-run D20's validator after each. Top remaining
  uncovered: `staged-verification` 548, `docs-generate` 458, `unit-lineage`
  323, `residual-classify` 322, `ceremony/review` 293, `pre-execution-snapshot`
  279, `relay/Packet` 258, `ledger-provenance` 250, `review-receipt` 239,
  `test-obligation-tags` 235, `unit-route` 229, `ceremony/findings` 189,
  `runner/capabilities` 182. P10 stays open until the crate measures ≥80% own
  run (3361 lines to go at leg 15). P13/P14 follow the floor's closure; the
  coherence-review leg closes out (pushes the branch, opens the PR `Closes
  #1040`, posts the `/review-change` receipt, `runner relay check` to PASS).

## Progress (leg 13 — D19 resolved by the owner; campaign authorized)

- **The owner answered the leg-13 question: route (a), the campaign leg.**
  Recorded as **D20** in decisions.md (commit `040979120`); P10's validator
  text is amended by the same decision: `runner test-budget --check --paths
  packages/agentic-workflow` exits 0 after the campaign lands its tests
  (`packages/pi-core` already closed at 93.84% merged / 78.84% own, E36).
  Non-goals hold (IR3/IR10): tests assert real behaviour, no number-moving
  assertion, nothing weakened/deleted/skipped.
- Leg 13 is docs-and-record only: D20, the unit doc's `## Next` (leg 14
  entry), and this packet. Checks: `unit-doc validate` ok · `phase-lint` PASS
  fingerprint `430b44d1…` unchanged · `docs-generate --check` PASS · commit
  `040979120` (tree clean).
- **Leg 14's gap:** compose and start the crate coverage campaign — derive the
  uncovered-module worklist from the D18 fold attribution (per-module
  uncovered-line counts from the E33 lcov), order by yield, land the first
  batch as a real red-first suite observed red at base then green, and record
  module list + covered-line delta against 4377 + re-measured own-run
  percentage in the unit doc. Run D20's validator as evidence after the
  batch. P13 and P14 follow the floor's closure; the coherence-review leg
  still closes out (pushes the branch, opens the PR `Closes #1040`, posts the
  `/review-change` receipt, `runner relay check` to PASS).

## Progress (leg 12 — P12 complete, the coverage floor ships as product)

- **P12 landed (issue #1040 S4, AC7):** the coverage floor is product.
  `template/docs/workflow/TEST_ECONOMY.md` declares it — a `coverage floor`
  slot in the `test-economy@1` block and a § Coverage floor (`coverage-diet@1`)
  section carrying the same `coverage-diet@1` grammar block `TESTS.md` prints
  (floor / exemption / compose rows plus the two fixed `GATE REJECTION —
  <type>` traces), the ground-bearing exemption carrier, and the migration
  route (a tree green before the clamp goes red: add the missing tests or lodge
  a grounded exemption — never lower the floor, delete the step or silence it).
  `skills/unit-lane/references/TESTS.md`'s coverage-floor row cites the
  template page as the floor's owner and names `packages/<pkg>/coverage-exemptions.json`
  + the `COVERAGE_EXEMPTION_GROUNDS` owner; `template/AGENTS.md`'s test-economy
  paragraph names the floor; `docs/workflow/README.md`'s TEST_ECONOMY row
  cites `coverage-diet@1`; the changeset declares the distribution.
- Red-first `4c9886b35` (three new cases in `tests/test-economy-product.test.ts`,
  no existing case touched, observed 6 pass / 3 fail) → implementation
  `3b8500bcb` (9/0) → log/evidence `b0726f205`. O5 and O14 `verified`.
- Checks: `test-economy-product.test.ts` 9/0 · `bun run --cwd
  packages/agentic-workflow test` 213 suites / 0 FAIL (the crate's
  `check-skill-context.test.ts` and `test-budget.test.ts` green inside it) ·
  `tests/guide-split.test.ts` + `check-skill-context.test.ts` +
  `tests/domain-separation.test.ts` 24/0 · `runner skill-context --documents`
  PASS 9 (AGENTS.md 870 / 268 / 602 / 19,150 unchanged — the templates are not
  budgeted) · `runner skill-context --skill unit-lane --budgets` PASS 1 (no
  re-base owed: `TESTS.md` stayed inside its per-skill reference ceilings) ·
  `runner prose-gate-inventory --repo .` PASS · `bun scripts/red-first.ts` PASS
  49 pairs / 0 findings · `runner test-obligation-tags` PASS 86 suites / 0
  findings · `runner docs-generate --check` PASS (3 checked, 0 stale) ·
  `local-gate --only docs-generated-projection` PASS · `local-gate --only
  skill-context-budgets` PASS · `runner dimension-regression --root . --base
  5799ee5f6` · `changed review surfaces 1` · `verdict | clean` (the `TESTS.md`
  edit is a review surface; the run line is committed in E40).
- No assertion weakened, deleted or skipped (IR3); no runner verb added.
- **Open across legs (unchanged at leg 12):** P10's validator still awaits the
  owner's route (D19's three options — campaign leg, the D6
  `recorded-decision` exemption, or a re-scope). P13 cannot close until the
  crate's floor is met (`test-economy-diet` refuses on 68.85% own run / 66.99%
  merged). P14 needs the PR the coherence-review leg opens at close-out.

## Progress (leg 11 — P11 complete)

- **P11 landed (issue #1040 S6/S11, D11):** the product-audit fuga-detector
  posture sits in `skills/product-audit/references/AUDIT_DIMENSIONS.md`
  § Test-surplus sweep — one paragraph below the frozen `test-surplus@1` block.
  On detecting a rule-violation pattern (the four named: ungrounded exemption,
  ratio creep, coverage drop, trivial-constructor class) the audit proposes the
  revision at audit time through its own `finding-route@1` hand-off, carrying
  the sweep's evidence standards by reference; the audit stays emission only
  (never edits, never deletes); the `test-surplus@1` block text is untouched.
- Red-first `0e1c17697` (four new cases in `product-audit-surplus.test.ts`,
  observed 14 pass / 3 fail) → implementation `924f4eb65` (17/0) → E39
  re-base `d84e8b97f` → log/evidence `0f54d1da7` → `ca1bd167f`. O10 `verified`.
- **The posture cost bytes and forced a declared re-base (E39):** the
  `product-audit` reference measured 11396 est / 556 lines (ceiling 11172 / 530)
  and the audit route 17552 est / 966 lines (ceiling 18825 / 1033). Both
  re-based by the manifest's own `ceil(measured x 1.10)` arithmetic — reference
  `12536` / `612`, route `19308` / `1063` — with the growth source named on each
  row in `docs/workflow/SKILL_CONTEXT_BUDGETS.json`. Note the `budgets` CLI wrote
  a literal `ceilingRebase` source key and stripped the trailing newline (fixed
  by hand to the `issue #1040 (…, 2026-12-27)` convention). Do not blind-call
  `runner budgets` on this file without repairing that afterwards.
- **`dimension-regression` evidence is committed** (the range `5799ee5..HEAD`
  touched the review surface): `runner dimension-regression --root . --base
  5799ee5f6` → `changed review surfaces 1` · `evidence |
  docs/features/1040-test-diet-coverage-floor/SPEC.md` · `verdict | clean`.
- Checks: `product-audit-surplus.test.ts` 17/0 · `dimension-regression.test.ts`
  30/0 · `restatement-sweep.test.ts` 10/0 · `check-skill-context.test.ts` 1/0 ·
  `runner skill-context --skill product-audit --budgets` PASS 1 skills ·
  `runner skill-context --routes` PASS 15 routes · `unit-doc validate` ok ·
  `phase-lint` PASS 6/6 fingerprint `430b44d1…` unchanged · `docs-generate
  --check` PASS (3 checked, 0 stale) · `bun scripts/red-first.ts` PASS 49
  pairs / 0 findings · `test-obligation-tags` PASS 86 suites / 0 findings.
- No assertion weakened, deleted or skipped (IR3); no runner verb added.

## Progress (leg 10 — P10 opened, the crate floor proven a campaign)

- **P10's crate half cannot close in one leg, and the arithmetic is recorded
  (E33–E36, D19).** `packages/agentic-workflow` re-measured at `d8ac463c7`
  through the D18 fold: `bun test --coverage --coverage-reporter=lcov
  --coverage-dir <scratch> --parallel=4 --timeout=60000 test/*.test.ts` in the
  package · **4046 pass / 0 fail across 213 files** (307.84s) → `runner
  test-budget --check --coverage <lcov> --cwd packages/agentic-workflow --paths
  packages/agentic-workflow` · exit 1 · `packages/agentic-workflow lines 68.85%
  floor 80% state under-floor` · `GATE REJECTION — coverage-under-floor`.
  Attribution over its 197 own `src/` records: **27027/39254 = 68.85%** —
  **4377 covered lines short** of the 80% floor (31324 needed).
- The three computed routes and why none closes it:
  1. the **gate merges the schema package first** and the schema suite executes
     the crate's `src/` on the way (79 `../agentic-workflow/src/*` records);
     merged attribution = **29103/43442 = 66.99%**. The gate's step prints that
     merged number; the own run prints 68.85%. Neither is 80%.
  2. the crate's own run carries the schema's built `dist/` records (30,
     5167/8667 = 59.62%); attributing them to the crate instead reaches only
     **73.03%**, still under floor — no attribution change closes it.
  3. closing the **12 worst modules in full** (unit-route 616,
     staged-verification 548, docs-generate 458, ledger-provenance 356,
     ceremony/review 350, unit-lineage 323, residual-classify 322,
     pre-execution-snapshot 279, test-impact 276, relay/Packet 258,
     review-receipt 239, test-obligation-tags 235) sums 4260 → **79.70%** — still
     short. Closing the 38 worst non-ceremony modules (7730) reaches 88.54% but
     is a full-surface campaign; the surface carries 197 `src/` files and 12227
     uncovered lines.
- **P10's validator therefore cannot close under this unit's frozen scope**:
  S5 priced "each closing `test-budget` green with the diet clamps active"
  without pricing a 4377-line test campaign, and no assertion may be added just
  to move a number (IR3). The ratio half of AC6 was measured too: `runner
  test-budget --trend --json` → aw **0.93** (the ladder is per-unit added lines,
  `--base HEAD~1 --paths packages/agentic-workflow` answers `TEST BUDGET —
  silent`), schema 1.47, pi 2.19, pi-core 0.57, pi-nan 1.73 — the ratio clamp is
  not a whole-surface law and does not block.
- **`packages/pi-core` (E36)**: own run 78.84% over 31 `src/` files
  (2749/3487, 1.26s, 419/0 — the D17 history number); merged gate measurement
  **93.84% (ideal)**. Its closure is a receipt like P8/P9; the merged number is
  the baseline's cell. Not a blocker.
- **Still untouched and not blocked by the crate floor:** P11 (product-audit
  fuga-detector posture), P12 (prod-distribution — template page, TESTS.md
  contract, product pin, normative-surfaces row, AGENTS.md line, migration note
  + changeset), P13 (full local gate green at the unit head), P14 (release
  settle). Those are the next useful slices whichever way the owner rules.
- Commits: `79ce0f89b` (unit doc `## Log` E33–E36 + `## Next`, `decisions.md`
  D19) → `2839c5a7a` (`planning-obligations.md` O7 carries the measured crate
  number). Docs-only; no source, no test, no assertion touched.
- Checks: `unit-doc validate` ok · `phase-lint` PASS 6/6 fingerprint
  `430b44d1…` unchanged · `docs-generate --check` PASS (3 checked, 0 stale) ·
  `bun scripts/red-first.ts` PASS 49 pairs / 0 findings ·
  `test-economy-product.v2` — `bun test tests/test-economy-product.test.ts` 6/0 ·
  `bun test packages/agentic-workflow-schema/test/normative-drift.test.ts` 24/0.

## Needs owner decision (blocks P10's validator, not the remaining phases)

P10's validator is `runner test-budget --check --paths
packages/pi-core,packages/agentic-workflow` exits 0 and it cannot be satisfied
without one of these being authorized:

1. **Authorize a campaign leg** (new slice) that adds tests across the crate's
   uncovered surface — 4377 covered lines is the honest unit of work; the
   cheapest list is in E34(c) and the remainder is in the crate's 197 `src/`
   modules. Requires amending P10's validator text (validator amendment = a
   plan change, so it is the owner's call, not a leg's).
2. **Keep the validator and lodge the `recorded-decision` exemption** the D6
   carrier exists for (`packages/agentic-workflow/coverage-exemptions.json`,
   ground `recorded-decision`, citing D19 + S10's "justified deviations carry a
   recorded-decision exemption") — the exemption is the unit's own mechanism
   and the validator then exits 0.
3. **Re-scope S10's floor** for this unit.

All three are recorded in D19 (decisions.md). The worker cannot pick one: each
changes the frozen acceptance or the plan's validator.

## Progress (leg 9 — P9 complete)

- P9 CLOSED at 2026-12-27 by a **measured closure, not a code change**: the
  calibration pilot `packages/pi-agentic-workflow` measures **89.74% lines**
  (state `ok`) through the D18 `dist/` fold — above the 80% floor, so no
  exemption is lodged (`diet.exemptions []`, `exemption: null` on `--json`).
  S5's pilot clause (a `recorded-decision` exemption when 80%+20% does not close
  there) stays **unspent**: the pilot closes on its own number.
- Live run: `bun run bundle:skills` then `bun test --coverage
  --coverage-reporter=lcov --coverage-dir <scratch> --parallel=4
  --timeout=30000 test/*.test.{mjs,ts}` in `packages/pi-agentic-workflow` ·
  1054 pass / 0 fail across 81 files (11.07s) → `runner test-budget --check
  --coverage <lcov> --cwd packages/pi-agentic-workflow --paths
  packages/pi-agentic-workflow` · exit 0 · `TEST BUDGET COVERAGE — 1
  surface(s)` · `packages/pi-agentic-workflow lines 89.74% floor 80% state ok`.
- **Environment gotcha (record it, don't chase it):** `runner-launch.test.ts`'s
  installed-crate-bin case fails when `AGENTIC_WORKFLOW_RUNNER` is inherited
  from `.pi/vehicle.env` (the override wins by design). The package's own `bun
  run test` does not source the vehicle env; `env -u AGENTIC_WORKFLOW_RUNNER`
  gives 1054 pass / 0 fail.
- Commit: `071187901` (docs-only: unit doc `## Log` E32/P9 + `## Next`,
  `planning-obligations.md` O7/O9, `scripts/coverage-baseline.json`'s pi cell —
  no source, no test, no assertion touched).
- Checks: `unit-doc validate` ok · `phase-lint` PASS 6/6 fingerprint
  `430b44d1…` unchanged · `docs-generate --check` PASS (3 checked, 0 stale) ·
  `prose-gate-inventory` PASS · `red-first` PASS 49 pairs / 0 findings ·
  `test-obligation-tags` 86 suites / 0 findings · `skill-context --documents`
  PASS 9 · `normative-drift` 24/0.
- Four of the five host surfaces are now closed: pi-nan 97.17% (ideal), schema
  91.93% own run (ideal, P8), pi-agentic-workflow 89.74% own run (ok, P9),
  pi-core 93.84% merged / 78.84% own (ideal merged). **`packages/agentic-workflow`
  at 69.33% lines is the only surface left under-floor — P10's remediation.**

## Progress (leg 8 — P9 next)

- P8 CLOSED at 2026-12-27 by a **measured closure, not a code change**: the
  `packages/agentic-workflow-schema` surface already measures **91.93% lines**
  (state `ideal`) through the D18 `dist/` fold — 30 `src`-backed records. The
  P8 validator is green with **no remediation, no assertion touched and no
  exemption lodged** (`diet.exemptions []`, `exemption: null` on a `--json`
  receipt). The ratio clamp on the same surface answers `TEST BUDGET — silent`
  per touched file (inside the 10% norm ceiling; `--paths` is an exact-path
  filter, so a directory entry matches no numstat row — per-file runs are the
  evidence).
- **Record gap repaired in the same leg**: leg 7 cited `E30` and a `P7` log
  line in `planning-obligations.md` (O7/O9/O12) and in decisions.md, but the
  unit doc's `## Log` still ended at **`P6`** — those two lines were never
  written. `E30`/`P7` are now in `## Log`, reconstructed from the committed
  evidence of `e91e58691` / `411eaead0` / `efc7c7d9c` / `a3e412879` (the
  red-first run 31 pass / 4 fail, the impl runs, the per-surface receipts).
  Anything that cited `E30` from the ledgers can now resolve it.
- Commit: `8c7adfb2f` (unit doc `## Log` E30/P7/E31/P8 + `## Next`,
  `planning-obligations.md` O7/O9 — schema half now evidenced, pi/aw still
  partial).
- Checks: `unit-doc validate` ok · `phase-lint` PASS 6/6 fingerprint
  `430b44d1…` (unchanged) · `docs-generate --check` PASS (3 checked, 0 stale)
  · `prose-gate-inventory` PASS · `red-first` PASS 49 pairs / 0 findings ·
  `test-obligation-tags` 86 suites / 0 findings · `skill-context --documents`
  PASS 9 · `test-economy-product` 6/0 · `test-budget.test.ts` 35/0 ·
  `normative-drift` 24/0 (3.09s, with `--timeout=60000`). Live P8 receipt:
  `bun test --coverage --coverage-reporter=lcov --coverage-dir <scratch> test/`
  in the schema package · 1289 pass / 0 fail across 70 files → `runner
  test-budget --check --coverage <lcov> --cwd packages/agentic-workflow-schema
  --paths packages/agentic-workflow-schema` · exit 0,
  `TEST BUDGET COVERAGE — 1 surface(s)`,
  `packages/agentic-workflow-schema lines 91.93% floor 80% state ideal`.
- `packages/agentic-workflow-schema` is now the second host surface closed
  after pi-nan. Remaining under the AC6 clamp: `packages/agentic-workflow`
  **69.33% lines, under-floor** (P10) — the only surface left below the floor.

## Progress (leg 7 — P7 complete)

- P7 landed: the `dist/` fold and the `--paths` scope in
  `packages/agentic-workflow/src/test-budget/index.ts`.
  `sourceOfBuiltRecord` resolves a built `packages/<pkg>/dist/<module>.{js,mjs,cjs}`
  record against `packages/<pkg>/src/<module>.{ts,tsx,mts,js,mjs,cjs}` on disk
  and folds it onto that surface; a dist record with no source module behind
  it (generated data, an embedded copy) contributes to no row. A `scopes`
  filter threads through `coverageRows` / `validateCoverageExemptions` /
  `composeReceipt`; a scope selects the surface its path belongs to (never a
  subset of its lines); `--check --paths <p>` with no measured surface under
  the scope refuses by name and exits 1 (fail closed).
- This unblocked P7's real finding: before the fold every dist-built package
  measured NOTHING (`--check --paths packages/pi-nan-agentic-workflow` exited 0
  on an empty receipt), so P7's validator would have passed vacuously.
- Commits: `e91e58691` (red-first, 31 pass / 4 fail at base) → `411eaead0`
  (implementation) → `efc7c7d9c` (scope names the surface) → `a3e412879`
  (unit-doc log/evidence/obligations + re-registered baseline). D18 in
  decisions.md.
- Measured: pi-nan **97.17% lines** (721/742, state ideal, 138 pass / 0 fail,
  5.39s) — the P7 validator passes; pi-agentic-workflow **89.70%** (state ok),
  schema 92.84% (ideal), pi-core 93.84% (ideal), agentic-workflow **69.33%
  under-floor** (P10's remediation). The gate's `test-economy-diet` run (518s,
  `--jobs 1`) now reports **4 surfaces** instead of 3: the P9 finding from
  leg 6 is resolved by the fold.
- Dead-module consumer sweep (D10): of the issue's eight names only
  `extension/index` and `extension/relay-dispatch-wiring` exist, both with
  consumers — no dead module to delete, no deletion authority invoked.
- Checks: `test-budget.test.ts` 35/0 · `typecheck` 0 errors (452 files) ·
  `test-economy-product` 6/0 · `normative-drift` 24/0 · `red-first` PASS 49
  pairs / 0 findings · `test-obligation-tags` 86 suites / 0 findings ·
  `unit-doc validate` ok · `phase-lint` PASS 6/6 fingerprint `430b44d1…` ·
  `docs-generate --check` PASS · `prose-gate-inventory` PASS ·
  `skill-context --documents` PASS 9 · `tests/local-gate.test.ts` 90/0 ·
  `tests/run-root-suite.test.ts` 85/0 (one 5s per-test timeout on a first run
  under load — flaky, clean on re-run and with the changes stashed).

## Progress (leg 6 — P6 complete)

- P6 landed: the `test-economy-diet` step in `scripts/local-gate.ts`
  (`treeState: true`, `fullGateOnly: true`, `tests: false`, inserted before
  `skill-context-budgets`), its `run` measuring each host package with `bun test
  --coverage --coverage-reporter=lcov --parallel=<job cap> test/` (paths
  normalized to repo-relative, merged via `parseCoverageLcov` /
  `mergeCoverageRuns`) and calling `runner test-budget --check --coverage <tmp>
  --cwd <root>`. `fullGateOnly` is a new step flag: the pre-push
  `--skip-network` subset skips it (owner decision 2026-12-27 — "1st judge, 2nd
  run with --skip-network"). `DEPS["test-economy-diet"] = [workspace-install,
  schema-build]`. `tests/local-gate.test.ts` pinned ids + offline planned lists
  and `tests/release-workflows.test.ts`'s ids list updated; the budget's note
  records the measured wall (class rows unchanged — the step is off the push
  path).
- Also fixed in the same leg: the `prose-gate-inventory` fault P1 left (two
  normative surfaces claimed by no inventory row → cited in the
  `normative-surface-grammar` row, verdict PASS); the changeset now declares
  `@gtrabanco/agentic-workflow` (the crate ships the clamp; that was the
  pre-existing `version-parity-gate --content` failure making 4
  `tests/local-gate.test.ts` cases red at base).
- Commits: red-first `ce034fe05` (83 pass / 7 fail) → impl `3975ed82f` →
  changeset `9256d6fb0` → unit-doc log/evidence `a8dd3fe5d`. E28/E29 + P6 lines
  in the unit doc; O6 `verified`.
- Checks: `tests/local-gate.test.ts` 90/0 · `tests/release-workflows.test.ts`
  37/0 · `packages/agentic-workflow/test/prose-gate-inventory.test.ts` 22/0 ·
  `version-parity-gate --content` PASS · `red-first` PASS 49 pairs / 0 findings ·
  `runner prose-gate-inventory --repo .` PASS · `docs-generate --check` PASS ·
  `unit-doc validate` ok · `phase-lint` PASS 6/6 fingerprint `430b44d1…` ·
  `skill-context --documents` PASS 9 · `normative-drift` 24/0 (with
  `--timeout=60000`; at bun's 5s default one spawn case times out under load).
- Live step run (`bun scripts/local-gate.ts --only test-economy-diet --jobs 1`):
  measured all four host packages, printed `TEST BUDGET COVERAGE — 3
  surface(s)` (aw 69.32% under-floor · schema 100.00% ideal · pi-core 93.84%
  ideal), `GATE REJECTION — coverage-under-floor`, exit 1 — expected: the tree
  is not compliant until P7–P10. Step wall 855s under load 12 (287s at load ~5
  on a quiet box). `--skip-network --only test-economy-diet` prints `nothing to
  run — every selected step is skipped`.
- **RESOLVED at leg 7 (the dist fold + the `--paths` scope):** the P9 finding
  above stands corrected — `coverageRows` now folds a built `dist/` record
  back onto its `src/` module, so pi measures 89.70% (state ok) and the
  gate's step reports 4 surfaces. `--check --paths <pkg>` selects the surface
  and refuses by name when nothing is measured.


Review: no review yet (the coherence-review leg runs last; its close-out half
pushes the branch, opens the PR with `Closes #1040`, posts the `/review-change`
receipt at the PR head, records `Review: receipt current at <40-hex>[ · pr <url>]`
and runs `runner relay check 1040-test-diet-coverage-floor` to PASS before
`State: Complete`).

Attempt: 0 · Latest result: — · Reviewed work: —

## Leg discipline (binding — leg 1 stalled in a narration loop)

Leg 1 completed every deliverable but never fired its hand-off: after its last
gate ran it degraded into self-narration ("Let me … (Stopping.)" fragments,
~60 turns) instead of dispatching. D15 (decisions.md) records the audit. Every
leg obeys:

1. **Work → verify → log → dispatch, in that order, once.** A leg's terminal
   action is exactly one `dispatch_relay` call (or a visible stop with a stated
   reason); re-deriving the hand-off is out of scope for the leg.
2. **The dispatch note is informational.** At `relay check` PASS with
   `dispatch: unresolved — … the cheap tier's route is not configured`,
   dispatch with NO `model` field (inherit; the 1109 precedent). It is not an
   open question, never a reason to read config files, never a reason to edit
   the packet beyond the baton update.
3. **Loop circuit-breaker.** If your own turn's text has already repeated a
   "Let me … (Stopping.)"-style fragment more than twice without a settling
   action: stop narrating, take the action or end leg reporting STOP and where
   you stopped. A leg never narrates its way past its own closure boundary.
4. **Packet documents are written through the `write`/`edit` tools only** —
   a `bash` heredoc/append to a packet file is refused by the guard (leg 3
   hit it; the `edit` tool path works).

## Progress (leg 5 — P5 complete)

- P5 landed: `composeReceipt(changes, records, {root, cwd})` returns one
  `test-budget@1` receipt carrying the ratio verdict + the per-surface coverage
  rows (D7, AC1) + the diet verdict `{violated, refusal, exemptions}`;
  `checkExit(receipt)` 0 clean / 1 violated; `formatCoverageCheck` prints the
  fixed `TEST BUDGET COVERAGE —` block; `--check --coverage <lcov> [--cwd <dir>]
  [--json]` reads the lcov, composes the receipt, prints the block (or JSON)
  and the `GATE REJECTION — <type>` trace on a violation, exiting 1
  fail-closed; `--cwd` names the directory the lcov `SF:` paths are relative
  to; `createFeedback` keeps progress on stderr (IR12). The crate README
  test-budget row + usage token, the `RUNNER.md` row and the help registry
  `test-budget` flags (`--check`, `--coverage`, `--cwd`) widened.
- Red-first `897150638` (24 pass / 5 fail at base) → implementation `3093830a0`
  → CLI-boundary case `cdfda69d3` → unit-doc log/evidence `cc15d5dc5`.
- E26/E27 + P5 lines in the unit doc; O4/O11 `verified`.
- Checks: `test-budget.test.ts` 30/0 · `typecheck` 0 errors (452 files) ·
  `red-first` PASS 0 findings · `runner.dispatch` 7/0 · `cli.surface` 13/0 ·
  `vocabulary-parity` 40/0 · `normative-drift` 24/0 · `test-economy-product`
  6/0 · `cli-coverage` 11/0 · `aot-contract-prose` 6/0 · `release` 72/0 ·
  `test-obligation-tags` PASS · `unit-doc validate` ok · `phase-lint` PASS 6/6
  fingerprint `430b44d1…` · `docs-generate --check` PASS · `skill-context
  --documents` PASS 9 · `--routes` PASS 15. Live `--check` on a real pi-core
  lcov run: exit 1, `GATE REJECTION — coverage-under-floor` on stdout,
  `feedback:` on stderr. Crate full suite (`bun run --cwd packages/agentic-workflow
  test`) was killed at its 900s wall after 115 PASS / 0 FAIL (213 suites, ~8
  min expected; the touched + pinning suites above are green).

## Remaining gaps to the goal (P13–P14 + close-out)

- P10 — **CLOSED at leg 20** (`ff784efe5`, E48): the crate measures **80.35%
  own run** (31542/39254; +1160 over leg 19's 30382) and D20's validator
  (`test-budget --check --coverage <lcov> --cwd packages/agentic-workflow
  --paths packages/agentic-workflow`) exits 0, `lines 80.35% floor 80% state
  ok`. The owner's route (a) — the campaign — closed the floor with real
  tests, no exemption, no re-scope. `packages/pi-core` was already 93.84%
  merged / 78.84% own (E36). The floor is met.
- P11 product-audit fuga-detector posture — **CLOSED at leg 11** (`924f4eb65`,
  red-first `0e1c17697`, E38/E39; O10 verified; the review-surface touch has
  its committed `dimension-regression` run line).
- P12 prod-distribution — **CLOSED at leg 12** (`3b8500bcb`, red-first
  `4c9886b35`, E40; O5 and O14 verified; the `TESTS.md` review-surface touch
  has its committed `dimension-regression` run line).
- P13 verification gate — **CLOSED at leg 21** (`d48f01304`, E49/P13): the
  full local gate at the unit head is green except one network step. The gate's
  merged measurement read the crate **79.82%** (33074/41436 — 74 lines short);
  the delivery-conditions in-process suite (28 cases, `ccdc2503a`) lifted it to
  **33470/41436 = 80.78%** (state ok, 4 surfaces pass, `test-budget --check
  --coverage <merged> --cwd .` exit 0). Branch-induced reds repaired
  (`ee0b729a0` git-config -c + temp cleanup, `e4973c4eb` triaged block + SL-10
  + pre-spec row + ledger cells, `0f2e44907` in-process `process.exitCode`
  restore). `bun scripts/local-gate.ts --jobs 4 --push-base HEAD --no-bail`: all
  steps PASS except `pi-compat-guard` (network; registry E404 for the
  unpublished local version — environment, not branch); the offline pre-push
  subset `--skip-network` exits 0 (20 steps, 466s).
- P14 release settle — needs the PR, which the coherence-review leg opens at
  close-out.
- Coherence-review leg — **still closes out**: push the branch, open the PR
  with `Closes #1040`, post the `/review-change` receipt at the PR head, record
  `Review: receipt current at <40-hex>[ · pr <url>]` and run `runner relay
  check 1040-test-diet-coverage-floor` to PASS before `State: Complete`.

P14 (release settle) and the coherence-review close-out remain; P10's campaign
and P13 are closed.

## Progress (leg 21 — P13 closed: full local gate green; merged 80.78%)

- **Leg 21 ran the full local gate (`bun scripts/local-gate.ts --jobs 4
  --push-base HEAD --no-bail`) at the unit head** and it surfaced five
  branch-induced reds + one unmeasured floor gap, all repaired:
  - **Merged measurement dilution (E49)** — `test-economy-diet` reads the merged
    4-package lcov (the canonical number, E34(a)/E36) at **33074/41436 = 79.82%**
    (74 covered lines short), because other packages' runs emit crate-source
    lines the crate's own run never emits (4 lazy runner modules: batch-scheduler,
    delivery-conditions, decision-promotion, batch-scheduler/vocabulary). New
    crate suite `delivery-conditions-inprocess.test.ts` (28 cases, `ccdc2503a`)
    drives the exported surface in-process → module **51/467 → 447/467 (95.72%)**,
    +396 lines → **merged 33470/41436 = 80.78%** (`state ok`, 4 surfaces pass).
  - `root-suite`: reading-coverage (pre-spec unrowed → row added), skill-lint
    SL-10 (TESTS.md dev-tree path → reworded), git-config-writes (41 findings in
    the campaign suites → `-c` / GIT_CONFIG env layer, `ee0b729a0`).
  - `temp-hygiene`: ceremony-crud suite `makeRepo()` no cleanup → shared scratch +
    `test.after` rmSync (`ee0b729a0`).
  - `unit-lineage`: `## Triaged steps` unpasted → fenced block pasted verbatim;
    planning-obligations status cells carried evidence inline → evidence moved to
    the evidence cell, status exactly `verified` (O7/O9 closed) (`e4973c4eb`).
  - `crate-suite-bun`: leg-20 in-process suites restored `process.exitCode =
    prevCode` (undefined) — the first nonzero left the suite exiting 1 with all
    cases passing; restore now `prevCode ?? 0` in the three suites (`0f2e44907`).
- **Gate result**: every step PASS except `pi-compat-guard` (network; registry
  E404 for the unpublished `@gtrabanco/pi-core@5.0.3` — environment, not branch).
  Offline subset `--skip-network` exits 0 (20 steps, 466s).
- **Checks**: delivery-conditions suite 28/0 · repaired suites 71/0 ·
  git-config-writes 0 findings · temp-hygiene 0 findings · skill-lint +
  reading-coverage 40/0 · `bun run typecheck` 0 errors (468 files) · red-first
  PASS 49 pairs / 0 findings · test-obligation-tags 86 suites / 0 findings ·
  unit-doc validate ok · phase-lint PASS 6/6 fingerprint `430b44d1…` unchanged ·
  docs-generate --check PASS · `unit-lineage` LINEAGE OK · `test-economy-diet`
  PASS. No review surface touched.
- **Commits**: `ccdc2503a` (delivery-conditions suite) → `ee0b729a0` (git-config
  + temp fixes) → `e4973c4eb` (triaged block + SL-10 + pre-spec + ledger) →
  `0f2e44907` (process.exitCode restore) → `d48f01304` (E49/P13 + Next) → packet
  baton+log. Tree clean.
- **Next gap**: P14 (release settle — after the PR exists) and the
  coherence-review leg (push, PR `Closes #1040`, `/review-change` receipt,
  `runner relay check` PASS before `State: Complete`).

## Progress (leg 4 — P4 complete)

- P4 landed: `validateCoverageExemptions(records, {root, cwd})` + `formatRejection`
  in `packages/agentic-workflow/src/test-budget/index.ts` — the exemption
  carrier `packages/<pkg>/coverage-exemptions.json` (D6), citation resolution
  against the tree, and the two fail-closed refusals `coverage-under-floor`
  (no grounded exemption) / `exemption-ungrounded` (ground outside
  `COVERAGE_EXEMPTION_GROUNDS`, empty evidence, unresolvable citation). A
  surface at or above the floor needs no exemption; the first refusal wins.
- Red-first `a52e6e582` (18 pass / 6 fail at base) → implementation
  `e81435201` → unit-doc log/evidence `bb504781c` → known-issues `49b965d77`.
- E24/E25 + P4 lines in the unit doc; O1/O3 `verified`, PE-006 `confirmed`.
- Checks: `test-budget.test.ts` 24/0 · `typecheck` 0 errors · `red-first` PASS
  0 findings · `test-economy-product` 6/0 · normative-drift 24/0 ·
  `test-obligation-tags` PASS · `unit-doc validate` ok · `phase-lint` PASS 6/6
  fingerprint `430b44d1…` · `docs-generate --check` PASS · `runner.dispatch`
  7/0. Root suite `--jobs 4`: two pre-existing environment failures named in
  the unit doc's known-issues (`reading-coverage` unrowed on the leg-0 pre-spec
  `e59bcfa36`; `red-first.test.ts` O4 5s per-test timeout while
  `bun scripts/red-first.ts` runs PASS) — not P4 regressions.

## Facts every leg carries

- **The product-audit reference is budgeted (leg 11, E39)**: `AUDIT_DIMENSIONS.md`
  is in the `product-audit` skill's declared reference allowlist, so any growth
  there re-bases TWO pairs of ceilings in `docs/workflow/SKILL_CONTEXT_BUDGETS.json`
  — the skill's `referenceEstimateMax`/`referenceLinesMax` (use
  `runner skill-context --skill product-audit --budgets` for the measurement) and
  the audit route's `routeEstimateMax`/`routeLinesMax` (`runner skill-context
  --routes`). `runner budgets <file> <json>` rebases the route cell but writes a
  literal `"ceilingRebase"` source key and strips the file's trailing newline —
  repair the key to the `issue #NNNN (…, date)` convention and restore the
  newline afterwards. Reference ceilings have no emitter (hand edit + source row).
  `bun test packages/agentic-workflow/test/check-skill-context.test.ts` is the
  guard that fails on either overshoot.
- **A range that touches a review surface needs a committed
  `runner dimension-regression` run line in the unit doc's `## Log`** (the
  `dimension-regression` local-gate step, `pushBase: true`): `skills/product-audit/`
  is a review surface, so P11's edits require it. Run `runner dimension-regression
  --root . --base <base>` and the verdict is `clean` only once the E/G line that
  names the command is **committed** in `docs/features/1040-test-diet-coverage-floor/SPEC.md`
  (the gate reads the committed tree — an uncommitted line is invisible).
- **The dist fold (D18, leg 7)**: a built `packages/<pkg>/dist/<module>.{js,mjs,cjs}`
  record folds back onto its `src/` module (`sourceOfBuiltRecord` resolves it
  on disk against `.ts/.tsx/.mts/.js/.mjs/.cjs`); a dist record with no source
  module behind it (generated data, an embedded copy) contributes to no row.
  Without this fold `coverageRows` dropped every dist record and a dist-built
  package (`pi-agentic-workflow`, `pi-nan-agentic-workflow`) measured NOTHING.
- **The `AGENTIC_WORKFLOW_RUNNER` override is inherited**: sourcing
  `.pi/vehicle.env` makes it win over the installed crate bin, and
  `packages/pi-agentic-workflow/test/runner-launch.test.ts` asserts the
  installed bin wins. Run a package coverage measurement with `env -u
  AGENTIC_WORKFLOW_RUNNER` (or don't source the vehicle env) to get the clean
  1054/0 run.
- **`--paths` scope semantics**: a scope selects the surface its path belongs
  to (never a subset of its lines); `--check --paths <p>` with no measured
  surface under the scope refuses by name and exits 1 (fail closed).
- **Merged gate receipt vs a package's own run**: the gate merges every host
  package's lcov, so values differ (schema 92.84% merged / 91.93% own — P8
  closed on the own-run number; it is above the 90% ideal either way;
  pi-core 93.84% merged / 78.84% own; pi 89.70% merged / 89.74% own;
  **agentic-workflow 66.99% merged / 71.44% own**). The baseline's `lines` cell
  is the merged value; own-run values are the D17 history. `COVERAGE_PACKAGES`
  in `scripts/local-gate.ts` holds the other four — **pi-nan is not in the
  gate's merged list yet**. The schema package's suite runs first and executes
  the crate's `src/` (79 `../agentic-workflow/src/*` records) — the crate's
  merged row is not its own run's number.
- **The crate's own-run attribution (leg 20, E48):** 31542/39254 = **80.35%**
  over 197 `src/` records; 7712 uncovered lines; **the 80% floor is met**
  (leg 19 E47 was 30382 = 77.40% / 1020 short; leg 18 E46 was 29924 = 76.23% /
  1480 short; leg 17 E45 was 29190 = 74.36% / 2134 short; leg 16 E44 was 28929 =
  73.70% / 2475 short; leg 15 E43 was 28043 = 71.44% / 3361 short; leg 14 E42
  was 27212 = 69.32% / 4192 short; leg 10 E33–E34 was 27027 = 68.85% / 12227
  uncovered). The gate step's merged row is 29103/43442 = 66.99% (recorded at
  leg 10, before the campaign). D20 holds the owner's route (a), the campaign,
  which closed the floor at leg 20.
- **The campaign's cheapest honest yield is an in-process seam suite** (found at
  leg 14, proven at legs 14–15): every existing suite for a runner subcommand
  spawns the bin as a child (a child is not instrumented), so the exported
  `run(argv, io)` CLI seam or a module's exported `run()`/`main()` body stays
  uncovered. Leg 14 batch 1 + leg 15 batch 2 (34 cases, `runner-dispatch-
  inprocess.test.ts`) took unit-route from 21% to 71% and test-impact from 21%
  to 76% this way. NOTE: `unit-route.ts` binds `PROJECT` from `UNIT_ROUTE_REPO`
  at module load — the first dispatch in a process fixes it, so a seam suite that
  wants a different fixture root must use the fixture the first dispatch reads
  (or `runTriage`/`computeRoute` directly for that root).
- **The `rate = measured / budget` reading of AC6's "≤20% ratio":** the ratio
  clamp is the per-unit added-line ladder (`--base`), not a whole-surface law;
  `runner test-budget --trend --json` shows the crate at 0.93 (a whole-surface
  history number, not a per-unit finding — `--base HEAD~1` answers `silent`).
  Only the coverage floor is a live blocker.
- `Deepseek` legs tend to narration loops at their closure boundary (leg 1,
  reconciled): the Leg discipline section above is binding — work → verify →
  log → dispatch once; the dispatch note is informational (dispatch, no model
  field); the loop circuit-breaker stops narration, takes the action or reports
  STOP.
- Unit doc: `docs/features/1040-test-diet-coverage-floor/SPEC.md` (ac-hash
  frozen `9934e7bea4592fcb2a824fd26dad27de5cc8a160e9042fe210c0a5ed3b040e07`);
  tasks P1–P14, phase-lint fingerprint
  `430b44d19fe66bdcbddebcdc6796212e9c905e3e3c04a38c679e0b47e7fcb6fc`.
- Ledgers: `planning-obligations.md` (O1–O14; O1, O2, O3, O4, O8, O11, O13
  `verified`; O12 `partial`), `planning-evidence.md` (PE-001…008;
  PE-001/PE-002/PE-006 confirmed), `decisions.md` (D1–D17 +
  residual-promise@1), `sources.md` (INV-001…016, CLAIM-001…003).
- Tier map (triage): research: cheap, design: strong, plan: cheap,
  implement: cheap, tests: strong, evidence: strong, review: strong, docs:
  cheap, release: strong. Phases run one leg each.
- The two red-first suites per change: schema parity/normative-drift (P1) and
  the crate's `test-budget` suite (P2–P5) — each new case line lands observed
  red in its own commit before the implementation commit (`scripts/red-first.ts`
  verifies the ordering; name both SHAs in the `## Log` E-lines).
- The crate suite is slow: `run-root-suite.ts` over `packages/agentic-workflow/test`
  takes ~8 min (213 files). The aw coverage run is ~13 min in one process.
- Two pre-existing test-environment failures the review leg should not
  misread as regressions: `tests/reading-coverage.test.ts` reports `unrowed`
  for `docs/pre-spec/2026-12-27-1040-test-diet-coverage-floor.md` (landed at
  leg 0 `e59bcfa36`); `tests/red-first.test.ts` case O4 times out at bun's 5s
  per-test default under solo load while `bun scripts/red-first.ts` itself
  runs PASS. Both are named in the unit doc's known-issues.
- The lcov `SF:` paths are cwd-relative: `bun test --coverage` run from a package
  dir writes `src/...` for its own sources and `../<other>/dist/...` for cross-
  package imports — pass `{root, cwd}` to `coverageRows`, never assume repo-
  relative `SF:` paths. A cross-package record is attributed to the package
  that owns its source (schema's sources enter every run through the built
  `dist/` the other packages import).
- CP: `scripts/` is exempt from the ladder AND from the coverage surfaces
  (`coverageRows` requires a `packages/<pkg>/src/` path).
- Gate wiring (P6) landed: the `test-economy-diet` step is `treeState: true`,
  `fullGateOnly: true`, `tests: false`, inserted before
  `skill-context-budgets`; the new `fullGateOnly` flag is what the pre-push
  `--skip-network` subset stands down (owner decision 2026-12-27). Its `run`
  measures each host package with `bun test --coverage --coverage-reporter=lcov
  --parallel=<job cap> test/` and merges via `parseCoverageLcov` /
  `mergeCoverageRuns` (repo-relative, hit sums), then spawns `runner test-budget
  --check --coverage <tmp> --cwd <root>`. `scripts/pre-push-budget.json`'s class
  rows are unchanged (the step is off the push path); its `measurement.note`
  carries the wall.
- `tests/local-gate.test.ts` pinned the step ids AND
  `tests/release-workflows.test.ts` pins them again by regex over
  `scripts/local-gate.ts` (4-space `id: "..."` lines): a new step id updates
  BOTH lists. The offline planned-list expectations read
  `STEPS.filter(!step.network && !step.fullGateOnly)` — a new full-gate-only step
  must be excluded there too.
- The changeset must declare every package whose files the PR changed: P5
  changed `packages/agentic-workflow` with no changeset entry, which made
  `version-parity-gate --content` red and 4 `tests/local-gate.test.ts` cases fail
  at base. Leg 6 added `"@gtrabanco/agentic-workflow": minor` (commit
  `9256d6fb0`) — the suite is 90/0 now.
- The `--skip-network` planned-list message now says `skipping N offline step(s)`
  (it covers both `network` and `fullGateOnly` steps).
- `prose-gate-inventory` (`runner prose-gate-inventory --repo .`) fails when a
  `normative-surfaces@1` id is claimed by no `GATE_INVENTORY.md` row: P1 added
  two surfaces and skipped the `normative-surface-grammar` row's `surfaces`
  column; leg 6 cited both there (verdict PASS). Run that command whenever
  AGENTS.md's normative-surfaces block or `GATE_INVENTORY.md` moves.
- Remediation phases (P7–P10) never weaken, delete or skip an assertion (IR3);
  deletion of dead code rides the consumer sweep's receipts (D10).
- P12's distribution surfaces are proven in scratch (`mktemp -d`, network
  isolated) before any tree byte; the pin's ROOT is the parent of `tests/`.
- P1 drift coupling: adding a value to `GATE_REJECTION_TYPES` makes
  `value-not-named` fire on the `gate-rejection-vocabulary` must-name surface
  unless some `normative-surfaces@1` fenced block prints
  `GATE REJECTION — <type>` (the `coverage-diet@1` block in TESTS.md). Keep it
  when P12 reworks TESTS.md.
- `docs-generate --check` can be drifty for reasons unrelated to your diff
  (the branch base was stale): run `runner docs-generate` and commit the two
  regenerated files rather than hand-editing them.
- `runner test-budget --check` needs a measurement: `--coverage <lcov>` names
  the lcov file, `--cwd <dir>` the directory its `SF:` paths are relative to
  (default: the process cwd) — a gate step must point both at the package dir a
  lcov run wrote (`packages/<pkg>/coverage/lcov.info`), or produce the lcov
  first. The `--check` CLI exits 1 with `GATE REJECTION — <type>` on stdout
  while `feedback:` stays on stderr.
- Packet files are guarded: write them with the `write`/`edit` tools, never a
  bash heredoc.

## Environment notes

- `runner memory probe` is degraded (session-ambiguity) — record and continue.
- Tool choice every turn: `bun` before `node`, `rg` before `grep`.
- An existing `.pi/vehicle.env` arms the working-tree runner; source it (`. .pi/vehicle.env`)
  to use `$AGENTIC_WORKFLOW_RUNNER`; unit-doc ops take the slug first
  (`runner unit-doc 1040-test-diet-coverage-floor validate`).
- `unit-doc <slug> provenance` WRITES the stamp with this checkout's
  versions (5.0.3 / unit-doc@2) — never run it on the unit doc; it rewrites
  the 5.1.0-canary stamp. Reverted with `git checkout` at leg 6.
- `tests/local-gate.test.ts` at base: 85 pass / 4 fail — the 4 fail because
  `version-parity-gate --content` refuses (crate ships changed content with no
  changeset entry; pre-existing, also red at HEAD~1). **Fixed at leg 6** by the
  changeset entry (`9256d6fb0`): the suite is 90/0.
- `tests/bench-aot.test.ts` fails in this worktree (compiled bench binary
  absent) and bails a `--skip-network` gate run at `root-suite`.
- Host: 6 vCPU, load average ~5 during leg 6 measurements.
- No blockers.
