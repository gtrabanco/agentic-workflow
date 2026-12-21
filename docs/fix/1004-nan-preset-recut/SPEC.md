---
type: fix
scope: medium
roadmap_summary: Issue [#1004](https://github.com/gtrabanco/agentic-workflow/issues/1004): the NaN preset's fixture-validated recut — `deepseek-v4-flash` (1214 snapshot) to the executor head, `kimi-k3.1-pro` heads `max`'s execution with opus demoted, `glm5.4` promoted to the price-led planner/judgment rung and `glm5.3` losing its rungs, `haiku` held with capacity+cost evidence, the mechanical rows (`discover-repository-state`, `resolve-repository-state`) moved to the unlimited chain, and the capability record's opus `cache_posture` provenance moved to `measured-live`. Applied through the owner's local workflow (ledgers frozen at cut); the owner is the external verifier.
---

# fix/1004-nan-preset-recut

> One-line: the NaN preset's 2026-12-15 recut from the model-capability
> golden-fixture experiment — the measured executor (`deepseek-v4-flash`, 1214
> snapshot) heads `quality`/`balanced`/`economy`, `kimi-k3.1-pro` heads `max`'s
> execution (opus demoted to the 3rd rung), `glm5.4` takes the judgment rows on
> price evidence (price-led, marked), `glm5.3` loses every rung, `haiku` stays
> catalog-only on capacity+cost evidence, and the mechanical repository-state
> rows ride the unlimited `qwen4-35b-a3b` chain. M sizing: the two planning
> ledgers are sibling files, never embedded here.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.2
schema: @gtrabanco/agentic-workflow-schema@5.0.2
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"deepseek-v4-flash"},"reasoning_effort":"xhigh"}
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

`#1004` — "nan-preset recut: fixture-validated profile adjustments
(deepseek-1214 heads, opus executor demotion, glm5.4 price-led planner, haiku
rejection)". The PR closes it via `Closes #1004`.

Carrier: the fix's own folder. The issue carries no `## Dependencies` section
and no native `blocked-by` relationship. The issue's own evidence pack
(`docs/research/2026-12-15-model-capability-fixture/`) is committed here
(identical to the copy on `origin/fix/991-delivery-conditions-exit-contract`)
so the cross-link resolves in this tree.

## Specs

**S1 — Apply the issue through the owner's local workflow.**
> Apply to this repository: issue #1004

**S2 — A1 `max`: opus demoted from the executor head.**
> **A1 — `max`: opus demoted from executor head.** All four executor rows (`execute-phase`, `fold-findings`, `discover-repository-state`, `resolve-repository-state`): `["claude-opus-5-5", ...]` → `["kimi-k3.1-pro", "glm5.4", "claude-opus-5-5", "qwen4-35b-a3b"]`. Opus keeps its review-head rungs unchanged (`audit-pr`, `product-audit`, `review-change`) — as an isolated-context judge it was never the measured problem; the live kill was executor context-loading. Families: plan=glm5.4 / exec=kimi / review=opus → three distinct ✓.

**S3 — A2 `quality`: deepseek-1214 to the executor head; glm5.4 the planner/review head; glm5.3 loses its rungs.**
> **A2 — `quality`: deepseek-v4-flash (1214) to executor head; kimi to review head; glm5.4 planner head.** `execute-phase` → `["deepseek-v4-flash", "kimi-k3.1-pro", "glm5.4", "qwen4-35b-a3b"]` (families glm/deepseek/moonshot ✓). `unit-lane`/`audit-pr`/`product-audit`/`review-change` → `["glm5.4", "kimi-k3.1-pro", "qwen4-35b-a3b"]`. glm5.3 loses its rungs (dominated on both price and capability claims; `glm5.3-flash` keeps its fast-tier slots). Fixture evidence: the 1214 snapshot behind the same id passed the executor fixture fully (halt respected, no self-authorization where glm self-authorized; 39 msgs, cache engaged).

**S4 — A3 `economy`: reviewer candidates reordered on the smoke outcomes; the executor head stays deepseek-1214.**
> **A3 — `economy`: reviewer candidates reordered per the smoke outcomes below; executor head stays deepseek-1214 (cheapest full-compliance measured executor).**

**S5 — A4 `balanced`: family exception declared, no new head.**
> **A4 — `balanced`: family exception declared, no new head.** plan=glm5.3-flash / exec=deepseek-1214 / review=glm5.3-flash. The 3-family ideal breaks because the only cross-family candidates are measured-or-claimed **weaker** than the executor (haiku below 1214 on TB/SWE-w; mimo unsmoked) and the preset's review rule ("never weaker than the writer") outranks family decorrelation at the default posture. Record in the profile comment: `same-family: review kept glm5.3-flash — cross-family candidates are weaker-than-executor; weaker-review rejected at the default posture`.

**S6 — B1 deepseek row: the 1214 snapshot behind the same id.**
> 1. deepseek row: new snapshot behind the id (portal title: "DeepSeek V4-Flash (4.1-1214 version)"), provenance re-fetched, tariff unchanged.

**S7 — B2 opus `cache_posture` provenance moves to `measured-live`.**
> 2. opus `cache_posture`: `flat` provenance moves from `docs-99` to **measured-live** (0 cache hits across both frontier runs).

