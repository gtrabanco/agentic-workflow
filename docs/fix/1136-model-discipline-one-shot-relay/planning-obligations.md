# Obligations

Shape owner: `skills/pre-execution-review/references/LEDGERS.md` — `obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status`.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 | the one-shot route's prose never reads "no review at all": it states plan/implement/review remain and the review runs on a distinct model at the author's tier or stronger | P1 | P1 | triage-issue reference owner | `bun test tests/triage-rescope.test.ts` exit 0 | the pinned sentences in the suite | verified |
| O2 | S2 | the general two-model floor has one home (ORCHESTRATE) and every other surface cites it | P1 | P1 | unit-lane reference owner | `bun test tests/model-discipline-docs.test.ts` exit 0 | the cite-grep in the suite (each surface names ORCHESTRATE) | verified |
| O3 | S3 | the relay inline/degraded hand-off and seam values state the floor for the review step | P1 | P1 | RELAY.md owner | `bun test tests/model-discipline-docs.test.ts` exit 0 | the pinned RELAY sentences | verified |
| O4 | S2/S3 | the crate prints the `+ model-discipline:` advisory when both leg kinds resolve one model; advisory only, exit 0 | P2 | P2 | relay Packet/dispatch owner | `bun test packages/agentic-workflow/test/relay-config-text.test.ts` exit 0 | the red-first case's observed output | verified |
| O5 | S1 | the one-shot record's dated closing comment names both models and the review's verdict beside the gate receipt | P1 | P1 | triage-issue reference owner | `bun test tests/triage-rescope.test.ts` exit 0 | the pinned record sentences | verified |
| O6 | D5 | a same-model review is labelled `same-model` with the owner exception recorded, never silent | P1 | P1 | POLICY.md owner | `bun test tests/model-discipline-docs.test.ts` exit 0 | the pinned D5 sentences | verified |
| O7 | docs-currency | every doc restating the one-shot route reads the corrected one; budgets re-pinned | P3 | P3 | docs owner | `bun scripts/local-gate.ts` exit 0 | the gate's PASS | verified |
| O7 | docs-currency | every doc restating the one-shot route reads the corrected one; budgets re-pinned | P3 | P3 | docs owner | `bun scripts/local-gate.ts` exit 0 | the gate's PASS | planned |
