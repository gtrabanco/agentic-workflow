---
type: fix
scope: standard
ac-hash: 394471c0d2d269f11b8efcd601008fb8496dc34186615d1678ff4a4e0e8e6765
---

# 798 — relay-leg-tier-model

> One-line: relay legs must resolve their tier to a concrete model reference at dispatch time instead of silently inheriting the conductor's model.

<!-- The fenced block below is the document provenance stamp. Its optional line
     after `grammars:` is the thinking-provenance placeholder: the lane replaces
     it with the host's own stamp when the unit doc is drafted (omit any key the
     host did not report — an absent key degrades like an unset frontmatter
     key). The field set and its shape are owned by
     `packages/agentic-workflow-schema/src/doc-provenance.ts` (`doc-provenance@1`);
     cite that owner, never restate the shape here. -->

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"glm5.3-flash","version":"unknown"},"reasoning_effort":"high"}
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

## Specs

**S1 — Relay legs inherit the conductor's model.**
> Relay legs dispatched by `dispatch_relay` run on the **conductor's (parent) model** instead of the leg tier's model: nothing in the lane's Relay contract resolves a leg's tier to a concrete model reference at dispatch time, so every leg inherits the parent's `model`/`thinkingLevel` unless the human happened to specify one by hand. The tier economics the relay seam exists to deliver (#260/#294 — mechanical `implement` phases on the cheap tier, strong models only for review) are unreachable in practice.

**S2 — the tier must resolve to a concrete reference through the fail-closed chain.**
> Expected behaviour: the leg's tier (from `runner relay tiers <unit>` — catalog `budget_tier`: `execute` → cheap via `implement`, `coherence-review` → strong via `review`) resolves to a **concrete model reference** through the same fail-closed chain the passes use, and the conductor passes it to `dispatch_relay` as `model`/`thinkingLevel`. Only an explicit operator instruction overrides it.

## Acceptance criteria

1. `runner relay tiers <unit>` resolves each leg's concrete model reference though the fail-closed chain (cheap tier ⇒ the `execute-phase` command route; strong tier ⇒ the review route), naming the source it resolved from and refusing closed (fail-closed error, never a silent fallback) on malformed routes.
2. The review-authority rule holds: the coherence-review leg resolves at the author's tier or stronger, never weaker — the inline degrade is `ORCHESTRATE.md`'s escape, cited, never re-worded.
3. `RELAY.md` §Model routing orders the conductor to pass the resolved reference with the dispatch (`model`, `thinkingLevel`) unless the operator instructed otherwise — inheritance is no longer the standard outcome of a leg dispatch.
4. Dispatch consent stays human-owned: no `auto`-like behavior is added, and no change bridges or bypasses pi-web's `dispatch_relay` consent gate.

## Impact

