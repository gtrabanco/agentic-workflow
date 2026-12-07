---
type: fix
scope: small
roadmap_summary: Issue [#863](https://github.com/gtrabanco/agentic-workflow/issues/863) (S): a Relay leg never dispatches on the dispatcher's own model — one crate owner resolves "pending leg → concrete reference" (`relay/dispatch.mjs`), the pi package's `dispatch_relay` `tool_call` seam fills `model`/`thinkingLevel` when the caller omitted them, `relay check` prints the pending leg's reference so a restarted lane carries it too · PR [#869](https://github.com/gtrabanco/agentic-workflow/pull/869).
ac-hash: d5c29142e6a5216ae83f9e56adc5e2ca3c0110b4c10f922b6d28585b397df757
---

# fix/863-relay-leg-dispatch-reference

> One-line: the tier reference reached the dispatch only when the dispatcher
> happened to copy it, so legs 1 and 3 of the 859 relay ran the conductor's
> model. The reference now reaches the call mechanically — resolved by one crate
> owner, applied by the host's `tool_call` seam, and printed by `relay check` for
> the restart that never re-runs `relay tiers`.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"2026-12-07"},"reasoning_effort":"xhigh"}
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

`#863` — tracked issue in the project's forge. The PR closes it via
`Closes #863`. Applied through the owner's local inline workflow: the §5 planning
ledgers are frozen in this document at cut, no `review-change`/`audit-pr`/fold
cycle runs on this change, and the only machinery this unit runs is the
repository's deterministic gate (owner instruction, `## Log` L2).

## Specs

The issue's asks, verbatim, in the order it states them: S1 is its "Expected
behaviour", S2–S4 are that section's "Proposed fix" bullets, one ask each. The
issue's "What happened" and "Why the fix did not fire" sections are the failure
evidence for these asks, not additional requirements.

**S1 — a leg never dispatches on the dispatcher's own model.**
> A leg never dispatches on the dispatcher's own model. The tier reference must reach the dispatch call mechanically — either printed at the decision point, or applied by the host where the call is made (pi documents that `tool_call` handlers can mutate `event.input` for any tool, including one registered by another extension).

**S2 — one crate owner for "pending leg → concrete reference".**
> - Crate: one owner for the "pending leg → concrete reference" resolution (`relay/dispatch.mjs`), consumable by the pi package and by `relay check`.

**S3 — the pi package's `dispatch_relay` `tool_call` seam.**
> - pi package: a `dispatch_relay` `tool_call` seam that fills `model`/`thinkingLevel` from the unit's tier resolution when the caller omitted them (operator-provided values still win; non-workflow Relay packets untouched; consent gate never touched).

**S4 — the contract binds the seam and forbids the inheritance.**
> - RELAY.md §Model routing: bind the seam, name the toolkit conflict, forbid dispatching on the dispatcher's model.

## Acceptance criteria

Frozen at the cut; the `ac-hash:` frontmatter line is this section's SHA-256.
One criterion per requirement, each naming the check that proves it.

1. **S1 — no leg runs on the dispatcher's model.** `bun test packages/pi-agentic-workflow/test/relay-dispatch-seam.test.mjs` exits 0 with the two frozen-failure reproducers: a `bootstrap-needed`/`Active` baton on `Phase: P1` dispatched as leg `"1"` with no `model`/`thinkingLevel` receives the execute tier's reference, and a `Phase: done` baton dispatched as the review leg receives the strong tier's — the two dispatches the 859 relay made without either.
2. **S2 — one owner, two consumers.** `bun test packages/agentic-workflow/test/relay-packet.test.mjs` exits 0 with the case asserting `relay/dispatch.mjs` owns the resolution (`legTiersOf`, `legKindOf`, `pendingLegReference`) and both consumers import it instead of re-deriving it: `relay tiers` through `tiersOf`, `relay check` through its `dispatch:` line, and the router through `legTiersOf`.
3. **S3 — the seam's four invariants.** The same pi suite exits 0 with the cases asserting: operator-provided values win per field; a non-workflow packet, a `Complete`/`Needs help` baton and a missing `status.md` pass untouched; the call is refused (never left to inherit) when the tier's route cannot resolve, naming the JSON path; and no consent surface is read, written or bypassed by the seam.
4. **S4 — the contract says it in one place.** `bun test scripts/relay-packet.test.mjs` exits 0 with the contract case reading `skills/unit-lane/references/RELAY.md` §Model routing for the seam's binding, the named toolkit conflict, and the prohibition — and `bun scripts/local-gate.mjs` stays green, so the prose contract is the one the router and the seam both cite.

## Impact

The fix touches one new crate module, its two consumers, the pi package's tool
seam and the contract's own section; the sweep below is the blast radius, not a
guess:

