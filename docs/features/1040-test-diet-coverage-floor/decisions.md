# decisions.md — unit 1040 test-diet-coverage-floor

Append-only decision and open-question record (the unit folder's `decisions.md`
carrier; `open-questions@1` rows appended by the lane, resolved in place with
their answer — never rewritten to silently adopt one).

The ask backlog closed empty at pre-spec — every checklist row was settled by
provenance (the issue's own words, the tree, the docs, the owner's recorded
decisions in docs/LOGS.md:15763-15764). No question blocks the lane start:

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
```

Resolutions:

| Asked | Resolution |
|---|---|
| none — no questions: every claim was settled by provenance or the owner's recorded decisions | — the issue answers the actor, the observation, the non-goals, the surfaces and the owner decisions (single unit, test-budget as the host, closed exemption vocabulary); the design residuals are cheap-to-change defaults recorded as D-rows with their reasons |

## Decisions

- **D1 (2026-12-27) — unit folder name.** The branch names the slug
  (`feat/1040-test-diet-coverage-floor`, created by the owner); the folder
  follows it (`docs/features/1040-test-diet-coverage-floor/`). Authority: the
  lane's folder-table convention + the existing worktree. *unit-only*
- **D2 (2026-12-27) — shape spec-by-reference, `scope: large`.** The issue's
  scope prices one schema vocabulary + envelope fields, a coverage engine in
  the test-budget module, gate wiring, four host-remediation packages, a
  product-audit posture, and the full product surface — above `medium`'s
  single-surface cuts. Authority: the lane's size table; the pre-spec's
  non-goals bound it. *unit-only*
- **D3 (2026-12-27) — questions: none at pre-spec** (owner-decisions coverage).
  The issue body + docs/LOGS.md:15763-15764 settle the pre-spec fields; the
  three genuinely open items (live baselines, exemption evidence shape,
  verdict composition) are design-tier and ride the fused design step as
  D-rows below, not pre-spec questions. Authority:
  `references/ELICITATION.md` boundary. *unit-only*
- **D4 (2026-12-27) — measured values over issue numbers.** The baseline is
  re-registered from a live measurement run at design time (PE-001); the
  issue's 2026-12-17 numbers are evidence of the gap, never the recorded
  law. Authority: IR10 (ask/measure, don't infer); S9's own wording. *cross-unit
  → recorded here; the promoted fact (if any) names
  `scripts/coverage-baseline.json` as its carrier, not a doc copy.*

## Design decisions (fused pass, 2026-12-27)

- **D5 (2026-12-27) — refusal vocabulary rides `GATE_REJECTION_TYPES` + a dedicated diet vocab (INV-005).** The diet's fail-closed verdicts are gate rejections already (`plugin-ungrounded`-style values the policy restates with `equals-set`), so P1 adds the two new values to `GATE_REJECTION_TYPES`, plus the exemption-grounds closed set `COVERAGE_EXEMPTION_GROUNDS` in the same export; both mirrored + parity-gated in the same PR per the normative-surfaces rows. Authority: issue S2 + the normative drift rows. *cross-unit → owner docs: the schema package's published consts (machine), the AGENTS.md normative-surfaces rows (this unit adds them in P12 — same-PR rule).*
- **D6 (2026-12-27) — exemption carrier: `packages/<pkg>/coverage-exemptions.json`** (deterministic default; the exemption file rides the surface it exempts, cited lines/class + evidence object). Grounds map 1:1 to the closed vocabulary; `recorded-decision` cites a decisions.md row or issue URL. Validation resolves citations against the tree at receipt time; an unresolvable one refuses `exemption-ungrounded`. The exact path key composition stays P4's fixture-proven detail. Authority: S2's "citing the lines/class and the evidence". *unit-only*
- **D7 (2026-12-27) — verdict composition (INV-013): the extended receipt keeps `contract: test-budget@1` and grows coverage fields** (a surface rows array with lines/floor/ideal/state; a diet verdict with the refusal value when violated). `--check` re-prints the receipt in check mode: clean → 0; any surface under floor ungrounded or over-ladder → 1 (a refusal; fail closed). IR12: measurement progress to stderr via `createFeedback`. Authority: S1/S7; no backward-compat shim (IR6) — consumers read the widened receipt in this change. *unit-only*
- **D8 (2026-12-27) — gate wiring (INV-008): a new offline step `test-economy-diet`** (treeState: true, tests: false) running `runner test-budget --check`, inserted before `skill-context-budgets`; `tests/local-gate.test.ts` ids list + a class row in `scripts/pre-push-budget.json` updated in the same change; the measured wall recorded from a live run. Authority: pre-push-budget@1's own rule (declared once in code, measured against per-class rows). *unit-only*
- **D9 (2026-12-27) — host remediation includes pi-core (INV-009/010)** — the issue predates unit 1109; S10's "every host package" is the tree's law. Order pi-nan → schema → pi → aw gains pi-core after pi, before aw. Authority: S5/S10 verbatim "Every host package". *unit-only*
- **D10 (2026-12-27) — the 8 possibly-dead modules re-derived from the tree, not the issue (CLAIM-003).** All eight are plan-phase candidates for the consumer sweep (P7's `rg -l` receipts); deletion rides test-surplus's `dead-surface` evidence standard + the retirement rules, never the issue's stale list. Authority: IR10 + evidence-staleness@1. *unit-only*
- **D11 (2026-12-27) — fuga-detector posture wording (INV-016).** The posture paragraph extends § Test-surplus sweep as a fourth direction (audit-time revision proposal on: ungrounded exemption, ratio creep, coverage drop, trivial-constructor class) with the same evidence standards, `finding-route@1` route and the unchanged `test-surplus@1` block; `dimension-regression` runs over the changed reference. Authority: S6's own words. *unit-only*
- **D12 (2026-12-27) — objective alignment (INV-012).** The unit advances the charter's "Repo purpose" slot (the custom pi runner applying everything in order: a deterministic diet gate is exactly that surface); `Testing strategy` binds by reference. `Active objective`/`Standing requirements` are `slot absent` — recorded degraded, not invented; the unit owes them nothing. Authority: charter slots read this run. *unit-only*
- **D14 (2026-12-27) — P1 envelope fields publication and the printed-trace coupling.** `COVERAGE_VERDICT_FIELDS` (the receipt's per-surface coverage row fields: surface, lines, floor, ideal, state, exemption) publishes the "envelope fields" as a schema-export const beside `COVERAGE_EXEMPTION_GROUNDS`; `envelope.schema.json` is not edited because the `test-budget@1` receipt is not Envelope v2 (its `detail` is schema-unconstrained and no detail key is added). Adding `coverage-under-floor`/`exemption-ungrounded` to `GATE_REJECTION_TYPES` makes the drift `value-not-named` check fire unless some `normative-surfaces@1` fenced block prints `GATE REJECTION — <type>`, so the `coverage-diet@1` grammar block (with the two traces) landed in `skills/unit-lane/references/TESTS.md` (the P12 target, extended later) and the POLICY.md `gate-rejection-vocabulary@1` block gained its two rows. *unit-only*
- **D15 (2026-12-27, conductor) — the dispatch note is informational, never a question (anti-loop rule).** After leg 1 stalled in a self-narration loop at its closure boundary (all P1 gates already green; the trigger line: `dispatch: unresolved — the cheap tier's route is not configured` in `relay check`), the leg is re-dispatched with one rule added: at `relay check` PASS with an unresolved cheap-tier route the leg dispatches with no `model` field (inherit; the 1109 precedent) — the note is host-filled at dispatch, never read as an open question; and a leg whose own turns produce consecutive loop-fragment narration without a settling action must dispatch or stop visibly, never continue. Authority: the leg transcript audit (431 msgs; 65 loop-signature turns, 116/117 carried real calls — the work was done, the hand-off never fired). *unit-only*
- **D16 (2026-12-27, leg 3) — the baseline's measured value is the line coverage `coverageRows` attributes to real `src/`, from a live lcov stream per package run from the package directory** (`bun test --coverage --coverage-reporter=lcov --timeout=<package budget> <package test files>`). The 2026-12-15 snapshot's two columns (bun's text-reporter `% Funcs` / `% Lines`, per package, measured before any clamp) are history; the re-registered file carries `lines`, `covered`, `total`, `floor`, `ideal`, `state`, `files`, `measuredWall`, `tests` per surface — the vocabulary the clamp reads. Cross-package records: a package's run attributes a row to any surface whose sources it executed (schema sources enter through the built `dist/` the other packages import: 30 records, every one src-backed; schema's own `src/` does not compile standalone — imports resolve to `dist/*.js`), so the baseline carries the owning package's own run's number and `coverageRows`' attribution is the law. Authority: S9 + P2's reader contract (D4's measured-not-issue rule). *unit-only*
- **D17 (2026-12-27, leg 3) — the baseline is re-registered by this decision row, superseding the 2026-12-15 snapshot.** Measured 2026-12-27 at branch head `caa1f895e` (the four runs recorded in the unit doc's E19–E23): `packages/agentic-workflow` 68.84% lines (26890/39064, 197 src files, 769.73s wall over 4029 tests — 4026 pass / 3 live-tree drift fails), `packages/agentic-workflow-schema` 91.93% (7968/8667, 30 src-backed records, 11.93s, 1289/0), `packages/pi-agentic-workflow` 74.94% (6766/9029, 76 dist records one per src module, 10.73s, 1053 pass / 1 bundled-projection fail — its package script stages the skills copy first, the coverage run bypassed it), `packages/pi-core` 78.84% (2749/3487, 31 src files, 1.26s, 419/0). No surface is at the 90% ideal; three sit under the 80% floor — P7–P10 remediate, and a surface still under floor at P10 carries a ground-bearing `recorded-decision` exemption (the pilot clause, S5) rather than a lowered law. The file's `note` states the same values and command; the TEST_ECONOMY.md table is re-recorded beside it in this change (documentation currency). Authority: S9's own wording + D4. *unit-only*

- **D18 (2026-12-27, leg 7) — a built `dist/` record folds back onto the `src/` module it was compiled from; a `--paths` scope names the surface it selects.** D16's "generated `dist/` is excluded from the denominator" excluded a package's whole measurement the moment its suite executed the build (`pi-agentic-workflow`, `pi-nan-agentic-workflow` both execute `dist/`, and `coverageRows` dropped every dist record → zero rows): the reading contradicted S1's "real `src/`" (the source the record was compiled from IS real source) and left two host surfaces unjudgeable. The fold resolves `packages/<pkg>/dist/<module>.{js,mjs,cjs}` against `packages/<pkg>/src/<module>.{ts,tsx,mts,js,mjs,cjs}` on disk and attributes the record to that surface; a dist record with no source module behind it — generated data, an embedded copy (`dist/internal/pi-core/*` is a copy of pi-core's sources, whose `src/` paths already attribute to `packages/pi-core`) — still contributes to no row. `--paths` threads a `scopes` filter through `coverageRows` / `validateCoverageExemptions` / `composeReceipt`; a scope selects the surface its path belongs to (never a subset of its lines), and `--check --paths <p>` with no measured surface under the scope refuses by name and exits 1 (fail closed). Authority: S1's "real `src/`" + S10's "every host package" + AC2's fail-closed clause. *unit-only*

- **D19 (2026-12-27, leg 10) — P10's crate half is a campaign, not a slice: the floor is 4377 covered lines away after the 12-worst closure.** Measured at head `d8ac463c7` (E33–E36): `packages/agentic-workflow` 68.85% own run (27027/39254 over 197 `src/` records), merged 66.99%. Three routes were computed and none closes it in one leg: the schema's `dist/` records attributed to the crate reach only 73.03%; closing the 12 worst modules in full reaches 79.70%; only a campaign over the surface's 12227 uncovered lines does. A unit's remediation phase cannot be closed by inventing that campaign under this unit's frozen scope (S5 priced "each closing `test-budget` green with the diet clamps active" without pricing a test campaign), and no assertion is added just to move a number. The recorded routes, in preference order, are the owner's: (a) authorise a campaign leg and amend P10's validator to name it; (b) keep the validator and lodge the `recorded-decision` exemption D6's carrier exists for — the ground cites this row and S10's "justified deviations carry a recorded-decision exemption"; (c) re-scope S10's floor for this unit. This row records the arithmetic; the choice is the owner's and blocks the close-out, not the plan. *unit-only*

- **D20 (2026-12-28, owner via relay leg 13) — D19 is resolved: route (a), the campaign leg.** The owner chose (a) over the D6 `recorded-decision` exemption (b) and the S10 re-scope (c): the crate's floor is closed with real tests, not a grounded deviation and not a lowered law. The campaign is authorized as a new slice behind P10; P10's validator text is amended by the same owner decision to name it — `runner test-budget --check --paths packages/agentic-workflow` (with `packages/pi-core` already closed at 93.84% merged / 78.84% own, E36) exiting 0 **after the campaign composition leg lands its tests**. Non-goals hold throughout: tests assert real behaviour on the uncovered modules (never a number-moving assertion, IR3/IR10), no assertion is weakened/deleted/skipped, red-first and obligation tags apply to every new suite line as anywhere else. D19's arithmetic stands as the recorded measurement; this row supersedes its "the choice is the owner's" hold. *unit-only*

- **D21 (2026-12-28, the F5–F7 fold) — the corpus carrier is compacted at the fold commit: base re-frozen there with its measured counts, the accumulated deltas absorbed.** The carrier's README fired both compaction triggers — `deltas/` carried 29 files (threshold 24) and the per-commit sweep over the 2406-commit range outran the 180 s real-tree bound (E53: 246 s cold, 130 s warm, killed in the gate's pool at 188 s and on the solo retry at 202.9 s) — and the README's own remedy is compaction: the chosen commit is the fold commit (at or after every absorbed event: the audit persist `08c9aca97` and the fold's own record), its counts scanner-measured there (findings 1162 · reviewMarks 268), every accumulated delta file deleted. The audit persist's +3 rows and the fold's −3 row removal net to zero inside the absorbed range, so the measured base state is the declared chain's own total; no delta file is written after the fact for either. Authority: `.agentic-workflow/corpus-deltas/README.md` §Base compaction ("the timing is the one that fires first on a slow box"; "a unit that finds the threshold crossed records it in its doc and takes the compaction as a task"). *unit-only*

