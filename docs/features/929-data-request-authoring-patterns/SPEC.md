---
type: feature
scope: small
roadmap_summary: Issue [#929](https://github.com/gtrabanco/agentic-workflow/issues/929) (S) — one authoring-patterns block in `skills/unit-lane/references/DESIGN.md`: three patterns adopted from a benchmark-style one-shot build prompt (anti-fake metrics, seed classes, quantified test data), binding only when the request shows a data-bearing surface; everything else in the prompt discarded with recorded reasons (deployment is the charter's, setup is documentation-currency's, no interview row, no catalogue row). Prose-only: no test impact, no new gate, no vocabulary.
ac-hash: 740074d89fe2d48e3a0d64d976d605c9e7a94c28f66ee47e90cb6ff65ba961e9
---

# 929 — data-request-authoring-patterns

> One-line: the lane's design step gains one conditioned block of requirement-authoring patterns for data-bearing requests, adopted from a benchmark-style build prompt and carried by issue #929.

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
created_by: {"tool":"pi","model":{"name":"z.ai/glm-5.3-flash"},"reasoning_effort":"xhigh"}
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

Requirements, numbered `S#`, quoting the requester's own words between
the quote markers (translated from Spanish — the guide's English-only rule owns
authored prose, never the requester's quote; the same shape montra-hr's unit 01
ships). A later correction appends its own id and never rewrites the line it
corrects.

**S1 — adopt what is adoptable, after separating prompt-specific from product.**
> "First, before materializing anything, we must separate what is specific to the prompt from what is useful for agentic-workflow as a guidance software/infra/engineering product." (owner, translated from Spanish)

**S2 — adopt the anti-fake criterion, checking for an open issue first.**
> "1. Yes, adopt it, but check whether there is an open issue already going in that direction — it may be just an annotation on a proposal already recorded." (owner, translated from Spanish)

**S3 — the seed and shippability asks are conditional, not default.**
> "2. But we do not add that by default — the user must ask for it when the init-workspace interview asks where the project will be deployed. Not every project requires docker compose, though setup instructions should indeed be mandatory, and a test seed may be necessary (but when something is shipped to production, seeds must be removed or not appear unless the dev explicitly asks for it — it should ask which production seed would be used; even so, I'm not sure if this is too specific to this prompt)." (owner, translated from Spanish)

**S4 — verify whether the project scope already asks for test data.**
> "3. This seems specific to init-workspace — I think we already ask this when we ask about the project's scope (check whether we do)." (owner, translated from Spanish)

**S5 — materialize now: issue + annotation in the same session.**
> B

— the owner's choice of option B over option A (`## Log` L4/L5): the issue is
filed and the annotation lands in this unit, not parked inside it.

## Impact

- `skills/unit-lane/references/DESIGN.md` — the single new surface: one `§
  Data-bearing requests (#929)` block between `Third-party before homemade
  (#340)` and the all-stages no-assumption rule, plus one line in the step's
  checklist. The design step is the file's only consumer; no other skill, gate
  or package reads the new prose.
- `docs/workflow/SKILL_CONTEXT_BUDGETS.json` — the unit-lane reference ceilings
  re-base to the measured growth (the manifest's own `referenceSources` row
  records the arithmetic, the house practice for every growth row from fix #318
  to feature 526).
- `.changeset/` — one intent file; any change under `skills/` triggers the
  version-parity content gate (PE-008 of fix 885 is this repository's own
  precedent: `scripts/version-parity-gate.mjs` `contentTriggerPrefixes`).
- `docs/ROADMAP.md` + `docs/generated/units.md` — the `## Features` row, written
  by `ceremony roadmap row-upsert` (the emitter owns the Notes cell from
  `roadmap_summary:`); the projection re-rendered by `runner docs-generate`.
- `.agentic-workflow/journal/` — this session's narrative fragment, written by
  `journal write`.
- No shipped behaviour changes: no schema vocabulary, no gate script, no
  `normative-surfaces@1` row, no `SKILL.md` byte. The block is authoring
  guidance read by the model running the design step, and every pre-existing
  gate verdict must stay exactly what it was.

## Surfaces

- `skills`
- `docs`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| the design step (`skills/unit-lane/references/DESIGN.md`) | the new block is a section of the file the step already loads — no new link, no new reference file, the reference set stays 14 | lands in P2 |
| `scripts/check-skill-context.test.mjs` (the budgets gate) | reads the re-based ceilings from the manifest; the measured numbers are the manifest row's own cells | lands in P2 |
| the skills CLI (`npx skills add`) | `n/a` — a reference file's prose is not a discovery surface; no frontmatter, count or manifest changes | `n/a` |
| `scripts/normative-drift.test.mjs` | `n/a` — the block orders no transition, verdict, argument or field the machine accepts, so it is not a normative surface and takes no inventory row | `n/a` |

## Non-functional requirements

The charter's `Standing requirements` slot answers `slot absent` (measured this
session, `E2`), so the section degrades to one recorded `manual:` obligation,
answered from the request and the project guide.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| error states | the block's own conditioning | covered: the block states when it does not apply (a request with no data-bearing surface binds none of the patterns), so a wrong application is visible prose, not a silent default |
| i18n-and-copy | the unit doc's quotes | `manual:` — the requester's words are English translations of their Spanish originals inside the quote markers (marked "translated from Spanish"); every authored sentence is English |
| a11y, security-by-default, observability | n/a | `n/a` — prose-only change to a skill reference; no runtime surface exists |

