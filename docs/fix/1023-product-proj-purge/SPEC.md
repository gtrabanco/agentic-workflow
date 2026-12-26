---
type: fix
scope: large
ac-hash: 867c21514d65728a95d8af98cc2087e74ad7153f4c2195a6d0eac85dcac08e88
roadmap_summary: Issue [#1023](https://github.com/gtrabanco/agentic-workflow/issues/1023) (bug · registered 2026-12-25): purge every project-particular from the distributable product prose — the dead href, the monorepo-import digest recipe, the ~40 dev-tree citations and the 386 bare forge-issue citations — replace the digest recipe with a runner-owned op, land the forward leak-pattern check in the repo-authoring lint, and materialize the internal-changeset convention (rule + body-marker shape check + detection-only historical scan) so internal work ships with changesets but narrates nothing user-facing.
---

# fix/1023-product-proj-purge

> One-line: the distributable product prose (33 distributable skills + the pi
> package's prompts) still carries project-particulars of this repository that
> resolve nowhere on a target — the N1 dead href, the N2 monorepo-import digest
> recipe, ~40 N3 dev-tree citations, 386 N4 bare issue numbers — and the
> 2026-12-16 internal-changeset decision is unmaterialized. The unit purges the
> product particularities, rehomes product-valuable rules to product-owned
> surfaces, lands the forward machine check in the repo-authoring lint, converts
> prose-convertible rules into code where the owner ordered it, and materializes
> the internal-changeset narrative convention.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"glm-5.3-flash","version":"unlimited:z.ai/glm-5.3-flash"},"reasoning_effort":"max"}
```

## Issue

`#1023` — tracked issue in the project's forge. The PR closes it via
`Closes #1023` in the body.

## Specs

The grammar the machine reads (`spec-requirement@1`): one `**S# — title.**` line
per requirement, followed by a `>` blockquote carrying the requester's words. A
correction is its own line with its own id (`S1a`) — never a rewrite of the line
it corrects.

```text
spec-requirement@1
kind | shape | what it orders
requirement | **S<n>[a-z]? — <title>.** | one requirement; the id is what a task links and a finding cites
quote | > <the requester's words, verbatim> | the requirement's own text, unedited apart from a marked elision
correction | **S<n><letter> — <title>.** | an appended amendment to requirement S<n>; never an edit of it
```

**S1 — No project-particular content in the distributable product.**
> "No se puede distribuir contenido propio de proyecto en el producto. Es
> inadmisible. Si el fichero ya no sirve a ningún propósito y su contenido no
> tiene valor la eliminación es el camino adecuado; si su contenido tiene valor
> hay que materializarlo en la capa que proceda, pero ninguna particularidad de
> este proyecto debe ir en la generalización de todos que es agentic workflow."

**S1a — Prose convertible into code is converted.**
> "Toda la prosa convertible en código debe hacerse."

**S2 — The ac-hash digest recipe must be a runner op.**
> (issue body, N2 row "candidato defecto"; owner selected **new-op**, decisions.md
> OQ2) — the `bun -e` instruction importing
> `./packages/agentic-workflow/src/runner/unit-doc-phases.mjs` is broken on any
> target; a runner op owns the sectionText digest and the skill cites the
> command.

**S3 — N3 purge-with-allowlist policy for dev-tree citations.**
> (issue body, N3 row; owner selected **purge-allowlist**, decisions.md OQ3) —
> systematic pass replacing each dev-tree path with its published owning surface
> (`runner <subcommand>` or the npm package name); a declared allowlist only
> where the pointer is the machine contract (e.g. scaffold-contract naming
> target-tree paths).

