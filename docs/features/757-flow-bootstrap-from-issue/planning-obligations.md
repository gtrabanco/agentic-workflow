# Obligations — 757-flow-bootstrap-from-issue

The unit's obligations ledger (`LEDGERS.md`'s shape, nine columns). Extracted
from the unit doc at P1 (2026-11-30): the relay-obligations reader
(`Packet.mjs obligationsOf`) consumes only the separate-file shape, so the
S/XS embedded ledger moved here — the unit doc keeps the pointer, never a
second copy. A row's `status` marks itself as its phase's validator
reproduces; `n/a` rows carry their evidence cell.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, AC1 | `flow <roadmap-issue>` prints the router's own `/unit-lane --from-issue <n>` as `next:` and stops, exit 0 | implement | P1 | execute-phase | `bun test packages/agentic-workflow/test/flow.test.mjs` — roadmap bootstrap case asserts exit 0 and the router command byte-for-byte | the case's suite run · E10 | verified |
| O2 | S1, AC1 | `flow <fix-issue>` names `--fix` — the fix-index bridge | implement | P1 | execute-phase | same suite, fix bootstrap case | the case's suite run · E15 | verified |
| O3 | S4, AC2 | an untracked number still refuses `unknown unit` (exit 1), no `FLOW` block printed — fail-closed unchanged | implement | P1 | execute-phase | same suite, refusal case (exit 1, no `next:` line) | the case's suite run · E15 (the case has been in the suite since P1's untracked-refusal pin; P3 runs it with the fix case and verifies) | verified |
| O4 | S2, AC6 | the draft entry hands the same router invocation, exactly as printed; no stop semantics invented at bootstrap | implement | P2 | execute-phase | same suite, draft-entry bootstrap case | the case's suite run | verified |
| O5 | S5, AC6 | the pi door renders the bootstrap: a parsed decision dispatches the router's lane command, the refusal surfaces by name | implement | P4 | execute-phase | `bun test packages/pi-agentic-workflow/test/flow-command.test.mjs` — door bootstrap case | the case's suite run · E17 (both bridges, the draft door over the bootstrap, and the refusal-by-name in the same suite run; the live receipt is E18) | verified |
| O6 | S3, AC4 | pi docs present `/flow` and `/draft` first-class (narrative flow order) and `/unit-lane` as the internal conductor | docs | P5 | execute-phase | `bun scripts/local-gate.mjs` exits 0 + the doc re-read | local-gate PASS 21 steps · E19 (budgets re-base) · E20 (the pins live — the negative-capability pin, the sweep, the before/after counts) | verified |
| O7 | S6, AC5 | no second router: the bootstrap reads the router's answer only; `flow.mjs` gains no predicate of its own over the fix index or the roadmap | review | P6 (review pass) | review | `rg -c "fixIndexIssues\|roadmapIssues" packages/agentic-workflow/src/runner/flow.mjs` → 0 after the change; the review R-run reads the diff | no match (exit 1) at `dadddd64752005c38f597f65e8c0724047d1b75b` · E23 (the pin) · R1 (the unit-diff read: the only consult is `resolvePlanFromIssue`, the router's single owner) | verified |
| O8 | AC3 | folder-created resume stays pinned — the existing suite keeps its resume cases green | verification | P6 | execute-phase | `bun scripts/run-root-suite.mjs` exit 0 | root-suite exit 0 · 150 suites all PASS (E21, provider vars shed) · the package suites reproduced at the same HEAD — flow.test 19/0, flow-command 12/0 (E22) | verified |
