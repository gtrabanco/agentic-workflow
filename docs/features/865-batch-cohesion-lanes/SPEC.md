---
# type: feature
# scope: medium
# ac-hash: ca3d9922ff0981810c3c91fea873c17a299d64a7b901af3f157063e7f9dfb351
# roadmap_summary: <one line shown in the roadmap's Summary/Notes cell; unset falls back to the One-line>
---

# 865 — batch-cohesion-lanes

> One-line: the batch planner splits a lane whose batched issues' declared/diffed file tokens are disjoint into collision-free sub-groups (`cohesion-split` reason rows), hub carriers (tokens claimed by ≥3 lane-mates) staying serialized, with the hub-isolation question measured default-off — issue #865, the upgrade path #837's decision rule prescribes once its probe won.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"glm-5.3-flash","version":"z.ai/glm-5.3-flash"}}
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

Requirements cut from issue #865 §What the unit delivers, in the issue's own order; each quotes the requester's words verbatim.

**S1 — Cohesion-aware sub-grouping in the planner.**
> In the planner's `assignBatches()` (or its own module beside it — one module, one suite, IR11): after the file-overlap pass collects claimed file tokens per batched issue, compute the fine-grained sub-grouping per lane; when a lane's issues' token sets are provably disjoint at the batch level, the plan adds one reason row per subgroup rather than serializing the lane whole.