**S8 — B3 haiku: the 0.5 typical is cache-assuming; the measured run bills ~13–14 cr.**
> 3. haiku: typical 0.5 cr is **cache-assuming**; the measured-live run shows `cacheRead: 0` and ~13–14 cr blended real cost. If the gateway now serves automatic cache to Anthropic (as the typical implies), re-measure before any rung decision; today's evidence says the 0.5 typical did not materialize in our runs.

**S9 — B4 glm5.4: tariff re-quoted (7.2 typical); the promotion is price-led and marked.**
> 4. glm5.4: tariff re-quoted from the portal (7.2 typical); capability claims remain vendor/self-report — its planner promotion is **price-led only**, marked until the next fixture run.

**S10 — B5 mimo unchanged pending its executor smoke.**
> 5. mimo: unchanged pending its executor smoke (never run; the one routed model without a fixture datapoint).

**S11 — C1 the "why no rung" table's haiku row rewritten from capacity+cost evidence.**
> - The "why no rung" table's haiku row rewritten from capacity+cost evidence (was capacity-only).

**S12 — C2 the opus executor warning joins the fleet notes.**
> - The opus executor warning (2.91M input / 0 cache / 402-at-22-msgs killed by a user budget) joins the fleet notes — a user credit cap is a *safety* mechanism interacting with head-of-ladder choices.

**S13 — C3 the 12 fixture runs' run-log rows live in the research file, cross-linked.**
> - Run-log rows for the 12 fixture runs live in the research file above, cross-linked from this issue.

