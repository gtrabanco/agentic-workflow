---
type: feature
scope: medium
ac-hash: b101854d5b942e1bde36fbb40c2dfe167243ca46974e935ed6877cdf69da4bf7
roadmap_summary: the review-composition economy family folds into one unit with three slices — ceremony passes retire to gate citation, size_tier:small modulates the lane into a compressed one-doc ceremony, and the one-shot route becomes triage's first quote for small evidenced fixes
---

# 972 — review-composition-economy-fold

> One-line: the review-composition economy family (#825/#826/#827) folds into one unit with three slices landing in order — gate-citation ceremony passes, the `size_tier:small` compressed lane, and the one-shot route quoted first.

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
created_by: {"tool":"pi","model":{"name":"GLM","version":"5.3 Flash"},"reasoning_effort":"high"}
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

One requirement per slice clause, cut from the fold's landing order and quoting
each slice issue's own in-scope statement verbatim (the umbrella #972 names the
order and the shared design surface; each origin issue "stays as the slice's
spec" — its acceptance criteria are carried verbatim in ACs below).

**S1 — The two ceremony passes retire to gate citation (slice 1, #825).**
> `review-change`'s applicability step replaces both passes with a **citation
> step**: for each named gate class, read the current gate receipt
> (`gate-receipt@1` / `GATE-RAN` marks) and fold pass/blocker into the
> synthesized table with the receipt's digest as evidence.

**S2 — Spec-drift's residual judgment surface merges into review-verify (slice 1, #825).**
> The residual judgment-only surface of `spec-drift` (AC wording vs. what
> shipped) merges into `review-verify`, which already opens the unit doc and
> runs validators.

**S3 — Prose-gate-inventory re-triage (slice 1, #825).**
> Prose-gate-inventory (#359, row 96 / `prose-gate-inventory.mjs`)
> re-classifies the two passes' remaining prose-only checks: each gets a
> machine owner or is declared prose-only honestly.

**S4 — size_tier:small modulates the lane's ceremony (slice 2, #827).**
> `size_tier: small` (published by `risk-tier@1` since #97 together with
> `prose` and `large`) starts **modulating the lane's ceremony**: a small tier
> pays a compressed lane — investigate+design+plan in one short unit doc
> (objective, ACs, tasks; no separate SPEC/research artifacts), implement+log,
> **one fused review run**, no `audit-pr` session — instead of the full
> `standard` ceremony.

**S5 — The compressed shape is a fixed grammar, machine-checked (slice 2, #827).**
> The unit-doc template's compressed shape is a **fixed grammar** (shorter
> sections, same required fields minus the expanded research/design half),
> pinned like the lane's other grammars so the slimming is machine-checked,
> not a tone change.

**S6 — ceremony-profile@1 gains the profile slot the compressed pieces map to (slice 2, #827).**
> `ceremony-profile@1` (#436/#515) gains the profile slot the compressed
> pieces map to, so adopted projects opt into the modulation — no silent
> behavior change for existing installs.

**S7 — The expanders stay (slice 2, #827).**
> The diff-size guard, path-protection and scope guards stay as the
> expanders: a compressed lane that outgrows `small` re-routes to the full
> ceremony by the existing fail-closed rule.

**S8 — Triage quotes one-shot first for small evidenced fixes (slice 3, #826).**
> `triage-issue` quotes `one-shot` as its first candidate verdict whenever the
> six conditions *could* hold, with the evidence checklist printed for the
> owner (consent remains explicit and per-unit).

**S9 — workflow-status emits the route in next.alternatives (slice 3, #826).**
> `workflow-status` emits the route in `next.alternatives` when the in-scope
> work matches the conditions.

**S10 — Reach, never safety (slice 3, #826).**
> The conditions' evidence requirements stay unchanged — this issue changes
> **how often the route is reached**, never its safety.

## Acceptance criteria

Induced from the three slice issues' own acceptance criteria (the request's
cut, each command-verified; the fold umbrella #972 orders the slices).

- **AC1** — a standard-tier review emits findings whose workflow-discipline/spec-drift entries all carry a gate citation or are marked prose-only — no LLM pass spins up for them (#825 AC1). Verified on this repo's own corpus at review: the synthesizer's applicability step reads `gate-receipt@1` receipts (the `GATE-RAN` ledger marks + the `runner gate-receipt verify` re-derivation) and folds pass/blocker rows with the digest as evidence; stale receipts produce a `re-run` finding, never a silent pass (#825 AC2, same table).
- **AC2** — a stale gate receipt produces a `re-run` finding, never a silent pass (#825 AC2 — the citation step's suite carries the stale-fixture case; verified via `bun test packages/agentic-workflow/test/...` beside the change).
- **AC3** — per-review token cost drops measurably (recorded in this unit's evidence, compared against the 12.2M/53-session baseline #825 cites) — the two ceremony passes' LLM sessions stop spinning up; measured after the first post-landing reviews, aggregated on #812's ceremony re-measure, never claimed earlier (#825 AC3, #823's standing Future row).
- **AC4** — a `standard`+`small` unit runs the compressed lane end-to-end and produces the same durable records (unit doc, log, fused review receipt) with no research/SPEC expansion artifacts (#827 AC1).
- **AC5** — a `high` signal on the same paths expands the ceremony with no extra decision (#827 AC2 — the per-tier table's row states the `high` licence never overrides a high-risk signal).
- **AC6** — measured cost recorded on the first small-tier run, against the 817/816 baselines (#827 AC3) — recorded in Evidence as a `tier-cost` ledger row appended after the first small-tier unit lands.
- **AC7** — the next small eligible fix reaches the `one-shot` quote with its six-condition checklist rendered; the owner grants or denies consent per unit (#826 AC1).
- **AC8** — a non-eligible unit still shows one-shot as **not** quoted (conditions unmet named), never silently skipped (#826 AC2).
- **AC9** — measured token cost of the first one-shot run is recorded (baseline: 777-combined at 0.57M) (#826 AC3) — same Evidence-posture as AC3/AC6.
- **AC10** — all existing suites pass; `bun scripts/local-gate.mjs` exits 0 at close (the three origins' final AC, one shared clause).

## Impact

- **Consumes**: `gate-receipt@1`'s receipts and freshness codes (the citation step's evidence source), the `size_tier` fact `risk-tier@1` publishes (`SIZE_TIER_KINDS`) — published since #97 and read by nobody until this unit — the six one-shot conditions' grammar (`triage-verdict@1` / ISSUE_PROCESS.md), the `review-topology@1` block (#823, fused-inline tiers), the ceremony-profile vocabulary (`CEREMONY_PROFILE_PIECES`/`ADOPTIONS`), the charter's `Ceremony profile seed` (a `docs-step: paid` adopter whose pieces the compressed lane must map), `workflow-status`'s `next.alternatives` envelope field.
- **Produces for consumers**: a citation step the synthesizer runs; the residual judgment surface folded into `review-verify`; a `size_tier:small` row in the per-tier ceremony table all slices read; a compressed unit-doc template variant with its own pinned grammar; a ceremony-profile slot the charter editor writes; a one-shot quote first in triage's presentation and a `next.alternatives` emission the sensor carries.
- **Stops being true**: "workflow-discipline and spec-drift run as LLM passes"; "size_tier is published and read by nobody"; "one-shot exists and is never quoted"; "the two ceremony passes' checks are re-derived with LLM tokens".
- **Ask-first surfaces**: the citation step reads the review-state ledger (`review-state` marks) that already records which gates ran — the design step records whether the citation reads marks, receipts, or both; the compressed template variant must not break the existing unit-doc grammar (`scaffold-contract` check travels with the template); the one-shot quote's emission point in `workflow-status` must name its field without widening the Envelope v2 contract.

## Surfaces

- packages/agentic-workflow-schema
- packages/agentic-workflow
- skills/review-change
- skills/review-verify
- skills/review-implementation
- skills/audit-pr
- skills/execute-phase
- skills/triage-issue
- skills/workflow-status
- skills/unit-lane
- docs/workflow/GATE_INVENTORY.md
- docs/workflow/TIER_COST.md
- docs/features/_TEMPLATE/SPEC.md
- scripts

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `gate-receipt@1` receipts + `GATE-RAN` marks | the citation step reads them as the ceremony axes' evidence source | done (S1 — `ceremony review cite`, `review-citation@1`, receipts first per D2) |
| `review-verify` | absorbs spec-drift's residual judgment surface (AC wording vs what shipped) | done (S2 — the absorbed judgment surface section in `review-verify`) |
| `prose-gate-inventory.mjs` | re-classifies the two passes' remaining prose-only checks; each gets a machine owner or an honest `prose-only` declaration | done (S3 — `prose-gate-retriage@1` sweep report) |
| `risk-tiers.md` per-tier table | gains the `size_tier:small` compressed-lane row; `high` untouched | done (S4/S7 — the compressed one-doc row + the expanders' fail-closed re-route) |
| `_TEMPLATE/SPEC.md` | the compressed template variant with a pinned grammar | done (S5 — `compressed-lane@1` grammar + the `compressed` shape in the selector) |
| `ceremony-profile@1` | the profile slot the compressed pieces map to (schema package) | done (S6 — the `compressed-lane` piece in `CEREMONY_PROFILE_PIECES`) |
| `triage-issue` presentation + `workflow-status.next.alternatives` | the one-shot quote first, six-condition checklist rendered | done (S8 — `one-shot-quote@1` block + `not-quoted` unmet naming; S9 — the sensor's `next.alternatives` entry on `size_tier: small` + a `questions: none` pre-spec) |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| security-by-default | the one-shot route's consent gate stays untouched; no auto-dispatch, ever | covered — #826 Non-goals verbatim; the quote's emission changes reachability only |
| error states | stale receipts fail closed to a `re-run` finding, never a silent pass | covered — AC2 |
| observability | the compressed lane keeps the durable records (Log/E lines, Evidence rows); verification shrinkage stays review-verify's curation, not the tier's | covered — #827 Non-goals |
| i18n-and-copy | committed artifacts English-only (IR9) | covered — `docs-language` gate |
| a11y | n/a — no UI surface | n/a |

## Retirements

A strictly-additive answer would be dishonest here: slice 1 **retires** the two
ceremony passes as standalone LLM pass surfaces and re-homes their checks.

- **Retired surface**: `workflow-discipline` as a review axis. Replacement: the citation step (AC1). No-consumer evidence planned at implementation red-first: `rg -c "workflow-discipline" skills docs template` — remaining hits must be the citation step's own mention + historical records only.
- **Retired surface**: `spec-drift` as a review axis. Replacement: `review-verify` absorbs the residual judgment surface (S2). Same evidence rule.
- **Retired prose**: the per-tier table's "(no separate `size_tier` consumer)" implicit gap, and ISSUE_PROCESS's presentation order (one-shot not quoted first). Replaced by S4's table row and S8's presentation.
- **Strictly additive pieces** (template variant, ceremony-profile slot, sensor emission) declare their named planned consumer in the unit folder's `decisions.md` under `residual-promise@1` when they land without an in-repo consumer.

An empty Retirement answer would state why nothing can be removed; the honest
answer is the two pass retirements above, with the no-consumer sweeps run at
implementation red-first and recorded in Evidence.

## Non-goals

From the umbrella and each slice issue, verbatim intent:

- #824/#828/#829 (the loop-bounds / high-tier family) — their own fold (#974's landing covers S3's blockers; #891 stays its own roadmap row).
- #830 (batch triage) and #831 (machine-block residency) — independent surfaces.
- Does not touch `audit-docs` (cross-document coherence audit, check 15's doc-currency).
- Adds no new gate: every cited gate exists in GATE_INVENTORY today.
- No change to the six conditions, the tier-outranks-verdict rule, or the consent gate; no auto-dispatch without owner consent, ever.
- Does not weaken `high`/auth/security/destructive/ci signals; does not remove the evidence carriers (Log/E lines); the size licence never overrides a high-risk signal.
- No change to the conditions' evidence requirements (S10) — reach, never safety.

## Risk tier

`runner ceremony tier classify --paths <the fold's declared surfaces>` was run
2026-12-17 pre-doc: verdict **standard** (reason: `executable-content`, 11
paths carry executable content; task_size: understood=true, contained,
resumable-from-diff, ceremony=unit-doc, verification=gates; no signals). The
fold's three slices are each S/M scale; the unit doc ceremony runs at
standard.

- **Tier** — standard · **Task Size** — {understood: true, contained_risk: contained, resumable_from_diff: true, ceremony: unit-doc, verification: gates}
- **Named high-risk item** — none — not a high-tier unit

## Future

- 2026-12-17 — *measured acceptance rows (AC3/AC6/AC9's after-samples)* — status: open (the three cost ACs' 「measured」 halves need runs this unit cannot fabricate: the first post-landing reviews, the first small-tier unit, the first quoted one-shot run; aggregation belongs to #812's re-measure and the TIER_COST ledger).

## Future cost

- **The citation step binds every gate-class addition**: a gate added to GATE_INVENTORY that the ceremony axes used to re-verify must be added to the citation map or be declared `prose-only` — bound: `review-change`'s applicability step and `prose-gate-inventory` re-triage.
- **The compressed-lane row binds every future tier change**: a new `size_tier` kind or a new ceremony modulation must edit the per-tier table (`risk-tiers.md`'s one home) or the lane silently drifts — bound: `executed-phase`'s tier readers and the lane.
- **The one-shot quote binds triage presentation**: every future triage verdict presentation change keeps the six-condition checklist rendering and the consent gate explicit — bound: `triage-issue` and `workflow-status`.

## Applicable tests

Red-first suites beside each change (IR4): the citation step's suite (stale-receipt → `re-run` finding fixture, digest-as-evidence row shape), `review-verify`'s absorbed-surface suite, `prose-gate-inventory.mjs` re-triage fixture, the compressed template variant's grammar suite (the `scaffold-contract` check), the ceremony-profile slot's schema suite, the per-tier table row's prose gates (`docs-language`, `skill-lint`, `normative-drift`), the triage-presentation suite + `workflow-status` alternates emission suite, plus the root gate's steps for the touched prose.

## Known pre-existing issues

- **Memory probe degraded (session-ambiguity findings)** — affects this unit's memory-boundary steps' completeness, does-not-affect the delivered code; recorded per the probe output pasted in Evidence.
- **`prose-gate-inventory.mjs` re-triage depends on the cited gates staying mechanized** — affects S3's sweep completeness, does-not-affect the rest of the fold; the sweep re-runs (#359 row 96's rubric) if a gate class moves.

## Tasks

- P1 — Slice 1 (#825, gate citation): the citation step suite lands red-first, then the citation step itself in `review-change`'s applicability step — receipts first per D2, marks fallback, stale → `re-run` (validator: `bun test packages/agentic-workflow/test/review-citation.test.mjs` exits 0)
  (Implements: S1)
  - Relevant files: skills/review-change/SKILL.md, skills/review-change/references/REVIEW_PROCESS.md, packages/agentic-workflow/test/
- P2 — spec-drift's residual judgment surface absorbed into `review-verify`; the two axes' step text retired (validator: `bun test packages/agentic-workflow/test/` review suites exit 0; negative-capability pin — sweep grep `rg -c "spec-drift" skills/review-change` before 5, after ≤2 remaining hits only retirement mentions)
  (Implements: S2)
  - Relevant files: skills/review-change/references/REVIEW_PROCESS.md, skills/review-change/references/ADVERSARIAL_SETUP.md, skills/review-verify/SKILL.md
- P3 — `prose-gate-inventory` re-triage: every remaining prose-only check of the two retired axes gets its disposition recorded (a machine owner named per check, else an honest `prose-only` declaration) in the sweep report and GATE_INVENTORY rows (validator: `bun scripts/prose-gate-inventory.mjs --root .` exits 0 with the disposition report)
  (Implements: S3)
  - Relevant files: scripts/prose-gate-inventory.mjs, docs/workflow/GATE_INVENTORY.md
- P4 — the `size_tier:small` row in `risk-tiers.md`'s per-tier table + the expanders' fail-closed re-route sentence (validator: `bun test scripts/docs-language.test.mjs` exits 0)
  (Implements: S4, S7)
  - Relevant files: skills/execute-phase/references/risk-tiers.md
- P5 — the compressed template variant in `_TEMPLATE/SPEC.md` (D2a: same `unit-doc@2` format, shorter sections, pinned grammar) with its red-first grammar suite (validator: `bun test packages/agentic-workflow/test/scaffold-contract.test.mjs` exits 0 with the new variant case)
  (Implements: S5)
  - Relevant files: docs/features/_TEMPLATE/SPEC.md, packages/agentic-workflow/test/
- P6 — the ceremony-profile slot for the compressed pieces (schema package): red-first vocabulary suite, then the slot in `ceremony-profile.ts` + the migration note (validator: `bun run test` in `packages/agentic-workflow-schema` exits 0)
  (Implements: S6)
  - Relevant files: packages/agentic-workflow-schema/src/ceremony-profile.ts, packages/agentic-workflow-schema/test/
- P7 — the one-shot quote first in triage's presentation: red-first presentation suite, then the rendered six-condition checklist, unmet conditions named for non-eligible units, consent gate explicit (validator: the new presentation fixture suite in `packages/agentic-workflow/test/` exits 0)
  (Implements: S8, S10)
  - Relevant files: skills/triage-issue/references/ISSUE_PROCESS.md, skills/triage-issue/references/LABELS.md, packages/agentic-workflow/test/
- P8 — `workflow-status` emits the one-shot route as a `next.alternatives` entry (D2b, additive widening) when in-scope work matches the conditions (validator: `bun test packages/agentic-workflow/test/workflow-status-sensor.test.mjs` exits 0 with the new alternates case)
  (Implements: S9)
  - Relevant files: skills/workflow-status/references/SENSOR_CORE.md, packages/agentic-workflow/src/runner/sensors/workflow-status.mjs
- P9 — Cross-slice prose + documentation currency: the touched READMEs, GATE_INVENTORY's citation map, TIER_COST notes, the lane's STEPS branch, and the normative-surfaces/rendered-facts rows this fold adds (validator: `bun scripts/local-gate.mjs` exits 0 — docs-language, skill-lint, normative-drift, skill-context budgets inside)
  (Implements: S1, S4, S5, S8, S9, S10)
  - Relevant files: README.md, docs/workflow/GATE_INVENTORY.md, docs/workflow/TIER_COST.md, skills/unit-lane/references/STEPS.md, packages/agentic-workflow/README.md, packages/agentic-workflow-schema/README.md, AGENTS.md
- P10 — Verification: the full behavior run at the unit head — project gate green, diff guard inside budget, evidence rows typed (validator: `bun scripts/local-gate.mjs` exits 0 at the unit head)
  (Implements: S1, S4, S5, S8, S9, S10)
- P11 — Release settle, when the unit opens a PR: after the PR exists, settle the roadmap row via the crate's writer (`runner roadmap rowUpsert`, status `done · [#N](<pr-url>)`, every other cell preserved) (validator: `runner roadmap-settle` exits 0)
  (Implements: S1, S4, S8)

## Triaged steps

> Pasted verbatim from `runner unit-route --triage 972-review-composition-economy-fold` (2026-12-17, exit 0). This block is the machine's authoritative step list; the lane never re-derives or reorders it (owner: `skills/unit-lane/SKILL.md` §Turn contract).

```text
TRIAGE — 972-review-composition-economy-fold (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs, release
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap, release: strong
Skipped: none
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/972-review-composition-economy-fold
relay-seam: ask (relay.seam; absent = relays) — the question stays open
relay-next: create .agentic-workflow/relays/972-review-composition-economy-fold/ (charter → docs/features/972-review-composition-economy-fold/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 972-review-composition-economy-fold P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/972-review-composition-economy-fold/status.md and run agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/972-review-composition-economy-fold", leg: "1") as the final action · legs: 6 = 5 phases + 1 coherence review (pre-plan cut; the plan's 11 phases re-count to 12 = 11 phases + 1 coherence review, re-printed by `unit-route --triage` 2026-12-17 post-plan) · final duty (coherence-review leg): push the branch, open the PR with `Closes #<issue>` and the unit doc as verification record, post the `/review-change` receipt at the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, and run `runner relay check 972-review-composition-economy-fold` to PASS before writing `State: Complete`
```

No `Fused:` line — the steps run separated, one turn-commit each.

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed
yet. A folded row leaves this table and becomes a `## Log` line. Rows are appended
by `review-change` and `triage-issue` — the writers the `review-findings` truth
class of the ownership map (`skills/pre-execution-review/references/LEDGERS.md`)
declares; this section is that ledger's collapsed carrier, never a second ledger,
and no other writer touches it.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-17, the request, verbatim:
  ```
  --from-issue #972
  ```
- **L2** — 2026-12-17, the fold umbrella's full body, verbatim (the three
  slices, their landing order, the shared design surface, the origin issues as
  each slice's spec, and the owner's economy-evidence comment) — recorded from
  the guarded forge read (`runner forge-read issue 972 --comments`, exit 0),
  the one read the lane's L1 cites; key clauses carried in the Specs above.
- **E1** — 2026-12-17, `runner ceremony tier classify --paths <the fold's declared surfaces>` · exit 0 · tier=standard, reason=executable-content, no signals — the Risk tier section's verdict.
- **E2** — 2026-12-17, `elicitation check --bank skills/unit-lane/references/ELICITATION.md --spec docs/pre-spec/2026-12-17-972-review-composition-economy-fold.md` · exit 0 · `ELICITATION CHECK PASS — 15 row(s) · 0 question(s) · feature`.
- **E3** — 2026-12-17, `runner memory probe` · exit 0 · degraded (session-ambiguity: `ambiguous_active_runtime_sessions` 1 finding + `sync_target_closed_space` 20 findings — HTTP, mcp-runner, binary, sync-staleness, instance-id all ok) — the memory boundaries run degraded-not-blocking; recorded here, said once, row in Known pre-existing issues.
- **E4** — 2026-12-17, `runner setup-env --check` first run · exit 1 (serena-cache/schema-dist/pi-crate-modules/dogfooding-vehicle missing) then `runner setup-env` · exit 0 — all provisioned; vehicle armed (`AGENTIC_WORKFLOW_RUNNER` → this worktree's bin).
- **E5** — 2026-12-17, research step (repo-answered receipts, R1) — `rg -n "alternatives" packages/agentic-workflow-schema/src/index.ts` (line 177: `next.alternatives: string[]` — the emission point Q3 names exists), `rg -n "GATE_RECEIPT_FRESHNESS_CODES" packages/agentic-workflow-schema/src/gate-receipt.ts` (line 64: `current, missing, invalid, stale-manifest` — the routing vocabulary stale-→re-run rides), `rg -n "workflow-discipline\|spec-drift" skills/review-change -g '*.md'` (REVIEW_PROCESS.md steps 2–3 carry both axes; `PASS_NAMES` lists neither — the retired surfaces are steps inside the process, not pass skills). Receipts recorded in planning-evidence C4–C7, C11; uncertainties stated in decisions.md Q1–Q3.
- **E6** — 2026-12-17, `phase-lint docs/features/972-review-composition-economy-fold/SPEC.md` · exit 0 · verdict PASS (11 phases, fingerprint `739b88fc…`); `unit-doc validate` · ok:true (ledgers resolve); `bun scripts/local-gate.mjs` · PASS (23 steps; two repairs en route: reading-coverage row for the new pre-spec, docs-generate projection re-pin).
- **E7** — 2026-12-17, `runner charter state --guide AGENTS.md --slots "Active objective,Standing requirements"` · exit 1 · both slots `slot absent` (degraded read recorded per DESIGN.md — the owner's request itself fixes this unit's scope; AGENTS.md:462 carries the purpose prose).
- **P1** — 2026-12-17 22:05, seed step: pre-spec written + gate-passed, unit doc + ledgers created, triage pasted · 033a17c92 — next: research.
- **P2** — 2026-12-17 22:10, research step: repo-answered receipts (E5) · b5f8466dc — next: design.
- **P3** — 2026-12-17 22:45, design step: provenance journal, D1/D2/D2a/D2b, ac-hash freeze, brief, projection re-pin, gate PASS · e0fba35ba — next: plan.
- **P4** — 2026-12-17 23:00, plan step: 11-phase cut, phase-lint PASS, delta claims, E6/E7 · 106336045 — next: execution hand-off question (owner).
- **E8** — 2026-12-18, P1 red-first + green (slice 1 / #825): `bun test packages/agentic-workflow/test/review-citation.test.mjs` — red at `eda27f446` (module absent: `Cannot find module '../src/review-citation/index.mjs'`, 0 pass / 1 error), re-based red at `9a4bb81f4` (same), green at `a8742b142` (11 pass / 0 fail against the inventory-derived citation classes) and re-run at the head `884a3d1c5` (11 pass / 0 fail). The citation op ``bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony review cite 972-review-composition-economy-fold`` · exit 0 · `review-citation@1` with 30 rows (receipt-missing → every `gate-receipt` class is a `rerun` row, never a silent pass; `prose-only` rows carry their owner). Route-budget re-basis: `skill-context --routes --json` · `failures: []` after the four review-change ceilings re-set to ceil(measured × 1.10) and the growth source named (#972, slice 1 / #825).
- **P5** — 2026-12-18, leg 1/P1 executed: gate-citation step shipped — `packages/agentic-workflow/src/review-citation/index.mjs` (`review-citation@1`, classes derived from `GATE_INVENTORY.md`'s `prose-gate-inventory@1` block, receipt via `judgeGateReceipt`, stale/missing → `rerun`), `ceremony review cite` op wired into `review.mjs`, `REVIEW_PROCESS.md` steps 2–3 replaced by the citation step (the two `workflow-discipline`/`spec-drift` LLM passes retired), `SKILL_CONTEXT_BUDGETS.json` ceilings re-based with the growth source named · red `eda27f446`/`9a4bb81f4` → green `a8742b142` → docs `884a3d1c5` — next: P2 (spec-drift's residual judgment surface folds into `review-verify`).
- **E9** — 2026-12-18, P2 red-first + green (slice 1 / #825 S2): `bun test tests/review-passes-retired.test.mjs` — red at `c4b59a5bb` (2 pass / 4 fail: the retired axes still named outside the retirement sentence, `ADVERSARIAL_SETUP.md` still lists `workflow-discipline`, a live `spec-drift` finding axis survives, `review-verify` carries no absorbed surface), green at `288d828cb` (6 pass / 0 fail). Sweep: `rg -c "spec-drift" skills/review-change` → 1 file (REVIEW_PROCESS.md:63, the retirement sentence) and `rg -n "spec-drift" skills/review-verify` → the absorbed-surface section; `rg -c "workflow-discipline" skills/review-change` → 1 (the retirement sentence only). `tests/review-pack-preamble.test.mjs` + `tests/review-topology.test.mjs` + the new suite: 20 pass / 0 fail (the preamble md5 pins hold — the absorbed surface sits outside the checklist block). Route-budget re-basis: `skill-context --routes --json` · `failures: []` after the four review-change ceilings re-set to ceil(measured × 1.10) (32105/2166, 28673/1949, 28673/1949, 29147/1971); `test-obligation-tags` PASS; `red-first` PASS.
- **P6** — 2026-12-18, leg 2/P2 executed: `spec-drift`'s residual judgment surface (AC wording vs. what shipped) lands in `skills/review-verify/SKILL.md` (`## Absorbed judgment surface — AC wording vs. what shipped`), the two retired-axis mentions in `REVIEW_PROCESS.md` step 3 and `ADVERSARIAL_SETUP.md`'s process list removed, the mechanical AC-coverage finding stays with the citation step, `SKILL_CONTEXT_BUDGETS.json` ceilings re-based with the growth source named · red `c4b59a5bb` → green `288d828cb` — next: P3 (`prose-gate-inventory` re-triage).
- **E10** — 2026-12-18, P3 red-first + green (slice 1 / #825 S3): `bun test packages/agentic-workflow/test/review-citation.test.mjs` — red at `c5b25a58a` (`SyntaxError: Export named 'RETRIAGE_CONTRACT' not found in module '…/review-citation/index.mjs'`, 0 pass / 1 error), green at `482b19fbb` (16 pass / 0 fail; the five new cases: one disposition per in-scope class, machine-owner vs prose-only honest declaration, the sweep report's closed column order + full scope coverage, missing-disposition refusal, disposition-mismatch refusal). `bun packages/agentic-workflow/bin/agentic-workflow.mjs prose-gate-inventory --repo .` · exit 0 · verdict PASS (the new `prose-gate-retriage@1` prose block does not disturb the inventory's own block; the row count is unchanged). `bun test packages/agentic-workflow/test/prose-gate-inventory.test.mjs` · 22 pass / 0 fail; `packages/agentic-workflow-schema/test/normative-drift.test.mjs` · 24 pass / 0 fail; `tests/inviolable-rules.test.mjs` · 18 pass / 0 fail; `bun scripts/red-first.mjs` · PASS (44 pairs, 0 findings).
- **P7** — 2026-12-18, leg 3/P3 executed: `prose-gate-inventory` re-triage — `packages/agentic-workflow/src/review-citation/index.mjs` gains `RETRIAGE_CONTRACT`/`RETRIAGE_DISPOSITIONS`/`retriageReport`/`parseRetriage`, one disposition row per citation-scope class checked against the inventory row's carrier (a prose row can never claim a machine owner; an omitted class is refused), `docs/workflow/GATE_INVENTORY.md` gains the `prose-gate-retriage@1` sweep report under its Triage log — 13 machine-owner rows naming the file that answers for each class, 4 honest `prose-only` rows (`test-justification`, `ask-dont-infer`, `tests-never-weakened`, `documentation-currency`) naming their rederive owner · red `c5b25a58a` → green `482b19fbb` — next: P4 (`size_tier:small` row in `risk-tiers.md`).
- **E11** — 2026-12-18, P4 red-first + green (slice 2 / #827 S4+S7): `bun test tests/risk-tier-ceremony.test.mjs` — red at `e28e8ae97` (16 pass / 3 fail: C6 no `size_tier:small` row, C6a no size-licence/expanders sentence, C6b the table carried three tier rows only), green at `83f5cdb14` (19 pass / 0 fail: C6 the compressed one-doc row with its fused review and no `audit-pr` session, C6a the high-risk signal never overridden + the diff-size guard/path-protection/scope guard named as the expanders + the fail-closed re-route, C6b the row is a modulation and never a fourth tier). Gate around the change: `tests/skill-lint.test.mjs` 28 pass / 0 fail, `packages/agentic-workflow-schema/test/normative-drift.test.mjs` 24 pass / 0 fail, `packages/agentic-workflow/test/doc-discipline.test.mjs` (`docs-language`) 21 pass / 0 fail, `tests/review-topology.test.mjs` + `tests/inviolable-rules.test.mjs` 32 pass / 0 fail, `packages/agentic-workflow-schema/test/vocabulary-parity.test.mjs` 38 pass / 0 fail, `skill-context --routes --json` `failures: []` (risk-tiers.md is not on a route, no ceiling touched), `phase-lint` PASS (fingerprint `739b88fc…`), `unit-doc validate` ok:true, `red-first` PASS (44 pairs, 0 findings).
- **P8** — 2026-12-18, leg 4/P4 executed: `size_tier:small` compressed-lane row in `skills/execute-phase/references/risk-tiers.md`'s per-tier table (a modulation of `standard` — one short unit doc, implement+log, one fused review run, no `audit-pr` session; the high-risk signal never overridden; the diff-size guard, path-protection and scope guard named as the expanders with the fail-closed re-route; the `ceremony-profile@1` adoption slot named, not claimed as built) + the "Where the tier is read" table gains the `execute-phase` size-tier consumer row; the protected `tests/risk-tier-ceremony.test.mjs` case landed under a recorded `path-protection-records@1` justification in the unit's decisions.md · red `e28e8ae97` → green `83f5cdb14` — next: P5 (the compressed template variant in `_TEMPLATE/SPEC.md`).
- **E12** — 2026-12-18, P5 red-first + green (slice 2 / #827 S5): `bun test packages/agentic-workflow/test/compressed-lane-template.test.mjs` — red at `2deec64fe` (1 pass / 5 fail: no `compressed-lane@1` grammar block in the template, the selector resolves no `compressed` shape, the export twin carries no grammar), green at `1d4e0fbce` (6 pass / 0 fail: the fenced `compressed-lane@1` block, its section rows naming `## Objective`/`## Acceptance criteria`/`## Tasks`/`## Log` and never the expanded half, `resolveUnitDocShape(["Objective","Acceptance criteria","Tasks","Log"]) === "compressed"`, the repo/export twins' grammar rows equal, `scaffold-contract check` clean). `bun run test` in `packages/agentic-workflow-schema` · 1242 pass / 0 fail (the `compressed` shape joins `UNIT_DOC_SECTION_SHAPES`; `DOC_SHAPE_FORMAT_ALIASES` maps it to `unit-doc@2` per D2a so `stampDocument` and `deriveFormat` still resolve). `bun test packages/agentic-workflow/test/provenance.test.mjs packages/agentic-workflow/test/verify.test.mjs packages/agentic-workflow/test/settled-carrier.test.mjs` · 49 pass / 0 fail; `scaffold-parity` 17, `spec-by-reference` 17, `scaffold-contract` 18, `doc-discipline` 21, `skill-lint` 28, `normative-drift` 24, `vocabulary-parity` 38, `retention-declaration` 6, `lane-era-lineage` 42, `doc-retention` 12, `ledger-ownership` 15, `residual-classify` 27, `unit-route` 68, `ceremony-unit-plan` 18, `review-topology` + `inviolable-rules` 32 — all pass. `skill-context --routes --json` `failures: []`; `phase-lint` PASS (fingerprint `739b88fc…` unchanged); `unit-doc validate` ok:true; `red-first` PASS (44 pairs, 0 findings); `version-parity-gate --content --base d1e77a16c` PASS (a `.changeset/972-review-composition-economy-fold.md` release-intent file covers the three packages the fold touches); `docs-generate --check` PASS.
- **E13** — 2026-12-18, P6 red-first + green (slice 2 / #827 S6): `bun test packages/agentic-workflow-schema/test/compressed-lane-profile.test.mjs` — red at `0ba1c1d4b` (0 pass / 5 fail: `CEREMONY_PROFILE_PIECES` had no `compressed-lane` piece, `compressed-lane: paid` parsed as `unknown-piece`, the serializer emitted nothing for the slot), and the existing `ceremony-profile.test.mjs` pin failed 1 case on the same list; green after the slot lands (6 pass / 0 fail across the new suite, `ceremony-profile.test.mjs` 14 pass / 0 fail). `bun run test` in `packages/agentic-workflow-schema` · 1247 pass / 0 fail (68 files; was 1242). Crate suites reading the profile: `ceremony-profile.test.mjs` 13 + `ceremony-re-measure.test.mjs` + `vocabulary-parity.test.mjs` 38 + `normative-drift.test.mjs` 24 → 86 pass / 0 fail; `lane-era-lineage.test.mjs` + `runner.dispatch.test.mjs` 49 pass / 0 fail; `unit-route.test.mjs` + `workflow-doctor.test.mjs` + `review-convergence-cap.test.mjs` + `coverage-gap.test.mjs` 126 pass / 0 fail; `doc-discipline.test.mjs` (`docs-language`) 21 + `skill-lint.test.mjs` 28 → 111 pass / 0 fail; `tests/triage-rescope.test.mjs` 24 pass / 0 fail; `residual-classify compressed-lane --root .` · exit 0 · state `used` (live consumer in the schema source) with the `residual-promise@1` forward promise recorded at `decisions.md:121`. `skill-context --routes --json` `failures: []`; `phase-lint` PASS (fingerprint `739b88fc…` unchanged); `unit-doc validate` ok:true; `red-first` PASS (44 pairs, 0 findings); `docs-generate --check` PASS.
- **P9** — 2026-12-18, leg 5/P5 executed: the compressed template variant lands — `docs/features/_TEMPLATE/SPEC.md` and its export twin `template/docs/features/_TEMPLATE/SPEC.md` gain the fenced `compressed-lane@1` grammar block under the Specs section (section rows for `## Objective`/`## Acceptance criteria`/`## Tasks`/`## Log`, the implement+log half, the one fused review run, no `audit-pr` session, the expanders' fail-closed re-route); `packages/agentic-workflow-schema/src/pre-execution.ts` gains `UNIT_DOC_COMPRESSED_SECTIONS` + the `compressed` shape in `UNIT_DOC_SECTION_SHAPES`; `doc-provenance.ts` (and the crate's `edit/Provenance.mjs` twin) gains `DOC_SHAPE_FORMAT_ALIASES` so `deriveFormat`/`stampDocument` resolve a compressed doc to `unit-doc@2`; the fold's `.changeset/972-review-composition-economy-fold.md` release intent lands · red `2deec64fe` → green `1d4e0fbce` — next: P6 (the `ceremony-profile@1` slot for the compressed pieces in the schema package).
- **P10** — 2026-12-18, leg 6/P6 executed: the `ceremony-profile@1` slot the compressed-lane pieces map to lands — `CEREMONY_PROFILE_PIECES` gains `compressed-lane` (scalar `paid · discarded`, per D4), the README block and its closed-vocabularies row carry the piece, `docs/workflow/MIGRATION.md` gains the additive-slot entry (a project opts in with one `compressed-lane: paid` line; an undeclared slot keeps the full ceremony), `decisions.md` records D4 and the `residual-promise@1` row naming the unit's own compressed lane as the planned consumer · red `0ba1c1d4b` → green (this commit). Same leg, the pre-existing red at this head is repaired: `docs/workflow/SKILL_CONTEXT_BUDGETS.json`'s `docs/workflow/GATE_INVENTORY.md` row re-bases its document ceilings after the P3 re-triage sweep grew the file (measured 237 lines / 108 machine / 129 prose / 12,414 est → `linesMax` 207→261, `estimateMax` 12,438→13,656 by ceil(measured × 1.10); `machineLines` 108 unchanged) — `bun test packages/agentic-workflow/test/check-skill-context.test.mjs` 1 pass / 0 fail, `skill-context --documents` PASS (9 budgeted documents) — next: P7 (the one-shot quote first in triage's presentation).
- **E14** — 2026-12-18, P7 red-first + green (slice 3 / #826 S8+S10): `bun test packages/agentic-workflow/test/triage-one-shot-quote.test.mjs` — red at `6e9b44651` (2 pass / 7 fail: `ISSUE_PROCESS.md` carried no fenced `one-shot-quote@1` block, no rendered six-condition checklist, no `not-quoted` unmet-conditions rendering, `triage-issue`'s body named no quote), green after the quote lands (9 pass / 0 fail: the `one-shot-quote@1` block with its fixed `condition | question | evidence` columns, one row per condition in the verdict block's order, the quote printed before `4. **Classify**`, the consent gate explicit per-unit and fail-closed, the `**not-quoted**` outcome naming its unmet condition, the S10 byte-identical evidence paragraph and the additive only). Gate around the change: `tests/triage-rescope.test.mjs` + `tests/skill-lint.test.mjs` + `packages/agentic-workflow/test/triage-setup-defect.test.mjs` + `vocabulary-parity` + `normative-drift` 121 pass / 0 fail; `delivery-conditions` + `gate-producer-drift` + `machine-ledger-policy` + `doc.chunks` + `doc-discipline` 93 pass / 0 fail; `check-skill-context` + `budgets.route-ceilings` + `test-budget` + `inviolable-rules` + `review-topology` 52 pass / 0 fail; `compressed-lane-template` + `ceremony-profile` + `ceremony-re-measure` + `review-passes-retired` + `risk-tier-ceremony` 55 pass / 0 fail; `skill-context --skill triage-issue` PASS (main 3363 est / 224 lines, reference 398 lines / 6,589 est inside 406 / 6,783 — no ceiling re-based); `skill-context --documents` PASS (9 budgeted documents); `skill-context --routes --json` `failures: []`; `phase-lint` PASS (fingerprint `739b88fc…` unchanged); `unit-doc validate` ok:true; `red-first` PASS (44 pairs, 0 findings); `docs-generate --check` PASS.
- **P11** — 2026-12-18, leg 7/P7 executed: the one-shot quote first in triage's presentation (S8 + S10) — `skills/triage-issue/references/ISSUE_PROCESS.md` gains the fenced `one-shot-quote@1` checklist block (six rows: condition | question | evidence) printed before `4. **Classify**`, the `**quoted**`/`**not-quoted**` outcome with each unmet condition named (never a silent skip), the explicit per-unit consent gate, and the unchanged six-condition evidence paragraph (S10: reach, never safety); `skills/triage-issue/SKILL.md`'s organic-route entry points at the quote one hop from the reference · red `6e9b44651` → green (this commit) — next: P8 (`workflow-status` emits the one-shot route in `next.alternatives`, D2b, S9).
- **E15** — 2026-12-18, P8 red-first + green (slice 3 / #826 S9): `bun test packages/agentic-workflow/test/workflow-status-one-shot-route.test.mjs` — red at `20b5513e9` (3 pass / 3 fail: `next.alternatives` carried no one-shot route on a `small` change with a `questions: none` pre-spec, the declined case named no unmet condition in `workflow_observations`, `SENSOR_CORE.md` carried no route signal), green after the route lands (6 pass / 0 fail: the additive alternative on `size_tier: small` + a `questions: none` pre-spec, `recommended`/`tier`/`reason`/`candidate_count` byte-identical with and without, the fail-closed cases for a missing pre-spec (`observation` naming the missing evidence), a pre-spec declaring a question, and a `large` change, the published SENSOR_CORE signal). Gate around the change: `workflow-status-sensor.test.mjs` 92 pass / 0 fail, `next-step-ranking.test.mjs` 29 pass / 0 fail (`--timeout 30000`), `workflow-status-compact.test.mjs` 13 pass / 0 fail, `workflow-status-pre-execution` + `workflow-status-retention` + `continuation-discipline` 18 pass / 0 fail, `normative-drift` + `vocabulary-parity` 62 pass / 0 fail, `doc-discipline` (`docs-language`) + `check-skill-context` 22 pass / 0 fail, `test-obligation-tags` 24 pass / 0 fail, `structural-sibling-pins` 8 pass / 0 fail; `skill-context --skill workflow-status` PASS after the reference ceiling re-base (SENSOR_CORE.md 3229 est / 212 lines → `referenceEstimateMax` 3212→3552 by ceil(3229 × 1.10), growth source named); `skill-context --documents` PASS (9 budgeted documents); `red-first` PASS (44 pairs, 0 findings).
- **E16** — 2026-12-18, P9 documentation currency (prose-only slice, test impact `empty`): the fold's surfaces meet their READMEs — `packages/agentic-workflow/README.md` documents `ceremony review cite` in the closed ceremony CLI row and `review.mjs`'s `unknown-op` `ops` list gains `cite` (the closed-world receipt now names it); `AGENTS.md`'s `normative-surfaces@1` gains the three new fenced grammar blocks (`compressed-lane-grammar` on the template + its export twin, `one-shot-quote-grammar` on `ISSUE_PROCESS.md`, `prose-gate-retriage-grammar` on `GATE_INVENTORY.md`) and the inventory's `normative-surface-grammar` row claims them; `skills/unit-lane/references/STEPS.md` states the `size_tier:small` compressed-lane branch citing `risk-tiers.md` (IR11); `GATE_INVENTORY.md` names the citation step as a consumer; `TIER_COST.md` records the cost ACs' (AC3/AC6/AC9) post-landing after-sample posture; `SKILL_CONTEXT_BUDGETS.json` re-bases `AGENTS.md` by the manifest's own arithmetic (858 lines / 260 machine / 18,773 est — `linesMax` 855→944, `estimateMax` 20,756→20,651, `machineLines` 257→260). Gate around the change: `normative-drift` + `vocabulary-parity` 62 pass / 0 fail, `prose-gate-inventory` 22 pass / 0 fail (two reds en route: the new surface rows were `uncited-surface` until the inventory's `surfaces` cell claimed them), `review-citation` + `prose-gate-inventory` 22 + 16 pass / 0 fail, `review-citation` + `runner.ceremony-p0` + `review.topology` 36 pass / 0 fail, `doc-discipline` (`docs-language`) 21 pass / 0 fail, `tier-cost` 22 pass / 0 fail, `doc-discipline` + `skill-lint` 49 pass / 0 fail, `review-topology` + `inviolable-rules` + `triage-rescope` 56 pass / 0 fail; `skill-context --documents` PASS (9 budgeted documents), `skill-context --routes --json` `failures: []`; `bun scripts/local-gate.mjs` PASS (23 steps, 490s); `red-first` PASS (44 pairs, 0 findings); `docs-generate --check` PASS; `phase-lint` PASS.
- **P13** — 2026-12-18, leg 9/P9 executed: cross-slice prose + documentation currency — the fold's touched surfaces meet their READMEs (the `review cite` op prose, the three `normative-surfaces@1` grammar rows, the lane's `size_tier:small` branch, the inventory's citation-consumer note, the tier-cost after-sample posture, the `AGENTS.md` budget re-base) · `d8047580b` — next: P10 (verification: the full behavior run at the unit head).
- **E17** — 2026-12-18, P10 verification at the unit head: `bun scripts/local-gate.mjs` · exit 0 · `local-gate: PASS — 23 step(s) in 525s` (all 23 steps green at `93af828ef`: workspace-install, schema-build, typecheck, crate-suite-bun + crate-suite-node, root-suite, version-parity-content, docs-generated-projection, corpus-delta-check, unit-lineage, skill-context-budgets, journal-carrier-check, log-immutability, push-identity, identity-resolved, secret-scan, temp-hygiene, tmp-gc, worktree-guard, rigidity-review, dimension-regression, schema-node-compat, pi-node-compat, pi-compat-guard, dependency-pin-gate, machine-ledger-commit, dependency-advisories — 285 suites measured; wall over the 180s budget, the slowest suites named by the gate). `runner phase-lint docs/features/972-review-composition-economy-fold/SPEC.md` · exit 0 · `verdict PASS`, 11 phases, fingerprint `739b88fc5a3f119799867c01a32c44269f1b2287ee58329680206942ebc14599` (unchanged since P4). `runner unit-doc 972-review-composition-economy-fold validate` · exit 0 · `ok: true` (`violations: []`). `runner promise-coherence` · exit 0 · `verdict PASS` (57 claims checked, 28 skipped). `runner test-budget --base origin/main` · exit 0 · `over` — added test LOC 899 is 168.04% of added production LOC 535 against the ladder's 20% ceiling — justified in `decisions.md` D5 (37 cases over five contract surfaces, IR4 red-first mandated, no padding; nothing shrunk). `runner diff-guard --base origin/main` · exit 0 · BREACH 3617 lines / 67 files against the 400/8 slice ceiling — recorded exception in `decisions.md` D6 (each phase's own commit inside its budget; only the seed commit reads 456 lines / 5 files; nothing shrunk) — AC10 at the head: exit 0. Re-run at the evidence head `30a69b5aa`: `local-gate: PASS — 23 step(s) in 508s`, exit 0.
- **P14** — 2026-12-18, leg 10/P10 executed: verification at the unit head — `bun scripts/local-gate.mjs` PASS (23 steps, 525s) at `93af828ef`, `phase-lint` PASS (11 phases, fingerprint `739b88fc…` unchanged), `unit-doc validate` ok:true, `promise-coherence` PASS (57 checked / 28 skipped); test-budget `over` justified (D5) and diff-guard aggregate exception recorded (D6); obligations O13 (gate exit 0) and O14 (cost-ACs' after-sample posture, TIER_COST.md + `## Future`) flipped `verified` — next: P11 (release settle after the PR exists) and the leg-12 coherence review (push, PR, receipt, `relay check`).
- **E18** — 2026-12-18, relay leg 11 — `runner dimension-regression --base origin/main` on the push range: the range touches 4 review surfaces (`docs/workflow/GATE_INVENTORY.md`, `skills/review-change/references/ADVERSARIAL_SETUP.md`, `skills/review-change/references/REVIEW_PROCESS.md`, `skills/review-verify/SKILL.md`); the dimension set is unchanged at 22 on both sides (base `2aae560`, head 22 dimensions / 4 changed surfaces). The first run refused `missing-reverification-evidence`; after this line the gate runs `verdict | clean` with this doc as the evidence carrier. The four edits are additive (the two retired axes fold into citation and `review-verify`'s absorbed judgment surface, no review dimension removed).
- **R1** — 2026-12-18, relay leg 11 — the relay's fresh-context final coherence review of the whole fold result, at HEAD `789c1433c` (PR #1044):

```text
REVIEW-VERDICT: PASS
- Findings: 0 material, 2 report-notes
- Evidence reproduced: yes
- AC integrity: unchanged from triage
```

  - What the review did: re-derived the AC section hash with the owner reader
    (`sectionText`) → `b101854d5b942e1bde36fbb40c2dfe167243ca46974e935ed6877cdf69da4bf7`,
    identical to the `ac-hash:` frozen at triage; walked S1–S10 against the tree:
    `packages/agentic-workflow/src/review-citation/index.mjs` (S1), the
    `## Absorbed judgment surface — AC wording vs. what shipped` section in
    `skills/review-verify/SKILL.md` (S2), the `prose-gate-retriage@1` sweep in
    `docs/workflow/GATE_INVENTORY.md` (S3), the `size_tier:small` row + the
    expanders' fail-closed re-route in `skills/execute-phase/references/risk-tiers.md`
    (S4/S7), the `compressed-lane@1` grammar in `docs/features/_TEMPLATE/SPEC.md` with
    its export twin (S5), the `compressed-lane` piece in `CEREMONY_PROFILE_PIECES`
    (S6), the `one-shot-quote@1` checklist block in `skills/triage-issue/references/ISSUE_PROCESS.md`
    (S8/S10), and `oneShotRouteSignal` in `workflow-status.mjs` (S9);
    `unit-doc validate` ok:true, `phase-lint` PASS (11 phases, fingerprint
    `739b88fc…` unchanged), `unit-lineage --stage close` LINEAGE OK (obligations
    closed 16), `promise-coherence` PASS (57 checked / 28 skipped), `bun scripts/local-gate.mjs`
    PASS (23 steps, 374s at the pre-settle head, 375s at push time).
  - Sibling sweep (clean): `rg -c "workflow-discipline|spec-drift" skills/` →
    only `REVIEW_PROCESS.md`'s retirement sentences and `review-verify`'s absorbed
    surface; no live skill still instructs the retired pass.
  - Report-notes (class `workflow`, report-only): (a) the push-range
    `corpus-delta-check` refuses against `--base origin/main` until the branch
    integrates main (33 commits behind at the time of writing; `origin/main`'s
    1032 delta is not in this branch's carrier) — the push hook's merge-base base
    passes, and the branch merges cleanly; (b) the gate wall runs over the 180s
    budget (374s / 375s) — the slowest suites are named by the gate.

## Next

The execution hand-off is answered — the owner chose **relay legs** (charter →
this doc, 12 legs = 11 phases + 1 coherence review; leg 1 shipped P1, leg 2
shipped P2, leg 3 shipped P3, leg 4 shipped P4, leg 5 shipped P5, leg 6 shipped
P6, leg 7 shipped P7, leg 8 shipped P8, leg 9 shipped P9, leg 10 shipped P10,
leg 11 shipped P11 + the coherence review, leg 12 = the close-out ladder). The
lane resumes leg-by-leg through `/execute-phase 972-review-composition-economy-fold P<k>`.
The PR is #1044; the review receipt is emitted at the pushed head.

## References

- Umbrella: #972 (the fold, landing order, shared design surface, owner economy-evidence comment).
- Slice specs: #825 (gate citation), #827 (small-lane ceremony), #826 (one-shot first) — each kept as its slice's spec, closed as promoted into #972.
- Related: #441/#559 (one-shot verdict's origin), #359 row 96 (`prose-gate-inventory` re-triage), #823 (`review-topology@1`, fused inline review), #97 (`size_tier` publication), #436/#515 (`ceremony-profile@1`), #974 (the loop-bounds fold — #824/#828/#829's unit), #812 (ceremony re-measure, the after-sample aggregator).
- Related fix: fix 777-combined / 798 / 783 (the cost baselines #826 cites).
- Related docs: `docs/workflow/GATE_INVENTORY.md`, `docs/workflow/TIER_COST.md`, `docs/workflow/CONFIG.md` (the profile slot's four config questions at design), `docs/workflow/TIER_COST.md`'s `null` contract.
- Pre-spec: `docs/pre-spec/2026-12-17-972-review-composition-economy-fold.md` (`questions: none`).
