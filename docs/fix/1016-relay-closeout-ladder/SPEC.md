---
type: fix
scope: medium
ac-hash: 5092bcece5f3136b145ca19a520e0f56f1509779e59ab6f7b3cf73c4d21e357d
---

# fix/1016-relay-closeout-ladder

> One-line: a relay packet could reach `State: Complete` with no PR and no
> review receipt because the close-out ladder was never wired into the relay
> seam a leg executes. The relay seeding now names the final duty, the leg
> handover carries it, and the `Complete` transition runs the packet gate and
> refuses a faulting packet with the existing fault vocabulary.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"deepseek-v4-flash"},"reasoning_effort":"high"}
```

```text
retention-declaration@1
path | disposition
TASKS.md | trimmable · legacy carrier
PLAN.md | trimmable
progress.md | trimmable · legacy carrier
ACCEPTANCE.md | trimmable · legacy carrier
testing.md | trimmable
CHECKLIST.md | trimmable
BRIEF.md | trimmable
pr-body.md | trimmable
external-verify.md | trimmable
review-findings.md | trimmable
planning-findings.md | trimmable
SPEC.md | kept
decisions.md | kept
known-issues.md | kept
planning-obligations.md | kept
planning-evidence.md | kept
architecture-notes.md | kept
sources.md | kept
research.md | kept
```

## Issue

`#1016` — tracked issue in the project's forge. The PR closes it via
`Closes #1016`. Applied through the owner's local inline workflow: the §5
planning ledgers are frozen in this folder at cut, no
`review-change`/`audit-pr`/fold cycle runs on this change, and the only
machinery this unit runs is the repository's deterministic gate (owner
instruction, `## Log` L1/L2).

## Specs

The issue's acceptance criteria and expected behaviour, verbatim, one ask each.

