---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/agentic-workflow-schema": minor
"@gtrabanco/pi-agentic-workflow": minor
"runner-contract": minor
---

feat(808): the machine region finally has a retirement exit

The guide's always-loaded machine region (`normative-surfaces@1`,
`rendered-facts@1`) only ever grew — one to four rows per unit, each riding on
every session that loads the guide — because IR6 fires on a *superseded* surface
and a row whose vocabulary lost its last live consumer is never superseded. The
report is that missing exit, and it is a recommendation: the owner decides every
removal, the report writes nothing.

- **`runner machine-region-retirement [--root <dir>] [--json]`** prints the
  `machine-region-retirement@1` block: one typed line per machine-region row of
  both tables, then a tally, a verdict and the `recommendation-only` advisory.
  Exit 0 no eligible row · 1 an eligible row · 2 a refusal.
- **Eligibility is affirmative evidence.** A row is `retirement-eligible` only
  when every published consumer class was counted and every one came back empty;
  `consumer-found` vetoes everything, and `consumer-unreadable`,
  `unresolvable-source`, `vocabulary-unpublished` and `no-schema-export-source`
  are the typed reasons the report declines. A class the tree holds no file for
  is unreadable, never empty — a narrowed run can never recommend a removal it
  has not proven.
- **The vocabulary publishes once** (`packages/agentic-workflow-schema/src/machine-region-retirement.ts`:
  `MACHINE_REGION_VERDICTS`, `MACHINE_REGION_REASONS`, `MACHINE_REGION_CONSUMER_CLASSES`,
  `MACHINE_REGION_REFUSALS` plus the contract triple and membership guards),
  bound into the guide's inventory by three `normative-surfaces@1` rows — the
  same PR as the consumer, per the token-change rule.
- **Removal rides the existing drift gate**, unchanged: the removal's verifier is
  `packages/agentic-workflow-schema/test/normative-drift.test.mjs`, and this unit adds no gate of its own.
- Measured on this repository: 185 rows, `not-eligible 185`, verdict `PASS` —
  the honest state, not a bug: the region's debt so far is zero.

Cross-package: the crate dispatches the service, the schema publishes its
token sets, the pi package carries the skill docs, and `runner-contract` cites
the subcommand row.
