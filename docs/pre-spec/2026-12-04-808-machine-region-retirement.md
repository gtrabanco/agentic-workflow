# Pre-spec — 808 machine-region-retirement

```text
pre-spec@1
id: 2026-12-04-808-machine-region-retirement
request: "A retirement rule for the guide's always-loaded machine region — `normative-surfaces@1` and `rendered-facts@1` rows only ever grow, and nothing can retire a row whose recorded consumer is gone."
shape: feature
elicitor: glm (nan/glm5.3-flash)
implementer: glm (this lane session's family; dispatched execution phases inherit it unless the operator overrides at the hand-off)
same-family: the lane runs on one provider/session; no second family is reachable without an operator-side model override, so one family ran the checklist while dispatched phases inherit it
questions: none — the request names the deliverable (an eligibility predicate + one report-style command + owner-decided removals), the observation type (a sweep-style report command in the restatement-sweep shape) and the non-goals (no second receipt, no new ledger, the existing drift gate is the removal type); the remaining choices (command name, where the predicate lives, which consumers count as live) are design-tier
```

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | The repo owner (plus every session that loads the AGENTS.md guide) observes the change working when a sweep-style report command lists retirement-eligible machine-region rows with consumers-last-touched evidence, and the guide's machine region stops growing rows no reader consumes | request | issue #808 body ("the report is a recommendation, the owner decides each removal"; the guide-growth numbers) |
| non-goals | No second receipt and no new ledger; the removal mechanism is the already-available machine drift gate (no new gate is built); a report row is a recommendation — removal happens per owner decision, never automatically | request | issue #808 body ("no second receipt, no new ledger"; "the owner decides each removal") |
| observation | A sweep-style report command in the classical restatement-sweep shape, listing eligible rows with consumers-last-touched evidence; the concrete command name and its home are decided at design | request | issue #808 body scope item 2 |
| lane-collision | No unit occupies the machine-region report scope today (roadmap row 808 is an unattached `idea`); the two pending fix units nearest the same code touch other surfaces: #817 (review-change persist step) and #819 (fold/obligation ledger derive posture) point at the crate and schema package, so the batch planner orders lanes if they land concurrently | repository | docs/ROADMAP.md:238 (row 808), docs/ROADMAP.md:270 (#817), docs/ROADMAP.md:271 (#819) |
| reversibility | Reversible — the unit adds a report subcommand, its script suite and documentation rows; nothing destructive runs automatically | request | issue #808 body ("the report is a recommendation") owns the safest form; removal stays owner-decided |

No row ended `unknown`, so this file carries no `open-questions@1` block.