**S1 — the relay seeding communicates the final duty.**
> The relay seeding (`relay-next` addendum produced by `unit-route --triage`) communicates the final duty: the leg sequence names the close-out leg (or the coherence-review leg's close-out half) — push, open the PR with `Closes #N` + the unit doc as verification record, post the `/review-change` receipt at the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, and run `runner relay check <unit>` to PASS before writing `State: Complete`. (Exact wording/shape owner-decided at triage; the machine-checkable half is the next bullet.)

**S2 — the Complete transition fails closed.**
> A relay packet that reaches `State: Complete` without a PR+rached receipt fails closed at the moment it happens, not on a later manual audit: the `Complete` transition runs `relay check` (or an equivalent packet gate) and a faulting packet refuses the verdict — the existing fault vocabulary (`a Complete verdict carries no current review receipt`, leg/phase cursor faults) is the receipt surface, no new grammar invented.

**S3 — the close-out routing stays unchanged.**
> `relay closeout`'s `→ Next:` routing on this fault class stays `/review-change` (precondition `none`), unchanged; the fix closes the *execution* gap, not the ladder's contract.

**S4 — the suite gains the coherence-verdict case and the transition check runs.**
> The tests/relay-packet-check.test.mjs suite (the `relay-closeout-grammar` gate) gains the case: a `Complete` packet whose `Review:` line carries a coherence verdict (not a receipt) is refused with the existing fault codes, and a `Complete` transition path (or the documented flow hook that replaces it) runs the check.

**S5 — documentation currency.**
> Documentation currency: `skills/unit-lane/references/RELAY.md` §Receipt boundary and the `relay-next` triage-addendum wording land in the same PR.

**S6 — the finish line of a relay unit.**
> The relay's last leg (the one that flips the baton to `Complete`) ends by running the lane's close-out ladder, and the flow verifies it — the contract's own words: *"that owner is the relay's last leg (or the leg that opens the PR): it ends by running the lane's close-out ladder, and never records 'awaiting owner decision' in place of it."* Concretely the finish line of a relay unit includes: branch pushed, PR opened with `Closes #N` and the unit doc as verification record (`FOLDING.md`), `/review-change` receipt posted and current at the PR head, `Review: receipt current at <40-hex>[ · pr <url>]` in the baton, and `runner relay check <unit>` **PASS** before `State: Complete` is recorded.

## Acceptance criteria

Frozen at the cut; the `ac-hash:` frontmatter line is this section's SHA-256.
One criterion per requirement, each naming the check that proves it.

1. **S1 — the seeding names the final duty.** `bun test packages/agentic-workflow/test/relay-route.test.mjs` exits 0 with the case asserting `unit-route --triage`'s `relay-next:` addendum on a `bootstrap-needed` and a `draft` packet names the close-out final duty: push, open the PR with `Closes #N` and the unit doc as verification record, post the `/review-change` receipt at the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, and run `runner relay check <unit>` to PASS before writing `State: Complete`.
2. **S2 — the Complete transition refuses a faulting packet.** `bun test packages/agentic-workflow/test/relay-packet-check.test.mjs` exits 0 with the case asserting the Complete-transition packet gate runs the same `checkPacket` faults over a proposed `State: Complete` baton: a `Review:` line carrying a coherence verdict is refused with `a Complete verdict carries no current review receipt` (and a malformed cursor with its existing fault), a current receipt passes, and a non-Complete status is never asked; `bun test packages/pi-agentic-workflow/test/relay-complete-guard.test.mjs` exits 0 with the shipped `tool_call` handler blocking the write/edit that would leave `State: Complete` with a fault.
3. **S3 — close-out routing unchanged.** The same `relay-packet-check` suite exits 0 with the pre-existing `CO6`–`CO9` closeout cases unedited: a non-current receipt still prints `→ Next: /review-change <slug>` with `precondition: none`, `/audit-pr` is never named, and a non-Complete baton is still refused.
4. **S4 — the suite pins the coherence-verdict case and the transition path.** The same suite exits 0 with the case for a `Complete` packet whose `Review:` line carries a coherence verdict (not a receipt) refused with the existing fault codes, and with the Complete-transition gate case; the pi suite exits 0 with the shipped-handler case proving the transition runs the check.
5. **S5 — the documentation lands in the same PR.** `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` exits 0 and the same suite's contract check reads `skills/unit-lane/references/RELAY.md` §Receipt boundary for the final duty and the Complete-transition gate, and §Bootstrap for the `relay-next:` addendum's final-duty wording.
6. **S6 — the handover prompt carries the finish line.** `bun test packages/pi-agentic-workflow/test/relay-dispatch-tool.test.mjs` exits 0 with the case asserting the one handover prompt both transports carry names the close-out final duty (push, PR with `Closes #N`, `/review-change` receipt at the PR head, `Review: receipt current at <40-hex>`, `runner relay check <unit>` to PASS before `State: Complete`) while staying pointer-shaped.

## Impact

- `packages/agentic-workflow/src/relay/Packet.mjs` — `checkPacket` accepts an
  optional proposed `statusText` override and returns the `faults` array beside
  its printed block, so the Complete-transition gate reads the exact same fault
  vocabulary the CLI prints; no existing block line, fingerprint or exit code
  changes.
- `packages/agentic-workflow/src/relay/complete.mjs` — **new**, the one owner of
  the Complete-transition packet gate: resolves the unit and packet, runs
  `checkPacket` over the proposed status, returns the faults (empty when the
  state is not `Complete`).
- `packages/agentic-workflow/package.json` and `src/relay/complete.d.mts` — the
  new mapped subpath `./relay/complete` the pi package imports; the closed
  `exports` map and its twin projection stay in parity (`runner.exports.test.mjs`).
- `packages/agentic-workflow/src/runner/unit-route.mjs` — the router's
  `relay-next:` addendum on `bootstrap-needed`/`draft` packets names the final
  duty on both the decided `relays` branch and the `ask` branch; the `never`
  seam stays inline-only, and no route, read-set or fingerprint moves.
- `packages/pi-agentic-workflow/src/extension/relay-dispatch-tool.ts` — the one
  handover prompt both transports carry states the close-out final duty; still
  one composed prompt and pointer-shaped.
- `packages/pi-agentic-workflow/src/guards/relay-complete.ts` — **new**, the
  write-time carrier: derives the post-write `status.md` bytes from a `write`
  or `edit` tool call and refuses one that leaves `State: Complete` while
  `completeTransitionFaults` returns any fault, naming the fault and the repair
  command.
- `packages/pi-agentic-workflow/src/extension/index.ts` — the `tool_call`
  handler invokes the relay-complete guard after path containment and before
  the plan-ledger/protected-path checks; every existing guard's order and
  refusal is untouched.
- `skills/unit-lane/references/RELAY.md` — §Receipt boundary names the final
  duty the seeding/handover carry and the Complete-transition gate; the
  §Bootstrap `relay-next:` wording names the final-duty half.
- `packages/pi-agentic-workflow/README.md` and
  `packages/agentic-workflow/README.md` — the relay guard and the new mapped
  library subpath are documented where the relay seam already lives.
- `.changeset/1016-relay-closeout-ladder.md` — release intent for the two
  packages and `unit-lane`; the fix row already exists pending in
  `docs/ROADMAP.md`, and `docs/generated/**` is re-emitted by `docs-generate`.
- Suites: `packages/agentic-workflow/test/relay-packet-check.test.mjs`,
  `packages/agentic-workflow/test/relay-route.test.mjs`,
  `packages/agentic-workflow/test/runner.exports.test.mjs`,
  `packages/pi-agentic-workflow/test/relay-dispatch-tool.test.mjs`,
  `packages/pi-agentic-workflow/test/relay-complete-guard.test.mjs` (new) and
  `packages/pi-agentic-workflow/test/permission-layer.test.mjs` (guard inventory).

## Surfaces

- `packages/agentic-workflow`
- `packages/pi-agentic-workflow`
- `skills/unit-lane`
- `docs`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `runner relay check` / `checkPacket` | stays the one owner of the complete packet fault set; the new `relay/complete.mjs` gate calls it over the proposed baton instead of re-deriving a fault | P2 |
| `unit-route --triage` (`relayAnswer`) | the `relay-next:` addendum carries the close-out final duty on bootstrap/draft relay branches | P3 |
| `agentic_workflow_dispatch_relay` handover prompt | the one prompt both transports carry names the close-out final duty the last leg owes | P3 |
| pi extension `tool_call` (write/edit) | `relayCompleteGuard` refuses a write/edit that leaves a packet's `status.md` at `State: Complete` with any `relay check` fault | P4 |
| `skills/unit-lane/references/RELAY.md` | §Receipt boundary and the §Bootstrap `relay-next:` paragraph publish the final duty and the transition gate | P5 |
| `@gtrabanco/agentic-workflow/relay/complete` | new mapped library subpath consumed by the pi guard, exported through `package.json` and its `.d.mts` twin | P2 |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| `manual:` the charter names no standing quality list; the review answers each row from the request | every surface | recorded |
| error states (`API posture`: fail closed at every machine boundary) | Complete transition, handover, seeding | the guard refuses the write/edit with the existing fault wording and the repair command; `checkPacket` keeps its fail-closed verdict; no new grammar or fault code is invented |
| observability | pi guard, router | the refusal names the fault and `runner relay check <slug>`, the same receipt surface the CLI prints; no second progress channel, no stdout byte |
| security-by-default | guard, crate gate | reads the packet's own files and the proposed status text, writes nothing, spawns nothing, touches no consent surface; a write outside the packet's `status.md` is never inspected |
| performance | guard, router | one path regex prefilter and one `batonOf` parse per status write; the router's next string is a constant append, no extra IO |
| i18n-and-copy | all | `n/a` — every committed artifact is English (`IR9`) |

## Retirements

Strictly additive — no surface, mode, fault code, flag or grammar is removed.
The added surfaces each carry their consumer in this change: `relay/complete.mjs`
is imported by `src/guards/relay-complete.ts` (which the extension's `tool_call`
handler calls), `relayCompleteGuard` is called by the shipped handler, and the
new export subpath is mapped for that one importer. The computed additive
inventory (`runner residual-classify --inventory --base <rev>`) is recorded in
`## Log`; no surface lands as an orphan.

## Non-goals

- Not a new relay mode, CLI command, fault code or grammar: the existing
  `relay check` fault vocabulary is the receipt surface (S2).
- Not a change to `relay closeout`'s `→ Next:` routing, precondition wording or
  the review-receipt grammar (S3).
- Not a change to the leg count arithmetic (`phases + 1`), the packet format or
  the baton's `Review:` grammar.
- Not a change to pi-relay's own skills: the final duty reaches a leg through
  this repository's seeding and its dispatched handover prompt.
- Not a bash-command parser: a `status.md` edited through the Pi `write`/`edit`
  tools hits the transition gate; shell-based writes remain the permission
  layer's surface (the retired shell write guard's boundary).
