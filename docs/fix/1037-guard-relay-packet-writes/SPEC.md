---
type: fix
scope: medium
roadmap_summary: Issue [#1037](https://github.com/gtrabanco/agentic-workflow/issues/1037) (M, owner-approved verdict cycle 2026-12-17): extend the #1016 Complete-transition protection to the bash channel as a three-layer cycle — L2 closed-pattern pre-filter on bash `tool_call` (guarded paths + direct-write patterns, consent-gated refusal, no general bash parsing), SystemOne judgment (#444 `signal run`) when available with fail-open-on-unavailable, and an L3 close-out sha audit at the settle boundary with derived undo/retry — so a relay packet's documents cannot reach a state a legitimate writer would refuse regardless of the tool used.
ac-hash: 48592c940c3ec2ae0111584745b5bc4c9a14fa34dd43217dbfb7e6f8f08b0245
---

# fix/1037-guard-relay-packet-writes

> One-line: a bash command can mutate a relay packet's documents around the
> write/edit Complete-transition guard; the packet protection becomes a
> three-layer cycle — closed-pattern bash pre-filter, optional SystemOne
> judgment, close-out sha audit — so the packet cannot reach a state a
> legitimate writer would refuse, whatever tool wrote it.

<!-- The fenced block below is the document provenance stamp. Its optional line
     after `grammars:` is the thinking-provenance placeholder: the lane replaces
     it with the host's own stamp when the unit doc is drafted (omit any key the
     host did not report — an absent key degrades like an unset frontmatter
     key). The field set and its shape are owned by
     `packages/agentic-workflow-schema/src/doc-provenance.ts` (`doc-provenance@1`);
     cite that owner, never restate the shape here. -->

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"glm-5.3-flash","version":"unlimited:z.ai/glm-5.3-flash"},"reasoning_effort":"high"}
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
research.md | kept
```

## Issue

`#1037` — tracked issue in the project's forge, label `bug`. The PR closes it
via `Closes #1037`. Direct continue of PR #1034 (the L1 write/edit carrier,
delivered and VERIFIED 2026-12-17) and of fix #1016 (the Complete-transition
packet gate it rides). The verdict cycle, the layer table, the constraints and
the surfaces are the issue body's own — the owner approved that cycle on
2026-12-17 — and this unit implements it, never re-derives it.

## Specs

The issue's own words, verbatim, one requirement per distinct ask.

**S1 — L2: the deterministic pre-filter exists and fires only on its closed trigger set.**
> `tool_call` on bash, firing only on **guarded paths** (relay packet:
> `status.md` first; charter/log candidate rows at lane) and only on
> **direct-write patterns** (`sed -i`, `>`, `>>`, `tee`, `truncate`, `cp` to
> the path). Unrecognized commands never trigger — no shell parsing beyond
> this closed pattern set. On trigger: consent-gated refusal naming the
> repair (`runner relay check <slug>`), never a mute block.

**S2 — SystemOne judgment: asked if and only if available; never authority.**
> #444's guard-adjudication consumer: for what the deterministic layer passes
> or cannot classify, ask the decision substrate whether the imminent
> execution is a permitted flow use. Verdict is a recorded signal, never
> authority. If unavailable for any reason (not configured, out of credits,
> timeout): **execute** — fail-open with the unavailability reason recorded,
> never fail-closed silent.

