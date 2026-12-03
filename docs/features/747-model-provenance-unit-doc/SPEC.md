---
type: feature
scope: small
ac-hash: 9993923e3788a4ce64c81fa04b80e0c235aa1aae864253d184d2d31dc28650c1
# roadmap_summary: <one line shown in the roadmap's Summary/Notes cell; unset falls back to the One-line>
---

# 747 — model-provenance-unit-doc

> One-line: every unit doc records *who thought it* — `created_by` (tool/model/effort) as schema-owned frontmatter, stamped by the lane at draft, aggregated by the doctor bundle and the journal.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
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

**S1 — thinking provenance stamped with document provenance.**
> every unit doc records *who thought it* with the same normality the doc already records *what it is*:
>
> ```text
> created_by: {"tool": "pi", "model": {"name": "…", "version": "…"}, "reasoning_effort": "…"}
> ```
>
> Consumers: `aw-doctor`/`agentic-workflow-doctor` aggregates, the headless journal, and any later cost/quality study — today a unit doc cannot answer "was the thin SPEC the model or the effort?" without re-mining session transcripts.

**S2 — the field decision lands in the schema package.**
> Field decision at design: a `created_by` addition to `doc-provenance@1` vs a sibling block — owner: `packages/agentic-workflow-schema/src/doc-provenance.ts`; **same-PR mirroring rule applies either way** (types + `schema json` + train bump via the release stamp, never a hand bump).

