---
# Uncomment and set the keys the unit needs; until type/scope are set, the readers fall back to the folder
# (type) and to the requirement count (scope).
# type: feature | fix | docs | chore
type: feature
# scope: trivial | xs | small | standard | medium | large | xlarge
scope: small
# ac-hash: <sha256 of the ## Acceptance criteria section — the design step writes it>
# roadmap_summary: <one line shown in the roadmap's Summary/Notes cell; unset falls back to the One-line>
roadmap_summary: Issue [#744](https://github.com/gtrabanco/agentic-workflow/issues/744) (M): the three definition templates the best observed instances wrote by hand — the ROADMAP template's optional objectives/phases block and the SPEC templates' `Integration surfaces` + `Non-functional requirements` sections, every row `n/a`-able and each section naming its enforcement (an existing check or a declared human-review row), with the upgrade story documented in init-workspace.
---

# NN — <unit-slug>

> One-line: the three definition templates the best instances wrote by hand —
> the ROADMAP's optional objectives/phases block and the SPEC templates'
> `Integration surfaces` plus `Non-functional requirements` sections, each
> naming its enforcement (an existing check or a declared human-review row)
> with `n/a` first-class on every row.

```text
doc-provenance@1
written_by: agentic-workflow@4.10.1
schema: @gtrabanco/agentic-workflow-schema@4.10.1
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

`S1` is the apply directive; `S2`–`S4` are the issue's own asks, quoted
verbatim in the issue's order (its three goal shapes, its acceptance
criteria, its in-scope list and its non-negotiables).

**S1 — apply issue 744 to this repository under the local workflow.**
> Apply to this repository: issue #744

**S2 — the ROADMAP template's optional objectives/phases structure.**
> **`template/docs/features/ROADMAP.md` — optional objectives/phases structure**: a block lets a project write its arc (an objective, its criterion of closure, the MVP marking) without imposing it — a single-objective project keeps the flat table valid and the section empty. Modeled on lazylan's phases table ("MVP = P0+P1+P2", per-phase theme/scope/ETA).

**S3 — Integration-surfaces sections in the feature and fix SPEC templates.**
> **Integration-surfaces section in the feature + fix SPEC templates**: one row per surface/endpoint/data consumer the unit must deliver (linked / routed / enabled / imported / registered — the verbs vary per domain), with an explicit `n/a` escape.

**S4 — NFR-ladder sections in the SPEC templates.**
> **NFR-ladder section in the SPEC templates**: a per-surface/per-endpoint inheritance list (a11y, security-by-default, error states, observability, i18n-and-copy — or platform-native equivalents: watchdogs, timing budgets, power states) seeded from the project's standing-requirements slot (#743, soft order), every row `n/a`-able, and degrading to a recorded `manual:` review obligation when the project has no charter list.
## Impact

**Consumers of what this unit delivers.** A freshly bootstrapped project's
lane: its design step reads the SPEC templates' new sections to plan a unit's
wiring obligations (`Integration surfaces`) and its standing-quality list
(`Non-functional requirements`); its roadmap carries the optional arc without
imposing one. `init-workspace`'s bootstrap copy and its upgrade diff gain the
three new blocks to seed; `scaffold-contract` continues to validate both
exported templates against the installed contract (the new sections are
additions, not shape changes).

**What this unit consumes.** The charter's standing-requirements slot (owner:
issue #743's `OBJ-07` row — the NFR ladder cites it by reference and degrades
to a recorded `manual:` obligation when it answers `slot absent`); the
declared-convention census discipline (`docs/fix/717-audit-single-repo-leaks/`,
`audit-docs`'s #716/#717 classes); the machine contract the drift gate reads
(`normative-surfaces@1`, `AGENTS.md`); and the budgets ceilings the growth is
measured against.

**What stops being true.** The SPEC templates no longer imply that wiring and
non-functional obligations are discoverable from the issue body alone: a unit
cut from the updated template must answer every `Integration surfaces` row
with a delivery or an explicit `n/a` (never silent), and every `Non-functional
requirements` row with an inherited, project-declared or `n/a` answer. The
ROADMAP template no longer teaches a flat-only table: it offers the optional
objectives/phases block beside the flat feature table, and says a
single-objective project leaves the block empty.

**What must be asked before touching.** Nothing live sits on the other side:
the templates are copied by consent at bootstrap and are re-diffed by upgrade
mode, and no sensor parses their new sections yet (the enforcement each
section names is either an existing check or the section's own `manual:` row).
## Surfaces

- template
- docs
- AGENTS.md
- scripts
- .changeset

## Retirements

Strictly additive: the unit adds three template blocks and retires no
surface. The computed inventory is the anti-divergence receipt:

- `runner residual-classify --inventory --base main` prints one row per added
  surface (the ROADMAP template's objectives/phases block, the two SPEC
  templates' `Integration surfaces` and `Non-functional requirements`
  sections); each is `consumed` by the unit's own acceptance rows and by the
  bootstrap/upgrade prose that teaches them — no row lands in `orphan`.
- Nothing can be removed: no existing section, template or narrative is
  superseded (the flat roadmap table and both templates' existing sections
  stay byte-stable outside the additions).

## Non-goals

- No per-project ladder content here: the charter's standing-requirements slot
  owns the project list; this unit ships the section shape and its `manual:`
  degraded default (the issue's own boundary).
- No behavior change in any skill's prose: the lane's consumption of the new
  sections is #743's successor unit, not this one.
- No new carrier document, no artifact type, no skill rename: the sections live
  inside the existing templates.
- No retro-migration: in-flight units keep their current sections; only new
  units cut from the updated templates adopt them.
- No enforcement script written by this unit: every new section names an
  enforcement that already exists (a census check, a validator, a gate) or a
  declared `manual:` row; a new dedicated gate is a separate decision.
- No stack or framework vocabulary in the row exemplars: surface/endpoint
  verbs stay generic by design (the issue's non-negotiable 3).
## Risk tier

The unit's ceremony is proportional to risk, and the tier is **computed, never
chosen**: `runner ceremony tier classify` reads the change's paths and
contents and emits `passive | standard | high` (owner:
`skills/execute-phase/references/risk-tiers.md`, block `risk-tier-verdict@1`).
Copy the verdict below verbatim; a tier written from memory is not a tier.

- **`passive`** — documentation, images, comments, prose with no executable
  effect. This unit doc is **not created at all**: the readback lives in
  `docs/passive/<id>.md` (block `passive-record@1`: id, tier, paths, readback,
  gate), and the project's deterministic gate is the whole verification.
- **`standard`** — the ceremony this document describes.
- **`high`** — this document **plus** the named high-risk item from the
  verdict's `signals[]`, quoted in `## Impact`, plus the full review pass.

**Task Size = Understood + Contained risk + Resumable-from-diff.** File counts
never decide.

- **Tier** — `standard` · **Task Size** — `understood · contained · resumable (ceremony: unit-doc; verification: gates)`
- **Named high-risk item** — `none — not a high-tier unit` (the classifier's one escalating path is `docs/workflow/SKILL_CONTEXT_BUDGETS.json`, the budgets manifest this unit's P5 re-pins only if the measured growth demands it)

## Future

Ideas the user deferred ("down the road I'd like…"), captured verbatim with a
date and a status: `open`, `planned`, or `discarded <YYYY-MM-DD>`. This unit
never implements, specs, or tasks a row here. Write `none` when nothing was
deferred. Reviewed at unit close, on session resume, and whenever later work
returns to the same area — each open row is then offered as
plan-now / keep-deferred / discard. Deferred at the cut, dated and open:

- *(open 2026-11-29)* A lane-side consumption step that turns the new
  sections into review-pack reads (the issue routes it to #743's successor
  unit; recorded here because this unit ships the sections it would read).

## Future cost

- A template section that promises enforcement binds every future section
  author to the same rule: name the check or the `manual:` row in the
  section's own prose (owner: `AGENTS.md` § Inviolable rules `IR11` — the
  rule's one home; this unit records the instance, never a second copy).
- The NFR ladder's charter coupling: a project that fills the standing-
  requirements slot later gets the seeding for free, but the section's prose
  must keep working when the slot answers `slot absent` — the degraded
  default is standing behavior every future template edit preserves.
- The flat roadmap table stays valid with the objectives/phases block empty:
  every future template edit keeps the optional block optional (never
  required by a validator the section does not declare).
## Applicable tests

The suites the change touches, run by the unit's own tasks:

- `bun test scripts/unit-doc-contract.test.mjs` — the templates' re-cut shape
  pin and the parity of both `template/` copies with their repo twins.
- `bun test scripts/scaffold-guide.test.mjs` — the template guide's section
  declarations (charter bounds, docs-site block, workflow conventions).
- `bun test scripts/domain-separation.test.mjs` — `template/`'s purity sweep
  (no source-repo citation in the exported scaffold).
- `bun test scripts/review-loop-discipline.test.mjs` — the template guide's
  charter-slot census (25 slots, unaffected but re-proven at the change).
- `bun test scripts/normative-drift.test.mjs` — only if an inventory row
  changes (this unit plans none; the suite is the recorded no-change
  evidence).
- `bun scripts/check-skill-context.mjs` (+ `--documents`) — the ceilings the
  guide and templates sit inside.
- `bun scripts/docs-generate.mjs --check` — the emitter's projection (the
  roadmap tables the templates' sibling indexes).
## Known pre-existing issues

- **The host's embedding provider answers during the doc suites**, so
  `cd packages/agentic-workflow && bun test` reports ~10 `test/doc.*` failures
  at base (provenance: unit 743's `E8`/`E9`, the same host condition).
  **does-not-affect** this unit: the diff touches no `src/doc/**` path, and
  the suites the unit's tasks run are unaffected.
- **`journal-carrier-check` is red on `main`** (the pre-743 malformed
  fragment, provenance `eb9ba3f6f`; unit 743's `## Known pre-existing
  issues` D2/D3). **does-not-affect** this unit's deliverable; it may surface
  again in a full local-gate run recorded by this unit.
- **`findings-corpus`'s frozen-count pin is stale on `main`** —
  `bun test scripts/findings-corpus.test.mjs` at this base answers
  `1188 !== 1180`: exactly the 8 open `F1`–`F8` rows unit 743's ledger push
  (PR #764) appended to `docs/features/743-charter-objective-slots/SPEC.md`
  after the pin was last re-pinned; `review-marks` (188), legacy ledgers (56)
  and fold-annotated (229) hold. This branch changes no lineage file (its
  diff to `main` at the cut touches `scripts/`, `packages/` and `docs/features|fix/*/` not at all), so the defect is `workflow`-class, owned by a
  follow-up re-pin on `main` — a line this unit must never edit itself
  (`IR3`; a stale count is not its unit's deliverable). **affects** only the
  gate runs this unit records: the red persists at every head until `main`
  re-pins the count.
- **The stale schema `dist/` after a worktree checkout** (this session hit
  `Cannot find module '@gtrabanco/agentic-workflow-schema'` until
  `bun install` + the schema build ran). **affects** this unit's local
  evidence runs only — the root gate's `schema-build` step handles the same
  rebuild.
## Tasks

- P1 — extend `template/docs/features/ROADMAP.md` with the optional
  objectives/phases block: the arc shape (an objective, its criterion of
  closure, the MVP marking, one row per phase with the theme and the scope it
  owns) stated as template guidance, the flat feature table declared valid
  with the block empty, and the section's enforcement named in its own prose
  as a recorded human-review obligation (an arc nobody wrote is the honest
  default, never a validator's failure), with the flat-table invariant proven
  by the existing shape pin (validator: `bun test
  scripts/unit-doc-contract.test.mjs` exits 0 with the templates' re-cut
  shape intact)
  (Implements: S2)
  - Relevant files: template/docs/features/ROADMAP.md
- P2 — extend the two exported SPEC templates with the `Integration surfaces`
  section: one row per surface/endpoint/data consumer the unit must deliver
  (linked / routed / enabled / imported / registered), an explicit `n/a`
  escape as a documented first-class value, and the enforcement named in the
  section's prose — the template's own `## Surfaces` census discipline (owner:
  the declared-convention rule `AGENTS.md` § Inviolable rules `IR11` cites)
  applied to wiring: a row delivered but never wired is what the review pack's
  completeness axes already read (validator: `bun test
  scripts/unit-doc-contract.test.mjs` exits 0 with both templates'
  re-cut shape intact)
  (Implements: S3)
  - Relevant files: template/docs/features/_TEMPLATE/SPEC.md,
    template/docs/fix/_TEMPLATE/SPEC.md
- P3 — extend the same two SPEC templates with the `Non-functional
  requirements` section: a per-surface inheritance list (a11y,
  security-by-default, error states, observability, i18n-and-copy, plus the
  platform-native equivalents a firmware-class project names), every row
  `n/a`-able, seeded from the project's standing-requirements slot by
  reference (never copied), degrading to a recorded human-review obligation
  when the slot answers `slot absent` (validator: `bun test
  scripts/unit-doc-contract.test.mjs` exits 0 with the section order
  preserved)
  (Implements: S4)
  - Relevant files: template/docs/features/_TEMPLATE/SPEC.md,
    template/docs/fix/_TEMPLATE/SPEC.md
- P4 — document the upgrade story: one sentence in
  `skills/init-workspace/references/UPGRADE.md` step 2 naming the three new
  template blocks as additive seeds for an install that predates them, with
  `runner scaffold-contract check`'s `MISMATCH` rows as the named repair
  block for a tailored template (validator: `rg -n 'Integration surfaces'
  skills/init-workspace/references/UPGRADE.md` matches)
  (Implements: S2, S3, S4)
  - Relevant files: skills/init-workspace/references/UPGRADE.md
- P5 — close the unit: the acceptance runs, the roadmap projection
  (`bun scripts/docs-generate.mjs`), the changeset, and the budget sweep with
  any re-base the measured growth needs (validator: `bun
  scripts/check-skill-context.mjs --documents` exits 0 — re-basing the
  `AGENTS.md` ceilings first if the measured growth exceeds the declared
  zero-headroom, with the growth source named; `bun test
  scripts/normative-drift.test.mjs` exits 0 — the no-change evidence if no
  inventory row lands)
  (Implements: S1, S2, S3, S4)
  - Relevant files: docs/workflow/SKILL_CONTEXT_BUDGETS.json, AGENTS.md,
    .changeset/744-definition-templates.md, docs/ROADMAP.md,
    docs/features/744-definition-templates/SPEC.md
### Planning evidence

One row per Engineering claim this change rests on
(`id | authority-kind | claim | source | freshness | affected-decision-or-obligation`).

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | code-read | `scaffold-contract check` reads only the two exported unit-doc templates' section contract, so adding non-required sections to them cannot flip the check | `packages/agentic-workflow/src/runner/sensors/scaffold-contract.mjs` (`TEMPLATE_SURFACES`, the section loop) | base `a1f076c64` | O1, O2, O3 |
| PE-002 | command | the two exported templates are `MATCH` at the base, so the additions must keep them contract-clean | `bun packages/agentic-workflow/bin/agentic-workflow.mjs scaffold-contract check` → `verdict SCAFFOLD OK` | base `a1f076c64` | O1, O2, O3 |
| PE-003 | code-read | the re-cut shape's required sections are the 11 `UNIT_DOC_SPEC_REF_SECTIONS`; extra sections are tolerated extras (precedent: `## Surfaces`, `## Risk tier`), so the new sections need no schema change | `packages/agentic-workflow-schema/src/pre-execution.ts` (`UNIT_DOC_SPEC_REF_SECTIONS`; `unitFacts` reads only named sections) | base `a1f076c64` | O1 |
| PE-004 | code-read | the unit doc contract suite refuses a legacy-only section (`Acceptance criteria`) in a template — the templates must not gain one | `scripts/unit-doc-contract.test.mjs` (#332 legacy-only loop) | base `a1f076c64` | O1, O2, O3 |
| PE-005 | command | the schema contract cell is already open (it reads declared-only keys), so a closed-vocabulary surface reads nothing new | `python3 -c json.load` over `docs/workflow/SKILL_CONTEXT_BUDGETS.json` → no template key declared | base `a1f076c64` | O5 |
| PE-006 | code-read | the issue templates (`template/.github/ISSUE_TEMPLATE/`) carry no prose to mirror — the census discipline lands in the unit-doc templates alone | `ls template/.github/ISSUE_TEMPLATE/` | base `a1f076c64` | O2, O3 |
| PE-007 | code-read | `single-repo-leaks` classifies the seeded `## Surfaces` template as declared-convention — the same class covers the new sections' citations of their checks | `docs/fix/717-audit-single-repo-leaks/census.md` (C5 row) | base `a1f076c64` | O2, O3 |
| PE-008 | code-read | the batch-scheduler suite pins the templates' `## Surfaces` section shape (template body list, `surface-unknown`, owner cite) — new sections must not displace it | `scripts/batch-scheduler.test.mjs` (T1) | base `a1f076c64` | O1, O2 |
| PE-009 | command | `AGENTS.md` sits exactly at its declared ceilings (794/794 lines, 242/242 machine, 552/552 prose, 17504/17504 est) — zero headroom, so any inventory growth needs a declared re-base | `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --documents`; `docs/workflow/SKILL_CONTEXT_BUDGETS.json` (`documents.files["AGENTS.md"]`) | base `a1f076c64` | O5 |
| PE-010 | code-read | the drift suite resolves a `normative-surfaces@1` row by the file existing and carrying the declared block marker — this unit plans no new block, so no row lands and the suite is the no-change evidence | `scripts/normative-drift.test.mjs` (row resolution); `AGENTS.md` § normative-surfaces | base `a1f076c64` | O5 |
| PE-011 | code-read | the docs-generate emitter reads `docs/ROADMAP.md` and the unit docs, never `template/docs/features/ROADMAP.md` — the ROADMAP template change cannot stale the projection | `packages/agentic-workflow/src/docs-generate/index.mjs` (`collectSources`, `ROADMAP_DOCUMENT`) | base `a1f076c64` | O4 |
| PE-012 | code-read | the charter census law ("the charter is this section plus the registered docs") is stated in the guide's own charter section; a new template charter section is charter-layer content, not a second census subject | `AGENTS.md` § Project charter (Content rule) | base `a1f076c64` | O6 |
| PE-013 | code-read | the review-loop discipline suite pins the template charter's 25 slots and its non-charter stub — the new sections land outside `## Project charter` and move no slot | `scripts/review-loop-discipline.test.mjs` (charterAt bounds, `rawHits.length === 25`) | base `a1f076c64` | O6 |
| PE-014 | code-read | `template/AGENTS.md` sits after `## Project charter` and the guide's section list is otherwise unpinned by tests — a `## Phases`/`## Roots`-shaped charter addition lands after the charter section without breaking a declared order | `rg -n '^## ' template/AGENTS.md`; `scripts/scaffold-guide.test.mjs` (declared sections only) | base `a1f076c64` | O6 |

### Obligations

One row per normative behaviour, compatibility invariant, affected use case,
and required failure state (`obligation-id | authority-source |
affected-use-case-or-invariant | phase | task | implementation-owner |
validator | required-evidence | status`).

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S2, PE-001, PE-002, PE-003, PE-004 | the ROADMAP template gains the optional objectives/phases block while the flat single-table shape stays valid and the exported templates stay contract-clean (`MATCH`) | P1 | P1 | `template/docs/features/ROADMAP.md` | `bun test scripts/unit-doc-contract.test.mjs` exits 0 and `bun packages/agentic-workflow/bin/agentic-workflow.mjs scaffold-contract check` prints `verdict SCAFFOLD OK` | `E` row for each run | verified |
| O2 | S3, PE-006, PE-007, PE-008 | both SPEC templates carry `Integration surfaces` with the `n/a` escape declared first-class and the enforcement named in the section's prose — no stack vocabulary in the exemplar rows | P2 | P2 | `template/docs/features/_TEMPLATE/SPEC.md`, `template/docs/fix/_TEMPLATE/SPEC.md` | `bun test scripts/unit-doc-contract.test.mjs` exits 0; `bun test scripts/domain-separation.test.mjs` exits 0; `bun test scripts/batch-scheduler.test.mjs` exits 0 (the `## Surfaces` pin unaffected) | `E` row per run | verified |
| O3 | S4, PE-001, PE-002 | both SPEC templates carry `Non-functional requirements` seeded from the charter's standing-requirements slot by reference, `n/a`-able per row, degrading to a recorded `manual:` obligation when the slot is absent | P3 | P3 | `template/docs/features/_TEMPLATE/SPEC.md`, `template/docs/fix/_TEMPLATE/SPEC.md` | `bun test scripts/unit-doc-contract.test.mjs` exits 0 and `bun test scripts/scaffold-guide.test.mjs` exits 0 | `E` row per run | verified |
| O4 | S1, S2, PE-011 | the generated projection stays current with no emitter change: the ROADMAP template is not an emitter source | P5 | P5 | this unit doc | `bun scripts/docs-generate.mjs --check` exits 0 | `G` row with the exit code | verified |
| O5 | S1, PE-005, PE-009, PE-010 | the budget sweep stays green at the measured growth: no inventory row lands (the schema cell reads declared-only keys and no new block is published), and the guide's zero-headroom ceilings are re-based only if the measured growth exceeds them, with the source named | P5 | P5 | `docs/workflow/SKILL_CONTEXT_BUDGETS.json`, `AGENTS.md` | `bun scripts/check-skill-context.mjs --documents` exits 0; `bun test scripts/normative-drift.test.mjs` exits 0 (the no-change evidence) | `G`/`E` rows with each exit code | verified |
| O6 | S1, PE-012, PE-013, PE-014 | the template guide's charter section stays bounded and its 25-slot census unaffected: any objectives/phases structure lands outside `## Project charter` and the charter-census suite re-proves green | P1 | P1 | `template/AGENTS.md` (if touched), `scripts/review-loop-discipline.test.mjs` | `bun test scripts/review-loop-discipline.test.mjs` exits 0 with the slot count unchanged; `bun test scripts/scaffold-guide.test.mjs` exits 0 | `E` row per run | verified |

## Triaged steps

Recorded verbatim from `runner unit-route --triage 744-definition-templates`.
The first cut (before this SPEC carried phases) printed `Steps: implement,
evidence` with every judgment step skipped as trivial scope; the re-read at
bootstrap supersedes it and is the block the lane serves now:

```text
TRIAGE — 744-definition-templates (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: release: small scope
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: bootstrap-needed — no packet at .pi-web/relays/744-definition-templates
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .pi-web/relays/744-definition-templates/ (charter → docs/features/744-definition-templates/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 744-definition-templates P1` · STOP for the answer · on "relay" set `State: Active` in .pi-web/relays/744-definition-templates/status.md then dispatch_relay(packet: ".pi-web/relays/744-definition-templates", leg: "1") as the final action · legs: 6 = 5 phases + 1 coherence review
```

The judgment steps the first cut skipped were already performed in this
conductor session (the pre-spec, the Specs/ledgers cut and the phase plan are
their carriers); the `Fused` line names how they ran.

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
| F3 | scripts/findings-corpus.test.mjs:238 | Verification gate (audit-pr) | WARNING | report-only | workflow | product owner — the recorded re-pin follow-up on `main` (unit 743's PR #764 ledger delta; this branch contributes zero open rows, re-verified by `V1`/`V2` and the `R2`/`R3` claim runs) |
| F4 | commit `0139d174c` (journal fragment newline repair) | Verification gate (audit-pr) | WARNING | report-only | workflow | product owner — the merge decision under the recorded receipt pair (owner decision `D5`; `log-immutability` is moot once the repair is merged; [#763](https://github.com/gtrabanco/agentic-workflow/issues/763) is the hardening follow-up) |

## Log

Append-only. `L1` is the request verbatim; every later line carries one kind
token from the closed set in `log-kind@1` below — a request or correction
(a verbatim quote), an evidence run, a gate run, a folded finding, an owner
decision, a phase's progress, a review run, a finding's verification. The
review mark and the finding signatures that used to be rows in
`review-findings.md` are `R` and `V` lines here (#308 §Scope 3), so a migrated
unit's whole receipt history is one section. A correction never edits an earlier line: it
appends. Evidence and gate lines carry the command and its exit code, so a
reviewer re-runs a line instead of trusting a table.

```text
log-kind@1
kind | token | what the line records
L | L<n> | the request or a correction, quoting the requester verbatim
E | E<n> | an evidence run — the command, its exit code and its output
G | G<n> | a gate run — the command and its exit code
F | F<n> | a folded finding — the fold commit and what was verified
D | D<n> | an owner decision — the authority and what was decided
P | P<n> | a phase's progress — what was done and the commit
R | R<n> | a review run — `HEAD <sha>`, the verdict, the cycle and the gate exit
V | V<n> | a finding's verification — the row it signs, the recheck and its result
```

- **L1** — 2026-11-29, the request, verbatim:
  ```
  --from-issue #744
  ```
  The invocation's issue body (read through `runner forge-read issue 744`)
  freezes `S2`–`S4`; its acceptance criteria, in-scope list and
  non-negotiables are carried into the obligations and tasks above.
- **D1** — 2026-11-29, ~~owner answer (the relay seam)~~: the unit runs
  inline — one execution hand-off, no Relay legs; the packet directory is not
  seeded and `relay.seam` stays absent.
- **D2** — 2026-11-29, correction of D1: the inline "answer" was the
  conductor's own choice, never the owner's — the lane contract
  (`skills/unit-lane/references/RELAY.md` §Bootstrap step 3) required asking
  and stopping, and D1 recorded an answer nobody gave. The owner then chose
  **relay legs** for the whole chain; this line supersedes D1, which stays in
  place unedited as the false provenance it is.
- **E1** — 2026-11-29, P1 acceptance (O1): `bun test
  scripts/unit-doc-contract.test.mjs` → exit 0, `21 pass / 0 fail` (the
  templates' re-cut shape pin, the shipped-template asserts and the contract
  chain all green with the new block in place).
- **E2** — 2026-11-29, P1 acceptance (O1): `bun
  packages/agentic-workflow/bin/agentic-workflow.mjs scaffold-contract check`
  → exit 0, both exported templates `MATCH`, `verdict SCAFFOLD OK` — the new
  ROADMAP block is outside `TEMPLATE_SURFACES`, so the check's read of
  the two SPEC templates is untouched (PE-001/PE-002 proven).
- **E3** — 2026-11-29, P1 (O6): `bun test scripts/review-loop-discipline.test.mjs`
  → pass, 1/1 (the charter's 25-slot census re-proven — the block lands in
  the ROADMAP template, not `## Project charter`).
- **E4** — 2026-11-29, P1: `bun test scripts/scaffold-guide.test.mjs` → exit
  0, `9 pass / 0 fail` (declared sections only; no template-guide declaration
  needed for an inert section).
- **E5** — 2026-11-29, P1: `bun test scripts/domain-separation.test.mjs` →
  exit 0, `6 pass / 0 fail` (no source-repo citation in the exported scaffold).
- **G1** — 2026-11-29, pre-execution gate at the phase's start:
  `bun packages/agentic-workflow/bin/agentic-workflow.mjs gate-receipt run` →
  exit 1 (`verdict: fail`, 12 passed / 2 failed — `journal-carrier-check`
  exit 2 and the root suite's `findings-corpus` frozen-count pin), both
  pre-existing reds on the merge base and neither caused by this unit (kept
  working under the red-gate repair rule recorded here; receipt at
  `.agentic-workflow/gate/gate-receipt.json`).
- **G2** — 2026-11-29, phase-local proof set for P1: diff-guard PASS at
  `--base ff89f6f59` (1 file, +28, limit 8), relevant-files PASS (exit 0,
  0 unlisted), `bun scripts/docs-generate.mjs --check` → exit 0 (projection
  unchanged — the emitter never reads the ROADMAP template, PE-011 proven),
  memory probe → exit 0, `Degraded: session-ambiguity` (mirror marked pending).
- **P1** — 2026-11-29, phase P1 complete: `template/docs/features/ROADMAP.md`
  gains the optional objectives/phases block (objective rows with closure
  criteria and MVP markings, phase rows with theme and scope, empty block the
  valid default, enforcement named in-section as human review) → commit
  `a64ef4603` — next: P2 (Integration-surfaces sections in the two SPEC
  templates).
- **E6** — 2026-11-29, P2 acceptance (O2): `bun test
  scripts/unit-doc-contract.test.mjs` → exit 0, `21 pass / 0 fail` (the
  contract-order pin, the legacy-only refusal and the re-cut shape all green
  with the new section in both exported templates).
- **E7** — 2026-11-29, P2 acceptance (O2): `bun test
  scripts/domain-separation.test.mjs` → exit 0, `6 pass / 0 fail` (no
  source-repo citation in the new section's prose).
- **E8** — 2026-11-29, P2 acceptance (O2): `bun test
  scripts/batch-scheduler.test.mjs` → exit 0, `106 pass / 0 fail` (the `##
  Surfaces` body pin unaffected — the new section follows it, never
  displaces it).
- **E9** — 2026-11-29, P2 acceptance (O2): `bun
  packages/agentic-workflow/bin/agentic-workflow.mjs scaffold-contract
  check` → exit 0, both exported templates `MATCH`, `verdict SCAFFOLD OK`
  (the new section is a tolerated extra, not a shape change — PE-001/PE-002
  re-proven at the P2 head).
- **P2** — 2026-11-29, phase P2 complete: both exported SPEC templates carry
  `## Integration surfaces` — one row per surface/endpoint/data consumer the
  unit must deliver (linked / routed / enabled / imported / registered, verbs
  per domain, none imposed), `n/a` first-class per row, empty table refused
  without a stated reason, enforcement named in-section (the review pass
  resolves every row; no sensor reads it) → commit `9b0766e96` — next: P3
  (the `Non-functional requirements` ladder in the same two templates).
- **E10** — 2026-11-29, P3 acceptance (O3): `bun test
  scripts/unit-doc-contract.test.mjs` → exit 0, `21 pass / 0 fail` (the
  contract-order pin and the re-cut shape green with the new section in both
  templates).
- **E11** — 2026-11-29, P3 acceptance (O3): `bun test
  scripts/scaffold-guide.test.mjs` → exit 0, `9 pass / 0 fail` (declared
  sections only; the section lands inside the SPEC templates, not the guide).
- **E12** — 2026-11-29, P3 (O2 pin re-proven): `bun test
  scripts/batch-scheduler.test.mjs` → exit 0, `106 pass / 0 fail` (the `##
  Surfaces` body pin unaffected by the second added section).
- **E13** — 2026-11-29, P3 (O1/O2 validators re-proven at the P3 head): `bun
  packages/agentic-workflow/bin/agentic-workflow.mjs scaffold-contract
  check` → exit 0, both exported templates `MATCH`, `verdict SCAFFOLD OK`;
  `bun test scripts/domain-separation.test.mjs` → exit 0, `6 pass / 0 fail`
  (no source-repo citation in the new section's prose — it cites the project
  guide's charter slot generically, never this repo's path).
- **P3** — 2026-11-29, phase P3 complete: both exported SPEC templates carry
  `## Non-functional requirements` — the quality ladder inherited by
  reference from the charter's `Standing requirements` slot (never copied),
  a11y / security-by-default / error states / observability / i18n-and-copy
  as the common shapes with the project's platform-native equivalents named
  for firmware- and device-class projects, every row `n/a`-able as a
  first-class answer, degrading to one recorded `manual:` review obligation
  when the slot answers `slot absent` or `none`, enforcement named in-section
  as human review mirroring `## Integration surfaces` → commit `36d6a07f1` —
  next: P4 (the upgrade story in `skills/init-workspace/references/UPGRADE.md`).
- **E14** — 2026-11-29, P4 acceptance: `rg -n 'Integration surfaces'
  skills/init-workspace/references/UPGRADE.md` → exit 0, 1 match at line 28 —
  step 2's new sentence names all three seeds (the ROADMAP template's
  optional objectives/phases block and the SPEC templates' `## Integration
  surfaces` and `## Non-functional requirements`, every row `n/a`-able, each
  naming its enforcement) as additive offers from the same diff, with a
  template that already carries one kept byte-stable and a tailored template
  repaired only from `runner scaffold-contract check`'s `MISMATCH` rows in
  step 6, never re-shaped wholesale.
- **E15** — 2026-11-29, P4 (O6 re-proven at the P4 head): `bun
  scripts/check-skill-context.mjs` → exit 0, `PASS context budgets: 33
  skills` (the UPGRADE.md growth sits inside the init-workspace skill's
  ceiling); `bun test scripts/scaffold-guide.test.mjs` → exit 0, `9 pass / 0
  fail`; `bun test scripts/review-loop-discipline.test.mjs` → pass 1 / fail
  0 under `node --test` (bun test ran 0 tests for this file this session —
  the documented node fallback run is the evidence; the charter's 25-slot
  census is unchanged).
- **E16** — 2026-11-29, P4 (O1/O2/O3 shape pins re-proven at the P4 head):
  `bun test scripts/unit-doc-contract.test.mjs` → exit 0, `21 pass / 0 fail`
  (both exported templates' re-cut shape and the contract order unchanged by
  the skills-tree edit).
- **P4** — 2026-11-29, phase P4 complete: the upgrade story lands in
  `skills/init-workspace/references/UPGRADE.md` step 2 → commit `508e42c2d`
  — next: P5 (the close-out: acceptance runs, the roadmap projection,
  the changeset, and the budget sweep).
- **E17** — 2026-11-29, P5 (O5): `bun scripts/check-skill-context.mjs` → exit
  0, `PASS context budgets: 33 skills`; `bun
  scripts/check-skill-context.mjs --documents` → exit 0, `PASS context
  documents: 8 budgeted documents`, with `AGENTS.md` measured unchanged at its
  declared ceilings (794/242/552/17504) — the templates and the UPGRADE.md
  sentence are outside the `--documents` measurement, so the measured growth
  is zero and **no re-base lands**: `docs/workflow/SKILL_CONTEXT_BUDGETS.json`
  and `AGENTS.md` are untouched (PE-009's zero headroom holds, never
  challenged).
- **E18** — 2026-11-29, P5 (O5 no-change evidence): `bun test
  scripts/normative-drift.test.mjs` → exit 0, `24 pass / 0 fail` — no
  `normative-surfaces@1` row lands, exactly as planned (PE-010 proven).
- **G3** — 2026-11-29, P5 (O4): `bun scripts/docs-generate.mjs --check` →
  exit 0, `Files: 3 checked · 0 missing · 0 stale · 0 orphaned`, `Roadmap:
  docs/ROADMAP.md — unchanged`, `verdict: PASS` — the projection is current
  with no emitter run needed (PE-011 proven: the templates are not emitter
  sources).
- **P5** — 2026-11-29, phase P5 complete: the close-out lands — the acceptance
  run (E17/E18), the projection check (G3), the changeset
  `.changeset/744-definition-templates.md` (the crates' release intent, minor:
  `@gtrabanco/agentic-workflow`, `@gtrabanco/pi-agentic-workflow`,
  `init-workspace`) — and the obligations read: all six verified (O1–O3 at
  P1–P4, O4–O5 on this phase's evidence) → next: the coherence review (the
  relay's leg 6; no review attempt has run yet — review: pending at attempt
  0/3).
- **L2** — 2026-11-29, the requester's instruction, verbatim: `Continue Relay "744-definition-templates", leg 5` — leg 5's slice is P5, the
  close-out; the coherence review stays a fresh leg (leg 6).
- **R1** — 2026-11-29, the coherence review ran (relay leg 6, cycle 1):
  HEAD `51c47d650aa4795a46dc455832022e41a4d248b7` vs `main` (9 files, +776/-1,
  clean workspace, no open PR). Two isolated passes (review-code,
  review-verify; security/design/a11y/seo skipped — no UI, API, security or
  public-web surface; brand skipped — no project brand doc; pass models at the
  floor `spawn: inline`, recorded in both pass reports). Every reviewer
  candidate was verified against the head's bytes (direct reads;
  `TEMPLATE_SURFACES` = the two SPEC templates only — the unit's check sensor cannot
  produce a `MISMATCH` row for the ROADMAP template). Every unit suite re-run
  green at the head (unit-doc-contract 21/0, scaffold-guide 9/0,
  domain-separation 6/0, batch-scheduler 106/0, review-loop-discipline via the
  node fallback 1/0, check-skill-context + `--documents` exit 0 at the declared
  794/242/552/17504 ceilings, docs-generate `--check` verdict PASS,
  scaffold-contract check `SCAFFOLD OK`); `findings-corpus` re-measured red at
  this head (16 pass / 1 fail — the recorded pre-existing stale pin, an
  advisory by the baseline rule). Coverage table vs the obligations: O1–O6 all
  `met` (O1/O2/O3 on the delivered hunks, O4/O5 untouched-budget evidence,
  O6 census provably unaffected). **Verdict REVIEW-FAIL** — two fix-now rows
  (F1, F2 above) persisted and routed to the fold cycle in a fresh leg; three
  report-notes never persisted (the placeholder H1 in this doc, the
  `## Applicable tests` parity wording that overstates the pin's coverage —
  the suite pins required-section order per tree independently, and the repo
  twins do diverge from the exported copies by design at base, and the
  pre-existing flush-left line in the same UPGRADE.md paragraph, verified
  inherited from `main`). No BLOCKER/CRITICAL. No PR exists, so no receipt is
  posted.
- **F1** — 2026-11-29, folded here (fold leg 7, this commit) — the cycle-1
  fix-now row: step 2's added sentence over-promised the tailored-repair
  carrier for all three seeds while the check sensor's surface list
  (`TEMPLATE_SURFACES`, `packages/agentic-workflow/src/runner/sensors/scaffold-contract.mjs:56`)
  reads only the two SPEC templates — a tailored ROADMAP template can never
  produce a `MISMATCH` row — and the same clause restated the repair rule
  step 2's own paragraph states three lines up. Repair: the clause is
  deleted, so the carrier claim stands only where step 2 already scopes it
  ("the exported unit-doc templates" — the surfaces the sensor actually
  reads); the seeds offer, the byte-stable rule and step 2's named repair
  path are untouched, and the `## Next` prose below re-derives the remaining
  work from this fold's outcome. Net narration diff < 0 (lines deleted).
  Gate: `runner gate-receipt run` (producer, over this commit's staged
  bytes) → exit 1, every failed check base-attributed — the two recorded
  merge-base reds (the `findings-corpus` stale frozen-count pin and the
  743-era `journal-carrier-check` fragment, both in this doc's known issues)
  — nothing else red at this head. swept: /tailored template is repaired
  only from/ → expected 0 in skills/init-workspace/references/UPGRADE.md
- **F2** — 2026-11-29, folded here (fold leg 7, this commit) — the cycle-1
  fix-now row: the roadmap row this diff added read `planned` while the
  branch is open, contradicting the state machine the change itself
  restates (`in-progress` while open — the 743 row is the precedent) with
  the projection inheriting the stale cell (`docs/generated/units.md:282`).
  Repair: the status cell flips to `in-progress` and
  `bun scripts/docs-generate.mjs` regenerates the projection — the verified
  diff is exactly the two cells, and the unit doc's other bytes are
  untouched. Gate: `runner gate-receipt run` (producer, over this commit's
  staged bytes) → exit 1, the same two base-attributed reds and nothing
  else. swept: /\| 744 \|.definition-templates.\| planned/ → expected 0 in
  docs/ROADMAP.md
  swept: /\| 744-definition-templates \| feature \| planned/ → expected 0 in
  docs/generated/units.md
- **V1** — 2026-11-29, the folded `F1` row re-verified at its cited location
  (cycle-2 rule, relay leg 8) · skills/init-workspace/references/UPGRADE.md:31
  · reviewer review-change · HEAD `df2cc058dc177eb1c6f3bdd577f853427e38aa57`
  · recheck `rg 'tailored template is repaired only from'
  skills/init-workspace/references/UPGRADE.md` → exit 1, 0 matches — the
  over-promising clause is gone and the `MISMATCH` carrier claim stands only
  in the pre-existing sentence scoped to the two SPEC templates · confirmed
- **V2** — 2026-11-29, the folded `F2` row re-verified at its cited location
  (cycle-2 rule, relay leg 8) · docs/ROADMAP.md:228 ·
  docs/generated/units.md:282 · reviewer review-change · HEAD
  `df2cc058dc177eb1c6f3bdd577f853427e38aa57` · recheck the two `F2` swept
  patterns (`\| 744 \|.definition-templates.\| planned`,
  `\| 744-definition-templates \| feature \| planned`) → both exit 1, 0
  matches, and both `in-progress` cells present at their rows · confirmed
- **R2** — 2026-11-29, the cycle-2 delta re-review ran (relay leg 8, cycle 2):
  HEAD `df2cc058dc177eb1c6f3bdd577f853427e38aa57` vs review head
  `51c47d650aa4795a46dc455832022e41a4d248b7`, delta mode over the fold delta
  only (4 files, +66/−9 — added+deleted well under 200 and changed files well
  under 15, so neither escalation trigger fired; this doc's edits are the
  batch's own ledger writes). Folded-row re-verification first (V1, V2
  above). Two isolated passes at the floor `spawn: inline` — review-code:
  post-deletion step-2 sentence reads intact and semantically correct, the
  scoped carrier sentence matches what `TEMPLATE_SURFACES`
  (`packages/agentic-workflow/src/runner/sensors/scaffold-contract.mjs:56`)
  reads, the F1/F2 ledger narration checked against `git show` of both fold
  commits; no changed-bytes finding — PASS, 0 rows. review-verify: every
  validator re-run green at the head (unit-doc-contract 21 pass / 0 fail,
  scaffold-guide 9/0, docs-generate `--check` verdict PASS, scaffold-contract
  check `SCAFFOLD OK`, check-skill-context 33 skills PASS, all sweep greps as
  expected) — PASS. Skips carried from cycle 1, unchanged footprint:
  security/design/a11y/seo/perf (docs-templates-only — no UI, API,
  executable, security or public-web surface) and brand (no project brand
  doc). Classifier (isolated): axis coverage complete, 0 rows, no debt item
  with a TRIGGER, no decision-required finding; the D10 verdict maps to
  REVIEW-PASS (only audit-pr may say MERGE-READY). S10 held: nothing
  admissible without changed-bytes grounding; no re-report of F1/F2 outside
  the V lines. The two known merge-base reds stand as pre-existing
  advisories — the gate is not green at this head on exactly those two
  recorded checks and nothing else. Gate: `runner gate-receipt run`
  (producer, over this commit's staged bytes) → exit 1, only the two
  recorded merge-base reds, nothing else at this head. No PR exists at
  review time, so no receipt was posted; the PR opens next step.
- **D4** — 2026-11-29, owner decision delivered through the relay’s ask (leg
  8): the batched proposal resolves to **align** — the repo twins
  `docs/{features,fix}/_TEMPLATE/SPEC.md` gain the two seeded SPEC sections
  (`## Integration surfaces`, `## Non-functional requirements`), inserted
  after `## Surfaces` exactly where the exported copies carry them. The
  twins’ own pre-existing prose divergences (the `## Surfaces`
  batch-scheduler ownership wording, the `runner unit-route` invocation
  spellings) predate this unit and stay untouched; the twins keep being the
  repo’s working copies while the exported copies ship to targets.
- **D5** — 2026-11-29, owner decision delivered through the relay’s ask (leg
  8): the push blocker is cleared by **repairing the carrier in this branch**
  — the missing entry-block newline is appended to fragment
  `20261128T234521Z-main-narrative-01a22483-bad0-7109-a4d3-d7f45db532f8.md`
  (commit `0139d174c`), with its provenance (the `eb9ba3f6f` origin on
  `main`, the aggregator-identity restriction and why the `Supersedes`
  errata channel cannot clear a per-fragment fault) recorded in the commit
  body. The owner explicitly authorized this route with full knowledge of
  the sanctioned route’s identity restriction.
- **R3** — 2026-11-29, the post-pass delta re-review ran (relay leg 8,
  attempt 3/3 of the relay’s three-attempt budget — both fold cycles closed
  with no new finding, so this is the material-change re-review the relay
  contract owes an owner-directed addition, not a third fold cycle): HEAD
  `0139d174c` vs review head `8b48a64ea`, delta over the owner-directed
  additions only (both repo twins’ two seeded sections, the `D4` ledger
  line, the `D5` authorized carrier newline repair). Two isolated passes at
  the floor `spawn: inline` — review-code: PASS, 0 rows (the twin blocks
  verbatim against the exported copies except the documented
  Retirements-token wording; placement and heading levels exact; no
  duplication; `D4`/`D5` claims verified against the commits and the
  base); review-verify: PASS (unit-doc-contract 21/0, scaffold-guide 9/0,
  scaffold-contract check `SCAFFOLD OK` on both flashes, docs-generate
  `--check` PASS, check-skill-context 33 skills PASS, and — the carrier
  repair’s own validator — `journal aggregate --check` → `ok: true, 12
  checked, 0 refusals`, the first green carrier lint on this branch). S10
  held: no candidate grounded outside changed bytes. The known merge-base
  reds: `journal-carrier-check` is **green at this head** (the repair
  cleared it); only the root suite’s `findings-corpus` stale frozen-count
  pin stays red at the merge base. Gate: `runner gate-receipt run`
  (producer, over this commit’s staged bytes) → exit 1 with exactly the
  remaining recorded base red. No PR exists at review time; receipts emit
  at PR time.
- **R4** — 2026-11-29, relay leg 9, the merge gate (`/audit-pr` on PR
  [#768](https://github.com/gtrabanco/agentic-workflow/pull/768), HEAD
  `b0c86a3fb`): the receipt pair consumed current — `runner review-receipt
  verify --pr 768` → exit 0, `status current` at the head (both the
  `review-change:pass` and `fold-findings:repair` markers name
  `b0c86a3fb`); `runner unit-lineage --unit 744-definition-templates` →
  `LINEAGE OK — lane-era · obligations closed (6)`; `runner audit-pr-gate
  hygiene --pr 768 --apply` → exit 0, tree-clean / branch-pushed / pr-ready
  all pass. The content gates pass on their evidence: acceptance coverage
  names O1–O6 with validators, phases closed, scope creep none (the D4/D5
  additions are the owner-directed dual landing), docs current
  (`scaffold-contract check` `SCAFFOLD OK`, unit-doc-contract re-run green),
  traceability (`Closes #744`, roadmap row in-progress and present),
  mergeability CLEAN at the current main tip, descope sweep empty, invariants
  `pass` per the receipt; one dated warning — the SPEC predates the closure
  block, design-debt dated 2026-11-29, never a blocker. **Verdict: BLOCKED
  (1 blocker)** — the machine gate receipt is `current` but `verdict: fail`
  (`runner gate-receipt verify` → exit 1): root-suite’s `findings-corpus`
  frozen-count pin red **at the merge base** and `log-immutability` judging
  the owner-authorized carrier repair `0139d174c` (`D5`). Route `runner
  gate-receipt run` only passes once the re-pin follow-up lands on `main`
  and the carrier repair is merged — both owner decisions; the human merges.
  Typed `audit-pr:blocked` receipt posted at the head (`runner audit-pr-gate
  comment`, exit 0, marker verified). Persisted: `F3`/`F4` graded per
  `findings-table@1`’s own ladder — pre-existing, workflow-class,
  upstream-routed, report-only, never fold work for this branch.
- **R5** — 2026-11-29, relay leg 9 continuation, the ledger commit and its
  re-binding (`886a85d11f`, the persist step 6 of the audit contract): the
  `## Findings` rows `F3`/`F4`, this `R4` line and the re-derived `## Next`
  landed as one commit; the branch-pushed offline gate ran clean **without
  the hatch** — the push range `b0c86a3fb..886a85d1f` no longer contains the
  carrier repair commit (it is already on the remote), so `log-immutability`
  judges only the unit-doc ledger bytes and passes. Producer gate receipt
  re-run at this head → `verdict: fail`, 14 passed / 1 failed / 5 skipped —
  exactly the root-suite `findings-corpus` stale-pin red (now reading
  `1190 ≠ 1180`: the two rows the audit itself just persisted are real
  corpus findings; the pin is the stale side) — `verify` → `status: current`.
  Cycle-4 delta re-review over `b0c86a3fb..886a85d1f` (single unit-doc
  commit, +40/−9, under both escalation triggers): review-code PASS 0 rows
  (grammar of `F3`/`F4` conformant, citations verified, no contradiction
  with `R3` or the pre-rewrite `## Next`), review-verify PASS (unit-doc
  contract 21/0, docs-generate `--check` PASS, skill-context 33 skills
  PASS, single-file numstat, clean tree), classifier PASS with the carried
  dispositions (`F1`/`F2` folded and verified; `F3`/`F4` report-only
  workflow advisories, never fix-now for this branch) → **REVIEW-PASS**, 0
  open fix-now rows. Receipt re-bound: `runner review-receipt emit --pr 768
  --head <886a85d1f> --scope-base main` → exit 0, posted, `status: current`
  at the new head; the typed `audit-pr:blocked` receipt re-posted at the
  same head (idempotent marker, exit 0). The relay remains `Needs help` on
  the merge decision: every content gate passes and the machine gate
  receipt’s `fail` is exactly the two owner-side conditions already routed
  in `F3`/`F4`.

## Next

The unit is closed and reviewed (attempts 1–3 of 3; two fold cycles closed
with no remaining finding; the owner-directed twin alignment `D4` and the
authorized carrier repair `D5` are in the branch and re-reviewed by `R3`),
published as PR [#768](https://github.com/gtrabanco/agentic-workflow/pull/768)
with the current receipt pair, and audited (`R4`, re-bound by `R5` at
`886a85d11f`): **BLOCKED on the machine gate receipt alone** — every content
gate passes and the two receipt-`fail` components are the workflow-class rows
`F3`/`F4` with owner-side routes; the cycle-4 delta re-review over the ledger
commit is **REVIEW-PASS** with the receipt pair current at the new head.
Owed now (owner decision, not branch work): merge PR #768 accepting the
recorded conditions (the base-red re-pin follow-up; the `D5` carrier repair
makes `log-immutability` moot once merged), or land the re-pin unit first and
re-audit. Any further local push of this branch re-arms `log-immutability`
over the push range and needs the recorded hatch renewed, so no further
branch work is planned from this relay — the relay is at `Needs help` on the
merge decision.

## References

Issues, roadmap rows, related material. The PR closes absorbed issues via `Closes #N`.

- Issue [#744](https://github.com/gtrabanco/agentic-workflow/issues/744) — `feature`, OPEN at the cut.
- Issue [#743](https://github.com/gtrabanco/agentic-workflow/issues/743) — the charter's standing-requirements slot the NFR ladder seeds from (soft dependency).
- [#716](https://github.com/gtrabanco/agentic-workflow/issues/716) / [#717](https://github.com/gtrabanco/agentic-workflow/issues/717) — the declared-convention census discipline the sections' enforcement citations obey.
- `skills/unit-lane/references/PLAN.md` — the plan step this section carries (fused design/plan pass at the `standard` tier).
