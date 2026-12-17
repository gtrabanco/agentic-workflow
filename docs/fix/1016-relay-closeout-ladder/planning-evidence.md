# 1016 — relay closeout ladder · planning evidence

One row per Engineering claim the change rests on, in the ledger's closed column
order (`skills/pre-execution-review/references/LEDGERS.md`). Every source below
was read in this session at the cut head `9a4bc4549` (branch
`fix/1016-relay-closeout-ladder`); a claim carried from training is never
`confirmed`, and an unsampled assumption is `unknown` with an owner.

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | measured-run | The frozen failure reproduces at the cut head: a `Complete` baton whose `Review:` line carries the coherence verdict (`attempted 2 of at most 3 — **APPROVED** at <sha>`) is refused by `relay check` with the existing fault `a Complete verdict carries no current review receipt`, exit 1 — the detection exists, the transition path never runs it | throwaway copy of `packages/agentic-workflow/test/fixtures/relay-packet/` in `/tmp/relay1016.*`: `RELAY_PACKET_REPO=<tree> bun packages/agentic-workflow/bin/agentic-workflow.mjs relay check 20-relay-unit` → `verdict: FAIL`, `faults: status.md: a Complete verdict carries no current review receipt (got \`attempted 2 of at most 3 — **APPROVED** at …\`)`, `EXIT=1` | measured 2026-12-17 (this session) | O3, O4; S2, S4 |
| PE-002 | measured-run | The seeding gap reproduces at the cut head: the `relay-next:` addendum produced by `unit-route --triage 20-relay-unit` ends at `legs: 3 = 2 phases + 1 coherence review` and names no push, PR, receipt or `relay check` duty | throwaway `scripts/fixtures/relay-route` copy in `/tmp/ur1016.*`: `PI_WEB_SESSION=1 UNIT_ROUTE_REPO=<tree> bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-route --triage 20-relay-unit` → the `relay-next:` line carries `legs: 3 = 2 phases + 1 coherence review` with no close-out duty | measured 2026-12-17 (this session) | O1; S1 |
| PE-003 | committed-source | `receiptBoundaryFault` refuses any `Complete` baton whose `Review:` state is not `current` and returns the existing fault wording; `checkPacket` is the one owner of the printed block and fault list, shared by both CLI entry points | `packages/agentic-workflow/src/relay/Packet.mjs:203-215,325-410`; `packages/agentic-workflow/bin/agentic-workflow.mjs` relay dispatch; `packages/agentic-workflow/test/relay-packet-check.test.mjs` CO1–CO12 | read 2026-12-17 (this session) | O3, O5; S2, S3, S4 |
| PE-004 | committed-source | The `relay-closeout@1` ladder and its `→ Next:` routing already exist (`closeoutPacket` / `closeoutNext`): a non-current receipt routes to `/review-change <slug>` with `precondition: none`; a current receipt with the PR url routes to `/audit-pr <url>` | `packages/agentic-workflow/src/relay/Packet.mjs:576-634`; `skills/unit-lane/references/RELAY.md` §Receipt boundary; `docs/fix/680-relay-closeout-receipt-orphan/SPEC.md` | read 2026-12-17 (this session) | O5; S3, S5 |
| PE-005 | committed-source | The relay seeding is `relayAnswer`/`relayLines` in `unit-route.mjs`: `bootstrap-needed` and `draft` print `relay-next:` for the decided `relays` branch and the `ask` branch; the `never` seam runs inline and seeds no relay leg | `packages/agentic-workflow/src/runner/unit-route.mjs:626-732`; `packages/agentic-workflow/test/relay-route.test.mjs` existing bootstrap/draft/seam cases | read 2026-12-17 (this session) | O1, O7; S1 |
| PE-006 | committed-source | The workflow's own dispatch tool composes one pointer-shaped handover prompt both transports carry verbatim (≤12 lines asserted by `O8`); the prompt currently stops at "Make progress and the record durable" and names no close-out duty | `packages/pi-agentic-workflow/src/extension/relay-dispatch-tool.ts:181-190,322`; `packages/pi-agentic-workflow/test/relay-dispatch-tool.test.mjs` `O8` | read 2026-12-17 (this session) | O2; S1, S6 |
| PE-007 | committed-source | The pi extension's `tool_call` handler is the one write seam: it fires before `write`/`edit` executes, computes the target path, and already runs the plan-ledger guard on `SPEC.md` writes using a post-write-text derivation (`planLedgerGuard` with `postWriteText`) | `packages/pi-agentic-workflow/src/extension/index.ts:781-975`; `packages/pi-agentic-workflow/src/guards/plan-ledger.ts` | read 2026-12-17 (this session) | O4, O8; S2, S4 |
| PE-008 | committed-source | The crate publishes a closed `exports` map whose key set and `.d.mts` twin names are pinned by `runner.exports.test.mjs`; adding a library subpath is a visible map + twin + suite edit | `packages/agentic-workflow/package.json` exports; `packages/agentic-workflow/test/runner.exports.test.mjs` EXP-1–EXP-4 | read 2026-12-17 (this session) | O3, O11; S2 |
| PE-009 | committed-source | `permission-layer.test.mjs` pins the exhaustive `src/guards/` filename list, so a new guard module is a visible suite edit there; the guard ordering in `index.ts` is path containment → plan ledger → protected paths | `packages/pi-agentic-workflow/test/permission-layer.test.mjs:26-32`; `packages/pi-agentic-workflow/src/extension/index.ts:869-975` | read 2026-12-17 (this session) | O4, O11; S2 |
| PE-010 | committed-source | The crate and pi package share one train version and a changeset declares release intent; `docs/generated/**` and the roadmap/fix row are read by the deterministic gate | `docs/workflow/PACKAGES.md`; `scripts/lint-changeset.mjs`; `scripts/local-gate.mjs` `docs-generated-projection` and `roadmap` steps | read 2026-12-17 (this session) | O10, O12; S5 |
| PE-011 | committed-source | `skills/unit-lane/references/RELAY.md` is the contract owner for the receipt boundary and the %Bootstrap class `%4@%0` seeding wording; `skill-context` and `skill-lint` gate the skill surfaces | `skills/unit-lane/references/RELAY.md` §Receipt boundary and §Bootstrap; `packages/agentic-workflow/bin/agentic-workflow.mjs skill-context`; `scripts/skill-lint.mjs` | read 2026-12-17 (this session) | O6, O9; S5 |
| PE-012 | unknown — owner: this session | Whether a relay leg ever writes `status.md` through a non-Pi shell command in a live host cannot be sampled offline; the write-time guard covers the Pi `write`/`edit` seam, and the offline `relay check` remains the detection surface for any out-of-band write | none sampled — recorded as `unknown`, never cited as evidence | n/a — recorded as `unknown` | O4; `## Non-goals` |