- Not a self-review: no `review-change`/`audit-pr`/fold cycle runs on this change.

## Risk tier

Computed, never chosen —
`bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony tier classify --paths <the planned set>`
returned, verbatim:

```text
{
  "contract": "risk-tier-verdict@1",
  "tier": "standard",
  "reason": "4 path(s) carry executable content: packages/agentic-workflow/src/relay/Packet.mjs, packages/agentic-workflow/src/runner/unit-route.mjs, packages/pi-agentic-workflow/src/extension/index.ts, …",
  "reason_kind": "executable-content",
  "task_size": {
    "understood": true,
    "contained_risk": "contained",
    "resumable_from_diff": true,
    "ceremony": "unit-doc",
    "verification": "gates"
  },
  "signals": []
}
```

- **Tier** — `standard` · **Task Size** — `{understood: true, contained_risk: "contained", resumable_from_diff: true, ceremony: "unit-doc", verification: "gates"}`
- **Named high-risk item** — none — not a high-tier unit.

## Future

none

## Future cost

- A relay writer that leaves `State: Complete` through the Pi `write`/`edit`
  seam runs the Complete-transition gate; any second transition surface must
  call `completeTransitionFaults` instead of re-deriving the packet check.
- The final duty wording is owned by `skills/unit-lane/references/RELAY.md`
  §Receipt boundary; future relays that cite it must not edit it per packet.