- **Consumes this unit:** every future pi-web Relay leg dispatch the lane makes — the conductor's §Model routing step and pi-web's Relays panel (legs stop silently landing on the parent model).
- **This unit consumes:** the fail-closed chain `packages/agentic-workflow/src/passes/resolve.mjs` owns (issue #201 S2), the catalog's `relay.legs` + `budget_tier` rows (`packages/agentic-workflow/src/runner/catalog.json`), and `runner relay tiers <unit>`'s output grammar, which `packages/agentic-workflow/src/relay/Packet.mjs::tiersOf` prints today.
- **Stops being true:** `RELAY.md` §Model routing's "Pass the tier's model … only when the operator instructed it; otherwise omit both and inherit" stanza (`skills/unit-lane/references/RELAY.md:266`); `tiersOf`'s label-only block (`RELAY-TIERS` printing `execute: cheap` / `coherence-review: strong` and a catalog `source:` line). The doctor's `relay` row and the packet checker are unaffected.
- **Ask before touching live on the other side:** pi-web's `dispatch_relay` consent gate — AC4 forbids bridging or bypassing it; the unit changes nothing in `@jmfederico/pi-relay`.

## Surfaces

- packages/agentic-workflow
- skills/unit-lane
- docs/workflow (the §Model routing prose lives in a skill reference; no separate docs/ page cites the tier resolution header today)

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `runner relay tiers <unit>` stdout block | resolved concrete model reference per leg tier, with its `source:` | at this unit's review |
| the lane conductor's dispatch step (RELAY.md §Model routing) | the orders that pass `model`/`thinkingLevel` resolved from tiers output to `dispatch_relay` | at this unit's review |
| pi-web `dispatch_relay` consent gate | n/a — unwired by design (AC4; the consent gate stays pi-web's alone) | n/a |
| pi package per-command routing (`packages/pi-agentic-workflow/src/routing/dispatch.ts`) | n/a — its chain does not fire in a leg session (a leg starts from a handover prompt, not a slash command); untouched | n/a |

## Non-functional requirements

The project charter names no `Standing requirements` list, so each row below is answered from the request alone or `n/a`.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| fail-closed correctness | the new tier→model resolution (AC1, AC2) | delivered where the resolution lands; each refusal path is a rejected exit with a named fault, never a silent fallback |
| English-only committed artifacts (IR9) | the §Model routing prose change and every committed line of this unit | covered — the unit's docs stay English |
| error states (closed vocabulary, refusal receipts) | the resolver's refusal surface | covered at review — a malformed route is a typed refusal naming the JSON path, mirroring `PassesError`'s shape |
| observability | the resolution's outcome | n/a — the tiers command's stdout block is the receipt (named `source:`), no extra telemetry surface |
| i18n-and-copy | n/a | n/a |

## Retirements

`RELAY.md` §Model routing's inherit-by-default stanza is retired in favor of the resolved-reference dispatch orders. No code surface is deleted: `tiersOf` is re-shaped, its label-only vocabulary replaced by the resolved reference the ACs name. The negative-capability pin, the sweep grep and the before/after reference counts land as plan tasks. Nothing else can be removed: the packet checker, the doctor's `relay` row and the closeout ladder all stay.

## Non-goals

- No `auto`-like dispatch, no bridging or bypassing pi-web's `dispatch_relay` consent gate (AC4) — no change to `@jmfederico/pi-relay` or the pi-web host.
- No change to the review-authority rule's wording (owner: `ORCHESTRATE.md`); it is cited, never re-worded (AC2).
- No change to the per-command routing of `packages/pi-agentic-workflow` (`src/routing/dispatch.ts`) — its chained profiles do not fire mid-leg and stay out of scope.
- No new config key ceremony beyond what the design records; the resolution reuses the existing command routes (`commands.execute-phase`, the review route) instead of inventing a second vocabulary.
- Findings discovered during implementation never expand scope.

## Risk tier

`runner ceremony tier classify` verdict, copied verbatim (2026-12-03, run before the first byte moved — empty-change, fail-closed upward):

```text
{
  "contract": "risk-tier-verdict@1",
  "tier": "standard",
  "reason": "the change names no path, so nothing proves it inert — fail closed upward",
  "reason_kind": "empty-change",
  "task_size": {
    "understood": true,
    "contained_risk": "contained",
    "resumable_from_diff": true,
    "ceremony": "unit-doc",
    "verification": "gates"
  },
  "signals": [],
  "paths": {
    "changed": [],
    "escalating": []
  }
}
```

- **Tier** — `standard` · **Task Size** — understood + contained risk + resumable-from-diff
- **Named high-risk item** — none — not a high-tier unit

## Future

none — the issue defers nothing; ideas surfaced later land in `## Future` with their date.

## Future cost

none — this unit adds no standing obligation for later work; the resolution remains owned by the same modules it already lives in.

## Applicable tests

`packages/agentic-workflow/test/resolve-tiers.test.mjs` (new, red-first) plus the touched suites the unit's test-impact set names — the tiers resolution's fail-closed cases (AC1, AC2) are asserted before the resolver's implementation lands.

## Known pre-existing issues

- The scheduler's stale-claim printer reports `#798 … branch fix/798-relay-leg-tier-model merged` while the branch is checked out and unmerged (works this session); **does-not-affect** — the claim arises from the worktree census reading the checked-out branch, and this unit's own lane is the one running.

## Path protection

The protected set this unit authors (`**/*.test.*` is a frozen class in the shipped policy).
Freezing after P1 is the anti-gaming half of the red-first order: the implementation
phase may not edit the assertion it must satisfy (IR3).

```text
path-protection-plan@1
freeze-after: P1
kind | path | justification
created | packages/agentic-workflow/test/resolve-tiers.test.mjs | P1's red-first suite: the tier→reference contract, its refusal paths and the review-authority assertion, frozen the moment it lands so a later phase repairs the code it judges rather than the test
created | packages/agentic-workflow/test/relay-packet.test.mjs | P3's CLI suite for the `relay tiers` block's resolved output — a post-freeze create, so P3 records its own `path-protection-records@1` justification row in `decisions.md` beside the change
```

## Tasks

Cut from the plan pass (2026-12-03); claims provenance in `sources.md`, decisions in `decisions.md` (D1–D5, all tier-0 repository answers, no open questions). Dependency-topological, smallest within a ready set; red-first ordering per IR4.

- P1 — red commit: the tier-resolution suite lands alone, observed failing on the missing export — cheap tier ⇒ `commands.execute-phase` route, strong tier ⇒ `commands.review-change` route, `source` naming the route, chain ⇒ first entry, `thinking` mapping (`inherit` ⇒ omit), malformed selected route ⇒ `PassesError`, no routed model ⇒ `PassesError` naming `$.commands.<name>`
  (Implements: S2)
  (validator: `bun test packages/agentic-workflow/test/resolve-tiers.test.mjs` — fails red on the missing export; exits 0 once P2 lands)
  - Relevant files: packages/agentic-workflow/test/resolve-tiers.test.mjs, packages/agentic-workflow/src/passes/resolve.mjs
- P2 — green: implement the exported tier resolution in `src/passes/resolve.mjs` (D1: one owner of the chain; D2: refuse closed when the route resolves to no concrete model; D3: chain ⇒ first entry) — suite green, no other surface changed
  (Implements: S1, S2)
  (validator: `bun test packages/agentic-workflow/test/resolve-tiers.test.mjs` exits 0)
  - Relevant files: packages/agentic-workflow/src/passes/resolve.mjs
- P3 — wire `relay tiers`: `parseRelayArgs` gains `--global/--project` (D5, resolve-passes convention), `tiersOf` consumes the two config texts and prints per leg the resolved reference and `source:` line (and the route's thinking), the refusal keeps `RELAY REFUSAL —` exit 2, and the usage text names the `pi-agentic-workflow` stem
  (Implements: S1, S2)
  (validator: `bun test packages/agentic-workflow/test/relay-packet.test.mjs` exits 0 — suite extended with the resolved-output cases, red-first in the same phase before the wiring)
  - Relevant files: packages/agentic-workflow/src/relay/Packet.mjs, packages/agentic-workflow/bin/agentic-workflow.mjs, packages/agentic-workflow/test/relay-packet.test.mjs
- P4 — retire the inherit stanza: RELAY.md §Model routing's resolved-dispatch orders replace it — resolve via `runner relay tiers <unit>` and pass `model`/`thinkingLevel` with the dispatch unless the operator instructed otherwise (`thinking: inherit` ⇒ omit `thinkingLevel`); the review-authority citation stays `ORCHESTRATE.md`'s, unworded; the "Pass the tier's model … otherwise omit both and inherit" stanza is deleted — retirement pieces: negative-capability pin `rg -c "otherwise omit both and inherit" skills/unit-lane/references/RELAY.md` → 0; sweep grep `rg -n "omit both and inherit" skills/`; before 1 / after 0
  (Implements: S2)
  (validator: `rg -c "otherwise omit both and inherit" skills/unit-lane/references/RELAY.md` exits 1 with count 0)
  - Relevant files: skills/unit-lane/references/RELAY.md
- P5 — verification of the whole unit: the crate suites for the touched modules, the skill-context budgets for the edited reference, and a live read-only probe of the tiers block against this repo's own unconfigured `.pi/` (expected: the fail-closed refusal, never a silent inherit)
  (Implements: S1, S2)
  (validator: `bun scripts/local-gate.mjs` exits 0)
  - Relevant files: packages/agentic-workflow/src/passes/resolve.mjs, packages/agentic-workflow/src/relay/Packet.mjs, skills/unit-lane/references/RELAY.md

### Planning evidence

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| PE-001 | legs inherit the parent model because nothing resolves the tier at dispatch time | `skills/unit-lane/references/RELAY.md:264-276` | repository | confirmed |
| PE-002 | the tier labels have one source: the catalog's `relay.legs` + `budget_tier` rows | `packages/agentic-workflow/src/relay/Packet.mjs:407-428` | repository | confirmed |
| PE-003 | the fail-closed chain's one owner is `src/passes/resolve.mjs` with `commands.execute-phase` (cheap) and `commands.review-change` (review) as the routed commands | `packages/agentic-workflow/src/passes/resolve.mjs:8-35` | repository | confirmed |
| PE-004 | route shapes carry `model` + `thinking`, `inherit` legal for both; chains are fallback orders max 4 entries | `packages/agentic-workflow/src/passes/resolve.mjs:66-104` | repository | confirmed |
| PE-005 | the pi package's per-command routing machine never fires in a leg session (handover prompt, not a slash command) | issue #798 root cause 3 + `packages/pi-agentic-workflow/src/routing/dispatch.ts` | repository | confirmed |
| PE-006 | fail-closed on no routed model is the charter's own API posture, not a new rule | `AGENTS.md:189` | repository | confirmed |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | AC1 (S2) | `relay tiers` resolves each leg tier to a concrete reference naming its source | P3 | P3 | `src/passes/resolve.mjs` + `src/relay/Packet.mjs` | `bun test packages/agentic-workflow/test/resolve-tiers.test.mjs` + `test/relay-packet.test.mjs` exit 0 | suite green at head + the tiers block's `source:` lines in Evidence | verified |
| O2 | AC1 (S2, D2) | a malformed or unresolving route refuses closed, never a silent fallback or inherit | P2 | P2 | `src/passes/resolve.mjs` | suite refusal cases (exit 2, `$.commands.<name>` named) | the refusal-case rows in the suite | verified |
| O3 | AC2 | the coherence-review leg resolves from the review route; the resolved review reference is surfaced with its source; the review-authority citation stays `ORCHESTRATE.md`'s, unworded | P3, P4 | P3, P4 | `src/relay/Packet.mjs` + `skills/unit-lane/references/RELAY.md` | suite case asserting the review tier resolves from `commands.review-change` + `rg -c "ORCHESTRATE.md" skills/unit-lane/references/RELAY.md` ≥ 1 | the suite case (E31) + the §Model routing diff and its citation count (E35) | verified |
| O4 | AC3 | §Model routing no longer orders inherit-by-default; the resolved-reference dispatch order replaces it | P4 | P4 | `skills/unit-lane/references/RELAY.md` | `rg -c "otherwise omit both and inherit" skills/unit-lane/references/RELAY.md` → 0 | the retirement's before/after counts in Evidence | verified |
| O5 | AC4 (S1) | dispatch consent stays human-owned: no `auto`, no bridging or bypassing pi-web's consent gate; the crate gains no dispatch path | P5 | P5 | — (a guard, not a build) | `rg -c "dispatch_relay" packages/agentic-workflow/src` unchanged (4 prose strings, zero dispatch code) | the count row in Evidence | verified |

## Triaged steps

`runner unit-route --triage 798-relay-leg-tier-model` · 2026-12-03, copied verbatim (the machine's authoritative step list):

```text
TRIAGE — 798-relay-leg-tier-model (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .pi-web/relays/798-relay-leg-tier-model
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .pi-web/relays/798-relay-leg-tier-model/ (charter → docs/features/798-relay-leg-tier-model/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 798-relay-leg-tier-model P1` · STOP for the answer · on "relay" set `State: Active` in .pi-web/relays/798-relay-leg-tier-model/status.md then dispatch_relay(packet: ".pi-web/relays/798-relay-leg-tier-model", leg: "1") as the final action · legs: 1 = 0 phases + 1 coherence review
```

(Design is skipped for a fix unit per the catalog; the skipped-row reason string is the catalog's own wording — a fix unit has no research/design rows. Where a design-tier decision still arises inside the unit, it routes through the plan step's ask stage.)

The relay addendum is session state, not the step list: pi-web is present, the packet does not exist yet, and the seam question (relay legs or inline) is the owner's — asked at the lane's hand-off after the plan, never answered here.

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-03, the request, verbatim:
  ```
  --from-issue #798
  ```
- **E1** — 2026-12-03, `bun packages/agentic-workflow/bin/agentic-workflow.mjs setup-env --check` · exit 0 (provisioning pass 1/3) · `.serena/cache`+schema `dist`+pi-package `node_modules`+`.pi/vehicle.env` provisioned — build the working tree from now on instead of the installed canary.
- **E2** — 2026-12-03, `bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony tier classify` · exit 0 · tier `standard`, `reason_kind: empty-change` (the diff-naming verdict at creation time).
- **E3** — 2026-12-03, `bun packages/agentic-workflow/bin/agentic-workflow.mjs memory probe` · exit 0 · **degraded** — `session-ambiguity · failed:doctor-error · ambiguous_active_runtime_sessions: 2 finding(s) detected.; sync_target_closed_space: 20 finding(s) detected.` — recorded, keep working (§7 MEMORY.md); every engram write below is explicitly attributed and its outcome recorded.
- **E4** — 2026-12-03, `runner forge-read issue 798` (guarded route) via the installed `@gtrabanco/pi-agentic-workflow` bridge · exit 0 · the issue read bytes-for-bytes (the title quoted in `pre-spec@1`, the ACs reproduced verbatim in `## Acceptance criteria`).
- **E5** — 2026-12-03, `bun packages/agentic-workflow/bin/agentic-workflow.mjs elicitation check --bank skills/unit-lane/references/ELICITATION.md --spec docs/pre-spec/2026-12-03-798-relay-leg-tier-model.md` · exit 0 · `ELICITATION CHECK PASS — 8 row(s) · 0 question(s) · fix`, same-family reason recorded.
- **E6** — 2026-12-03, `bun packages/agentic-workflow/bin/agentic-workflow.mjs batch-scheduler` · exit 0 · unit #798's own worktree is the only one on the touched paths; the plan serializes after #785 on `packages/agentic-workflow`; `#797`/`feat/794` live on `packages/pi-agentic-workflow`+`skills/runner-contract`, not touched here.
- **E7** — 2026-12-03, `runner unit-route --triage 798-relay-leg-tier-model` · exit 0 · steps: plan, implement, tests, evidence, review, docs (fix) · pasted verbatim under `## Triaged steps`.
- **E8** — 2026-12-03, `bun scripts/docs-generate.mjs` · exit 0 · the roadmap's Features table gained row 798 (status `defined`); `docs/generated/units.md` re-issued.
- **E9** — 2026-12-03, `mem_save(topic_key: unit/798-relay-leg-tier-model/doc, project: agentic-workflow)` · ok (`id 2874`) · the unit-start boundary write mirrored despite the probe's degraded verdict (E3): explicit `project` + `cwd` attribution, no session id surface exposed.

- **P1** — 2026-12-03 16:47, plan step cut: sources.md CLAIM-001…012 + decisions.md D1–D5 (all tier-0 repository answers, `none — no questions`), Tasks P1–P5 with validators and ledgers embedded, `ac-hash` recorded with the crate's own reader (`sectionText`) · a7c316f8a
- **E10** — 2026-12-04, `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/features/798-relay-leg-tier-model/SPEC.md` · exit 0 · `P1…P5 Phase-lint: PASS (6/6)` each, `verdict PASS`, fingerprint `938da5b6910f826b982870d27fc91f0529588ca178c5494648e9d6493c91bf4e` (unchanged from the charter).
- **E11** — 2026-12-04, `runner test-impact --paths packages/agentic-workflow/test/resolve-tiers.test.mjs packages/agentic-workflow/src/passes/resolve.mjs` · exit 0 · `verdict: targeted`, `suites (2): resolve-passes.test.mjs, resolve-tiers.test.mjs`, `symbols: CHEAP_TIER_COMMAND, DEFAULT_REVIEW_COMMAND, PASS_TABLE_CONTRACT_ID, PassesError, resolvePasses`, `tier: rg`, `lsp: available`.
- **E12** — 2026-12-04, `bun test packages/agentic-workflow/test/resolve-tiers.test.mjs` (the red run, at the suite-only commit) — justifies: the leg tier's observable contract (tier → the routed command's concrete reference, with its `source`) and its required failure path (an absent, `inherit`-valued or malformed route is a `PassesError` naming the JSON path, never a fallback to another route) · exit 1 · `SyntaxError: Export named 'resolveTierReference' not found in module '…/src/passes/resolve.mjs'` · `0 pass 1 fail 1 error` @ 260425b23.
- **E13** — 2026-12-04, `bun test packages/agentic-workflow/test/resolve-passes.test.mjs` · exit 0 · `21 pass 0 fail` — the chain's existing suite untouched by the red commit.
- **E14** — 2026-12-04, `bun packages/agentic-workflow/bin/path-guard.mjs --unit docs/features/798-relay-leg-tier-model --phase P1 --base b8daa332b` · exit 1 first (`PATH-GUARD fail — malformed-declaration`, `offenders: none`) · the unit carried no plan declaration, so the gate failed closed on the input rather than on a changed path; the plan-step gap is repaired with this doc's `## Path protection` block, and the re-run is **E15**.
- **E15** — 2026-12-04, same command after the declaration landed · exit 0 · `PATH-GUARD pass — clean` · `phase: P1 · freeze-after: P1 · checked: 2` · `DEGRADED — missing-config: shipped defaults in force` (no `.agentic-workflow/path-policy.json` in this checkout; shipped defaults govern).
- **E16** — 2026-12-04, `bun packages/agentic-workflow/bin/agentic-workflow.mjs diff-guard --base b8daa332b --unit 798-relay-leg-tier-model` · exit 0 · `DIFF-GUARD PASS` · `Lines: 149 (+147/-2) · Files: 3 (limit 8)`.

- **D7** — 2026-12-04 (P1): the plan step omitted the unit's `path-protection-plan@1` declaration, so this phase declares it — `decisions.md` D7 carries the reasoning and the discarded alternatives.

- **P2** — 2026-12-04, phase P1 executed (red commit): `test/resolve-tiers.test.mjs` landed alone, observed failing on the missing export before any implementation · 260425b23 — next: P2 (green implementation in `src/passes/resolve.mjs`).
- **E17** — 2026-12-04, `bun test packages/agentic-workflow/test/resolve-tiers.test.mjs` (the green run it justifies: the leg tier's observable contract and its required failure paths) · exit 0 · `12 pass 0 fail` — red at 260425b23, green at 15eaa62f8.
- **E18** — 2026-12-04, `bun test packages/agentic-workflow/test/resolve-passes.test.mjs` · exit 0 · `21 pass 0 fail` — the chain's own suite still green after the lazy `commandRoute` extraction P2 made (no behaviour change for `resolvePasses`).
- **E19** — 2026-12-04, `runner test-impact --paths packages/agentic-workflow/src/passes/resolve.mjs` · exit 0 · `verdict: targeted`, `suites (2): resolve-passes.test.mjs, resolve-tiers.test.mjs`, `symbols: … PassesError, TIER_COMMANDS, resolvePasses, resolveTierReference` — the impact set is exactly the two suites run above, and only the CLI imports the module.
- **E20** — 2026-12-04, `runner phase-lint docs/features/798-relay-leg-tier-model/SPEC.md` · exit 0 · `P1…P5 Phase-lint: PASS (6/6)` each, `verdict PASS`, fingerprint `938da5b6910f826b982870d27fc91f0529588ca178c5494648e9d6493c91bf4e` (unchanged).
- **E21** — 2026-12-04, `bin/path-guard.mjs --unit docs/features/798-relay-leg-tier-model --phase P2 --base b8daa332b` · exit 1 · `PATH-GUARD fail — protected-modification`, `offenders: packages/agentic-workflow/test/resolve-tiers.test.mjs:create:protected-modification` — not a modified protected file: the base I passed was the unit's base, so P1's suite reads as an addition made after the P1 freeze. Re-run against the phase's own start (E22) is the honest measurement.
- **E22** — 2026-12-04, same command with `--base 76d0d677e` (the P1 head) · exit 0 · `PATH-GUARD pass — clean`, `phase: P2 · freeze-after: P1 · checked: 1` · `DEGRADED — missing-config` (no `.agentic-workflow/path-policy.json`; shipped defaults in force) — one changed path, `src/passes/resolve.mjs`, and the frozen suite untouched.
- **E23** — 2026-12-04, `runner diff-guard --base 76d0d677e --unit 798-relay-leg-tier-model` · exit 0 · `DIFF-GUARD PASS` · `Lines: 71 (+68/-3) · Files: 1 (limit 8)`.

- **P3** — 2026-12-04, phase P2 executed (green): `resolveTierReference({ tier, globalText, projectText })` and `TIER_COMMANDS` exported from `src/passes/resolve.mjs`, the route lookup shared with `selectedCommandModel` through one `commandRoute` helper; the frozen suite green with no edit to it · 15eaa62f8 — next: P3 (`relay tiers` wiring).

- **D8** — 2026-12-04 (P3): the tiers block's resolved shape, the texts-not-discovery split, and the `PassesError` → `RELAY REFUSAL —` translation — `decisions.md` D8.
- **D9** — 2026-12-04 (P3): diff-guard exception, recorded with the real count and nothing shrunk — `decisions.md` D9.

- **E24** — 2026-12-04, `bun test packages/agentic-workflow/test/relay-packet.test.mjs` (the red run it justifies: the tiers block's resolved contract — the reference its tier's route carries, the route as its source, `inherit` printed when the dispatch omits the flag — and the refusal paths that must never inherit) · exit 1 · `0 pass 13 fail` · every case red on `RELAY REFUSAL — unknown flag: --global` — the CLI accepted neither config flag when the suite landed @ a173f36f9.
- **E25** — 2026-12-04, `bun test scripts/relay-packet.test.mjs` · exit 1 · `44 pass 3 fail` at a173f36f9 — the shim's suite is the tiers grammar's second consumer: its three label-only cases fail on the resolved grammar; the catalog-mapping refusal still passes.
- **E26** — 2026-12-04, `bun test packages/agentic-workflow/test/relay-packet.test.mjs` (green: the same contract above, now implemented) · exit 0 · `13 pass 0 fail` · red at a173f36f9, green at 2f870ad44.
- **E27** — 2026-12-04, `bun test scripts/relay-packet.test.mjs` · exit 0 · `47 pass 0 fail` at 2f870ad44 — the shim's three cases now assert the resolved reference (tier + model + thinking + route source), plus one added refusal case; 0 cases deleted, 0 weakened.
- **E28** — 2026-12-04, `runner test-impact --paths packages/agentic-workflow/src/relay/Packet.mjs packages/agentic-workflow/bin/agentic-workflow.mjs scripts/relay-packet.mjs` · exit 0 · `verdict: targeted`, 24 suites (the shared bin's path set), `symbols: … parseRelayArgs, runRelayMode, tiersOf …`, `lsp: available`; the symbol-reachable set below is run in full.
- **E29** — 2026-12-04, the touched modules' sibling suites at 2f870ad44, each `exit 0`: `test/resolve-tiers.test.mjs` 12/0 · `test/resolve-passes.test.mjs` 21/0 · `test/cli.help.test.mjs` 18/0 · `test/cli.surface.test.mjs` 12/0 · `test/doctor.relay.test.mjs` 15/0 · `test/doctor.cli.test.mjs` 9/0 · `scripts/cli-coverage.test.mjs` 9/0 · `scripts/phase-lint.test.mjs` 169/0 · `scripts/diff-guard.test.mjs` 10/0.
- **E30** — 2026-12-04, live probe over this checkout's own config (`.pi/pi-agentic-workflow.jsonc` declares no `commands` routes): `bun packages/agentic-workflow/bin/agentic-workflow.mjs relay tiers 798-relay-leg-tier-model` · exit 2 · `RELAY REFUSAL — execute leg: $.commands.execute-phase: the cheap tier's route is not configured, so it holds no model reference to dispatch with` — the fail-closed path #798 reports missing, observed on a real tree (no silent inherit, no partial block on stdout).
- **E31** — 2026-12-04, same command with an explicit two-route config (`--global <file>`): both entry points print the identical block, exit 0 —
  ```text
  RELAY-TIERS — 798-relay-leg-tier-model
  execute: tier cheap · model nan/qwen3.6 · thinking low · source commands.execute-phase
  coherence-review: tier strong · model anthropic/claude-opus-4-5 · thinking high · source commands.review-change
  catalog: packages/agentic-workflow/src/runner/catalog.json
  verdict: PASS
  ```
  (`bun scripts/relay-packet.mjs tiers … --global <file>` byte-identical; the strong leg resolves the review route, never the cheaper one — O3's P3 half.)
- **E32** — 2026-12-04, `bun packages/agentic-workflow/bin/path-guard.mjs --unit docs/features/798-relay-leg-tier-model --phase P3 --base cc8d20154` · exit 0 · `PATH-GUARD pass — approved`, `phase: P3 · freeze-after: P1 · checked: 8` · `DEGRADED — missing-config` (no `.agentic-workflow/path-policy.json`; shipped defaults in force) — `approved` is the owner's row (ask 732ce34b) for the frozen shim suite; the crate suite is P3's declared create with its `justification` row.
- **E33** — 2026-12-04, `runner diff-guard --base cc8d20154 --unit 798-relay-leg-tier-model` · exit 1 · `DIFF-GUARD BREACH — 798-relay-leg-tier-model` / `Lines: 457 > 400 · Files: 8 > 8` — reported verbatim; the phase's own change set is 442 lines / 6 files (the range also carries the legs' 15-line / 2-file journal commits), no honest split exists, nothing shrunk, `--max-lines` never raised; the exception is `decisions.md` D9.

- **E34** — 2026-12-04, the retirement's negative pin — `rg -c "otherwise omit both and inherit" skills/unit-lane/references/RELAY.md` · exit 1 (`rg` exits 1 on no match) · count `0`; before this phase the same command printed `1` at the old line 267. The sweep `rg -n "omit both and inherit" skills/` · exit 1 · no match anywhere in the skills tree. O4's validator.
- **E35** — 2026-12-04, O3's citation half: `rg -c "ORCHESTRATE.md" skills/unit-lane/references/RELAY.md` · exit 0 · `1` — the review-authority reference is still the file's single citation, and its sentence was carried verbatim (reflowed only) through the rewrite, so nothing is re-worded and nothing is duplicated.
- **E36** — 2026-12-04, live probe of every claim the new orders state, three synthetic configs under a `mktemp` dir and `runner relay tiers 798-relay-leg-tier-model --global <file>`:
  - a chain-valued review route + `thinking: "inherit"` on the cheap route · exit 0 · `execute: tier cheap · model nan/qwen3.6 · thinking inherit · source commands.execute-phase` / `coherence-review: tier strong · model anthropic/claude-opus-4-5 · thinking high · source commands.review-change` — the chain resolves to its first entry, and `thinking inherit` is exactly the case the orders say to omit.
  - `model: "inherit"` on the cheap route · exit 2 · `RELAY REFUSAL — execute leg: $.commands.execute-phase.model: the cheap tier's route holds no concrete model — configure it rather than inheriting the conductor's`.
  - `thinking: "turbo"` · exit 2 · `RELAY REFUSAL — execute leg: $.commands.execute-phase.thinking: must be "inherit" or one of off, minimal, low, medium, high, xhigh, max, got "turbo"`.
  - the unconfigured checkout (no `--global`/`--project`) · exit 2 · `RELAY REFUSAL — execute leg: $.commands.execute-phase: the cheap tier's route is not configured, so it holds no model reference to dispatch with`.
- **E37** — 2026-12-04, prose-only verdict: `runner test-impact --base ec8ff1336` · exit 0 · `verdict: empty`, `changed: 1`, `executable: 0`, `suites (0)`, `reason: no executable path changed — record this verdict, run no TDD ceremony, invent no test` — the phase touches one markdown reference, so no suite is invented for it.
- **E38** — 2026-12-04, budgets and projections over the edited tree: `bun scripts/check-skill-context.mjs` · exit 0 · `PASS context budgets: 33 skills` (`unit-lane` 5579 est / 403 lines) · `bun test scripts/normative-drift.test.mjs` · `24 pass 0 fail` · `bun scripts/docs-generate.mjs --check` · exit 0 · `Files: 3 checked · 0 missing · 0 stale · 0 orphaned`, roadmap unchanged.
- **E39** — 2026-12-04, `bin/path-guard.mjs --unit docs/features/798-relay-leg-tier-model --phase P4 --base ec8ff1336` · exit 0 · `PATH-GUARD pass — clean`, `phase: P4 · freeze-after: P1 · checked: 1` · `DEGRADED — missing-config` (shipped defaults in force); `runner relevant-files <unit-doc> --base ec8ff1336` · exit 0 · `RELEVANT FILES pass — covered 1, logged 0, unlogged 0`.
- **E40** — 2026-12-04, `runner diff-guard --base ec8ff1336 --unit 798-relay-leg-tier-model` · exit 0 · `DIFF-GUARD PASS` · `Lines: 51 (+37/-14) · Files: 2 (limit 8)` — measured on the working tree this phase's commit carries (`RELAY.md` + this doc's rows); the row itself is written after the measurement, so its own lines are not part of the count.

- **E41** — 2026-12-04, `bun scripts/local-gate.mjs` (P5's first run, the validator itself) · exit 1 · `local-gate: FAILED at version-parity-content` — `GATE REJECTION — shipped-content-version` for `@gtrabanco/agentic-workflow` (5 file(s) under `packages/agentic-workflow/`, version unchanged vs base 5.0.1) and for `@gtrabanco/pi-agentic-workflow` (1 file(s) under `skills/`), the two packages the unit's committed range ships changed content for.
- **E42** — 2026-12-04, the release intent E41 demanded: `bun scripts/changeset-create.mjs --message "fix(798): …"` · exit 0 · `level: minor (feat: 15 commit(s) over origin/main — a feature commit is in the range)`, entries `"@gtrabanco/agentic-workflow": minor` + `"unit-lane": minor` (a skill entry rides the skills-content package's row per D-40-15) — renamed to the repo's `<NN>-<slug>` shape and its body written as the release note. `bun scripts/lint-changeset.mjs` · exit 0 · `ok 798-relay-leg-tier-model.md` (6 files) · `bun scripts/version-parity-gate.mjs --content --base origin/main` · exit 0 · `VERDICT: PASS`, both packages `changeset-intent`.
- **E43** — 2026-12-04, `bun scripts/local-gate.mjs` (second run) · exit 1 · `local-gate: FAILED at root-suite` — `scripts/reading-coverage.test.mjs` `AssertionError: unaccounted: [unrowed] docs/pre-spec/2026-12-03-798-relay-leg-tier-model.md` (the unit's own pre-spec, in scope and never declared).
- **E44** — 2026-12-04, the row E43 named, added to `docs/fix/646-docs-skills-reconciliation/second-read.md` (`reading-coverage@1`, depth `full` — the pre-spec was read end-to-end this leg) · `bun test scripts/reading-coverage.test.mjs` · exit 0 · `6 pass 0 fail`.
- **E45** — 2026-12-04, `bun scripts/local-gate.mjs` (P5's validator, third run) · exit 0 · `local-gate: PASS — 21 step(s) in 491s`; the crate suite, the root suite (1216 tests: 1215 pass / 1 skipped), both node-compat steps, `version-parity-content`, `docs-generated-projection`, `skill-context-budgets`, `machine-ledger-commit` and `dependency-pin-gate` all green. Environment note, reproduced: this host exports `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_{API_KEY,BASE_URL,MODEL,MAX_REQUEST_CHARS}`, which make two unrelated crate suites (`test/doc.query.test.mjs`, `test/doc.hybrid.test.mjs`) answer `unavailable-embeddings-not-indexed` where their fixtures assert `unavailable-embeddings-not-configured` — the command above ran with those four variables unset (`env -u …`) and the same two suites then answer `53 pass 0 fail`; `git diff --name-only origin/main...HEAD | rg "src/doc"` matches nothing, so no surface this unit touches is in that failure. The first, environment-carrying run reproduces the failure verbatim and is not the PASS claimed here.
- **E46** — 2026-12-04, the touched modules' suites at this head, each `exit 0`: `bun test test/resolve-tiers.test.mjs` `12 pass 0 fail` · `bun test test/relay-packet.test.mjs` `13 pass 0 fail` · `bun test test/resolve-passes.test.mjs` `21 pass 0 fail`; the crate's full `bun run test` is green inside E45 under both runtimes.
- **E47** — 2026-12-04, `bun scripts/check-skill-context.mjs` · exit 0 · `PASS context budgets: 33 skills`, `unit-lane` 5579 est / 403 lines (the edited reference's budget unchanged).
- **E48** — 2026-12-04, O5's count row — `rg -o "dispatch_relay" packages/agentic-workflow/src | wc -l` · exit 0 · `5`; `rg -c "dispatch_relay" packages/agentic-workflow/src | wc -l` · `4` files (`doctor/relay.mjs` 1, `relay/Packet.mjs` 1, `runner/pi-web.mjs` 2, `runner/unit-route.mjs` 1) — every occurrence a prose string or a doc comment (`rg -n` pasted in the phase log), no spawn/exec/call path, unchanged from the baseline the unit recorded and untouched by P1–P5: the crate gains no dispatch path and pi-web's consent gate is never bridged.
- **E49** — 2026-12-04, the live read-only probe of P5 — `bun packages/agentic-workflow/bin/agentic-workflow.mjs relay tiers 798-relay-leg-tier-model` on this checkout's own `.pi/` (no `commands` routes configured) · exit 2 · `RELAY REFUSAL — execute leg: $.commands.execute-phase: the cheap tier's route is not configured, so it holds no model reference to dispatch with`; `2>/dev/null` answers `0` bytes, so the refusal never ships a partial block on stdout and no leg silently inherits.
- **E50** — 2026-12-04, fixed by this leg too: `.changeset/798-relay-leg-tier-model.md` (the release-intent file E42 created) and `docs/fix/646-docs-skills-reconciliation/second-read.md` (E44's row) are this phase's only touched paths outside the unit doc, so both are logged here for `runner relevant-files`'s forward-propagation rule rather than appended to a phase's `Relevant files:` metadata (which would move the phase fingerprint the charter pins).
- **E51** — 2026-12-04, P5's pre/post-step checkpoints at base `4cc2d6cdc` (the phase's own start): `bin/path-guard.mjs --unit docs/features/798-relay-leg-tier-model --phase P5 --base 4cc2d6cdc` · exit 0 · `PATH-GUARD pass — clean`, `phase: P5 · freeze-after: P1 · checked: 3` (the frozen suites untouched) · `runner relevant-files <unit-doc> --base 4cc2d6cdc` · exit 0 · `RELEVANT FILES pass — covered 0, logged 1, unlogged 0 (2 changed)` · `runner diff-guard --base 4cc2d6cdc --unit 798-relay-leg-tier-model` · exit 0 · `DIFF-GUARD PASS` · `Lines: 46 (+44/-2) · Files: 3 (limit 8)` — measured on the staged tree; this row itself is written after the measurement, so its own line is not part of the count.

- **P4** — 2026-12-04, phase P3 executed (green): `relay tiers` now resolves each leg's concrete model reference — `parseRelayArgs` gained `--global/--project` (D5's `resolve-passes` convention, refused outside `tiers`), both entry points read the two config texts and hand them to `Packet.mjs` (which stays host-free), `tiersOf` consumes the chain's one owner and prints `tier · model · thinking · source` per leg with `catalog:` naming the tier's origin, and a `PassesError` becomes `RELAY REFUSAL — <leg> leg: …` exit 2; the label-only lines are gone and the shim's suite moved with the grammar under the owner's recorded approval (ask 732ce34b) · a173f36f9 (red) → 2f870ad44 (green) — next: P4 (`RELAY.md` §Model routing retirement).

- **P5** — 2026-12-04, phase P4 executed (docs): `RELAY.md` §Model routing no longer orders inheritance — the resolved-reference dispatch orders replace the retired stanza (`runner relay tiers <unit> --global <file> --project <file>`, one line per leg carrying `tier · model · thinking · source`, `thinking inherit` ⇒ omit `thinkingLevel`, a `RELAY REFUSAL —` exit 2 when the route cannot resolve, the operator's instruction as the only override), the check-table row describes the resolved line instead of the label pair, and the review-authority citation is carried verbatim · `docs(798): retire the relay inherit stanza` (this leg's phase commit: the reference + this doc's Evidence and obligation rows) — next: P5 (whole-unit verification).
  - Docs duty checked with the change: no README or docs page restated the superseded label block (`rg -ln "RELAY-TIERS" .` names only the unit doc, `src/relay/Packet.mjs` and its suite), the generated projection is fresh (E38's `--check` PASS), and `FEATURE_MAP.md` is untouched: this unit changes no entry point a user reaches, and the relay seam's own row was never seeded by #294 — recorded here rather than left implicit.
- **P6** — 2026-12-04, phase P5 executed (verification of the whole unit): `bun scripts/local-gate.mjs` PASS — 21 step(s) in 491s at this head (E45), the two red runs it took to get there and the two gate repairs they named are E41–E44; O5's guard count re-measured unchanged (5 occurrences / 4 files, all prose, zero dispatch code — E48) and the live `relay tiers` probe refuses closed on this unconfigured checkout (E49) · `chore(798): P5 whole-unit verification — changeset intent and the reading-coverage row` — next: the fresh-context final review (leg 6).

- **R1** — 2026-12-04, the fresh-context final review, attempt 1 of the ≤3 budget, `HEAD 1298e9077`, cycle 1 · verdict **BLOCKED** (two `fold` findings, both docs-only) · AC1–AC4 verified independently: `relay tiers` resolves both legs through the chain and merges the project route per key (live `--global`+`--project` probe → `execute: tier cheap · model nan/qwen3.6 · thinking medium · source commands.execute-phase` / `coherence-review: tier strong · model anthropic/claude-opus-4-5 · thinking high · source commands.review-change`, exit 0), refuses exit 2 with 0 bytes on stdout for an absent route, an `inherit`/absent model and an unreadable file (AC1) · the strong leg resolves `commands.review-change` and the `ORCHESTRATE.md` review-authority sentence is byte-identical to the base after reflow (AC2) · §Model routing's retired stanza is gone and the resolved-reference orders replace it (AC3) · `rg -n dispatch_relay packages/agentic-workflow/src` = 5 hits over 4 files, every one a comment or message string, no spawn/exec path, and the diff touches no `@jmfederico/pi-relay` or pi-web host file (AC4) · the blocker is docs currency, not behaviour: F1 and F2 both restate the retired label-only behaviour of `tiers`, which the unit's own `## Stops being true` names, and the docs-duty note under P5 concluded "no README or docs page restated the superseded label block" from a `rg "RELAY-TIERS"` sweep that could only ever match the block header, never the prose — this line is the errata for that conclusion, which is left in place per the append-only rule.
- **E52** — 2026-12-03, `runner test-impact --base a8e55ee1c` · exit 0 · `verdict: targeted`, `changed: 3`, `executable: 1`, `suites (2): scripts/cli-coverage.test.mjs, scripts/single-repo-leaks.test.mjs`, `sources: path`, `lsp: available` — the fold's honest impact set, run in full.
- **E53** — 2026-12-03, the suites that read the folded surfaces, each `exit 0`: `bun test scripts/cli-coverage.test.mjs` `9 pass 0 fail` (the documented-flag case included) · `bun test packages/agentic-workflow/test/cli.surface.test.mjs packages/agentic-workflow/test/cli.help.test.mjs` `30 pass 0 fail` · `bun test scripts/single-repo-leaks.test.mjs` `15 pass 0 fail` · `bun test scripts/normative-drift.test.mjs` `24 pass 0 fail` · `bun test scripts/doc-discipline.test.mjs` `21 pass 0 fail` · `bun scripts/check-skill-context.mjs` `PASS context budgets: 33 skills` and its `--routes` mode `PASS route budgets: 14 routes`.
- **E54** — 2026-12-03, the fold's negative pin — `rg -n "reads each leg's tier" .` · exit 1 · `0` matches (F1 and F2 both carried that sentence). The sibling sweep `rg -n "relay tiers|relay\.tiers"` outside frozen unit docs names only the resolved grammar (`RELAY.md:259`, `:334`, `lane.md:48`, the crate's own suite); `template/` carries no relay row; `rg -n "tier from the catalog|label-only|tier labels"` outside the frozen unit docs names only `bin/agentic-workflow.mjs:48`, a description that is still true (the tier does come from the catalog — the reference comes through the chain).
- **E55** — 2026-12-03, `bun scripts/local-gate.mjs` (run 1, at `2ffae2a8b` — the surfaces' own commit) · exit 1 · `local-gate: FAILED at version-parity-content` — `GATE REJECTION — changeset-coverage`: `@gtrabanco/pi-agentic-workflow ships changed content and the route is taken through skill entries, but 1 skill(s) this PR changed are declared by none of them: self-documenting-cli`.
- **E56** — 2026-12-03, the entry E55 named: `.changeset/798-relay-leg-tier-model.md` gained `"self-documenting-cli": minor` and its release-note bullet · `bun scripts/lint-changeset.mjs` · exit 0 · `ok 798-relay-leg-tier-model.md` · `bun scripts/version-parity-gate.mjs --content --base origin/main` · exit 0 · `VERDICT: PASS` (`@gtrabanco/pi-agentic-workflow` `changeset-intent`) · `f7a9b622a`.
- **E57** — 2026-12-03, `bun scripts/local-gate.mjs` (run 2, at `f7a9b622a`) · exit 1 · `local-gate: FAILED at root-suite` — `scripts/findings-corpus.test.mjs` `1199 !== 1197`: the review's two open rows were in the corpus' `findings` count, and R1's own mark had moved `reviewMarks` 203 → 204.
- **E58** — 2026-12-03, the re-pin E57 demanded, measured first at the folded tree with `bun scripts/findings-corpus.mjs` · `findings | 1197` (the fold returns the count the pin freezes — both rows left the table for `F1`/`F2`), `review-marks | 204`, `fold-annotated | 229`, `legacy-ledgers | 56`, `units | 314` · `scripts/findings-corpus.test.mjs`'s `reviewMarks` assertion re-pinned 203 → 204 with its growth recorded in the file's own count narration (the precedent for a leg's own `R` receipt is `bc1e12c2c` and `a30737cde`) · `bun test scripts/findings-corpus.test.mjs` · exit 0 · `17 pass 0 fail`.
- **E59** — 2026-12-03, `bun scripts/local-gate.mjs` (run 3, the validator, over the working tree this fold carries) · exit 0 · `local-gate: PASS — 21 step(s) in 497s`; the crate suite, the root suite (1216 tests: 1215 pass / 1 skipped), both node-compat steps, `version-parity-content`, `docs-generated-projection`, `skill-context-budgets`, `machine-ledger-commit` and `dependency-pin-gate` all green. Run with the four `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` variables unset, per the environment note in E45.
- **E60** — 2026-12-03, `runner verify docs/features/798-relay-leg-tier-model/SPEC.md` · exit 2 · `VERIFY REFUSAL — 3 violation(s)`, every one `cited-path-missing: cited path does not exist in the tree: .agentic-workflow/path-policy.json` — the three rows it names (E15, E22, E32) cite the file to state its **absence** (`DEGRADED — missing-config: shipped defaults in force`), and the check reads a backticked path as a claim. Nothing is missing from the tree and no plan row is stale; recorded rather than edited, because those are earlier legs' evidence lines and the log is append-only (the merged `docs/fix/734-log-session-subcommand-shape/SPEC.md` answers the same class today). `runner phase-lint` on the same doc · exit 0 · `verdict PASS`, fingerprint `938da5b6910f826b982870d27fc91f0529588ca178c5494648e9d6493c91bf4e` (the charter's, unchanged).
- **E61** — 2026-12-03, `bun scripts/local-gate.mjs` re-run at this fold commit itself (`d8190ca34`, clean tree, the same four variables unset) · exit 0 · `local-gate: PASS — 21 step(s) in 495s`. E59's PASS was observed over the same bytes before its record rows landed; this one is the receipt at the head a reviewer re-runs, and `runner gate-receipt run` binds it there.
- **F1** — 2026-12-03, folded in `2ffae2a8b`: S2 · `packages/agentic-workflow/README.md:52` — the crate's `relay` row re-describes `tiers` as the resolved reference (the cheap tier's `execute-phase` command route, the strong tier's review route, `--global`/`--project` in its usage cell, the fail-closed `RELAY REFUSAL —` named) instead of "reads each leg's tier from the catalog"; its mode list gains `closeout`, which the command has always accepted, and `src/runner/help.mjs`'s `relay` flag list gains the two config flags P3 added — the same defect at the flag-set surface, found while folding and repaired with it rather than left as a sibling survivor. Verified by E52–E54: `cli-coverage` 9/0 (the documented flag is a flag the command accepts), `cli.surface` + `cli.help` 30/0, and the negative pin at 0.
- **F2** — 2026-12-03, folded in `2ffae2a8b`: S2 · `skills/self-documenting-cli/references/lane.md:46` — §The Relay path now says the family resolves each leg's tier to the concrete model reference the conductor dispatches with, through the same fail-closed chain the passes use (a route that cannot resolve is a refusal, never an inherited model), instead of "reads each leg's tier". Verified by E54's 0-match sweep, the route budgets (E53) and the release intent's third skill entry that `version-parity-content` demanded (E56).

- **R2** — 2026-12-04, the fresh-context final review, attempt 2 of the ≤3 budget, `HEAD 4101a5555`, cycle 2 — run by leg 8, a context that wrote none of the folded lines · verdict **REVIEW-PASS** (0 open findings) · scope: attempt 1's two corrections and the evidence that moved — the three surfaces `F1`/`F2` rewrote, the help registry's flag list folded with `F1`, the negative pin, the release intent, the corpus pin — with AC1–AC4 carried from `R1` and their behaviours re-probed live rather than re-derived · **`F1` closed**: the crate README's `relay` row's usage cell now names all five `RELAY_MODES` verbs and all four flags `parseRelayArgs` accepts, and its prose says `tiers` resolves the concrete reference per leg, names the `--global`/`--project` configs, its `source` and the `RELAY REFUSAL —` exit 2 — checked against the parser (`PACKET_MODES` = check/budget/closeout, `CONFIG_MODES` = `tiers` only), and the registry's `relay` flag list now prints `--global`/`--project` (`help relay` output read, not asserted) · **`F2` closed**: the shipped `self-documenting-cli` reference describes the resolved reference and the refusal, and the retired sentence survives in no shipped surface (E54's pin re-run, 0 matches over `packages/`, `docs/`, `skills/`, `template/`; the only `tier from the catalog` hit left is `bin/agentic-workflow.mjs:48`, still true) · **AC1–AC4 re-probed** (E62): both legs resolve with a `source`, `thinking inherit` prints as the omit signal, an `inherit`/absent model and a malformed thinking level refuse exit 2 naming `$.commands.<route>`, the unconfigured checkout refuses with 0 bytes on stdout, the strong leg resolves `commands.review-change`, and `rg -n dispatch_relay packages/agentic-workflow/src` stays 5 hits over 4 files, every one prose (AC4) · **Acceptance unchanged**: `## Acceptance criteria` hashes byte-identically to the creation commit `c1a277c5d` (`sha256 90061a9387c5…`), so the frontmatter `ac-hash` binding still holds · **considered and dismissed, not a finding**: `path-guard --phase P5 --base a8e55ee1c` answers `protected-modification` on `scripts/findings-corpus.test.mjs` — that invocation is not a gate shape: the policy records are phase-scoped and the phase's base is its own start (794's `G13` recorded the same shape for a unit-wide range), the fold and this review own no phase, and the corpus re-pin is the pin's documented maintenance (745 E11, 757 E25, 794 E18/E23, and E58 here), measured at its head rather than asserted · the same cell's `pi-agentic-workflow.json5`/`CONFIG.md` `.json|.jsonc|.json5` mismatch stays dismissed on `R1`'s reasoning (an explicit path, so nothing resolves wrongly) · the review's own gate is the machine receipt at this record head — `.agentic-workflow/gate/gate-receipt.json`, produced by `runner gate-receipt run`, is its carrier and is never restated in this line (794's `G18` shape); the corpus re-pin it re-signs was measured first (E64) · the record itself and that re-pin change no reviewed byte, so the approval stands: a material change to the reviewed result reopens the gate inside the same budget.
- **E62** — 2026-12-04, attempt 2's own AC probes, five synthetic configs under a `mktemp` dir plus the unconfigured checkout, `bun packages/agentic-workflow/bin/agentic-workflow.mjs relay tiers 798-relay-leg-tier-model --global <file>`: both routes configured · exit 0 · `execute: tier cheap · model test/cheap-model · thinking low · source commands.execute-phase` / `coherence-review: tier strong · model test/strong-model · thinking high · source commands.review-change`, `catalog: …`, `verdict: PASS` · `thinking: "inherit"` on the cheap route · exit 0 · `thinking inherit` printed (the orders' omit signal) · `model: "inherit"` · exit 2 · `RELAY REFUSAL — execute leg: $.commands.execute-phase.model: the cheap tier's route holds no concrete model — configure it rather than inheriting the conductor's` · `thinking: "turbo"` · exit 2 · `RELAY REFUSAL — execute leg: $.commands.execute-phase.thinking: must be … got "turbo"` · no config · exit 2 · `RELAY REFUSAL — execute leg: $.commands.execute-phase: the cheap tier's route is not configured, …`, `2>/dev/null` answers `0` bytes, so no leg inherits silently (AC1, AC2, AC3's omit rule, AC4's no-bridge posture).
- **E63** — 2026-12-04, attempt 2's suites and sweeps at `4101a5555`, each `exit 0`: `bun test test/resolve-tiers.test.mjs test/relay-packet.test.mjs test/resolve-passes.test.mjs` `46 pass 0 fail` · `bun test scripts/relay-packet.test.mjs` `47 pass 0 fail` · `bun test scripts/findings-corpus.test.mjs` `17 pass 0 fail` · `bun test scripts/cli-coverage.test.mjs` `9 pass 0 fail` · `bun test scripts/single-repo-leaks.test.mjs` `15 pass 0 fail` · `bun test scripts/normative-drift.test.mjs` `24 pass 0 fail` · `bun test scripts/doc-discipline.test.mjs` `21 pass 0 fail` · `bun test packages/agentic-workflow/test/cli.surface.test.mjs packages/agentic-workflow/test/cli.help.test.mjs` `30 pass 0 fail` · `bun scripts/check-skill-context.mjs` `PASS context budgets: 33 skills` and `--routes` `PASS route budgets: 14 routes` · `runner gate-receipt verify` `GATE RECEIPT — status: current`, `verdict: pass`, bound to `head_sha 4101a5555…`.
- **E64** — 2026-12-04, the corpus measurement this review's own `R2` mark moves, measured before the pin: `bun scripts/findings-corpus.mjs` · `findings | 1197`, `review-marks | 205`, `legacy-ledgers | 56`, `fold-annotated | 229`, `units | 314` · `scripts/findings-corpus.test.mjs`'s `reviewMarks` assertion re-pinned 204 → 205 with its growth recorded in the file's own count narration (the pin's documented maintenance: 745 E11, 757 E25, 794 E18/E23, this unit's E58) · `bun test scripts/findings-corpus.test.mjs` · exit 0 · `17 pass 0 fail`.
- **E65** — 2026-12-04, the delivery leg's integration: `git merge --no-ff origin/main` (`d5dae4607`, 45 commits over the merge base `853e32612`, 794's #797 among them). Two textual conflicts, both resolved as unions, never as a pick: `docs/fix/646-docs-skills-reconciliation/second-read.md` keeps both units' pre-spec rows (794's and this unit's, in path order), and `scripts/findings-corpus.test.mjs` re-pins on the **merged tree's own** reading — `bun scripts/findings-corpus.mjs` after the resolution answers `findings | 1197`, `review-marks | 208`, `legacy-ledgers | 56`, `fold-annotated | 229`, `units | 315`, i.e. the 203 base plus 794's `R1`–`R3` (all `main`'s own 206 can show) plus this unit's `R1`/`R2` (all this branch's own 205 can show) — so `bun test scripts/findings-corpus.test.mjs` exits 0 with `17 pass 0 fail`. The generated projection's driver resolved `docs/generated/units.md` to the incoming file and it was then re-emitted from the merged tree: `bun scripts/docs-generate.mjs` · exit 0 · `Files: 1 written · 0 deleted · 2 unchanged`, `Roadmap: docs/ROADMAP.md — unchanged`, `verdict: PASS`. Merge commit `738c956e2`.
- **E66** — 2026-12-04, the gate at the integrated head `738c956e2` with the four `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` variables unset (E45's environment note): `bun scripts/local-gate.mjs` · exit 0 · `local-gate: PASS — 21 step(s) in 488s` — the crate suite, the root suite (1223 tests: 1222 pass / 1 skipped), both node-compat steps, `version-parity-content`, `docs-generated-projection`, `skill-context-budgets`, `findings-corpus` and `dependency-pin-gate` all green on the merged tree.
- **E67** — 2026-12-04, the push and the PR: `git push -u origin fix/798-relay-leg-tier-model` · exit 0 · its pre-push hook re-ran the offline subset over the push range — `local-gate: PASS — 19 step(s) in 482s` — and **[#801](https://github.com/gtrabanco/agentic-workflow/pull/801)** opened against `main` (`gh pr create --base main --head fix/798-relay-leg-tier-model`), body per the repository's PR template: the Fix section, the verification list naming E66's run, the reviewer notes for the integration's two union resolutions and the review history, and the evidence pack rendering AC1–AC4 with the commands and the pasted observed output.
- **E68** — 2026-12-04, the roadmap row settled through the crate's typed writer (the 794 `E16` shape): `roadmap read docs/ROADMAP.md --nn 798 --json` answered revision `75e4dd65…`, then `roadmap docs/ROADMAP.md rowUpsert` with status `done · [#801](https://github.com/gtrabanco/agentic-workflow/pull/801)` and the slug, depends-on and summary cells carried through unchanged · receipt `pass`, Before `75e4dd65` · After `071abaff`, CAS `expected` honoured. Validator: `roadmap-settle --root .` · exit 0 · `Roadmap-settle: 312 unit docs checked · 0 fix docs skipped · verdict: PASS · violations: 0`.
- **E69** — 2026-12-04, the AC demonstrations re-probed at the integrated head (the rows the PR's evidence table pastes): `relay tiers 798-relay-leg-tier-model --global <both routes>` · exit 0 · `execute: tier cheap · model nan/qwen3-coder-30b · thinking medium · source commands.execute-phase` / `coherence-review: tier strong · model nan/glm-5.2 · thinking high · source commands.review-change` (AC1, AC2) · the same command against a config routing only `execute-phase`, and against the unconfigured checkout · exit 2 each · `RELAY REFUSAL — coherence-review leg: $.commands.review-change: the strong tier's route is not configured, …` / `… $.commands.execute-phase: …`, `2>/dev/null` answers `0` bytes (AC1's refusal half) · `rg -c "otherwise omit both and inherit" skills/unit-lane/references/RELAY.md` · exit 1 · count `0` (AC3) · `rg -c dispatch_relay packages/agentic-workflow/src` · `5` hits over `4` files, all prose (AC4) · `rg -c "ORCHESTRATE.md" skills/unit-lane/references/RELAY.md` · `1` (AC2's citation half) · `bun test packages/agentic-workflow/test/resolve-tiers.test.mjs packages/agentic-workflow/test/relay-packet.test.mjs` `46 pass 0 fail` and `bun test scripts/relay-packet.test.mjs` `47 pass 0 fail` · the crate suite's own full run without the `env -u` step reproduces the known embeddings failure (9 cases in `doc.query`/`doc.hybrid`, `unavailable-embeddings-not-indexed`), and those two files with the variables unset answer `53 pass 0 fail`, so the failure is the host's exports and not this tree.
- **E70** — 2026-12-04, `runner verify docs/features/798-relay-leg-tier-model/SPEC.md` at this head · exit 2 · `VERIFY REFUSAL — 4 violation(s)`: E60's three `cited-path-missing` rows (the `.agentic-workflow/path-policy.json` absence statements, unchanged) plus one new one — `receipt-malformed-head: receipt line carries a truncated sha` on `R2`'s own line, because that line cites the acceptance-section hash as `sha256 90061a9387c5…` and the verifier reads any elided hex on an `R`/`G` receipt line as a truncated receipt head (the 2026-09-24 fabricated-mark rule). It is a record artifact, not a stale or fabricated receipt: `R2`'s HEAD citation resolves (`git rev-parse 4101a5555`), the acceptance hash is recomputable from the `## Acceptance criteria` section, and no gate step reads this check. Left in place — the log is append-only and `R2` is a review receipt — and recorded here so the next reader does not read it as new.

- **E71** — 2026-12-03, attempt 3's own evidence, every command below run on this tree at `650bddbb8` with the four `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` variables stripped: the frozen acceptance re-derived — `acceptanceState` over the unit doc answers `state: match`, `declared` = `computed` = the frontmatter `ac-hash`, so the binding still holds · the corpus measured **before** this line's own mark lands — `bun scripts/findings-corpus.mjs` · `findings 1197`, `review-marks 208`, `legacy-ledgers 56`, `fold-annotated 229`, `units 315`, so the merged-tree pin `738c956e2` E65 records still reproduces · the two retired claims swept over the shipped surfaces — `rg -c "reads each leg's tier" packages/ skills/ template/` and `rg -c "omit both and inherit" packages/ skills/ template/` · 0 each, their only survivors being this unit's own frozen record and its pre-spec, so `F1`/`F2`'s outcome holds even though the machine declaration is missing (row note 6 below) · `runner verify docs/features/798-relay-leg-tier-model/SPEC.md` · exit 2 · **5** violation(s): one `receipt-malformed-head` on `R2`'s line plus **four** `cited-path-missing`, the fourth contributed by `E70`'s own backticked citation of the absent policy path (the errata this review records) · `resolve-passes` · every pass floors to `spawn: inline` on this checkout (no `commands.execute-phase` route configured), so the pack ran isolated at the orchestrator's model — the degrade stated, never silent · the review's own verify pass re-ran the named suites over this tree: `bun test test/resolve-tiers.test.mjs test/relay-packet.test.mjs test/resolve-passes.test.mjs` `46 pass 0 fail`, `scripts/relay-packet.test.mjs` `47 pass 0 fail`, `scripts/findings-corpus.test.mjs` `17 pass 0 fail`, `scripts/cli-coverage.test.mjs` `9 pass 0 fail`, `scripts/normative-drift.test.mjs` `24 pass 0 fail`, and its mutation proof (a swapped `strong` route, an inheriting absence, a hardcoded `thinking`, a dropped `source`) turned the suite red 7 / 1 / 3 / 1 before the tree was restored and re-green · `gate-receipt verify` at this head · `status: current`, `verdict: pass`, 21/21 checks, so the gate evidence is the machine receipt and no gate step is red.
- **R3** — 2026-12-03, the fresh-context final review, attempt 3 of the ≤3 budget, `HEAD 650bddbb8`, cycle 3 — run by leg 10, a context that wrote none of the integrated bytes · verdict **REVIEW-PASS** (0 open blocking findings) · scope: the whole relay result at the PR head, focused where the evidence moved — the integration `738c956e2` (`origin/main` `d5dae4607`, 45 commits, both hand resolutions reviewed: the `second-read.md` union keeps 794's and this unit's rows in path order, and the corpus pin matches a fresh measurement), the delivery `650bddbb8`, and `R2`'s two corrections re-verified at their cited locations rather than re-derived · **the axes that apply ran isolated** (`review-code`, `review-security`, `review-verify`, `review-perf`, then one `review-implementation` classifier over the fused table) at the orchestrator's model per `resolve-passes`' inline floor; `review-design`/`review-a11y`/`review-seo` skipped (no UI or web surface), `review-brand` skipped (the project declares no brand doc; CLI copy was judged under `review-code`'s conventions item) · **AC1–AC4 re-demonstrated at the integrated head**, not carried: both legs resolve with their `source`, `thinking inherit` prints as the orders' omit signal, an absent route / an `inherit` model / a malformed thinking level / an unreadable config each refuse exit 2 naming the JSON path with 0 bytes on stdout, the strong leg resolves `commands.review-change`, the retired stanza pins at 0 over `packages/`, `skills/` and `template/`, `ORCHESTRATE.md` stays cited once in §Model routing (AC2), and `dispatch_relay` stays 5 prose hits over 4 crate files with no dispatch path (AC4) · **`F1`/`F2` re-verified closed at their cited locations** (`packages/agentic-workflow/README.md`'s `relay` row and `src/runner/help.mjs`'s flag list; `skills/self-documenting-cli/references/lane.md` §The Relay path), with their two sweeps re-run to 0 survivors over the shipped surfaces · **eight findings, none persisted, none blocking** — the classifier's table and the dispositions are in this review's report: five report notes (a config-scope fault labelled with the first leg's name; the unread `resolved`/`tiers` return shape; the unconsumed `TIER_COMMANDS` export; the block's grammar carrying no `normative-surfaces@1` row, trigger = the next unit touching that grammar; the static import's +26 ms on the repo script's non-tier modes), one **owner-routed proposal with its trigger** (the `tiers` block prints a routing config's `model` verbatim on a plain-text channel, and `isModelReference` rejects whitespace but not C0/C1/DEL — a real new exposure, but no single-owner source fails: AC1 names malformed *routes*, O1–O5 are `verified`, the gate is green, and no `fix-now` row is open, while the value comes from a config the operator already controls and whitespace rejection blocks any line or cell forgery; the classifier read the ladder as forbidding a taste grade for output neutralisation and escalated it to `fix-now`, and this disposition applies `CLASSIFY.md`'s derived blocking gate and the relay completion gate instead — recorded, never dropped: the next unit printing a routing-config value on a plain-text surface, or the first untrusted-config consumer, tightens the validator and adds the case), and two **`workflow` advisories** whose axis owner accepts only `report-only` (`FOLDING.md` assigns the fold's missing `swept:` declaration exactly that axis, so the pin stays prose-in-`E54` and unrunnable by `promise-coherence` — the sweeps themselves re-run to 0; and the `E70` tally, corrected in this line's errata rather than in place) · **errata for `E70`**: at `650bddbb8` the command answers **5** violations with four `cited-path-missing`, because `E70`'s own backticked citation of the absent policy path is the fourth — the line is not self-stable, and any appended correction adds another such citation; the conclusion `E70` carries (pre-existing, docs-only, no delivery blocker) is unchanged and the line is left as written, per the append-only rule · **acceptance**: the `## Acceptance criteria` section re-derives to the frontmatter `ac-hash` and is byte-identical to the creation commit `c1a277c5d`, so nothing reopens · **gate**: the machine receipt is this review's carrier — `gate-receipt verify` answered `current` + `pass` (21/21) at the reviewed head, and the corpus pin is re-measured here rather than asserted (E71) · **manual**: pi-web's live `dispatch_relay` consent gate (AC4's runtime half, never exercised by a review), whether the resolved model ids exist in a host's catalog (every probe here and in the record used synthetic ids), and the 21-step gate under both runtimes (consumed from the receipt, not re-executed in this leg).

## Next

No work remains in the unit: P1–P5 are closed, cycle 3's `REVIEW-PASS` (`R3`) stands as the last attempt of the budget, `origin/main` is integrated on the branch (E65), the gate is green on the merged tree and its receipt verifies `current` + `pass` at the reviewed head, **[#801](https://github.com/gtrabanco/agentic-workflow/pull/801)** is open against `main`, and its roadmap row is settled to `done · [#801]` through the writer (E68). What is left is the ladder, not the work: the SHA-bound REVIEW-PASS receipt, `/audit-pr 801` (the merge gate that consumes it) and the merge — all three run in the same leg and their outcomes land in the packet's baton, because this document is the receipt's signed surface and cannot be edited after the producer run (794's `## Next` shape). Execution ran as pi-web Relay legs, one phase or one close-out step per leg (decisions.md D6). `runner verify`'s `cited-path-missing` refusals are the absence statements `E60` records, re-counted by `E71` and `R3`: pre-existing, docs-only, no delivery blocker.

## References

- [#798](https://github.com/gtrabanco/agentic-workflow/issues/798) — the forge issue this unit delivers (branch `fix/798-relay-leg-tier-model`).
- [docs/pre-spec/2026-12-03-798-relay-leg-tier-model.md](../../pre-spec/2026-12-03-798-relay-leg-tier-model.md) — the request's own pre-spec record.
- [packages/agentic-workflow/src/passes/resolve.mjs](../../../packages/agentic-workflow/src/passes/resolve.mjs) — the fail-closed chain's one owner (issue #201 S2) through which the tier resolution flows.
- [skills/unit-lane/references/RELAY.md](../../../skills/unit-lane/references/RELAY.md) — the leg contract's owner; §Model routing is the stanza this unit supercedes.