## Retirements

Strictly additive: nothing is removed or superseded. The discarded half of the
analysis (Docker Compose, mandatory setup instructions, an interview row, a
catalogue row) ships as recorded *reasons inside the issue and this unit's
planning evidence*, never as deleted prose — no owner doc named those ideas
before this unit, so there is no losing copy to delete. The computed surface
inventory is the single added section plus one checklist line in DESIGN.md and
one manifest row; no consumer of any existing surface changes.

## Non-goals

- **No `ELICITATION.md` bank row.** Adding a checklist row needs the bank's own
  qualification (two behaviour-changing answers, a default, an ask condition, a
  source), and the patterns are conditioned on the request's shape — the design
  step's read, not a pre-spec field. A bank row would also move the guidance one
  layer earlier than the requirement authoring it governs.
- **No law, schema vocabulary, new gate or normative-surface row.** The block is
  authoring guidance; its enforcement is the design step's checklist discipline,
  the same strength every other authoring rule in that file carries.
- **No change to `SKILL.md`** of any skill, and no golden-fixture run: the
  fixture procedure is for executor-path `SKILL.md` edits (`unit-lane`,
  `execute-phase`, `review-*`); this unit edits a reference file.
- **No trim of DESIGN.md.** The file sits at 99.7% of its estimate ceiling and a
  reduction pass would be the right response — as its own unit, not as surgery
  hidden inside the change that grows it (the growth and the reduction are
  different reviews).

## Risk tier

`bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony tier classify
929-data-request-authoring-patterns --base main` — the verdict is copied
verbatim in `## Log` (`E9`); the tier below states the measured result.

- **Tier** — `standard` · **Task Size** — understood / contained-risk / resumable
- **Named high-risk item** — none — not a high-tier unit

## Acceptance criteria

- **AC1 (S1, S2)** — the annotation exists in the design step's own file, not in
  a new reference, not in `ELICITATION.md`, not in the guide: `rg -c
  "^### Data-bearing requests" skills/unit-lane/references/DESIGN.md` answers
  `1`, and the block sits between the `Third-party before homemade` section and the
  all-stages no-assumption rule (O1).
- **AC2 (S2, S5)** — the trace exists: forge issue #929 is open with the
  adoption-and-discard analysis as its body, and the roadmap row names it (`rg
  -c '\[#929\]' docs/ROADMAP.md` → `1`) (O2).
- **AC3 (S2)** — the block carries the anti-fake pattern with its escape hatch:
  the text names computed-from-real-records, the stub/mock/TODO ban, and the
  declare-and-validate boundary for scope the request cannot deliver (O3).