## Applicable tests

- `bun test packages/agentic-workflow/test/relay-packet-check.test.mjs` — the
  coherence-verdict case, the Complete-transition gate case and the unchanged
  closeout ladder cases.
- `bun test packages/agentic-workflow/test/relay-route.test.mjs` — the
  `relay-next:` final-duty seeding cases.
- `bun test packages/agentic-workflow/test/runner.exports.test.mjs` — the new
  mapped subpath and its twin parity.
- `bun test packages/pi-agentic-workflow/test/relay-dispatch-tool.test.mjs` —
  the handover prompt final duty.
- `bun test packages/pi-agentic-workflow/test/relay-complete-guard.test.mjs` —
  the guard and the shipped `tool_call` wiring.

## Known pre-existing issues

- The issue names a suite under `tests/` while the gate inventory and the
  tree carry the suite at
  `packages/agentic-workflow/test/relay-packet-check.test.mjs` (issue #840 test
  residency). **does-not-affect** this unit: the gate row in
  `docs/workflow/GATE_INVENTORY.md` names the package path, and the case lands
  in that suite.
- Relay legs can still write `status.md` through a shell command outside the Pi
  `write`/`edit` seam, which this guard does not parse. **does-not-affect** the
  asked behaviour: S2 names the `Complete` transition path (the documented flow
  hook), and the close-out ladder/`relay check` remains the detection surface
  for any out-of-band write.

## Tasks

- P1 — RED: land the failing cases for the seeding duty, the handover duty, the Complete-transition packet gate and the pi guard/wiring, plus the new export map, then observe them red (validator: `bun test packages/agentic-workflow/test/relay-packet-check.test.mjs` exits 1 AND `bun test packages/agentic-workflow/test/relay-route.test.mjs` exits 1 AND `bun test packages/agentic-workflow/test/runner.exports.test.mjs` exits 1 AND `bun test packages/pi-agentic-workflow/test/relay-dispatch-tool.test.mjs` exits 1 AND `bun test packages/pi-agentic-workflow/test/relay-complete-guard.test.mjs` exits 1)
  (Implements: S1, S2, S4, S6)
  - Relevant files: packages/agentic-workflow/test/relay-packet-check.test.mjs, packages/agentic-workflow/test/relay-route.test.mjs, packages/agentic-workflow/test/runner.exports.test.mjs, packages/pi-agentic-workflow/test/relay-dispatch-tool.test.mjs, packages/pi-agentic-workflow/test/relay-complete-guard.test.mjs, packages/pi-agentic-workflow/test/permission-layer.test.mjs
- P2 — the crate Complete-transition gate: `checkPacket` status override + returned faults, `relay/complete.mjs`, the mapped `./relay/complete` subpath and its `.d.mts` twin (validator: `bun test packages/agentic-workflow/test/relay-packet-check.test.mjs` exits 0 AND `bun test packages/agentic-workflow/test/runner.exports.test.mjs` exits 0 AND `bun test packages/agentic-workflow/test/relay-packet.test.mjs` exits 0)
  (Implements: S2, S3, S4)
  - Relevant files: packages/agentic-workflow/src/relay/Packet.mjs, packages/agentic-workflow/src/relay/complete.mjs, packages/agentic-workflow/src/relay/complete.d.mts, packages/agentic-workflow/package.json
