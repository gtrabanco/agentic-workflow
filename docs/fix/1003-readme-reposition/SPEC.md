---
type: fix
scope: standard
ac-hash: 6417b823779db9db30cb516e981521350573ac5b2b4cc52f023af89382f9064e
---

# fix/1003-readme-reposition

> Reposition the project's public identity from "a disciplined, doc-driven
> feature/issue workflow" to what the evidence now supports it actually is:
> **the verification and audit layer that scales ceremony to the executing
> model's capability** — the model does the work; agentic-workflow verifies,
> seals and audits it. Applied through the owner's local-minimal route
> (`aw-apply`); the owner is the external verifier.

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

`#1003` — tracked issue in the project's forge (`documentation`, `enhancement`,
`postponed` at cut; the owner's order un-postpones it under `D1`; both hard
blockers `#1002` and `#812` are CLOSED). The PR must close it via `Closes #1003`.
The owner ordered the change inline through the local-minimal workflow
(`aw-apply`); no full-lane review machinery runs on this change and the owner is
the external verifier.

## Specs

**S1 — apply the issue.**
> Apply to this repository: issue #1003

**S2 — the issue title.**
> docs(readme): reposition the project — capability-tiered verification harness, not workflow-of-development

**S3 — the repositioning claim.**
> ## What
>
> Reposition the project's public identity from "a disciplined doc-driven feature/issue workflow" to what the evidence now supports it actually is: **the verification and audit layer that scales ceremony to the executing model's capability** — the model does the work; agentic-workflow verifies, seals and audits it.

**S4 — the selling claim.**
> The selling claim (only shippable once its blockers land — see blocked-by): ceremony is **keyed by model capability** — floor-complete for qwen4-35b-class executors, gate-enforced contract compliance for frontier models (which comply through machine gates, not prose).

**S5 — the evidence-base rule.**
> ## Evidence base (committed sources only — README evidence-rationale policy per #527)

**S6 — the fixture-experiment evidence.**
> - The 2026-12-15 model-capability fixture experiment: 3/3 cheap-to-mid models full contract compliance (all fixed criteria, allowlists, byte-exact blocks) vs 1 frontier model with 3+ violations (skipped prerequisites, ignored reference allowlist, non-verbatim blocks, failed trap) + the cost asymmetry (2.9M input tokens, zero cache hits on one frontier executor run vs ~174k with an economy rule on the same flow). Matrix: the evidence comment on #1002.

**S7 — arXiv 2602.11988 evidence.**
> - arXiv 2602.11988 (AGENTbench): repository context files should carry only minimal requirements; overviews cost >20% with no success gain.

**S8 — arXiv 2607.03691 evidence.**
> - arXiv 2607.03691: scaffolds that grow in prose add tokens without resolve-rate gains.

**S9 — DeepSeek's thesis evidence.**
> - DeepSeek's own "Model + Harness = Agent" thesis: the verification layer between model and action is the declared gap.

**S10 — the spec-driven benchmark evidence.**
> - The spec-driven benchmark (Qodo 2026): spec verification inside the generating session misses 2.4–12.5% post-merge drift — independent verification is the retained value.

**S11 — the surfaces.**
> ## Surfaces
>
> - `README.md` — What's inside + the Why-it-works-this-way evidence section (extend, keep #527's committed-sources-only rule)
> - `docs/workflow/REPLICATE.md` — the pitch target projects read
> - `skills.sh.json` + `.claude-plugin/` marketplace taglines — same claim, short form

**S12 — the dependencies.**
> ## Dependencies
>
> - #1002 (prose-to-machine gates, slice A) — hard blocker: the repositioning claim "gate-enforced contract compliance" needs the gates to exist
> - #812 (ceremony re-measure fold; proposed slice 8: capability-keyed ceremony profiles) — hard blocker: the claim "keyed by model capability" needs the profile mechanism to exist

**S13 — the non-goals.**
> ## Non-goals
>
> - No claim about ceremony reduction before #812's capability-keyed slice and the prose-to-machine gates exist — never sell the bear's skin before hunting it (the blocked-bys below are load-bearing).
> - No model-name marketing beyond the fixture-recorded floor reference (qwen4-35b-class); no benchmark figures beyond what the run-log rows carry.

## Impact

The change repositions the project's public identity across the surfaces that
project it, and touches no runtime behaviour: no skill, runner module, schema
contract or test file changes. Consumers of the affected surfaces:

- `README.md` — the public front door; its intro identity line, `## What's inside`
  and the `## Why it works this way` decision→evidence table are read by anyone
  evaluating the project (and the `#527` committed-citation rule binds every row
  added there).
- `docs/workflow/REPLICATE.md` — the pitch a target project reads when
  replicating the workflow; its counted install sentences are pinned by the
  guide's `rendered-facts@1` block.
- `skills.sh.json` and `.claude-plugin/plugin.json` / `marketplace.json` — the
  short-form taglines the skills CLI and plugin marketplaces surface; their
  skill lists and alphabetical order are pinned by the pre-execution-quality
  suite and the skills.sh schema.
- `docs/research/ATTRIBUTION.md` — the provenance ledger the README cites; the
  newly cited external sources must be committed here so every README evidence
  row resolves in a committed file (`S5`).
- `docs/ROADMAP.md` and `docs/generated/units.md` — the index row (through the
  `roadmap fixrow` writer) and the generated projection (through the emitter).
- `.agentic-workflow/journal/` — one session fragment through the journal
  writer (the carrier is present).

## Surfaces

- `README.md`
- `docs/workflow/REPLICATE.md`
- `skills.sh.json`
- `.claude-plugin/plugin.json`
- `.claude-plugin/marketplace.json`
- `docs/research/ATTRIBUTION.md`
- `docs/fix/1003-readme-reposition/`
- `docs/ROADMAP.md`
- `docs/generated/units.md`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| public README reader (`README.md`) | the repositioned identity line, `## What's inside` verification-layer paragraph and extended `## Why it works this way` evidence table | delivered in P2 |
| target project replicator (`docs/workflow/REPLICATE.md`) | the verification-layer pitch, preserving the pinned install counts | delivered in P3 |
| skills CLI / plugin marketplaces (`skills.sh.json`, `.claude-plugin/*.json`) | the same claim in short-form descriptions; skill lists untouched | delivered in P3 |
| README evidence rows → provenance ledger (`docs/research/ATTRIBUTION.md`) | evidence-only rows for 2607.03691, DeepSeek Harness and the Uvik/Qodo spec-driven benchmark, plus the existing 2602.11988 row | delivered in P3 |
| roadmap readers (`docs/ROADMAP.md`, `docs/generated/units.md`) | the `## Fixes` row through `roadmap fixrow`, the projection re-rendered by `docs-generate` | delivered in P4 |
| session journal (`.agentic-workflow/journal/`) | one narrative fragment through `journal write` | delivered in P4 |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| a11y | `n/a` — no UI surface | n/a |
| security-by-default | `n/a` — no code, credential or input surface changes; tagline strings only | n/a |
| error states | `n/a` — no runtime path changes | n/a |
| observability | `n/a` — no runtime path changes; the unit's evidence is the ledger and log below | n/a |
| i18n-and-copy | every committed artifact is English-only (IR9), checked by the `docs-language` gate | covered by the offline gate |

## Retirements

Strictly additive at the surface level — no script, schema token, skill, gate
or contract is retired. The prose the repositioning **supersedes** is replaced
in place in the same change (documentation currency, IR6):
the README intro's "disciplined, doc-driven workflow" identity sentence and the
old plugin/marketplace descriptions are rewritten to the new claim rather than
kept beside it. Computed added-surface inventory is read at P4 with
`bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 residual-classify
--inventory --base origin/main` (E line); no new surface enters without its
named consumer.

## Non-goals

- No claim about ceremony reduction before #812's capability-keyed slice and
  the prose-to-machine gates exist (both are now CLOSED and cited as shipped,
  never assumed).
- No model-name marketing beyond the fixture-recorded floor reference
  (`qwen4-35b-class`); no benchmark figure beyond what the committed run-log /
  experiment rows carry (Qodo/Uvik figures are committed in the new
  `ATTRIBUTION.md` rows with their measured scope).
- No change to skills logic, runner code, schema contracts, vocabularies or
  test files; no new gate, script or fixture.
- No new capability claim in `README.md`'s edited sections that names a
  mechanism the tree does not ship.
- No push, PR or forge closure in this local route — the owner is the external
  verifier and owns the merge and PR steps.