- **AC4 (S3)** — the block carries the two seed classes with the production
  question: test/demo seed is dev-only and the design step asks which
  production seed the project needs when the project ships; provisioning seed
  is the explicit-ask class with credentials never in the tree (O4).
- **AC5 (S3, S4)** — nothing was added to the interview, the bank or the
  catalogue: `rg -c "test-data|test data" skills/init-workspace/references/ENGINEERING_INTERVIEW.md
  skills/unit-lane/references/ELICITATION.md docs/workflow/VERIFICATION_CRITERIA.md` answers
  no new hit against `main`, and `docs/workflow/VERIFICATION_CRITERIA.md` is
  byte-identical (`git diff main -- docs/workflow/VERIFICATION_CRITERIA.md`
  prints nothing) (O5).
- **AC6 (S1, S5)** — the conditioning is explicit: the block states it binds
  only when the request shows a data-bearing surface (dashboard, CRUD, report)
  and never by default (O6).
- **AC7 (the budgets gate)** — the reference ceilings are re-based to the
  measured growth by the house arithmetic and the gate stays green:
  `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --skill
  unit-lane` exits 0 with `PASS context budgets`, and the manifest's
  `referenceSources` row names issue #929 with the measured numbers (O7).
- **AC8 (the shipped gates, prose-only)** — the change moves no executable path
  it owns and every document gate stays green: `runner test-impact --base main`
  answers `TEST IMPACT — targeted` (the six reader suites the touched paths
  cite) with every one green at the head, `runner phase-lint
  docs/features/929-data-request-authoring-patterns/SPEC.md` answers `verdict
  PASS`, `runner scaffold-contract authoring
  docs/features/929-data-request-authoring-patterns/SPEC.md` answers `SCAFFOLD
  OK`, and `bun scripts/lint-changeset.mjs <the intent file>` exits 0 (O8).
- **AC9 (repository indexes)** — the row and the projection agree:
  `ceremony roadmap row-upsert` reports `upserted: true`, and `runner
  docs-generate --check` answers `verdict: PASS` (O9).
- **AC10 (the repository gate)** — the declared gate is green on this tree:
  `bun scripts/local-gate.mjs --skip-network` exits 0 (O10).

## Future

none — nothing is deferred out of this unit. A reduction pass over DESIGN.md
(the file sits at 99.7% of its estimate ceiling before this unit) is recorded
here as a candidate for its own unit, not as this unit's task: it is a different
review of a different defect.

## Future cost

| Standing obligation | Who it binds |
|---|---|
| A new authoring-pattern family adopted from an external prompt enters through this same route — analyzed, separated from the prompt-specific, checked against open issues, then one conditioned block in the design step's file | every future unit that proposes adopting external-prompt patterns |
| A DESIGN.md growth re-base keeps the measured numbers in the manifest's `referenceSources` row, never a silent ceiling bump | every future unit that edits a skill reference |

## Applicable tests