- P3 — the seeding and the handover prompt name the final duty (validator: `bun test packages/agentic-workflow/test/relay-route.test.mjs` exits 0 AND `bun test packages/pi-agentic-workflow/test/relay-dispatch-tool.test.mjs` exits 0)
  (Implements: S1, S6)
  - Relevant files: packages/agentic-workflow/src/runner/unit-route.mjs, packages/pi-agentic-workflow/src/extension/relay-dispatch-tool.ts
- P4 — the pi Complete-transition guard and its shipped `tool_call` wiring (validator: `bun test packages/pi-agentic-workflow/test/relay-complete-guard.test.mjs` exits 0 AND `bun run --cwd packages/pi-agentic-workflow test` exits 0)
  (Implements: S2, S4)
  - Relevant files: packages/pi-agentic-workflow/src/guards/relay-complete.ts, packages/pi-agentic-workflow/src/guards/plan-ledger.ts, packages/pi-agentic-workflow/src/extension/index.ts
- P5 — the contract and READMEs carry the final duty and the transition gate in the same PR (validator: `bun test packages/agentic-workflow/test/relay-packet-check.test.mjs` exits 0 with the contract case AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` exits 0 AND `bun scripts/skill-lint.mjs` exits 0)
  (Implements: S5)
  - Relevant files: skills/unit-lane/references/RELAY.md, packages/agentic-workflow/README.md, packages/pi-agentic-workflow/README.md
- P6 — the release intent and state surfaces ship: changeset, journal fragment, generated projection, roadmap check (validator: `bun scripts/lint-changeset.mjs .changeset/1016-relay-closeout-ladder.md` exits 0 AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0 AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap check docs/fix/1016-relay-closeout-ladder/SPEC.md` exits 0 AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs journal aggregate --check` exits 0)
  (Implements: S1, S2, S3, S4, S5, S6)
  - Relevant files: .changeset/1016-relay-closeout-ladder.md, .agentic-workflow/journal/, docs/generated/, docs/ROADMAP.md
- P7 — verification: the differential against the base commit and the full deterministic gate (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S2, S3, S4, S5, S6)
  - Relevant files: scripts/local-gate.mjs

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

### Planning evidence

The M-unit ledger lives beside this document in
[`planning-evidence.md`](planning-evidence.md) — the embedded form is not used.

### Obligations

The M-unit ledger lives beside this document in
[`planning-obligations.md`](planning-obligations.md) — the embedded form is not
used.

## Triaged steps

> Pasted from `runner unit-route --triage 1016-relay-closeout-ladder` after this
> unit doc existed; the machine's block is authoritative.

```text
TRIAGE — 1016-relay-closeout-ladder (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/1016-relay-closeout-ladder
relay-seam: ask (relay.seam; absent = relays) — the question stays open
relay-next: create .agentic-workflow/relays/1016-relay-closeout-ladder/ (charter → docs/fix/1016-relay-closeout-ladder/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 1016-relay-closeout-ladder P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/1016-relay-closeout-ladder/status.md then agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/1016-relay-closeout-ladder", leg: "1") as the final action · legs: 8 = 7 phases + 1 coherence review
```

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only; kinds are the closed set in `log-kind@1`.

- **L1** — 2026-12-17, the issue, verbatim: `ISSUE: relay completes without PR or review receipt — the close-out ladder is never run at the Complete transition` (body and triage comment read from the forge; the full text is the unit's authority).
- **L2** — 2026-12-17, the owner's instruction, verbatim: "Apply to this repository: issue #1016" and "Create the PR when finish the implementation".
- **P1** — 2026-12-17, the unit cut with its planning evidence, 12 obligations, six acceptance criteria, the pasted triage block and the computed `standard` risk tier; RED tests landed alone at `c8da44711`.
- **E1** — 2026-12-17, the RED run in the foreground: `bun test packages/agentic-workflow/test/relay-packet-check.test.mjs` · exit 1 · 53 pass / 1 fail (`CO15` — `../src/relay/complete.mjs` missing); `bun test packages/agentic-workflow/test/relay-route.test.mjs` · exit 1 · 29 pass / 3 fail (two seeding cases + the RELAY.md contract case); `bun test packages/agentic-workflow/test/runner.exports.test.mjs` · exit 1 · 4 pass / 4 fail (the new `./relay/complete` map/twin); `bun test packages/pi-agentic-workflow/test/relay-dispatch-tool.test.mjs packages/pi-agentic-workflow/test/relay-complete-guard.test.mjs` · exit 1 · 20 pass / 2 fail / 1 error (`O8c` + missing guard module).
- **P2** — 2026-12-17, the crate Complete-transition gate landed at `53d2a04ad`: `checkPacket` accepts the proposed status text and returns its faults, `relay/complete.mjs` exports `completeTransitionFaults`, and the `./relay/complete` subpath maps with its `.d.mts` twin.
- **E2** — 2026-12-17, the crate gate validators in the foreground: `bun test packages/agentic-workflow/test/relay-packet-check.test.mjs` · exit 0 · 54 pass / 0 fail (CO1b coherence verdict refused with the existing fault; CO15 transition gate over a proposed baton); `bun test packages/agentic-workflow/test/runner.exports.test.mjs` · exit 0 · 8 pass / 0 fail; `bun test packages/agentic-workflow/test/relay-packet.test.mjs` · exit 0 · 25 pass / 0 fail.
- **P3** — 2026-12-17, the seeding and handover surfaces landed at `3e750c942`: `unit-route --triage` names the close-out final duty on bootstrap/draft relay branches, and `agentic_workflow_dispatch_relay`'s one handover prompt carries it.
- **E3** — 2026-12-17, the seeding and handover validators in the foreground: `bun test packages/agentic-workflow/test/relay-route.test.mjs` · exit 0 · 32 pass / 0 fail (pre-existing cases unchanged, issue #1016 seeding cases green); `bun test packages/pi-agentic-workflow/test/relay-dispatch-tool.test.mjs` · exit 0 · 21 pass / 0 fail (O8c and pre-existing O8 green).
- **P4** — 2026-12-17, the pi guard landed at `bc8c5774a`: `relayCompleteGuard` derives the post-write `status.md`, runs `completeTransitionFaults` and the shipped `tool_call` handler refuses a faulting `State: Complete`.
- **E4** — 2026-12-17, the pi guard validators in the foreground: `bun test packages/pi-agentic-workflow/test/relay-complete-guard.test.mjs` · exit 0 · 6 pass / 0 fail (guard G1-G5 + shipped handler G6); `bun test packages/pi-agentic-workflow/test/permission-layer.test.mjs packages/pi-agentic-workflow/test/plan-ledger-guard.test.mjs packages/pi-agentic-workflow/test/path-protection.test.mjs packages/pi-agentic-workflow/test/relay-dispatch-seam.test.mjs packages/pi-agentic-workflow/test/receipt-guard.test.mjs` · exit 0 · 79 pass / 0 fail.
- **P5** — 2026-12-17, the contract and READMEs landed at `e153f48e7`: `RELAY.md` §Receipt boundary and §Bootstrap publish the final duty and the Complete-transition gate; both package READMEs document the guard and mapped subpath.
- **E5** — 2026-12-17, the contract/docs validators in the foreground: `bun test packages/agentic-workflow/test/relay-route.test.mjs` · exit 0 · 32 pass / 0 fail (contract case green); `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` · exit 0 · `PASS context budgets: 39 skills`; `skill-context --documents` · exit 0 · `PASS context documents: 9 budgeted documents`; `bun scripts/skill-lint.mjs` · exit 0 · `0 finding(s)`, `verdict: PASS`.
- **P6** — 2026-12-17, release intent and state surfaces landed at `ba91449f1`: the changeset `.changeset/1016-relay-closeout-ladder.md`, the regenerated `docs/generated/units.md` and the journal fragment written through `runner journal write`.
- **E6** — 2026-12-17, the state validators in the foreground: `bun scripts/lint-changeset.mjs .changeset/1016-relay-closeout-ladder.md` · exit 0 · `ok`; `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` · exit 0 · `3 checked · 0 missing · 0 stale · 0 orphaned`, `verdict: PASS`; `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap check docs/fix/1016-relay-closeout-ladder/SPEC.md` · exit 0 · `verdict: PASS`, `violations: 0`; `bun packages/agentic-workflow/bin/agentic-workflow.mjs journal aggregate --check` · exit 0 · `{"ok":true,"checked":58,...}`.
- **E7** — 2026-12-17, the package suites in the foreground: `bun run --cwd packages/agentic-workflow test` · exit 0 · every suite PASS; `bun run --cwd packages/pi-agentic-workflow test` · exit 0 · 1387 pass / 0 fail across 113 files.
- **E8** — 2026-12-17, the base-vs-change differential (`git archive 9a4bc4549` in `mktemp -d`, the fixture corpus copied beside it, both run under `bun`): `relay check`, `relay budget` and `relay closeout` are byte-identical and exit-equal; `unit-route --triage` differs by the `relay-next:` addendum's final duty alone.
- **G1** — 2026-12-17, `HEAD 5578f3dbbe063b3624b20cf98de39553bfa38210`, the repository's deterministic gate in the foreground: `bun scripts/local-gate.mjs --jobs 1` · exit 0 · `local-gate: PASS — 23 step(s) in 646s` (the wall advisory names the box's slow suites; all 23 steps green). The earlier `--jobs 4` / `--jobs 2` runs timed out `tests/corpus-delta-check.test.mjs`'s real-tree case at its 90s per-test bound under pool load; the same suite is 43 pass / 0 fail standalone in 70.9s, and the jobs-1 gate measured it at 44.8s — load, not this change.
- **V1** — 2026-12-17, `HEAD c8c331e693cf0ba84b1e10987987ed7bca3bf700`, the external verification run (base `9a4bc4549bf7ccb45d320b71443f2ce0f8d2cc3d`): the full receipt is `external-verify.md` beside this doc — verdict `VERIFIED`, blockers 0, advisories 0, sibling sweep clean, S1–S6 resolved, obligations O1–O12 verified, spot check matched. Known rows: the SPEC's recorded pre-existing issues (shell-write boundary, #840 residency) and the gate wall advisory (G1).

## Next

Branch pushed and PR opened closing #1016; the owner is the external verifier.

## References

- Issue [#1016](https://github.com/gtrabanco/agentic-workflow/issues/1016) — the failure report and its three-layer root cause.
- Issue [#680](https://github.com/gtrabanco/agentic-workflow/issues/680) — the receipt boundary and the `relay closeout` ladder this unit wires into the `Complete` transition (`docs/fix/680-relay-closeout-receipt-orphan/SPEC.md`).
- Issue [#863](https://github.com/gtrabanco/agentic-workflow/issues/863) — the relay dispatch seam this unit extends with the close-out duty (`docs/fix/863-relay-leg-dispatch-reference/SPEC.md`).
- [`skills/unit-lane/references/RELAY.md`](../../../skills/unit-lane/references/RELAY.md) §Receipt boundary and §Bootstrap.

## Branch

`fix/1016-relay-closeout-ladder`

## Depends on

none — #680 and #863 are merged.

## Regression scope

| Scenario | What must not break | Verifying check |
|---|---|---|
| `relay check` on an accepted/Active packet | the printed block, fingerprint, fault vocabulary and exit codes | `bun test packages/agentic-workflow/test/relay-packet-check.test.mjs` exits 0 with every pre-existing case unchanged |
| `relay closeout` on a non-current receipt | `→ Next: /review-change <slug>` and `precondition: none` unchanged | the same suite's pre-existing `CO6`–`CO9` cases exit 0 |
| `unit-route --triage` machine block | route, `next:`, rows, read-set and fingerprint byte-identical; only the `relay-next:` addendum grows | `bun test packages/agentic-workflow/test/relay-route.test.mjs` exits 0 with the pre-existing cases unchanged |
| the one dispatch handover prompt | still pointer-shaped (≤12 lines), identical on both transports | `bun test packages/pi-agentic-workflow/test/relay-dispatch-tool.test.mjs` exits 0 with `O8` and the new `O8c` case |
| pi extension's existing guards | path protection, plan-ledger guard, dispatch seam and receipt guard verdicts/order untouched | `bun test packages/pi-agentic-workflow/test/path-protection.test.mjs packages/pi-agentic-workflow/test/plan-ledger-guard.test.mjs packages/pi-agentic-workflow/test/relay-dispatch-seam.test.mjs packages/pi-agentic-workflow/test/receipt-guard.test.mjs` exits 0 |
| library exports map | the closed map and twin parity stay green with only the declared `./relay/complete` entry added | `bun test packages/agentic-workflow/test/runner.exports.test.mjs` exits 0 |