## Risk tier

Computed by the closed ceremony CLI over this change's planned path set, copied
verbatim, never chosen (`E2`):

- **Tier** — `standard` · **Task Size** — `understood: true`,
  `contained_risk: "contained"`, `resumable_from_diff: true`,
  `ceremony: "unit-doc"`, `verification: "gates"` · **signals** — `[]`
- **Reason** — `3 path(s) carry executable content: .claude-plugin/marketplace.json, .claude-plugin/plugin.json, skills.sh.json` (`reason_kind: executable-content`)
- **Named high-risk item** — none — not a high-tier unit

`standard` disqualifies the `one-shot` route and keeps the unit-doc ceremony;
the JSON manifests are classified as executable content even though only their
description strings change (`D2`).

## Future

`none` — nothing is deferred. The repositioning itself landed its two hard
blockers before this unit (recorded `D1`), and the remaining work is the
external verify step (`/aw-review`), not deferred unit work.

## Future cost

- Any new row in `README.md`'s `## Why it works this way` table must resolve in
  a committed `docs/research/` file or `docs/research/ATTRIBUTION.md` row
  (`#527`'s committed-sources-only rule); this change adds no exception and the
  new evidence-only rows extend the rule rather than weakening it.
- The short-form marketplace taglines and the `skills.sh.json` grouping
  descriptions carry the same claim as the README — a later repositioning
  updates all of them together, never one in isolation.

## Applicable tests

`test-impact` over `--base origin/main` answers `verdict: targeted` (`changed:
11`, `executable: 3`, four suites: `packages/agentic-workflow/test/doc-discipline.test.ts`,
`tests/guide-split.test.ts`, `tests/pre-execution-quality.test.ts`,
`tests/site-doctor.test.ts`; recorded `E24`) because the three JSON manifests
classify as executable content; no test is invented and no suite is weakened.
Those four suites, `packages/agentic-workflow-schema/test/normative-drift.test.ts`
(pinned rendered counts), `tests/skill-surface-counts.test.ts`,
`docs-generate --check`, `unit-doc validate`, `phase-lint`, `verify`, and the
offline root gate run instead.

## Known pre-existing issues

- `setup-env --check` may report workspace-provisioning misses in a fresh
  worktree (schema-dist, dogfooding vehicle, serena overlay);
  `does-not-affect` this unit — no runtime code or gate path is touched.
- Concurrent-session load can slow root-gate suites; `does-not-affect` the
  docs check — each touched suite and the offline gate are run and reported
  with their observed results, never assumed green.
- The `capability-tiered` roadmap row recorded by an earlier triage pass exists
  on another branch, not at this base (`HEAD` carries no `#1003` row);
  `does-not-affect` the unit — this unit registers its `## Fixes` row through
  the writer and records that state.

## Tasks

- P1 — Cut the unit doc with the verbatim S1..S13, the frozen planning-evidence
  and obligations ledgers, the frozen acceptance criteria and computed risk tier
  (validator: `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 unit-doc validate docs/fix/1003-readme-reposition/SPEC.md` exits 0)
  (Implements: S1, S5, S11, S12)
  - Relevant files: docs/fix/1003-readme-reposition/SPEC.md
- P2 — Reposition `README.md`: the identity intro and `## What's inside`
  verification-layer paragraph, and the extended `## Why it works this way`
  evidence table (capability-keyed ceremony, prose→machine gates, independent
  verification) citing committed sources only; append the evidence-only
  `ATTRIBUTION.md` rows for the newly cited external sources
  (validator: `rg -q 'the verification and audit layer' README.md` exits 0)
  (Implements: S3, S4, S5, S6, S7, S8, S9, S10, S11, S13)
  - Relevant files: README.md, docs/research/ATTRIBUTION.md
- P3 — Reposition `docs/workflow/REPLICATE.md` (the pitch target projects read,
  preserving every pinned count sentence) and the short-form taglines in
  `skills.sh.json`, `.claude-plugin/plugin.json` and
  `.claude-plugin/marketplace.json`, leaving skill lists and sorting untouched
  (validator: `rg -q 'the verification and audit layer' docs/workflow/REPLICATE.md` exits 0)
  (Implements: S11, S13)
  - Relevant files: docs/workflow/REPLICATE.md, skills.sh.json, .claude-plugin/plugin.json, .claude-plugin/marketplace.json
- P4 — State and verification: register the `## Fixes` row through `roadmap
  fixrow`, regenerate the projection through `docs-generate`, record the
  evidence and close every obligation, write the session journal fragment through
  `journal write`, and run the targeted suites plus the offline root gate
  (validator: `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 docs-generate --check` exits 0)
  (Implements: S1, S2, S11, S12, S13)
  - Relevant files: docs/fix/1003-readme-reposition/SPEC.md, docs/ROADMAP.md, docs/generated/units.md, .agentic-workflow/journal/

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | measured-probe | The §0 state is "continue": branch `fix/1003-readme-reposition` sits at `cc589a432` = `origin/main` (0 ahead, 0 behind), clean tree; `docs/fix/1003-*` does not exist; no `EXTERNAL VERIFY` block or review verdict exists; issue #1003 is `OPEN` carrying `documentation`, `enhancement`, `postponed` | `git rev-list --left-right --count origin/main...HEAD`, `git status --porcelain`, `ls docs/fix`, `gh issue view 1003 --json labels,state` (this session, E1) | run 2026-12-29 at `cc589a432` | S1; D1 |
| PE-002 | committed-source | Both hard blockers are CLOSED: #812 closed (slice 8 capability-keyed ceremony profiles landed 2026-12-17 at `6091eabc3`, PR #1031 merge `433c9ad1f`) and #1002 closed (prose→machine gates landed 2026-12-22, PR #1113 merge `5c6d8fea7`); the forge's native `blockedBy` graph shows both `CLOSED` | `gh api graphql ... issue(1003) blockedBy` (this session, E1); `git log --oneline --all --grep='812'`/`'1002'`; schema/runner files read below | run 2026-12-29 at `cc589a432` | S1, S2, S12; D1; O8, O9 |
| PE-003 | committed-source | The capability-keyed profile mechanism ships: `MODEL_CAPABILITIES` = `floor \| mid \| frontier`, `MODEL_CAPABILITY_ROLE_FLOORS` = `{ executor: "floor", reviewer: "mid" }` in the schema package, the `ceremony-profile@1` keys `model-capability`, `executor-capability`, `reviewer-capability` documented in the schema README, the role×capability matrix in the crate router, the `CAP-01` interview slot in `ENGINEERING_INTERVIEW.md`, and `profileFallback.onCreditLimit` (`fall-to-next` default, `stop` configurable) in pi-core | `packages/agentic-workflow-schema/src/ceremony-profile.ts:91-106`, `packages/agentic-workflow-schema/README.md:1106-1134`, `packages/agentic-workflow/src/runner/unit-route.ts:950-1005`, `skills/init-workspace/references/ENGINEERING_INTERVIEW.md:126`, `packages/pi-core/src/config/types.ts:215-259` | read 2026-12-29 at `cc589a432` | S4, S12; O4, O8 |
| PE-004 | committed-source | The prose→machine gates ship: `PREREQUISITE_MISSING = "prerequisite-missing"` in the needs-input sensor, `ceremony delta` exposes the `emit` op, `print-drift` verification in `unit-lineage`, and the `product-audit` route in the budgets manifest under `skill-context --routes` | `packages/agentic-workflow/src/runner/sensors/needs-input.ts:173`, `packages/agentic-workflow/src/runner/ceremony/delta.ts:90,164`, `packages/agentic-workflow/src/unit-lineage/index.ts:503-541`, `docs/workflow/SKILL_CONTEXT_BUDGETS.json:539`; `bunx ... skill-context --routes` this session (E9) | read 2026-12-29 at `cc589a432` | S2, S12; O9 |
| PE-005 | committed-source | The 2026-12-15 model-capability fixture experiment is committed: three cheap-to-mid models full compliance vs one frontier model with 3+ violations; frontier executor cost 2.91M input tokens with zero cache hits vs ~174k economy-rule flow; the run-log rows carry the experiment (12 rows) | `docs/research/2026-12-15-model-capability-fixture/EXPERIMENT.md` (`## Session 1`, `### Findings`), `docs/research/2026-12-15-model-capability-fixture/RUN_LOG.md` | read 2026-12-29 at `cc589a432` | S6, S13; O5, O6 |
| PE-006 | known-fetched | arXiv 2607.03691 ("Don't Blame the Large Language Model: How Agent Harness Evolution Shapes Coding Agent Quality") is not in the repository's committed sources; fetched abstract + HTML this session: fixing the model and varying 35 sequential Qwen Code CLI releases, token consumption rose from ~391K to ~668K per task (over 70%) with no corresponding resolve-rate improvement | `https://arxiv.org/abs/2607.03691`, `https://arxiv.org/html/2607.03691v2` (fetched 2026-12-29); `rg 2607.03691 docs/research` → no match before the change | fetched 2026-12-29 | S8; O6, O7 |
| PE-007 | known-fetched | The spec-driven benchmark is Uvik Software SDD Benchmark 2026 (Q4 2026, 50 production Python tickets): spec drift 2.4%–12.5% of merged tickets depending on tool, review defects 0.46 (spec arms) vs 0.86 (no-spec control) per merged ticket; Qodo's coverage adds that each tool's post-build check runs inside the same agent session (measured drift, cause not tested) | `https://uvik.net/blog/spec-driven-development-benchmark/` (Table 1 / Results; fetched 2026-12-29), `https://hub.qodo.ai/post/spec-driven-development-tools` (fetched 2026-12-29) | fetched 2026-12-29 | S10; O6, O7 |
| PE-008 | known-fetched | DeepSeek Harness is an open-source (MIT) harness from DeepSeek AI built on an everything-is-a-plugin architecture (plugins for tools, skills, sessions, sandboxes, loops); the officially fetched pages state the plugin-based harness layer but do not print the equation "Model + Harness = Agent" verbatim — the formula is the issue's framing, recorded as such in ATTRIBUTION and README | `https://github.com/deepseek-ai/deepseek-harness` and `https://www.deepseek.com/en/harness/` (fetched 2026-12-29) | fetched 2026-12-29 | S9; O6, O7 |
| PE-009 | committed-source | arXiv 2602.11988 ("Evaluating AGENTS.md: Are Repository-Level Context Files Helpful for Coding Agents?") is already committed in `ATTRIBUTION.md` and cited in README; its abstract confirms context files do not generally improve task success while increasing inference cost by over 20%, instructions well followed, repository overviews not helpful | `docs/research/ATTRIBUTION.md` row 2026-11-07; `README.md` `## Why it works this way` row 6; `https://arxiv.org/abs/2602.11988` (fetched 2026-12-29) | read 2026-12-29 | S7; O6 |
| PE-010 | committed-source | The README/REPLICATE count sentences are pinned by the guide's `rendered-facts@1` block (e.g. `40 source skills`, `17 user-facing`, `14 companion npm packages`, `The 33 installable skills`); edits must leave those exact patterns intact and the drift suite recomputes them | `AGENTS.md` `rendered-facts@1` block; `packages/agentic-workflow-schema/test/normative-drift.test.ts` | read 2026-12-29 at `cc589a432` | S11; O10, O17 |
| PE-011 | committed-source | Manifest invariants: `.claude-plugin/plugin.json` `skills` must stay alphabetically sorted, `skills.sh.json` groupings must list the installed skills, and `tests/pre-execution-quality.test.ts` reads both; their descriptions are free text (schema `maxLength: 500`) | `tests/pre-execution-quality.test.ts:48-60,495,505,822`, `skills.sh.json`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, skills.sh schema | read 2026-12-29 at `cc589a432` | S11; O10–O13, O17 |
| PE-012 | measured-probe | The change is `standard`, not `passive`: `ceremony tier classify --paths <planned set>` returns `tier: "standard"`, `reason_kind: "executable-content"`, escalating `.claude-plugin/marketplace.json`, `.claude-plugin/plugin.json`, `skills.sh.json`, `signals: []`. `test-impact --base origin/main` answered `verdict: empty` on the prose-only cut tree, and re-runs `verdict: targeted` (`changed: 11`, `executable: 3`, four suites) once the three JSON manifests enter the diff — recorded under D3; the invariant that no test is invented or weakened is unchanged | `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 ceremony tier classify --paths ...` (E2); `test-impact --base origin/main` (this session; final re-run E24) | run 2026-12-29 at `cc589a432`, re-run at the final tree | Risk tier; D2, D3; O14 |
| PE-013 | committed-source | `docs-generate` never appends fix rows and preserves hand rows; it appends only missing feature rows and applies `roadmap_summary:` overrides; the `## Fixes` row must be written through `roadmap fixrow` with `--expect`, and the projection re-rendered by `docs-generate` | `packages/agentic-workflow/src/docs-generate/index.ts:527-600`; `packages/agentic-workflow/README.md` `roadmap` row; `docs/ROADMAP.md` `## Fixes` | read 2026-12-29 at `cc589a432` | O15, O16 |
| PE-014 | committed-source | The journal carrier directory `.agentic-workflow/journal/` exists and session entries are fragments written through `journal write` (aggregate is the only writer of `docs/LOGS.md`); direct hand edits are refused | `.agentic-workflow/journal/` listing; `docs/LOGS.md` header fragment rule | read 2026-12-29 at `cc589a432` | O18; D4 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S3, S11 | The README's public identity carries the repositioning claim: the verification-and-audit-layer sentence replaces the old "disciplined, doc-driven workflow" self-description | P2 | P2 | direct application (this session) | `rg -q 'the verification and audit layer' README.md` exits 0 | E line in `## Log` (E3) | verified |
| O2 | S3 | The superseded identity phrase is deleted from README rather than kept beside the new claim (documentation currency, IR6) | P2 | P2 | direct application (this session) | `rg -q 'disciplined, doc-driven workflow' README.md` exits 1 | E line in `## Log` (E4) | verified |
| O3 | S4, S11 | The selling claim is stated with the fixture-recorded floor reference and the gate-enforced frontier compliance phrase | P2 | P2 | direct application (this session) | `rg -q 'gate-enforced contract compliance' README.md` exits 0 | E line in `## Log` (E5) | verified |
| O4 | S4, S13 | Only the fixture-recorded floor reference (qwen4-35b-class) is used as a model reference in the new evidence text; no model-name marketing | P2 | P2 | direct application (this session) | `rg -q 'qwen4-35b-class' README.md` exits 0 | E line in `## Log` (E6) | verified |
| O5 | S4, S12 | The capability-keyed mechanism is documented as shipped: `ceremony-profile@1`'s `model-capability` / `executor-capability` / `reviewer-capability` keys, the `executor: floor` / `reviewer: mid` role floors, fail-closed unknown-class full ceremony, and `profileFallback.onCreditLimit` (`fall-to-next` default) | P2 | P2 | direct application (this session) | `rg -q 'ceremony-profile@1' README.md` exits 0 | E lines listing all five token checks (E7, E8) | verified |
| O6 | S5, S6, S7, S8, S9, S10 | Every newly cited source resolves in a committed file: the README cites the committed fixture experiment and run-log paths plus the new external sources, and each new external source has an `evidence only` row in `docs/research/ATTRIBUTION.md` (2607.03691, DeepSeek Harness, Uvik SDD Benchmark 2026 / Qodo coverage); 2602.11988 remains cited | P2 | P2 | direct application (this session) | `rg -q '2026-12-15-model-capability-fixture' README.md` exits 0 | E lines: README citation sweep and ATTRIBUTION sweep (E9–E15) | verified |
| O7 | S5 | The committed-citation rule is honoured in the provenance ledger: the three new external sources get dated `evidence only` rows in `docs/research/ATTRIBUTION.md`, each naming what was measured and where (and the issue's `Model + Harness = Agent` framing is recorded with the source caveat); no adaptation is claimed | P3 | P3 | direct application (this session) | `rg -q '2607\.03691' docs/research/ATTRIBUTION.md` exits 0 | E line with all three ATTRIBUTION rows (E13–E15) | verified |
| O8 | S13 | No unshipped mechanism is described as shipped: the README's capability/key paragraph names only mechanisms present in the tree (schema vocabulary/role floors and pi-core `onCreditLimit` read at `PE-003`) | P2 | P2 | direct application (this session) | `rg -q 'MODEL_CAPABILITY_ROLE_FLOORS' packages/agentic-workflow-schema/src/ceremony-profile.ts` exits 0 | E line with the code readback (E10) | verified |
| O9 | S12 | The prose-to-machine gates the claim rests on exist: `PREREQUISITE_MISSING` in the needs-input sensor, `ceremony delta emit`, `product-audit` route under `skill-context --routes`, `print-drift` in `unit-lineage` | P2 | P2 | direct application (this session) | `rg -q 'PREREQUISITE_MISSING' packages/agentic-workflow/src/runner/sensors/needs-input.ts` exits 0 | E line with the four gate readbacks (E11) | verified |
| O10 | S11 | `docs/workflow/REPLICATE.md` carries the repositioned pitch (the pitch target projects read) while every pinned install-count sentence stays byte-identical | P3 | P3 | direct application (this session) | `rg -q 'the verification and audit layer' docs/workflow/REPLICATE.md` exits 0 | E line plus the normative-drift suite result (E18, E27) | verified |
| O11 | S11 | `.claude-plugin/plugin.json`'s description states the same claim in short form; its `skills` list and sorted order are untouched | P3 | P3 | direct application (this session) | `rg -q 'the verification and audit layer' .claude-plugin/plugin.json` exits 0 | E line plus the pre-execution-quality suite result (E19, E26) | verified |
| O12 | S11 | `.claude-plugin/marketplace.json` carries the same claim in its top-level and plugin descriptions; no plugin metadata else changes | P3 | P3 | direct application (this session) | `rg -q 'the verification and audit layer' .claude-plugin/marketplace.json` exits 0 | E line (E20) | verified |
| O13 | S11 | `skills.sh.json` grouping descriptions carry the same claim in short form; `$schema`, `notGrouped` and every skill membership stay untouched and the file remains schema-valid | P3 | P3 | direct application (this session) | `rg -q 'Verify and audit' skills.sh.json` exits 0 | E line plus the pre-execution-quality suite result (E21, E26) | verified |
| O14 | S1, S5 | No test is invented and no suite is weakened: `test-impact --base origin/main` returns `verdict: targeted` (`changed: 11`, `executable: 3`, four suites) because the three JSON manifests classify as executable content (D3); no `scripts`/`tests` file moves, and the four impacted suites run in the foreground | P4 | P4 | direct application (this session) | `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 test-impact --base origin/main` exits 0 | E line with the targeted verdict, four-suite run and empty scripts/tests diff (E24) | verified |
| O15 | S1 | The unit registers its index row through the writer: `roadmap fixrow` creates/updates the `## Fixes` row for issue #1003 with the CAS expectation and no hand edit | P4 | P4 | direct application (this session) | `rg -q 'readme-reposition' docs/ROADMAP.md` exits 0 | E line with the `fixRowUpsert` receipt (E23) | verified |
| O16 | S1 | The generated projection is re-rendered by the emitter, never hand-written, and is current at head | P4 | P4 | direct application (this session) | `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 docs-generate --check` exits 0 | E line plus gate `G` line (E25) | verified |
| O17 | S1, S11 | No regression on the surfaces that read the touched files: manifest invariants and the Rendered-facts count recomputation pass, and the unit doc validates and phase-lints | P4 | P4 | direct application (this session) | `bun test tests/pre-execution-quality.test.ts` exits 0 | E line plus G lines (E26, E27, G1–G3) | verified |
| O18 | S12 | The blockers' closure and the owner's order are recorded as the un-postpone authority and the stale forge label is removed: D1 carries both CLOSED blockers and the owner request; #1003 no longer carries `postponed` | P4 | P4 | direct application (this session) | `gh issue view 1003 --json labels --jq '[.labels[].name]'` exits 0 | E line with the label readback and D1 line (E1, E30) | verified |
| O19 | S1, S11 | The session state ships through its writers: one journal fragment through `journal write` (the carrier is present), no hand edit of `docs/LOGS.md` | P4 | P4 | direct application (this session) | `rg -q '1003-readme-reposition' .agentic-workflow/journal` exits 0 | E line with the `journal write` receipt (E31) | verified |
| O20 | S1, S11 | The whole unit passes its final verification at head: `phase-lint` PASS, `verify` ok, `docs-generate --check` PASS, `roadmap-settle` PASS, `promise-coherence` reports the closed ledger, and the offline root gate exits 0 | P4 | P4 | direct application (this session) | `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 phase-lint docs/fix/1003-readme-reposition/SPEC.md` exits 0 | G lines in `## Log` (G1–G4) | verified |
| O21 | D6, PE-015 | The site's identity surfaces carry the repositioned claim so the public aggregates agree again: the Starlight description, the splash page description and hero tagline, the introduction description and the llms.txt tagline assert the verification-layer claim | P5 | P5 | direct application (this session) | `rg -q 'doc-driven' apps/site/astro.config.mjs apps/site/src/lib/llms.mjs apps/site/src/content/docs/index.mdx apps/site/src/content/docs/start/introduction.md` exits 1 and `rg -q 'verification and audit layer' apps/site/src/lib/llms.mjs` exits 0 | E33 rows per surface, scratch differential (E35) | verified |
| O22 | D6, PE-015 | The repository guide's identity sentence carries the repositioned claim (superseding the sentence README deleted), keeping the prefix under the host-byte ceiling | P5 | P5 | direct application (this session) | `rg -q 'disciplined, doc-driven' AGENTS.md` exits 1 (no old sentence) and `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 guide-bytes` exits 0 | E34, G5 | verified |

## Acceptance criteria

- **AC1 (S1)** — the issue lands as one committed change whose ledgers were cut
  before the first surface edit: `git log --oneline origin/main..HEAD` names the
  unit-doc commit before the README commit, and `phase-lint` prints `PASS` (G1).
- **AC2 (S2, S12)** — both hard blockers are evidenced CLOSED (#1002 at
  `5c6d8fea7`, #812 at `6091eabc3`) and the shipped mechanisms the claim names
  exist in the tree: `rg -q 'MODEL_CAPABILITY_ROLE_FLOORS'
  packages/agentic-workflow-schema/src/ceremony-profile.ts` exits 0 and
  `rg -q 'PREREQUISITE_MISSING'
  packages/agentic-workflow/src/runner/sensors/needs-input.ts` exits 0 (E1,
  E10, E11).
- **AC3 (S3)** — README's identity is repositioned: `rg -q 'the verification and
  audit layer' README.md` exits 0 and `rg -q 'disciplined, doc-driven workflow'
  README.md` exits 1 (E3, E4).
- **AC4 (S4, S13)** — the selling claim is present with only the
  fixture-recorded floor reference: `rg -q 'gate-enforced contract compliance'
  README.md` exits 0 and `rg -q 'qwen4-35b-class' README.md` exits 0; the
  capability mechanism documented (`ceremony-profile@1`, `executor-capability`,
  `profileFallback.onCreditLimit`) matches shipped code (E5–E10).
- **AC5 (S5)** — every new README evidence claim resolves in a committed file:
  the fixture experiment/run-log paths are cited, and `docs/research/ATTRIBUTION.md`
  gains evidence-only rows for 2607.03691, DeepSeek Harness and the Uvik/Qodo
  benchmark; 2602.11988 remains cited (E9–E15).
- **AC6 (S6)** — the fixture experiment row cites the committed experiment and
  run-log files and uses only their recorded figures:
  `rg -q '2026-12-15-model-capability-fixture' README.md` exits 0 and
  `rg -q '2\.91M input tokens'
  docs/research/2026-12-15-model-capability-fixture/EXPERIMENT.md` exits 0
  (E9, E29).
- **AC7 (S7)** — arXiv 2602.11988 remains cited in README with the context-files
  evidence (E12).
- **AC8 (S8)** — arXiv 2607.03691 is cited in README and carries a committed
  ATTRIBUTION row: `rg -q '2607\.03691' README.md` exits 0 and
  `rg -q '2607\.03691' docs/research/ATTRIBUTION.md` exits 0 (E9, E13).
- **AC9 (S9)** — DeepSeek Harness is cited in README and carries a committed
  ATTRIBUTION row (with the equation-source caveat):
  `rg -q 'deepseek-harness' README.md` exits 0 and
  `rg -q 'deepseek-harness' docs/research/ATTRIBUTION.md` exits 0 (E9, E14).
- **AC10 (S10)** — the spec-driven benchmark evidence is cited in README and
  carries a committed ATTRIBUTION row: `rg -q '2\.4%–12\.5%' README.md` exits 0
  and `rg -q 'uvik' docs/research/ATTRIBUTION.md` exits 0 (E9, E15).
- **AC11 (S11)** — every named surface is updated: README (`What's inside` +
  `Why it works this way`), `docs/workflow/REPLICATE.md`, `skills.sh.json` and
  `.claude-plugin/` taglines; the pinned count sentences and manifest skill
  lists stay intact, and both `tests/pre-execution-quality.test.ts` and
  `packages/agentic-workflow-schema/test/normative-drift.test.ts` exit 0
  (E16–E21, E26, E27).
- **AC12 (S12)** — the blocker state and the un-postpone are recorded and the
  stale forge label is gone: `D1` names both CLOSED blockers and the owner
  order, and `gh issue view 1003 --json labels` no longer lists `postponed`
  (E1, E30, E23).
- **AC13 (S13)** — nothing outside the declared surfaces moves and no
  out-of-scope claim enters: `git diff --name-only origin/main...HEAD` lists
  only the declared surfaces and unit/state carriers, no skill/runner/schema/test
  file is touched, and the new text adds no model reference beyond
  `qwen4-35b-class` and no figure beyond committed rows (E6, E24, E32, P lines).
- **AC14 (D6, O21)** — the site identity copy no longer asserts the removed
  claim: the `doc-driven` string is absent from the four site files (`rg -q
  'doc-driven' apps/site/astro.config.mjs apps/site/src/lib/llms.mjs
  apps/site/src/content/docs/index.mdx
  apps/site/src/content/docs/start/introduction.md` exits 1) and the five
  rewritten strings carry the short-form verification-layer claim consistent
  with `.claude-plugin/marketplace.json` (E33); the rendered dist surfaces the
  new strings (E35).
- **AC15 (D6, O22)** — the guide's identity sentence names the verification
  layer instead of the superseded "disciplined, doc-driven feature/issue
  workflow" phrasing: `rg -q 'disciplined, doc-driven' AGENTS.md` exits 1
  (E34), the prefix stays under 32,768 B (`guide-bytes` exits 0, G5), and no
  other AGENTS.md assertion moved (E34).

## Triaged steps

> Verbatim from `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 unit-route --triage 1003-readme-reposition` — the machine block `unit-lineage` re-derives; the owner's local-minimal route (D1) overrides the relay prompt.

```text
TRIAGE — 1003-readme-reposition (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/1003-readme-reposition
relay-seam: ask (relay.seam; absent = relays) — the question stays open
relay-next: create .agentic-workflow/relays/1003-readme-reposition/ (charter → docs/fix/1003-readme-reposition/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 1003-readme-reposition P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/1003-readme-reposition/status.md then agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/1003-readme-reposition", leg: "1") as the final action · legs: 5 = 4 phases + 1 coherence review · final duty (coherence-review leg): push the branch, open the PR with `Closes #<issue>` and the unit doc as verification record, post the `/review-change` receipt at the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, and run `runner relay check 1003-readme-reposition` to PASS before writing `State: Complete`
```

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|
| F1 | apps/site/astro.config.mjs:37 · apps/site/src/content/docs/index.mdx:3,6 · apps/site/src/content/docs/start/introduction.md:3 · apps/site/src/lib/llms.mjs:64 | sibling-sweep (site identity copy) | blocker | the site still asserts the removed "doc-driven feature/issue workflow" identity across four files while README/REPLICATE/taglines are repositioned — the public aggregates contradict each other | surviving-mention (F51) | fixed in P5 (O21) |
| F2 | AGENTS.md:12-13 | sibling-sweep (guide identity sentence) | blocker | the repository guide still self-describes the repo as "a disciplined, doc-driven feature/issue workflow" — the exact sentence README deleted at head; the guide steers every future session | surviving-mention (F51) | fixed in P5 (O22) |
| F3 | docs/research/papers-sweep-2026-12-04.md:11 | sibling-sweep (dated research snapshot) | advisory | a dated 2026-12-04 evidence carrier whose present-tense terrain line now reads against the new identity; one temporal qualifier would settle it whenever the file is next touched | wording | owner's queue (not this batch) |

## Log

- **L1** — 2026-12-29, the issue, verbatim (source: `gh issue view 1003 --json body`):
  ````
  ## What

  Reposition the project's public identity from "a disciplined doc-driven feature/issue workflow" to what the evidence now supports it actually is: **the verification and audit layer that scales ceremony to the executing model's capability** — the model does the work; agentic-workflow verifies, seals and audits it.

  The selling claim (only shippable once its blockers land — see blocked-by): ceremony is **keyed by model capability** — floor-complete for qwen4-35b-class executors, gate-enforced contract compliance for frontier models (which comply through machine gates, not prose).

  ## Evidence base (committed sources only — README evidence-rationale policy per #527)

  - The 2026-12-15 model-capability fixture experiment: 3/3 cheap-to-mid models full contract compliance (all fixed criteria, allowlists, byte-exact blocks) vs 1 frontier model with 3+ violations (skipped prerequisites, ignored reference allowlist, non-verbatim blocks, failed trap) + the cost asymmetry (2.9M input tokens, zero cache hits on one frontier executor run vs ~174k with an economy rule on the same flow). Matrix: the evidence comment on #1002.
  - arXiv 2602.11988 (AGENTbench): repository context files should carry only minimal requirements; overviews cost >20% with no success gain.
  - arXiv 2607.03691: scaffolds that grow in prose add tokens without resolve-rate gains.
  - DeepSeek's own "Model + Harness = Agent" thesis: the verification layer between model and action is the declared gap.
  - The spec-driven benchmark (Qodo 2026): spec verification inside the generating session misses 2.4–12.5% post-merge drift — independent verification is the retained value.

  ## Surfaces

  - `README.md` — What's inside + the Why-it-works-this-way evidence section (extend, keep #527's committed-sources-only rule)
  - `docs/workflow/REPLICATE.md` — the pitch target projects read
  - `skills.sh.json` + `.claude-plugin/` marketplace taglines — same claim, short form

  ## Dependencies

  - #1002 (prose-to-machine gates, slice A) — hard blocker: the repositioning claim "gate-enforced contract compliance" needs the gates to exist
  - #812 (ceremony re-measure fold; proposed slice 8: capability-keyed ceremony profiles) — hard blocker: the claim "keyed by model capability" needs the profile mechanism to exist

  ## Non-goals

  - No claim about ceremony reduction before #812's capability-keyed slice and the prose-to-machine gates exist — never sell the bear's skin before hunting it (the blocked-bys below are load-bearing).
  - No model-name marketing beyond the fixture-recorded floor reference (qwen4-35b-class); no benchmark figures beyond what the run-log rows carry.
  ````
- **L2** — 2026-12-29, the requester's order, verbatim: "Apply to this repository: issue #1003"
- **D1** — 2026-12-29, §0 resolution before any action: **continue** — branch `fix/1003-readme-reposition` sits at `cc589a432` = `origin/main` (0 ahead, 0 behind), clean tree; no `docs/fix/1003-readme-reposition/` unit dir exists; no `EXTERNAL VERIFY` block exists; issue #1003 is `OPEN`. Because the owner's order applies an issue still carrying `postponed`, the same line records the **un-postpone authority**: the owner ordered the issue applied now, and both hard blockers the postpone waited for are CLOSED (#1002 at `5c6d8fea7`, #812 slice 8 at `6091eabc3` — see E1/PE-002). Route: **`local-minimal`** — the computed tier is `standard` (E2), which disqualifies `one-shot`; the issue is a bounded docs repositioning with no pending design decision, so `unit-lane` is not needed and the local-minimal arm runs inline with the owner as external verifier. Authority: §0/§Routing/§4 of the local workflow; PE-001, PE-002, PE-012.
- **D2** — 2026-12-29, the computed `standard` tier and the unit-doc ceremony coexist despite the prose-heavy change: the classifier names `.claude-plugin/marketplace.json`, `.claude-plugin/plugin.json`, `skills.sh.json` as executable-content paths, so the fail-closed verdict is `standard`; nothing here creates a `docs/passive/` record, and the unit-doc ceremony (ledgers + AC + gates) is the carrier. Authority: §5; PE-012; `## Risk tier`.
- **E1** — 2026-12-29, the base state (§0 probe): `git rev-list --left-right --count origin/main...HEAD` → `0	0` at `cc589a432`; `git status --porcelain` → clean; `ls docs/fix | rg 1003` → no output; `gh issue view 1003 --json labels,state` → `OPEN`, `["documentation","enhancement","postponed"]`; native `blockedBy` graph → both `#812` and `#1002` `CLOSED`; `git log --oneline --all --grep='812'` names `433c9ad1f feat(812): review-system fold (#1031)` and `6091eabc3` slice 10; `git log --oneline --all --grep='1002'` names `5c6d8fea7 fix(1002): materialize prose-only contract constraints into machine gates (#1113)`.
- **E2** — 2026-12-29, the risk verdict, copied into `## Risk tier`: `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 ceremony tier classify --paths "README.md,docs/workflow/REPLICATE.md,skills.sh.json,.claude-plugin/plugin.json,.claude-plugin/marketplace.json,docs/research/ATTRIBUTION.md,docs/fix/1003-readme-reposition/SPEC.md,docs/ROADMAP.md,docs/generated/units.md"` · exit 0 · `contract: risk-tier-verdict@1`, `tier: standard`, `reason_kind: executable-content`, `reason: "3 path(s) carry executable content: .claude-plugin/marketplace.json, .claude-plugin/plugin.json, skills.sh.json"`, `task_size: {understood: true, contained_risk: "contained", resumable_from_diff: true, ceremony: "unit-doc", verification: "gates"}`, `signals: []`.
- **E3** — 2026-12-29, O1: `rg -c 'the verification and audit layer' README.md` → `1` (exit 0); the identity phrase lives in the README intro.
- **E4** — 2026-12-29, O2: `rg -c 'disciplined, doc-driven workflow' README.md` → no output, exit 1 (0 matches); the superseded identity phrase is gone.
- **E5** — 2026-12-29, O3: `rg -c 'gate-enforced contract compliance' README.md` → `1` (exit 0).
- **E6** — 2026-12-29, O4: `rg -c 'qwen4-35b-class' README.md` → `1` (exit 0); the new `Why` rows carry no other model reference.
- **E7** — 2026-12-29, O5: `rg -c 'ceremony-profile@1' README.md` → `4`; `rg -c 'executor-capability' README.md` → `1`; `rg -c 'profileFallback.onCreditLimit' README.md` → `1` (all exit 0).
- **E8** — 2026-12-29, O5 code readback: `MODEL_CAPABILITIES` / `MODEL_CAPABILITY_ROLE_FLOORS` at `packages/agentic-workflow-schema/src/ceremony-profile.ts:96,102`; `ceremony-profile@1` keys at `packages/agentic-workflow-schema/README.md:1106-1108`; `rolePieces` at `packages/agentic-workflow/src/runner/unit-route.ts:946`; `CAP-01` at `skills/init-workspace/references/ENGINEERING_INTERVIEW.md:126`; `onCreditLimit` at `packages/pi-core/src/config/types.ts:250,259`.
- **E9** — 2026-12-29, O6 README citation sweep (`rg -c` per pattern, exit 0): `2026-12-15-model-capability-fixture` 5 · `2607.03691` 2 · `2602.11988` 2 · `deepseek-harness` 1 · `2.4%–12.5%` 1.
- **E10** — 2026-12-29, O8: `rg -n 'MODEL_CAPABILITY_ROLE_FLOORS|MODEL_CAPABILITIES' packages/agentic-workflow-schema/src/ceremony-profile.ts` → lines 96, 97, 102, 183; `rg -n 'onCreditLimit' packages/pi-core/src/config/types.ts` → lines 250, 259 (exit 0).
- **E11** — 2026-12-29, O9 gate readbacks: `PREREQUISITE_MISSING` in `packages/agentic-workflow/src/runner/sensors/needs-input.ts:173,530`; `emit` in `packages/agentic-workflow/src/runner/ceremony/delta.ts:121,164`; `print-drift` in `packages/agentic-workflow/src/unit-lineage/index.ts:503-541`; `product-audit` route declared at `docs/workflow/SKILL_CONTEXT_BUDGETS.json:539,1582`, and `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 skill-context --routes` → `PASS route budgets: 15 routes` including `product-audit`.
- **E12** — 2026-12-29, O6/AC7: `rg -c '2602\.11988' README.md` → `2`; `rg -c '2602\.11988' docs/research/ATTRIBUTION.md` → `2` (exit 0).
- **E13** — 2026-12-29, O6/O7: `rg -c '2607\.03691' README.md` → `2`; `rg -c '2607\.03691' docs/research/ATTRIBUTION.md` → `1` (exit 0); the ATTRIBUTION row is the new evidence-only row.
- **E14** — 2026-12-29, O6/O7: `rg -c 'deepseek-harness' README.md` → `1`; `rg -c 'deepseek-harness' docs/research/ATTRIBUTION.md` → `1` (exit 0).
- **E15** — 2026-12-29, O6/O7: `rg -c '2\.4%–12\.5%' README.md` → `1`; `rg -c 'uvik' docs/research/ATTRIBUTION.md` → `1` (exit 0).
- **E16** — 2026-12-29, manifests validity: `jq empty skills.sh.json .claude-plugin/plugin.json .claude-plugin/marketplace.json` exit 0; the non-description JSON content (`jq 'del(.. | .description?)'`) is identical between the base copy and the change for all three files.
- **E17** — 2026-12-29, pinned REPLICATE statements: `The 33 installable skills (17 user-facing + 16 internal, including the orchestration-envelope contract)` and `The installable set is **17 user-facing + 16 internal** (33 total):` match in both the base copy and the change (exit 0).
- **E18** — 2026-12-29, O10: `rg -c 'the verification and audit layer' docs/workflow/REPLICATE.md` → `1` (exit 0); the pitch names the capability-keyed verification layer and the pinned statements stay byte-identical (E17).
- **E19** — 2026-12-29, O11: `rg -c 'the verification and audit layer' .claude-plugin/plugin.json` → `1` (exit 0); its `skills` array is untouched and alphabetical (E26).
- **E20** — 2026-12-29, O12: `rg -c 'the verification and audit layer' .claude-plugin/marketplace.json` → `2` (exit 0) — both the top-level description and the plugin description carry the claim; no other key moved (E16).
- **E21** — 2026-12-29, O13: `rg -c 'Verify and audit' skills.sh.json` → `1` (exit 0); `$schema`, `notGrouped`, grouping titles and every skill membership are unchanged (E16).
- **E22** — 2026-12-29, surface counts: `bun test tests/skill-surface-counts.test.ts` → 9 pass / 0 fail.
- **E23** — 2026-12-29, O15 roadmap writer: `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 roadmap read docs/ROADMAP.md --json` → revision `7eb0f6c26c3456a1ee701a4a1a1b52a83a6fef3165ac032f9eea037167c0c366`; `roadmap docs/ROADMAP.md fixrow '{ "issue":"1003", "url":"https://github.com/gtrabanco/agentic-workflow/issues/1003", "topic":"readme-reposition", "status":"in-progress", "notes":"…" }' --expect 7eb0f6c2… --json` → exit 0, `op: fixRowUpsert`, `before: 7eb0f6c2`, `after: c748dcb5`, `ok: true`; the row reads `| [#1003](…) | readme-reposition | in-progress | … |`.
- **E24** — 2026-12-29, O14: `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 test-impact --base cc589a432` exit 0 → `TEST IMPACT — targeted`, `changed: 10`, `executable: 3`, four suites (`packages/agentic-workflow/test/doc-discipline.test.ts`, `tests/guide-split.test.ts`, `tests/pre-execution-quality.test.ts`, `tests/site-doctor.test.ts`), reason `3 executable path(s), 0 symbol(s), 4 suite(s) from path`; the same command against the moved `origin/main` reports `changed: 12` (D4); the four suites run foreground → `59 pass · 1 skip · 0 fail` (the skip is the pre-existing deleted-skill fixture guard); `git diff --name-only cc589a432 -- scripts tests` → no output.
- **E25** — 2026-12-29, O16: `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 docs-generate` → exit 0, `DOCS GENERATE — docs/generated`, `Sources: 419 units · 321 roadmap rows · 14 packages · 40 skills · 58 scripts`, `Files: 1 written · 0 deleted · 2 unchanged`, `Roadmap: docs/ROADMAP.md — unchanged`, `verdict: PASS`; then `docs-generate --check` → `3 checked · 0 missing · 0 stale · 0 orphaned`, `verdict: PASS`; `roadmap-settle` → `419 unit docs checked · 0 fix docs skipped`, `verdict: PASS`, `violations: 0`.
- **E26** — 2026-12-29, O11/O13/O17: `bun test tests/pre-execution-quality.test.ts` → exit 0, `2 pass · 1 skip · 0 fail` (the skip is the pre-existing deleted-skill fixture guard; the plugin alphabetical-order assertion passed); the combined four-suite impact run is E24.
- **E27** — 2026-12-29, O10/O17: `bun test packages/agentic-workflow-schema/test/normative-drift.test.ts` → exit 0, `24 pass · 0 fail` (the rendered-facts recomputation included); `bun test tests/skill-surface-counts.test.ts` → `9 pass · 0 fail` (E22).
- **E28** — 2026-12-29, differential: a base copy at `cc589a432` in a `mktemp -d` `git archive` (removed after) answers `docs-generate --root <tmp> --check` PASS; the change answers `docs-generate --check` PASS; base README old phrase 1 / new 0, change old 0 / new 1; base REPLICATE new 0, change 1; JSON non-description content identical; pinned REPLICATE statements match on both sides; the manifest and site suites are the same four suites the impact set names (E24).
- **E29** — 2026-12-29, AC6: `rg -c '2\.91M input tokens' docs/research/2026-12-15-model-capability-fixture/EXPERIMENT.md` → `2` (exit 0); the README's fixture row cites the committed experiment and run-log files, whose figures are the only fixture numbers it prints.
- **E30** — 2026-12-29, O18: `gh issue edit 1003 --remove-label postponed` → exit 0 (`https://github.com/gtrabanco/agentic-workflow/issues/1003`); then `gh issue view 1003 --json labels --jq '[.labels[].name]'` → `["documentation","enhancement"]`; D1 records the owner-order authority and the CLOSED blockers.
- **E31** — 2026-12-29, O19: `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 journal write --kind narrative --summary … --decisions … --next …` → exit 0, `{"ok":true,"name":"20261229T211822Z-fix-1003-readme-reposition-narrative-local.md","bytes":1810,"redactions":[],"kind":"narrative","branch":"fix/1003-readme-reposition","session":"local"}`; `journal aggregate --check` → `{"ok":true,"checked":78,"refusals":[],"journalDir":".agentic-workflow/journal"}`.
- **D3** — 2026-12-29, plan repair over O14/PE-012 (authority: the precedent of fix #527's D5/D6/D7 — the freeze covers the ledger's rulings and shape, and a cell that can no longer hold is corrected with its reason recorded): at cut, with only the prose paths planned, `test-impact --base origin/main` answered `verdict: empty` (`executable: 0`); the executed change edits the three JSON manifests (`.claude-plugin/marketplace.json`, `.claude-plugin/plugin.json`, `skills.sh.json`) that the classifier treats as executable content, so the same command answers `verdict: targeted` (`changed: 10` on the branch base, `executable: 3`, four suites). The invariant O14 asserts — no test is invented and no suite is weakened, no `scripts`/`tests` file moves — is unchanged; the four impacted suites and the deterministic validators ran in the foreground (E24, E26, E27), and PE-012's claim was corrected in place under this D line.
- **D4** — 2026-12-29, concurrent-main record (disclosed, not integrated): `git fetch`/inspector showed `origin/main` advanced mid-session from `cc589a432` to `d6f40f7b5` (3 commits: two log commits plus `docs(roadmap): register the uncovered open issues — 28 features + 1 fix`, which adds a Features row for #1003 and two main journal fragments). Per AGENTS.md's integration rule the branch is not rebased or merged onto the moved `origin/main`; the branch base stays `cc589a432` and the diff/receipts are measured against it (E24, E28). The owner integrates when opening the PR; the new Features row is untouched by this fix-row unit.
- **P1** — 2026-12-29, unit doc with S1–S13, frozen planning-evidence/obligations, frozen acceptance criteria and computed risk tier cut before surface edits · `3c3de1e59`.
- **P2** — 2026-12-29, README repositioned (identity intro, What's inside, Why-it-works evidence table) and three evidence-only `ATTRIBUTION.md` rows appended · `ac675a56e`.
- **P3** — 2026-12-29, REPLICATE pitch + short-form taglines in `skills.sh.json`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` · `a7444c912`.
- **G1** — 2026-12-29, HEAD a7444c9125943099604f32bd5d2ef4bed85a874d (working tree before commit P4): `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 phase-lint docs/fix/1003-readme-reposition/SPEC.md` · exit 0 · `P1–P4 Phase-lint: PASS (6/6)`, `verdict PASS`.
- **G2** — 2026-12-29, HEAD a7444c9125943099604f32bd5d2ef4bed85a874d (working tree before commit P4): `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 verify docs/fix/1003-readme-reposition/SPEC.md` · exit 0 · `VERIFY PASS`, `ok: true`, `violations: []`.
- **G3** — 2026-12-29, HEAD a7444c9125943099604f32bd5d2ef4bed85a874d (working tree before commit P4): `unit-doc 1003-readme-reposition validate docs/fix/1003-readme-reposition/SPEC.md` · exit 0 · `{"ok": true, "violations": []}`; `docs-generate --check` · exit 0 · `verdict: PASS`; `roadmap-settle` · exit 0 · `verdict: PASS`; `promise-coherence docs/fix/1003-readme-reposition/SPEC.md` · exit 0 · `verdict PASS · claims: 17 checked · 7 skipped` (the skips name their reason).
- **D5** — 2026-12-29, gate repair disclosed at HEAD `55f8c7d74` (the offline `bun scripts/local-gate.ts --skip-network --jobs auto` run failed before any green): the root-suite failed at `tests/bench-aot.test.ts` because the emitted JS CLI (`packages/agentic-workflow/dist/bin/agentic-workflow-cli.js`) and compiled binary (`packages/agentic-workflow/dist-compile/agentic-workflow`) were absent — built with `bun run --cwd packages/agentic-workflow build` and `build:compile`, after which `bun test tests/bench-aot.test.ts` is `14 pass · 0 fail`; `unit-lineage` blocked because the unit doc carried no pasted `## Triaged steps` block — repaired by pasting the machine `unit-route --triage 1003-readme-reposition` block verbatim above. O20 is reopened to `planned` until the offline gate re-runs green at the clean commit; G1–G3 remain true pre-gate working-tree reader receipts (E3–E31 unaffected).
- **D6** — 2026-12-29, correction batch on the `external-verify.md` `NEEDS-DECISION` receipt (authority: §9 correction bounds, aw-apply §Process 6; one batch, blockers only): the two blockers are the site identity copy and the AGENTS.md identity sentence; the dated papers-sweep line stays the owner's queue (F3, advisory). The batch rewrites five site strings to the short-form claim `.claude-plugin/marketplace.json`/`plugin.json` already carry (PE-016) and one AGENTS.md sentence; no ES-locale mirror touch (issue #232's web-layer wording is the owner's decision, not this batch's); `unit-doc validate` re-runs after the ledger edits; the touched docs regressions are re-checked (site-doctor containment/coverage/docs-language, guide-bytes prefix ceiling, normative-drift on REPLICATE-adjacent counts untouched).
- **E32** — 2026-12-29, AC13: `git diff --name-only origin/main...HEAD` lists the ten branch files — `.agentic-workflow/journal/20261229T211822Z-fix-1003-readme-reposition-narrative-local.md`, `.claude-plugin/marketplace.json`, `.claude-plugin/plugin.json`, `README.md`, `docs/ROADMAP.md`, `docs/fix/1003-readme-reposition/SPEC.md`, `docs/generated/units.md`, `docs/research/ATTRIBUTION.md`, `docs/workflow/REPLICATE.md`, `skills.sh.json`; `git diff --name-only origin/main...HEAD -- scripts tests` → no output (0 files).
- **G4** — 2026-12-29, HEAD 0593aa80779adcb22f5aebada883e699e484af37, `bun scripts/local-gate.ts --skip-network --jobs auto` · exit 0 · `local-gate: PASS — 18 step(s) in 372s` (crate-suite-bun exit 0 in 291s; root-suite green; all 18 offline steps PASS; the 5 network steps `workspace-install`, `test-economy-diet`, `pi-compat-guard`, `dependency-pin-gate` and `dependency-advisories` were skipped by `--skip-network`); the advisory wall (180s budget, 372s run) named the slowest suites without changing the verdict. The two D5 repairs observed on the way: `tests/bench-aot.test.ts` → 14 pass · 0 fail, and `unit-lineage --branch --stage plan` → `LINEAGE OK — lane-era (triage block re-derives) · obligations declared (20) · stage plan`.
- **P4** — 2026-12-29, state and evidence closed: Fixes row through `roadmap fixrow` (E23), projection re-rendered by `docs-generate` (E25), journal fragment through `journal write` (E31), every obligation `verified`; the gate repair and evidence commits · `55f8c7d74`, `0593aa807`.
- **P5** — 2026-12-29, correction batch on the `external-verify.md` blockers (D6): five site identity strings rewritten to the house short-form claim (F1, O21) and the AGENTS.md identity sentence rewritten (F2, O22); ledger rows PE-015/016, O21/O22, AC14/AC15 and the F1–F3 findings cut before the string edits; validators below ran in the foreground and the receipt's two blockers close with them.
- **E33** — 2026-12-29, O21/AC14: `rg -q 'doc-driven' apps/site/astro.config.mjs apps/site/src/lib/llms.mjs apps/site/src/content/docs/index.mdx apps/site/src/content/docs/start/introduction.md` → exit 1 (0 matches); `rg -q 'verification and audit layer' apps/site/src/lib/llms.mjs` → exit 0; the five strings now read (7 sites): astro.config.mjs:37 `Capability-keyed ceremony for agent-written code — the verification and audit layer whose ceremony is keyed to the executing model's capability.`; index.mdx:3 `The verification and audit layer for agent-written code: the model does the work; machine gates, independent review and receipts verify, seal and audit it.`; index.mdx:6 tagline `…machine gates that refuse to guess.`; introduction.md:3 `What agentic-workflow is: the verification and audit layer for agent-written code.`; llms.mjs:64 `The verification and audit layer for agent-written code: the model does the work; agentic-workflow verifies, seals and audits it — ceremony keyed to the executing model's capability.`
- **E34** — 2026-12-29, O22/AC15: `rg -q 'disciplined, doc-driven' AGENTS.md` → exit 1; `rg -q 'verification and audit layer for agent-written code' AGENTS.md` → exit 0 at line 12; `guide-bytes` → `AGENTS.md 28226 bytes · split-prefix ok · total 79304 · ceiling 32768` exit 0; `skill-context --documents` → `AGENTS.md 867 lines · 269 machine · 598 prose · 19,826 est` inside the unchanged ceilings 867 / 598 / 19,836 (no manifest re-pin — the correction tightened its sentence instead of spending one; the first cut measured 868 / 599 / 19,853, one line over, and is superseded inside this line); tree-wide sweep after the fix finds no surviving `doc-driven feature|disciplined, doc-driven|doc-driven lane` mention outside the dated `docs/research/papers-sweep-2026-12-04.md:11` line (F3, the owner's queue) and two mechanics phrases that describe the flow, not the identity (`docs/workflow/PORTABLE_PROMPT.md:17`, `template/AGENTS.md:527` — both name the workflow being installed, not the project's identity claim).
- **E35** — 2026-12-29, the touched surfaces' differential (S2): `bun run build` (apps/site) → exit 0, 37 pages; the gitignored `dist/` renders the new strings (`rg -rl 'doc-driven' dist/` → nothing; `verification and audit layer` present in `index.html` and all `llms.txt` trees); `bun scripts/site-doctor.mjs` → `0 finding(s) · 5 check(s) · verdict PASS`; `guide-split` 17 pass · 0 fail; `invioable-rules` 19 pass; `doc-discipline` 21 pass; `pre-execution-quality` 2 pass · 1 skip (the pre-existing fixture-guard skip); `normative-drift` 24 pass; `docs-generate --check` PASS · 0 stale; `roadmap-settle` PASS · 0 violations. No suite, count sentence or projection moved.
- **G5** — 2026-12-29, HEAD 27796f613299c1d9a8c3a534724ffc88d1b353eb (working tree before the E34-supersession commit): `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 guide-bytes` → `verdict: ok` (28,226 B prefix, ceiling 32,768 B) after the tighten; `skill-context --documents` re-ran PASS over 9 budgeted documents with AGENTS.md inside every ceiling (E34).
- **D7** — 2026-12-29/30, the push and the integration state (owner order: commit, push, no rebase, linear history): the branch pushed fast-forward twice — `2566b023f..b22ca407c` (the correction batch; pre-push offline gate PASS 18 steps) and `b22ca407c..be72f8474` (one writer-written commit integrating origin/main's registered Fixes row #1156 through `roadmap fixrow` after the PR-vs-main `CONFLICTING` state appeared; pre-push gate PASS 16 steps · 11s). No rebase, no merge commit, no force push; upstream = `be72f8474` with the branch 0 ahead / 0 behind its own upstream. The PR (#1170) still reports `CONFLICTING/DIRTY` because GitHub cannot execute the repo's own `agentic-shared-roadmap` union merge driver (`.gitattributes`): both sides insert rows at the `## Fixes` table's top anchor, so GitHub's plain textual merge conflicts where the local driver resolves them (local 3-way with the driver answers `union ... exit 0`, clean, both rows survive). Per the repo's working rule the owner runs the integration — the file's own merge attribute carries the sanctioned resolution and a driver-equipped machine merges without conflict; the branch-side additive path is exhausted (the row writer has no reorder op and a hand splice is refused by law).
- **E36** — 2026-12-30, integration evidence: `git merge-tree --write-tree origin/main HEAD` → exit 0, `bdc9fbbec…`, `shared-doc-merge: docs/ROADMAP.md resolved to the union of both sides' edits`; scratch GitHub-simulation (`.gitattributes` stripped, 3-way `git merge`) → `CONFLICT (content): Merge conflict in docs/ROADMAP.md`, the single hunk = the two row insertions at the same anchor; pushed state verified `248 ` merging both `[#1156]` and `[#1003]` rows (2 hits for `\[#1003\]`): Features `idea` row (main's, untouched) + Fixes `in-progress` row (ours).

## Next

The owner is the external verifier: run `/aw-review` on this unit dir
(`docs/fix/1003-readme-reposition/SPEC.md`) against the branch diff, then review
the three surface commits (`README.md` + `ATTRIBUTION.md`; `REPLICATE.md` +
manifests; state/evidence). No merge, push or PR runs in this local route — the
owner opens the PR carrying `Closes #1003` after the verdict.

## References

- Issue [#1003](https://github.com/gtrabanco/agentic-workflow/issues/1003) — the repositioning request (closes via `Closes #1003`).
- Blockers (CLOSED): [#1002](https://github.com/gtrabanco/agentic-workflow/issues/1002) (PR #1113) and [#812](https://github.com/gtrabanco/agentic-workflow/issues/812) (PR #1031, slice 8 capability-keyed ceremony profiles).
- Evidence carriers: [`docs/research/2026-12-15-model-capability-fixture/EXPERIMENT.md`](../../research/2026-12-15-model-capability-fixture/EXPERIMENT.md), [`RUN_LOG.md`](../../research/2026-12-15-model-capability-fixture/RUN_LOG.md), [`docs/research/ATTRIBUTION.md`](../../research/ATTRIBUTION.md), and `#527`'s committed-sources-only rule in `README.md`.
- Shipped surfaces named: `packages/agentic-workflow-schema/src/ceremony-profile.ts` (`MODEL_CAPABILITIES`, `MODEL_CAPABILITY_ROLE_FLOORS`), `packages/agentic-workflow-schema/README.md` (`ceremony-profile@1`), `packages/pi-core/src/config/types.ts` (`profileFallback.onCreditLimit`), `skills/init-workspace/references/ENGINEERING_INTERVIEW.md` (`CAP-01`), `packages/agentic-workflow/src/runner/sensors/needs-input.ts` (`prerequisite-missing`), `packages/agentic-workflow/src/runner/ceremony/delta.ts` (`emit`), `packages/agentic-workflow/src/unit-lineage/index.ts` (`print-drift`), `docs/workflow/SKILL_CONTEXT_BUDGETS.json` (`product-audit` route).

## Branch

`fix/1003-readme-reposition`

## Depends on

`#1002` (CLOSED — PR #1113) and `#812` (CLOSED — PR #1031). Empty of open fixes.

## Regression scope

| Scenario | Verification |
|---|---|
| README/REPLICATE pinned count sentences still recompute equal | `bun test packages/agentic-workflow-schema/test/normative-drift.test.ts` exits 0 (E27) |
| Manifest skill lists and `plugin.json` alphabetical order stay valid | `bun test tests/pre-execution-quality.test.ts` exits 0 (E26) |
| Generated projection stays current and only the new unit row appears | `docs-generate --check` exits 0 and base-copy differential (E25, E28) |
| The unit doc validates and lints under its own grammar | `unit-doc validate` / `phase-lint` / `verify` exit 0 (G1–G3) |
| No runtime/package/skill/test source is touched | `git diff --name-only origin/main...HEAD` lists only declared surfaces (E32) |