**S3 — the templates carry it and the lane writes it at draft.**
> Template landing: `template/docs/features/_TEMPLATE/SPEC.md` + `template/docs/fix/_TEMPLATE/SPEC.md` frontmatter (mirroring this repo's two unit-doc templates); the lane writes it when the unit doc is drafted (unit-lane, not a new skill row).

**S4 — consumers read it without breaking.**
> Aggregate read: the schema envelope's doc-provenance decode unchanged (strict parsing never breaks on the added keys); `agentic-workflow-doctor`'s bundle gets the field; journal entries pass it through where the entry grammar already carries unit ids.

**S5 — the normative surfaces follow the field.**
> Docs + budgets re-pin + `normative-surfaces@1` rows (doc-provenance family) + `.changeset/`.

## Impact

What the change touches beyond its own files:

- **Schema train bump**: adding the field under `packages/agentic-workflow-schema/src/doc-provenance.ts` mirrors into `envelope`/schema JSON projections and the rendered `CHANGELOG.md` `package-versions` facts; the version-parity gate and the probe (`probe-sha256-paths`) digest set move with it — every consumer of `doc-provenance@1` reads the train from the same surface.
- **Template consumers**: #744 grows the same templates with other fields this train (soft order, textual reconciliation); the scaffold-parity tests (`scripts/structural-sibling-pins.test.mjs`, scaffold shape tests) read the template pair, so both copies (`template/` and this repo's `docs/` mirrors) must move together.
- **Consumer behavior promise**: strict parsing never breaks on the added keys — an old unit doc with no `created_by` degrades explicitly, exactly like today's unset `type`/`scope` keys. Nothing live breaks; the doctor/journal simply report the field when present.
- **Skill prose**: `unit-lane` (and its references) names the stamp duty at draft; STEPS/SKILL wording must cite the schema surface, never restate field shapes (IR11).

## Surfaces

- `packages/agentic-workflow-schema`
- `template`
- `skills/unit-lane`
- `skills/unit-lane/references`
- `docs`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `@gtrabanco/agentic-workflow-schema` doc-provenance decode | publishes `created_by` in types + schema JSON; strict parsing passes on added keys, absent keys degrade | pending at plan |
| `agentic-workflow-doctor` bundle | the bundle renders the field for every unit doc it reads | pending at plan |
| headless journal pass-through | journal entries carry the field where the entry grammar already carries unit ids | pending at plan |
| `docs/pre-spec` elicitor/implementer families | the field's values cross-check the pre-spec's same-family declaration | pending at plan |

## Non-functional requirements

> **Enforcement — human review:** the unit's review pass reads each row's resolution; a row resolved to neither a delivery nor an `n/a` is the review's finding.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| a11y | n/a — no UI or rendering surface in this unit | n/a |
| security-by-default | every surface | values are data, never prose; no provider name privileged (issue non-negotiable 3+4); no secrets in committed artifacts (IR13) |
| error states | schema decode + doctor/journal consumers | absent field = the documented explicit degrade; never a parse failure (issue non-negotiable 2) |
| observability | the field itself is observability data | delivered by S1 |
| i18n-and-copy | every committed doc/template | English-only (IR9); the field is machine data, not an AI signature in code |

## Acceptance criteria

Derived from the request (issue #747 §Acceptance criteria and non-negotiables); each AC is induced from the scenario "a fresh lane session drafts the next unit doc" and command-verified:

- **AC1** — a unit doc drafted by the lane after merge carries `created_by` with tool + model + (when the host reports it) reasoning effort inside `doc-provenance@1`; an old unit doc without the field parses and degrades explicitly, never a parse failure. Scenario: the next unit's `doc-provenance@1` block (INV-002 stamp timing) vs any pre-747 unit doc reading back clean.
- **AC2** — the schema package publishes the field end-to-end in one train bump: `DOC_PROVENANCE_FIELDS` gains the optional key, types + dist export + the schema README's `doc-provenance@1` block row mirror it (never a hand bump), and the package suites plus `probe:sha256-paths` stay green.
- **AC3** — the doctor bundle and the headless journal pass-through render `created_by` for every unit doc they read (absent = degrade); `normative-drift` green with the updated rows.
- **AC4** — no closed vocabulary is introduced for `created_by` values: values are free structural data (tool string, model{name, version} strings, optional effort string), shape-refused when malformed, no provider name privileged (issue non-negotiables 3+4, D3).

## Retirements

Strictly additive — no surface, token, helper or narrative is removed. Nothing
can be retired: `created_by` joins `doc-provenance@1` as an added key, and
today's fallback (`type`/`scope` unset → documented degrade) stays. Computed
surface inventory (`residual-classify-inventory@1`, base `origin/main`, plan
time): 0 rows — no unit diff exists yet; the producing surface is
`created_by-in-doc-provenance@1` (named planned consumer:
`decisions.md` residual-promise@1). The first implement commit re-cuts the
inventory with the same command.

## Non-goals

- **No retro-fill**: existing unit docs keep whatever they have; the field starts at merge.
- No cost-metering, no token accounting, no provider APIs — provenance only.
- No change to `doc-provenance-grammar-family-vocabulary` behavior for consumers that don't write the field yet (absent = degraded explicitly like today's unset keys, never a hard fail on legacy docs).
- Findings discovered during implementation never expand scope.

## Risk tier

```text
risk-tier-verdict@1
{
  "contract": "risk-tier-verdict@1",
  "tier": "standard",
  "reason": "3 path(s) carry executable content: packages/agentic-workflow-schema/dist/doc-provenance.schema.json, packages/agentic-workflow-schema/src/doc-provenance.ts, skills/unit-lane/references",
  "reason_kind": "executable-content",
  "task_size": {
    "understood": true,
    "contained_risk": "contained",
    "resumable_from_diff": true,
    "ceremony": "unit-doc",
    "verification": "gates"
  },
  "signals": [],
  "paths": {
    "changed": [
      "packages/agentic-workflow-schema/src/doc-provenance.ts",
      "packages/agentic-workflow-schema/dist/doc-provenance.schema.json",
      "template/docs/features/_TEMPLATE/SPEC.md",
      "template/docs/fix/_TEMPLATE/SPEC.md",
      "skills/unit-lane/SKILL.md",
      "skills/unit-lane/references",
      "docs/features/_TEMPLATE/SPEC.md",
      "docs/fix/_TEMPLATE/SPEC.md",
      "docs/ROADMAP.md"
    ],
    "escalating": [
      "packages/agentic-workflow-schema/dist/doc-provenance.schema.json",
      "packages/agentic-workflow-schema/src/doc-provenance.ts",
      "skills/unit-lane/references"
    ],
    "inert": [
      "docs/ROADMAP.md",
      "docs/features/_TEMPLATE/SPEC.md",
      "docs/fix/_TEMPLATE/SPEC.md",
      "skills/unit-lane/SKILL.md",
      "template/docs/features/_TEMPLATE/SPEC.md",
      "template/docs/fix/_TEMPLATE/SPEC.md"
    ]
  }
}
```

- **Tier** — `standard` (classified 2026-12-03 over the issue's surface scope; the branch carries no unit diff yet) · **Task Size** — verdict.task_size: understood + contained + resumable
- **Named high-risk item** — none — not a high-tier unit

## Future

none — the request defers nothing; the #743/#744 soft order is an in-scope
dependency note, not a deferred idea.

## Future cost

| Standing obligation | Who it binds |
|---------------------|--------------|
| Every unit doc drafted from merge carries `created_by` at draft time | the lane (`unit-lane`), whenever it creates a unit doc |
| The doctor bundle keeps rendering the field for every unit doc it reads | `agentic-workflow-doctor` maintainers |
| Any schema train bump keeps the field mirrored (types + json + stamp) — never a hand bump | every unit touching `packages/agentic-workflow-schema` |

## Applicable tests

n/a — no tests step for this unit (triage: `tests n/a` — the schema package's
own suites and the root gate gate the implement and evidence steps instead).

## Known pre-existing issues

- schema package version reads `5.0.1` while the installed canary channel is
  `5.1.0-canary.20261202.1` — publish-channel identity, not a version drift —
  does-not-affect this unit (the stamp and the bump rules read the in-tree train).

## Tasks

- P1 — schema-owned `created_by`: add the optional field to `DOC_PROVENANCE_FIELDS` + structural shape validation in `doc-provenance.ts` (tool string; model record with name+version strings; optional `reasoning_effort` string; absent = no failure; malformed = typed refusal), mirror types/dist + the schema README's `doc-provenance@1` block row, add the `.changeset/` release-intent file (train bump stays release-stamp-owned), and re-pin `normative-surfaces@1` doc-provenance rows if the drift gate demands (D3: no value vocabulary is published) (validator: `cd packages/agentic-workflow-schema && bun run test && bun run probe:sha256-paths` exits 0)
  (Implements: S2, S4, S5)
  - Relevant files: packages/agentic-workflow-schema/src/doc-provenance.ts, packages/agentic-workflow-schema/README.md, packages/agentic-workflow-schema/test/doc-provenance.test.mjs, .changeset/
- P2 — template carriers: stamp a `created_by` line beside `doc-provenance@1` in the four unit-doc templates (template/ + docs/ mirrors) with a placeholder comment naming the schema owner (validator: `rg -c 'created_by' template/docs/features/_TEMPLATE/SPEC.md template/docs/fix/_TEMPLATE/SPEC.md docs/features/_TEMPLATE/SPEC.md docs/fix/_TEMPLATE/SPEC.md` exits 0, 1 hit per file)
  (Implements: S3)
  - Relevant files: template/docs/features/_TEMPLATE/SPEC.md, template/docs/fix/_TEMPLATE/SPEC.md, docs/features/_TEMPLATE/SPEC.md, docs/fix/_TEMPLATE/SPEC.md
- P3 — lane duty: unit-lane stamps `created_by` when it drafts a unit doc — prose in the skill + stamp-time reference, citing the schema owner (no field-shape restatement, IR11) (validator: `bun scripts/check-skill-context.mjs` exits 0 — budgets re-pinned where the manifest demands)
  (Implements: S1, S3)
  - Relevant files: skills/unit-lane/SKILL.md, skills/unit-lane/references/STEPS.md
- P4 — consumers: the doctor bundle and the headless journal pass-through render `created_by` when present, degrade explicitly when absent (validator: `cd packages/agentic-workflow && bun run test` exits 0)
  (Implements: S4, S1)
  - Relevant files: packages/agentic-workflow/src/doctor/**, packages/agentic-workflow/src/runner/**, packages/agentic-workflow/test/**
- P5 — verification: the whole unit's gate, including `normative-drift` and the package suites (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S2, S3, S4, S5)

### Planning evidence

One row per Engineering claim (embedded — scope S; ledger home per `skills/unit-lane/references/PLAN.md`):

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| PE-001 | the created_by field set is externally validated upstream (Codely create-plan) | INV-007 | version-pinned doc | confirmed |
| PE-002 | adding the key requires growing `DOC_PROVENANCE_FIELDS` — the parser refuses unknown keys today | INV-001 | repository | confirmed |
| PE-003 | the stamp's creation-only writer timing covers the lane's `created_by` duty | INV-002 | repository | confirmed |
| PE-004 | the train bump is release-stamp-owned; the changeset only declares intent | INV-003 | repository | confirmed |
| PE-005 | doctor bundle + journal are the two first readers | INV-004, INV-005 | repository | confirmed |
| PE-006 | no value vocabulary is owed — the must-name rule binds exported vocab only | INV-006 | repository | confirmed |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | issue #747 AC1 (INV-002) | freshly drafted unit docs carry `created_by` from merge; absent = explicit degrade, never a parse failure | 2 | P2 | unit-lane stamp | P4 gate + template readback | E row of the | verified |
| O2 | INV-001 (`doc-provenance.ts:264-269`) | strict `doc-provenance@1` decode unchanged on add/absent of the key | 1 | P1 | schema parser | schema package tests | suite green | verified |
| O3 | issue non-negotiable 2 + 3 | malformed `created_by` shape is a typed refusal, never a silent pass; values are data, never prose | 1 | P1 | schema parser | schema package tests (shape-refusal case) | suite green | verified |
| O4 | issue #747 AC3 (INV-004, INV-005) | doctor bundle + journal render the field only when present, explicit when absent | 3 | P3 | runner crate | `packages/agentic-workflow` tests | suite green | verified |
| O5 | issue non-negotiable 4 (D3) | no closed value vocabulary; no provider name privileged | 1 | P1 | schema parser | normative-drift (must-name) | gate green | verified |

## Triaged steps

> Run: `runner unit-route --triage 747` · 2026-12-03 · raw output below, verbatim.

```text
TRIAGE — 747 (feature)
Steps: research, design, plan, implement, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, evidence: strong, review: strong, docs: cheap
Skipped: tests: tests n/a, release: small scope
Budget: strong
relay: bootstrap-needed — no packet at .pi-web/relays/747-model-provenance-unit-doc
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .pi-web/relays/747-model-provenance-unit-doc/ (charter → docs/features/747-model-provenance-unit-doc/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 747-model-provenance-unit-doc P1` · STOP for the answer · on "relay" set `State: Active` in .pi-web/relays/747-model-provenance-unit-doc/status.md then dispatch_relay(packet: ".pi-web/relays/747-model-provenance-unit-doc", leg: "1") as the final action · legs: 2 = 1 phases + 1 coherence review
```

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|
| F3 | packages/agentic-workflow/src/restatement-sweep/index.mjs:237 | workflow | WARNING | report-only | resolved in-unit — P5's gate run refused `restatement-sweep` (`uncovered-claim`): leg 3's STEPS.md claim sentence asserted "cited, never restated" naming only the block id and the rule id, never a resolvable owner path, so the assertion was unverifiable. The fix names the published markdown owner (`packages/agentic-workflow-schema/README.md`) beside the `.ts` owner (commit `312f9a190`) — the claim became checkable, `restatement-sweep` PASS with 0 finding(s) |
| F2 | scripts/version-parity-gate.mjs:273 | workflow | WARNING | report-only | resolved in-unit — P5's first gate run rejected `version-parity-content` (`shipped-content-version`): P3's skill prose ships as `@gtrabanco/pi-agentic-workflow`'s content but the intent file declared only the schema package and the crate. The fix was the gate's own changeset route (feature 40): the pi package added to the existing `.changeset/747-model-provenance-unit-doc.md` frontmatter (commit `ddef1f7a5`) — the bump stays release-stamp-owned (PE-004), `lint-changeset` green, second gate run accepts all three declarations |
| F1 | packages/agentic-workflow/test/doc.query.test.mjs, test/doc.hybrid.test.mjs | test-policy | WARNING | report-only | pre-existing (P1 verified on clean `01e32d6cd` via stash) — the suites assert a no-provider environment but this machine exports `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` user config, whose stored model mismatches → `embeddings-model-mismatch` instead of `unavailable-embeddings-not-configured`; re-running the same two suites with the provider env unset → 53/53 pass, zero code changes. This unit never touches the doc-index surface (P1's diff excludes it). | P5's gate run must execute the package suites with those env vars unset (the recorded recipe above) — never a test weakening (IR3); if the owner wants the gate hermetic to user embedding config, that is a separate reported unit, not this one |

severity ladder meanings owned by `skills/review-implementation/references/CLASSIFY.md`
(§Severity ladder); `findings-table@1`'s full grammar lives in
`docs/features/_TEMPLATE/SPEC.md` — this doc carries its collapsed OPEN rows only:

```text
findings-table@1
column | shape | what it holds
id | F<n> | the stable finding id a fold and a log line cite
target | S<n> · <file>:<line> | the requirement or the location the finding names
axis | <axis> | the review axis that found it
severity | BLOCKER \| CRITICAL \| WARNING \| SUGGESTION | the published ladder
impact | blocking \| docs-only \| report-only | the finding's behavioural reach
route | fold \| replan-in-unit \| decision-required \| product owner — … \| <free prose> | where the row goes
```

## Log

- **L1** — 2026-12-03, the request, verbatim (forge issue [#747](https://github.com/gtrabanco/agentic-workflow/issues/747), OPEN):
  ````
  ## Goal

  **Model provenance in the unit doc**: every unit doc records *who thought it* with the same normality the doc already records *what it is*:

  ```text
  created_by: {"tool": "pi", "model": {"name": "…", "version": "…"}, "reasoning_effort": "…"}
  ```

  Consumers: `aw-doctor`/`agentic-workflow-doctor` aggregates, the headless journal, and any later cost/quality study — today a unit doc cannot answer "was the thin SPEC the model or the effort?" without re-mining session transcripts.

  ## Context (verified, 2026-11-27)

  - **The gap is real and asymmetric with what we already prove**: `doc-provenance@1` (the unit-doc block) stamps the *document format* provenance — `written_by: agentic-workflow@<train>`, schema version, grammars — perfectly (verified in `docs/features/_TEMPLATE/SPEC.md`). Nothing stamps the **thinking** provenance: which tool, which model, which reasoning effort produced the design/plan. Codely's `create-plan` (verified upstream, `.agents/skills/create-plan/SKILL.md`) ships exactly this frontmatter (`created_by: {tool, model.name, model.version, reasoning_effort}`, ISO 8601) — the field set is externally validated; the landing here must be ours.
  - Downstream consumers are already waiting: `agentic-workflow-doctor` (whose triage rubric reads unit docs) and the journal's headless action both reason "why did this ceremony fail" without the model field; the skill-frontmatter precedent (`metadata`) shows free-string `metadata` can carry these values without a vocabulary explosion. Open question for design: free strings vs two closed vocabularies (`tool`, `reasoning_effort`) — the schema's `must-name` rule decides.
  - Recoverability today is folklore: model names survive only as prose in session logs and are lost at trim/retention; the unit doc is the durable carrier the retention machinery preserves, so it is the right home.

  ## In scope

  - Field decision at design: a `created_by` addition to `doc-provenance@1` vs a sibling block — owner: `packages/agentic-workflow-schema/src/doc-provenance.ts`; **same-PR mirroring rule applies either way** (types + `schema json` + train bump via the release stamp, never a hand bump).
  - Template landing: `template/docs/features/_TEMPLATE/SPEC.md` + `template/docs/fix/_TEMPLATE/SPEC.md` frontmatter (mirroring this repo's two unit-doc templates); the lane writes it when the unit doc is drafted (unit-lane, not a new skill row).
  - Aggregate read: the schema envelope's doc-provenance decode unchanged (strict parsing never breaks on the added keys); `agentic-workflow-doctor`'s bundle gets the field; journal entries pass it through where the entry grammar already carries unit ids.
  - Docs + budgets re-pin + `normative-surfaces@1` rows (doc-provenance family) + `.changeset/`.

  ## Out of scope

  - **No retro-fill**: existing unit docs keep whatever they have; the field starts at merge.
  - No cost-metering, no token accounting, no provider APIs — provenance only.
  - No change to `doc-provenance-grammar-family-vocabulary` behavior for consumers that don't write the field yet (absent = degraded explicitly like today's unset keys, never a hard fail on legacy docs).

  ## Non-negotiables

  1. **One owner**: the schema package publishes the field; the templates and the skill prose cite it; no second copy (IR11, AC15).
  2. Absent field on an old unit = the documented degrade, exactly like `type`/`scope` fall back today — never a parse failure.
  3. Values are data, never prose (no "Claude was unsure" free text — that's what `decisions.md` D-rows are for).
  4. Stack-agnostic: the `tool` value names whatever host ran the session; no provider name is privileged.

  ## Acceptance criteria

  - [ ] A freshly drafted unit doc via the lane carries `created_by` with tool + model + (when the host reports it) reasoning effort; an old unit doc parses with no field and degrades explicitly.
  - [ ] The schema package's types + published json ship the field in the same train bump; `probe`/`probe-sha256-paths` and package suites green.
  - [ ] `agentic-workflow-doctor`'s bundle includes the field for every unit doc it reads; `normative-drift` green with the updated rows.

  ## Dependencies

  - **Related, soft order** (no blocker): **#743/#744** — the same templates grow other fields this train; land in any order, reconcile textually. **#740** — configs may become `.json5`, irrelevant to this field's own surface; no dependency.

  ## Surfaces

  - `packages/agentic-workflow-schema`
  - `template`
  - `skills/unit-lane`
  - `skills/unit-lane/references`
  - `docs`
  ````
- **E1** — 2026-12-03, `runner memory probe` · exit 0 · **degraded** — `session-ambiguity · failed:doctor-error · sync_target_closed_space: 20 finding(s) detected.` All other checks ok. Recorded once; the lane keeps working per the memory protocol.
- **E2** — 2026-12-03, `runner ceremony tier classify --paths <issue surfaces>` · exit 0 · tier `standard`, ceremony `unit-doc`, verification `gates` (verdict pasted in `## Risk tier`).
- **E3** — 2026-12-03, `runner elicitation check --bank skills/unit-lane/references/ELICITATION.md --spec docs/pre-spec/2026-12-03-747-model-provenance-unit-doc.md` · exit 0 · `ELICITATION CHECK PASS — 5 row(s) · 0 question(s) · feature` (same-family declared: glm5.3-flash both sides, solo-owner degradation recorded in the pre-spec).
- **E4** — 2026-12-03, `cd packages/agentic-workflow-schema && bun run test && bun run probe:sha256-paths` · exit 0 · `972 pass / 0 fail across 57 files` (suite grown by 3 #747 cases: round-trip+current read, absence decode, 9-case typed-refusal matrix with Ajv both-direction parity) · probe: `RESULT: all available SHA-256 paths agree (zero failures)`.
- **E5** — 2026-12-03, `cd packages/agentic-workflow && bun run test` · exit 1 · `provenance.test.mjs` green (incl. the #747 case) but `doc.query.test.mjs` (3 fails) and `doc.hybrid.test.mjs` fail — recorded as finding F1: both suites fail on clean `01e32d6cd` too (git-stash verified — pre-existing, untouched by this unit's diff) and pass 53/53 with this machine's `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` user config unset, so the gate recipe is "unset the provider env, never weaken the suites" (route in F1). Final full crate suite under that recipe: green, zero FAIL files.
- **E6** — 2026-12-03, test-impact `targeted` suites green: `scripts/unit-doc-contract.test.mjs` 21/21 (crate re-export + template stamps still valid), `scripts/findings-corpus.test.mjs` 17/17, `scripts/normative-drift.test.mjs` 24/24 (D3 held: no exported value vocabulary, no new must-name row demanded), `scripts/version-parity-gate.test.mjs` 53/53, `scripts/decision-promotion.test.mjs` 14/14, `scripts/index-document.test.mjs` 10/10, `scripts/release.test.mjs` 68/68 (changeset shape accepted).
- **E7** — 2026-12-03, `runner diff-guard --base 01e32d6cd` · exit 0 (pre-commit measure, staged state) · `DIFF-GUARD PASS — Lines: 350 (+334/-16) · Files: 8 (limit 8)`. Branch-level vs `origin/main` BREACHES (834 lines / 17 files) because the branch carries the two preparation commits (unit doc + pre-spec + ledgers) — recorded honestly per the anti-gaming note; no diff was shrunk and no honest split exists beyond the phase ordering.
- **E8** — 2026-12-03, `rg -c 'created_by' template/docs/features/_TEMPLATE/SPEC.md template/docs/fix/_TEMPLATE/SPEC.md docs/features/_TEMPLATE/SPEC.md docs/fix/_TEMPLATE/SPEC.md` · exit 0 · exactly `1` per file — Task P2's validator; the one hit is the canonical placeholder line inside the fence (the owner-citation comment above it avoids the token by design).
- **E9** — 2026-12-03, `bun test scripts/unit-doc-contract.test.mjs` · exit 0 · `21 pass / 0 fail` — red-first: the template-placeholder assertion landed alone (`e1385b758`) and was observed red (`20 pass / 1 fail`) before the templates turned it green.
- **E10** — 2026-12-03, `runner test-impact --base eba37b203` · exit 0 · verdict `targeted` (6 changed paths → 4 suites), all green: `scaffold-parity` 17/0, `residual-classify` 25/0, `claim-staleness` 24/0, `verified-baseline` 3/0; plus `unit-doc-contract` already pooled in E9.
- **E11** — 2026-12-03, `runner diff-guard --base eba37b203` · exit 0 (pre-commit measure, staged state) · `DIFF-GUARD PASS — Lines: 43 (+43/-0) · Files: 6 (limit 8)` — no exception needed this leg.
- **E12** — 2026-12-03, `bun scripts/check-skill-context.mjs` · exit 0 · `PASS context budgets: 33 skills` — unit-lane `5579 est / 403 lines`, at its unchanged 403 ceiling: §1's stamp paragraph was tightened one line to host the pointer, so no manifest re-pin was needed (the refusal did not name 747's lines; the prose fitted). `--routes` mode also green: `PASS route budgets: 14 routes`.
- **E13** — 2026-12-03, `bun packages/agentic-workflow/bin/agentic-workflow.mjs test-impact --base 8d99d1efc` · exit 0 · verdict `empty` — no executable path changed (skill prose only). Recorded verdict; no TDD ceremony run, no suite invented; the live golden-fixture smoke stays optional (the mechanical half runs inside P5's gate).
- **E14** — 2026-12-03, `runner diff-guard --base 8d99d1efc` · exit 0 (pre-commit measure, staged state) · `DIFF-GUARD PASS — Lines: 31 (+22/-9) · Files: 3 (limit 8)` — no exception needed this leg.
- **E15** — 2026-12-03, `bun scripts/skill-lint.mjs --skill unit-lane` · exit 0 · `skill-lint: 0 finding(s) · verdict: PASS`; prose readbacks green: `unit-doc-contract` + `doc-discipline` + `ceremony-docs` 57/57 (the #462 template readback still pins both mirrors' stamps).
- **E16** — 2026-12-03 (leg 4, red commit `4bdaab272`) — `bun test packages/agentic-workflow/test/journal.headless.test.mjs` · exit 1 · `26 pass / 8 fail` — the eight new #747 cases red alone; `bun test scripts/workflow-doctor.test.mjs` · exit 1 · `21 pass / 3 fail` — the three new doctor cases red alone (fixture doc mixes: no stamp vs stamp with `created_by`). IR4 ordering observed in an existing suite; no existing assertion touched.
- **E17** — 2026-12-03, same two suites at the delivery commit `f85747655` — `bun test packages/agentic-workflow/test/journal.headless.test.mjs` · exit 0 · `34 pass / 0 fail`; `bun test scripts/workflow-doctor.test.mjs` · exit 0 · `24 pass / 0 fail` — all eleven new cases green, every pre-existing case byte-stable.
- **E18** — 2026-12-03, `cd packages/agentic-workflow && env -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MODEL bun run test` · exit 0 · `91 PASS FILES, 0 FAIL` (the F1 recipe: provider env unset, never a test weakened) — Task P4's own validator green.
- **E19** — 2026-12-03, `runner test-impact --base b036e3314` · exit 0 · verdict `targeted` (11 changed paths, 9 executable, 31 named suites); the package-side suites inside the verdict were covered by E18's full crate run; the scripts-side named batch: `cli-coverage` + `journal-carrier-ci` + `unit-doc-contract` + `ledger-provenance` + `needs-input` + `setup-env` + `substrate` + `phase-lint` + `diff-guard` · exit 0 · `390 pass / 0 fail across 9 files`.
- **E20** — 2026-12-03, `runner diff-guard --base b036e3314` · exit 1 (pre-commit measure, staged state) · `DIFF-GUARD BREACH — Lines: 279 (< 400) · Files: 11 (> 8)` — exception recorded as D6; no diff was shrunk and the honest split does not exist (red-first suites, the two-ledger record and the three-carrier grammar mirror).
- **E21** — 2026-12-03 (leg 5), `env -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL -u …_API_KEY -u …_MODEL bun scripts/local-gate.mjs` · exit 1 · `GATE REJECTION — shipped-content-version` at `version-parity-content`: P3's skill prose ships as `@gtrabanco/pi-agentic-workflow`'s content but the intent file declared only the schema package and the crate — the gate's alternative changeset route was taken (F2): the pi package added to the existing `.changeset/` frontmatter (`ddef1f7a5`), `lint-changeset` · exit 0, re-run accepts all three declarations · `VERDICT: PASS` · `version-parity-content: exit 0`.
- **E22** — 2026-12-03 (leg 5), `bun test scripts/findings-corpus.test.mjs` · exit 1 · `1195 !== 1194` — the unit's own `F1` row landed in the corpus after the frozen count; F2 was recorded and the counts re-pinned to the measured 1196 (the corpus grew genuinely, per the test's dated provenance comments) · `17 pass / 0 fail`. After `F3` was recorded the same maintenance re-pinned to 1197 · `17 pass / 0 fail`.
- **E23** — 2026-12-03 (leg 5), `bun test scripts/reading-coverage.test.mjs` · exit 1 · `unrowed: docs/pre-spec/2026-12-03-747-model-provenance-unit-doc.md` — the unit's own pre-spec is an in-scope file no row declared the full-read claim against. Read end-to-end this session (31 lines) and rowed in the ledger exactly as units 757 and 766 rowed theirs (`66c2a1094`) · `6 pass / 0 fail`.
- **E24** — 2026-12-03 (leg 5), `bun scripts/restatement-sweep.mjs` · exit 1 · `uncovered-claim` at `skills/unit-lane/references/STEPS.md:44` — leg 3's claim sentence named only the block id and the rule id, never a resolvable owner path. The sentence now names the published markdown owner (`packages/agentic-workflow-schema/README.md`) beside the `.ts` owner (`312f9a190`) · `restatement-sweep — 6 rule(s) · 13 file(s) matched · 0 finding(s) · verdict: PASS` · suite `10 pass / 0 fail`.
- **E25** — 2026-12-03 (leg 5), `env -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MODEL bun scripts/local-gate.mjs` · exit 0 · `local-gate: PASS — 21 step(s) in 868s` · `151` root suites `PASS` / `0 FAIL` — the whole unit's gate green at `9cb450f76` under the F1 recipe (Task P5's validator: `normative-drift` 24/24 and the package suites inside the full runs). `unit-doc 747-model-provenance-unit-doc validate` → `"ok": true`.
- **E26** — 2026-12-03 (close-out), `runner relay closeout 747-model-provenance-unit-doc` · exit 0 · `state: Complete · receipt: absent · precondition: none — the review receipt is missing or stale · → Next: /review-change 747-model-provenance-unit-doc · verdict: PASS` (the packet's `relay-status@1` lines repaired same turn: Legs 6 → none, Phase: done, Review: pending, Evidence pointer).
- **E27** — 2026-12-03 (close-out), `git push -u origin feat/747-model-provenance-unit-doc` under the F1 recipe · exit 0 · pre-push hook `local-gate: PASS — 19 step(s) in 816s` (the first push attempt without the recipe failed at `crate-suite-bun` — the E22/F1 embed-env degradation, never this unit's regression); PR [#796](https://github.com/gtrabanco/agentic-workflow/pull/796) opened `Closes #747`; `runner roadmap rowUpsert docs/ROADMAP.md` · exit 0 · receipt pass.

## Next

Receipt stage at PR [#796](https://github.com/gtrabanco/agentic-workflow/pull/796):
producer gate receipt, then the review receipt (`/review-change`) is the unit's
single remaining external step — /audit-pr is never printed before that
receipt verifies current.

### Progress

- **P1** — 2026-12-03: unit opened — pre-spec written and elicitation-checked
  (PASS), unit doc created from template, risk tier + triage run and pasted
  (steps: research, design, plan, implement, evidence, review, docs) · dfe8753b6 —
  next: design step.
- **P2** — 2026-12-03: fused design+plan pass (standard tier, one loop): research
  exit recorded (research.md — carrier options + upstream receipt), claims
  journaled (INV-001..009), three-direction + precondition closure clean,
  charter headlight read (slots absent → recorded skip, D4), ACs cut and frozen
  (ac-hash 9993923e…), tasks P1..P5 with validators and closed citation set,
  planning evidence + obligations embedded · 01e32d6cd — next: relay leg 1.
- **P3** — 2026-12-03 (relay leg 1) — Task P1 done at commit `820baa6d4`: schema-owned `created_by` landed — `DOC_PROVENANCE_FIELDS` grows the optional key; `DOC_PROVENANCE_REQUIRED_FIELDS` published and the required-field loops of both the schema parser and the crate mirror moved to it, so every pre-747 stamp still decodes (O2); `malformed-created-by` typed refusal + shape rules (O3 — free structural data, no value vocabulary, D3/O5); canonical `created_by` serialization; the crate's `stampDocument` preserves a carried field at a re-cut; draft-07 projection + package README mirrored (AC2); crate re-exports extended; `.changeset/747-model-provenance-unit-doc.md` recorded (intent only — the bump stays release-stamp-owned) · path-protection-records@1 rows recorded in decisions.md · evidence E4–E7 · next: relay leg 2 (Task P2 — the four unit-doc template stamps).
- **P4** — 2026-12-03 (relay leg 2) — Task P2 done at commits `e1385b758` (red) + `0077e1cb9`: the four unit-doc templates carry the `created_by` placeholder as the canonical last line inside their `doc-provenance@1` fence plus one HTML-comment guidance beside the block citing the field set's owner (`packages/agentic-workflow-schema/src/doc-provenance.ts`, `doc-provenance@1`) — cited, never restated (IR11); the placeholder values are printable data, so both mirrors' stamps still parse and validate (the #462 readback pins the placeholder red-first). The placeholder survives a re-cut by the carried-field preservation, so replacing it at draft is the lane duty P3 writes next (S3's "lane writes it when the unit doc is drafted") · path-protection-records@1 P2 rows recorded · evidence E8–E11 · next: relay leg 3 (Task P3 — the lane duty in `unit-lane`).
- **P5** — 2026-12-03 (relay leg 3) — Task P3 done at commit `fb03a6284`: the lane duty landed in `skills/unit-lane` — §1's stamp paragraph now says the `created_by` placeholder is replaced at creation (the doc's first provenance write) and points to the stamp-time section, and `references/STEPS.md` gains **The provenance stamp's `created_by`**: replace the template placeholder with the host's own values at the first write, omitting any field the host did not report; a re-cut preserves a carried value so an unreplaced placeholder is never repaired afterwards; the field set's shape and refusals stay owned by `packages/agentic-workflow-schema/src/doc-provenance.ts` (`doc-provenance@1`) — cited, never restated (IR11); `created_by` named as the one stamp field the lane itself writes. Task P3's validator green without any manifest re-pin (the §1 paragraph tightened one line to host the pointer at 403/403) · path-protection-records@1 P3 rows recorded · evidence E12–E15 · next: relay leg 4 (Task P4 — the doctor bundle and the headless journal; closes O1/O4).
- **P6** — 2026-12-03 (relay leg 4) — Task P4 done at commits `4bdaab272` (red) + the delivery commit: the two first readers consume the field without a second parser — the doctor mine receipt's per-unit carrier gains `created_by` decoded through the crate's own `parseProvenance` (explicit `null` when a unit doc carries no fence or field; the render names `N carrying created_by`), and the bundle passes it through for every unit doc the mine read (`provenance` cell + one render line, `no created_by` for the absent); the headless journal gains the optional `--created-by <json>` declaration — the value rides the heading label's own free-text cell (the grammar's provenance slot, no new field/kind/metadata line), validated and canonically serialized by re-exporting the stamp owner's two helpers (`createdByError`, `serializeCreatedBy`) from `Provenance.mjs`, typed `malformed-created-by` refusal, explicit `createdBy: null` receipt cell when absent, `--created-by` + `--block` refused as an already-built blocker; the action declares the `created_by` input and maps it through env. README mirrored same-PR (`journal-headless-grammar@1` declaration/provenance rows, the `journal headless` CLI row, `workflow-doctor-mine@1` carrier row, a `workflow-doctor-bundle@1` provenance row — field shape cited, never restated, IR11). O1/O4 → `verified` · path-protection-records@1 P4 rows + diff-guard exception D6 recorded · evidence E16–E20 · next: relay leg 5 (Task P5 — the whole gate, then the fresh-context coherence review).
- **P7** — 2026-12-03 (relay leg 5) — Task P5 done at commits `ddef1f7a5` (changeset amendment), `81d8dc083` (F2 + corpus re-pin 1196), `66c2a1094` (reading-coverage row for the unit's own pre-spec), `312f9a190` (STEPS claim made checkable) and `9cb450f76` (F3 + corpus re-pin 1197): the whole unit's gate green — `bun scripts/local-gate.mjs` · exit 0 · `PASS — 21 step(s) in 868s` · 151 root suites / 0 FAIL under the F1 recipe (E21–E25; F1 stays recorded, non-blocking, with its recipe). Nothing new to implement was owed — the gate surfaced only in-unit repairs, each honest and each recorded (no test weakened — IR3; no diff shrunk — the changeset route declares the pi package, no bump, the release stamp owns the train). Tasks P1–P5 all done; obligations O1–O5 all `verified`; **AC1** evidenced by the P2 template stamps + the P3 lane duty (E8–E15, O1), **AC2** by E4 (schema suite 972/0 + probe zero failures, never a hand bump), **AC3** by E19 (normative-drift 24/24 with the doctor/journal readers green), **AC4** by the 9-case typed-refusal matrix in E4 (no value vocabulary — O3/O5). Next: the fresh-context coherence review leg (relay leg 6), then close-out.
- **P8** — 2026-12-03 (relay leg 6) — fresh-context coherence review **APPROVE**; relay closed (baton Complete, `runner relay closeout` verdict PASS, receipt boundary routed to `/review-change`) — next: close-out ladder.
- **P9** — 2026-12-03: close-out ladder — branch pushed (pre-push offline gate PASS, 19 steps · 816s, F1 recipe), PR [#796](https://github.com/gtrabanco/agentic-workflow/pull/796) opened (Closes #747), roadmap row settled to `done · #796` through `runner roadmap rowUpsert` (receipt pass) — next: gate receipt + review receipt.

## References

- Forge issue: [#747](https://github.com/gtrabanco/agentic-workflow/issues/747)
- PR: [#796](https://github.com/gtrabanco/agentic-workflow/pull/796) (branch `feat/747-model-provenance-unit-doc`)
- Pre-spec: `docs/pre-spec/2026-12-03-747-model-provenance-unit-doc.md`
- Soft-order sibling: `docs/features/744-definition-templates/` (#744, same templates, no blocker)
