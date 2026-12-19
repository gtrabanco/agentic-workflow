# decisions — feature/919-ac-discriminated-at

The question ledger is the fenced-free block below — the marker row is its own
header (owner grammar: `template/AGENTS.md` question protocol; the block's
grammar: `skills/orchestration-envelope/references/TURN_CONTRACT.md` §Open
questions). The readable restatement of every row lives in `## Notes`.

open-questions@1
id | date | type | question | blocks | search-receipt | options | route
Q3 | 2026-12-14 | open-question | Ratify the record grammar: `discriminated-at: <red-sha>, restored green at <green-sha>` as one inline annotation on the Evidence row / E line / obligation validator column, absent → the row caps at advisory? | the whole contract's shape freezes on it — every carrier (S5 text, template grammar, check) encodes this one shape | `docs/features/556-engineering-interview/SPEC.md:180,207,208` (the lane's existing sha-citing shape); census greps in sources.md INV-005; `docs/workflow/GATE_INVENTORY.md` row shapes | A: this inline grammar — matches what the lane already writes (556's E-lines), zero new carriers, machine-readable (recommended) \| B: a separate `discrimination.md` file per unit folder — cleaner separation, but the census shows the practice is too thin to keep a second file current \| Decide for me \| Explain the options | design
Q4 | 2026-12-14 | open-question | Does this unit serve the charter's active objective (evolve the workflow from a skills standard into a custom pi runner that applies everything in order)? | the objective-alignment question is the owner's, never inferred (issue #743) | `runner charter state --guide AGENTS.md --slots "Active objective"` (read this run) | A: yes — verification integrity is the objective's ceremony-hardening arm; the discriminated-at rule is exactly the gate-checkable contract class the runner vision consumes (recommended) \| B: no — record the misalignment and the reason \| Decide for me \| Explain the options | design
D4 | 2026-12-14 | decision | Q2 — decide-for-me delegated by the issue's own Shape sentence | human-owner | issue #919 §Shape sentence records the delegation; the answer is recorded in the unit doc's `## Log` (P4) | A — chosen: `scripts/discriminated-at.mjs` + its red-first suite, registered in `docs/workflow/GATE_INVENTORY.md` as a `cli` row (`judgment-needed`); a `runner` subcommand is deferred until the findings census sustains the recurrence (the row's re-trigger: a second E2/E3-shaped false green in the corpus) | B — the runner subcommand now: discarded — it widens the shipped command surface while the corpus evidence is one repo's ad-hoc practice. Promoted to `docs/workflow/GATE_INVENTORY.md` in this unit's P4 | cross-unit
D5 | 2026-12-14 | decision | Q3 | human-owner | ask 504f3f43-7a49-4337-9214-9220a33b009d (owner's browser answer, 2026-12-14) | A — the inline grammar is ratified: `discriminated-at: <red-sha>, restored green at <green-sha>` on the Evidence row / E line / obligation validator column; absent → the row caps at advisory | B — a separate per-unit discrimination file: discarded — the census receipt shows the practice is too thin to keep a second file current. Promoted to `skills/verification-contract/SKILL.md` (§ discriminated-at) in this unit's P2 | cross-unit
D6 | 2026-12-14 | decision | Q4 | human-owner | ask 504f3f43-7a49-4337-9214-9220a33b009d (owner's browser answer, 2026-12-14) | A — the unit serves the active objective (verification integrity is the ceremony-hardening arm the runner vision consumes) | nothing discarded — unopposed | unit-only

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | scripts/discriminated-at.test.mjs | P1 | 2026-12-14 | execute-phase | the red-first suite OB4 names — its commit lands alone, observed failing on the missing module, before the implementation P4 delivers
justification | scripts/discriminated-at.mjs | P4 | 2026-12-14 | execute-phase | the machine check OB4 names — the green commit that follows P1's red suite
```

## Notes (readable restatement — the block above is the ledger)

| id | date | what |
|---|---|---|
| Q1/Q2 | 2026-12-14 | The design pass's two draft questions — merged into Q3 and answered by D4. |
| D1 | 2026-12-14 | The unit runs the standard lane (tier `standard`), from issue #919 as a feature unit — lane authority (`plan-from-issue`). |
| D2 | 2026-12-14 | The two rules land as one unit, one carrier set — owner decision recorded in the issue's Shape section. |
| D3 | 2026-12-14 | The sensor's NEEDS_INPUT names feat/855's interrupted ledger — a foreign branch's state; recorded, never answered here. |
| D4 | 2026-12-14 | The machine check: scripts/ + GATE_INVENTORY `cli` row; runner subcommand deferred (re-trigger recorded). Decide-for-me, design authority. |
| D5 | 2026-12-14 | The owner ratified the inline grammar (ask 504f3f43, 2026-12-14). |
| D6 | 2026-12-14 | The owner confirmed the objective alignment (ask 504f3f43, 2026-12-14). |
| D10 | 2026-12-14 | The red-evidence reader is anchored to a pass/fail phrase: a red claim counts as recorded only when it carries `exit <n>` **and** a `pass`/`fail` count; prose before the comma is never evidence, and `present-with-red` requires a recorded failure. Found by the leg-2 review: the template's own example reported `red-without-failure` because `.` swallowed the sentence and the pass count's `0` matched the green-exit probe. |
| D11 | 2026-12-14 | The check's row scope is the defect the leg-2 review named (a continuation-line `E` body and a backticked evidence cell are invisible to it). **Implemented by relay leg 3** (`52772e3ba` red / `42833f784` green): an `E` entry is read from its bullet to the next bullet, blank line or heading. |

| D12 | 2026-12-14 | Relay leg 3 closed the leg-2 review's four blockers: the E-body scope (D11), the unit doc's own records, D10's pass/fail requirement enforced in the reader, and the AC5/IR11 restatements. The baton's recorded "bulk substitution" (`obligation`→`ln`, `acceptance`→`n`, `discriminated-at`→`n-at`) does not exist: `7650eff66` is the weekly journal aggregation, and `git grep "\bln\b"` matches `ln -sfn` in shell prose. Nothing was rewritten. |
| D13 | 2026-12-14 | The lane-era unit-doc template names the record grammar as prose and carries no literal record, so the repository's own check never classifies the template's example. The **scaffold** mirror keeps its literal `discriminated-at: <red-sha>…` line: its consumers are target projects, whose evidence rows must keep the carrier even when they never run this repository's check — the two mirrors diverge for propagation, never for ownership (the grammar's one owner is `skills/verification-contract/SKILL.md`, which both cite). |
| D14 | 2026-12-14 | PR #961 sets the roadmap row's status cell (through `roadmap rowUpsert`, every other cell preserved) and the units projection follows `runner docs-generate`; `roadmap-settle` reads a unit doc carrying its PR URL and requires the row to read `done`, so the settle and the PR land together. |

## Assumptions

| id | date | assumption | correctable by |
|---|---|---|---|
| A1 | 2026-12-14 | The check's row scores (safety 2, recurrence 2, checkability 3 — `cli`, `judgment-needed`) reflect the observed single-repo class; the graduation rule recomputes them when the census speaks. | the owner, at any later unit that re-touches the inventory row |

## Residual promises

```text
residual-promise@1
surface | consumer | date | owner
```

```text
(none — no scaffold surface ships without its consumer in this unit)
```
