---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
"audit-pr": minor
"execute-phase": minor
"review-verify": minor
"runner-contract": minor
---

feat(918): the runner's staged verification family

`runner staged-verification plan|run|verify` composes feature 26's frozen `VerificationPlan/Receipt v1` contracts: `plan <NN-slug>` freezes a unit doc's acceptance criteria into a schema-valid plan at `.agentic-workflow/verify/<unit>/plan.json`; `run --stage fast|full` executes the stage and writes a SHA-bound `VerificationReceipt v1` beside it (derived verdict, never proposed); `verify` re-derives freshness through `compareVerificationReceiptToCurrent` and names the reason code. `review-verify`, `audit-pr` and `execute-phase` accept the receipt as evidence, and the charter's `Evidence driver` slot now carries the project-declared intent command beside the capture driver (zero intent commands legal, never inferred).