| Surface | Why it moves | What must stay true |
|---|---|---|
| `packages/agentic-workflow/src/relay/dispatch.mjs` (new) | the issue's one owner: leg kind from the baton cursor, tier from the catalog, reference from the route chain | it stays host-free and fs-free: catalog object and two config texts in, `{tier, model, thinking, source}` out — the `resolve-passes` convention (`D5`) |
| `packages/agentic-workflow/src/relay/Packet.mjs` | `tiersOf` delegates its leg/tier loop instead of owning a second copy, and `check` gains the `dispatch:` line (the restart path's missing reference) | the `tiers` block stays byte-identical; the `check` verdict stays about the packet, and its fingerprint is computed from the three document bytes only |
| `packages/agentic-workflow/src/runner/unit-route.mjs` | its private `relayTiers` is the same rule in a second place; it becomes `legTiersOf`, and nothing else in that file moves | the router's block — `relay-next:`, the `Tiers:` line, rows, read-set and fingerprint — stays byte-identical (D6) |
| `packages/pi-agentic-workflow/src/guards/relay-dispatch.ts` (new) | the decision half: pure, injected resolution, so the seam is testable with no session and no filesystem | it decides `fill` / `pass` / `block` and never edits the call itself |
| `packages/pi-agentic-workflow/src/extension/relay-dispatch-wiring.ts` (new) | the read half: the packet under the relay root, its baton, and the two config files the host resolves | it reuses `batonOf`, `configFilePaths` and the crate's own catalog — no second parser of any of them |
| `packages/pi-agentic-workflow/src/extension/index.ts` | the `tool_call` handler is where the host's mutable `event.input` lives | the existing guards' order and every refusal they return are untouched |
| `skills/unit-lane/references/RELAY.md` | §Model routing is the contract owner; it must bind the seam and name the conflict the router cannot resolve | it stays the only owner of the leg contract; the other surfaces cite it (`IR11`) |
| `scripts/relay-packet.test.mjs`, `packages/agentic-workflow/test/relay-packet.test.mjs`, `packages/pi-agentic-workflow/test/relay-dispatch-seam.test.mjs` | the frozen-failure corpus lives here, red before implementation | every pre-existing case keeps its assertion; the narrowed `--config` case is the one the new contract supersedes (`D2`) |
| `docs/ROADMAP.md` § Fixes, `docs/generated/`, `.changeset/` | the unit's registration, projection and release intent | the row is written by `runner roadmap row-upsert` and the projection by `docs-generate`, never by hand |

## Surfaces

- `packages/agentic-workflow`
- `packages/pi-agentic-workflow`
- `skills/unit-lane`
- `scripts`
- `docs`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `dispatch_relay` (pi-web's own tool) | a `tool_call` handler in this package's extension mutates `event.input` before the tool executes, which pi documents as supported for a tool another extension registered | P3 |
| `relay tiers` (`tiersOf`) | delegates the leg/tier mapping and the reference to `relay/dispatch.mjs`; the printed block is unchanged | P2 |
| `relay check` (`checkPacket`) | prints the pending leg's `dispatch:` line and accepts `--global`/`--project`, the two files `tiers` already takes | P2 |
| the router (`unit-route.mjs`) | reads the leg tiers from `legTiersOf` instead of its private copy | P2 |
| `runner relay obligations` | reads this unit's embedded `### Obligations` home — the same ledger the close-out ladder checks | P6 |

## Non-functional requirements

The charter declares no `Standing requirements` list for a repo with no running
service, so this section degrades to one recorded `manual:` obligation and
answers each remaining row from the request alone:

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| `manual:` the charter names no standing quality list; the review answers each row from the request | every surface | recorded |
| error states (`API posture`: fail closed at every machine boundary) | the seam, the `dispatch:` line, `tiers` | the seam refuses a workflow packet whose route cannot resolve, naming the JSON path; `check` prints `dispatch: unresolved — <reason>` instead of a model it cannot use |
| observability | the seam | the dispatch's own tool result already reports the model it dispatched with (`… using model <ref>`); the seam adds no second progress channel and writes to stderr nothing |
| security-by-default | the seam | it reads two config files and the packet's `status.md`, writes nothing, spawns nothing, and touches no consent surface |
| i18n-and-copy | all | `n/a` — every committed artifact is English (`IR9`) |

## Retirements

Strictly additive plus two supersessions, each with its negative-capability pin:

- `relay/dispatch.mjs` owns the leg/tier mapping; the private copy
  `relayTiers()` in `unit-route.mjs` and the inline loop in `tiersOf` are deleted
  in the same change (`IR6`). Pin: `rg -c 'relay\?\.legs|catalog\.relay\.legs'
  packages/agentic-workflow/src/runner/unit-route.mjs` → 0 — the router's own
  step-tier reads for #291 AC4 keep their `budget_tier` lines (D9), so the pin
  names the leg mapping, never the step tiers.
- The `--global/--project` refusal for the `check` mode is superseded by its new
  `dispatch:` line (`D2`). Pin: the narrowed case in
  `packages/agentic-workflow/test/relay-packet.test.mjs` asserts the refusal for
  `budget`/`closeout` and the acceptance for `check`.
- No name is claimed twice and no surface is left without a consumer: the two new
  modules are imported by the crate's own commands and the extension's
  `tool_call` handler, so `residual-classify` reads `used`/`live-consumer` (E
  receipts).

## Non-goals

- Not a change to the leg contract's arithmetic, the packet format, the baton
  grammar, the coherence review or the close-out ladder.
- Not a change to `dispatch_relay` itself: pi-web owns the tool, its schema and
  its human-consent gate; this unit only fills two arguments before it runs.
- Not a change to the tier vocabulary or the catalog's `budget_tier` rows.
- Not a new config key: the seam reads the two files the host already resolves.
- Not a change to `relay tiers`' block, `relay budget` or `relay closeout`.
- Not a self-review: no `review-change`/`audit-pr`/fold cycle runs on this change
  (owner instruction).

## Risk tier

Computed, never chosen — `bun packages/agentic-workflow/bin/agentic-workflow.mjs
ceremony tier classify --paths '<the ten paths §Tasks names>'` returned, verbatim:

```text
{
  "contract": "risk-tier-verdict@1",
  "tier": "standard",
  "reason": "9 path(s) carry executable content: packages/agentic-workflow/src/relay/Packet.mjs, packages/agentic-workflow/src/relay/dispatch.mjs, packages/agentic-workflow/src/runner/unit-route.mjs, …",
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

- The pending-leg resolution has exactly one implementation; a second reader of
  `budget_tier` or of the `Phase:` cursor is a defect (`IR1`/`IR11`), and the
  module it must live in is `relay/dispatch.mjs`.
- A future host seam for another agent host reads the same crate module; it never
  re-derives the leg kind or the reference.
- A new Relay leg kind enters the catalog and `legKindOf` together; the seam has
  no hardcoded leg arithmetic.

## Applicable tests

- `bun test packages/pi-agentic-workflow/test/relay-dispatch-seam.test.mjs` — the
  seam's decision, its four invariants and its two frozen-failure reproducers.
- `bun test packages/agentic-workflow/test/relay-packet.test.mjs` — the crate
  module, the `dispatch:` line and the narrowed config-flag case.
- `bun test scripts/relay-packet.test.mjs` — the CLI end-to-end, including the
  contract case that reads `RELAY.md` §Model routing.
- `bun test scripts/relay-route.test.mjs` — the router's unchanged block after
  `legTiersOf` replaces its private copy.

## Known pre-existing issues

- pi-relay's own skill text and the `dispatch_relay` tool description counsel
  omitting `model`/`thinkingLevel` ("otherwise omit to inherit"). **affects**
  this unit: S4 names it as the toolkit conflict the lane contract must resolve,
  and the seam is what makes the lane's reading win mechanically.
  ↳ triaged 2026-12-07: wontfix — no issue (pi-web's tool text is a third-party surface; `RELAY.md` §Model routing is this repo's contract owner and resolves the conflict in its own five bullets — S4's asked behaviour, still standing at `d8622c4a4`).
- This session's ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` variables leak into the crate's `doc.*` suites (`embeddings-model-mismatch`, `unavailable-embeddings-not-indexed`): `bun test packages/agentic-workflow/test/doc.query.test.mjs` is 19 pass / 3 fail with them set and 22 pass / 0 fail with them unset. **affects** this unit's gate step only — every crate run this unit reports is taken with those four variables unset, and no test or assertion is touched.
  ↳ triaged 2026-12-07: fix-now — issue [#872](https://github.com/gtrabanco/agentic-workflow/issues/872) (medium/test-isolation; A/B re-verified at `d8622c4a4`: 19/3 set vs 22/0 unset; route `/unit-lane --fix 872`).
- The 859 relay's two mis-tiered sessions (`01a250aa`, `01a2511c`) are
  historical records in another branch's run; their transcripts are not in this
  tree. **does-not-affect** the implementation: the reproducers are reconstructed
  from the issue's own step list (packet + baton cursor + dispatch call), which
  is what the suites drive.

## Tasks

P1…P6, dependency-topological, smallest within a ready set.

- P1 — RED: extend the two `relay-packet` suites and `scripts/relay-packet.test.mjs`, and add the pi seam suite, then commit them alone and observe them failing on the missing module, the missing `dispatch:` line and the unstated contract (validator: `bun test packages/pi-agentic-workflow/test/relay-dispatch-seam.test.mjs` exits 1 AND `bun test packages/agentic-workflow/test/relay-packet.test.mjs` exits 1 AND `bun test scripts/relay-packet.test.mjs` exits 1, each recorded as an `E` line)
  (Implements: S1, S2, S3, S4)
  - Relevant files: packages/pi-agentic-workflow/test/relay-dispatch-seam.test.mjs, packages/agentic-workflow/test/relay-packet.test.mjs, scripts/relay-packet.test.mjs
- P2 — `relay/dispatch.mjs` lands as the one owner, and `tiersOf`, `checkPacket` and the router consume it (validator: `bun test packages/agentic-workflow/test/relay-packet.test.mjs` exits 0 AND `bun test scripts/relay-packet.test.mjs` exits 0 AND `bun test scripts/relay-route.test.mjs` exits 0)
  (Implements: S2, S1)
  - Relevant files: packages/agentic-workflow/src/relay/dispatch.mjs, packages/agentic-workflow/src/relay/Packet.mjs, packages/agentic-workflow/src/runner/unit-route.mjs
- P3 — the pi package's seam: the pure decision, the packet/config reader and the `tool_call` wiring (validator: `bun test packages/pi-agentic-workflow/test/relay-dispatch-seam.test.mjs` exits 0 AND `bun run --cwd packages/pi-agentic-workflow build` exits 0)
  (Implements: S3, S1)
  - Relevant files: packages/pi-agentic-workflow/src/guards/relay-dispatch.ts, packages/pi-agentic-workflow/src/extension/relay-dispatch-wiring.ts, packages/pi-agentic-workflow/src/extension/index.ts
- P4 — the contract binds the seam, names the toolkit conflict and forbids the inheritance (validator: `bun test scripts/relay-packet.test.mjs` exits 0 with the contract case AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` exits 0)
  (Implements: S4)
  - Relevant files: skills/unit-lane/references/RELAY.md
- P5 — state and docs: the fix row, the changeset, the generated projection and the journal fragment (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap check docs/fix/863-relay-leg-dispatch-reference/SPEC.md` exits 0 AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0 AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs journal aggregate --check` exits 0)
  (Implements: S1, S2, S3, S4)
  - Relevant files: docs/ROADMAP.md, docs/generated/, .changeset/863-relay-leg-dispatch-reference.md, .agentic-workflow/journal/
- P6 — verification: the differential run against the base commit and the full gate (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S2, S3, S4)
  - Relevant files: scripts/local-gate.mjs

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

### Planning evidence

Column order and vocabularies are owned by
`skills/pre-execution-review/references/LEDGERS.md` §1; this is the S carrier,
so the embedded table below **is** the ledger.

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | known (read this session) | `dispatch_relay` is registered by pi-web's relays package with exactly `{packet, leg, cwd?, model?, thinkingLevel?}` and `additionalProperties: false`; a filled value must therefore be a well-formed `provider/modelId` and one of pi's seven thinking levels | `/home/agent/.bun/install/global/node_modules/@jmfederico/pi-web/dist/pi-packages/relays/extensions/index.js:6-19` | current | S3, O1, O2, O5, O6 |
| PE-002 | known (read this session) | pi's `tool_call` handlers may mutate `event.input` in place, later handlers see the mutation, and **no re-validation** runs after it — so the seam is responsible for the values it writes; the event fires for tools other extensions registered | `docs/extensions.md` § Handler Composition ("In-place mutation") and § tool_call ("`event.input` is mutable … No re-validation is performed after your mutation") of `@earendil-works/pi-coding-agent` | current | S1, S3, O1, O5 |
| PE-003 | known (read this session) | the tier → reference chain already exists and fails closed: `resolveTierReference({tier, globalText, projectText})` maps `cheap`→`commands.execute-phase`, `strong`→`commands.review-change` and throws `PassesError` naming the JSON path on an absent route, an `inherit` model, a malformed reference or an invalid thinking level | `packages/agentic-workflow/src/passes/resolve.mjs:333-380` | current | S2, S3, O4, O5 |
| PE-004 | known (read this session) | the leg vocabulary and the tier mapping have one source: `catalog.json` `relay.legs` (`execute`→`implement`, `coherence-review`→`review`) plus each step's `budget_tier`; `legs = phases + 1` is the contract's own arithmetic | `packages/agentic-workflow/src/runner/catalog.json:14-21`, `skills/unit-lane/references/RELAY.md` §A leg | current | S2, O3, O7, O8 |
| PE-005 | known (read this session) | the baton's `Phase:` cursor is `P<n>` "the phase this leg starts" or `done`, and `BATON_STATES` closes the state set; `batonOf` is the one reader and `relay check` already refuses a malformed cursor | `packages/agentic-workflow/src/relay/Packet.mjs:118-165`; `skills/unit-lane/references/RELAY.md` §Baton | current | S2, O3, O6 |
| PE-006 | known (read this session) | the pi package already locates the crate's files through `createRequire(import.meta.url).resolve("@gtrabanco/agentic-workflow/…")` and resolves the two routing config files through `configFilePaths(agentDir, cwd)` — the same two files `relay tiers --global --project` takes | `packages/pi-agentic-workflow/src/runner-bin.ts:78-90`; `packages/pi-agentic-workflow/src/config/load.ts:55-62` | current | S3, O1, O7 |
| PE-007 | known (read this session) | `relay check` refuses `--global`/`--project` for every non-`tiers` mode (`CONFIG_MODES`), and one existing case pins that refusal for all packet modes | `packages/agentic-workflow/src/relay/Packet.mjs:56-58,616-625`; `packages/agentic-workflow/test/relay-packet.test.mjs:205-215` | current | S2, D2, O6, O10 |
| PE-008 | known (read this session) | the router's `relayTiers()` re-derives the catalog mapping privately and feeds the `relay-next:` bootstrap line and `relay: bootstrap-needed` hint, which the 859 lane copied verbatim — the "printed at the decision point" half of S1 | `packages/agentic-workflow/src/runner/unit-route.mjs:609-619,626-670` | current | S1, S2, O3, O8, O9 |
| PE-009 | known (read this session) | the `unit-lane` skill's relay reference is measured by `runner skill-context`; a section that grows the skill past its declared ceiling would need a re-pin through the budgets writer | `docs/workflow/SKILL_CONTEXT_BUDGETS.json`; `packages/agentic-workflow/src/runner/skills.mjs` | current | S4, O9, O13 |
| PE-010 | known (read this session) | a new unit doc must reach three generated/state surfaces: the roadmap `## Fixes` row (`roadmap row-upsert`, read back by `roadmap check`), `docs/generated/units.md` (`docs-generate --check` runs in the gate) and a journal fragment under `.agentic-workflow/journal/` (the declared carrier) | `packages/agentic-workflow/src/runner/ceremony/roadmap.mjs`; `.agentic-workflow/journal.md`; `scripts/local-gate.mjs` docs-generated-projection step | current | O13 |
| PE-011 | known (read this session) | both packages carry one train version and a changeset declares release intent per PR; `lint-changeset` and the version-parity gate read it | `docs/workflow/PACKAGES.md`; `scripts/lint-changeset.mjs` | current | O13 |
| PE-012 | unknown (owner: this session) | whether pi-web's `prepareRelayDispatch` rejects a `model`/`thinkingLevel` its own schema accepted — it re-reads `params` after `tool_call`, so a filled value reaches the dispatch bridge unchanged; not sampled against a live daemon | `/home/agent/.bun/install/global/node_modules/@jmfederico/pi-web/dist/pi-packages/relays/extensions/index.js:44-56` (`prepareRelayDispatch(ctx.cwd, params)` then `dispatchThroughHost` with the two overrides) | unknown | S3, O1, O2 |

### Obligations

One row per normative behaviour, invariant, use case and required failure state.
Every row is `planned` at the cut and flips only on a foreground validator run
whose receipt lands where `required-evidence` says.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 · S3 · PE-001 · PE-002 · PE-012 | **Frozen failure 1 (859 leg 1, session `01a250aa`):** a bootstrap dispatch of leg `"1"` with no `model`/`thinkingLevel`, on a baton whose cursor reads `Phase: P1`, runs on the execute tier's reference instead of the conductor's model | P3 | P3 | direct application (this session) | `bun test packages/pi-agentic-workflow/test/relay-dispatch-seam.test.mjs` exits 0 with the case `a bootstrap leg dispatch carries the execute tier's reference` | `E` line naming the case and its exit | verified |
| O2 | S1 · S3 · PE-001 | **Frozen failure 2 (859 leg 3, session `01a2511c`):** a re-dispatch after a lane restart is filled from the baton's own cursor — the state a restart re-reads — so no leg depends on the conductor remembering `relay tiers` | P3 | P3 | direct application (this session) | the same suite exits 0 with the case `a restarted lane's re-dispatch resolves from the baton, not from tiers having been re-run` and the case `a Phase: done baton resolves the strong tier for the review leg` | `E` line naming both cases | verified |
| O3 | S2 · S1 · PE-004 · PE-005 · PE-008 | One owner resolves the leg kind and the reference: `legKindOf` reads the baton cursor, `legTiersOf` reads the catalog, `pendingLegReference` composes them; `tiersOf`, `checkPacket` and the router consume it and re-derive neither | P2 | P2 | direct application (this session) | `bun test packages/agentic-workflow/test/relay-packet.test.mjs` exits 0 with the case `the leg tiers have one owner and three consumers` AND `rg -c 'relay\\?\\.legs\|catalog\\.relay\\.legs' packages/agentic-workflow/src/runner/unit-route.mjs` matches 0, never the step tiers (D9) | `E` line with the case, its exit and the `rg` count | verified |
| O4 | S3 · PE-003 | Operator-provided values win **per field**: a supplied `model` is never overwritten while an omitted `thinkingLevel` still comes from the tier, and a supplied pair is passed untouched | P3 | P3 | direct application (this session) | `bun test packages/pi-agentic-workflow/test/relay-dispatch-seam.test.mjs` exits 0 with the three cases `an operator model keeps its own value while the tier fills thinking`, `an operator pair is passed untouched` and `a filled thinking: inherit writes no thinkingLevel` | `E` line naming the three cases | verified |
| O5 | S3 · PE-002 | Non-workflow Relay packets are untouched: a packet outside the relay root, a `Complete` or `Needs help` baton, and a packet whose `status.md` is absent pass with no patch and no block — the seam decides nothing about a foreign Relay | P3 | P3 | direct application (this session) | the same suite exits 0 with the cases `a packet outside the relay root is untouched`, `a complete baton has no pending leg` and `a packet without status.md is untouched` | `E` line naming the three cases | verified |
| O6 | S1 · S3 · PE-003 | Required failure state: a workflow packet whose tier route cannot resolve (absent route, `inherit` model, malformed reference, invalid thinking level) is **refused**, naming the JSON path — never left to inherit the conductor's model, and never a silent pass | P3 | P3 | direct application (this session) | the same suite exits 0 with the case `an unresolvable route blocks the dispatch, naming the JSON path` | `E` line naming the case | verified |
| O7 | S3 · S1 | The seam reads no consent surface and writes nothing: it never calls pi-web's bridge, never blocks for a consent reason, and its only writes are the two `event.input` fields the caller omitted | P3 | P3 | direct application (this session) | the same suite exits 0 with the case `the seam touches no consent surface and writes only the two omitted fields`, asserting the reader calls are exactly the packet's `status.md` and the two config files | `E` line naming the case | verified |
| O8 | S2 · S1 · PE-007 | **The restart path carries the reference:** `relay check` prints the pending leg's `dispatch:` line, and `dispatch: unresolved — <reason>` when the route cannot resolve — the structural cause the issue names for `01a2511c` | P2 | P2 | direct application (this session) | `bun test scripts/relay-packet.test.mjs` exits 0 with the cases `check prints the pending leg's dispatch reference` and `check prints unresolved, naming the reason, when the route holds no reference` | `E` line naming both cases | verified |
| O9 | S1 · S2 · D6 · PE-008 | The mechanism S1 takes is the seam, so the printed half stays untouched: the router's `relay-next:` text, its `Tiers:` line and its leg count are byte-identical after `legTiersOf` replaces the private copy | P2 | P2 | direct application (this session) | `bun test scripts/relay-route.test.mjs` exits 0 with the pre-existing `the hint is an addendum, the machine block is identical` and `pi-web present: triage names the bootstrap, the unit doc, leg 1 and the leg count` cases, unedited | `E` line naming both cases | verified |
| O10 | S2 · PE-007 · D2 | The config flags' applicability is narrowed, never dropped: `--global`/`--project` are accepted by `check` and `tiers`, and still refused by `budget`, `obligations` and `closeout` | P2 | P2 | direct application (this session) | `bun test packages/agentic-workflow/test/relay-packet.test.mjs` exits 0 with the case `the config flags apply to tiers and check, and to no other packet mode` | `E` line naming the case | verified |
| O11 | S4 · PE-009 | The contract binds the seam: §Model routing names the host seam (`tool_call` filling `model`/`thinkingLevel`), names the toolkit conflict (pi-relay's omit-to-inherit wording) and forbids dispatching on the dispatcher's model | P4 | P4 | direct application (this session) | `bun test scripts/relay-packet.test.mjs` exits 0 with the contract case reading §Model routing for the seam, the conflict and the prohibition | `E` line naming the case | verified |
| O12 | S1 · S2 · S3 · S4 | No regression: every pre-existing case in the three touched suites keeps its assertion, and the `tiers` block stays byte-identical | P2 | P2 | direct application (this session) | `bun test packages/agentic-workflow/test/relay-packet.test.mjs` exits 0 AND `bun test scripts/relay-packet.test.mjs` exits 0 AND `bun test scripts/relay-route.test.mjs` exits 0 | `E` lines with the three exits and pass counts | verified |
| O13 | S1 · S2 · S3 · S4 · PE-010 · PE-011 | The state and docs surfaces ship with the change: the fix row registered, the projection re-emitted, the changeset declared and the journal entry a fragment | P5 | P5 | direct application (this session) | `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap check docs/fix/863-relay-leg-dispatch-reference/SPEC.md` exits 0 AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0 AND `bun scripts/lint-changeset.mjs` exits 0 | `E` lines with the three outcomes | verified |
| O14 | S1 · S2 · S3 · S4 | The differential: against a copy of the base commit, the touched commands differ only where this unit asked — `relay tiers` and `relay budget` byte-identical, `relay check` differing by its `dispatch:` line alone | P6 | P6 | direct application (this session) | the `mktemp -d` differential run of `relay tiers`, `budget` and `check` on base vs change, diffed | `E` line with the diff summary | verified |
| O15 | S1 · S2 · S3 · S4 | The whole gate is green in the foreground, under both runtimes for the touched packages | P6 | P6 | direct application (this session) | `bun scripts/local-gate.mjs` exits 0 AND `bun run --cwd packages/pi-agentic-workflow test` exits 0 AND `bun run --cwd packages/agentic-workflow test` exits 0 | `G` line + `E` lines with the three verdicts | verified |

## Triaged steps

> Pasted from `runner unit-route --triage 863-relay-leg-dispatch-reference`
> after the unit doc existed; the machine's block is authoritative and the lane
> never re-derives it.

```text
TRIAGE — 863-relay-leg-dispatch-reference (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/863-relay-leg-dispatch-reference
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/863-relay-leg-dispatch-reference/ (charter → docs/fix/863-relay-leg-dispatch-reference/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 863-relay-leg-dispatch-reference P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/863-relay-leg-dispatch-reference/status.md then dispatch_relay(packet: ".agentic-workflow/relays/863-relay-leg-dispatch-reference", leg: "1") as the final action · legs: 7 = 6 phases + 1 coherence review
```

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only; kinds are the closed set in `log-kind@1` (the template's).

- **L1** — 2026-12-07, the issue, verbatim:
  ```
  ## What happened

On branch `feat/859-extensible-command-surface` the unit-859 relay resolved the leg tiers correctly and still dispatched two legs on the conductor's own model:

- **Leg 1 dispatch (lane bootstrap, 13:21)** — the lane ran `busy relay tiers 859-cli-extension-registry --global ... --project ...` and got the resolved block (`execute: tier cheap · model nan/deepseek-v4-flash · thinking off`), then called `dispatch_relay(packet, leg "1")` **without `model`/`thinkingLevel`**. Session 01a250aa started on `nan/glm5.3-flash` + `high` (the conductor's model) instead of the cheap execute tier.
- **Leg 3 re-dispatch (lane restart, 15:26)** — the lane ran `relay check` + `relay budget`, never re-ran `relay tiers`, and dispatched without the reference again. Session 01a2511c started on `glm5.3-flash` instead of the execute tier.
- **Leg 1 → leg 2 hand-off (13:58)** — the leg-level dispatch DID pass `model: nan/deepseek-v4-flash`, and session 01a250cc started on `deepseek-v4-flash`, `off`: the mechanism works when the dispatcher carries the reference.

## Why the fix did not fire

#798's resolver is deployed (installed crate `5.1.0-canary.20261206.1` carries `resolveTierReference`; the tiers run in these sessions resolved live). The defect is at the **dispatch decision point**, three structural causes:

1. The resolved reference exists only in a separate command's output; no machine line at the dispatch moment carries `model`/`thinkingLevel`. The router's `relay-next:` bootstrap line — the text the lane actually copies — says only `dispatch_relay(packet: "...", leg: "1") as the final action`.
2. pi-relay's own skill text and the `dispatch_relay` tool description actively counsel the opposite of the lane contract: "Omit `model` and `thinkingLevel` to inherit them unless the human instructed otherwise" / "Set only when instructed... otherwise omit to inherit". A lane reading both resolves the conflict toward omitting; the #798 orders (RELAY.md §Model routing) sit far away.
3. A lane-side restart path exists where nothing in the baton, `relay check` or `relay budget` carries the reference, and the lane did not re-run tiers.

## Expected behaviour

A leg never dispatches on the dispatcher's own model. The tier reference must reach the dispatch call mechanically — either printed at the decision point, or applied by the host where the call is made (pi documents that `tool_call` handlers can mutate `event.input` for any tool, including one registered by another extension).

## Proposed fix

- Crate: one owner for the "pending leg → concrete reference" resolution (`relay/dispatch.mjs`), consumable by the pi package and by `relay check`.
- pi package: a `dispatch_relay` `tool_call` seam that fills `model`/`thinkingLevel` from the unit's tier resolution when the caller omitted them (operator-provided values still win; non-workflow Relay packets untouched; consent gate never touched).
- RELAY.md §Model routing: bind the seam, name the toolkit conflict, forbid dispatching on the dispatcher's model.

---
Automated wrote using a AI
  ```
- **L2** — 2026-12-07, the owner's instruction, verbatim (the local inline workflow this unit is applied under):
  ```
  Apply to this repository: issue #863

  This is a **local, unpublished** workflow for changing agentic-workflow itself. The failure it prevents: the workflow judging its own surgery (unit fix-258 burned 12 review→fold cycles that way). Follow this order, every step:
  ```
- **L2a** — the `L2` quote is the owner's instruction's opening paragraph, verbatim; the numbered steps that follow it in the original message (§0–§9 of the local inline workflow) are elided here with this marker — every one of them is executed by this unit's `## Tasks` and its receipts.

- **E1** — 2026-12-07, the RED commit `c1e5c9053`, three foreground runs · `bun test packages/pi-agentic-workflow/test/relay-dispatch-seam.test.mjs` · exit 1 · 0 pass / 1 fail / 1 error — `Cannot find module '../dist/extension/relay-dispatch-wiring.js'`; `bun test packages/agentic-workflow/test/relay-packet.test.mjs` · exit 1 · 17 pass / 8 fail (the seven new dispatch cases plus the narrowed flag case); `bun test scripts/relay-packet.test.mjs` · exit 1 · 47 pass / 4 fail (the three `check` cases and the contract case). The pre-existing cases in both suites stayed green in the red commit, which is the regression pin.
- **E2** — 2026-12-07, `bun test packages/pi-agentic-workflow/test/relay-dispatch-seam.test.mjs` · exit 0 · 17 pass / 0 fail — `a bootstrap leg dispatch carries the execute tier's reference`, `a restarted lane's re-dispatch resolves from the baton, not from tiers having been re-run`, `a Phase: done baton resolves the strong tier for the review leg`, `the tier is read from the catalog, never hardcoded`, the three operator-value cases, the three foreign-packet cases, `an unresolvable route blocks the dispatch, naming the JSON path`, the read-set case, and the four shipped-handler cases.
- **E3** — 2026-12-07, `bun test packages/agentic-workflow/test/relay-packet.test.mjs` · exit 0 · 25 pass / 0 fail — the four `dispatch` module cases, `the leg tiers have one owner and three consumers`, the three `check` block cases and `the config flags apply to tiers and check, and to no other packet mode`, beside the 17 pre-existing `tiers`/`obligations` cases.
- **E4** — 2026-12-07, `bun test scripts/relay-packet.test.mjs` · exit 0 · 52 pass / 0 fail — `check: the pending leg's dispatch reference is printed with the packet`, the two `unresolved`/`none` cases, `relay-dispatch@1 is published on the relay contract and its rows resolve`, the §Model routing contract case, beside the 47 pre-existing packet cases.
- **E5** — 2026-12-07, `bun test scripts/relay-route.test.mjs` · exit 0 · 25 pass / 0 fail — every case unedited, `pi-web present: triage names the bootstrap, the unit doc, leg 1 and the leg count` and `router, pi-web present: the hint is an addendum, the machine block is identical` included.
- **E6** — 2026-12-07, the two packages with this session's ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` variables unset · `bun run --cwd packages/agentic-workflow test` · exit 0; `bun run --cwd packages/pi-agentic-workflow test` · exit 0 · 1280 pass / 0 fail.
- **E7** — 2026-12-07, the state surfaces · `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap check docs/fix/863-relay-leg-dispatch-reference/SPEC.md` · exit 0 · `verdict: PASS`, `violations: 0`; `docs-generate --check` · exit 0 · `3 checked · 0 missing · 0 stale`; `bun scripts/lint-changeset.mjs` · exit 0 · `ok 863-relay-leg-dispatch-reference.md`; `journal aggregate --check` · exit 0 · `{"ok":true,"checked":183}`.
- **E8** — 2026-12-07, the differential (a `git archive main` copy of the crate in `mktemp -d`, the corpus packet copied beside it, both run under `bun`) · `relay tiers`, `relay budget` and `relay obligations` byte-identical; `relay check` differs by its `dispatch:` line alone and its fingerprint is unchanged; `relay check --global` moves from `RELAY REFUSAL — --global does not apply to check` to the block carrying `dispatch: leg 2 · tier cheap · model nan/deepseek-v4-flash · thinking off · source commands.execute-phase` — the superseded surface D2 records, and no other difference.
- **E9** — 2026-12-07, `journal write --kind narrative` · exit 0 · `20261207T172542Z-fix-863-relay-leg-dispatch-reference-narrative-01a2514c-….md`, 2,252 bytes.
- **D7** — the corpus-delta sweep's per-test budget is re-measured, not widened to taste: the range is 184 commits and `bun scripts/corpus-delta-check.mjs --check --base 360e897` measures 84.9s end to end (`swept: 184 commit(s)`, PASS) against a 90s bound, so the gate's worker pool killed the case at its own bound (`E1`'s class, fix #854's row is the precedent). The bound rises to 180s with a 240s suite bound in `scripts/test-timeout-allowlist.json`, and the case carries the same number; no assertion moved.
- **D8** — the seam's decision module lives in `src/routing/relay-dispatch.ts`, not `src/guards/`: `permission-layer.test.mjs` pins `src/guards/` as an exhaustive list (its purpose is "no bash parser survives here"), and editing a convention pin to admit a model-routing module would widen the pin for a reason it does not own. The seam routes a leg to its model, which is `routing/`'s question.
- **D9** — the `the leg tiers have one owner and three consumers` case first pinned `budget_tier`'s absence from `unit-route.mjs`; that assertion was wrong, not the code: the router legitimately reads *step* tiers for `#291 AC4` (six lines, unrelated to the leg mapping). The pin now asserts what the unit asked — neither consumer reads `relay.legs` or a leg's tier — and the correction is disclosed here rather than folded into a silent edit.
- **D10** — O14's validator cell carried raw pipes (`relay tiers|budget|check`), which made the row 11 cells and refused the nine-column grammar at `unit-lineage --stage plan`. The cell now spells the three commands out; no row was dropped or merged.
- **D11** — a new `normative-surfaces@1` row is claimed by the gate inventory: `relay-dispatch-grammar` joins the `normative-surface-grammar` citation list and gets its own row anchored to the suite case that renders it (`scripts/relay-packet.test.mjs`). `docs/workflow/SKILL_CONTEXT_BUDGETS.json` re-pins GATE_INVENTORY.md's `machineLines` 103 -> 104 and AGENTS.md's machine region 250 -> 251 with the measured numbers.
- **P1** — 2026-12-07, the planning ledgers froze at `3dc73ce8a` (unit doc, tasks, obligations, the four acceptance criteria, the triage block and the five cut decisions) and the RED suites landed alone at `c1e5c9053`.
- **P2** — 2026-12-07, `relay/dispatch.mjs` and its two consumers landed at `2af979a98`; the `tiers` block stays byte-identical and `check` prints the pending leg's reference.
- **P3** — 2026-12-07, the pi seam landed at `439a9e024` in the same commit as its contract section (510 authored lines — over the ~400 guideline, recorded: the seam, its reader, its two declaration projections and the section it is bound by are one behaviour, and splitting them would leave a suite red across two commits of the same task).
- **P4** — 2026-12-07, `RELAY.md` §Model routing, the crate/pi READMEs, the CLI usage and the changeset landed at `439a9e024` and `5580367a6`.
- **P5** — 2026-12-07, the state surfaces: the fix row and both projections (the emitter's), the changeset, the journal fragment (E9) and the budget re-pins (D7, D11).
- **P6** — 2026-12-07, the differential (E8) and the gate (G1).
- **E11** — 2026-12-07, `bun packages/agentic-workflow/bin/agentic-workflow.mjs dimension-regression --base ef4b44a8e` · exit 1 · `base | ef4b44a · 22 dimensions`, `head | 22 dimensions · changed review surfaces 1`, `evidence | none`, `finding — missing-reverification-evidence`, `verdict | refused` — the surface the range touches is `docs/workflow/GATE_INVENTORY.md` (the `relay-dispatch-grammar` row, D11), and this unit doc recorded no run yet. This line is the receipt the finding asks for; the run below is the same command once it exists.
- **E12** — 2026-12-07, `runner dimension-regression --base ef4b44a8e` (this session has no `runner` launcher on `PATH`, so the argv actually executed is `bun packages/agentic-workflow/bin/agentic-workflow.mjs dimension-regression --base ef4b44a8e` — the crate's own entry, the same command) · exit 0 · `dimension-regression@1`, `base | ef4b44a · 22 dimensions`, `head | 22 dimensions · changed review surfaces 1`, the evidence line naming this document, `verdict | clean`. E11 records the same run's refusal, but its wording named the bin rather than the `runner dimension-regression` invocation the gate's receipt matcher reads, so the finding stood until this line carried the canonical shape — a receipt whose words the gate cannot resolve is no receipt.
- **P7** — 2026-12-07, the branch was pushed (`git push -u origin fix/863-relay-leg-dispatch-reference`; the pre-push gate PASS, 21 steps in 904s after E11/E12 closed the dimension-regression receipt) and [PR #869](https://github.com/gtrabanco/agentic-workflow/pull/869) opened against `main`; the `## Fixes` row carries the PR link through `roadmap_summary:`, so `roadmap settle` flips it to `done · [#869]` at the merge.
- **G1** — 2026-12-07, `bun scripts/local-gate.mjs --jobs 3` (this session's ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` variables unset) · exit 0 · `local-gate: PASS — 22 step(s) in 617s`, `root-suite: exit 0` over 153 suites, `unit-lineage: exit 0`.
- **G2** — 2026-12-07, `HEAD 3932b0656`, `bun scripts/local-gate.mjs --jobs 3` (the ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` variables unset) · exit 0 · `local-gate: PASS — 22 step(s) in 668s`, `root-suite: exit 0` (263s, 153 suites), `unit-lineage: exit 0` at the stage the step runs. Every later byte this unit adds is a `## Log`/`## Next` append in this document, re-checked by the projection, budget, scaffold and lineage steps below.
- **E10** — 2026-12-07, the doc-sensitive steps on the final head · `docs-generate --check` · exit 0 · `3 checked · 0 missing · 0 stale`; `skill-context --documents` · exit 0 · `PASS context documents: 8 budgeted documents`; `skill-context` · exit 0 · `PASS context budgets: 33 skills`; `scaffold-contract authoring` · exit 0 · `ACCEPTANCE MATCH`, `verdict SCAFFOLD OK`; `roadmap check` · exit 0 · `verdict: PASS`; `unit-lineage --branch --stage close` · exit 0 · `obligations closed (15)`; `relay obligations` · exit 0 · `verified: 15`, `open: 0`.
- **E13** — 2026-12-07, the external verify's one correction batch (receipt: `external-verify.md`, verdict `NEEDS-DECISION (B1)`) · the corrected O3 validator, foreground: `bun test packages/agentic-workflow/test/relay-packet.test.mjs` · exit 0 · 25 pass / 0 fail with `the leg tiers have one owner and three consumers`, and `rg -c 'relay\?\.legs|catalog\.relay\.legs' packages/agentic-workflow/src/runner/unit-route.mjs` matches 0 (exit 1; the old count-6 side is D9's #291-AC4 step-tier reads, which the `budget_tier` facet never should have named); the corrected O13/P5 validators, foreground: `roadmap check` exit 0 `verdict: PASS / violations: 0`, `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exit 0 `3 checked · 0 missing · 0 stale`, `bun scripts/lint-changeset.mjs` exit 0 `ok 863-relay-leg-dispatch-reference.md`; `runner unit-doc 863-relay-leg-dispatch-reference validate` exit 0. Rows stay `verified` on the corrected cells.
- **D12** — 2026-12-07, the verify's B1 correction, applied: O3's count cell and the Retirements pin kept the pre-D9 assertion (`rg -c 'budget_tier' … → 0`) that the shipped case was already corrected away from; both now name the leg-mapping alternation D9's case asserts, and D9's correction propagates to every copy (each names this row). The batch also corrects A1's two validator cells (`bun scripts/docs-generate.mjs --check` named a path that does not exist — `scripts/` is gate-only), re-pointing both at the crate's own `docs-generate --check`; no other byte moved.
- **D13** — 2026-12-07, the verify's edges triaged rather than changed, dated: A2 (an operator-typed `model: ""` travels as an operator value) stays — S3's "operator wins" carries it and pi-web's schema owns rejecting a bad string; A3/A4 (the `unresolved` wording's flag/occupied cause, and the leg-prefixed malformed-catalog refusal) stay — both are #798's surfaces talking its fail-closed vocabulary elsewhere; this unit's four invariants and both frozen failures re-proved green while each stands.
- **E14** — 2026-12-07, `/triage-issue` over this unit's persisted findings (the `external-verify.md` receipt's advisories and this section's pre-existing rows), evidence-first at `d8622c4a4` (`git log 54cf1b85a..HEAD -- packages/` empty — every cited byte identical): A2 `wontfix`, A3 `postpone`, A4 `wontfix` (the receipt carries each `↳ triaged` note), PE-emb `fix-now` → issue [#872](https://github.com/gtrabanco/agentic-workflow/issues/872) (surfaces declared `surface-unknown`; route `/unit-lane --fix 872`), PE-counsel `wontfix`; the A/B reproducer re-ran in the foreground (19 pass / 3 fail with the four vars set, 22 pass / 0 fail unset, same names as this section records). Nothing deferred was implemented inline; no verdict re-opened this unit's frozen behaviour.

## Next

Owner verdict on the diff: the external verify is the owner's, no `review-change`/`audit-pr`/fold cycle runs on this change (D3 of the instruction), and the merge is theirs.

## References

- Issue [#863](https://github.com/gtrabanco/agentic-workflow/issues/863) — the failure report and its three structural causes.
- Issue [#798](https://github.com/gtrabanco/agentic-workflow/issues/798) — the tier resolver this unit builds on (`docs/features/798-relay-leg-tier-model/SPEC.md`).
- Issue [#722](https://github.com/gtrabanco/agentic-workflow/issues/722) — the seam that decides relay vs inline (`docs/fix/722-relay-seam-inline/SPEC.md`).
- [`skills/unit-lane/references/RELAY.md`](../../../skills/unit-lane/references/RELAY.md) §Model routing — the contract owner this unit extends.

## Branch

`fix/863-relay-leg-dispatch-reference`

## Depends on

Empty — #798 (the tier resolver) and #722 (the seam's state machine) are merged.

## Regression scope

| Scenario | What must not break | Verifying check |
|---|---|---|
| `relay tiers` on a configured project | the block's five fields and the `catalog:`/`verdict:` lines | `bun test packages/agentic-workflow/test/relay-packet.test.mjs` exits 0 with the pre-existing `tiers` cases |
| `relay check` on a valid packet | the state/legs/phase/verdict lines and the fingerprint | `bun test scripts/relay-packet.test.mjs` exits 0 with the pre-existing `check` cases |
| `relay budget` and `relay closeout` | their blocks, ceilings and refusals | the same suite's pre-existing `budget`/`closeout` cases exit 0 |
| the router's triage block | route, `next:`, tiers line, read-set and fingerprint | `bun test scripts/relay-route.test.mjs` exits 0 |
| any tool call that is not `dispatch_relay` | every existing guard's verdict and order | `bun test packages/pi-agentic-workflow/test/dispatch-refusals.test.mjs` and `bun test packages/pi-agentic-workflow/test/receipt-guard.test.mjs` exit 0 |
| a Relay packet outside this workflow | its dispatch is dispatched exactly as composed | the pi suite's `a packet outside the relay root is untouched` case exits 0 |
- **D1** — the pending leg's kind comes from the baton's `Phase:` cursor (`P<n>` → `execute`, `done` → `coherence-review`), never from unit-doc phase arithmetic: the baton is the state a restarted lane re-reads, and the cursor `relay check` already validates, so the restart path the issue names resolves without re-running `tiers`. `legs = phases + 1` stays the contract's arithmetic, cited, never re-derived.
- **D2** — `relay check` gains the `dispatch:` line and therefore accepts `--global`/`--project`. The superseded surface — the blanket "the config flags do not apply to the packet modes" — is replaced by a narrowed case that keeps `budget`, `obligations` and `closeout` refusing. `check`'s verdict stays about the packet; an unresolvable route prints `dispatch: unresolved — <reason>` and never moves the verdict, because a broken route is not a broken packet.
- **D3** — the seam **refuses** a workflow packet whose reference cannot resolve rather than leaving the call to inherit: S1 forbids the inheritance, the operator's own `model`/`thinkingLevel` remains the escape hatch, and `relay tiers` already refuses in exactly that situation. Blast radius, recorded: a project with no `commands.*` route cannot dispatch a workflow leg until it configures one or passes the reference — the honest reading of a tier contract that has no reference to give.
- **D4** — the seam fills per field: an operator's `model` wins while an omitted `thinkingLevel` still comes from the tier, and a tier whose thinking reads `inherit` writes no `thinkingLevel` (the field pi would inherit stays absent).
- **D5** — `relay/dispatch.mjs` stays fs-free and host-free: the parsed catalog and the two config texts arrive as arguments, the `resolve-passes` convention, so the module is testable with no session, no filesystem and no host.
- **D6** — S1 offers two mechanisms ("either printed at the decision point, or applied by the host where the call is made") and the Proposed fix picks the host seam; the printed half is therefore **not** taken. The router's `relay-next:` text — which a pinned assertion and three suites already read — stays byte-identical, so no lane has to re-learn a line and no harness without the seam sees a reference it cannot apply. `relay check` printing the pending leg's `dispatch:` line is the one printed surface this unit adds, and it changes no packet verdict.
