# planning-obligations.md — fix/1037-guard-relay-packet-writes

One row per normative behaviour, compatibility invariant, affected use case,
and required failure state (shape owned by
`skills/pre-execution-review/references/LEDGERS.md`). Separate-file ledger for
an M-size unit — never both shapes.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | SPEC S1 | a bash direct-write pattern aimed at a packet document triggers the consent-gated refusal naming \`runner relay check <slug>\` | P1/P4 | P1, P4 | lane | \`bun test packages/pi-core/test/relay-bash-guard.test.ts\` | trigger/refusal case output | verified |
| O2 | SPEC S1 | an unrecognized bash command never triggers — no shell parsing beyond the closed pattern set | P1 | P1 | lane | \`bun test packages/pi-core/test/relay-bash-guard.test.ts\` | benign-case outputs | verified |
| O3 | SPEC S2 | the SystemOne verdict is a recorded signal, never authority; unavailability executes fail-open with the reason recorded | P1/P4 | P1, P4 | lane | \`bun test packages/pi-core/test/relay-bash-guard.test.ts\` | degradation-case outputs | verified |
| O4 | SPEC S3 | the settle audit derives undo from the session's own tool record, never a bash re-parse; cost O(guarded files) per settle | P3 | P3 | lane | \`bun test packages/pi-core/test/relay-settle-audit.test.ts\` | attribution case output | verified |
| O5 | SPEC S3/S4 | two outcomes only: permitted+correct-form leaves the write; otherwise finding + undo/retry — never a block | P3 | P3 | lane | \`bun test packages/pi-core/test/relay-settle-audit.test.ts\` | both-outcome case outputs | verified |
| O6 | SPEC S4 | a lane continues past its own audited finding — the session has a lane to be reviewed | P4 | P4 | lane | \`bun test packages/pi-agentic-workflow/test/relay-bash-guard-wiring.test.ts\` | continuity case output | verified |
| O7 | SPEC S5 | the guard asks only in writing: the refusal/finding carries the question, the options and where the answer lands | P4 | P4 | lane | \`bun test packages/pi-agentic-workflow/test/relay-bash-guard-wiring.test.ts\` | consent-refusal + finding-record output | verified |
| O8 | SPEC S6 | L1's suite, vocabulary and wiring stay unedited (IR3); the #606 exclusions never reach the filter | P6 | P6 | lane | \`bun test packages/agentic-workflow/test/relay-packet-check.test.ts\` + \`bun test packages/pi-agentic-workflow/test/relay-complete-guard.test.ts\` | unedited-green run | verified |
| O9 | SPEC S7 | the conduct rule + cycle are documented beside RELAY.md §Receipt boundary in the same PR | P5 | P5 | lane | \`rg\` + \`skill-context\` | doc section + budget pass | verified |
| O10 | SPEC S8 | \`rm -rf /\`, out-of-project and device-sink writes stay outside the relay-packet filter | P1 | P1 | lane | \`bun test packages/pi-core/test/relay-bash-guard.test.ts\` | exclusion-case outputs | verified |