## Design decisions

**D1 — the transition gate reuses `checkPacket`'s fault set.** A new
`relay/complete.mjs` runs `checkPacket` over the proposed `status.md` text (the
`statusText` override) and returns its `faults`; it invents no fault code and no
new grammar. The pi guard blocks the `write`/`edit` that would leave
`State: Complete` while any fault remains.

**D2 — the seeding names the coherence-review leg's close-out half.** Leg count
stays `phases + 1` (the catalog's arithmetic); the final duty is appended to the
existing `relay-next:` addendum, naming the coherence-review leg's close-out
half so the sequence still reads `N = P phases + 1 coherence review`.

**D3 — the handover prompt carries the same duty once.** The one composed prompt
both transports carry gains one line with the finish line; it stays under the
12-line pointer-shaped bound.

**D4 — the guard reads the write, not the filesystem after it.** The guard
derives the post-write text from `write.content` or the ordered `edit`
replacements (the `postWriteText` owner shared with the plan-ledger guard); an
edit that cannot apply is left to the edit tool, never refused by prediction.

**D5 — the contract documents the final duty and the gate in one owner.**
`skills/unit-lane/references/RELAY.md` §Receipt boundary names the final duty
and the Complete-transition gate; this unit's seeding/handover/guard cite it,
never restate a second rule.