**S4 — N4 owner-docs policy for issue citations.**
> (issue body, N4 row: "la regla sana: la decisión vive en su doc owner (IR11) y
> la cita va al doc, no al número; el número como prueba de provenance se queda
> aquí, en docs"; owner selected **owner-docs**, decisions.md OQ4) — the citable
> decision lives in its owner doc; the citation names the doc, not a bare number;
> bare forge numbers of this repo stay in project docs only.

**S5 — The forward leak-pattern check lives in the repo-authoring lint.**
> (issue body, Plan step 4: "materializar el standing criterion: extender el lint
> repográfico (skill-lint ya recorre `skills/**` en modo repo-only) para que este
> patrón de fuga sea machine-checked hacia adelante, con excepciones declaradas";
> owner selected **skill-lint-ext**, decisions.md OQ5)

**S6 — Internal changesets with nil-user-outcome narration.**
> (owner answer 2026-12-25, decisions.md OQ6; the 2026-12-16 decision) — internal
> improvements DO carry a changeset (the version-parity gate stays fed), but its
> body makes explicit that the user's outcome is nil — a process-internal change,
> no user-facing consequence good or bad. Materialized as: the convention in
> `docs/workflow/PACKAGES.md`; a machine-validatable body marker in
> `scripts/lint-changeset.ts` (shape validated when present, never heuristically
> classified); the historical companion rows scanned detection-only (CHANGELOG
> append-only, nothing rewritten).

## Acceptance criteria

- **AC1 (S1, N1)** — the N1 leak is gone: `rg 'docs/workflow/CONFIG.md'
  skills/init-workspace/` exits 1 (no match); the guard-plugin location rule is
  rehomed where the target app owns it (the scaffold's conventions/configuration
  documentation — the scaffold keeps shipping no CONFIG.md and gains none) or
  deleted when it carries no product value, per S1.
- **AC2 (S2)** — the runner owns the section digest: a new `unit-doc <slug>
  section-hash` op (crate) computes exactly the `## Acceptance criteria` section
  digest with `sectionText`'s semantics, its sibling suite covers the op
  red-first, and `skills/unit-lane/references/DESIGN.md`'s digest step cites the
  op; `rg 'unit-doc-phases\.mjs' skills/ unit-lane/` is empty.
- **AC3 (S3)** — no distributable prose cites a dev-tree path that resolves
  nowhere on a target: after the purge pass, the leak-pattern sweep (P3's check)
  reports 0 prose-leak findings outside its declared allowlist (internal:true
  skills, declared scaffold-contract pointers), and every replacement names a
  published owning surface (`runner <subcommand>` or npm package name).
- **AC4 (S4)** — no distributable prose carries a bare `#N` forge citation of
  this repo outside a fenced block; the owner-docs conversion gives each purged
  citation its owner doc, and the sweep's citation rule passes with 0 findings.
- **AC5 (S5)** — the forward check exists and passes today: a new leak-pattern
  check in the repo-authoring lint (`scripts/skill-lint.ts`) walks the
  distributable set, its suite covers the patterns red-first with the documented
  exceptions (internal:true skills, declared scaffold-contract pointers), and the
  whole lint passes at the unit's close.
- **AC6 (S6)** — the internal-changeset convention is materialized: the rule in
  `docs/workflow/PACKAGES.md`; `scripts/lint-changeset.ts` validates the marker
  shape when a changeset declares internal work (its sibling suite covers the
  accept/refuse cases red-first); the historical companion-row scan runs
  detection-only and its result is reported in Evidence; the unit's own changeset
  carries the marker and the lint accepts it.

## Impact

- Callers of what changes: the skills a pi session loads read the purged prose —
  the digest step's semantics must stay identical (the `ac-hash` values a review
  compares must not change meaning; the op exports the same digest the inline
  recipe computed).
- Consumers of what it delivers: every user of the distributable set —
  instructions that referenced this repo's tree become self-contained; the
  lint-changeset marker becomes a convention every internal changeset declares.
- Mentions that stop being true when it lands: the `_TEMPLATE` "created_by"
  placeholder text stays unchanged (owner: template owner doc); ROADMAP rows
  citing the fixed skills' shapes stay accurate; `docs/workflow/
  SKILL_CONTEXT_BUDGETS.json` ceilings re-pin to the purged prose's measured
  bytes.
- Ask before touching something live on the other side: none — the purge touches
  prose the owner classified row-by-row through the decisions ledger.

## Surfaces

- skills
- docs
- doc-cli
- crate
- pi-package
- budgets
- changeset-lint

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `runner unit-doc section-hash` (new op) | introduces the op in the unit-doc service (crate), red-first with its sibling suite | P1 |
| `scripts/skill-lint.ts` leak-pattern check | the check + documented exceptions (internal:true, scaffold-contract pointers), red-first | P3 |
| `scripts/lint-changeset.ts` internal-marker check | validates the marker shape when a changeset declares internal work, red-first | P4 |
| `docs/workflow/PACKAGES.md` | the changeset convention's owner text | P4 |
| historical CHANGELOG companion rows | detection-only scan, result reported in Evidence | P4 |
| `skills/**` + `packages/pi-agentic-workflow/prompts/` | the purge pass replacing project-particular prose | P2 |
| budgets (`runner skill-context`) | re-pinned to the purged prose's measured bytes | P2/P5 |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| standing requirements | all surfaces | the charter declares no `Standing requirements` list → one recorded `manual:` review obligation; each remaining row answered from the request alone or `n/a` |
| docs currency | every changed prose surface | the README/docs describing a changed surface updated in the same PR (charter; the docs step owns the sweep) |
| budget re-pin | every budgeted doc touched | `runner skill-context` re-pinned in `docs/workflow/SKILL_CONTEXT_BUDGETS.json` (the budgets merge class owns it) |
| English-only | all committed artifacts | IR9 — the purge keeps product prose English; the owner's Spanish decisions live in `decisions.md` as quoted requester words (S-quotes) |
| error states | the new op and both lint checks | fail-closed receipts naming the file:line (the crate's exit-code contract) |

## Retirements

- The inline `bun -e` digest recipe (N2, `skills/unit-lane/references/DESIGN.md`
  digest step) — replaced by the runner op; the recipe's only consumer is that
  step. Evidence at execution: `rg -n 'unit-doc-phases\.mjs' skills/` → 0 after
  P2 (the recipe's last consumer is the skill prose).
- The dead href line (N1, `skills/init-workspace/references/PERMISSIONS.md:105`)
  — the rule is rehomed to the target-appropriate layer or deleted per S1.
  Evidence at execution: `rg -n 'docs/workflow/CONFIG.md'
  skills/init-workspace/` → 0 after P2.
- The ~40 dev-tree citations and the 386 bare-`#N` citations are purged
  citations, not retirement rows — each line's replacement is a published owning
  surface or an owner-doc reference; the P3 sweep receipt is their census.
- A strictly additive surface: none — the unit removes/prose-rewrites and adds
  one crate op + two lint checks; `runner residual-classify --inventory --base
  <rev>` at the close reports the op and the two checks as the added surfaces
  with their states.

## Non-goals

- No crate change beyond the `unit-doc` service (the leak-pattern check lives in
  the repo-side lint, never in the crate — OQ5).
- No rewrite of the historical CHANGELOG (append-only; the scan is
  detection-only).
- No new standalone sweep script beyond skill-lint's check; no `single-repo-leaks`
  prose probing — the crate's probe keeps CLI stdout only (OQ5).
- No bilingual surface (IR9) — committed artifacts stay English-only.
- No backward-compat support (IR6): superseded prose is deleted in the change
  that supersedes it; no shim prose survives.
- No template changes: the scaffold ships no `CONFIG.md` and gains none (AC1).

## Risk tier

The unit's ceremony is proportional to risk, and the tier is **computed, never
chosen**: `runner ceremony tier classify` reads the change's paths and contents
and emits `passive | standard | high` (owner:
`skills/execute-phase/references/risk-tiers.md`, block `risk-tier-verdict@1`).

- **Tier** — standard · **Task Size** — large (understood; contained; resumable
  from diff) — verdict recorded 2026-12-25:
  `runner ceremony tier classify --paths skills,scripts,packages/agentic-workflow,packages/pi-agentic-workflow,prompts,docs/workflow/PACKAGES.md` →
  tier `standard` (4 paths carry executable content; contained), signals `[]`.
- **Named high-risk item** — none — not a high-tier unit.

## Future

none

## Future cost

| Rule | Who it binds |
|---|---|
| distributable prose never carries a bare `#N`, a dev-tree path (`packages/*/src`, `packages/*/test`, `scripts/*`), or a relative href escaping the product; the repo-authoring lint's leak-pattern check fails closed | every future unit touching `skills/` or the pi package's `prompts/` |
| internal improvements carry a changeset whose body states the nil user outcome with the machine-validatable marker; `lint-changeset.ts` validates its shape | every future internal-improvement changeset |
| the ac-hash digest semantics have one owner (the `unit-doc section-hash` op); a skill never re-states the digest recipe in prose | every unit-doc author computing a digest |

## Applicable tests

`bun test tests/skill-lint.test.ts` (leak-pattern cases), `bun test
tests/lint-changeset.test.ts` (marker cases), `bun test
packages/agentic-workflow/test/unit-doc.test.mjs` (the op), then the project
deterministic gate.

## Known pre-existing issues

- Engram `session-ambiguity` degradation (probe 2026-12-25: 2 ambiguous active
  runtime sessions, 20 sync-space findings) — `does-not-affect` this unit; it
  only degrades memory recall bookkeeping.
- The `#717` census vocabulary
  (`docs/fix/717-audit-single-repo-leaks/census.md`) classifies CLI stdout leak
  classes — `does-not-affect` this unit's prose patterns; S5's check adds
  independent prose-pattern rules, not census classes.

## Tasks

- P1 — Cut the unit doc and ledgers; land the runner op red-first: the op's
  suite cases alone observed red, then `unit-doc <slug> section-hash` in the
  unit-doc service computing the `## Acceptance criteria` section digest with
  `sectionText` semantics; register the roadmap row (fixes table, `planned`);
  changeset with the internal marker (validator: `bun test
  packages/agentic-workflow/test/unit-doc.test.mjs` exits 0 covering the op;
  `bun packages/agentic-workflow/bin/agentic-workflow.ts unit-doc
  1023-product-proj-purge section-hash` prints the SPEC's `## Acceptance
  criteria` digest, byte-equal to the retired inline recipe's value)
  (Implements: S2)
  - Relevant files: packages/agentic-workflow/src/runner/ceremony/unit.ts,
    packages/agentic-workflow/test/unit-doc.test.mjs,
    .changeset/product-proj-purge.md, docs/ROADMAP.md,
    docs/fix/1023-product-proj-purge/SPEC.md
- P2 — The purge pass over the distributable set (33 distributable skills +
  pi-package prompts): the N1 href is removed with its rule rehomed to the
  target-appropriate layer per S1, the N2 recipe line is replaced by the op
  citation, each N3 dev-tree path is replaced by its published owning surface,
  each N4 bare `#N` citation becomes an owner-doc citation, internal:true skills
  stay untouched, and the budgets the pass touched are re-pinned (validator:
  `rg -c 'docs/workflow/CONFIG.md' skills/init-workspace/` prints 0, `rg -c
  'unit-doc-phases' skills/unit-lane/` prints 0, and P3's sweep exits 0 with 0
  findings outside the declared allowlist)
  (Implements: S1, S1a, S3, S4)
  - Relevant files: skills/unit-lane/references/DESIGN.md,
    skills/init-workspace/references/PERMISSIONS.md,
    packages/pi-agentic-workflow/prompts/,
    docs/workflow/SKILL_CONTEXT_BUDGETS.json
- P3 — The leak-pattern check red-first in the repo-authoring lint: suite cases
  land alone observed red (a synthetic leak per pattern), then the check in
  `scripts/skill-lint.ts` walking the distributable set with the documented
  exceptions, then the CHECKS.md doc row (validator: `bun test
  tests/skill-lint.test.ts` exits 0 after green; red run observed before the
  implementation commit)
  (Implements: S1a, S5)
  - Relevant files: scripts/skill-lint.ts, tests/skill-lint.test.ts,
    skills/skill-lint/references/CHECKS.md
- P4 — Changeset-policy materialization red-first: the convention paragraph in
  `docs/workflow/PACKAGES.md`; `tests/lint-changeset.test.ts` cases land alone
  observed red (a marker-less internal changeset is refused, a bad shape is
  refused, a well-formed one passes), then the check in `scripts/lint-changeset.ts`;
  historical companion-row scan detection-only, result in Evidence (validator:
  `bun test tests/lint-changeset.test.ts` exits 0; the lint accepts the unit's
  own changeset)
  (Implements: S6)
  - Relevant files: docs/workflow/PACKAGES.md, scripts/lint-changeset.ts,
    tests/lint-changeset.test.ts, .changeset/product-proj-purge.md
- P5 — Verification close: re-run the op on the final AC bytes → `ac-hash:`
  frontmatter; evidence rows per AC; progress log; budgets re-pin final; gate
  PASS; residual-classify inventory at close (validator: `bun
  scripts/local-gate.ts` exit 0)
  (Implements: S1, S2, S3, S4, S5, S6)

## Triaged steps

> Paste the `## Triaged steps` block from `runner unit-route --triage <slug>`
> here verbatim. This block is the machine's authoritative step list; the lane
> never re-derives or reorders it (owner: `skills/unit-lane/SKILL.md` §Turn
> contract).

```text
TRIAGE — 1023-product-proj-purge (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/1023-product-proj-purge
relay-seam: ask (relay.seam; absent = relays) — the question stays open
relay-next: create .agentic-workflow/relays/1023-product-proj-purge/ (charter → docs/fix/1023-product-proj-purge/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 1023-product-proj-purge P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/1023-product-proj-purge/status.md then agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/1023-product-proj-purge", leg: "1") as the final action · legs: 6 = 5 phases + 1 coherence review · final duty (coherence-review leg): push the branch, open the PR with `Closes #<issue>` and the unit doc as verification record, post the `/review-change` receipt at the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, and run `runner relay check 1023-product-proj-purge` to PASS before writing `State: Complete`
```

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| OB1 | SPEC S2/OQ2 | the section digest a review compares has one owner and unchanged semantics | P1 | P1 | runner unit-doc service | `unit-doc 1023-product-proj-purge section-hash` equals the retired recipe's digest (E4, E12) | E-line with both digests | verified |
| OB2 | SPEC S1/OQ1 | no project-particular path survives in distributable prose | P2 | P2 | lane | `rg 'docs/workflow/CONFIG.md' skills/init-workspace/` empty (E11) | P2 sweep receipt | verified |
| OB3 | SPEC S3/OQ3 | every dev-tree citation replaced by its published owning surface; allowlist declared | P2 | P2 | lane | the P3 sweep reports 0 findings outside the allowlist (E13) | P3 sweep receipt | verified |
| OB4 | SPEC S4/OQ4 | no bare `#N` forge citation outside fences in distributable prose | P2 | P2 | lane | the P3 sweep's citation rule passes (E14) | P3 sweep receipt | verified |
| OB5 | SPEC S5/OQ5 | the forward check exists, passes today, exceptions documented | P3 | P3 | repo-authoring lint | `bun test tests/skill-lint.test.ts` exits 0 (E15) | E-line | verified |
| OB6 | SPEC S6/OQ6 | internal changesets declare the nil-outcome marker; shape machine-validated | P4 | P4 | lint-changeset | `bun test tests/lint-changeset.test.ts` exits 0; the unit's own changeset accepted (E16) | E-line | verified |
| OB7 | charter (budgets) | every budgeted doc touched re-pins within its ceiling | P2/P5 | P2, P5 | lane docs step | `runner skill-context --routes` within ceilings (E6, E17) | E-line | verified |

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed
yet. A folded row leaves this table and becomes a `## Log` line. Rows are
appended by `review-change` and `triage-issue` — the writers the
`review-findings` truth class of the ownership map declares.

```text
findings-table@1
column | shape | what it holds
id | F<n> | the stable finding id a fold and a log line cite
target | S<n> · <file>:<line> | the requirement or the location the finding names
axis | <axis> | the review axis that found it
severity | BLOCKER \| CRITICAL \| WARNING \| SUGGESTION | the published ladder
impact | blocking \| docs-only \| report-only | whether the finding affects behaviour, only documents, or nothing that blocks
class | product \| plan \| source \| environment \| runtime \| workflow | the owner that repairs it
route | fold \| replan-in-unit \| decision-required \| product owner — … \| <free prose> | where the row goes
```

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|
| F3 | review-change axes — design/a11y/brand/seo skipped: no UI or web surface in the diff (CLI/library/docs project) | coverage | SUGGESTION | report-only | workflow | ignore |

## Log

Append-only. `L1` is the issue text verbatim; every later line carries one kind
token from the closed set in `log-kind@1` below.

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

- **L1** — 2026-12-25, the issue, verbatim (forge-read envelope 2026-12-25,
  transport `gh-rest`, 2 fields, 0 excluded):
  > Producto vs proyecto: purgar referencias internas del repo en skills
  > distribuibles y policy de changesets no-user-facing — per the issue body's
  > four verified findings (F1..F2/N1–N4), the changeset section and the Plan;
  > full text in the forge (too long to inline verbatim; the envelope above is
  > the L1 evidence).

- **D1** — 2026-12-25, owner answers OQ1–OQ6 (authority: the owner's interview
  replies; full rows in `decisions.md`): no project-particular distribution
  (delete-or-rehome; prose convertible to code is converted); N2=new-op; N3=
  purge-allowlist; N4=owner-docs; check=skill-lint-ext; changeset policy=
  internal changesets with nil-user-outcome narration (rule + marker shape +
  detection-only scan).
- **E1** — 2026-12-25, `agentic-workflow memory probe` · exit 0 · `Degraded:
  session-ambiguity — record this in Evidence, keep working` (2 ambiguous active
  runtime sessions, 20 sync-space findings).
- **E2** — 2026-12-25, `agentic-workflow unit-route --triage
  1023-product-proj-purge` · exit 0 · the TRIAGE block pasted verbatim under
  `## Triaged steps`.
- **G1** — 2026-12-25, `unit-doc 1023-product-proj-purge validate` · exit 0 ·
  `violations: []`; `phase-lint docs/fix/1023-product-proj-purge/SPEC.md` ·
  verdict PASS · fingerprint `8d81667b26e0fb435941b2122257d32e8d390028e488a7a83cc842bd74d07ac2` at HEAD `ee1e4bd7b` (pre-commit doc cut; the sha pins the validated bytes
  of the working tree).
- **P1** — 2026-12-25, unit doc cut (SPEC, decisions, pre-spec, roadmap row
  `planned`, provenance stamp + `created_by`, ac-hash frozen at
  `d6e2eb1a80d6de9505575a6df257129d081c568784ead27488e5e1c18305a280`) · commit
  `8aaf11e56` · next: P1's code half — `unit-doc section-hash` op red-first.
- **E3** — 2026-12-25, `unit-doc-section-hash.test.ts` red commit `49f4cb5d8` ·
  exit 1 · 0 pass / 5 fail, every case on `EDIT REFUSAL — Unknown unit-doc
  operation: section-hash` (the suite landed alone, the op absent).
- **E4** — 2026-12-25, `bun packages/agentic-workflow/bin/agentic-workflow.ts
  unit-doc 1023-product-proj-purge section-hash` · exit 0 ·
  `867c21514d65728a95d8af98cc2087e74ad7153f4c2195a6d0eac85dcac08e88`; the
  retired inline recipe (`sectionText(SPEC, "Acceptance criteria")` hashed with
  sha256) prints the same 64-hex digest byte-equal; op commit `b2c8cae0e`;
  `bun test packages/agentic-workflow/test/unit-doc-section-hash.test.ts` ·
  exit 0 · 5 pass / 0 fail; `bun check -p tsconfig.json` · exit 0 · no type
  errors in 452 files; `bun run test` (crate) · exit 0 · 213 suites PASS.
- **P2** — 2026-12-25, P1's code half landed: the suite landed alone red
  (`49f4cb5d8`), then the `section-hash` service (`UnitDoc.sectionHash`) + CLI
  op + help registry entry (`b2c8cae0e`); the recorded `ac-hash` never
  re-derived (the doc-cut leg froze a digest of no state the section ever
  carried — `scaffold-contract authoring` reported `acceptance-hash` STALE,
  declared `d6e2eb1a…` against computed `867c2151…`), so P1 re-pins it to the
  op's digest per DESIGN.md's plan-repair rule; the unit's changeset
  `.changeset/product-proj-purge.md` carries the internal marker; roadmap row
  present. Next: P2's purge pass.

- **E5** — 2026-12-25, the purge census over the distributable set (skills/**
  minus the seven `metadata.internal: true` skills + the pi package's
  `prompts/*.md`; fenced blocks excluded): before at `1e03853e4` N3 40 / N4 369
  across 69 files → after 0 / 0 across 0 files; `rg -c
  'docs/workflow/CONFIG.md' skills/init-workspace/` exit 1 (no match) and
  `rg -c 'unit-doc-phases' skills/unit-lane/` exit 1 (no match).
- **E6** — 2026-12-25, the P2 verification set at this head: `bun
  scripts/skill-lint.ts` exit 0 · `verdict: PASS` · 0 findings; `runner
  skill-context` exit 0 · `PASS context budgets: 40 skills`; `--routes` exit 0
  · `PASS route budgets: 15 routes`; `--documents` exit 0 · `PASS context
  documents: 9 budgeted documents`; `bun scripts/run-root-suite.ts` exit 1
  with only `tests/bench-aot.test.ts` red (the compiled binary is absent in a
  fresh worktree — environmental, pre-existing); `bun run --cwd
  packages/agentic-workflow test` exit 0; `bun run --cwd
  packages/pi-agentic-workflow test` exit 0; `bun run --cwd
  packages/agentic-workflow-schema test` exit 0 (1283 pass); `runner
  docs-generate --check` exit 0 · `verdict: PASS`; `bun scripts/invocation-drift.ts`
  exit 0 · PASS; `runner restatement-sweep` exit 0 · 0 findings; `runner
  unit-doc 1023-product-proj-purge validate` exit 0 · `violations: []`.
- **P3** — 2026-12-25, P2 landed: N1 (`skills/init-workspace/references/PERMISSIONS.md`
  now names `@gtrabanco/pi-agentic-workflow`'s README, no repo href), N2
  (`skills/unit-lane/references/DESIGN.md`'s digest step cites `runner unit-doc
  <slug> section-hash`), N3 (44 dev-tree citations → `runner <subcommand>` /
  npm name / owner doc), N4 (369 bare `#N` → owner-doc citations; fenced
  blocks untouched), budgets re-pinned to `ceil(measured x 1.10)`, the pi
  projection manifest hash rebound via `reboundContentHashes`, and the prose
  pins / GATE_INVENTORY heading the purge invalidated re-pointed to the new
  citation form. Commits `5385eee03`, `c157bce44`, `4d19640ed`, `a4f5b9058`,
  `780ba17c6`, `ab61e942f`. Next: P3's leak-pattern check red-first.
- **E7** — 2026-12-25, `bun test tests/skill-lint.test.ts` at the red commit
  `231f8923f` (the suite cases alone, before the check): exit 1 · 30 pass / 3
  fail — every SL-10 flagging case failing with the check absent, the three
  admit cases passing vacuously; at the green commit `740d1cb67` exit 0 · 33
  pass / 0 fail, and `bun scripts/skill-lint.ts` exit 0 · `verdict: PASS` ·
  `0 finding(s)` over `134 file(s) · 10 check(s)`.
- **P4** — 2026-12-25, P3 landed: the suite cases (`231f8923f`), the check-count
  pin (`3e670cacc`, suite-only so the case rule stays green), then the SL-10
  check in `scripts/skill-lint.ts` (`740d1cb67`) — the distributable set (every
  shipped skill without `metadata.internal: true` + the pi package's prompts) is
  walked for a bare forge citation, a dev-tree path or a repo-escaping href,
  with the fenced block, the internal skill, the product-surface citation and
  the declared exemption shapes admitting; `skills/skill-lint/references/CHECKS.md`
  gains the SL-10 row and the ten-check scope. The sweep's own findings purged
  the eight citations P2's census missed (`skills/runner-contract/{SKILL.md,
  references/RUNNER.md}`'s `scripts/normative-drift.test.mjs`, POLICY.md's
  normative-drift row, SNAPSHOT.md's two `scripts/*.test.mjs`, CLASSIFY.md's
  `scripts/vocabulary-parity.test.mjs`, TURN_CONTRACT.md's `scripts/` citation,
  and batch-scheduler/references/PLAN.md's `../../../docs/workflow/CONFIG.md`
  href) — each replaced by the published owning surface per S3, none of the
  named dev-tree files existing on this tree. `bun scripts/skill-lint.ts` exit
  0 · PASS; `bun scripts/red-first.ts` exit 0 · 0 findings / PASS. Next: P4's
  changeset-policy materialization.
- **E8** — 2026-12-25, the crate suite's `promise-coherence` leg at the P2 head
  (pre-existing at `57a657008`): `verdict BLOCKED: formula-mismatch`, 15
  underived ceilings — P2's budget re-pin wrote `<value> = ceil(<basis> x 1.10)`
  (the shape the coherence check reads is `ceil(<basis> x 1.10) = <value>`),
  and four ceilings were float-rounded (`6953`/`6667`/`3532` vs exact
  `6952`/`6666`/`3531`). Repaired to the manifest's own exact arithmetic at
  `a6a2420ef`; `runner promise-coherence` exit 0 · `verdict PASS` · 67 claims
  checked; `bun test packages/agentic-workflow/test/promise-coherence.test.ts`
  exit 0 · 47 pass / 0 fail; the full crate suite exit 0.
- **E9** — 2026-12-25, the internal-changeset marker suite landed alone observed
  red at `4d8dd1c6c`: `bun test tests/lint-changeset.test.ts` exit 1 · 19 pass
  / 2 fail — both refuse cases (a bare `doc-provenance: internal` marker, an
  internal marker whose phrase claims a user outcome) failing with the check
  absent, the two accept cases passing vacuously; at the green commit
  `8165b54ae` exit 0 · 21 pass / 0 fail. `bun scripts/lint-changeset.ts` over
  the `.changeset/` directory exit 0 · 121 files ok; `bun scripts/lint-changeset.ts
  .changeset/product-proj-purge.md` exit 0 · `ok product-proj-purge.md` (the
  unit's own changeset carries `doc-provenance: internal — no user-facing
  outcome …` and stays accepted); `bun scripts/red-first.ts` exit 0 · 49 pairs ·
  0 findings / PASS; `bun build scripts/lint-changeset.ts --target=bun` exit 0
  (no tsconfig covers `scripts/`, so the bun parse is the syntax check).
- **E10** — 2026-12-25, the detection-only historical companion-row scan over
  `CHANGELOG.md` (CHANGELOG is append-only; nothing rewritten, no new script —
  a one-off read only): rows matching the companion shape
  `| <version> | <date> | <type> | <what changed> |` = 667, of which
  `internal`-mention rows = 24 and `doc-provenance: internal` marked rows = 0
  (the marker predates no historical row — the convention is forward-only).
  Detection-only as OQ6 ordered; no historical row carries the marker and none
  is rewritten.
- **P5** — 2026-12-25, P4 landed: the convention paragraph in
  `docs/workflow/PACKAGES.md` ("Internal changesets declare the nil user
  outcome", the `doc-provenance: internal — no user-facing outcome …` marker
  line, the shape-only validation, the no-heuristic-classification rule) with
  the document budget re-pinned by the manifest's own arithmetic
  `ceil(122 x 1.10) = 135` lines and `ceil(2739 x 1.10) = 3013` est; the
  `internalMarkerError` shape check in `scripts/lint-changeset.ts` behind the
  red-first suite (`4d8dd1c6c` red → `8165b54ae` green); the detection-only
  historical scan recorded in E10. Commits `4d8dd1c6c`, `8165b54ae`,
  `b918c5e08`. Checks: `bun packages/agentic-workflow/bin/agentic-workflow.ts
  skill-context --documents` exit 0 · `PASS context documents: 9 budgeted
  documents`; `runner promise-coherence` exit 0 · `verdict PASS` · 67 claims;
  `bun test tests/guide-split.test.ts` 17 pass / 0 fail; `runner docs-generate
  --check` exit 0 · PASS; `bun scripts/skill-lint.ts` exit 0 · `verdict: PASS`.
  Next: P5's verification close (ac-hash re-run, evidence rows, gate PASS,
  residual-classify inventory).
- **E11 (AC1)** — 2026-12-25, `rg -c 'docs/workflow/CONFIG.md'
  skills/init-workspace/` · exit 1 · no match (the N1 dead href is gone); the
  guard-plugin rule is rehomed to the npm package's README, the scaffold ships
  no CONFIG.md and gained none.
- **E12 (AC2)** — 2026-12-25, `bun packages/agentic-workflow/bin/agentic-workflow.ts
  unit-doc 1023-product-proj-purge section-hash` · exit 0 ·
  `867c21514d65728a95d8af98cc2087e74ad7153f4c2195a6d0eac85dcac08e88` (the retired
  recipe's digest byte-equal, E4); `rg -c 'unit-doc-phases' skills/` · exit 1
  · no match; `bun test packages/agentic-workflow/test/unit-doc-section-hash.test.ts`
  · exit 0 · 5 pass / 0 fail (red at `49f4cb5d8`, green at `b2c8cae0e`).
- **E13 (AC3)** — 2026-12-25, `bun scripts/skill-lint.ts --json` · exit 0 ·
  `verdict: PASS`, 0 findings over 134 files · 10 checks — the distributable set
  walks clean of dev-tree paths outside the declared allowlist; the purge
  census E5 shows N3 40 → 0 and each replacement names a published surface
  (`runner <subcommand>` / npm name / owner doc).
- **E14 (AC4)** — 2026-12-25, the same sweep · exit 0 · 0 findings: no bare
  `#N` forge citation outside a fence in distributable prose (N4 369 → 0 per
  E5), the owner-doc conversion gave each purged citation its owner doc.
- **E15 (AC5)** — 2026-12-25, `bun test tests/skill-lint.test.ts` · exit 0 ·
  33 pass / 0 fail (SL-10 cases red at `231f8923f`, green at `740d1cb67`);
  `bun scripts/skill-lint.ts` exit 0 · `verdict: PASS` · 0 findings; the whole
  lint passes at the unit's close.
- **E16 (AC6)** — 2026-12-25, `bun test tests/lint-changeset.test.ts` · exit 0
  · 21 pass / 0 fail (red at `4d8dd1c6c`, green at `8165b54ae`);
  `bun scripts/lint-changeset.ts .changeset/product-proj-purge.md` exit 0 ·
  `ok product-proj-purge.md` (the unit's own changeset carries the marker and
  stays accepted); the detection-only historical scan is E10.
- **E17 (AC5/AC6, regression)** — 2026-12-25, `bun scripts/local-gate.ts --jobs
  4 --no-bail` · exit 1 with a single red — `tests/bench-aot.test.ts`,
  environmental: `bench-aot: the compiled binary is absent at
  packages/agentic-workflow/dist-compile/agentic-workflow` (a fresh worktree
  has no `dist-compile`); `--only crate-build,crate-suite-bun,pi-compat-guard`
  · exit 0 (the three dependent steps the red skipped); `bun run test` in
  `packages/pi-agentic-workflow` · exit 0 · 1421 pass / 0 fail; `bun
  scripts/red-first.ts` exit 0 · 49 pairs · 0 findings; `bun scripts/invocation-drift.ts`
  exit 0; `runner docs-generate --check` exit 0; `bun test tests/guide-split.test.ts`
  17 pass / 0 fail; `runner skill-context` PASS (40 skills), `--routes` PASS
  (15 routes), `--documents` PASS (9 documents).
- **E18 (P5, residual inventory)** — 2026-12-25, `bun
  packages/agentic-workflow/bin/agentic-workflow.ts residual-classify
  --inventory --base ee1e4bd7b` · exit 0 · rows: `sectionHash`,
  `SectionHashReceipt`, `DEFAULT_HASH_SECTION`, `internalMarkerError` `used`
  (`live-consumer`), and `packages/agentic-workflow/test/unit-doc-section-hash.test.ts`
  `andamio` once the unit's `residual-promise@1` block names it in
  `decisions.md` (before the block: `orphan` / `no-plan-claim` — it is P1's
  red-first corpus, exercised through `UnitDoc.sectionHash`).
- **P6** — 2026-12-25, P5 landed: the projection manifest's
  `runner-invocation-not-shipped` hash re-pinned for the P3 prose rewrite
  (`c59aa910…` → `9f5a811b…`, computed by `reboundContentHashes` from the
  bundle's own refusal digest) — `bun run bundle:skills` exit 0 · `bundled 33
  skills (120 files)`; `ac-hash:` unchanged (`867c2151…` re-computed against
  the final AC bytes, `unit-doc validate` `violations: []`); the residual
  inventory E18 recorded; `decisions.md` gains the `residual-promise@1` block.
  Next: coherence review (push, PR with `Closes #1023`, the `/review-change`
  receipt at the PR head, `runner relay check` PASS).
- **R1** — 2026-12-26, coherence review (relay leg 6, fresh context) · HEAD 6865c680169e, cycle 1, verdict: FAIL · review-change default route, freeze `git rev-parse HEAD` = `6865c680169ed55fa1b951262d28359ea190127a`, scope = branch diff vs main (104 files; reviewed head 2 commits past the last unit commit — the two relay record commits `c0d9bc61a`/`7661d0d4c` carry no product byte change). Cycle: 1 (no prior REVIEW-RAN marks, findings table empty before this review). Structural preconditions: workspace clean at the frozen head except `.pi/.telemetry/sessions.jsonl` (toolstate, harness-owned, never reviewed); `gate-receipt verify` exit 0 current · pass (21 steps — the review re-ran the producer after leg 5's environmental bench-aot red was repaired by building the AOT binary in this fresh worktree; `version-parity-content` and `root-suite` both green at head). Gate citation `review-citation@1` verdict pass — 17 rows: 14 receipt-backed classes pass with the manifest digest, 3 prose-only declarations (ask-dont-infer, documentation-currency, test-justification, tests-never-weakened per the inventory's carrier assignment). Frozen acceptance: `ac-hash` recomputed at the reviewed head = `867c2151…` exact match with the frontmatter; AC coverage table below (AC1–AC6 all met, observed by review-verify re-running every AC command at the head — exit codes recorded in the pass's own report). Self-supervising-diff: 15 typed findings emitted (`git diff ee1e4bd7b..6865c6801` touches GATE_INVENTORY.md + 6 review-pack skill surfaces + 8 references) — each verified against its diff hunks: every touched line is an N3/N4 citation conversion (bare `#N` → owner doc, dev-tree path → published surface) with zero law/vocabulary/validator content on any changed line; dispositions per the 1042-R1 precedent (read-benign, owner decides the yardstick move — here no judged token moved). Topology receipt degraded (risk-tier block unparsable) → mode isolated, per-axis sessions; resolve-passes floor → all passes inline+isolated, recorded. Axes run: code (findings 2), security (1), verify (0), perf (0); skipped design/a11y/brand/seo — no UI or web surface (coverage row F3). Findings verified in review context then classified: F1 + F2 confirmed fix-now (fold), C1/C3/C5 refuted against head bytes (counter-evidence in the session report), C6 SUGGESTION report-only, C7 premature micro-opt ignored, F3 coverage report-note. Debt transform: none debt-shaped. Decision per the two-cycle route: coherence corrections leg folds F1+F2, then a cycle-2 review at the changed HEAD (attempt 2 of 3).
- **V1** — 2026-12-26, signs F1: recheck in review context against head bytes — `sed -n '80,120p' scripts/skill-lint.ts` reads `isExemptLine`\/`LEAK_EXEMPT` beside `REPO_ESCAPING_HREF = /\]\((?:\.[.]\/){3,}/g`; the floor miss confirmed by (a) arithmetic — from `skills/<name>/references/` two `../` land on `skills/`' parent, dead on any target install; from a `SKILL.md` two `../` reach the repo root; (b) a live unflagged citation (pre-existing bytes, so S10-clean grounding for the check's completeness, not a prose violation): `skills/init-workspace/SKILL.md:408` → `](../../template/docs/workflow/WORKFLOW_CONVENTIONS.md)` resolves only inside this repository. The second pass probe (`performance-patterns/SKILL.md:26`) refuted — that skill is `metadata.internal: true`, out of scope. CONFIRMED.
- **V2** — 2026-12-26, signs F2: recheck in review context — `git show ee1e4bd7b:packages/agentic-workflow/bin/agentic-workflow.ts | rg -c 'candidates = \\[join\\(unitDir'` → 2 at base, 3 at head; the three blocks byte-identical (`:2011-2014` validate, `:2050-2053` section-hash — this diff, `:2066-2069` provenance). CONFIRMED.
- **V3** — 2026-12-26, refutes the code pass's C1 (op arity): reproducer `unit-doc 1023-product-proj-purge section-hash "Acceptance criteria" JUNK1 JUNK2` prints the default digest, exit 0 — extras silently ignored, the exact contract the sibling `validate` op already holds (same excess-arg call exits 0); a mangled section name fails closed (`section-hash Accept` → exit 2; `sectionText` matches exact headings only, prefix name → null → refusal). Mis-run output contract intact. REFUTED.
- **V4** — 2026-12-26, refutes the code pass's C3 (SectionHashReceipt unconsumed): `residual-classify --inventory --base ee1e4bd7b` classifies it `used / live-consumer`; the type ships through the published `dist/edit/UnitDoc.d.ts` (`export interface SectionHashReceipt`, `sectionHash(): SectionHashReceipt`) — a declared contract surface, not a dead symbol. REFUTED.
- **V5** — 2026-12-26, refutes the code pass's C5 (owner citation missing on the marker literals): direct read `scripts/lint-changeset.ts:35-37` — the constant already names `docs/workflow/PACKAGES.md` as the convention's owner verbatim. REFUTED.
- **V6** — 2026-12-26, classifies the security pass's C6 (whole-line exemption lets a mixed line evade SL-10): behavior read-confirmed (`isExemptLine` tests the whole line, an exempt token anywhere on it skips all patterns for that line), classified SUGGESTION / report-only — precision refinement of a brand-new check whose exempt shapes are reviewed, not a correctness defect on this unit's deliverable; routes to the owner's next pass over SL-10, never folded from a coherence review. Report-only.
- **V7** — 2026-12-26, classifies the perf pass's C7 (memoize `isInternalSkill` per skill dir): report-only / premature — the check is a one-shot gate walk over 134 files measured trivial (skill-lint PASS in ~2s in-gate); no measured regression exists. Ignored per the ladder's premature-opt rule.
- **F1** — 2026-12-26, folded · fold 57d03f0b6 in `scripts/skill-lint.ts` — the SL-10 escape check now resolves each relative href against the file's own depth below `skills/` (`skillDepth` + `escapingHrefs`); the sweep's first run named five pre-existing leaks (init-workspace's SKILL.md ×3, unit-lane's SKILL.md, orchestration-envelope's SKILL.md) each converted to a plain doc/package citation; the red-first cases landed alone at `60ed8a092` (corrected to the true depth contract at `546352e03`) and the suite reads 34 pass / 0 fail; `bun scripts/skill-lint.ts` exit 0 · `verdict: PASS` · 0 findings over 134 files; `bun scripts/red-first.ts` PASS (49 pairs · 0 findings).
- **F2** — 2026-12-26, folded · fold cef6f4f17 in `packages/agentic-workflow/bin/agentic-workflow.ts` — one `resolveUnitDoc()` helper now owns the two-home candidate list and the refusal for `validate`, `section-hash` and `provenance` (2 copies at base → 1 helper, 3 call sites); `bun check -p tsconfig.json` exit 0 · 452 files · typecheck clean; crate suite green (unit-doc/section-hash suites 5/0 and 12/0).

- **R2** — 2026-12-26, coherence review cycle 2 (relay leg 8, fresh context), **delta mode** · reviewed head `6a9da88f317582e5616fa6d3076dfa665f579bfa` · verdict: **PASS** · scope: the fold diff (F1/F2) plus the obligation-ledger close, delta-mode bandwidth confirmed (changed code files 5 — within the ≤15 ceiling; changed lines 74 — within the ≤200 ceiling; human summing `git diff --numstat 546352e03..cef6f4f17` plus the ledger close `6a9da88f3`). Structural preconditions: workspace clean at the reviewed head except `.pi/.telemetry/sessions.jsonl` (harness toolstate, never reviewed); `gate-receipt verify` exit 0 · `current` · `pass` (21 steps, produced at `6a9da88f3`); **frozen acceptance** ac-hash recomputed via `unit-doc 1023-product-proj-purge section-hash` = `867c2151…`, exact match with the frontmatter. **F1 re-verified at its cited location** (`scripts/skill-lint.ts:123-146` — `skillDepth` / `escapingHrefs` / `escapeHops` present, the fixed floor gone) by an independent scratch probe: a two-level href from a `SKILL.md` flags (budget 1), a two-level href from `references/` stays clean (budget 2), a three-level href from `references/` flags — four independent SL-10 findings emitted over the fixture (forge citation, dev-tree path, both escaping hrefs), verdict FAIL. **F2 re-verified** (`packages/agentic-workflow/bin/agentic-workflow.ts` — one `resolveUnitDoc()` at :1960, three call sites :2024/:2058/:2071; no duplicated candidate list). **Obligation ledger closed** `6a9da88f3`: OB1–OB7 set `verified` against their re-run validators (`unit-lineage` `LINEAGE OK — lane-era · obligations closed (7)`; `relay obligations` PASS · open 0; the seven validators re-ran green — section-hash `867c2151…`, `rg CONFIG.md` exit 1, skill-lint PASS 0 findings, 34/0 + 21/0 suites, the unit's own changeset `ok`). AC spot-re-run at head: AC1 `rg 'docs/workflow/CONFIG.md' skills/init-workspace/` exit 1; AC2 `rg 'unit-doc-phases\.mjs' skills/` exit 1, section-hash 5/0; AC3/AC4 `skill-lint.ts` PASS · 0 findings; AC5 `skill-lint.test.ts` 34/0; AC6 `lint-changeset.test.ts` 21/0 and the unit changeset accepted; OB7 `skill-context` PASS (40 skills), `--routes` PASS (15 routes), `--documents` PASS (9 docs); `unit-doc validate` `violations: []`; phase-lint PASS 6/6 fingerprint `8d81667b…` unchanged; `docs-generate --check` PASS; `invocation-drift` PASS; `restatement-sweep` PASS · 0 findings; `red-first` PASS (49 pairs · 0 findings); `corpus-delta-check.test.ts` 43/0. Self-supervising-diff: 15 typed findings over the branch diff (review-pack yardsticks touched by N3/N4 citation conversion), dispositions as recorded in **R1** (read-benign, no judged token moved; the owner decides the yardstick move). **New fix-now rows: 0** — F1/F2 closed at their folds, the F3 coverage note carried report-only (`ignore`); the cycle-1 refutations C1/C3/C5 and the C6/C7 report notes carried forward. Decision: **REVIEW-PASS** — the table is clean and the sha-bound receipt follows at the PR. (One correction this leg: the obligation ledger was still `planned`, so `unit-lineage`/`relay obligations` refused; closed in `6a9da88f3` with no ac-hash drift.)
- **E19** — 2026-12-26, dimension-regression receipt (delivery close): `runner dimension-regression --base origin/main` at the merged head `26ae4cd86` · `dimension-regression@1` / `base | 8a63bb3 · 22 dimensions` / `head | 22 dimensions · changed review surfaces 12` / `verdict | refused` with `missing-reverification-evidence` — first run refused because no unit doc recorded a run yet; this line is that receipt (the push range touches 12 review surfaces — the review-pack and audit-dimension prose the N3/N4 citation conversion edited: `docs/workflow/GATE_INVENTORY.md`, `skills/product-audit/references/AUDIT_DIMENSIONS.md`, `skills/review-change/**` ×6, `skills/review-code/SKILL.md`, `skills/review-implementation/**` ×3). No dimension was dropped or added: the dimension set is 22 on both sides, and every edited line is a citation conversion (no judged token, ladder or grammar moved — the same disposition R1 recorded). The pre-push hook's gate reads the committed tree, so this entry is committed before the next push.

## Next

Review **cycle 2 PASS** (R2, delta, reviewed head `6a9da88f3`, gate `current` · pass). Delivery
close: push the branch, open the PR with `Closes #1023` and the unit doc as the
verification record, post the sha-bound receipt at the PR head
(`runner review-receipt emit --pr <N> --head "$(git rev-parse HEAD)" --scope-base
main`), record `Review: receipt current at <40-hex> · pr <url>` in the relay
baton, run `runner relay check 1023-product-proj-purge` to PASS, then `State:
Complete`.

## References

- Issue [#1023](https://github.com/gtrabanco/agentic-workflow/issues/1023) — the
  tracker and the work registry.
- Memory obs 3133 (`product-project-separation-leaks`) — the 2026-12-16 decision
  record.
- `docs/fix/717-audit-single-repo-leaks/census.md` — the CLI-leak census this
  unit's prose check complements.
- Pre-spec: `docs/pre-spec/2026-12-25-fix-1023-product-proj-purge.md`.

## Branch

`fix/1023-product-proj-purge`

## Depends on

Empty — independent.

## Regression scope

| Scenario | Verified by |
|---|---|
| The digest semantics a review compares do not change — the op's digest equals the retired inline recipe's | P1's byte-equal validator + the op's suite |
| The four 2026-12-16 fixed skills stay clean (no `docs/research/` citation) | P2's re-sweep re-verifies the F1 set |
| Every budgeted doc stays within its declared ceiling | `runner skill-context --routes` at P5 |
| The whole lint passes at close | P5's gate |
| The unit's own changeset stays lint-clean | P4's validator |