The set is derived, never guessed: `runner test-impact --base main` answers
`TEST IMPACT — targeted` over the touched paths — one executable path (the
skill reference), six reader suites (`skill-parity`, `check-skill-context`,
`guide-split`, `promise-coherence`, `shared-doc-merge`, the tool-choice
corpus) — and all six run green at the head (`E8b`; `skill-parity` first red
against its stale staged copy, green after the bundle's own re-stage). No root
suite is in the set. The document gates (`phase-lint`, `scaffold-contract
authoring`, `unit-doc validate`, `skill-context`, `docs-generate --check`) and
the repository gate are the remaining verification.

## Known pre-existing issues

- **`runner setup-env --check` answers `VERDICT: FAIL` on the MISS
  `dogfooding-vehicle`: `AGENTIC_WORKFLOW_RUNNER` is not set, so a sensor
  session runs the installed release (5.1.0-canary) instead of the working
  copy.** Does not affect this unit: authoring sessions invoke the working-copy
  crate by its absolute path (the AGENTS.md authoring rule), which is what every
  validator in this unit does; the MISS is the sensor-session recommendation,
  recorded so the red verdict is not read as a broken toolchain. The remaining
  checks answer `ok`.
- **`main` was 5 commits behind `origin/main` at session start** (pulled with
  `--ff-only` before the worktree was cut; the worktree branches from the
  updated `main` at `4d8209dba`). Does not affect the unit — recorded so the
  base of the diffs is unambiguous.

## Tasks

- P1 — Cut this unit doc with its embedded planning ledgers, file the roadmap
  row and re-render the projection (validator:
  `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/features/929-data-request-authoring-patterns/SPEC.md`
  prints `verdict PASS`)
  (Implements: S1, S2, S3, S4, S5)
  - Relevant files: docs/features/929-data-request-authoring-patterns/SPEC.md, docs/ROADMAP.md, docs/generated/units.md
- P2 — Land the `§ Data-bearing requests (#929)` block and its checklist line in
  `skills/unit-lane/references/DESIGN.md`, then re-base the unit-lane reference
  ceilings in the budgets manifest with the measured numbers and the manifest's
  own source row (validator:
  `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --skill
  unit-lane` exits 0 with `PASS context budgets`)
  (Implements: S1, S2, S3, S4)
  - Relevant files: skills/unit-lane/references/DESIGN.md, docs/workflow/SKILL_CONTEXT_BUDGETS.json
- P3 — Ship the release intent through the changeset writer (validator:
  `bun scripts/changeset-create.mjs` prints the derived file and
  `bun scripts/lint-changeset.mjs <file>` exits 0)
  (Implements: S1, S5)
  - Relevant files: .changeset/, docs/features/929-data-request-authoring-patterns/SPEC.md
- P4 — Verification: the document gates, the test-impact suite set and the
  repository gate in the foreground (validator:
  `bun scripts/local-gate.mjs --skip-network` exits 0)
  (Implements: S1, S2, S3, S4, S5)

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | source-read | the design step's file owns requirement authoring: it cuts the `## Specs`, owns `ask-dont-infer@1` as its single normative owner, and its checklist is the pass condition the step reads | `skills/unit-lane/references/DESIGN.md` (§ Purpose, § The all-stages no-assumption rule, § Checklist) | current | O1 |
| PE-002 | source-read | the interview bank admits a question only with two answers that change workflow behaviour and the condition that asks it — the bar a test-data-volume question does not meet | `skills/init-workspace/references/ENGINEERING_INTERVIEW.md` (the layer-3 rule the charter section cites) | current | O5 |
| PE-003 | measured | DESIGN.md sits at 99.7% of its estimate ceiling before this unit (7,101 est / 477 lines against 7,120 / 489), so the annotation requires the manifest re-base, the house arithmetic being ceil(measured × 1.10) | `docs/workflow/SKILL_CONTEXT_BUDGETS.json` (`skills.unit-lane.reference*` + the `referenceSources` row practice) | fresh (2026-12-11, E4) | O7 |
| PE-004 | source-read | any change under `skills/` triggers the version-parity content gate, so the unit needs a `.changeset/*.md` intent | `scripts/version-parity-gate.mjs` (`contentTriggerPrefixes`) | current | O8 |
| PE-005 | sampled | no open issue owns requirement-authoring anti-fake patterns; the nearest neighbours (#918, #919, #333) are other classes | `gh issue list --state open` surveyed 2026-12-11 (E1) | fresh (2026-12-11) | O2 |
| PE-006 | source-read | the verification-criteria catalogue is per-project and owner-filled; the workflow ships only the template and the row shapes, never generic content | `template/docs/workflow/VERIFICATION_CRITERIA.md` (the fill rule and the provenance table) | current | O5 |
| PE-007 | source-read | montra-hr unit 01 provisions its production admin through `migrations/seed_admin.sql` + `bun run seed:admin` with the credential via env — the provisioning-seed class the block names | `/home/agent/projects/montra-hr/docs/features/01-foundation-auth/SPEC.md` (E20, E21, P2 rows) | fresh (2026-12-11) | O4 |
| PE-008 | sampled | the scope interview does not ask test-data volume: the greps over the interview bank, the elicitation layer and the design step answer only different-sense hits | `E3` (the greps run) | fresh (2026-12-11) | O5 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 · S2 · PE-001 | the annotation lives in the design step's own file, between the third-party rule and the no-assumption rule, plus its checklist line | P2 | P2 | direct application (this session) | `rg -c "Data-bearing requests" skills/unit-lane/references/DESIGN.md` answers `1` | the E line with the count and the placement | verified |
| O2 | S2 · PE-005 | the trace exists: issue #929 open with the analysis, and the roadmap row names it | P1 | P1 | direct application (this session) | `rg -c '\[#929\]' docs/ROADMAP.md` answers `1`; the issue URL resolves | the E line with the count and the issue | verified |
| O3 | S2 | the anti-fake pattern is present with its escape hatch (declare-and-validate) | P2 | P2 | direct application (this session) | the block's text names computed-from-real-records, the stub/mock/TODO ban and the declared boundary | the E line quoting the block | verified |
| O4 | S3 · PE-007 | the seed-classes pattern is present with the production-seed question and the no-credentials rule | P2 | P2 | direct application (this session) | the block's text names both classes and the production question | the E line quoting the block | verified |
| O5 | S3 · S4 · PE-002 · PE-006 · PE-008 | nothing was added to the interview, the bank or the catalogue; the catalogue file is byte-identical | P2 | P2 | direct application (this session) | `git diff main -- docs/workflow/VERIFICATION_CRITERIA.md` prints nothing and the bank/interview diffs name no new row | the E line with the diffs | verified |
| O6 | S1 | the conditioning is explicit: binds only on a data-bearing request, never by default | P2 | P2 | direct application (this session) | the block's opening sentence states the condition and the non-binding default | the E line quoting it | verified |
| O7 | PE-003 | the budgets gate stays green with the re-based ceilings carrying their measured source row | P2 | P2 | direct application (this session) | `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --skill unit-lane` exits 0 with `PASS context budgets` | the E line with the verdict | verified |
| O8 | PE-004 | the test-impact set runs green and the document gates pass | P4 | P4 | direct application (this session) | the six suites from `runner test-impact --base main` all green; `phase-lint`, `scaffold-contract authoring`, `lint-changeset` pass | the E lines with the counters | verified |
| O9 | repository indexes | the roadmap row and the generated projection agree | P1 | P1 | direct application (this session) | `runner docs-generate --check` answers `verdict: PASS` | the E line with the verdict | verified |
| O10 | the declared gate | the repository gate is green on this tree | P4 | P4 | direct application (this session) | `bun scripts/local-gate.mjs --skip-network` exits 0 | the E line with the gate result | verified |

## Triaged steps

> Verbatim from `bun packages/agentic-workflow/bin/agentic-workflow.mjs
> unit-route --triage 929-data-request-authoring-patterns` after the doc was cut
> (`E9b`); the machine's block is authoritative and the lane never re-derives
> it.

```text
TRIAGE — 929-data-request-authoring-patterns (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: release: small scope
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: bootstrap-needed — no packet at .agentic-workflow/relays/929-data-request-authoring-patterns
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/929-data-request-authoring-patterns/ (charter → docs/features/929-data-request-authoring-patterns/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 929-data-request-authoring-patterns P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/929-data-request-authoring-patterns/status.md then dispatch_relay(packet: ".agentic-workflow/relays/929-data-request-authoring-patterns", leg: "1") as the final action · legs: 5 = 4 phases + 1 coherence review
```

The `relay-seam` question the block leaves open is answered by the owner's own
instruction for this change (`L4`/`L5`): local, inline, no relay packet — the
lane runs the phases directly and hands the diff back (`D2`). The `review`
step's tier is read as the local protocol's external verifier, not an inline
`review-change` cycle (owner instruction, same decision).

## Findings

No OPEN row: this unit runs no `review-change`/`audit-pr` cycle (owner
instruction, `## Log` L5); the owner is the external verifier and every finding
it reports comes back as one correction batch.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only. `L1` is the request verbatim; every later line carries one kind
token from `log-kind@1`.

- **L1** — 2026-12-11, the request, verbatim (the benchmark prompt itself is
  elided here — it is quoted in full in the analysis half of forge issue #929's
  body, translated from Spanish):

  ```
  I have a good example prompt that is commonly used to benchmark
  models; I don't want you to run it — only analyze the prompt and whether
  we consider it a good prompt for an agent or not. I INSIST, IMPORTANT,
  DO NOT RUN IT, ONLY ANALYZE WHETHER IT IS REALLY A GOOD PROMPT AND WHETHER
  WE CAN DO BETTER THAN THIS ONE-SHOT PROMPT OR WHETHER WE CAN IMPROVE OUR
  PLANS IN ANY WAY FROM THIS PROMPT: […]
  ```
- **L2** — 2026-12-11, the owner's triage instruction, verbatim (translated from Spanish;
  S1–S4 quote its numbered halves):
  ```
  First, before materializing anything, we must separate what is specific
  to the prompt from what is useful for agentic-workflow as a guidance
  software/infra/engineering product […]
  ```
- **L3** — 2026-12-11, the owner's route question, verbatim (translated from Spanish):
  ```
  By "I materialize the annotation" do you mean doing it now or fitting it into an issue?
  ```
- **L4** — 2026-12-11, the owner's route answer, verbatim:
  ```
  B
  ```
- **D1** — 2026-12-11, the adoption decision (the proposal the owner approved
  with option B): one conditioned block in
  `skills/unit-lane/references/DESIGN.md` — anti-fake metrics, seed classes,
  quantified test data — plus forge issue #929 as the trace; everything else in
  the benchmark prompt discarded with recorded reasons (deployment is the
  charter identity layer's blocking question; setup instructions are already
  owned by the documentation-currency rule, a second copy would violate IR11;
  no interview row — the bank's qualification bar is not met and test-data
  volume is a property of the request, not the project; no catalogue row — the
  criteria catalogue is per-project and owner-filled). Scope: `unit-only` — the
  block is guidance inside the skill tree, promoted nowhere; the issue carries
  the analysis.
- **D2** — 2026-12-11, the local protocol (`docs/workflow/LOCAL_MODE.md`)
  governs this unit: the owner directed the work inline in this session (option
  B), the deterministic gate still runs, the owner is the external verifier, and
  no review/fold cycle runs on a diff this session wrote.
- **P1** — 2026-12-11, this document was cut with embedded ledgers, the roadmap
  row upserted (`in-progress`, issue 929) and the projection re-rendered.
- **E1** — 2026-12-11, the adoption survey behind S2: `gh issue list --state
  open` (50 issues) filtered by
  `criteri|acceptance|elicit|interview|charter|placeholder|mock|stub|hardcode|seed|docker|deploy|scaffold|shippab`
  · no owning issue; nearest neighbours #918, #919, #333 (closed — scaffold
  placeholders, a different defect class). Issue #929 filed with the full
  analysis.
