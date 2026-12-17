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
| `gate-receipt@1` receipts + `GATE-RAN` marks | the citation step reads them as the ceremony axes' evidence source | pending (S1) |
| `review-verify` | absorbs spec-drift's residual judgment surface (AC wording vs what shipped) | pending (S2) |
| `prose-gate-inventory.mjs` | re-classifies the two passes' remaining prose-only checks; each gets a machine owner or an honest `prose-only` declaration | pending (S3) |
| `risk-tiers.md` per-tier table | gains the `size_tier:small` compressed-lane row; `high` untouched | pending (S4) |
| `_TEMPLATE/SPEC.md` | the compressed template variant with a pinned grammar | pending (S5) |
| `ceremony-profile@1` | the profile slot the compressed pieces map to (schema package) | pending (S6) |
| `triage-issue` presentation + `workflow-status.next.alternatives` | the one-shot quote first, six-condition checklist rendered | pending (S8/S9) |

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

- P1 — Slice 1 (#825): implement the citation step in `review-change`'s applicability step + fold spec-drift's residual judgment surface into `review-verify` + re-triage `prose-gate-inventory.mjs` mentions + stale-receipt → `re-run` in the synthesizer (validator: `bun test packages/agentic-workflow/test/` review suites exit 0)
  (Implements: S1, S2, S3)
  - Relevant files: skills/review-change/SKILL.md, skills/review-change/references/REVIEW_PROCESS.md, skills/review-change/references/ADVERSARIAL_SETUP.md, skills/review-verify/SKILL.md, scripts/prose-gate-inventory.mjs, docs/workflow/GATE_INVENTORY.md
- P2 — Slice 2 (#827): the `size_tier:small` row in `risk-tiers.md`'s per-tier table + the compressed template variant in `_TEMPLATE/SPEC.md` with its pinned grammar + the ceremony-profile slot in `packages/agentic-workflow-schema/src/ceremony-profile.ts` + the expanders' fail-closed note (validator: `bun run test` in schema package exits 0)
  (Implements: S4, S5, S6, S7)
  - Relevant files: skills/execute-phase/references/risk-tiers.md, docs/features/_TEMPLATE/SPEC.md, packages/agentic-workflow-schema/src/ceremony-profile.ts, skills/unit-lane/references/STEPS.md, skills/unit-lane/references/PLAN.md
- P3 — Slice 3 (#826): `triage-issue` quotes one-shot first with the six-condition checklist rendered; `workflow-status` emits the route in `next.alternatives`; the unmet-conditions naming for non-eligible units (validator: `bun test packages/agentic-workflow/test/workflow-status-*.test.mjs` exits 0)
  (Implements: S8, S9, S10)
  - Relevant files: skills/triage-issue/references/ISSUE_PROCESS.md, skills/triage-issue/references/LABELS.md, skills/workflow-status/references/SENSOR_CORE.md, packages/agentic-workflow/src/runner/sensors/workflow-status.mjs, packages/agentic-workflow/src/runner/unit-route.mjs
- P4 — Cross-slice prose + docs currency: the touched READMEs, GATE_INVENTORY's citation map, TIER_COST's ledger contract notes, the lane's STEPS branch, and the normative-surfaces/rendered-facts rows the fold adds (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S4, S5, S8, S9, S10)
  - Relevant files: README.md, docs/workflow/GATE_INVENTORY.md, docs/workflow/TIER_COST.md, skills/unit-lane/references/STEPS.md, packages/agentic-workflow/README.md, packages/agentic-workflow-schema/README.md
- P5 — Verification: the gate receipt (producer run) + review + close-out ladder per the lane (validator: `runner gate-receipt run` exit 0 at close)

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
relay-next: create .agentic-workflow/relays/972-review-composition-economy-fold/ (charter → docs/features/972-review-composition-economy-fold/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 972-review-composition-economy-fold P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/972-review-composition-economy-fold/status.md and run agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/972-review-composition-economy-fold", leg: "1") as the final action · legs: 6 = 5 phases + 1 coherence review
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

## Next

Design step next — the judgment steps run one per turn-commit; the design step's
batched ask (DESIGN.md) owns the three open questions in `decisions.md` (Q1
citation evidence source, Q2 compressed-grammar home, Q3 one-shot emission
point). The execution hand-off (relay legs or inline `/execute-phase … P1`)
needs the owner's answer only after design+plan commit.

## References

- Umbrella: #972 (the fold, landing order, shared design surface, owner economy-evidence comment).
- Slice specs: #825 (gate citation), #827 (small-lane ceremony), #826 (one-shot first) — each kept as its slice's spec, closed as promoted into #972.
- Related: #441/#559 (one-shot verdict's origin), #359 row 96 (`prose-gate-inventory` re-triage), #823 (`review-topology@1`, fused inline review), #97 (`size_tier` publication), #436/#515 (`ceremony-profile@1`), #974 (the loop-bounds fold — #824/#828/#829's unit), #812 (ceremony re-measure, the after-sample aggregator).
- Related fix: fix 777-combined / 798 / 783 (the cost baselines #826 cites).
- Related docs: `docs/workflow/GATE_INVENTORY.md`, `docs/workflow/TIER_COST.md`, `docs/workflow/CONFIG.md` (the profile slot's four config questions at design), `docs/workflow/TIER_COST.md`'s `null` contract.
- Pre-spec: `docs/pre-spec/2026-12-17-972-review-composition-economy-fold.md` (`questions: none`).
