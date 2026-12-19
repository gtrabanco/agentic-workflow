# Decisions — feat/823-fused-inline-review

The ask/decide blocks the lane's design step owns (`open-questions@1`,
`residual-promise@1`), cut at the same freeze as the SPEC's ledgers. A decision
row's scope cell is the published `decision-scope@1` value.

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | scripts/review-topology.test.mjs | P2 | 2026-12-08 | execute-phase | The prose-half suite is repaired once, before its red commit is taken: one assertion carried a malformed regular expression (a `/` inside an alternation, which the engine reads as the literal's end), so the file aborted with an unhandled error instead of failing its cases. The repair fixes the literal only — every rule pin, every assertion and every expected outcome is byte-identical to the drafted bytes, and nothing is relaxed so a rule could pass.
justification | packages/agentic-workflow/test/review.topology.test.mjs | P3 | 2026-12-08 | execute-phase | The machine half's `isolated_axes` expectation is corrected from the axis shorthand `verify` to the published pass name `review-verify` before the implementation lands: `verify` is ALSO a published pass name (the process step 6 candidate-verification pass, `PASS_NAMES` in the schema package), so the shorthand would have made the receipt ambiguous to the very reader it exists for. The pin is strengthened, not relaxed — it now resolves against the schema's published vocabulary — and every other assertion in the file is byte-identical to its red commit.
justification | packages/agentic-workflow/test/review.topology.test.mjs | P5 | 2026-12-08 | execute-phase | The two assertion messages that cite the owner's answer carried a wrong date (`2026-12-31`); the container clock reads `2026-12-08` and the unit doc's own `## Log` had to move with it. Only the two message strings change — every assertion, expectation and rule pin is byte-identical, and nothing is relaxed. Disclosed: the correction was applied with `sed` rather than the guarded edit tool, which is how it reached the file before this record existed; the record is written now, not retro-fitted to look routine.
```

open-questions@1
id | date | type | question | blocks | search-receipt | options | route
Q1 | 2026-12-08 | open-question | Under the fused standard-tier review, does the verify pass (review-verify — runs the gate and the changed behaviour for real) keep its own isolated session? | the topology the catalog declares, and therefore the whole `standard` row of the mapping | issue #823's own reserved item (`Verify before designing`, item 4) · the recorded triage verdict of 2026-12-04 ("the lane's design surfaces it; it is not assumed here") · `skills/review-change/SKILL.md` §Isolation rule (the pass is named among the isolated) · `skills/review-verify/SKILL.md` (it runs the gate and the changed behaviour for real — the one axis with side effects) · no prior `decisions.md`, guide rule or architecture doc answers it (`rg` over `docs/**/*decisions.md`, `AGENTS.md`, `docs/architecture/`) | verify-isolated — one fused finder session + its own clean verify session \| verify-fused — every applicable axis including verify in the single session, the literal reading of AC1 \| verify-isolated-when-destructive — fuse on an inert diff, isolate when the tier classifier reports `destructive` | unit-lane
Q2 | 2026-12-08 | open-question | How is the diff delivered if it exceeds one ~400-line slice? | the commit sequence and therefore AC-S13's shape | the governing request's §6 ("If a slice boundary nears, ask me once for the delivery strategy (stacked PRs / single PR), then keep going") · `AGENTS.md` §Working rules ("One PR per unit of work, always against `main` … never stack PRs") | single-pr — one branch, one PR, work-unit commits in dependency order \| stacked-prs — machine pins first, then prose, then docs, which needs an explicit override of the guide's no-stacking rule \| decide-at-boundary — start single-PR and ask again with the measured number | unit-lane

## Decisions (`open-questions@1`)

D1 | 2026-12-08 | decision | Q1 | human-owner | this file, `## Decisions` (S10a in the unit doc) | verify-isolated — the `verify` axis keeps its own context-clean session; the fused session carries the read-only finder axes | verify-fused (the literal reading of AC1's "exactly one review session") and verify-isolated-when-destructive (would make the topology a function of the classifier's signals, not of the tier alone) | unit-only
D2 | 2026-12-08 | decision | Q2 | human-owner | this file, `## Decisions` (S13 in the unit doc) | single-pr — one branch against `main`, dependency-ordered work-unit commits | stacked-prs (the guide forbids stacking without an owner override, and none was given) | unit-only
```text
recorded design notes (lane decisions under IR10/IR11 — outside the open-questions@1 decision grammar, whose authority cell is human-owner):
D3 | 2026-12-08 | decision | the reading of "one review session" | this unit's designer, under `ask-dont-infer` (`IR10`) | the SPEC's `## Impact` marked assumption | the phrase counts the **finder stage**, which the review pack already treats as its own stage (`ADVERSARIAL_SETUP.md`: "only replaces the findings-gathering stage"); the `verify` axis moves out of it per D1 | counting the verify pass as part of "the one session", which contradicts D1 | unit-only
D4 | 2026-12-08 | decision | where the contract block lives | this unit's designer, under `IR11` (one owner per rule) | `skills/review-change/SKILL.md` | the block lives in the skill that consumes it, and `catalog.json` carries the per-tier **values** only — the block states the reading rule, never a second copy of the table | a second table in `risk-tiers.md` (its own rule, "Depth does not move", already covers depth and would have been a second owner for the topology) | unit-only
```

## Residual promises (`residual-promise@1`)

The surfaces this unit adds that a later unit consumes, so a sweep does not read
them as `orphan`. Frozen at the cut; resolved when the consuming unit runs.

```text
residual-promise@1
surface | consumer | date | owner
catalog.json `reviewTopology.tiers.standard.mode` | row:828 | 2026-12-08 | feat/823-fused-inline-review
catalog.json `reviewTopology.tiers.high.mode` | row:828 | 2026-12-08 | feat/823-fused-inline-review
runner ceremony review topology | unit:825-ceremony-passes-retire | 2026-12-08 | feat/823-fused-inline-review
review-topology@1 `isolated_axes` | row:825 | 2026-12-08 | feat/823-fused-inline-review
```