- **E2** — 2026-12-11, the charter read (`runner charter state --guide AGENTS.md
  --slots "Active objective,Standing requirements"`) · exit 0 · `filled 0 ·
  placeholder 0 · absent 2` — both slots `slot absent`, so the design step's
  headlight read degrades out loud and the NFR section degrades to its `manual:`
  row.
- **E3** — 2026-12-11, S4's verification: `rg -in "seed|test.data|datos|fixture|realistic"
  skills/init-workspace/references/ENGINEERING_INTERVIEW.md
  skills/unit-lane/references/ELICITATION.md skills/unit-lane/references/DESIGN.md`
  · no relevant hit (the hits are "seeds the ## Specs" and "seeded at bootstrap"
  — different senses). The scope interview does **not** ask test-data volume;
  the owner's recollection was checked and did not hold.
- **E4** — 2026-12-11, the budget baseline: DESIGN.md measures 28,401 bytes →
  7,101 est / 477 lines against the unit-lane reference ceilings 7,120 / 489 —
  headroom 19 est / 12 lines, so the annotation requires the manifest re-base
  (PE-003).
- **E5** — 2026-12-11, the document gates on this SPEC: `phase-lint` · `verdict
  PASS`; `scaffold-contract authoring` · `ACCEPTANCE MATCH · SCAFFOLD OK`;
  `unit-doc 929-data-request-authoring-patterns validate` · `violations: []`.
- **E6** — 2026-12-11, `ceremony roadmap row-upsert --slug
  929-data-request-authoring-patterns --status in-progress --issue 929
  --summary <frontmatter roadmap_summary verbatim>` · `upserted: true`;
  `runner docs-generate` re-rendered the projection; the re-run
  `docs-generate --check` · `verdict: PASS` (O9).
- **E7** — 2026-12-11, `runner test-impact --base main` · `TEST IMPACT — targeted`
  · `changed: 7, executable: 1, suites: 6` — the six reader suites the touched
  paths cite (O8's first half). The unit doc's pre-execution guess (`empty`) was
  corrected to the sensor's own verdict — the sensor wins, the prose was the
  defect.
- **E8** — 2026-12-11, the repository gate:
  `bun scripts/local-gate.mjs --skip-network` · exit 0 (O10).
- **E9** — 2026-12-11, `ceremony tier classify
  929-data-request-authoring-patterns --base main` · the verdict pasted in `##
  Risk tier`.
- **E10** — 2026-12-11, the external verify receipt (`EXTERNAL VERIFY — base:
  4d8209dba · head: 69ee3a29a`, verdict `NEEDS-DECISION (B1)`) persisted as
  `external-verify.md` beside this document, and its one blocker corrected in
  the same session (correction batch 1): the roadmap row 929 settled through the
  writer (`roadmap rowUpsert` CAS read `af07aa97` → write `a98a3cc8`, receipt
  pass), the projection re-rendered (`docs-generate` · 1 written · verdict
  PASS), and the blockers-only recheck re-ran green:`roadmap-settle` · verdict
  PASS · violations 0; `roadmap check` · PASS · 0; `docs-generate --check` ·
  PASS; `bun test scripts/roadmap-settle.test.mjs` · 10 pass / 0 fail. Committed
  `21a90b496`.
- **E11** — 2026-12-11, the follow-up ride-along fix the owner directed inside
  this PR: issue #930's off-lineage corpus-sweep phantom (known aw bug, open)
  — red commit `b1a4fd615` (the new fixture alone, observed refusing a
  branch that moved nothing), green `bc10efe9f` (the sweep's off-lineage arm
  counts only deltas realized on the branch's own side of the cut); suite
  43/43, real-repo sweep `--base 4d8209dba` PASS, and the pre-push hook ran
  unskipped (`local-gate: PASS — 21 step(s) in 1510s`).

## Next

Delivered: PR [#932](https://github.com/gtrabanco/agentic-workflow/pull/932)
open against `main` (branch `feat/929-data-request-authoring-patterns`, pushed
with the owner's instruction) — it closes forge issue #929 on merge. The owner
verifies (`/aw-local-review`), merges, and flips the roadmap row to `done`
through `ceremony roadmap row-upsert`.

## References

- Issue [#929](https://github.com/gtrabanco/agentic-workflow/issues/929) — the
  request this unit closes; its body carries the full analysis and the verbatim
  benchmark prompt.
- PR [#932](https://github.com/gtrabanco/agentic-workflow/pull/932) — the
  delivery PR; its body carries the evidence pack.
- `docs/workflow/SKILL_AUTHORING.md` — the authoring contract this unit's
  change follows (budgets, changeset, no golden fixture for a reference edit).
- `docs/fix/885-embed-e2e-env-isolation/SPEC.md` — the local-mode unit shape
  this document follows (embedded ledgers, owner as external verifier).
- `skills/unit-lane/references/ELICITATION.md` — the layer whose bank this unit
  deliberately does not touch (Non-goals).
