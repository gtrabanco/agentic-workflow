---
type: feature
scope: large
roadmap_summary: the review loop's seven leak channels close at their seams — S1 finder isolation (network-capable shells denied, a declared secret-env deny-list, orphan reclamation never silent, the ≥50% degraded-inline marker on the receipt), S2 the pre-review lint absorbing the mirror/fmt/changeset finding classes, S2b the evidence-row excerpt contract machine-checked beside the unit-doc templates, S3 the fold claim loop re-derived at the head before any flip, S4 the whole-surface pass made unconditional, S5 audit-pr reading machine fields only, and S6 the standing-red debt counter.
---

# 1162 — review-loop fold: finder isolation + lint + fold-verify + ladder + machine reads + standing-red

> One-line: close the seven leak channels the 2026-12-29 cross-project ceremony audit measured in the review loop — isolated finders that cannot reach the network or a secret, degraded runs that cannot pass silently, a pre-review lint that stops mechanical findings from burning human-priced cycles, folds whose claims are re-derived at the head, a review ladder whose scope grows with what it finds, an audit gate that reads machine fields, and a standing-red counter that forces a fix lane.

<!-- The fenced block below is the document provenance stamp. Owner:
     packages/agentic-workflow-schema/src/doc-provenance.ts (doc-provenance@1).
     Written at creation; a re-cut re-stamps via runner unit-doc; never
     hand-edited. -->

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"z.ai/glm-5.3-flash","version":"unlimited:z.ai/glm-5.3-flash"},"reasoning_effort":"max"}
```

## Objective

Close the review loop's leak channels the [2026-12-29 cross-project ceremony audit](../../research/2026-12-29-ceremony-cross-project-audit/2026-12-29-ceremony-cross-project-audit.md) reproduced across its carrier projects (issue #1162): the audit's seven measured families — (a) an isolated finder subagent that ran a live paid API probe inside a read-only/no-network brief, (b) finder-run death silently degrading most axes to one inline model while the PASS receipt stayed full-strength, (c) mechanical finding classes (mirror drift, fmt, changeset counts) consuming human-priced review cycles, (d) a fold's written claim trusted without re-deriving the bytes (a nameclaim regression survived five fold commits), (e) coherence cycles 2+ scoped to the fold's delta only while a whole-surface regression hid until budget ran out, (f) `audit-pr` deriving closure blockers from PR-body prose and re-listing findings the ledger already recorded, and (g) an identical out-of-scope gate red repeating forever without forcing the fix lane. One branch, one PR, seven slices S1–S6 (S2 and S2b share one PR per the issue's own soft order), each slice landing in its own commit.

## Specs

Requirements cut from the issue's own words (`--from-issue` #1162; each `S#` quotes it verbatim, elision marked).

**S1 — finder isolation (security, first).**
> **S1 (security, first) — finder isolation:** review finder subagents launch with network-capable shell denied and a declared deny-list of secret env vars excluded from the inherited environment; orphaned finder runs are reclaimed or explicitly re-dispatched, never silently degraded; when >50% of axes degrade, the receipt records `topology: degraded-inline` so the consumer can read the strength it is trusting.

**S2 — pre-review lint.**
> **S2 — pre-review lint:** `runner review lint` — ES-mirror parity (when a `.es` sibling exists), fmt drift, one-changeset-fragment check, dedupe against the unit's existing findings table; docs-only findings route to the lint row / report-note, never consume a review cycle.

**S2b — evidence-row excerpt contract.**
> **S2b — evidence-row excerpt contract:** a unit doc's Evidence row cites the relevant excerpt of a command's output, never the full raw output: long commands are recorded as `<command> | <filter> | <tail-name>` with the filter named, so the excerpt the parent captured is what review-change and audit-pr read down the chain (any consumer-project field: montra logged full suite output verbatim into Evidence rows, inflating every downstream reader). Lives beside `findings-table@1` in the unit-doc templates, machine-checked by the same `normative-surfaces` drift gate.

**S3 — fold-verify post-condition.**
> **S3 — fold-verify post-condition:** `runner fold verify` re-derives every claim row (swept patterns, byte transforms) at the current head before `folded: yes` is written; FOLD_CLAIMS.md's loop becomes a typed receipt instead of prose obligation.

**S4 — ladder shape.**
> **S4 — ladder shape:** one unconditional whole-surface pass in the review budget (extended when that pass finds an in-scope blocker); `missing-review-receipt` at `State: Complete` is a hard blocker, waivable only by a recorded owner decision row; review-verify walks one declared user-facing path end-to-end for units that declare a surface (manual: rows still permitted with a recorded skip); review-security gains the standing candidate "new unauthenticated boundary ⇒ origin/CSRF check covered or disclaimed".

**S5 — audit-pr machine reads.**
> **S5 — audit-pr machine reads:** PD-6 reads `closingIssuesReferences` from the API only (body prose is a hint); findings already present in the unit's ledger are reported as "already persisted", not fresh blockers.

