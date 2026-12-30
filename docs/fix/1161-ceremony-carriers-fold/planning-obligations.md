# Planning obligations — 1161 ceremony-carriers-fold

One row per normative behaviour, compatibility invariant, affected use case, and required failure
state. Shape owned by `skills/pre-execution-review/references/LEDGERS.md`:
`obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status`.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| OB1 | issue #1161 AC(a) | re-dispatch over an active dispatched cursor is refused typed, never re-run | P1 | P1 | P1-implementer (relay leg 1) | `packages/agentic-workflow/test/relay-cursor-dispatch.test.ts` fails on absent refusal, passes after | red-first commit sha + green run exit 0 | planned |
| OB2 | issue #1161 AC(b) | journal git-facts resolve on an orphan-`main` clone with no `--base` — degrade to default-branch facts, no crash | P2 | P2 | P2-implementer (relay leg 2) | `packages/agentic-workflow/test/journal-git-base.test.ts` equivalent green-pins it | red-first commit sha + green run exit 0 | planned |
| OB3 | issue #1161 AC(c) | `session-close close` on an already-closed session exits 0, writes no stub fragment | P3 | P3 | P3-implementer (relay leg 3) | `packages/agentic-workflow/test/session-close-idempotency.test.ts` | red-first commit sha + green run exit 0 | planned |
| OB4 | issue #1161 AC(d) | `staged-verification plan` on a spec-by-reference fix unit produces a plan, never exit 2 | P4 | P4 | P4-implementer (relay leg 4) | `packages/agentic-workflow/test/readers-accepted-shapes.test.ts` | red-first commit sha + green run exit 0 | planned |
| OB5 | issue #1161 AC(e) | `relay budget` in a manifest-less workspace prints the advisory naming the seeded default | P4 | P4 | P4-implementer (relay leg 4) | `packages/agentic-workflow/test/readers-accepted-shapes.test.ts` (advisory row) | red-first commit sha + green run exit 0 | planned |
| OB6 | issue #1161 S4 (wrapped receipts) | `relay check` accepts a `Review:` line that the source wrapped | P4 | P4 | P4-implementer | same suite (wrapped-line case) | red-first commit sha | planned |
| OB7 | issue #1161 S4 (fix-index columns) | the fix-index row reader accepts the template's row shape, not only the 3-column standalone shape | P4 | P4 | P4-implementer | same suite (column-widen case) | red-first commit sha | planned |
| OB8 | issue #1161 S1 (reality gate) | a reality-check probe (HEAD/origin divergence) gates slice selection before a leg claims | P1 | P1 | P1 (cursor claim row) | same suite (probe case) | red-first sha | planned |
| OB9 | issue #1161 S5 | a claim row + stale-lease TTL exist in the packet; the checker validates their shape | P5 | P5 | P5-implementer (relay leg 5) | `packages/agentic-workflow/test/relay-checkout-lease.test.ts` | red-first sha | verified |
| OB10 | issue #1161 S2 (subjects) | session-close fragment-subject splice passes this scaffold's own commitlint conventions | P2 | P2 | P2 | journal-git-base suite (subject-case case) | red-first sha | planned |
| OB11 | issue #1161 S2 (headers) | an invalid mechanical journal header is refused-or-replaced; `Summary: x` never ships | P2 | P2 | P2 | journal-git-base suite (header-validity case) | red-first sha | planned |
| OB12 | issue #1161 S2 (dedupe) | a sentence with a hung `Assistant` bot first-line hash dedupes to the same fragment, never duplicated | P3 | P3 | P3 | session-close-idempotency suite | red-first sha | planned |
| OB13 | issue #1161 S3 (stall) | a foreign `index.lock` holder cooperates — close reports `stall: <holder>` instead of racing | P3 | P3 | P3 | session-close-idempotency suite | red-first sha | planned |
| OB14 | issue #1161 S4 (ac-hash) | `ac-hash:` semantics recorded for both acceptance shapes in the schema package | P4 | P4 | P4 | readers-accepted-shapes suite | red-first sha | planned |
| OB15 | issue #1161 S4b (calibration) | `legHandoverEstimateMax` calibrated from the audit's measured rqe corpus, not an arbitrary ceiling | P4 | P4 | P4 | `docs/workflow/SKILL_CONTEXT_BUDGETS.json` diff + suite row | committed fixture row | planned |
| OB16 | issue #1161 S1 (compat) | the bare `Legs: N → M` cursor shape stays readable by the checker | P1 | P1 | P1 | relay-cursor-dispatch suite (dual-shape case) | red-first sha | planned |
| OB17 | root gate | no existing suite regresses on the landing PR; the root suite green at close | P7 | P7 | P7 (close-out) | `node scripts/run-root-suite.ts` | G-row (gate line) | planned |
| OB18 | crate typecheck | `typecheck` stays exit 0 across all slices | all | all | each leg | `bun run --cwd packages/agentic-workflow typecheck` | per-slice leg record | planned |
| OB19 | issue #1161 S4b ceiling | ceilings derive from a measured corpus; the seeded default is recorded, not absconded | P4 | P4 | P4 | README relays.lease calibration note | committed note | planned |
| OB20 | relay-check dual-shape | `relay check` never fails a packet just because the cursor span grew — both shapes return PASS | P1 | P1 | P1 | dual-shape case | red-first sha | planned |
| OB21 | charter fail-closed | every new refusal is typed (closed vocabulary) and prints name + shape + repair | all | all | each leg | each slice's suite | per-slice record | planned |
| OB22 | pi package spawn parity | pi-web session dispatch + subagent transports keep composing leg identity + reference from the baton cursor | P1 | P1 | P1 | `agentic_workflow_dispatch_relay` in-flight check (dispatch receipt carries `cursor`) | in-flight receipt | planned |
| OB23 | crate README | the README's relay docs name the new `Claims:` lease shape before the surface ships | P6 | P6 | P6 (docs, conductor) | `rg -n "lease" README.md` | committed doc row | planned |
| OB24 | pi-web relay panel | pi-relay metadata untouched → the Relays panel keeps rendering our packets during the fold | P1–P6 | all | each leg | visual/read-only panel record (manual row) | recorded manual row | planned |
| OB25 | maintenance window | `docs/generated/**` projection drift-check stays PASS after every doc touch | P6 | P6 | P6 | `docs-generate --check` | G-row at close-out | planned |
| OB26 | fixrow | this unit's ROADMAP fixes-table row stays in sync with the live unit folder | all | all | the conductor | `roadmap-settle --root .` at close | G-row | planned |
| OB27 | doc census | `audit-docs` check 15 (documentation currency) — every newly superseded prose named in slices' diffs is updated in the same PR | P6 | P6 | P6 | audit-docs spot check | review R-row | planned |
| OB28 | crates' own suites don't flip | no pre-existing suite flips from green to red (deterministic-only, or a to-fix suite classed as such) | all | all | each leg | root suite diffs | G-rows | planned |
| OB29 | no unit doc rewrite after close | SPEC's `## Log` stays append-only after every gate; a settled doc never leaves a stale `## Next` | all | all | conductor | lane's own readback | review R-row | planned |
| OB30 | row-owner sweep | `## Findings` starts and ends empty; a folded row moves (publish evidence) to `## Log` | all | all | reviewer | lane's readback | review R-row | planned |

Before the unit ships, every row is `verified` (or an evidenced `n/a`).