**S3 — L3: the close-out sha audit runs at the settle boundary over guarded paths.**
> sha before vs sha after over the guarded paths; if changed, keep
> evaluating: determine whether the write used the **correct form** (a
> legitimate writer / the surface's owning writer). Two outcomes: permitted +
> correct form → leave it written; otherwise → **Undo and retry through the
> correct form**. Finding + undo/retry, never a block; the net for what L2
> did not recognize. Cost is per-settle over ~guarded files only (O(100)
> hashes), never per-tool-call. Undo derived from the session's own record
> (the accumulator already sees every `tool_execution_end`), not from a
> re-parse of bash.

**S4 — L3 runs and the session has a lane to be reviewed.**
> the lane runs until the error, fix, confirm it's fine and continue with the
> lane, such a way the session has a lane to be reviewed.

**S5 — conduct rule: the guard keeps working, and asks only in writing.**
> A guard keeps doing its job whenever it can; it asks the user only when it
> can no longer continue and needs a decision. When it must ask, it **writes
> the question down first** — where it will ask and what the question is, with
> all context and the options — so an answer can arrive **asynchronously
> without the work stopping**.

**S6 — the trigger set's exclusions stay the #606 set; the pattern set is a documented closed vocabulary.**
> The #606 lesson binds L2's trigger set: device sinks, session files, embeds
> and out-of-project paths never reach the filter (the
> `path-protection-records@1` allowlist already encodes the exclusions). No
> assertion or existing test is weakened (IR3); L2's pattern set is a closed,
> documented vocabulary — growing it is an owner decision recorded in the
> vocabulary's owner doc, never a code-only edit.

**S7 — the cycle is documented beside the receipt boundary.**
> `skills/unit-lane/references/RELAY.md` (the conduct rule and the cycle
> documented beside the §Receipt boundary).

**S8 — scope boundaries stay the host's.**
> The scope is deliberately narrow: `rm -rf /` and out-of-project writes stay
> the host permission layer's territory. This issue owns one invariant only —
> a relay packet's documents cannot reach the state a legitimate writer would
> refuse, regardless of the tool used.

## Acceptance criteria

Frozen at the cut; the `ac-hash:` frontmatter line is this section's SHA-256.
One criterion per requirement, each naming the check that proves it.

1. **S1 — the L2 pre-filter fires only on its closed trigger set.**
   `bun test packages/pi-core/test/relay-bash-guard.test.ts` exits 0 with the
   red-first case set: a `sed -i` whose target resolves to a relay packet's
   `status.md` triggers with the consent-gated refusal naming
   `runner relay check <slug>` and the fault; `>`, `>>`, `tee`, `truncate` and
   `cp` to packet paths trigger in class; `grep`, `cat`, `ls`, `git status` and
   `rg` on a packet path never trigger — unrecognized commands never trigger.
2. **S2 — the SystemOne question is asked only when configured, degrades
   fail-open, and is never authority.**
   The same suite exits 0 with the cases: no provider configured → the
   execution proceeds and the recorded unavailability reason is `unconfigured`
   (fail-open, never silent); consumer `on` + a provider → the verdict is
   recorded as a signal and the execution proceeds regardless of the verdict;
   consumer `off`/`shadow` → no endpoint is called.
3. **S3 — the L3 auditor proves the two outcomes at settle.**
   `bun test packages/pi-core/test/relay-settle-audit.test.ts` exits 0 with the
   red-first case set: sha before vs after over the guarded packet documents —
   unchanged → no finding; changed with the write attributed to the registered
   write/edit path (derived from the session's own accumulator, never a bash
   re-parse) → permitted, left written; changed with no legitimate writer →
   finding + undo/retry evidence, never a block; the auditor hashes only the
   packet documents (O(guarded files) per settle, never per tool call).
4. **S3 — the accumulator attributes bash writes without re-parsing bash.**
   The same suite exits 0: a packet-changing bash call is attributed from the
   recorded `tool_execution_end` record, never by reading its command text.
5. **S4 — the wiring holds the lane across an L3 finding.**
   `bun test packages/pi-agentic-workflow/test/relay-bash-guard-wiring.test.ts`
   exits 0 with the red-first case set: through an `agent_before_settle`
   sequence — a bash call that faults a packet document, then the finding
   written, then a continuation request — the run continues under the lane plan
   with the finding on record (the session has a lane to be reviewed), never a
   mute pass and never a stop; a clean settle says nothing about the audit.
6. **S5 — the conduct rule is honoured where the guard must ask.**
   The wiring suite exits 0: the L2 consent refusal blocks the call naming the
   repair command (never a mute block), and the finding record carries the
   question, its options and where the answer lands, so an answer can arrive
   asynchronously without the work stopping.
7. **S6 — no existing assertion weakened; the #606 exclusions hold.**
   `bun test packages/agentic-workflow/test/relay-packet-check.test.ts` and
   `bun test packages/pi-agentic-workflow/test/relay-complete-guard.test.ts`
   exit 0 unedited (IR3: L1's vocabulary, block behaviour and order untouched);
   the L2 suite's device-sink (`2>/dev/null`) and out-of-root cases prove those
   targets never reach the filter.
8. **S7 — the documentation lands in the same PR.**
   `bun packages/agentic-workflow/bin/agentic-workflow.ts skill-context`
   exits 0 within budget, and `skills/unit-lane/references/RELAY.md` carries
   the conduct rule and the cycle beside §Receipt boundary.
9. **S8 — the scope boundary holds.** The L2 suite exits 0 with the cases: a
   destructive command on a non-packet path and an embedded/out-of-project
   write never trigger the relay-packet filter (the host permission layer owns
   those).
10. **Receipts and the cheap path.** The wiring suite exits 0: a non-packet
    bash command (`echo hi`) pays no filter and no audit; the L1
    write/edit guard still runs before L2 on every call (order unchanged);
    `bun test packages/pi-agentic-workflow/test/relay-dispatch-tool.test.ts`
    exits 0 unedited (the handover prompt stays pointer-shaped).

## Impact

- `packages/pi-core/src/guards/relay-bash-guard.ts` — **new**, the L2
  detector: pure, Pi-free functions that (a) resolve a bash command's write
  targets against the closed direct-write pattern set, (b) classify which
  guarded packet paths it touches, (c) emit the trigger decision with the
  consent refusal naming `runner relay check <slug>`, and (d) build the
  SystemOne question (consumer `command-risk`, template `relay-packet-guard`)
  — verdict recorded as a signal, fail-open on every unavailability cause with
  the reason recorded.
- `packages/pi-core/src/guards/relay-settle-audit.ts` — **new**, the L3
  auditor: per-settle sha snapshot → diff over the guarded packet documents,
  finding + undo/retry attribution, never a block.
- `packages/pi-core/src/guards/index.ts` — exports both modules.
- `packages/pi-agentic-workflow/src/extension/index.ts` — the wiring: an L2
  `tool_call` bash branch beside the write/edit guard, a per-call packet-write
  accumulator for the derive-undo rule, and an `agent_before_settle` handler
  that audits the guarded paths at the lane's settle boundary. Guard order and
  every existing refusal untouched.
- `packages/pi-agentic-workflow/src/extension/factory.ts` — the two guards
  travel on `ExtensionHandle.guards`, the Pi-free-predicate pattern.
- `packages/agentic-workflow/src/relay/Packet.ts` — no change foreseen: the
  guarded-path vocabulary (`RELAY_PACKET_ROOT`, `PACKET_DOCUMENTS`,
  `PACKET_OPTIONAL_DOCUMENTS`) is already the crate-owned closed set; L2/L3
  read it, never re-declare it (decision D3).
- `template/.agentic-workflow/decisions/relay-packet-guard.json` — **new**, the
  `decision-template@1` document the SystemOne question resolves (mirrors
  `triage-route.json`).
- `skills/unit-lane/references/RELAY.md` — the conduct rule + the cycle
  documented beside §Receipt boundary (S7).
- `docs/ROADMAP.md` § Fixes — the tracked-issue row.

**Risk tier: `high`** (the invoker read the verdict; never computed it).
Signals copied verbatim from the verdict this lane will re-read at the first
implement step on the unit's own diff (`runner ceremony tier classify --paths
<unit paths>`): the cycle is a tool_call-blocking guard over the shell channel
(security-adjacent surface) beside the merged #654 permission layer.

## Non-goals

- No general shell parsing and no command-syntax policing beyond the closed
  direct-write pattern set — the #610 retirement stands; the #606 trap binds
  (S6).
- No coverage of `rm -rf /` or out-of-project writes — the host permission
  layer's territory (S8).
- No new packet-grammar verdict beyond the existing `relay check` fault set —
  L2/L3 reuse the Complete-transition gate's vocabulary, never invent one.
- No replacement of the L1 write/edit carrier (`relayCompleteGuard`, PR
  #1034) — L2 extends the same protection to the bash channel beside it.
- No config surface for the SystemOne judgment beyond #444's own
  `decisions.consumers` switch — the consumer defaults off and the wiring is
  inert until an operator enables it.

## Future

| Idea | Why deferred |
|---|---|
| Grow the direct-write pattern vocabulary (`dd`, `install`, `patch`, in-place editors beyond the closed set) | Owner decision recorded in the vocabulary's owner doc (S6) — never a code-only edit; file when a missed class is observed in practice. |
| Register the L2 SystemOne link at #654's Authorizer chain seam (the issue's soft-after relation) | The consumer waits for the seam wiring; today the judgment lives inside the L2 branch behind #444's own switches. |
| Extend the L3 auditor beyond relay packets (unit docs, roadmap) | The issue's invariant is scoped to relay packets; broader coverage is a new unit with its own cost measurement. |

## Future cost

- Growing the L2 direct-write pattern vocabulary is an owner decision recorded
  in the vocabulary's owner doc — never a code-only edit (S6).
- The L2→SystemOne link registers at #654's Authorizer chain seam when that
  seam lands; until then the judgment lives inside the L2 branch behind #444's
  own `decisions.consumers` switch.
- The L3 auditor reads only the packet documents' bytes per settle; any wider
  guarded-path surface is a new unit with its own cost measurement (#1021
  lesson).

## Applicable tests

- `bun test packages/pi-core/test/relay-bash-guard.test.ts` — the L2
  detector's closed trigger set, SystemOne degradation and #606 exclusions.
- `bun test packages/pi-core/test/relay-settle-audit.test.ts` — the L3
  auditor's two outcomes, accumulator attribution and cost shape.
- `bun test packages/pi-agentic-workflow/test/relay-bash-guard-wiring.test.ts`
  — the `tool_call` + `agent_before_settle` wiring and the lane continuity.
- `bun test packages/agentic-workflow/test/relay-packet-check.test.ts` —
  unedited (IR3): the packet fault vocabulary L2/L3 reuse.
- `bun test packages/pi-agentic-workflow/test/relay-complete-guard.test.ts` —
  unedited (IR3): L1's write/edit carrier stays intact beside L2.
- `bun test packages/pi-agentic-workflow/test/relay-dispatch-tool.test.ts` —
  unedited: the handover prompt stays pointer-shaped.

## Known pre-existing issues

- The `memory probe` verdict this session read is `degraded`
  (session-ambiguity failed: ambiguous active runtime sessions + closed-space
  sync findings). **does-not-affect** the asked behaviour: the verdict is
  recorded in Evidence and saves continue under the unit's topic key.
- The `ceremony tier classify` default sweep reads the whole worktree diff
  (telemetry/journal noise inherited from sibling units on this branch's
  base); the unit's own risk verdict is re-read on the unit's paths at P1.
  **does-not-affect** the asked behaviour.
- `relay-packet-check.test.ts` (54 cases) must stay unedited (IR3); with a
  failing case the fix lands in the code it judges, never the assertion.

## Tasks

- P1 — L2 detector red-first: `packages/pi-core/test/relay-bash-guard.test.ts`
  lands observed red (missing module), then `relay-bash-guard.ts` + the guards
  index export land observed green (validator: `bun test
  packages/pi-core/test/relay-bash-guard.test.ts` exits 0)
  (Implements: S1, S2, S6, S8)
  - Relevant files: packages/pi-core/src/guards/relay-bash-guard.ts, packages/pi-core/test/relay-bash-guard.test.ts, packages/pi-core/src/guards/index.ts
- P2 — the decision template `template/.agentic-workflow/decisions/relay-packet-guard.json` with its loader case in the L2 suite (validator: the L2 suite's template case exits 0) (Implements: S2)
  - Relevant files: template/.agentic-workflow/decisions/relay-packet-guard.json
- P3 — L3 auditor red-first: `packages/pi-core/test/relay-settle-audit.test.ts` lands observed red, then `relay-settle-audit.ts` lands observed green (validator: `bun test packages/pi-core/test/relay-settle-audit.test.ts` exits 0) (Implements: S3, S4)
  - Relevant files: packages/pi-core/src/guards/relay-settle-audit.ts, packages/pi-core/test/relay-settle-audit.test.ts
- P4 — wiring red-first: `packages/pi-agentic-workflow/test/relay-bash-guard-wiring.test.ts` lands observed red, then the `tool_call` bash branch + the settle handler + the packet-write accumulator land observed green; L1's guard order untouched (validator: `bun test packages/pi-agentic-workflow/test/relay-bash-guard-wiring.test.ts` exits 0) (Implements: S1, S2, S3, S4, S5)
  - Relevant files: packages/pi-agentic-workflow/src/extension/index.ts, packages/pi-agentic-workflow/src/extension/factory.ts
- P5 — documentation currency: `skills/unit-lane/references/RELAY.md` carries the conduct rule + cycle beside §Receipt boundary; `docs/ROADMAP.md` § Fixes row (validator: `bun packages/agentic-workflow/bin/agentic-workflow.ts skill-context` exits 0 within budget) (Implements: S7)
  - Relevant files: skills/unit-lane/references/RELAY.md, docs/ROADMAP.md
- P6 — verification: the unedited suites + the affected package suites + the root gate at the head (validator: `bun scripts/run-root-suite.ts --bail` exits 0) (Implements: S1, S2, S3, S4, S5, S6, S7, S8)
  - Relevant files: docs/fix/1037-guard-relay-packet-writes/SPEC.md

## Triaged steps

```text
TRIAGE — 1037-guard-relay-packet-writes (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/1037-guard-relay-packet-writes
relay-seam: ask (relay.seam; absent = relays) — the question stays open
relay-next: create .agentic-workflow/relays/1037-guard-relay-packet-writes/ (charter → docs/fix/1037-guard-relay-packet-writes/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 1037-guard-relay-packet-writes P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/1037-guard-relay-packet-writes/status.md then agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/1037-guard-relay-packet-writes", leg: "1") as the final action · legs: 1 = 0 phases + 1 coherence review · final duty (coherence-review leg): push the branch, open the PR with `Closes #<issue>` and the unit doc as verification record, post the `/review-change` receipt at the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, and run `runner relay check 1037-guard-relay-packet-writes` to PASS before writing `State: Complete`
```

The block is authoritative. `research`/`design` are skipped (trivial scope —
the issue body is the owner-approved tech spec), so inventing them is out of
bounds; the plan step runs fused forward into implement at the triage's
recorded tiers.

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed
yet. A folded row leaves this table and becomes a `## Log` line. Rows are
appended by `review-change` and `triage-issue` (owner:
`skills/pre-execution-review/references/LEDGERS.md`); this section is that
ledger's collapsed carrier, never a second ledger.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|
| F6 | packages/agentic-workflow/test/receipt-staleness-attribution.test.ts:214 | workflow | WARNING | report-only | workflow | fold |

## Log

- **L1** — 2026-12-26, the issue, verbatim: the body of forge issue #1037 as
  read this session — "Guard bash writes to relay packets: closed-pattern
  pre-filter + SystemOne judgment (#444) + close-out sha audit — extend the
  #1016 Complete-transition protection to the shell channel" — carried in full
  in the pre-spec (`docs/pre-spec/2026-12-26-fix-1037-guard-relay-packet-writes.md`,
  request field verbatim) and quoted per-requirement under `## Specs`.
- **L0** — 2026-12-26 — Unit doc cut from issue #1037 via `--from-issue`;
  risk tier read `high` from the owner-approved verdict cycle (the invoker
  reads the verdict, never decides it); triage block pasted verbatim into
  §Triaged steps; obligations ledger cut at `planning-obligations.md` (O1–O10,
  all `pending`).
- **P1** — 2026-12-26 — L2 detector red-first: `packages/pi-core/test/relay-bash-guard.test.ts` landed alone at `009328bf6` observed red (`Cannot find module '@gtrabanco/pi-core/guards/relay-bash-guard'`, 0 pass / 1 error); `relay-bash-guard.ts` + the guards index export + the `./guards/relay-bash-guard` package subpath landed at `39dd1b5cb`.
- **P2** — 2026-12-26 — the decision template `template/.agentic-workflow/decisions/relay-packet-guard.json` (the `command-risk` consumer, `allow`/`decline` options, threshold 0.8, `human-question` escalation) landed at `03ba9b208` and validated through `loadDecisionTemplate` (`{ok:true, id:'relay-packet-guard'}`).
- **P3** — 2026-12-26 — L3 auditor red-first: `packages/pi-core/test/relay-settle-audit.test.ts` landed beside the module at `39dd1b5cb`; one case was repaired at `4e25df866` under a recorded `path-protection-records@1` justification row in `decisions.md` (the case asserted an absolute path never maps while the same suite proves the opposite — the expectation, not the implementation, was wrong).
- **P4** — 2026-12-26 — wiring red-first: `packages/pi-agentic-workflow/test/relay-bash-guard-wiring.test.ts` landed alone at `03ba9b208` observed red (4 of 7 cases failing — no `tool_call` bash branch, no settle audit); the `tool_call` bash branch (beside the L1 write/edit guard, order untouched), the `tool_result` accumulator and the `agent_settled` audit landed at `4e25df866`.
- **P5** — 2026-12-26 — documentation currency at `73d445122`: `skills/unit-lane/references/RELAY.md` gains §The packet-write cycle (the three-layer table, the conduct rule, the excluded classes, the SystemOne signal rule, the owner-decision pattern vocabulary) beside §Receipt boundary; `docs/workflow/CONFIG.md` publishes the closed direct-write vocabulary; `docs/ROADMAP.md` gains the tracked-issue row; `docs/generated/units.md` regenerated; the reference budget re-based (`docs/workflow/SKILL_CONTEXT_BUDGETS.json`, 8,790 est / 556 lines → ceilings 9,669 / 612).
- **P6** — 2026-12-26 — verification: the release intent `.changeset/1037-guard-relay-packet-writes.md` at `ba5481422`; the reading-coverage ledger row for the unit's pre-spec and decision template at `df8ef1d2f` (the gate named both unrowed).
- **E1** — 2026-12-26 — the L2 suite in the foreground: `bun test packages/pi-core/test/relay-bash-guard.test.ts` · exit 0 · 15 pass / 0 fail (trigger classes, unrecognised commands, consent refusal, excluded classes, path resolution, SystemOne degradation).
- **E2** — 2026-12-26 — the L3 suite in the foreground: `bun test packages/pi-core/test/relay-settle-audit.test.ts` · exit 0 · 9 pass / 0 fail (unchanged / permitted / finding+undo/retry, the no-`block` shape, attribution by tool name, absolute-path resolution, cost shape, helpers).
- **E3** — 2026-12-26 — the wiring suite in the foreground: `bun test packages/pi-agentic-workflow/test/relay-bash-guard-wiring.test.ts` · exit 0 · 8 pass / 0 fail (L2 refusal + repair, non-packet bash untouched, reads untouched, L1 before L2, clean settle silent, legitimate writer left written, no-writer finding, consent-in-writing).
- **E4** — 2026-12-26 — the unedited suites (IR3) in the foreground: `bun test packages/agentic-workflow/test/relay-packet-check.test.ts` · exit 0 · 54 pass / 0 fail; `bun test packages/pi-agentic-workflow/test/relay-complete-guard.test.ts packages/pi-agentic-workflow/test/relay-dispatch-tool.test.ts` · exit 0 · 27 pass / 0 fail; `bun test packages/agentic-workflow/test/runner.exports.test.ts` · exit 0 · 62 pass / 0 fail (with relay-packet-check).
- **E5** — 2026-12-26 — the packages' own suites: `bun run --cwd packages/pi-core test` · exit 0 · 416 pass / 0 fail (40 files); `bun run --cwd packages/pi-agentic-workflow test` · exit 0 · 1050 pass / 0 fail (81 files); typecheck both (`bun check -p packages/pi-core/tsconfig.json`, `bun check -p packages/pi-agentic-workflow/tsconfig.json`) · exit 0.
- **E6** — 2026-12-26 — the docs validators in the foreground: `bun packages/agentic-workflow/bin/agentic-workflow.ts skill-context` · exit 0 · `PASS context budgets: 40 skills`; `bun scripts/skill-lint.ts` · exit 0 · `verdict: PASS`; `bun packages/agentic-workflow/bin/agentic-workflow.ts docs-generate --check` · exit 0 · `verdict: PASS`; `bun scripts/lint-changeset.ts .changeset/1037-guard-relay-packet-writes.md` · exit 0 · `ok`; `bun packages/agentic-workflow/bin/agentic-workflow.ts unit-doc 1037-guard-relay-packet-writes validate` · exit 0 · `{ok:true, violations:[]}`.
- **G1** — 2026-12-26, the repository's deterministic gate in the foreground: `bun scripts/local-gate.ts --jobs 4` · exit 0 · `local-gate: PASS — 21 step(s) in 706s` (wall advisory only; all 21 steps green).

- **R1** — 2026-12-26, the coherence review (the relay's final leg, fresh context, cycle 1) at HEAD `c6d3eb0ac` · verdict PASS · item (a) log↔diff: every P1–P6/E1–E6/G1 entry names work the 24-path diff contains and no substantive change is unrecorded (the two ambient telemetry rows — `.pi/.telemetry/sessions.jsonl`, `docs/workflow/TIER_COST.md` — are the machine-ledger class, outside the unit's claim set); item (b) decisions↔plan↔ACs: D-rows and `path-protection-records@1` justification consistent with the frozen plan, no AC silently moved; item (c) evidence reproduced: the L2 suite 15/0, the L3 suite 9/0, the wiring suite 8/0, the unedited IR3 pairs 54/0 and 27/0, `skill-context` `PASS context budgets: 40 skills` — all exit 0 at this head; item (d) the `ac-hash:` frontmatter line did **not** match the `Acceptance criteria` section the runner's own `section-hash` op computes for this doc — the pin was born wrong at the cut (`b6b6aa…` re-derives from no recipe of the section as cut; the section itself is byte-identical since `d0674e536`, the ACs unchanged from triage) — repaired per the design step's own ownership (the pin recompute-and-rewrite is a plan repair, never a review edit, `DESIGN.md` §Fixed output contract): recomputed with `runner unit-doc 1037-guard-relay-packet-writes section-hash` and rewrote the line to `48592c94…`, `unit-doc … validate` `{ok:true}`; the one repair is this block's single report-note.

## Review verdict

Cycle 1, the coherence review per `RELAY.md` §Coherence review (the relay's pre-PR gate), fresh legs 1→2 boundary, full-branch diff against origin/main at `c6d3eb0ac`. Checklist: (a) log ↔ diff consistent; (b) decisions ↔ plan ↔ ACs consistent; (c) every Evidence row reproduced at the head (commands, exit codes, outputs in R1 above); (d) AC-section hash now bound to the `ac-hash:` line (the born-wrong pin recomputed and rewritten as a plan repair — the section's content is byte-identical to the cut, the ACs unchanged from triage). Skipped axes: design / a11y / SEO / brand — no UI, no public web surface, no product copy; `review-debt` n/a (no findings to transform). The verdict is evidence, not the receipt (§Receipt boundary): the close-out ladder below still owes the `/review-change` receipt at the PR head.

```text
REVIEW-VERDICT: PASS
- Findings: 0 material, 1 report-notes
- Evidence reproduced: yes
- AC integrity: unchanged from triage
```

- **V1** — 2026-12-26 — the five persisted rows' finding marks (reviewer: fresh coherence/review-change leg at HEAD `b2ac307fca81397d2f6415674bcc4b555071090d`; rechecks are failing reproducers run against unchanged code — each confirmed, none refuted): F1 suffix-collision bypass (`auditRelaySettle` with a `backup/.agentic-workflow/...` write record answers findings 0 — file empty), F2 boundary bypasses (`>path`/`>>path` space-less redirects and `sed -i 's/a/b/' path` at end-of-command answer trigger false), F3 cross-settle attribution staleness (`sessionAttributions` never cleared between settles — index.ts:1039 only resets the snapshot), F4 double-hash (`settleSnapshotOf` fed `shaOf(text)` digests — snapshot.before ≠ the document's sha-256), F5 unwired question (`relayGuardQuestion`/`relayGuardFailure` test-only; the refusal names a decisions.md answer route nothing writes).

- **R2** — 2026-12-26, the close-out `/review-change` run (cycle 1, whole-branch diff vs origin/main, review-head frozen at `b2ac307fca81397d2f6415674bcc4b555071090d`) · verdict REVIEW-FAIL · exits: gate-receipt run 0 (`GATE RECEIPT — verdict: pass · 21 checks, 0 failed, 0 skipped` at `45c24bbd…`), `ceremony review cite` verdict pass (17/17 rows), `self-supervising-diff --base origin/main --head b2ac307fc` exit 0 (0 findings), `unit-lineage --stage close` `LINEAGE OK — obligations closed (10)`, `resolve-passes` floor rows (all passes `spawn: inline`), topology receipt `mode: isolated` (risk-tier input `missing` — the unit records no tier; isolated stands per the degradation rule) · axes run: code, security, verify, perf (each an isolated finder session) · axes skipped: design, a11y, brand, seo (no UI, no public web surface, no product copy), debt (no classified-table transforms — the fix-now rows route to fold) · findings: 5 confirmed candidates after isolated verification (4 refuted — the sed-end-of-command and `&&`-boundary cases trigger, the exact-path attribution resolves, the clean-settle gate cost verifies) · synthesized, classified 5 fix-now (F1–F5 above) + 1 workflow report-note (F6 — a pre-existing flaky root suite, see below), 0 proposals · **F6 (workflow · report-only)**: `receipt-staleness-attribution.test.ts`'s `forgeAttributionBlock` case fails intermittently (~5–10% of runs) at the branch **and** at the origin/main base — a pre-existing nondeterminism, not this diff's defect (no fix-now row). Root cause probed with forced committer dates (`GIT_COMMITTER_DATE` tie vs 1–2 s split): the fixture's six commits land inside one wall-clock second, so `git log --diff-merges=first-parent` normally ties and traverses the branch-side commit first; when the second ticks between the branch-side and main-side commits (all commits share one second; the fixture takes multi-second spawns occasionally), git lists the newer main-side commit first and `walkRange`'s first-claim rule attributes `src/conflict.ts` to the main-side fix — `main-integrated: 2` instead of `1`. Tie reproduced 0/15 flips, 2-second split 15/15. The durable repair is a suite-side deterministic commit sequence (fixed `GIT_COMMITTER_DATE` in the fixture, or `--author-date-order`/topo ordering in `walkRange`) — owned upstream by fix/1107's carrier, not this unit.

- **F6** — 2026-12-26, the workflow report-note `receipt-staleness-attribution.test.ts:214` (suite flake, root-caused in **R2**) stays unpersisted as fix-now work — it is report-only and owned upstream by fix/1107's carrier; no fold row and no fold land for it.
- **F1** — 2026-12-26, folded · fold 5f3086926 in `packages/pi-core/src/guards/relay-settle-audit.ts` — attribution is separator-normalized path **equality**, resolved against the record's own cwd; the trailing-segment `samePath` comparison let an embedded copy of a packet path (`backup/.agentic-workflow/…`) or an unrelated same-basename file answer the audit for a document its record never touched. Red case landed alone at b51f11aa3 (probe: an embedded-copy write record answered findings 0); pi-core suites 418 pass / 0 fail at the green.
- **F2** — 2026-12-26, folded · fold 5f3086926 in `packages/pi-core/src/guards/relay-bash-guard.ts` — the redirect matcher reads its target at the first non-spacing character after the operator, so `>/path` fires like `> /path` (the `\s+` boundary left it untriggered); `sed --in-place(=SUFFIX)` joins `-i` as the same in-place edit; the stream forms (`1>`, `&>`, `2>`) stay in the device class (exclusion assertions added). Same red commit b51f11aa3; closed-set boundary cases re-probed (sort -o, dd of=, multi-`-e` still outside).
- **F3** — 2026-12-26, folded · fold 434949b1e in `packages/pi-agentic-workflow/src/extension/index.ts` — the settle boundary audits the window's own attribution records and empties the accumulator after reading it; the never-cleared `sessionAttributions` let settle 1's write record permit settle 2's unattributed change. Red case landed alone at 20feb005e (settle 2 silent, no finding); pi-agentic-workflow 1054 pass / 0 fail at the green.
- **F4** — 2026-12-26, folded · fold 434949b1e in `packages/pi-agentic-workflow/src/extension/index.ts` — the settle handler feeds the audit the documents' own sha values instead of re-hashing through `settleSnapshotOf`; the double hash made a finding's quoted pair a digest of a digest (`fd40831c…` = sha(sha(before))) that no consumer could re-hash against the file. `/tmp` probe confirmed the shape; the wiring case (20feb005e) pins every quoted sha to document bytes.
- **F5** — 2026-12-26, folded · fold 434949b1e in `packages/pi-agentic-workflow/src/extension/relay-judgment.ts` (new) — the #444 SystemOne judgment is wired beside the deterministic refusal: with the `command-risk` consumer enabled the ask runs `signal run` in-process over a workspace state document, the typed `signal-result@1` maps through `relayGuardFailure` (execute on every input — never authority), the audit row lands in `.agentic-workflow/decisions/audit.jsonl`, and unconfigured/off/absent-template stay fail-open with the reason. The crate gains the `./signalone` subpath export (enumeration pinned at 7bc7f27c9); on-trigger refusals unchanged beside the recorded signal (F5b pins the absent-template edge).

- **R3** — 2026-12-27, the cycle-2 delta review at the fold head (reviewed base b2ac307fca81397d2f6415674bcc4b555071090d → reviewed head 65d7dd7dfb79bcb45c92ec8c209958cb7e82fc63, the head `repair-receipt emit` posted at) · verdict **PASS** · scope: the fold delta only (G-A 5f3086926 + G-B 434949b1e + their red/pin commits — the relay-bash-guard/relay-settle-audit/relay-judgment repairs, the extension wiring, the two suites' additive cases, the crate's `./signalone` export and its closed-enumeration pin, the changeset's crate declaration) · exits at this head: `gate-receipt run` 0 (`GATE RECEIPT — verdict: pass · 21 checks, 0 failed, 0 skipped`, re-run at the head after `ceremony review cite` reported the prior receipt stale), `ceremony review cite` verdict pass (17/17 rows), `self-supervising-diff --diff <branch diff>` 0 findings PASS, `unit-lineage --stage close` `LINEAGE OK — obligations closed (10)`, `unit-doc … validate` `{ok:true, violations:[]}`, `unit-doc … section-hash` = `48592c94…` (ac-hash byte-identical), `relay check` PASS · `relay obligations` PASS · open 0, `relay budget` PASS (38/120 lines), `skill-context` PASS (40 skills), `red-first` 0 findings · the five red-first case sets re-ran green at the head (L2 18/0, L3 10/0, wiring 12/0, IR3 unedited suites green) · every F-line's claim re-verified against its cited commit (F1 path-equality probe answers findings 1, F2 `>/path` triggers, F3 settle-2 finding reported, F4 quoted sha = document bytes, F5 audit row lands and the refusal carries the signal line) · no new candidate found; the F1–F5 rows are closed at their folds and F6 stays report-only upstream. **New fix-now rows: 0** · Decision: **REVIEW-PASS** — the sha-bound pass receipt follows.

## Next

Review cycle 2 **PASS** (R3, delta, reviewed head `65d7dd7df`). Delivery close: re-run `runner repair-receipt emit --pr 1130 --head "$(git rev-parse HEAD)" --reviewed b2ac307fca81397d2f6415674bcc4b555071090d` so the typed receipt's class reads the pass (the pre-review receipt at this sha carries class `ceremony` · route RE-REVIEW-REQUIRED by design — it was emitted before this review ran), record `Review: receipt current at <40-hex> · pr <url>` in the relay baton, run `runner relay check 1037-guard-relay-packet-writes` to PASS, then `State: Complete`.

## References

- Issue [#1037](https://github.com/gtrabanco/agentic-workflow/issues/1037) — the approved verdict cycle, layers and constraints.
- PR [#1034](https://github.com/gtrabanco/agentic-workflow/pull/1034) — the L1 write/edit carrier this unit extends ([`docs/fix/1016-relay-closeout-ladder/SPEC.md`](../1016-relay-closeout-ladder/SPEC.md)).
- Issue [#444](https://github.com/gtrabanco/agentic-workflow/issues/444) — the decision substrate (`packages/agentic-workflow/src/signalone/index.ts`).
- Issue [#1016](https://github.com/gtrabanco/agentic-workflow/issues/1016) — the Complete-transition packet gate.
- Issue [#606](https://github.com/gtrabanco/agentic-workflow/issues/606) — the device-sink false-positive class that bounds the trigger set.
- [`skills/unit-lane/references/RELAY.md`](../../../skills/unit-lane/references/RELAY.md) §Receipt boundary — the documented surface the cycle joins.
- Pre-spec: [`docs/pre-spec/2026-12-26-fix-1037-guard-relay-packet-writes.md`](../../pre-spec/2026-12-26-fix-1037-guard-relay-packet-writes.md).

## Branch

`fix/1037-guard-relay-packet-writes`