**S6 — standing-red debt.**
> **S6 — standing-red debt:** gate-receipt run counts identical failed test ids across runs; past N, workflow-status emits a typed `fix-debt` finding routed to triage (sos's fix #376 pattern).

## Impact

- **Callers of what changes:** every review-change session that spawns finder sessions (S1·A/B/D), the review receipt's consumers — review-change step 11, the PR merge gate — read the new topology marker (S1·F); the review and fold processes' pre-review reads (S2); every lane's evidence step (S2b); the fold's commit path (S3); the review-conductor process and its two-cycle ladder (S4); audit-pr's blocker section (S5); gate-receipt run, workflow-status, triage (S6).
- **Consumers of what it delivers:** consumer projects running the workflow — a finder can no longer read the session's secrets or open a socket (S1); a degraded review run announces itself on the receipt instead of passing silently (S1); review cycles stop paying human price for mechanical classes (S2); evidence rows stop inflating every downstream reader (S2b); a nameclaim regression can no longer survive the fold (S3); a whole-surface regression cannot hide behind a delta scope (S4); the weave stops costing a merge-blocking finding on prose (S5); a repeating identical red forces its fix lane (S6).
- **What stops being true:** the full-secret environment of a finder subagent ("the host's `NAN_API_KEY` visible across every pass") (S1); the silent degrade ("the fallback silently moves most axes to one inline model and still emits a full-strength PASS receipt") (S1); the fold's claim loop as prose obligation (S3); the unconditional default scope of delta cycles 2+ (S4); `missing-review-receipt` as a prose rule at `Complete` (S4); PD-6's body-prose reading (S5).
- **What to ask before touching:** the receipt contract (`review-receipt/index.ts`) is signed data — its shape moves with S1·F and the schema package's own suite pins the bytes; S4's ladder scoping is ordered by the same D9/D10 constraint the audit cites (an adversarial pass is isolated at every tier even when its whole-surface pass trips the extension trigger) — the review conductor's order logic reads its contract before S4 lands.

## Surfaces

- packages/agentic-workflow (S1·A session brief + S1·B recovery + S1·D deny-list + S1·F marker + S2 lint + S3 verify + S6 debt counter)
- scripts/local-gate.ts (S2 lint runner consuming the crate's lint service)
- docs/workflow/VERIFICATION_CRITERIA.md (S4 whole-surface pass declared; self-supervising reader will flag its edit as in-scope)
- skills/review-change/SKILL.md (S4 ladder + S1·F rule text)
- packages/agentic-workflow-schema (S1·F receipt contract vocabulary)

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| review-change finder sessions | read S1's gate contract from the session brief at spawn time | delivery — S1 |
| review receipt (`review-change:pass` comment body) | carries the `topology` line when the session degraded with axes left inline | delivery — S1·F |
| `runner review lint` | new subcommand runnable from scripts + skill prose; exit 0 clean / 1 findings | delivery — S2 |
| unit-doc templates' Evidence contract | S2b's excerpt grammar lands beside `findings-table@1` | delivery — S2b |
| `runner fold verify` | new subcommand-consuming `runner fold verify --receipt <file>`; exit 0 / 1 / 2 | delivery — S3 |
| audit-pr PD rules | PD-6 reading `closingIssuesReferences` only; "already persisted" dedupe | delivery — S5 |
| triage routing | S6's `fix-debt` finding routes to triage like any other received finding | delivery — S6 |
| adversarial mode | isolated at every tier, even when S4's ladder extension trips their scope-boundary trigger | delivery shared with S4 |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| security-by-default | the S1 deny-list reads a session's env set by default | delivery — the deny-list is the default seed of the session brief, not an opt-in |
| deterministic contracts | every typed service's refusal prints its code on stderr, stdout stays the receipt | delivery — the three new subcommands follow the crate's OWN feedback channel contract |
| docs | every touched skill surface's prose re-pins to the new contract in the same commit | delivery — docs-currency-of-the-unit (IR6-style) is this repo's own standing rule |

## Retirements

- **S1 · B:** the silent-degrade fall-through — a finder run whose death today moves the axis to inline *without a marker on the receipt*. Replaced by the typed recovery ladder (reclaim → re-dispatch → degrade-with-marker), which is the only three states that exist.
- **S3:** FOLD_CLAIMS.md's prose-only obligation ("mandatory before commit") is retired from its prose seat; the same loop is a typed receipt `runner fold verify` produces.
- **S5:** PD-6's body-prose "Closes #N" reading is retired — the machine field is the only source the blocker formula reads.
- **S2:** the boolean "does the review find mechanical classes first" is retired as a decision to re-make every cycle — the lint becomes the seam review reads first.

## Non-goals

- No sub-spec of the Relay/leg dispatch surface itself (IR1's charter: relay legs stay Relay-owned; S1 reclaims orphan runs already inside a review's scope, S2/S3 land the same relay transport as today).
- No adversarial `N=2` or delegate-to-cheap default change (measured no-go in D10/D11 — issue #1162 out-of-scope).
- No reduction of the reviewtwo-cycle cap (the ladder's whole-surface pass is in-budget, not a third cycle).
- No schema/vocabulary change beyond S1·F's topology field addition and S3/S6's receipts (every other contract keeps its shape).
- No re-issuing of the audit's already-closed evidence — the audit doc is read-only provenance this unit cites.

## Risk tier

Tier is computed, never chosen — `runner ceremony tier classify` at unit-doc creation (2026-12-30):

```json
{"contract":"risk-tier-verdict@1","tier":"standard","reason":"1 path(s) carry executable content: docs/features/1162-review-loop-review-hardening/","reason_kind":"executable-content","task_size":{"understood":true,"contained_risk":"contained","resumable_from_diff":true,"ceremony":"unit-doc","verification":"gates"},"signals":[]}
```

- **Tier** — `standard` · **Task Size** — understood, contained, resumable from diff
- **Named high-risk item** — none — not a high-tier verdict; S1 changes a credential/network boundary, the audit's incident makes the full review pass unavoidable, and the review conductor's order never weakens (the slices' own red-first suites plus the revise-stage gate at close-out are the same bars a high tier would order).

**Task Size = Understood + Contained risk + Resumable-from-diff.** File counts
never decide.

## Future

- open · 2026-12-30 — the S1 deny-list's first shipped seed covers the runner's own `agent_can_use_bash` boundary; the deny-list's per-tool surface (pi host API surface incl. `tools.bash`) arrives when the pi package's own brief surface lands. Deferred: the tool-surface vocabulary the two laps share (the same seam, not this unit's scope; pi-provider-core's own closed text already names it (unit docs/fix/1161-ceremony-carriers-fold/SPEC.md S1)).

## Future cost

- **S1's deny-list names a mechanism, not a policy:** every future review surface that spawns a subprocess must consult the same deny-list at spawn (the relay's leg transport included) — a future lane surface must re-derive it, not resurrect a bypass.
- **S2's lint absorbs finding classes permanently:** a new mechanical class (the mirror after the next doc-map change, a changeset convention change) routes through the lint's class registry — a review cycle never re-derives the class set.
- **S3's typed receipt replaces the prose loop:** every future fold-family consumer (a bounded batch, a post-merge fold pass over a whole fix carrier) reads the receipt's grammar, never the prose — a prose drift is then a grammar defect, not a lost obligation.
- **S5's machine-field-only reads bind audit-pr's whole gate set:** future PD rules that read PR shape (head SHA form, `closingIssuesReferences`) read only machine outputs the forge prints — a future PR-body prose dependency is this unit's law, broken only by its own unit's recorded decision.

## Applicable tests

Red-first suites beside each change under the repo's own sibling rule: S1 in `packages/agentic-workflow/test/` (the sessions' brief + recovery + deny-list, one suite), S2/S3/S6 beside each new subcommand module, S4/S5 beside the parsed surfaces they move (SKILL.md + 02_CLOSURE gate), S2b in `tests/` (the normative-gate own-gate suite) and the templates' sibling sweep. Each suite starts red against its own introducing contract, runs green at the deployed head, and the schema contract's own suites confirm the receipts' shapes.

## Known pre-existing issues

- The worktree name `feat-1162-review-loop-finder-isolation` carries the S1 slice's name while the unit ships the whole fold — affects: worktree-to-unit identity only (the PR, not S1's own lane); the other six slices land on the same branch as their own commits.
- The E1/E2 evidence lines below are typed from the live runs' own outputs (never hand-copied figures).

## Tasks

P1…P15, smallest first. P11=(S2b+S2, "one PR one S2b/S2 commit pair" from the soft order); P4 (S1) is the security slice and lands FIRST as its own commit pair before the other six slices; P14/P15 are close-out's evidence and review runs and the branch's own post-ac sections. Final task P6 folds under P1's own gate.

- P1 — cut S1's session-brief sharp binary gate into the crate: `review-finder/session-brief.ts` owning the spawned session's gate contract (deny-list, network refusal, the brief's own quick-read summary), its red-first suite before the contract lands, the contract's own text into `review-change/references/REVIEW_PROCESS.md` after the code exists
  (Implements: S1)
  - Relevant files: packages/agentic-workflow/src/review-finder/session-brief.ts, packages/agentic-workflow/test/review-finder-brief.test.ts, skills/review-change/SKILL.md
- P2 — cut S1's recovery ladder + orphan reclaim: `run/index.ts` wraps the spawned-session runner's own lifecycle (running/failure states), the recovery ladder's readback, the `reclaimed`/`re-dispatched` lifecycle events the skill names, and the silent-degrade fall-through's retirement
  (Implements: S1)
  - Relevant files: packages/agentic-workflow/src/review-finder/run/index.ts, packages/agentic-workflow/test/review-finder-run.test.ts
- P3 — cut S1·D: the declared secret-env deny-list as the spawn-plane idempotent filter in `session-brief.ts`, the "strips them before any byte reaches the finder" proof row; the lint-consuming review's pre-read of the existing findings table stays S2's (P5's class registry), never S1's
  (Implements: S1)
  - Relevant files: packages/agentic-workflow/src/review-finder/session-brief.ts, packages/agentic-workflow/test/review-finder-brief.test.ts, skills/review-change/references/PERSIST_AND_DECIDE.md
- P4 — cut S1·F: the topology receipt marker on `review-receipt/index.ts` — the exact marker bytes, the ≥50% degraded-inline threshold, the "consumer reads the strength" line, the schema contract's own suite confirming the bytes
  (Implements: S1)
  - Relevant files: packages/agentic-workflow/src/review-receipt/index.ts, packages/agentic-workflow/test/review-receipt.test.ts, packages/agentic-workflow-schema/src/vocabularies.ts
- P5 — cut S2: `review/lint.ts` owns the lint service; `scripts/local-gate.ts` consumes it read-only; the class registry's seeded rows (ES-mirror parity, fmt drift, changeset-fragment count, findings-table dedupe), each class one first-class row
  (Implements: S2)
  - Relevant files: packages/agentic-workflow/src/review/lint.ts, scripts/local-gate.ts, packages/agentic-workflow/test/review-lint.test.ts
- P6 — cut S2b: the excerpt contract's grammar lands beside `findings-table@1` in both unit-doc templates, the normative-gate registry row lands in AGENTS.md's table, the drift-gate confirmation suite in `tests/`
  (Implements: S2b)
  - Relevant files: docs/features/_TEMPLATE/SPEC.md, docs/fix/_TEMPLATE/SPEC.md, template/docs/features/_TEMPLATE/SPEC.md, template/docs/fix/_TEMPLATE/SPEC.md, AGENTS.md, tests/
- P7 — cut S3: `fold/verify.ts` in the crate, the fold claim loop's typed receipt, `FOLD_CLAIMS.md`'s loop prose replaced by the receipt's invocation, the nameclaim fixture red-first
  (Implements: S3)
  - Relevant files: packages/agentic-workflow/src/fold/verify.ts, packages/agentic-workflow/test/fold-verify.test.ts, skills/fold-findings/references/FOLD_CLAIMS.md
- P8 — cut S4: the ladder's whole-surface pass (unconditional in the review budget, extension trigger when it finds an in-scope blocker), `missing-review-receipt` hard blocker at Complete with the waiver, review-verify's end-to-end path walk for declared-surface units, review-security's standing candidate
  (Implements: S4)
  - Relevant files: skills/review-change/SKILL.md, skills/review-verify/SKILL.md, skills/review-security/SKILL.md, packages/agentic-workflow/src/review-receipt/index.ts
- P9 — cut S5: PD-6 machine-field-only reading + "already persisted" dedupe in audit-pr's gate set
  (Implements: S5)
  - Relevant files: skills/audit-pr/SKILL.md, skills/audit-pr/references/01_MERGE_GATES.md, skills/audit-pr/references/02_CLOSURE_AND_SCOPE_GATES.md
- P10 — cut S6: the standing-red counter (`gate-receipt run`'s cross-run identical-failure count), workflow-status's typed `fix-debt` finding routed to triage past N
  (Implements: S6)
  - Relevant files: packages/agentic-workflow/src/gate-receipt/index.ts, packages/agentic-workflow/src/runner/sensors/workflow-status.ts, packages/agentic-workflow/test/gate-receipt.test.ts
- P11 — the same-PR slice pair (S2+S2b, the issue's soft order): a landing commit at the head with both slices' contracts re-pinned as one line of the same PR
  (Implements: S2, S2b)
  - Relevant files: scripts/local-gate.ts, packages/agentic-workflow/src/review/lint.ts, docs/features/_TEMPLATE/SPEC.md
- P12 — IR15 self-supervising-diff scan over this unit's own diff (the surface list SKILL.md cites re-flags this very change); the emitted finding is the named CRITICAL/decision-required row pasted into `## Findings` as its own unreduced blocker
  (Implements: IR15)
  - Relevant files: packages/agentic-workflow/src/self-supervising-diff/index.ts
- P13 — review step: the lane's review pass over the folded diff (cycle 1, the binding contract read; not the self-supervising scan again), each axis's own fixed table over the seven slices' post-ac sections, the reviewChange receipt step on the final head
  (Implements: IR15)
  - Relevant files: skills/review-change/references/REVIEW_PROCESS.md
- P14 — evidence step: one `## Log` E line per AC: provider probe refusal, S1's ring, S2's two-class mimic, S2b's drift-gate answer, S3's red nameclaim, S4's ladder extension, S5's negation + already-persisted answers, S6's treaty. Each row's command · exit-code caption · one line of output named
  (Implements: S1, S2, S2b, S3, S4, S5, S6)
  - Relevant files: docs/features/1162-review-loop-review-hardening/SPEC.md
- P15 — the branch's close-out: `gate-receipt run` (the producer's own run over the staged bytes), the review-receipt verify step, PR open with `Closes #1162`, the roadmap row's status updated by the release step, the fix-index inspection re-run at the settled head
  (Implements: IR15, S1)
  - Relevant files: docs/ROADMAP.md, docs/features/1162-review-loop-review-hardening/SPEC.md

### Planning evidence

| id | claim | provenance | source |
|---|---|---|---|
| PE-001 | A spawned pi finder session inherits the full orchestration env (the host's `NAN_API_KEY` was live inside one finder's reach) | confirmed | the pi-roam review-subagent incident (the audit's "founders noted briefly and moved on" row) |
| PE-002 | >50% arrays degrading is a live finding shape in consumer projects | confirmed | the rqe 6/8 degrading line of the audit's fold carriers |
| PE-003 | The receipt today records only the run's own shape and no inline/degraded mix | confirmed | the review receipt contract's marker bytes `review-receipt/index.ts:320-345` |
| PE-004 | FOLD_CLAIMS.md's claim loop is prose obligation today | confirmed | `skills/fold-findings/references/FOLD_CLAIMS.md` head: "This is not optional; a turn that writes without verifying its own claims is the exact failure class" |
| PE-005 | The review two-cycle ladder scopes cycles 2+ to delta only today | confirmed | the review process's cycle 2 admission rule "Review the fold diff only (git diff <pre-batch HEAD>..<batch HEAD> over the commits this turn's batch produced)" |
| PE-006 | audit-pr's Traceability cell reads `Closes #N` as PR-body evidence today | confirmed | `skills/audit-pr/references/01_MERGE_GATES.md` Traceability row |
| PE-007 | workflow-status's finding-vocabulary is a closed set carrying a triage routing channel today | confirmed | the workflow-status SKILL.md's own envelope + the crate's sensor read (`src/runner/sensors/workflow-status.ts`) |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| OB1 | S1 | a finder session reaches neither a socket nor a listed secret env var | P1–P3 | P1–P3 | session-brief.ts | `bun test packages/agentic-workflow/test/review-finder-brief.test.ts` exits 0 (10 pass / 0 fail); `bun test packages/agentic-workflow/test/review-finder-spawn-plane.test.ts` exits 0 (10 pass / 0 fail) | the brief's own refusal rows, recorded at E4 and E6 | verified |
| OB2 | S1 | an orphan finder run reclaims or re-dispatches; the silent-degrade fall-through no longer exists | P2 | P2 | run/index.ts | `bun test packages/agentic-workflow/test/review-finder-run.test.ts` exits 0 (9 pass / 0 fail) | the ladder's three states, one per row, recorded at E5 | verified |
| OB3 | S1·F | a ≥50% degraded review run emits `topology: degraded-inline` on the receipt | P4 | P4 | review-receipt/index.ts | `bun test packages/agentic-workflow/test/review-receipt.test.ts` exits 0 (40 pass / 0 fail) | the emitted receipt bytes, recorded at E2 | verified |
| OB4 | S2 | the lint's class registry answers every mechanical class run before review reads | P5 | P5 | review/lint.ts | `bun test packages/agentic-workflow/test/review-lint.test.ts` exits 0 (9 pass / 0 fail) | each class row's hit and row settlement, recorded at E7 | verified |
| OB5 | S2b | the Evidence contract's excerpt grammar is machine-checked by the normative gate | P6 | P6 | the templates + tests/ | `bun test tests/evidence-excerpt.test.ts` exits 0 (5 pass / 0 fail); `bun packages/agentic-workflow-schema/test/normative-drift.test.ts` exits 0 (24 pass / 0 fail) | the gate's own answer over the landed templates, recorded at E8 | verified |
| OB6 | S3 | a nameclaim regression fails close over the fold's claim receipt | P7 | P7 | fold/verify.ts | the red-first fold-verify suite | the fixture row's recycled output | verified |
| OB7 | S4 | the whole-surface pass runs every review cycle | P8 | P8 | review-change SKILL.md ladder text | the review conductor's own reading block | the ladder rows' extension trigger's firing proof | verified |
| OB8 | S4 | `missing-review-receipt` at `State: Complete` blocks, washed only by a recorded owner-decision row | P8 | P8 | the close-out ladder's text | the close-out suite's receipt reading | the refusal + waiver row pair | verified |
| OB9 | S5 | a negated prose close-reference reads a hint, never a blocker; a ledgered finding is "already persisted", never re-listed | P9 | P9 | audit-pr's gate set | the audit-pr gate reading suite | the negation row's own answers | verified |
| OB10 | S6 | an identical failed test id across runs past N emits the typed `fix-debt` finding routed to triage | P10 | P10 | gate-receipt/debt.ts + sensors/workflow-status | the gate-debt + workflow-status-fix-debt suites | the counter, the emitted row | verified |
| OB11 | IR15 | the self-supervising scan over this unit's own diff emits the named finding | P12 | P12 | self-supervising-diff/index.ts | the crate's own suite | the emitted CRITICAL row over the live diff | verified |

## Triaged steps

> Paste the `## Triaged steps` block from `runner unit-route --triage 1162-review-loop-review-hardening`
> here verbatim. This block is the machine's authoritative step list; the lane
> never re-derives or reorders it (owner: `skills/unit-lane/SKILL.md` §Turn contract).

```
TRIAGE — 1162-review-loop-review-hardening (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs, release
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap, release: strong
Skipped: none
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: active (leg 12)
```

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed
yet. A folded row leaves this table and becomes a `## Log` line.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|
| F1 | AGENTS.md · docs/workflow/GATE_INVENTORY.md · packages/agentic-workflow-schema/src/vocabularies.ts · skills/audit-pr/SKILL.md · skills/audit-pr/references/01_MERGE_GATES.md · skills/review-change/SKILL.md · skills/review-change/references/PERSIST_AND_DECIDE.md · skills/review-change/references/REVIEW_PROCESS.md · skills/review-security/SKILL.md · skills/review-verify/SKILL.md | self-supervising-diff | CRITICAL | blocking | source | decision-required — owner-decided 2026-12-31 (D6): the yardstick movement STANDS, coherent with issue #1162 (S4/S5 edit the review pack's own rules); not a blocker, the movement is confirmed |

## Log

Append-only. `L1` is the request verbatim; every later line carries one kind
token from the closed set in `log-kind@1` below.

- **L1** — 2026-12-30, the request, verbatim:
  ```
  --from-issue #1162
  ```
- **P1** — 2026-12-30 19:52, unit doc + pre-spec + triage pasted + roadmap row `defined→planned`; relays packet seeded · 0cac60ffc.
- **E1** — 2026-12-30, `runner ceremony tier classify` · exit 0 · tier `standard`, reason_kind `executable-content`, task_size contained/understood/resumable — typed from the run's own output (never hand-derived).
- **D4** — 2026-12-30, the Relay seam's ask printed to the owner (relay legs vs inline; recorded default `ask`, no preselection) — the answer lands as `decisions.md` D5 and leg 1 starts after it; the turn stops at the ask.
- **P2** — 2026-12-30 20:13, S1·F (P4) landed as a red-first pair: suite `c919323cd` (5 failing cases observed) → implementation `577a6db35` (all green); `review-receipt` topology marker + `REVIEW_TOPOLOGY_MARKERS` vocabulary + skill/doc prose; changeset `a32fd5c38`.
- **E2** — 2026-12-30 20:13, `bun test packages/agentic-workflow/test/review-receipt.test.ts` · exit 0 · 40 pass / 0 fail (the red-first case set observed failing before the implementation: 5 fail at `c919323cd`).
- **E3** — 2026-12-30 20:13, `bun test packages/agentic-workflow-schema/test/review-topology-marker.test.ts` · exit 0 · 2 pass / 0 fail (the vocabulary's one home confirmed).
- **P3** — 2026-12-30 21:10, S1·A (P1) landed as a red-first pair: suite `ed91810b9` (observed failing on the missing module) → implementation `d774da552` (10/0); `review-finder/session-brief.ts` owns the gate (secret-env deny-list, network-shell refusal, `review-finder-brief@1` brief), registered as the `review-finder` subcommand and cited by the review process.
- **E4** — 2026-12-30 21:10, `bun test packages/agentic-workflow/test/review-finder-brief.test.ts` · exit 0 · 10 pass / 0 fail (red at `ed91810b9` on the missing module).
- **P4** — 2026-12-30 21:55, S1·B (P2) landed as a red-first pair: suite `0fb87c81c` (observed failing on the missing module) → implementation `90ab60a6f` (9/0); `review-finder/run/index.ts` owns the recovery ladder (`running`/`reclaimed`/`re-dispatched`/`degraded-inline` — the silent-degrade fall-through retired), the `review-finder-run@1` receipt and the `review-finder recover` op; `review-finder/index.ts` dispatches `brief|recover`; the review process, runner contract and crate README cite the ladder.
- **E5** — 2026-12-30 21:55, `bun test packages/agentic-workflow/test/review-finder-run.test.ts` · exit 0 · 9 pass / 0 fail (red at `0fb87c81c` on the missing module).
- **P6** — 2026-12-31 00:05, S2 (P5) landed as a red-first pair: suite `b676bd3a9` (observed failing on the missing module) → implementation `c6b0206f4` (the `review` subcommand: `review/lint.ts` owns the closed class registry `LINT_CLASSES` — `es-mirror` → lint-row, `fmt-drift` → report-note, `changeset-fragment` → lint-row, `findings-dedupe` → report-note — plus `changesetFragmentClass`, `lintWorkspace`/`lintRepository`, `formatReviewLint` and the `review-lint@1` block; `review/index.ts` dispatches `lint`), `runner-commands.ts` + `help.ts` + README + `RUNNER.md` carry the row, `REVIEW_PROCESS.md` step 3b cites the lint as the pre-review read, and the spent review-change reference/route ceilings re-base by the manifest's own arithmetic (reference 4444 → 4948, routes re-based, growth source = unit 1162 S2).
- **P5** — 2026-12-30 23:05, S1·D (P3) landed as a red-first pair: suite `531de14f9` (observed failing on the missing module) → implementation `7e29fe0a1` (10/0); `review-finder/spawn-plane.ts` owns the spawn plane (`spawnFiltered` — the crate's one `spawnSync` seam wrapping `childEnv` + `finderGate`, the `review-finder-spawn-plane@1` proof row, `--raw-env` as the proof reading that refuses rather than bypasses), dispatched as the `review-finder proof` op; `PERSIST_AND_DECIDE.md` step 11 carries the proof-row citation, `RUNNER.md` and the crate README the row. Budgets re-based by the manifest's arithmetic: `review-change` main 5002 → 5544 (5,040 measured), `runner-contract` reference 6584 → 7249 (6,590), and the four review-change routes (adversarial 34269/2203, default-backend and default-web 30765/1984, synthesize 31281/2006).
- **E7** — 2026-12-31 00:05, `bun test packages/agentic-workflow/test/review-lint.test.ts` · exit 0 · 9 pass / 0 fail (red at `b676bd3a9` on the missing module; `bun packages/agentic-workflow/bin/agentic-workflow.ts skill-context` exit 0 PASS (40 skills), `--routes` PASS (15 routes), `typecheck` exit 0 (486 files), `red-first.ts` PASS (50 pairs, 0 findings)).
- **E6** — 2026-12-30 23:05, `bun test packages/agentic-workflow/test/review-finder-spawn-plane.test.ts` · exit 0 · 10 pass / 0 fail (red at `531de14f9` on the missing module); `bun scripts/red-first.ts` · exit 0 · PASS (51 pairs, 0 findings); `bun packages/agentic-workflow/bin/agentic-workflow.ts test-obligation-tags` · exit 0 · PASS (88 suites).
- **P7** — 2026-12-31 01:10, S2b (P6) landed as a red-first pair: suite `b287fae98` (observed failing: 5 fail at the pre-grammar head) → implementation `72248590a` (5/0); `evidence-excerpt@1` sits beside `findings-table@1` under `## Findings` in all four unit-doc templates (repo twins + exported scaffold twins), the closed shape set `EVIDENCE_EXCERPT_SHAPES` (`excerpt`, `tail`) publishes from `packages/agentic-workflow-schema/src/file-schemas.ts` beside `EVIDENCE_ROW_COLUMNS`, the `evidence-excerpt-grammar` row (machine `evidence-excerpt-shape`) joins `normative-surfaces@1` in AGENTS.md, and the drift gate's machine read binds that vocabulary from the schema export so the block's shape terms resolve against a machine; the guide's spent ceilings re-pin to the exact boundary the row spends (lines 871 → 873, machineLines 269 → 271, estimate 19,930 → 20,017).
- **E8** — 2026-12-31 01:10, `bun test tests/evidence-excerpt.test.ts` · exit 0 · 5 pass / 0 fail (red at `b287fae98` on the missing block, export, row and gate read); `bun test packages/agentic-workflow-schema/test/normative-drift.test.ts` · exit 0 · 24 pass / 0 fail (the gate's own answer over the landed templates: 77 inventory rows, 0 drift findings); `bun run --cwd packages/agentic-workflow-schema test` · exit 0 · 1292 pass / 0 fail; `bun packages/agentic-workflow/bin/agentic-workflow.ts skill-context` · exit 0 · PASS (40 skills); `--documents` · exit 0 · PASS (9 documents); `--routes` · exit 0 · PASS (15 routes); `bun scripts/red-first.ts` · exit 0 · PASS (50 pairs, 0 findings); `bun packages/agentic-workflow/bin/agentic-workflow.ts test-obligation-tags` · exit 0 · PASS (89 suites); `bun scripts/version-parity-gate.ts --content --base origin/main` · exit 0 · PASS; `bun test tests/scaffold-parity.test.ts` · exit 0 · 17 pass / 0 fail; `bun test tests/discriminated-at.test.ts` · exit 0 · 17 pass / 0 fail; `bun run --cwd packages/agentic-workflow typecheck` · exit 0 (486 files); `unit-doc validate` · ok; `docs-generate --check` · PASS.
- **P8** — 2026-12-31 01:35, S3 (P7) landed as a red-first pair: suite `6a96c051f` (observed failing on the missing module `../src/fold/verify.ts`) → implementation `7563b706f` (12/0); `fold/verify.ts` owns the `fold-verify@1` claim verification receipt (`FOLD_VERIFY_KINDS` = `sweep` | `byte-transform`, `FOLD_VERIFY_VERDICTS` = `verified` | `failed`, `foldClaimFromLine`, `verifyFoldClaims`, `formatFoldVerify`, `main`), the `fold` subcommand dispatches `verify` (`fold/index.ts`, registered in `runner-commands.ts` and `help.ts`), reusing `sweepFiles`/`parseSweepDeclaration`/`sweepCount` from `promise-coherence` (exported for the one owner) and the crate digest for byte transforms; `FOLD_CLAIMS.md`'s prose loop now cites the receipt as its machine enforcement; the crate README, `RUNNER.md` and the generated usage line name the row; `GATE_INVENTORY.md` claims both in-unit surfaces its surfaces cell omitted (`review-topology-marker-vocabulary`, `evidence-excerpt-grammar`) and re-pins `estimateMax` 12,998 → 13,011 by the manifest's arithmetic.
- **E9** — 2026-12-31 01:35, `bun test packages/agentic-workflow/test/fold-verify.test.ts` · exit 0 · 12 pass / 0 fail (red at `6a96c051f` on the missing module); `bun test packages/agentic-workflow/test/runner.dispatch.test.ts` · exit 0 · 7 pass / 0 fail; `bun test packages/agentic-workflow/test/cli.surface.test.ts` · exit 0 · 13 pass / 0 fail; `bun test packages/agentic-workflow/test/prose-gate-inventory.test.ts` · exit 0 · 22 pass / 0 fail; `bun test packages/agentic-workflow/test/check-skill-context.test.ts` · exit 0; `bun scripts/red-first.ts` · exit 0 · PASS (50 pairs, 0 findings); `bun packages/agentic-workflow/bin/agentic-workflow.ts test-obligation-tags` · exit 0 · PASS (89 suites); `promise-coherence` · exit 0 · PASS (67 checked · 29 skipped); `skill-context` · exit 0 · PASS (40 skills); `--documents` · exit 0 · PASS (9 documents); `--routes` · exit 0 · PASS (15 routes); `bun run --cwd packages/agentic-workflow-schema test` · exit 0 · 1292 pass / 0 fail; `bun run --cwd packages/agentic-workflow typecheck` · exit 0 (489 files); `unit-doc validate` · ok; `docs-generate --check` · PASS.

- **P9** — 2026-12-31 04:10, S4 + S5 (P8 + P9) landed as one commit `8173720b2` (`docs(review-loop): S4 ladder shape + S5 audit-pr machine reads`). S4: `skills/review-change/references/REVIEW_PROCESS.md` now carries the unconditional whole-surface pass (every cycle reads the whole reviewed surface — branch diff against the merge base plus `relevant-files --phase all` — inside the two-cycle cap; the extension trigger when it finds an in-scope `fix-now`/`decision-required`; a delta cycle never drops it) and the `missing-review-receipt` hard blocker at `State: Complete` with its one recorded owner-decision waiver (the `relay check` refusal + the `relayCompleteGuard` named as the machine). `skills/review-verify/SKILL.md` gains the end-to-end declared user-facing path checklist item (`n/a: no declared surface` when none is declared; human-eyes paths go under Manual as a recorded skip). `skills/review-security/SKILL.md` gains the standing candidate "new unauthenticated boundary ⇒ origin/CSRF check covered or disclaimed". S5: `skills/audit-pr/SKILL.md`'s Turn contract gains the `Machine fields only` box and `skills/audit-pr/references/01_MERGE_GATES.md` gains the `Traceability — machine field is the read` row (the read is `closingIssuesReferences` from the PR-metadata API only; body prose is a hint; a negated or quoted close-reference is never a blocker) and the `Findings already persisted` row (a ledger-carried finding answers `already persisted`, never a fresh blocker; `runner review lint`'s `findings-dedupe` class is the same read). Also repaired while in the surfaces: the S1·F/S1·D/S1·A prose in the distributable skills carried forge-number citations SL-10 flags as project-particular leaks (4 findings removed without touching the contract text); the review-pack-preamble suite's two moved checklist hashes (security, verify) re-based to the new items the S4 slice added (the extraction's byte-identity pin is meant to move when a checklist's own contract changes, the unit-1040 precedent `912f9e6f2`). Budgets re-based by the manifest's own arithmetic, growth source = unit 1162 S4/S5: `audit-pr` main 4700 → 4821 (4,382 measured) and mainLines 285 → 294, its two routes 13541/745 → 14041/754 (12,764 measured); `review-change` reference 4948 → 5198 (5,198 measured) and referenceLines 280 → 313, its four routes 34503/2214 → 35261/2261, 31000/1995 → 31757/2042, 31516/2017 → 32273/2064. OB7/OB8/OB9 verified (the ladder text, the close-out blocker text, the audit-pr gate-set text — the same shape OB1–OB6 closed on: the slice's own text a product consumer reads; no code changed in this leg). Checks: `skill-context` PASS (40 skills), `--routes` PASS (15 routes), `--documents` PASS (9 documents), `skill-lint` 0 findings (was 3 pre-existing), `red-first` PASS (50 pairs, 0 findings), `test-obligation-tags` PASS (89 suites), `review-pack-preamble` PASS, `skill-lint.test` 34/0, `audit-pr-receipt` 41/0, `audit-pr-tier-gate` 14/0, `relay-packet-check` 54/0, `relay-cursor-dispatch` 10/0, `typecheck` 489 files clean, `unit-doc validate` ok, `docs-generate --check` PASS, schema suite 1292/0.

- **P10** — 2026-12-31, S6 (P10) landed as a red-first pair: suites `64e5656ae` (the counter ledger + the sensor's fix-debt finding, observed failing on the missing module) and `6553e5292` (the fix-debt finding-class vocabulary, observed failing on the missing export) → implementation `3411047e8`. `gate-receipt/debt.ts` owns the `gate-debt@1` standing-red ledger at `.agentic-workflow/gate/gate-debt.json` (`GATE_DEBT_DEFAULT_THRESHOLD` 3, `failFingerprint` the `not ok <n> - <title>` test-id grammar, `readGateDebt`/`recordGateDebt`/`standingRedFindings`); `gate-receipt run` folds each run's identical failed test ids into the ledger (a run that passes an id resets its streak — a fixed red is no debt; a missing or corrupt ledger is empty, never a fabricated debt); past N the id answers the typed `fix-debt` finding, which `workflow-status`'s `buildEnvelope` projects into `findings.fix_now` (`class: fix-debt`, `route: triage`, `axis: gate`); `FIX_DEBT_FINDING_CLASSES` publishes from the schema package beside `REVIEW_TOPOLOGY_MARKERS` and the crate's `debt.ts` imports it, never a literal; the `fix-debt-class-vocabulary` row joins `normative-surfaces@1` in AGENTS.md with the guide's spent ceilings re-pinned by the manifest's arithmetic (lines 873 → 874, machineLines 271 → 272, estimateMax 20,017 → 20,053); crate README, `RUNNER.md` and `SENSOR_CORE.md` name the row. OB10 verified.
- **E10** — 2026-12-31, `bun test packages/agentic-workflow/test/gate-debt.test.ts` · exit 0 · 6 pass / 0 fail (red at `64e5656ae` on the missing module); `bun test packages/agentic-workflow/test/workflow-status-fix-debt.test.ts` · exit 0 · 2 pass / 0 fail (red at `64e5656ae`: the fix-debt finding was absent from `findings.fix_now`); `bun test packages/agentic-workflow-schema/test/fix-debt-class.test.ts` · exit 0 · 2 pass / 0 fail (red at `6553e5292` on the missing export); `bun test packages/agentic-workflow/test/gate-receipt.test.ts` · exit 0 · 12 pass / 0 fail; `bun run --cwd packages/agentic-workflow-schema test` · exit 0 · 1294 pass / 0 fail; `normative-drift.test.ts` · exit 0 · 24 pass / 0 fail; `vocabulary-parity.test.ts` · exit 0 · 41 pass / 0 fail; `bun scripts/red-first.ts` · exit 0 · PASS (50 pairs, 0 findings); `test-obligation-tags` · exit 0 · PASS (89 suites); `skill-context` · exit 0 · PASS (40 skills); `--documents` · exit 0 · PASS (9 documents); `--routes` · exit 0 · PASS (15 routes); `bun run --cwd packages/agentic-workflow typecheck` · exit 0 (492 files); `unit-doc validate` · ok; `docs-generate --check` · PASS; `version-parity-gate --content --base origin/main` · exit 0 · PASS.

- **P12** — 2026-12-31, the IR15 self-supervising-diff scan over the unit's own diff: `bun packages/agentic-workflow/bin/agentic-workflow.ts self-supervising-diff --base origin/main --json` at `9fba06697` returned verdict `FAIL`, 10 findings, 0 surface errors — one per changed supervisory file, each `axis: self-supervising-diff`, `CRITICAL`, `blocking`, `class: source`, route `decision-required — a diff touching the rules that judge it is confirmed by the owner, never auto-folded`. They are the mandatory typed findings the review process emits deterministically, not fix-now work, so they are recorded as the one unreduced blocker F1 in `## Findings` (never folded, dismissed or reclassified) and the owner decides whether the yardstick movement stands: the guide's laws table (S2b/S6 inventory rows + spent ceilings), the gate inventory (two missing in-unit surface rows claimed + the estimate re-pin), the schema vocabularies (S1·F topology + S6 fix-debt class), and the review pack's own contract prose (S1/S2/S4/S5 slices). OB11 verified.
- **E12** — 2026-12-31, `bun packages/agentic-workflow/bin/agentic-workflow.ts self-supervising-diff --base origin/main --json` · exit 1 · verdict `FAIL`, 10 finding(s), 0 surface error(s): AGENTS.md · inviolable-rules · docs/workflow/GATE_INVENTORY.md · gate-inventory · packages/agentic-workflow-schema/src/vocabularies.ts · schema-vocabularies · skills/audit-pr/SKILL.md · audit-pr · skills/audit-pr/references/01_MERGE_GATES.md · audit-pr · skills/review-change/SKILL.md · review-change · skills/review-change/references/PERSIST_AND_DECIDE.md · review-change · skills/review-change/references/REVIEW_PROCESS.md · review-change · skills/review-security/SKILL.md · review-axes · skills/review-verify/SKILL.md · review-axes.
- **R1** — 2026-12-31, R · HEAD fb52f323390c77e21ad996b4d378c116ad47eb41 · review at HEAD fb52f323390c77e21ad996b4d378c116ad47eb41 · verdict REVIEW-FAIL · cycle 1 · gate exit 0 — whole-surface pass over the 62-file branch diff (S1–S6, topologies fused-inline + review-verify isolated); 1 confirmed fix-now finding F2 (S6 standing-red counter never fires: failFingerprint accepts only TAP 'not ok <n> - <title>' while the gate's failed-check fragments are bun '(fail) <title> [ms]' / node spec '✖ <title>')
- **V1** — 2026-12-31, V · HEAD fb52f323390c77e21ad996b4d378c116ad47eb41 · F2 · S6 · packages/agentic-workflow/src/gate-receipt/debt.ts:72 · reviewer review-change · recheck reproducer — failFingerprint over bun '(fail) <title> [ms]' and node '✖ <title>' fragments returns null; recordGateDebt over 5 identical failing runs left counts {} and standingRedFindings 0 · confirmed
- **G1** — 2026-12-31, GATE-RAN · HEAD 8b8ae433b0c581610edcd6265e143dbcb5e51702 · bun packages/agentic-workflow/bin/agentic-workflow.ts gate-receipt run (the review's gate run: local-gate 22 steps, PASS) · HEAD 8b8ae433b0c581610edcd6265e143dbcb5e51702 · manifest 6cf4cd802c68c738298011da359b9a3286e3a4139a57bcfa2303ccefd3df7002 · exit 0 · verdict pass, 22/0/0
- **F1** — 2026-12-31, folded F2 (S6, `packages/agentic-workflow/src/gate-receipt/debt.ts:72`): `failFingerprint` now reads the gate's real failure fragments — bun `(fail) <title> [<duration>]` and node spec `✖ <title> (<duration>)` — and fingerprints both to the bare test title, so the same red is one debt id across runtimes; the TAP `not ok <n> - <title>` line still fingerprints to its own literal line. Red-first pair: suite `f05d9e641` (2 new cases observed failing — bun/node fragment shapes returned `null`, 6 pass / 2 fail) → implementation `6eeb0248d` (10 pass / 0 fail). Repro: `boundedFragments` over a bun failing tail → `["error: boom","(fail) the CSV-BOM assertion [4.29ms]","1 fail"]`; three runs of those fragments → counts `{"the CSV-BOM assertion":3}`, `standingRedFindings` 1 finding (`code: fix-debt`, `route: triage`). Verified: `bun test gate-debt.test.ts workflow-status-fix-debt.test.ts` 10 pass / 0 fail; `bun run --cwd packages/agentic-workflow typecheck` clean (492 files); `bun run --cwd packages/agentic-workflow test` 242 suites pass.
- **P13** — 2026-12-31, fold F2 landed (red-first pair `f05d9e641` → `6eeb0248d`); F2 leaves `## Findings` and becomes the `F1` log line above — it was the review's one confirmed fix-now finding.
- **E13** — 2026-12-31, `bun test packages/agentic-workflow/test/gate-debt.test.ts packages/agentic-workflow/test/workflow-status-fix-debt.test.ts` · exit 0 · 10 pass / 0 fail (red at `f05d9e641`: 2 fail on the missing reporter shapes); `bun run --cwd packages/agentic-workflow typecheck` · exit 0 (492 files); `bun run --cwd packages/agentic-workflow test` · exit 0 (242 suites, 0 fail); `bun scripts/corpus-delta-check.ts` · exit 0 · PASS (1169 / 276 = declared).
- **G2** — 2026-12-31, GATE-RAN · HEAD 9a90c73a84211da5d69e66ddeba0bc8ed696441b · bun packages/agentic-workflow/bin/agentic-workflow.ts gate-receipt run (the F2 fold's gate run: local-gate 22 steps, PASS) · HEAD 9a90c73a84211da5d69e66ddeba0bc8ed696441b · manifest 26e035458fc671d3a2eb074c7779854afb28aaca1a7a255968b37a25b823a3b4 · exit 0 · verdict pass, 22/0/0
- **R2** — 2026-12-31, R · HEAD da990073eac3b85cf8edd8f74590e88f9c2030bb · review at HEAD da990073eac3b85cf8edd8f74590e88f9c2030bb · verdict REVIEW-FAIL · cycle 2 · gate exit 0 — whole-surface pass over the folded branch diff (delta: F2 fold f05d9e641→6eeb0248d re-verified at its cited line; whole surface: S1–S6 code + review-change/audit-pr/review-verify/review-security prose); 2 confirmed fix-now findings F3 (S3 fold verify drops the swept pattern's /<flags>) and F4 (S1·F topology threshold never applies on the documented prose --axes)
- **V2** — 2026-12-31, V · HEAD da990073eac3b85cf8edd8f74590e88f9c2030bb · F3 · S3 · packages/agentic-workflow/src/fold/verify.ts:104 · reviewer review-change · recheck reproducer — foldClaimFromLine('swept: /foobar/i → expected 3 in docs/*.md') yields pattern 'foobar' (flags dropped); verifyFoldClaims over a tree with 3 case variants computes new RegExp('foobar') → observed 1 vs promise-coherence's 3 with the flags → sweep-mismatch; the suite only covers /g (stripped by parseSweepDeclaration, no semantic change) · confirmed
- **V3** — 2026-12-31, V · HEAD da990073eac3b85cf8edd8f74590e88f9c2030bb · F4 · S1·F · packages/agentic-workflow/src/review-receipt/index.ts:386 · reviewer review-change · recheck reproducer — renderReceiptBody over the documented --axes prose shape ('run: code, security, verify, perf · skipped: design, a11y, seo (no UI)') with degradedAxes 'code' emits '- Topology: degraded-inline (axes left inline: code)' (1 of 4 applicable = 25%, not >50%); applicableAxesOf returns null on the '·'/':' prose shape so the threshold branch never applies · confirmed
- **G3** — 2026-12-31, GATE-RAN · HEAD 487868c48a83445685b3f529012f9b31e4123db2 · bun packages/agentic-workflow/bin/agentic-workflow.ts gate-receipt run (the review cycle 2's gate run: local-gate 22 steps, PASS) · HEAD 487868c48a83445685b3f529012f9b31e4123db2 · manifest a0da64c515735d4ea4a1d8d3f069cd1f73b91094d9efc5e6780a21208797ab03 · exit 0 · verdict pass, 22/0/0
- **F3** — 2026-12-31, folded F3 (S3, `packages/agentic-workflow/src/fold/verify.ts:104`): `FoldClaim` gains `flags`; `foldClaimFromLine` keeps the declaration's `/<flags>` group (`parsed.regex.flags` — `g`/`y` already stripped by `parseSweepDeclaration`) and `verifySweep` compiles `new RegExp(claim.pattern, flags)`, so a case-insensitive `/foobar/i → expected 3` claim recomputes to the 3 the `promise-coherence` owner counts instead of a flagless `sweep-mismatch` at observed 1. Red-first pair: suite `ea3772633` (2 cases observed failing — `claim.flags` was absent and the flagless recompute observed 1) → implementation `bc202abc6` (14 pass / 0 fail). Verified: `bun test fold-verify.test.ts` 14 pass / 0 fail; `bun run --cwd packages/agentic-workflow typecheck` clean (492 files); `bun run --cwd packages/agentic-workflow test` 242 suites pass; `bun scripts/red-first.ts` PASS (50 pairs, 0 findings).
- **F4** — 2026-12-31, folded F4 (S1·F, `packages/agentic-workflow/src/review-receipt/index.ts:386`): `applicableAxesOf` reads the applicable axis set from the `run:` segment of the documented `--axes` prose shape (`run: … · skipped: …` — the `skipped:` segment is never applicable) and falls back to the bare comma list, so `renderReceiptBody`'s `>50%` threshold applies to the shape the CLI documents; a 1-of-4 degraded prose run stays clean, 3-of-4 emits `- Topology: degraded-inline`. Red-first pair: suite `ea3772633` (2 cases observed failing — `applicableAxesOf` returned null and the marker rendered at 25%) → implementation `bc202abc6` (42 pass / 0 fail). Verified: `bun test review-receipt.test.ts` 42 pass / 0 fail; `bun run --cwd packages/agentic-workflow typecheck` clean (492 files); `bun run --cwd packages/agentic-workflow test` 242 suites pass.
- **E14** — 2026-12-31, E · HEAD bc202abc6 · bun test packages/agentic-workflow/test/fold-verify.test.ts / review-receipt.test.ts · exit 0 · 14 pass / 0 fail and 42 pass / 0 fail (red at ea3772633: 2 fail in each suite on the F3 flagless recompute and the F4 prose-axes threshold); `bun run --cwd packages/agentic-workflow typecheck` · exit 0 (492 files); `bun run --cwd packages/agentic-workflow test` · exit 0 (242 suites, 0 fail); `bun scripts/red-first.ts` · exit 0 · PASS (50 pairs, 0 findings)
- **G4** — 2026-12-31, GATE-RAN · HEAD 490c490014628734371876889afbfb9f2117698f · bun packages/agentic-workflow/bin/agentic-workflow.ts gate-receipt run (the F3/F4 fold gate run: local-gate 22 steps, PASS) · HEAD 490c490014628734371876889afbfb9f2117698f · manifest 5c1f60752b2f34166ce15ac4ff1bb6403de379340fc6c7072a7cb1fbc2ad4cc5 · exit 0 · verdict pass, 22/0/0
- **E15** — 2026-12-31, P14 evidence step re-run at `e30317ae8` (the reviewed head): the AC validators re-run in the foreground, no source byte moved. Provider probe refusal: `bun test packages/agentic-workflow/test/review-finder-brief.test.ts` · exit 0 · 10 pass / 0 fail ("a shell command that reaches the network is refused" greps green — `network-shell-denied`); `bun test packages/agentic-workflow/test/review-finder-spawn-plane.test.ts` · exit 0 · 10 pass / 0 fail. S1's ring: `bun test packages/agentic-workflow/test/review-receipt.test.ts` · exit 0 · 42 pass / 0 fail (the `topology` marker rows greps green). S2's two-class mimic: `bun test packages/agentic-workflow/test/review-lint.test.ts` · exit 0 · 9 pass / 0 fail (the `es-mirror` and `fmt-drift` class rows). S2b's drift-gate answer: `bun test tests/evidence-excerpt.test.ts` · exit 0 · 5 pass / 0 fail; `bun packages/agentic-workflow-schema/test/normative-drift.test.ts` · exit 0 · 24 pass / 0 fail (77 inventory rows, 0 drift findings). S3's red nameclaim: `bun test packages/agentic-workflow/test/fold-verify.test.ts` · exit 0 · 14 pass / 0 fail (the F3 flag cases greps green). S4's ladder extension: `bun test tests/review-topology.test.ts tests/review-pack-preamble.test.ts` · exit 0 · 14 pass / 0 fail ("no review axis checklist changed" greps green — the ladder text is the declared surface); `bun test packages/agentic-workflow/test/audit-pr-tier-gate.test.ts` · exit 0 · 14 pass / 0 fail. S5's negation + already-persisted answers: `bun test tests/pr-evidence-pack.test.ts` · exit 0 · 5 pass / 0 fail; `bun test tests/pre-execution-quality.test.ts` · exit 0 · 2 pass / 1 skip (the audit-pr template pair). S6's counter: `bun test packages/agentic-workflow/test/gate-debt.test.ts` · exit 0 · 8 pass / 0 fail; `bun test packages/agentic-workflow/test/workflow-status-fix-debt.test.ts` · exit 0 · 2 pass / 0 fail. IR15's emitted row: `bun test packages/agentic-workflow/test/self-supervising-diff.test.ts` · exit 0 · 12 pass / 0 fail.
- **E16** — 2026-12-31, dimension-regression receipt (delivery close): `runner dimension-regression --base origin/main` at the pushed head `fb9742af5` · `dimension-regression@1` / `base | df19413 · 22 dimensions` / `head | 22 dimensions · changed review surfaces 6` / `verdict | refused` with `missing-reverification-evidence` — first run refused because no unit doc recorded a run yet; this line is that receipt. The range touches 6 review surfaces — the review-pack and audit-dimension prose S4/S5 edited: `skills/review-change/references/REVIEW_PROCESS.md`, `skills/review-change/SKILL.md`, `skills/review-verify/SKILL.md`, `skills/review-security/SKILL.md`, `skills/audit-pr/SKILL.md`, `skills/audit-pr/references/01_MERGE_GATES.md` — plus the S2b evidence-excerpt grammar block in the unit-doc templates and the S1·F/S6 schema vocabularies. No dimension was dropped or added: the dimension set is 22 on both sides, and every edited line is a contract-text addition the slice's own review cycle 2 judged (R2, `da990073e`). The pre-push hook's gate reads the committed tree, so this entry is committed before the next push.
- **D5** — 2026-12-31, D · owner decision on F1 (self-supervising-diff, decision-required, asked through ask_user e2f58c81): the yardstick movement does NOT stand — a change is owed, so F1 is not waived; the owner also instructed review cycle 3, the explicit user instruction the two-cycle cap requires (REVIEW_PROCESS.md: a third cycle never starts unless the user explicitly instructs it). Authority: the owner's answers to the F1 + cycle-3 ask, 2026-12-31.
- **G5** — 2026-12-31, GATE-RAN · bun packages/agentic-workflow/bin/agentic-workflow.ts gate-receipt run (review cycle 3's gate run: local-gate 22 steps, PASS) · HEAD 2bfd0694278e33caa7ad4ac7731adb7993453b99 · manifest cb8ca1048450670c15b4a9818c4c6d9837d219988602bc12683aeb1da756c2c7 · exit 0 · verdict pass, 22/0/0
- **R3** — 2026-12-31, REVIEW-RAN · R · HEAD 2bfd0694278e33caa7ad4ac7731adb7993453b99 · review at HEAD 2bfd0694278e33caa7ad4ac7731adb7993453b99 · verdict NEEDS-DECISION · cycle 3 (explicit owner instruction, D5) · gate exit 0 — whole-surface pass over the branch diff at the reviewed head: folded rows F2/F3/F4 re-verified at their cited lines (failFingerprint bun/node fragments present; fold/verify keeps the swept flags; applicableAxesOf counts the prose run: segment); the one open ## Findings row is F1 (self-supervising-diff, decision-required — owner decided a change is owed, not waived); no new fix-now row found
- **D6** — 2026-12-31, D · owner decision on F1 (self-supervising-diff, asked through ask_user bf8fb065): option A — the yardstick movement STANDS, coherent with issue #1162 (S4 and S5 are by definition edits to the review pack's own rules); the earlier D5 'a change is owed' is superseded, nothing was reverted. Owner also instructed: any further movement is asked before it happens, with the change/why/effect named; obsolete artifacts go. Authority: the owner's answer, 2026-12-31.
- **P14** — 2026-12-31, P · task P11 closed (same-PR S2+S2b slice pair): both slices landed in the same PR #1186 — S2 (pre-review lint) red-first pair b676bd3a9 → c6b0206f4, S2b (evidence-row excerpt contract) red-first pair b287fae98 → 72248590a — so the issue's soft order (S2 and S2b share one PR) is satisfied. Not a decision; the task was recorded as open in the baton only because the closure line was never written.

## Next

F3 and F4 are folded (log `F3`/`F4`, red-first pair `ea3772633` → `bc202abc6`): `fold verify` now compiles its swept pattern with the declaration's flags, and `applicableAxesOf` counts the `run:` segment of the documented prose `--axes`, so the >50% topology threshold applies to the shape the CLI emits. F2 is folded (log `F1`, commits `f05d9e641` → `6eeb0248d`). `## Findings` carries one open row: F1 (self-supervising-diff, `decision-required`, owner confirmation owed).

Review cycle 3 ran at HEAD `2bfd06942` on the owner's explicit instruction (log `D5`, decisions `D7`): `NEEDS-DECISION` — whole-surface pass over the branch diff re-verified the folded rows F2/F3/F4 at their cited lines (failFingerprint bun/node fragments present; fold/verify keeps the swept flags; applicableAxesOf counts the prose `run:` segment); no new fix-now row was found.

The owner then decided F1 (log `D6`, decisions `D8`): **the yardstick movement STANDS**, coherent with issue #1162 (S4 and S5 are by definition edits to the review pack's own rules) — the earlier `D5` "a change is owed" is superseded, nothing was reverted. The review-loop cap is spent (3 attempts at cap 2); the owner chose the cap exit "the remaining finding stands as a known issue" and the review stage closes: `## Findings` keeps the one F1 row (self-supervising-diff, owner-confirmed), no longer a blocker.

```text
CONVERGENCE-ANOMALY — 1162-review-loop-review-hardening spec
- Finding ids: F3 (new) + F4 (new) / F2 repeated (folded at `6eeb0248d`); cycle 3: F1 only (decision-required, owner-confirmed the movement stands)
- Snapshots: 56369ee50b0a → 8b8193dd2cd0 (SPEC.md sha256 at the reviewed heads fb52f3233 → da990073e)
- Missed: the S3 and S1·F slices' own suites — the fold-verify suite covers only `/g` (stripped, no semantic change), and the receipt suite's threshold test uses a bare comma list the CLI's documented `--axes` value never produces
- Owning stage: source
- Why the prior review failed: the cycle-1 pass read S1–S6 but not the flag path of `foldClaimFromLine` nor the prose path of `applicableAxesOf`
- Route to owner: F3 + F4 folded (`bc202abc6`); cycle 3 ran on explicit owner instruction (`2bfd06942`, `NEEDS-DECISION`); F1 owner-decided **the movement stands** (`D6`) — the review stage closes, the PR proceeds
```

Next: close the review stage (cap exit recorded, `D6` the F1 movement stands) and hand the PR #1186 to `/audit-pr`; the same-PR S2+S2b task (P11) is closed (log `P14`); any further movement asks the owner first with the change, why and effect named.

## References

- Issue [#1162](https://github.com/gtrabanco/agentic-workflow/issues/1162) — the fold's own tracked issue (the PR closes it)
- [docs/research/2026-12-29-ceremony-cross-project-audit/2026-12-29-ceremony-cross-project-audit.md](../../research/2026-12-29-ceremony-cross-project-audit/2026-12-29-ceremony-cross-project-audit.md) — the audit whose measured families each slice exists to close
- Roadmap row [1162](../../ROADMAP.md) — the unit's index row (planned → in-progress at P1, done at PR open)