**S2 — Sub-group polish: an additive reason kind naming the split.**
> Sub-group polish: a `reason.kind` naming the subgrouping (`cohesion-split`) + `reason.detail` naming the hub token that gated any residual serial pair — no new policy vocabulary; only closed-vocabulary additive entries in the @4 document (854's precedent).

**S3 — Hub isolation stays measured and default-off.**
> The hub isolation stays a measured, config-gated, default-off feature until the measured wave delta shows a recurring benefit (the tier-cost evidence bar from #360).

**S4 — Deterministic, no LLM.**
> No LLM in the computation: deterministic on the same declared/diffed token sets that #854's file-overlap pass already reads.

## Impact

- **Consumers of this unit:** the `batch-plan@4` envelope's readers — `workflow-status` (the sensor), the batch-scheduler skill's PLAN.md interpretation, and any consumer validating reason kinds against `BATCH_REASON_KINDS` (strict Ajv in the schema package). A new reason kind is additive; every consumer's closed-set check must accept it without a field change (the #854 precedent: "Vocabulary only — no field, so the version stays where it is").
- **What this unit consumes:** `fileClaims` — the declared/diffed token sets the #854 overlap pass already reads (`packages/agentic-workflow/src/batch-scheduler/index.mjs`, the `sharesNoSurface`/`fileClaims` region); the lane model's `surfaces`.
- **What stops being true:** nothing is deleted — the change is strictly additive (a lane that cannot split behaves exactly as today). The prose in `packages/agentic-workflow-schema/README.md` naming the reason-kind set, and `skills/batch-scheduler/references/PLAN.md` if it enumerates kinds, must gain the new entry in the same PR (documentation currency).
- **Live on the other side:** the committed CANONICAL fixture vectors in the schema package — extending them is a schema-package test-surface change (`batch-plan.test.mjs` validates the vectors), coordinated in this unit, not a separate one.

## Surfaces

- packages
- scripts
- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `BATCH_REASON_KINDS` (schema package) | the additive `cohesion-split` entry exported and Ajv-validated | landed — P2 |
| `batch-plan@4` CANONICAL fixture vectors | the file-token surface added so vectors exercise the cohesion split | landed — P2 |
| `batch-scheduler` planner | the sub-grouping pass emitting the new reason rows | landed — P3 |
| `docs/workflow/TIER_COST.md` | the measured wave-delta evidence row | landed — P4 |
| issue #837 | the probe-receipt comment + its roadmap/fix-index status row | landed — P5 (#837 carries no roadmap row: probe-only, closed; the comment landed at #837 comment 7759803806) |
| probe module in `scripts/` | graduated only if its suite takes it (the issue's condition) | not graduated — the pass lives in the planner's own module + suite (P3) |

## Non-functional requirements

The project charter declares no `Standing requirements` list; per the template's degradation rule this section records that absence and answers from the request alone:

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| charter standing list | every surface | n/a — the charter names no standing list (slot absent) |
| determinism | the planner's sub-grouping pass | covered — S4 pins no-LLM, same token derivations as #854; the suite asserts deterministic output |
| error states | the planner | covered — an untokenizable issue is held to its lane key (the probe's conservative rule), never a silent drop |
| observability | the planner | covered — every split/pair emits a declared reason row with the gating hub named (S2) |

## Retirements

Strictly additive unit — nothing is removed. The computed surface inventory answer: every added surface (the `cohesion-split` reason kind, the sub-grouping pass, the fixture vectors, the optional `scripts/` probe module) has its named consumer in this same unit (the planner emits, the schema validates, the plan document reads) — no orphan state is created; `runner residual-classify --inventory --base main` at the plan step prints the receipt.

## Non-goals

- Never: unpublish existing vocabularies to suit a partition (IR11/IR6); never a policy in the sensor beyond the drafted facts vs. available lane occupancy.
- Never: hub-dropping without a measured coordination verdict (that's the default-off scope of this unit's step 3).
- No LLM, no chat: the same deterministic file-token derivations that feed the file-overlap pass, just used for less-serial partitioning.

## Acceptance criteria

Induced from the issue's scenarios (issue #865 §Acceptance criteria — the request's own cut, each command-verified):

- **AC1** — Red-first: the pair sets/the two sub-grouping invariants committed as a suite before the implementation (including a hub case reproducing the 2-wave batch-1 form).
- **AC2** — Only additive closed-vocabulary entries + one module; the probe's code — if graduating — enters `scripts/` with its sibling suite in the same unit.
- **AC3** — The planner's new subgrouping reason rows are recognizable by the batch-plan schema's validation (strict Ajv) and every ungrouped pair case produces a declared reason with the gating hub named.
- **AC4** — Measure-first: before default-on, one measured run on the live plan shows the subgroup lift a lane's issues run under existing hub semantics and the delta is recorded in docs/workflow/TIER_COST.md evidence — the 837 probe receipt is the design input, not the acceptance proof.
- **AC5** — The committed CANONICAL fixture gains the file-token surface so the #837-designated substrate becomes a real cohesion fixture.
- **AC6** — The #837 issue receives the probe receipt pointer as a comment and its own status row updated (the decision rule speaks).

## Risk tier

- **Tier** — `standard` · **Task Size** — understood + contained risk + resumable from diff (verdict recorded in the unit's Log: `runner ceremony tier classify` on the empty branch diff, 2026-12-16)
- **Named high-risk item** — none — not a high-tier unit

## Future

- 2026-12-16 · open — *Hub-dropping (isolating hub carriers into their own serial chain) as a measured, config-gated behavior* — the issue scopes it default-off until the measured wave delta shows a recurring benefit; this unit lands the measurement (AC4), the behavior flip is its own unit if the delta recurs.

## Future cost

- Every future reason-kind addition must keep `BATCH_REASON_KINDS`, the README prose naming the set, and the fixture vectors in one train (who it binds: any unit touching `packages/agentic-workflow-schema/src/batch-plan.ts` or the planner).
- The hub threshold (≥3 lane-mates) is a recorded constant of the probe receipt; a future change to it re-runs the measurement (AC4's evidence bar), never a silent retune (who it binds: any unit touching the sub-grouping pass).

## Applicable tests

- `packages/agentic-workflow-schema/test/batch-plan.test.mjs` — the CANONICAL vectors' strict Ajv validation gains the cohesion-split cases (red-first, AC1/AC5).
- `packages/agentic-workflow-schema/test/batch-scheduler.test.mjs` — the planner's suite gains the sub-grouping invariants and the hub case (red-first, AC1/AC3).

## Known pre-existing issues

- `runner memory probe` reports `session-ambiguity` degraded (2026-12-16) — does-not-affect (memory bookkeeping only; recorded in Evidence per the probe's instruction).
- `runner setup-env --check` reports bun 1.5.0 behind the `.bun-version` pin and a missing `.serena/project.local.yml` (2026-12-16) — does-not-affect (environment tooling version drift; the repo's own gate runs under either runtime by design).

## Tasks

- P1 — Sub-grouping invariants as a red-first suite: the two invariants (disjoint token sets split into collision-free sub-groups; a pair sharing a hub token claimed by ≥3 lane-mates stays serialized with the hub named) plus the hub case reproducing the probe's 2-wave batch-1 form, committed alone and observed failing (validator: `bun test packages/agentic-workflow-schema/test/batch-scheduler.test.mjs` exits non-zero on the missing module/behaviour)
  (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow-schema/test/batch-scheduler.test.mjs
- P2 — Additive closed-vocabulary entries in the schema package (`cohesion-split` reason kind) + CANONICAL fixture vectors gaining the file-token surface, with their strict-Ajv validation cases (validator: `bun run test` in packages/agentic-workflow-schema exits 0)
  (Implements: S2, S1)
  - Relevant files: packages/agentic-workflow-schema/src/batch-plan.ts, packages/agentic-workflow-schema/test/batch-plan.test.mjs, packages/agentic-workflow-schema/README.md
- P3 — The sub-grouping pass in the planner (the design step's decision, issue-constrained to one module + one suite): compute per-lane token disjointness, emit `cohesion-split` reason rows, hold untokenizable issues to their lane keys, name the gating hub on any residual serial pair; graduate the #837 probe into `scripts/` with its sibling suite (validator: `bun test packages/agentic-workflow-schema/test/batch-scheduler.test.mjs` exits 0 — green after the red)
  (Implements: S1, S4)
  - Relevant files: packages/agentic-workflow/src/batch-scheduler/index.mjs, packages/agentic-workflow-schema/test/batch-scheduler.test.mjs, scripts/cohesion-probe.mjs
- P4 — Measure-first: one measured run on the live plan (`runner batch-scheduler --no-state` against the real work graph) recording the wave delta under existing hub semantics into `docs/workflow/TIER_COST.md` evidence (validator: `rg -c 'cohesion' docs/workflow/TIER_COST.md` exits 0 with count ≥ 1)
  (Implements: S3)
  - Relevant files: docs/workflow/TIER_COST.md
- P5 — Close the loop with #837: post the probe-receipt pointer comment and update its status row (validator: `gh issue view 837 --json comments` exits 0 and lists the probe-receipt comment)
  (Implements: S3)
  - Relevant files: docs/ROADMAP.md
- P6 — Verification: both packages' suites + the root gate green at close (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S2, S3, S4)

### Planning evidence

Ledger embedded here (S/M unit). One row per Engineering claim:

| id | claim | evidence | source | confidence | verdict |
|---|---|---|---|---|---|
| PE1 | The planner's overlap pass reads `fileClaims` per batched issue and the cohesion split consumes the same derivation | read at packages/agentic-workflow/src/batch-scheduler/index.mjs (the `sharesNoSurface`/`fileClaims` region + `assignBatches()` fixpoint, lines ~1290–1410) | repository | high | planned |
| PE2 | The probe's lift (22 planner waves → 8 token-colored → 5 hub-dropped) is real on the live plan and conservative (9 untokenizable issues held to lane keys) | issue #865 §Probe receipt (verbatim table, HEAD 62271f53b0dd) + docs/LOGS.md:11292 | request | high | planned — re-measured at P4 |
| PE3 | Adding a reason kind is additive-only: `BATCH_REASON_KINDS` is vocabulary, no field, version stays at 4 | packages/agentic-workflow-schema/src/batch-plan.ts:40–54 (#854 precedent comment) | repository | high | planned |
| PE4 | The committed CANONICAL fixture carries no file-token/dependency structure (contract-only) | issue #865 §Probe receipt substrate note | request | high | planned — fixed at P2 (AC5) |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| OB1 | S4 (no LLM) | the sub-grouping pass is deterministic on the same token derivations as #854 | P3 | P3 | planner module | `bun test packages/agentic-workflow-schema/test/batch-scheduler.test.mjs` | the suite's determinism case | verified |
| OB2 | S2 (additive vocabulary) | `cohesion-split` enters `BATCH_REASON_KINDS` + README prose in one PR; version stays at 4 | P2 | P2 | schema package | `bun run test` (schema pkg) | strict-Ajv case accepting the new kind | verified |
| OB3 | S3 (default-off) | no behavior flip before the measured delta is recorded in TIER_COST.md | P4 | P4 | the unit's evidence | `rg cohesion docs/workflow/TIER_COST.md` | the measured row with the command cited | verified |
| OB4 | AC1 (red-first, IR4) | the invariant suite lands alone, observed failing, before the implementation | P1 | P1 | the suite | `scripts/red-first.mjs` at the gate | the Log's E lines naming both SHAs | verified |

## Triaged steps

> Paste the `## Triaged steps` block from `runner unit-route --triage 865-batch-cohesion-lanes`
> here verbatim. This block is the machine's authoritative step list; the lane
> never re-derives or reorders it (owner: `skills/unit-lane/SKILL.md` §Turn contract).

```text
TRIAGE — 865-batch-cohesion-lanes (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: release: small scope
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: bootstrap-needed — no packet at .agentic-workflow/relays/865-batch-cohesion-lanes
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/865-batch-cohesion-lanes/ (charter → docs/features/865-batch-cohesion-lanes/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 865-batch-cohesion-lanes P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/865-batch-cohesion-lanes/status.md then dispatch_relay(packet: ".agentic-workflow/relays/865-batch-cohesion-lanes", leg: "1") as the final action · legs: 7 = 6 phases + 1 coherence review
```

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed
yet. A folded row leaves this table and becomes a `## Log` line. Rows are appended
by `review-change` and `triage-issue` — the writers the `review-findings` truth
class of the ownership map (`skills/pre-execution-review/references/LEDGERS.md`)
declares; this section is that ledger's collapsed carrier, never a second ledger,
and no other writer touches it.

The carrier grammar (`findings-table@1`): the OPEN rows only, appended by
`review-change` and `triage-issue`. A folded row leaves the table and becomes a
`## Log` line, so this table never grows a history column.

```text
findings-table@1
column | shape | what it holds
id | F<n> | the stable finding id a fold and a log line cite
target | S<n> · <file>:<line> | the requirement or the location the finding names
axis | <axis> | the review axis that found it
severity | BLOCKER \| CRITICAL \| WARNING \| SUGGESTION | the published ladder (meanings owned by `skills/review-implementation/references/CLASSIFY.md` §Severity ladder): `BLOCKER` requires a reproducer and is never a conversion target
impact | blocking \| docs-only \| report-only | whether the finding affects behaviour, only documents, or nothing that blocks: `blocking`/`docs-only` for a `BLOCKER`, and `report-only` for a pre-existing advisory, which never earns a correction round
class | product \| plan \| source \| environment \| runtime \| workflow | the owner that repairs it; `workflow` names the workflow's own scaffold, gate or carrier and is `report-only`, routed upstream (issue #698)
route | fold \| replan-in-unit \| decision-required \| product owner — … \| <free prose> | where the row goes; the router reads this column's head first (`agentic-workflow unit-route`), and `class` names the owner that repairs it
```

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

L1 | 2026-12-16 | request | "feat(batch-scheduler): cohesion-aware lane refinement — the #837 probe reproduced the paper's latent-parallelism lift (2606.00953)" — issue #865 read verbatim via the guarded forge route; §What the unit delivers (1)–(4) became S1–S4, §Acceptance criteria became AC1–AC6 verbatim.
E1 | 2026-12-16 | `runner ceremony tier classify` | exit 0 | `"tier": "standard"`, reason_kind `empty-change` (fail closed upward on the empty branch diff), task_size: understood/contained/resumable, ceremony unit-doc — verdict copied into `## Risk tier` | tier classify
E2 | 2026-12-16 | `runner memory probe` | exit 0 | MEMORY PROBE — degraded: `session-ambiguity` failed (ambiguous_active_runtime_sessions 1 finding, sync_target_closed_space 20 findings); all other checks ok (engram 3.7.2) — recorded per the probe's instruction; degraded said once here | memory probe
E3 | 2026-12-16 | `runner setup-env --check` | exit 1 | MISS bun 1.5.0 behind the .bun-version pin (1.4.4); MISS serena-local-override (.serena/project.local.yml absent, PE-010); ok uv/serena/engram/pi/gentle-engram — recorded as a known pre-existing issue (environment tooling; the gate runs under either runtime by design) | setup-env
E4 | 2026-12-16 | `runner unit-route --triage 865-batch-cohesion-lanes` | exit 0 | block pasted verbatim into `## Triaged steps` (steps research→docs, Fused design+plan, relay bootstrap-needed, seam ask) | unit-route
E5 | 2026-12-16 | `runner phase-lint docs/features/865-batch-cohesion-lanes/SPEC.md` | exit 0 | verdict PASS, 6/6 phases, fingerprint 46fe51d571a0c3b27d495ca7b19283e2ed6e3dd0ea027fae9a8009c4e3d6dc2f (after fixing P3's either/or + scripts-glob entry and P4/P5's outcome-less validators) | phase-lint
E6 | 2026-12-16 | `runner unit-doc 865-batch-cohesion-lanes validate` | exit 0 | `{"ok":true,"violations":[]}` (after the obligation rows moved open → planned per the LEDGERS vocabulary) | unit-doc validate
E7 | 2026-12-16 | `runner charter state --guide AGENTS.md --slots "Active objective,Standing requirements"` | exit 1 | both slots `slot absent` — the project-headlight read degrades out loud; recorded as CLAIM-004, the alignment question skipped per DESIGN.md's `slot absent` path | charter state
E8 | 2026-12-16 | `runner residual-classify --inventory --base main` | exit 0 | `{"contract":"residual-classify-inventory@1","rows":[]}` — the strictly-additive receipt; no retirement tasks | residual-classify
E9 | 2026-12-16 | sha256 of `## Acceptance criteria` (sectionText semantics) | exit 0 | `ca3d9922ff0981810c3c91fea873c17a299d64a7b901af3f157063e7f9dfb351` — frozen into the frontmatter `ac-hash:` after the fused design+plan pass; the bun-module resolution needed `bun install` + a schema-package `bun run build` first (worktree fresh-clone residue) | ac-hash freeze
E10 | 2026-12-16 | fused design+plan pass (one investigate→orient→ask→decide loop, carriers separated) | exit 0 | provenance search receipt: sources.md INV-001…INV-014 + CLAIM-001…CLAIM-010 all confirmed; ask backlog empty (`none` recorded in decisions.md); the placement decision recorded as the dated assumption + D-placement; AC freeze E9 | design+plan
P1 | 2026-12-16 | progress | unit start: pre-spec + SPEC + triage + fused design/plan done on branch feat/865-batch-cohesion-lanes; commit 04bd1ecfb — next: /execute-phase P1 (tier: cheap) after the owner answers the relay-vs-inline ask
E11 | 2026-12-16 | red-first suite committed alone at 4b103b539 | `bun test packages/agentic-workflow-schema/test/batch-scheduler.test.mjs` exit 1 | RED observed on the four new cohesion cases (X1 disjoint split into sub-groups, X2 `cohesion-split` reason row per split member, X3 hub ≥3 lane-mates serialized with the hub named, X4 disjoint rows not queued behind the hub lane) while all 114 existing cases stay green — 4 fail · 114 pass · 118 tests | P1 red
  justifies: the sub-grouping invariants are the observable contract the plan document's readers depend on (input token sets → the reason rows a lane's members carry), stated before the implementation exists
E12 | 2026-12-16 | `path-protection-records@1` row recorded in decisions.md for the suite | parses `ok: true` | the protected test path's edit is justified by P1 (AC1's red-first suite) — no existing assertion relaxed, cases appended only | P1

E13 | 2026-12-16 | `cd packages/agentic-workflow-schema && bun run test` | exit 1 (only the four P3 red cases, X1–X4) | P2 landed at 779af40d2: `BATCH_REASON_KINDS` + the draft-07 enum gain `cohesion-split` (version stays 4), the `cohesion-split` strict-Ajv admission case passes, the CANONICAL fixture carries a `cohesion-split` row naming its sub-group and the gating hub; 1227 pass · 4 fail (X1–X4, red by design until P3) | P2 green
E14 | 2026-12-16 | `runner skill-context` + `runner skill-context --documents` + `runner docs-generate --check` + `bun test packages/agentic-workflow-schema/test/normative-drift.test.mjs packages/agentic-workflow-schema/test/vocabulary-parity.test.mjs` + `bun scripts/red-first.mjs` | all exit 0 | the cohesion-split wording reached PLAN.md's reason-kind row + constraint 6, SKILL.md's guardrail, README/SKILLS rows and the schema description; the batch-scheduler budget re-based to ceil(3276×1.1)=3604 / ceil(4063×1.1)=4470 (growth source issue #865), docs/generated/units.md re-projected, drift/parity 62 pass, red-first PASS | P2 gates
E15 | 2026-12-16 | `bun test packages/agentic-workflow-schema/test/batch-scheduler.test.mjs` + `cd packages/agentic-workflow-schema && bun run test` | 118 pass · 0 fail · 1231 pass · 0 fail | P3 landed at bc5a2a656 + 64ef204b1: `refineLanesByCohesion` in `packages/agentic-workflow/src/batch-scheduler/index.mjs` splits each `(batch, surface)` lane group into collision-free sub-groups (greedy colouring over the same `fileClaims` the #854 overlap pass reads), a hub token claimed by ≥3 lane-mates keeps its claimants in one serial sub-group with the hub named in the detail, an untokenizable issue joins the hub sub-group (or the first one) — never dropped; a split lane carries the sub-group key (`docs#1`, `docs#2`) so its rows' `lane` equals the surface; a lane with nothing to split keeps today's shape; every split member's `reason.kind` is `cohesion-split` | P3 green
E16 | 2026-12-16 | `agentic-workflow batch-scheduler --no-state --json-only --root .` (live work graph at 64ef204b1) vs the same command at `51e77ff53` | exit 0 both | measured evidence for AC4: 4 waves both sides, 22 batched issues both sides; the 14-member `docs` lane split into `docs#1` (9 members) and `docs#2` (5 — the hub claimants of `docs/workflow/GATE_INVENTORY.md`), batch-1 widest lane 14 → 12; recorded in `docs/workflow/TIER_COST.md` § Measured evidence (`rg -c cohesion` → 1) | P4 evidence
E17 | 2026-12-16 | `bun test packages/agentic-workflow/test/roadmap-settle.test.mjs` + `agentic-workflow roadmap docs/ROADMAP.md rowUpsert` | 14 pass · 0 fail (was 13 pass · 1 fail) | the roadmap row's slug cell `cohesion-aware-lane-refinement` disagreed with the unit folder `865-batch-cohesion-lanes` (pre-existing from the plan commit); re-aligned via the roadmap writer so the live-tree settle gate is green | P3 record fix
E18 | 2026-12-16 | `gh issue comment 837 --body-file …` | exit 0 · https://github.com/gtrabanco/agentic-workflow/issues/837#issuecomment-7759803806 | AC6 landed: the probe-receipt pointer comment posted on #837 naming the delivered unit (#865), the live re-run table (4 waves both sides, docs lane 14 → 9+5, widest lane 14 → 12) and the default-off hub isolation. #837 carries no roadmap/fix-index row (probe-only, closed 2026-12-07, no fix folder) — the status row to update is the forge issue state itself, which stays CLOSED; nothing in the tree to re-write | P5
E19 | 2026-12-16 | `bun scripts/local-gate.mjs --jobs 2` at 7130f2463 | exit 0 · 23 steps · 318s | P6 close gate green at the unit head: both package suites (schema 1231 pass · agentic-workflow 192 suites), the batch-scheduler suite 118 pass, the root suites, docs-generated-projection, reading-coverage, runner-launcher-drift, red-first PASS, version-parity with the changeset | P6
E20 | 2026-12-16 | coherence review (relay leg 4, attempt 1) at `ff1e97129` | BLOCKER B1 — the shipped colouring is inverted | Reproduced at `packages/agentic-workflow/src/batch-scheduler/index.mjs:1651`: a lane with **no hub token** whose file tokens are provably disjoint does NOT split (four disjoint `docs` issues → `docs(10,11,12,13)`, kinds `satisfied-inputs,surface-conflict×3`; two disjoint → same); and a **colliding** free pair lands in ONE sub-group lane presented as parallel (`docs#1(10,11,12) docs#2(13,14,15)` with `#13,#14` sharing `docs/k.md`). Root cause: `buckets.find(...) ?? buckets[0]` never opens a new bucket from a collision, so `colour(free)` returns one bucket and `groups.length < 2` skips the split — S1 not delivered. X1–X4 pass only because their fixture has a hub. Review attempt 1 of 3; no correction applied. Same run confirmed green: `bun test packages/agentic-workflow-schema/test/batch-scheduler.test.mjs` 118 pass · 0 fail; `bun run test` schema 1231 pass · 0 fail; `bun scripts/local-gate.mjs --jobs 2` PASS 23 steps in 299s; live plan `validateBatchPlan` `{ok:true,errors:[]}`, deterministic across two runs, state claim keys round-trip (`10|docs#1`), `cohesion-split` split on the live `docs` lane (`docs#1` 9 + `docs#2` 5) | leg 4 review
E21 | 2026-12-16 | correction leg (relay leg 5) — red-first commit `c6ad84f48` + invariant correction `9f6262638` | `bun test packages/agentic-workflow-schema/test/batch-scheduler.test.mjs` → 118 pass · 2 fail (X5, X6) | the two missing invariants land as their own commit observed red on the colour-A implementation: X5 a hub-less lane of provably disjoint tokens still splits (`docs` → `docs#1`…`docs#4`), X6 a colliding free pair shares ONE serial sub-group lane while a disjoint free member stands alone. X6's first wording demanded the colliding pair occupy different lanes — wrong: that would be presented parallel and the file-overlap pass would report it (#854/#509); corrected at `9f6262638` (still red on colour A) before any implementation | P1 correction red
E22 | 2026-12-16 | correction leg (relay leg 5) at `2ea1cb460` | gate PASS 23 steps in 402s | the colouring joins the sub-group it COLLIDES with (same bucket serializes; a member colliding with none opens its own — S1 lifted): X5/X6 green, 120 pass · 0 fail; the 2-member hub-less guard reinstates #449/S5 (a two-member disjoint same-surface lane stays whole, `surface-conflict`); `parallelPairs` compares a sub-group key by its base surface (`docs#5` → `docs`) so an in-flight unit on that surface is not re-presented parallel (file-overlap findings 1 → 0 on the live plan). Live re-measure at `2ea1cb460` vs pre-pass `51e77ff53`: 4 waves both sides, 22 batched both sides, the 14-member `docs` lane → `docs#5` (5, hub claimants of `docs/workflow/GATE_INVENTORY.md`) + 8 collision-free sub-groups, batch-1 widest lane 14 → 5, `validateBatchPlan` `{ok:true,errors:[]}`, two runs byte-identical; TIER_COST.md § Measured evidence updated; schema suite 1233 pass · 0 fail | correction green
E23 | 2026-12-16 | coherence review (relay leg 6, attempt 2 of at most 3) at `0c184a4b6` | APPROVED — B1 correction confirmed, no concrete in-scope blocker | Re-checked B1 independently against the current tip (the `196445e03` record commit plus the `0c184a4b6` journal narrative, no code delta): `bun test packages/agentic-workflow-schema/test/batch-scheduler.test.mjs` **120 pass · 0 fail** (X5 hub-less disjoint split, X6 colliding pair serializes in one sub-group lane + disjoint member alone, both green); direct module repro on four hub-less disjoint `docs` → `docs#1`…`docs#4` with no finding; hub-less 3-member (colliding pair + disjoint) → `docs#1[50,51] docs#2[52]`; hub-less 2-member disjoint stays whole (`surface-conflict`, #449/S5 intact); a member colliding mid-bucket lands in the bucket it collides with (`docs#1[60,62] docs#2[61] docs#3[63]`); hub + free colliding with a claimant stays whole; input-order reversed → same lanes. Live plan at `0c184a4b6` via the repo CLI: `validateBatchPlan` `{ok:true,errors:[]}`, two runs byte-identical, 4 batches / 22 batched, batch-1 widest lane `docs#5` (5) vs pre-pass `51e77ff53` (`docs` 14) re-measured independently with the pre-pass module, **0 `file-overlap` findings**, the only finding `prose-native-mismatch` #613 (pre-existing); 74 `cohesion-split` rows, sub-group keys contiguous and lane === row.lane, every `#` lane row `cohesion-split`, hub sub-group names `docs/workflow/GATE_INVENTORY.md` (3 claimants by body: #972, #1012, #1013; untokenizable #838/#891 join the hub sub-group by design). Strengthened the tip's checks: `bun scripts/red-first.mjs` PASS (0 findings), `bun scripts/local-gate.mjs --jobs 2` **PASS 23 steps in 346s** at `0c184a4b6`, schema package 1233 pass · 0 fail, `agentic-workflow` package 192 suites pass (exit 0), `tests/tier-cost.test.mjs` 22 pass, `unit-doc validate` `ok:true`, `phase-lint` PASS 6/6 (fingerprint 46fe51d5…). No test line removed across the unit diff (`git diff`): additive only; the one modified assertion is the `BATCH_REASON_KINDS` deep-equal gaining `cohesion-split`. AC1–AC6 checked against the tree (`scripts/cohesion-probe.mjs` absent; #837 comment present; CANONICAL fixture carries the `cohesion-split` lane). Review budget: **2 of 3 attempts used; attempt 2 APPROVED** — the relay finish line is met | leg 6 review

## Next

Complete — review attempt 2 of at most 3 approved at `0c184a4b6` (record commit follows). No required work remains: final review has passed for the current result; the relay is closed by its own finish line. Evidence: `## Log` E20–E23 · `decisions.md` § Review coercion (attempts 1–2) + correction.

## References

- Issue [#865](https://github.com/gtrabanco/agentic-workflow/issues/865) (this unit's request; `Closes #865` at PR time)
- Issue [#837](https://github.com/gtrabanco/agentic-workflow/issues/837) (the probe and its decision rule; closed — AC6 routes a comment + status row)
- Issue [#854](https://github.com/gtrabanco/agentic-workflow/issues/854) (the file-overlap pass whose token derivations this unit reuses)
- docs/LOGS.md:11292 (the probe's session receipt)
- docs/pre-spec/2026-12-16-865-batch-cohesion-lanes.md (the pre-spec)
- arXiv 2606.00953 (Co-Coder — the paper the probe reproduced)