## Assumptions (dated, correctable)

- 2026-12-27 — D6's default exemption-file path (`packages/<pkg>/coverage-exemptions.json`): cheap to change; the schema of the file is what the parity suite pins, not the path.
- 2026-12-27 — D7 keeps the receipt's existing consumers parsing (`--json` grows fields additively); any consumer that breaks at the widening is migrated in P12's same-PR sweep.

```text
residual-promise@1
surface | consumer | date | owner
docs/ROADMAP.md § Features row 1040 | release settle (P14 via runner roadmap rowUpsert) | 2026-12-27 | unit:1040-test-diet-coverage-floor
```

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | tests/run-root-suite.test.ts,scripts/test-timeout-allowlist.json,packages/agentic-workflow/test/doc.structure.test.ts | P14 | 2026-12-29 | execute-phase | Owner order (this turn): restore the doc.structure row's measured bounds to 90s test / 360s suite (the 300s/480s widening of c0a498112 is reverted — an optimization, not a larger wall) and move the S15 pin beside it. The S15 pin must follow the manifest row it reads (the 4ac8556e4 precedent); the heading-parity case is optimized instead of re-widened (worker pool, F8's root cause).
```

- **D22 (2026-12-29, owner order at the session) — the test surplus is reviewed under `test-surplus@1` (`dead-surface` · `obligation-duplicate` · `cost-over-value`) and only evidenced duplicates are deleted.** The owner asked to review the tests and verify which can be deleted (duplicates, redundant, useless assertions, happy-path-only, no added surface, surfaces that need no tests). The reading found 0 `dead-surface`, 0 `cost-over-risk` above the declared limit and 9 suite-level tag overlaps; each was read and ruled `keep` in `adjudications.md` (same reading #598 performed for the same clusters). Only case-level `obligation-duplicate` met the evidence standard: F10–F14 (folder copies, a duplicated setup-env case, five spec-by-reference routing cases duplicated by `unit-route.test.ts`, three `relay-packet.test.ts` check cases duplicated by `relay-packet-check.test.ts`) were persisted as `fix-now (delete)` and folded. Happy-path-only suites, delta coverage suites and the pi-nan/pi-qdiv0 twin suites met no ground and stay. *unit-only*
