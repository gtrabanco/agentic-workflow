---
"@gtrabanco/pi-agentic-workflow": patch
---

docs(review-change): route step 11's persist append through the findings machine (issue #817)

`skills/review-change/references/PERSIST_AND_DECIDE.md` instructed the reviewer to
hand-splice fix-now rows into the fold ledger ("append a row (create the file with
the header row when missing)") with no `runner ceremony findings` citation, so every
hand-written row bypassed the one writer that refuses a `workflow` blocker before any
byte moves (`requireVocabulary`, `requireWorkflowIsReportOnly` — refusal codes
`unknown-vocabulary`, `workflow-cannot-block`, `blocker-cannot-be-advisory`,
`legacy-carrier-readonly`, `carrier-table-missing`).

The persist step now names the one machine write: `runner ceremony findings
read --slug <unit>` for the dedupe probe, then
`runner ceremony findings append --slug <unit> --axis … --severity … --impact …
--class … --route … --target "S<n> · <file>:<line>"` (or `--file`/`--line` for a
location target); a carrier with no findings table is the CLI's own
`carrier-table-missing` refusal — a repair from the carrier's own template, never a
hand-made header. The refusal codes are named at the write point (the codes are the
ceremony `findings` CLI's published set); the owning-stage map and the
`workflow · report-only` carve-out land beside them in the same unit (P2).
