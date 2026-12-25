# BRIEF.md — reviewer brief (1053-tla-ts-model-checking-dogfooding)

## Unit
One-off tla-ts model-checking pilot over two bounded models of the crate's stateful surfaces (batch-scheduler; guard decideCommand) — evidence only, never a gate, both exits pre-declared. Issue #1053; blockers #1045/#1042 closed.

## Questions asked and resolved
| Asked | Resolution |
|---|---|
| Q1 — relay legs or inline | relay legs (owner, chat 2026-12-24). Legs: 5 phases + 1 coherence review. |
| guard model scope | decideCommand deny-set + allowlist-bypass invariants (dated assumption D2, correctable); runPathGuard filesystem half stays out |
| batch model scope | bounded lane-claim refinement on extractFileClaims/buildBatchPlan's contract (dated assumption D2) |

## Non-goals (review holds these)
No gate/gate-inventory row, no skill/template/contract changes, no runtime dependency, no CI job / tests formal / annotations / ATTRIBUTION (they are #1070's), no scaling claims. bun.lock byte-identical; diff only adds files.

## Exits
Violation found → triaged as usual ladder evidence; adds nothing → archived as research. Either way the models + note + verdict ship as unit evidence.

## Charter
.agentic-workflow/relays/1053-tla-ts-model-checking-dogfooding/charter.md — finish line: the ACs (ac-hash at triage) all evidenced.