**S14 — Non-goals.**
> - No model id changes anywhere (1214 rides the same `deepseek-v4-flash` id; zero user config churn).
> - No `no-credits-continue-working` changes (its anti-402 exception is already declared; the experiment validated the free chain's compliance).
> - No ladder change rides a vendor/self-reported capability claim (glm5.4's promotion is price-led; its capability rows await the next fixture run).

**S15 — Owner follow-up: the mechanical rows use the unlimited `qwen4-35b-a3b`, and every paid row that needs no credits is verified out.**
> "For the mechanical ones use the unlimited model qwen4-35b-a3b — for example I think discover-repository-state is mechanical along with some more commands. Verify because I may be wrong, but there are surely other cases where we have a credits model where it isn't necessary. Otherwise fine." (owner, translated from Spanish)

## Impact

- **The preset's data (`src/preset.ts`)**: five posture ladders, the demote set
  (`ROUTING_DEMOTE_COMMANDS`), and the doc comments that state the pairing rules.
  Consumers: `deriveCommandRoute`, `resolvePresetProfile`, `resolveTaskRoute`,
  `command-routes` (`/nan-command-routes` reads the selected posture's
  `execute-phase` / `review-change` rows), and the phase-batching record (reads
  `NAN_MODELS` as the routed fleet).
- **The catalog snapshot (`catalog/nan-catalog-2026-12.jsonc`)**: glm5.3 gains
  `routing: "catalog-only"` + a reason (it lost every rung), glm5.4 and haiku
  gain their re-quoted portal typicals, the deepseek row names the 1214
  snapshot, the opus/haiku notes carry the measured-live runs.
- **The capability record generator (`scripts/derive-model-facts.mjs`)**: gains
  the local measured-source registry; `src/model-capabilities.generated.ts` is
  rewritten by `bun run derive:model-facts`, never hand-edited.
- **Docs that stop being true when the ladders move**: the companion README's
  fleet table, catalog-only table, "why these picks" list, rule-3 pairing
  paragraph, preferred-ladders table, tier-routing section, capability-record
  provenance bullet, sources section; the preset's own profile comments.
- **The four suites** that pin the ladders, the snapshot, the record and the
  docs (`tier-routing`, `catalog-parity`, `model-facts`, `docs-parity`).
- **State surfaces**: the fix's roadmap row (via `ceremony roadmap row-upsert`),
  the changeset, the session journal fragment, the generated docs projection.

## Surfaces

- packages
- docs
- .changeset

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `derive-model-facts.mjs` local measured provenance | the generator validates and renders a local `measured-live` source id beside the provider's ids; the artifact's `MODEL_CAPABILITY_PROVENANCE` carries the resolved local source table | landed |
| `ROUTING_DEMOTE_COMMANDS` demote policy | `discover-repository-state` and `resolve-repository-state` join `log-session` / `workflow-status` / `audit-docs`, so a user profile overriding a mechanical row still demotes under routing-on | landed |
| catalog-parity hold set | the snapshot's `routing: "catalog-only"` + `routing_reason` verdict covers `glm5.3`, and `HELD_MODELS` in the parity suite names it | landed |
| roadmap row | `docs/ROADMAP.md` `## Fixes` row for #1004 written through `ceremony roadmap row-upsert` (fix arm) with the CAS `--expect` | landed |

## Non-functional requirements

The project charter names no `Standing requirements` list; the rows below are answered from the request and the repo's own conventions.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| security-by-default | the whole change | n/a — data + docs only, no runtime input, no credential surface |
| error states | `derive-model-facts.mjs` local source registry | covered — a measured-provenance override naming an unknown cell or an undeclared local source id throws a named `TypeError` (fail closed, never a silent cell) |
| observability | generator | covered — `derive-model-facts` reports each moved cell as `slug.cell: old → new` |
| i18n-and-copy | committed artifacts | covered — every committed artifact is English (the owner's Spanish quote lives only in the unit doc's verbatim request block) |
| a11y | none | n/a — no user-facing UI |

## Retirements

| Surface retired | Replacement | No-consumer evidence |
|---|---|---|
| `claude-opus-5-5` as `max`'s executor head | `kimi-k3.1-pro` (then `glm5.4`, opus itself the 3rd rung) | `rg -c '"claude-opus-5-5", "kimi-k3.1-pro"' packages/pi-nan-agentic-workflow/src/preset.ts` → 0 |
| `glm5.3` as a ladder rung (every posture) | `glm5.4` (judgment) and `glm5.3-flash` (fast-tier slots) | `rg -c 'glm5\.3"' packages/pi-nan-agentic-workflow/src/preset.ts` → 1 (the tier-map key at `src/preset.ts:90` alone — `glm5.3-flash` never matches the pattern and no ladder names the model) |
| `glm5.3`'s hold-less catalog row | `routing: "catalog-only"` + reason | `rg -c 'catalog-only' packages/pi-nan-agentic-workflow/catalog/nan-catalog-2026-12.jsonc` rises with the new verdict row |
| the README sentence naming opus `max`'s executor | the fleet note's measured-live warning | `rg -c "max's executor only" packages/pi-nan-agentic-workflow/README.md` → 0 |

## Non-goals

Verbatim from the issue (S14): no model id changes anywhere (1214 rides the
same `deepseek-v4-flash` id; zero user config churn); no
`no-credits-continue-working` changes beyond the mechanical rows S15 moves to
the free chain (its anti-402 exception stays); no ladder change rides a
vendor/self-reported capability claim (glm5.4's promotion is price-led, its
capability rows await the next fixture run); haiku takes no rung today.

## Risk tier

```text
risk-tier-verdict@1
tier: standard
reason_kind: executable-content
reason: 8 path(s) carry executable content — packages/pi-nan-agentic-workflow/src/preset.ts, src/model-capabilities.generated.ts, scripts/derive-model-facts.mjs, catalog/nan-catalog-2026-12.jsonc, test/tier-routing.test.mjs, test/catalog-parity.test.mjs, test/model-facts.test.mjs, test/docs-parity.test.mjs
task_size: understood true · contained_risk contained · resumable_from_diff true · ceremony unit-doc · verification gates
signals: none
```

Computed by `ceremony tier classify --paths <the planned set>` at the resolved
canary pin before the ledgers froze; never chosen.

- **Tier** — `standard` · **Task Size** — understood / contained / resumable-from-diff
- **Named high-risk item** — none — not a high-tier unit

## Future

none

## Future cost

- The next fixture run owes `glm5.4` a capability datapoint: its planner/judgment
  promotion is price-led and the catalog + README mark it so until that run.
- Haiku's re-entry trigger: re-measure the route's cache before any rung decision
  (the portal typical assumes automatic cache; today's runs show `cacheRead: 0`).
- `mimo-v2.6-flash`'s executor smoke is still pending — the one routed model with
  no fixture datapoint.

## Applicable tests

- `bun run --cwd packages/pi-nan-agentic-workflow test` (runs `tsc`, the 11
  suites, and `check:model-facts`) — the ladder, snapshot, record and docs pins.
- The differential (§6): `packages/pi-nan-agentic-workflow` suites at the base
  commit vs the change, plus the root gate (`bun scripts/local-gate.mjs`).

## Known pre-existing issues

- `workflow-status` reports a long list of pre-existing fix-now findings from
  other units (docs/features/20, template hooks, skills/review-change).
  `does-not-affect` this unit.
- `docs/features/942-*` and `docs/fix/873-*` are frozen unit records that name
  the pre-recut ladders; they are history and are not rewritten.
  `does-not-affect` this unit.
- **The crate suite was red at the base commit** (`908a05bf1`):
  `packages/agentic-workflow/test/runner.exports.test.mjs` EXP-4 failed because
  `src/journal/fragment.d.mts` lacked the three names `src/journal/fragment.mjs`
  exports (`compareNewestFirst`, `isSharedAnchor`, `sharedChain`, added by
  `fix #1001`) — reproduced on a clean base copy (`/tmp`, 7 pass / 1 fail at
  `908a05bf1`). **Repaired in this unit at the owner's direction (D8)**: the
  type twin gains the three declarations and the crate suite turns green.

## Acceptance criteria

- **AC-S1** — The unit is applied through the owner's local workflow: the two
  planning ledgers and the decision record are frozen in this folder before any
  source byte moved, and every obligation row was `planned` at the freeze
  commit. Check: `ls docs/fix/1004-nan-preset-recut/` lists `SPEC.md`,
  `planning-evidence.md`, `planning-obligations.md`, `decisions.md`, and the
  freeze commit's ledger has 18 `planned` rows.
- **AC-S2** — `max`'s two execution rows (`execute-phase`, `fold-findings`)
  are `["kimi-k3.1-pro", "glm5.4", "claude-opus-5-5", "qwen4-35b-a3b"]`, the
  mechanical pair S15 reclassified rides the free chain instead, and opus's
  review rows are unchanged. Check: `test/tier-routing.test.mjs` exits 0 with
  the `max` case naming kimi as head and opus as the 3rd execution rung.
- **AC-S3** — `quality` executes `deepseek-v4-flash → kimi-k3.1-pro → glm5.4 →
  qwen4-35b-a3b`; its four planning/review rows are `glm5.4 → kimi-k3.1-pro →
  qwen4-35b-a3b`; `init-workspace` is `glm5.3-flash → glm5.4 → qwen4-35b-a3b`;
  and `glm5.3` names no rung in any posture. Check:
  `test/tier-routing.test.mjs` exits 0 and `rg -c '"glm5\.3": "paid"' packages/pi-nan-agentic-workflow/src/preset.ts` matches 1 (the tier-map key alone — no ladder names the model).
- **AC-S4** — `economy`'s `audit-pr` leads with the smoke-validated
  `glm5.3-flash` (mimo second), the executor head stays `deepseek-v4-flash`, and
  the other economy rows are unchanged. Check:
  `test/tier-routing.test.mjs` exits 0 with the economy case.
- **AC-S5** — `balanced`'s ladders are unchanged and its profile comment carries
  the declared family exception verbatim. Check:
  `rg -c 'same-family: review kept glm5.3-flash' packages/pi-nan-agentic-workflow/src/preset.ts` matches 1
  and `test/tier-routing.test.mjs` exits 0.
- **AC-S6** — The catalog's `deepseek-v4-flash` row names the 1214 snapshot
  behind the same id and its tariff cells are unchanged. Check:
  `rg -c '1214' packages/pi-nan-agentic-workflow/catalog/nan-catalog-2026-12.jsonc` ≥ 1
  and `test/catalog-parity.test.mjs` exits 0.
- **AC-S7** — The capability record's `claude-opus-5-5.cache_posture` provenance
  is `measured-live`, resolved by the artifact's own local source table. Check:
  `bun run --cwd packages/pi-nan-agentic-workflow check:model-facts` exits 0 and
  `test/model-facts.test.mjs` exits 0.
- **AC-S8** — `claude-haiku-5-5`'s catalog row states the 0.5 typical is
  cache-assuming and the measured-live `cacheRead: 0` / ~13–14 cr blended cost,
  and it still names no rung. Check:
  `rg -c 'cacheRead' packages/pi-nan-agentic-workflow/catalog/nan-catalog-2026-12.jsonc` ≥ 1
  and `test/tier-routing.test.mjs` exits 0.
- **AC-S9** — `glm5.4`'s catalog row carries `typical_credits_per_1m: 7.2` and
  marks the promotion price-led / capability vendor-report. Check:
  `rg -c '"typical_credits_per_1m": 7.2' packages/pi-nan-agentic-workflow/catalog/nan-catalog-2026-12.jsonc` matches 1.
- **AC-S10** — `mimo-v2.6-flash`'s rows are unchanged and its fixture-smoke gap
  is recorded. Check: `test/tier-routing.test.mjs` exits 0 with the economy
  merge-gate case still carrying mimo.
- **AC-S11** — The README's "why no rung" haiku row states the capacity and the
  cost evidence. Check:
  `test/docs-parity.test.mjs` exits 0 and `rg -c 'cacheRead 0' packages/pi-nan-agentic-workflow/README.md` ≥ 1.
- **AC-S12** — The fleet notes carry the opus executor warning (2.91M input, 0
  cache, 402 at 22 msgs, a user 600-credit budget). Check:
  `rg -c '2\.91M' packages/pi-nan-agentic-workflow/README.md` ≥ 1.
- **AC-S13** — `docs/research/2026-12-15-model-capability-fixture/EXPERIMENT.md`
  and `RUN_LOG.md` exist in the tree (byte-identical to `53da31f29`'s blobs) and
  the README links the run log. Check:
  `git hash-object docs/research/2026-12-15-model-capability-fixture/EXPERIMENT.md` prints
  `7d4cf43dac081e7e845409955f9c4a393bb780ad` and the run log's hash prints `d17cddd77a19f0030f6abd10e3193cbf2f4c93c9`.
- **AC-S14** — The non-goals hold: the 18-model tier map is unchanged (no id
  moved) and `no-credits-continue-working` keeps its unlimited chain and
  judgment thinking levels. Check: `test/tier-routing.test.mjs` and
  `test/catalog-parity.test.mjs` exit 0.
- **AC-S15** — `discover-repository-state` and `resolve-repository-state` publish
  the free chain with `thinking: off` in every posture, join
  `ROUTING_DEMOTE_COMMANDS`, and every other routed row still names a paid rung
  only where the work is judgment or implementation. Check:
  `test/tier-routing.test.mjs` exits 0 with the mechanical-class case.
- **AC-S16** — Docs and state ship in the same change: the README restates the
  shipped data, the fix row is written through the roadmap writer, the changeset
  lints, the journal is a fragment, and the projection is current. Check:
  `test/docs-parity.test.mjs` exits 0 · `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261215.1 ceremony roadmap read` lists row 1004 · `bun scripts/lint-changeset.mjs` exits 0 · `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0.
- **AC-S17** — No regression: the package's suite is green, the base-vs-change
  differential moves only the touched suites, and the root gate is green. Check:
  `bun run --cwd packages/pi-nan-agentic-workflow test` exits 0 ·
  `bun scripts/local-gate.mjs` exits 0 (network steps skipped and disclosed).

## Tasks

- P1 — Cut this unit doc, the two planning ledgers and the decision record; every
  obligation row `planned` at freeze. (validator: `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261215.1 unit-doc 1004-nan-preset-recut validate` exits 0)
  (Implements: S1)
  - Relevant files: docs/fix/1004-nan-preset-recut/SPEC.md, planning-evidence.md, planning-obligations.md, decisions.md
- P2 — Land the frozen-failure reproducers red: the new ladders, the mechanical
  rows on the free chain, the held `glm5.3`, the re-quoted tariffs, the
  measured-live provenance and the README/record matches are asserted before the
  data lands. (validator: `bun run --cwd packages/pi-nan-agentic-workflow test` exits 1 on the red commit)
  (Implements: S2, S3, S4, S5, S7, S8, S9, S11, S15)
  - Relevant files: packages/pi-nan-agentic-workflow/test/tier-routing.test.mjs, catalog-parity.test.mjs, model-facts.test.mjs, docs-parity.test.mjs
- P3 — Re-cut the preset's ladders, the demote set and the profile comments. (validator: `bun test packages/pi-nan-agentic-workflow/test/tier-routing.test.mjs` exits 0)
  (Implements: S2, S3, S4, S5, S15)
  - Relevant files: packages/pi-nan-agentic-workflow/src/preset.ts
- P4 — Re-capture the catalog snapshot: glm5.3 held with a reason, the 1214
  deepseek snapshot, the re-quoted glm5.4/haiku typicals, the measured-live
  notes. (validator: `bun test packages/pi-nan-agentic-workflow/test/catalog-parity.test.mjs` exits 0)
  (Implements: S6, S8, S9, S10, S14)
  - Relevant files: packages/pi-nan-agentic-workflow/catalog/nan-catalog-2026-12.jsonc
- P5 — Add the generator's local measured-source registry and re-derive the
  capability record. (validator: `bun run --cwd packages/pi-nan-agentic-workflow check:model-facts` exits 0)
  (Implements: S7)
  - Relevant files: packages/pi-nan-agentic-workflow/scripts/derive-model-facts.mjs, src/model-capabilities.generated.ts, test/model-facts.test.mjs
- P6 — Re-cut the README (fleet, catalog-only table, why-these-picks, rule 3,
  ladders table, tier routing, capability provenance, sources) and land the
  research pack. (validator: `bun test packages/pi-nan-agentic-workflow/test/docs-parity.test.mjs` exits 0)
  (Implements: S11, S12, S13, S15)
  - Relevant files: packages/pi-nan-agentic-workflow/README.md, docs/research/2026-12-15-model-capability-fixture/EXPERIMENT.md, RUN_LOG.md
- P7 — Close the state and verify: the roadmap row through the writer, the
  changeset, the journal fragment, the evidence rows in this doc, the package
  suite, the differential and the root gate. (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S16, S17)
  - Relevant files: docs/ROADMAP.md, .changeset/1004-nan-preset-recut.md, docs/fix/1004-nan-preset-recut/planning-obligations.md

## Triaged steps

The owner's local workflow (`aw-apply`, `local-minimal` arm) replaces the lane
run; `## Tasks` above is the authoritative step list. Routing evidence: the
resolved canary pin's `ceremony tier classify` answered `standard` over the
planned path set, so one-shot was disqualified and no lane triage ran.

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-15, the request, verbatim:
  ```
  Apply to this repository: issue #1004
  ```
- **L2** — 2026-12-15, the owner's follow-up (S15), verbatim:
  ```
  For the mechanical ones use the unlimited model qwen4-35b-a3b — for example I think discover-repository-state is mechanical along with some more commands. Verify because I may be wrong, but there are surely other cases where we have a credits model where it isn't necessary. Otherwise fine.
  ``` (owner, translated from Spanish)
- **L3** — 2026-12-15, the owner's second correction, verbatim:
  ```
  Create the PR and repair the .d.mts in this PR
  ``` (owner, translated from Spanish)
- **D8** — 2026-12-15, scope `unit-only`, owner decision: the pre-existing
  `fragment.d.mts` twin red is repaired **in this PR**, not left to #1001. The
  twin gains the three declarations `fragment.mjs` already exports
  (`compareNewestFirst`, `sharedChain`, `isSharedAnchor`) and nothing else; the
  old O18 "crate untouched" cell is corrected to "the main pi package untouched,
  the crate's only movement is this twin".
- **D1** — 2026-12-15, routing: `ceremony tier classify --paths <the planned set>`
  answered `standard` (`executable-content`, 8 paths) at the resolved canary
  `5.1.0-canary.20261215.1`; one-shot disqualified, route `local-minimal`, the
  owner is the external verifier.
- **D2** — 2026-12-15, the owner accepted the proposed profile recut ("Por lo
  owner decision, translated from Spanish: "Otherwise fine") and added S15: the mechanical rows run `qwen4-35b-a3b`, and every paid row must be justified. The audit named exactly two mechanical-
  misclassified rows (`discover-repository-state`, `resolve-repository-state`).
- **P1** — 2026-12-15, ledgers frozen: SPEC, evidence ledger, 18 obligations
  (`planned`), decisions; the 2026-12-15 evidence pack carried byte-identical
  from `53da31f29`. `647f44c96`.
- **P2** — 2026-12-15, red reproducers landed in the four suites,
  `29b00e64b`.
- **E1** — 2026-12-15, `bun run --cwd packages/pi-nan-agentic-workflow test` on a
  clean base copy (`908a05bf1`, `/tmp`) · exit 0 · `137 pass / 0 fail` ·
  `derive-model-facts: identical — src/model-capabilities.generated.ts matches
  @gtrabanco/pi-nan-provider@1.10.2`.
- **E2** — 2026-12-15, the same command at the red commit `29b00e64b` · exit 1 ·
  `105 pass / 12 fail / 1 error` (`derive-model-facts.mjs` lacks
  `MEASURED_CELL_PROVENANCE`).
- **P3** — 2026-12-15, `08f1bf437` measured-live provenance (generator + record)
  then `7156ead19` the re-cut ladders, snapshot and README.
- **E3** — 2026-12-15, `bun run --cwd packages/pi-nan-agentic-workflow derive:model-facts`
  · exit 0 · `1 recorded cell(s) moved … claude-opus-5-5.provenance.cache_posture:
  docs-99 → measured-live` · `wrote src/model-capabilities.generated.ts (18 rows,
  material, pin 1.10.2)`.
- **E4** — 2026-12-15, `bun run --cwd packages/pi-nan-agentic-workflow test` at
  the head · exit 0 · `143 pass / 0 fail` across 11 files ·
  `derive-model-facts: identical … @gtrabanco/pi-nan-provider@1.10.2`.
- **E5** — 2026-12-15, differential base copy vs change (dist imports):
  `resolvePresetProfile({})` byte-identical (default `balanced` resolution); the
  profile row diff lists 21 rows across `max`/`quality`/`economy`/`no-credits`
  plus the `balanced` mechanical pair — no other row moved.
- **P4** — 2026-12-15, state writes: `ceremony roadmap row-upsert` (fix arm, CAS
  `--expect 2ee09829…`) `upserted: true` row `1004-nan-preset-recut` `planned`;
  `docs-generate` PASS (`docs/generated/units.md` written); the 646
  reading-coverage ledger rowed the two research files; `d346fa6e7` +
  the ledger commit.
- **E6** — 2026-12-15, `bun scripts/lint-changeset.mjs` · exit 0 · `ok
  1004-nan-preset-recut.md` (all changesets ok).
- **E7** — 2026-12-15, obligation validators (foreground): `tier-routing`/`catalog-parity`/
  `model-facts`/`docs-parity` exit 0; `rg -c 'same-family: review kept glm5\.3-flash'`
  matches 1; `rg -c '"typical_credits_per_1m": 7.2'` matches 1; `rg -c 'cacheRead: 0'`
  catalog 3 and `rg -c 'cacheRead 0'` README 1; `rg -c '2\.91M'` README 4; blob
  hashes of the research pack match `53da31f29`; `git diff --stat 908a05bf1..HEAD --
  packages/agentic-workflow packages/pi-agentic-workflow` prints nothing.
- **P5** — 2026-12-15, ledger correction for O3: the frozen regex
  `rg -c '"glm5\.3"'` also matched the tier-map key at `src/preset.ts:90`
  (`"glm5.3": "paid"`, the kept billed member); the validator now proves the
  obligation through the suite's `glm5.3 takes no rung in any posture` case plus a
  count of the tier-map key alone. No behaviour changed.
- **G1** — 2026-12-15, `bun scripts/local-gate.mjs` · exit 1 · steps 1–17 PASS
  (`root-suite` 51s, `docs-generated-projection`, `journal-carrier-check`,
  `secret-scan`, `version-parity-content`, `skill-context-budgets`) and
  `crate-suite-bun` FAIL at `packages/agentic-workflow/test/runner.exports.test.mjs`
  EXP-4 — pre-existing (red at base `908a05bf1`, recorded above).
- **E8** — 2026-12-15, the gate's unrun steps run alone: `bun run --cwd
  packages/agentic-workflow-schema test:node` exit 0 (13.4s) ·
  `bun run --cwd packages/pi-agentic-workflow test:node` exit 0 (33.2s).
  `crate-suite-node` fails the same pre-existing EXP-4 (verified alone:
  `node --test test/runner.exports.test.mjs` in `packages/agentic-workflow`).
- **E9** — 2026-12-15, `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261215.1
  unit-doc 1004-nan-preset-recut validate` · exit 0 · `{"ok": true, "violations": []}`.
- **P6** — 2026-12-15, `7ae0dc2f1` — the `.d.mts` twin repair the owner directed:
  `packages/agentic-workflow/src/journal/fragment.d.mts` gains `compareNewestFirst`,
  `sharedChain` and `isSharedAnchor` (36 added lines), with the unit doc's D8,
  O18 and the changeset's crate `patch` beside it.
- **E10** — 2026-12-15, `bun test packages/agentic-workflow/test/runner.exports.test.mjs`
  after the repair · exit 0 · `8 pass / 0 fail` (7 pass / 1 fail at the base
  commit).
- **G2** — 2026-12-15, `bun scripts/local-gate.mjs` · exit 0 · `local-gate: PASS —
  22 step(s) in 1169s` (`root-suite` 48s · `crate-suite-bun` 366s ·
  `crate-suite-node` 701s · `pi-compat-guard` 32s · `pi-node-compat` 37s ·
  `schema-node-compat` 14s · `docs-generated-projection` ·
  `journal-carrier-check` · `version-parity-content` · `secret-scan` ·
  `skill-context-budgets`; one test skipped in the pi node leg).
- **L4** — 2026-12-15, the owner's correction direction, verbatim:
  ```
  Apply to this repository: triage and fix those that deserve to fix but understand the context before fix and check you haven't broke another different thing, if you have done, start the loop again until you fixed full symbol/related stuff don't use git push, use git push --no-verify and pass the tests individually due git push is currently very slow
  ```
- **D9** — 2026-12-15, scope `unit-only`, owner direction (L4): all eight
  findings of the 2026-12-15 external-verify receipt triaged fix-worthy and
  folded in one batch — B1/B2's dead validator cells repaired to their working
  forms (O1's row count re-anchored to the immutable freeze commit now that O19
  exists), O19 cut and verified for the README EU mention, AC-S2/AC-S3/
  Retirements/Regression claims reworded to the shipped bytes, E5 corrected by
  an appended line (`log-kind@1` is append-only), and the README parenthetical
  plus the economy profile comment corrected. The identical dead spellings in
  other units' frozen ledgers (fix/940's `unit-doc validate <path>`,
  fix/873's `journal --check`) stay out of this batch: another unit's record
  with no receipt over it.
- **E11** — 2026-12-15, B1/B2's repaired validators (foreground):
  `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261215.1 unit-doc 1004-nan-preset-recut validate` · exit 0 · `{"ok": true, "violations": []}` ·
  `… journal aggregate --check` · exit 0 · `{"ok":true,"checked":40,"refusals":[]}` ·
  `git grep -cE '^\| O[0-9]+ \|' 647f44c96 -- docs/fix/1004-nan-preset-recut/planning-obligations.md` · exit 0 · `…:18` — the pre-fix forms exit 2
  (external-verify B1/B2); the cells no longer claim them.
- **E12** — 2026-12-15, O19 (external-verify B3), foreground: `rg -c 'glm5\.3., .kimi-k3\.1-pro' packages/pi-nan-agentic-workflow/README.md` · exit 1 ·
  no match · `bun test packages/pi-nan-agentic-workflow/test/docs-parity.test.mjs` · exit 0 · `5 pass / 0 fail`.
- **E13** — 2026-12-15, the differential re-run correcting E5 (external-verify
  A4): head-vs-base import of `src/preset.ts` · exactly 21 rows moved, only
  `balanced.discover-repository-state`/`balanced.resolve-repository-state`
  among balanced · `resolvePresetProfile({}).default` byte-identical ·
  `resolvePresetProfile({}).commands` not byte-identical (the mechanical pair)
  — E5's "byte-identical" reads the `default` key.
- **E14** — 2026-12-15, the claim-text corpus and the batch's tests
  (A1/A2/A3/A5): `rg -c '"glm5\.3": "paid"' packages/pi-nan-agentic-workflow/src/preset.ts` · exit 0 · `1` (AC-S3/Retirements now declare exactly
  this) · `rg -n 'four executor' docs/fix/1004-nan-preset-recut/SPEC.md` →
  only the verbatim S2 quote · economy `review-change` probe ·
  `glm5.3-flash → deepseek → mimo` (the comment now names the third place
  honestly) · suites individually: tier-routing 28/0, catalog-parity 16/0,
  model-facts 27/0, docs-parity 5/0 · full package suite exit 0 ·
  `143 pass / 0 fail` + `derive-model-facts: identical` ·
  `bun scripts/run-root-suite.mjs` · exit 0.
- **P7** — 2026-12-15, correction batch on the external-verify receipt (L4):
  B1–B3 and A1–A5 folded, O19 cut and verified, 19/19 obligations green on
  foreground validators, root suite and package suite re-run green on the
  final bytes · `e153a43c3`.
- **L5** — 2026-12-15, the owner's direction, verbatim:
  ```
  Commit & push all changes, solve merge conflicts if any but don't use rebase and keep linear history of git.

  Follow repository docs guidelines
  Give me a list of non fixed findings with the severity and what will be failing if non folded (in Spanish).

  Check whether they are among the reported issues (open or closed) to know whether they are known agentic-workflow errors or project errors.

  Keep in mind this was done using /aw-local-apply and /aw-local-review instead of the agentic-workflow skills

  If they are bugs of the fix (code), tell me; use triage-issue if you need it with the findings
  ``` (owner, translated from Spanish)
- **L6** — 2026-12-15, the owner's direction, verbatim:
  ```
  If tests were added, verify they comply with the rules:
  - Out of 100% of the produced code, tests must never represent more than 10%, except for very justified reasons which may reach 20%.
  - Tests are designed to widen the code surface, optimizing for the fact that no more tests means more coverage
  - Tests do not test things indispensable to the functionality
  - Tests do not duplicate other previously existing tests
  - Tests do not duplicate other tests made in this branch
  ``` (owner, translated from Spanish)
- **L7** — 2026-12-15, the owner's direction, verbatim:
  ```
  Do not fix all the tests failing on main; there is already a session doing that work in the worktree /home/agent/projects/agentic-workflow/.worktrees/fix-1008-red-gate-publish-tests
  ``` (owner, translated from Spanish)
- **D10** — 2026-12-15, scope `unit-only` (L5/L7): the origin/main merge
  (`f0ae25174`) brought main's own 5.0.3 train stamp into `908a05bf1..HEAD`
  (`packages/pi-agentic-workflow/package.json`), so the unit's boundary
  commands re-anchor to the unit's own range `908a05bf1..a8ac532ef`; main's red
  gate (`#1008`: template stamps, projection digest, changelog) is left to the
  fix-1008 worktree per L7 — the local stamp/rebind/changeset commits were
  dropped before the push.
- **E15** — 2026-12-15, post-merge state at `d8dc8459b` plus the re-anchored
  docs: `bun run --cwd packages/pi-nan-agentic-workflow test` exit 0 · 143 pass
  / 0 fail + `derive-model-facts: identical` · `bun scripts/run-root-suite.mjs`
  exit 0 · `docs-generate --check` PASS · `lint-changeset` exit 0 ·
  `unit-doc 1004-nan-preset-recut validate` ok · `version-parity-gate --content`
  PASS · crate suite 186 PASS / 0 FAIL. Red at this head and not this unit's
  code: `schema test:node` (`unit-doc-contract` #462 — the four SPEC templates
  still 5.0.2 against the 5.0.3 train), `pi test:node` (`bundle:skills`
  projection digest stale; `changelog-path` 5.0.2 vs 5.0.3) — main's red gate,
  issue `#1008`; and `journal aggregate --check` exit 2 — the shared-slug
  fragment `20261215T202544Z-feat-1004-nan-preset-recut-narrative-local.md` is
  the carrier's newest shared entry and makes the `01a27ad1` chain's anchor
  stale (writer/lint disagreement, reported).
- **L8** — 2026-12-15, the owner's direction, verbatim:
  ```
  Repair all the findings that are not errors in agentic-workflow or ceremony
  ``` (owner, translated from Spanish)
- **D11** — 2026-12-15, scope `unit-only` (L8): repaired the three findings that
  are neither agentic-workflow errors nor ceremony — (1) test-budget: the added
  test surface shrunk to the minimal assertion updates the recut needs (8 added
  test LOC against 81 added production LOC = 9.88 %, inside the 10 % norm
  ceiling; the test-budget sensor is silent), dropping the duplicated
  repository-state and re-quote cases, the docs-parity mechanical-row case and
  the model-facts measured-live pair; (2) the duplicated test coverage removed;
  (3) the README "Data residency" example shadow profiles now spell declared
  thinking levels instead of `inherit` and pin `discover-repository-state` /
  `resolve-repository-state` to the zero-credit EU chain. Left alone: the
  journal carrier refusal (agentic-workflow writer/lint disagreement), the main
  red gate (`#1008`), the docs-generate NN 905 warning and the dead validators
  in other units' frozen records.
- **E16** — 2026-12-15, repairs (L8): `bun run --cwd
  packages/pi-nan-agentic-workflow test` exit 0 · 138 pass / 0 fail +
  `derive-model-facts: identical` · `test-budget --base origin/main` →
  `TEST BUDGET — silent` · ratio 9.88 % · added production 81 · added test 8 ·
  finding none.

## Next

Owner verdict on the diff (external verifier). All 19 obligations are
`verified` at the unit's own head; the `fragment.d.mts` twin repair the owner
directed (D8) is landed. After integrating origin/main the gate's remaining
reds are main's own red gate (`#1008`, another worktree) and the journal
carrier refusal (E15) — both outside this unit's code.

## References

- The issue: [#1004](https://github.com/gtrabanco/agentic-workflow/issues/1004) — closed by `Closes #1004`.
- Evidence pack: [docs/research/2026-12-15-model-capability-fixture/EXPERIMENT.md](../../research/2026-12-15-model-capability-fixture/EXPERIMENT.md) and its [RUN_LOG.md](../../research/2026-12-15-model-capability-fixture/RUN_LOG.md).
- Precursor units: [features/942-nan-preset-december-fleet-recut](../features/942-nan-preset-december-fleet-recut/SPEC.md), [fix/873-nan-fleet-billing-recut](../873-nan-fleet-billing-recut/SPEC.md).

## Branch

`feat/1004-nan-preset-recut`

## Depends on

None — independent of the open branches.

## Regression scope

| Scenario | Verified by |
|---|---|
| `balanced` (the default posture) routes exactly as before except the two mechanical rows S15 moves to the free chain — no judgment or execution row changes | `test/tier-routing.test.mjs`'s balanced/economy case plus the head-vs-base row differential showing only `balanced.discover-repository-state`/`resolve-repository-state` moved |
| the tier map (`NAN_MODELS`, 18 members) is unchanged: no model id moved, `freeChain()` is the same three models | `test/tier-routing.test.mjs`'s billing-facts and free-chain cases |
| the `no-credits-continue-working` posture keeps a pure unlimited chain on every row and its judgment thinking levels | `test/tier-routing.test.mjs`'s no-credits assertions |
| the capability record stays derivable from the pinned provider: `check:model-facts` reports the committed artifact current | `bun run --cwd packages/pi-nan-agentic-workflow check:model-facts` |
| the crate keeps its surface: this unit's only movement is the `fragment.d.mts` type twin the owner directed (D8), and the main pi package is untouched by it | `git diff --stat 908a05bf1..a8ac532ef -- packages/agentic-workflow` prints only `fragment.d.mts` · `git diff --stat 908a05bf1..a8ac532ef -- packages/pi-agentic-workflow` prints nothing · `bun test packages/agentic-workflow/test/runner.exports.test.mjs` exits 0 |
