---
type: feature
scope: small
roadmap_summary: Issue [#929](https://github.com/gtrabanco/agentic-workflow/issues/929) (S) — one authoring-patterns block in `skills/unit-lane/references/DESIGN.md`: three patterns adopted from a benchmark-style one-shot build prompt (anti-fake metrics, seed classes, quantified test data), binding only when the request shows a data-bearing surface; everything else in the prompt discarded with recorded reasons (deployment is the charter's, setup is documentation-currency's, no interview row, no catalogue row). Prose-only: no test impact, no new gate, no vocabulary.
ac-hash: 4e574b8defee65a577c6261cf639740ff74ffd34bc814d92d099d12489f76f94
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

Requirements, numbered `S#`, quoting the requester's own words verbatim between
the quote markers (Spanish verbatim — the guide's English-only rule owns
authored prose, never the requester's quote; the same shape montra-hr's unit 01
ships). A later correction appends its own id and never rewrites the line it
corrects.

**S1 — adopt what is adoptable, after separating prompt-specific from product.**
> Primero antes de materializar nada, hay que diferenciar lo que es específico del prompt de lo que es útil para agentic-workflow como producto de guía y construcción de software/infra/ingeniería

**S2 — adopt the anti-fake criterion, checking for an open issue first.**
> 1. Sí, adoptar pero verifica si hay algún issue abierta que vaya en esa línea, quizás sea solo una anotación a alguna propuesta ya registrada

**S3 — the seed and shippability asks are conditional, not default.**
> 2. Pero nosotros no añadimos eso por defecto, eso debe pedir el usuario cuando en la entrevista init-workspace se le pregunta donde lo va a desplegar. No todos los proyectos requieren docker compose, aunque setup instructions sí debería ser obligatorio y un seed de pruebas puede ser necesario (pero cuando se manda algo a producción deben quitarse o no figurar salvo que el dev lo pida explicitamente, debe pedir cual sería el seed para producción; aún así no sé si esto es muy específico de este prompt).

**S4 — verify whether the project scope already asks for test data.**
> 3. Esto parece algo específico para init-workspace, creo que ya lo preguntamos cuando preguntamos por el alcance del proyecto (verifica si lo preguntamos).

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
| i18n-and-copy | the unit doc's quotes | `manual:` — the requester's words stay Spanish verbatim inside the quote markers (the `spec-requirement@1` grammar's own rule); every authored sentence is English |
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
  "Data-bearing requests" skills/unit-lane/references/DESIGN.md` answers `1`,
  and the block sits between the `Third-party before homemade` section and the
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
  - Relevant files: .changeset/
- P4 — Verification: the document gates, the empty test-impact verdict and the
  repository gate in the foreground (validator:
  `bun scripts/local-gate.mjs --skip-network` exits 0)
  (Implements: S1, S2, S3, S4, S5)

## Triaged steps

> The owner's instruction routes this unit through the local protocol (`## Log`
> L5, option B): inline phases, no relay packet, no `/unit-lane` triage run —
> the local mode's contract (docs/workflow/LOCAL_MODE.md) governs, and the
> machine's authoritative step list for an equivalent lane run would be
> `plan, implement, tests, evidence, review, docs` at this scope. Recorded here
> instead of pasted, because no `unit-route --triage` was run; the owner is the
> external verifier and the diff comes back to them.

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
  body):

  ```
  Tengo un buen prompt de ejemplo que se suele usar para hacer benchmark de
  modelos no quiero que lo ejecutes, solo que analices el prompt y si lo
  consideramos que es un buen prompt para un agente o no. INSISTO, IMPORTANTE,
  NO LO EJECUTES SOLO ANALIZA SI ES DE VERDAD UN BUEN PROMPT Y SI NOSOTROS LO
  HACEMOS MEJOR QUE ESTE ONE-SHOT PROMPT O SI PODEMOS MEJORAR EN ALGO NUESTROS
  PLANES A PARTIR DE ESTE PROMPT: […]
  ```
- **L2** — 2026-12-11, the owner's triage instruction, verbatim (S1–S4 quote its
  numbered halves):
  ```
  Primero antes de materializar nada, hay que diferenciar lo que es específico
  del prompt de lo que es útil para agentic-workflow como producto de guía y
  construcción de software/infra/ingeniería […]
  ```
- **L3** — 2026-12-11, the owner's route question, verbatim:
  ```
  Con "Materializo anotación" te refieres a hacerlo ahora o encajarlo en una issue?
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

## Next

Delivered to the owner for external verify (`/aw-local-review`): the branch is
`feat/929-data-request-authoring-patterns`, unpushed by design (the local
protocol's owner-merge path, fix-885's precedent) — the owner verifies, merges,
closes forge issue #929, and flips the roadmap row to `done` through
`ceremony roadmap row-upsert`.

## References

- Issue [#929](https://github.com/gtrabanco/agentic-workflow/issues/929) — the
  request this unit closes; its body carries the full analysis and the verbatim
  benchmark prompt.
- `docs/workflow/SKILL_AUTHORING.md` — the authoring contract this unit's
  change follows (budgets, changeset, no golden fixture for a reference edit).
- `docs/fix/885-embed-e2e-env-isolation/SPEC.md` — the local-mode unit shape
  this document follows (embedded ledgers, owner as external verifier).
- `skills/unit-lane/references/ELICITATION.md` — the layer whose bank this unit
  deliberately does not touch (Non-goals).
