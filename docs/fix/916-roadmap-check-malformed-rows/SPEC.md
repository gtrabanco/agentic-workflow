---
type: fix
scope: small
ac-hash: 0550c716859c1d4b6eae8cc5761495cf73334c22f5cc613ec5aa536e5f379bfe
---

# fix/916-roadmap-check-malformed-rows

> One-line: `roadmap check` validated the cells it cared about and treated a
> literal `undefined` as a slug string, so a template literal that interpolated
> an unset variable wrote two junk rows into a project's `## Features` table and
> the gate stayed green. The checker gains the three refusals the issue names,
> and both entry points (`roadmap check`, `roadmap-settle`) run them.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"claude-sonnet-4-5","version":"claude-sonnet-4-5"},"reasoning_effort":"high"}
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

`#916` — tracked issue in the project's forge, label `bug`, triaged `fix-now`
(medium) 2026-12-10. The PR closes it via `Closes #916`.

## Specs

Requirements, numbered `S#`, quoting the issue's own words verbatim. A later
correction appends its own id and never rewrites the line it corrects.

**S1 — a placeholder slug cell is refused when the row claims a status.**
> - `runner roadmap check` refuses a row whose slug cell is the literal `undefined`, `null`, or empty when a status cell is present.

**S2 — a duplicate `## Features` slug is refused.**
> - It refuses a duplicate slug in the `## Features` table (the one-row-per-slug pin exists for issue-keyed fixes but not as a features-table invariant).

**S3 — a row shorter than the header is refused.**
> - It refuses a row with fewer cells than the header (trailing pipe missing is already a parse failure; silent-cell padding is not).

**S4 — the frozen reproducer: the junk rows a docs commit injected.**
> 1. Add `| undefined | 02-days-off-request | defined | |` to a project's `docs/ROADMAP.md` `## Features` table.
> 2. Run `runner roadmap check`.
> 3. Exit 0 — no violation reported.

**S5 — the defect class and the detection the machine must take over.**
> The root defect: the checker validates the cells it cares about (NN, slug presence, status vocabulary, deps) but treats `undefined` as a slug string and an empty summary as a legal cell, so a whole-class of writer bugs — a JS template literal interpolating an unset variable into the table — passes the gate.
>
> ### Detected in
>
> montra-hr (workflow v5.0.1), unit 02-days-off-request, review attempt R1 2026-12-10: `docs/ROADMAP.md` carried two malformed duplicate rows injected by a docs commit (`bb7c8648` of that project); the same commit made the legitimate `idea → defined` edit, so the diff looked plausible. The unit's review flagged them for the roadmap-settle step to remove.
>
> ### Actual behaviour
>
> The malformed rows survive every gate and merge; only prose review catches them.

```text
spec-requirement@1
kind | shape | what it orders
requirement | **S<n>[a-z]? — <title>.** | one requirement; the id is what a task links and a finding cites
quote | > <the requester's words, verbatim> | the requirement's own text, unedited apart from a marked elision
correction | **S<n><letter> — <title>.** | an appended amendment to requirement S<n>; never an edit of it
```

**S2a — the collision the literal rule would condemn, and what it means for S2.**
> (owner direction, 2026-12-10, after the live-index evidence was reported) Create the PR.

Read with the evidence that sentence answered: this repository's own `## Features`
table carries three shared-stem slug groups (`174/41`, `227/53`, `758/766`), and
the merged `.changeset/790-docs-generate-slug-collision.md` records the shared
stem as "the workflow's own design, not a naming accident: a decision unit and
the follow-up implementation unit it spawns share a stem by construction
(#758 / #766, `flow-loop-semantics`)". S2 therefore refuses a duplicate slug
introduced by a row that cannot own one — a row carrying no unit number — and
never condemns two distinct, numbered units that share a stem. See D1.

## Impact

- `packages/agentic-workflow/src/edit/Roadmap.mjs` — the closed
  `ROADMAP_CHECK_CODES` set grows by three codes and gains
  `checkIndexTable`, the table-wide refusals the issue names. `checkUnitDoc`
  itself is untouched, so every existing caller keeps its behaviour.
- `packages/agentic-workflow/src/index-document.mjs` — the row scanner gains a
  line-aware sibling (`roadmapTableRowsWithLines`) so a violation reports the
  document line it sits on through the one fence/heading grammar the table
  readers already share; `roadmapTableRows` becomes a projection of it
  (byte-identical rows, same order).
- `packages/agentic-workflow/bin/agentic-workflow.mjs` — `roadmap check` runs
  the table refusals beside the doc↔row check, on the index document it already
  read; the printed line names the index path for a table violation.
- `packages/agentic-workflow/src/roadmap-settle/index.mjs` — the gate that runs
  on every push runs the same table refusals once per table, so a target
  project's corrupted index is refused even when no unit doc names it.
- `packages/agentic-workflow/README.md` — the published code list and the
  `roadmap-settle` row stop being true without the new codes.
- `.changeset/` — the patch intent for the shipped package.
- No skill, no schema package, no generated projection changes: the vocabulary
  lives in the crate (its owner) and the README cites it.
- **Named high-risk item** (the tier verdict's `signals[0]`): `destructive` on
  `packages/agentic-workflow/bin/agentic-workflow.mjs` (the classifier reads it
  through the module-level import at `../src/doc/retrieval.mjs`). The `roadmap`
  case only reads the index and prints; no write path is added to the bin, and
  the one writer the unit could touch (`roadmap fixrow`) writes this unit's own
  row through the existing CAS writer.

## Surfaces

- packages/agentic-workflow
- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `roadmap check` CLI (target projects + this repo) | the table refusals run beside `checkUnitDoc`, printing the index path and line | `bin/agentic-workflow.mjs` `case "roadmap"` |
| `roadmap-settle` gate (the push gate) | the same refusals run once per table under `--root` | `src/roadmap-settle/index.mjs` |
| the crate's published code vocabulary | `ROADMAP_CHECK_CODES` carries the three new codes; README lists them | `src/edit/Roadmap.mjs`, `README.md` |
| `roadmapTableRows` consumers (docs-generate, sensors, tests) | unchanged rows and order; the line-aware reader is additive | `src/index-document.mjs` |

## Non-functional requirements

The charter (`AGENTS.md` `## Project charter`) names no standing list for this
surface beyond the domain layer; each row is answered from the request.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| Determinism (no clock, no absolute path in a receipt) | every new code path | `n/a` — the checker is pure over the index text; violations carry a detail string and a line, never a timestamp |
| Fail-closed at the machine boundary | the two entry points | covered — an unrecognised table shape (no header, no slug column) checks nothing it cannot locate; the refusals never pass a row they can judge |
| No false positive on the live tree | `roadmap-settle` live case | covered — the live index is green before and after; the three shared-stem groups keep passing (O4) |
| Error states | CLI | covered — exit 1 with named codes; usage stays exit 2 |

## Retirements

Nothing is retired: the change is strictly additive (three codes, one exported
reader, two call sites). The inventory the plan derives:

| Added surface | Consumer |
|---|---|
| `checkIndexTable` (crate export) | `bin` `roadmap check`, `src/roadmap-settle/index.mjs`, the sibling suite |
| `roadmapTableRowsWithLines` (crate export) | `src/edit/Roadmap.mjs` (`checkIndexTable`); `roadmapTableRows` is its projection |
| `slug-placeholder`, `slug-duplicate`, `row-short` (codes) | `ROADMAP_CHECK_CODES`, printed by both entry points |

## Non-goals

- No status-vocabulary work: #921 owns the `pending` token disagreement.
- No duplicate-issue-key rule for the `## Fixes` table: `scripts/index-document.test.mjs`
  already owns that pin (its live red is pre-existing, see below).
- No repair of `docs/ROADMAP.md`: no live row is malformed under the rules this
  unit ships, so the gate's first catch is empty and no data cell moves.
- No skill change and no new flag.

## Risk tier

- **Tier** — `high` · **Task Size** — `contained`
- **Named high-risk item** — `destructive (packages/agentic-workflow/bin/agentic-workflow.mjs)`

Computed at cut with `runner ceremony tier classify --paths <the planned set>`,
verdict `risk-tier-verdict@1` → `{"tier":"high","reason":"1 path(s) touch a
named high-risk surface: destructive (packages/agentic-workflow/bin/agentic-workflow.mjs
· ../src/doc/retrieval.mjs · (module-level))","reason_kind":"named-high-risk"}`;
copied here rather than chosen (owner: `skills/execute-phase/references/risk-tiers.md`).
The owner's local inline apply workflow is the ceremony for this unit, and the
owner is the external verifier — `review-change` is not run on this repository's
own surgery (the instruction this unit executes).

## Acceptance criteria

- **AC1 (S1)** — a placeholder slug is refused exactly when the row carries a
  status: `checkIndexTable` reports `slug-placeholder` for `undefined`, `null`
  and empty slug cells on a status-bearing row, and reports nothing for the same
  empty cell on a row with no status cell (O1, O2).
- **AC2 (S2, S2a)** — a duplicate slug is refused when a colliding row carries
  no unit number, and accepted when every colliding row is a distinct numbered
  unit: the verbatim junk row answers `slug-duplicate` while the `758/766` shape
  answers none (O3, O4).
- **AC3 (S3)** — a row with fewer cells than the header answers `row-short`, and a
  row with more cells than the header answers none (the live table's nine
  summary cells carry unescaped pipes) (O5, O6).
- **AC4 (S4)** — the reported reproducer is refused from both entry points: the
  verbatim `| undefined | 02-days-off-request | defined | |` row makes
  `roadmap check <doc>` exit 1 and `roadmap-settle --root <tree>` exit 1 with the
  new codes named (O7).
- **AC5** — the closed vocabulary is the six codes, and the three pre-existing
  ones keep their behaviour: the sibling suite's pre-existing cases pass
  unmodified (O8).
- **AC6** — the exit contract and envelope shape are unchanged: `0` clean, `1`
  violations, `2` usage; `--json` carries `service/op/path/schema/codes/ok/violations`
  (O11).
- **AC7** — the live index is green through the widened gate:
  `roadmap-settle` on this tree exits 0 and `bun scripts/local-gate.mjs` reports
  no red this unit introduces (O4, O10).

## Future

none

## Future cost

- A new `ROADMAP_CHECK_CODES` member must land in the crate's constant, the
  README list and the sibling suite in the same change — the closed-vocabulary
  rule the crate already carries (binds every later unit that touches the set).

## Applicable tests

- `packages/agentic-workflow/test/roadmap-check.test.mjs` — the checker's own
  suite (new cases + the closed-vocabulary pin).
- `scripts/roadmap-settle.test.mjs` — the root gate over a fixture tree and the
  live tree.

## Known pre-existing issues

- `scripts/index-document.test.mjs` — `the Fixes table names each issue exactly
  once (live index)` is **already red at base** (`a91802bb6`): two identical
  `[#873]` rows sit at `docs/ROADMAP.md:301` and `:320`. `affects`: nothing in
  this unit — the duplicate-key pin is the `## Fixes` table's and this unit's
  rules are `## Features` slugs/widths; the base red is reproduced identically
  after the change and is reported, never repaired here.
- `scripts/roadmap-settle.test.mjs` — green at base on this worktree; the live
  case is the regression guard for AC7.

## Tasks

- P1 — Cut this unit doc with its embedded ledgers and flip the `## Fixes` row to `in-progress` through the writer (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/916-roadmap-check-malformed-rows/SPEC.md` prints `verdict PASS`)
  (Implements: S1, S2, S3, S4, S5)
  - Relevant files: docs/fix/916-roadmap-check-malformed-rows/SPEC.md, docs/ROADMAP.md
- P2 — Land the three refusal cases and the closed-vocabulary pin alone and observe them red (validator: `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` exits 1 naming `slug-placeholder`, `slug-duplicate` and `row-short`)
  (Implements: S1, S2, S3, S5)
  - Relevant files: packages/agentic-workflow/test/roadmap-check.test.mjs, scripts/roadmap-settle.test.mjs
- P3 — Implement the table refusals over one row grammar: the codes, `checkIndexTable`, and the line-aware row reader (validator: `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` exits 0)
  (Implements: S1, S2, S3)
  - Relevant files: packages/agentic-workflow/src/edit/Roadmap.mjs, packages/agentic-workflow/src/index-document.mjs
- P4 — Wire both entry points: `roadmap check` and `roadmap-settle` run the refusals and print the index path (validator: `bun test scripts/roadmap-settle.test.mjs` exits 0 with the malformed-fixture case passing)
  (Implements: S4)
  - Relevant files: packages/agentic-workflow/bin/agentic-workflow.mjs, packages/agentic-workflow/src/roadmap-settle/index.mjs, scripts/roadmap-settle.test.mjs
- P5 — Ship the published currency: the README's code list, the `roadmap-settle` row and the changeset (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` prints `PASS`)
  (Implements: S1, S2, S3)
  - Relevant files: packages/agentic-workflow/README.md, .changeset/roadmap-check-malformed-rows.md
- P6 — Verify and settle: both runtimes, the gate, the projection, the `## Fixes` row and the journal fragment (validator: `bun scripts/local-gate.mjs` prints `PASS`)
  (Implements: S4, S5)
  - Relevant files: docs/ROADMAP.md, docs/generated/units.md, .agentic-workflow/journal/

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | repository | `checkUnitDoc` reads only the checked unit's row, so the reported junk rows (which belong to another (NN-less) row) are invisible to it; a table-wide reader is the missing surface | `packages/agentic-workflow/src/edit/Roadmap.mjs` `parseIndexRows`/`checkUnitDoc`; `packages/agentic-workflow/test/roadmap-check.test.mjs` (no table-wide case) | current | O7 |
| PE-002 | measurement | the live `## Features` table carries 240 rows, 0 placeholder slugs, 0 rows shorter than the 5-cell header, and **9 rows with more** cells (unescaped pipes inside a summary) — so the short-row rule can be strict and the extra-cell case must stay legal | probe over `roadmapTableRows(docs/ROADMAP.md, "feature")` (E1) | current | O5, O6 |
| PE-003 | repository | the live table carries three shared-stem slug groups (`174/41`, `227/53`, `758/766`), and the shared stem is recorded as deliberate design, so an unconditional one-row-per-slug pin would fail this repository's own gate closed | probe over `roadmapTableRows` (E1); `.changeset/790-docs-generate-slug-collision.md` ("shared stem is the workflow's own design, not a naming accident … #758 / #766") | current | D1, O4 |
| PE-004 | repository | the fence/heading grammar a table reader must honour already has one owner (`roadmapTableRows` over `roadmapSection` + `fenceRun` + `tableCells`), so the line-aware reader must be a projection of it, never a second loop | `packages/agentic-workflow/src/index-document.mjs:263` (`roadmapTableRows`), `:171` (`roadmapSection`) | current | O3, O5 |
| PE-005 | repository | the closed code set is a published surface with three consumers (both entry points and the README), and the unit-316 SPEC requires a new code to land in the constant and its mirror together | `packages/agentic-workflow/src/edit/Roadmap.mjs` (`ROADMAP_CHECK_CODES`), `src/roadmap-settle/index.mjs:28`, `bin/agentic-workflow.mjs:2008`, `packages/agentic-workflow/README.md:65,108`; `docs/fix/316-roadmap-settle/SPEC.md:84` | current | O9 |
| PE-006 | repository | `roadmap check` already resolves the index (canonical or legacy) and the half-migrated standalone fix index, so the table refusals run on documents the command has already read — no new file read, no new flag | `bin/agentic-workflow.mjs:1945-2025` (`resolveIndex`, `ROADMAP_FIXES_HEADING` fallback) | current | O11 |
| PE-007 | repository | `roadmap-settle` proves the live tree green today (`verdict: PASS`), and its fixture tree is green but for the two settle reproducers, so a widened gate is measurable against a known baseline | `bun test scripts/roadmap-settle.test.mjs` at base (E2) | current | O4, O10 |
| PE-008 | environment | the worktree installs the workspace bun-first with the frozen lockfile, and the crate's suites run bun-first with the node fallback | `bun install --frozen-lockfile` → 169 packages; `bun --version` → 1.4.6 (E0) | current | O10 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 | a row whose slug cell is the literal `undefined`, `null` or empty is refused as `slug-placeholder` when its status cell is present, on any layout that names a slug column | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` exits 0 with the three placeholder cases passing | the suite readout naming the cases in an E line | verified |
| O2 | S1 | the refusal is bounded by the status cell: the same empty slug on a row with no status cell is not refused, so a header or a stub row never trips it | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` exits 0 with the no-status control passing | the control case in an E line | verified |
| O3 | S2 | a duplicate `## Features` slug is refused as `slug-duplicate` when a colliding row carries no unit number — the shape a template literal with an unset variable writes | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` exits 0 with the duplicate case passing | the case and its reported detail in an E line | verified |
| O4 | S2, S2a, PE-003 | a shared stem across distinct numbered units is legal: the `758/766` shape answers no duplicate, and the live index stays green through `roadmap-settle` | P4 | P4 | execute-phase | `bun test scripts/roadmap-settle.test.mjs` exits 0 (live case `verdict: PASS`) and the shared-stem case passes in the crate suite | both readouts in an E line | verified |
| O5 | S3 | a data row with fewer cells than the table header is refused as `row-short`, naming the row and both counts | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` exits 0 with the short-row case passing | the case and its detail in an E line | verified |
| O6 | S3, PE-002 | a row with **more** cells than the header stays legal — the live table's nine summary cells carry unescaped pipes — so the rule never rewrites a document the repo already ships | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` exits 0 with the extra-cell control passing, and `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle` on this tree exits 0 | the control case and the live verdict in an E line | verified |
| O7 | S4, S5 | the reported reproducer is refused from both entry points: the verbatim junk row makes `roadmap check <doc>` exit 1 and `roadmap-settle --root <tree>` exit 1, naming the new codes | P2 | P4 | execute-phase | `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` and `bun test scripts/roadmap-settle.test.mjs` both exit 0, and the red commit's observed failure names the new cases | the red run and the green run in E lines | verified |
| O8 | S5 | the three pre-existing codes keep their behaviour: the only pre-existing case re-pinned is the closed-vocabulary case — and it is strengthened to the exact six-code set, because this unit grows that vocabulary — while every other pre-existing case keeps its assertions and none is deleted | P2 | P2 | execute-phase | `git diff` of the suite removes no assertion line of a pre-existing case, and `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` exits 0 | the diff's removed-assertion count (0) and the suite readout in an E line | verified |
| O9 | PE-005 | the closed vocabulary, its three consumers and the changeset agree: `ROADMAP_CHECK_CODES` holds six codes, the README lists them, and the changeset declares the patch | P5 | P5 | execute-phase | `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` exits 0 with the six-code pin, `rg -c 'slug-placeholder' packages/agentic-workflow/README.md` matches 2, and `bunx changeset status`/the changeset file names the package | the pin, the README match and the changeset file in an E line | verified |
| O10 | AC7 | nothing else breaks: the crate suite stays green on both runtimes, the root suite keeps its base red set, and the deterministic gate reports no red this unit introduces | P6 | P6 | execute-phase | `bun run test` and `bun run test:node` in `packages/agentic-workflow` exit 0; `bun scripts/run-root-suite.mjs` fails only `scripts/index-document.test.mjs`'s pre-existing `[#873]` duplicate; `bun scripts/local-gate.mjs` prints `PASS` or fails only on that reproduced base red | the four readouts in E lines | verified |
| O11 | S4, PE-006 | the command contract is unchanged: exit `0` clean, `1` violations, `2` usage, and the `--json` envelope keeps `service/op/path/schema/codes/ok/violations` with the index path on a table violation | P4 | P4 | execute-phase | `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` exits 0 with the exit-contract case and the `--json` case passing | both cases in an E line | verified |

## Triaged steps

> Verbatim from `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-route
> --triage 916-roadmap-check-malformed-rows` after the doc was cut:

```text
TRIAGE — 916-roadmap-check-malformed-rows (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/916-roadmap-check-malformed-rows
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/916-roadmap-check-malformed-rows/ (charter → docs/fix/916-roadmap-check-malformed-rows/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 916-roadmap-check-malformed-rows P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/916-roadmap-check-malformed-rows/status.md then dispatch_relay(packet: ".agentic-workflow/relays/916-roadmap-check-malformed-rows", leg: "1") as the final action · legs: 7 = 6 phases + 1 coherence review
```

## Findings

No OPEN row: this unit runs the owner's local inline apply workflow (no
`review-change`, no `audit-pr`, no fold cycle), so neither writer of the
`review-findings` truth class ran over it. The owner is the external verifier.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-10, the issue, verbatim:
  ```
  ### What's broken

  `roadmap-check` validates row identity and the half-migrated tree (see its suite), but it does not reject a row whose cells are malformed filler — a docs commit in a target project injected two junk rows of the shape `| undefined | 02-days-off-request | defined | |` (empty summary, literal `undefined` slug cell alongside the real row) and `runner roadmap check` kept answering green. The corruption was found by a fresh-context review leg (unit 02-days-off-request, R1), not by the machine: the prose review did the job a deterministic lint should own, exactly the class the workflow is retiring (row 50 / #833's audit-first doctrine).

  The root defect: the checker validates the cells it cares about (NN, slug presence, status vocabulary, deps) but treats `undefined` as a slug string and an empty summary as a legal cell, so a whole-class of writer bugs — a JS template literal interpolating an unset variable into the table — passes the gate.

  ### Detected in

  montra-hr (workflow v5.0.1), unit 02-days-off-request, review attempt R1 2026-12-10: `docs/ROADMAP.md` carried two malformed duplicate rows injected by a docs commit (`bb7c8648` of that project); the same commit made the legitimate `idea → defined` edit, so the diff looked plausible. The unit's review flagged them for the roadmap-settle step to remove.

  ### Expected behaviour

  - `runner roadmap check` refuses a row whose slug cell is the literal `undefined`, `null`, or empty when a status cell is present.
  - It refuses a duplicate slug in the `## Features` table (the one-row-per-slug pin exists for issue-keyed fixes but not as a features-table invariant).
  - It refuses a row with fewer cells than the header (trailing pipe missing is already a parse failure; silent-cell padding is not).

  ### Actual behaviour

  The malformed rows survive every gate and merge; only prose review catches them.

  ### Reproduction

  1. Add `| undefined | 02-days-off-request | defined | |` to a project's `docs/ROADMAP.md` `## Features` table.
  2. Run `runner roadmap check`.
  3. Exit 0 — no violation reported.
  ```
- **D1** — 2026-12-10, owner direction (S2a) plus repository evidence: S2's literal one-row-per-slug pin would fail this tree closed (`174/41`, `227/53`, `758/766`), and the merged `790-docs-generate-slug-collision` changeset records the shared stem as deliberate design. The rule shipped here refuses a duplicate slug **introduced by a row that carries no unit number** (the shape an unset template variable writes) and leaves two distinct numbered units sharing a stem alone. The strict variant (repair `41`/`53` and rename unit `766`'s folder) and the split variant were offered with this evidence; the owner answered "Create the PR".

- **D2** — 2026-12-10, replan at the first red commit: O8's wording said no pre-existing crate case is edited, which the closed-vocabulary pin cannot honour — the case asserts the exact code set this unit grows. The case is re-pinned (three `includes` → one `deepStrictEqual` over six codes), which is a strengthening, and every other pre-existing case is untouched (E-line at P6 records the diff's removed-assertion count).
- **E0** — 2026-12-10, `bun install --frozen-lockfile` · exit 0 · 169 packages installed (the worktree had no `node_modules`).
- **P1** — 2026-12-10, the unit doc was cut with its embedded ledgers and the `## Fixes` row flipped to `in-progress` through `roadmap fixrow` (CAS, before/after `a34e1760` → `0739faa9`) · `02ec0b37f`.
- **P2** — 2026-12-10, the refusal cases landed alone, observed red · `302954862`: `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` · exit 1 · `SyntaxError: Export named 'checkIndexTable' not found` (the suite cannot load the missing capability); `bun test scripts/roadmap-settle.test.mjs` · exit 1 · the malformed-tree case answered exit 0, expected 1.
- **P3** — 2026-12-10, the checker and the line-aware row reader landed · `576c7d294` (E1 green from this commit).
- **P4** — 2026-12-10, the CLI refusal case landed alone, observed red · `6719aef69`: the command answered `verdict: PASS` / exit 0 for the verbatim junk row; the `bin` and `roadmap-settle` wiring follows in this commit.
- **E1** — 2026-12-10, `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` · exit 0 · 36 pass / 0 fail (the nine new cases included).
- **E2** — 2026-12-10, `bun test scripts/roadmap-settle.test.mjs` · exit 0 · 12 pass / 0 fail (the two new gate cases included).
- **E3** — 2026-12-10, `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle` on this tree · exit 0 · `348 unit docs checked · 0 fix docs skipped` · `verdict: PASS` · `violations: 0`.
- **E4** — 2026-12-10, `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap check docs/fix/916-roadmap-check-malformed-rows/SPEC.md` · exit 0 · `verdict: PASS` · `violations: 0`.
- **E5** — 2026-12-10, `bun run --cwd packages/agentic-workflow test` · exit 0 · 102 suites PASS.
- **E6** — 2026-12-10, `bun run --cwd packages/agentic-workflow test:node` · exit 0 · 102 suites PASS.
- **E7** — 2026-12-10, base-vs-head differential over one fixture tree (`git archive a91802bb6` in `mktemp -d`, both binaries under the same runtime): base `roadmap check` · exit 0 · `verdict: PASS`; base `roadmap-settle --root` · exit 0 · `verdict: PASS`; head `roadmap check` · exit 1 · `docs/ROADMAP.md:8 row-short` + `slug-duplicate`; head `roadmap-settle --root` · exit 1 · the same two violations. The only difference between the two sides is the refusal.
- **E8** — 2026-12-10, O8 readback: `git diff 02ec0b37f..HEAD -- packages/agentic-workflow/test/roadmap-check.test.mjs | rg '^-'` · 5 removed lines, all the closed-vocabulary case's own (its import line and the four assertions it re-pins); no assertion removed from any other pre-existing case.
- **E9** — 2026-12-10, `bun test scripts/index-document.test.mjs` · exit 1 · 9 pass / 1 fail — the pre-existing `duplicate Fixes rows (issue keys): 873` (two identical rows at `docs/ROADMAP.md:301` and `:320`, untouched by this unit and failing identically at base).
- **E10** — 2026-12-10, `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate` then `--check` · exit 0 · 1 written (`docs/generated/units.md`) and `--check` PASS `3 checked · 0 stale`.
- **E11** — 2026-12-10, `rg -c 'slug-placeholder' packages/agentic-workflow/README.md` matches 2 (the `roadmap` row and the `roadmap-settle` row), and `bun scripts/lint-changeset.mjs .changeset/roadmap-check-malformed-rows.md` · exit 0 · `ok`.
- **E12** — 2026-12-10, the four steps the gate skipped on its `root-suite` red, run alone: `bun run test` (E5) and `bun run test:node` (E6) in `packages/agentic-workflow`; `bun run test:node` in `packages/agentic-workflow-schema` · exit 0; `bun run test:node` in `packages/pi-agentic-workflow` · exit 0.
- **G1** — 2026-12-10, `bun scripts/local-gate.mjs --no-bail --skip-network --jobs 4` · exit 1 at `root-suite`; the single failing suite is `scripts/index-document.test.mjs` (E9's pre-existing red), 14 steps green, `root-suite`'s 4 dependents skipped and run by hand (E12), and the 4 network steps skipped by the documented `--skip-network` subset (`workspace-install` already run at E0; `version-parity-gate --pins` and `--content` · exit 0 · `VERDICT: PASS`).

- **P5** — 2026-12-10, the branch was pushed (the documented `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` hatch for the base red E9 records) and PR [#922](https://github.com/gtrabanco/agentic-workflow/pull/922) opened against `main`; the `## Fixes` row settled to `done · [#922](…)` through `roadmap fixrow` (CAS, before/after `0739faa9` → `6f48a78b`), no merge and no self-approval.

## Next

Owner external verification of PR [#922](https://github.com/gtrabanco/agentic-workflow/pull/922) (no merge, no self-approval).

## References

- Issue [#916](https://github.com/gtrabanco/agentic-workflow/issues/916) — `Closes #916`.
- Tracked row: `docs/ROADMAP.md` `## Fixes`, `[#916] roadmap-check-malformed-rows` — settled to `done · [#922](https://github.com/gtrabanco/agentic-workflow/pull/922)` through the fixes writer.
- PR [#922](https://github.com/gtrabanco/agentic-workflow/pull/922) — the branch, the verification block and the base-red disclosure.
- Precedent: issue #316 (`roadmap check` + the closed code set) and its SPEC's rule that a new code lands in the constant and its mirror together.

## Branch

`fix/916-roadmap-check-malformed-rows`

## Depends on

none

## Regression scope

| Scenario | Verifying command |
|---|---|
| a unit doc carrying its PR URL still settles against its row | `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` exits 0 |
| the half-migrated tree still reads its standalone fix index | `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` exits 0 |
| the writer ops (`rowUpsert`, `annotate`, `fixrow`) keep their receipts | `bun test packages/agentic-workflow/test/roadmap-check.test.mjs packages/agentic-workflow/test/edit.test.mjs` exits 0 |
| the live index settles green | `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle` prints `verdict: PASS` |
| the generated projection stays current | `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0 |
- **EC1** — 2026-12-11, the correction batch on this unit's EXTERNAL VERIFY (0 blockers, 5 advisories): C1's ordering pin landed red then green — `bun test packages/agentic-workflow/test/roadmap-check.test.mjs -t "the merged receipt is a total order"` at `be5390cb4` · exit 1 · the tie printed `row-short`, `slug-duplicate` before the doc's `pr-url-unsettled` (observed); after `0f79eca3e` the same case · exit 0 · and the full suite 37 pass / 0 fail.
- **EC2** — 2026-12-11, C2's allowlist row for `scripts/roadmap-settle.test.mjs` (timeoutMs 30000, measured 5.0–5.4s standalone under load, 4040ms idle) landed `350ca5ce6`: `bun test scripts/run-root-suite.test.mjs` · exit 0 · 60 pass / 0 fail; `bun test scripts/invocation-drift.test.mjs` · exit 0 · 13 pass; `bun scripts/run-root-suite.mjs scripts/roadmap-settle.test.mjs` · exit 0 · `PASS scripts/roadmap-settle.test.mjs (5.4s)`.
- **EC3** — 2026-12-11, the differential (C3, C4) over `git show a91802bb6` and `5ee6e2548` scratch copies, three fixtures (clean / multi-line / equal-line tie), both checkers: clean and unequal-line outputs byte-identical pre/post; the equal-line tie is the only delta and prints the doc↔row violation first post-change; `roadmap-settle`'s output byte-identical on every fixture (its merge order was already deterministic — CE-006).
- **EC4** — 2026-12-11, S2's nothing-else-broke readout: crate `bun run test` · exit 0 · 102 suites; crate `bun run test:node` · exit 0 · 102 suites; root suite (node leg) · exit 1 · 157 PASS + the pre-existing `scripts/index-document.test.mjs` `[#873]` duplicate only; live `roadmap-settle` · exit 0 · `verdict: PASS`; live `roadmap check` on this SPEC · exit 0 · PASS; `docs-generate --check` · exit 0 · PASS; `phase-lint` on this SPEC · PASS (6/6); `scaffold-contract authoring` · `ACCEPTANCE MATCH`.
- **EC5** — 2026-12-11, the batch's footprint (C3): `git diff --stat 5ee6e2548..HEAD` names exactly `planning-correction-916-verify-advisories.md`, `packages/agentic-workflow/bin/agentic-workflow.mjs` (+5/−3), `packages/agentic-workflow/test/roadmap-check.test.mjs` (+64), `scripts/test-timeout-allowlist.json` (+6), `docs/ROADMAP.md` (the fixes row's note cell through `fixrow`), the journal fragment, and this SPEC's appended E lines — nothing else.
- **EC6** — 2026-12-11, disclosed write defect inside the batch: the first `roadmap fixrow` payload was composed through a shell-echoed read that stripped the description's backtick-quoted tokens and re-derived the key cell as `pull/922`; never committed — repaired in the same session through `fixrow` with a file-composed payload (`aeb86977` → `be3198fc` → `dcc73a7d`), the final row verified byte-exact against base (prefix equal, 8 backticks each, key cell `issues/916`) plus the appended note. The live tree carried the mangled row only between the two writes, both uncommitted.
- **EC7** — 2026-12-11, the two findings the correction batch triaged instead of fixing (advisory 1's concrete class + the writer's key-cell overwrite on update) are recorded on the forge: [916 comment](https://github.com/gtrabanco/agentic-workflow/issues/916#issuecomment-7608784622) (the fixes-table key cell, out of the fix's frozen S-scope, with the writer class cross-referenced) and [925 comment](https://github.com/gtrabanco/agentic-workflow/issues/925#issuecomment-7608786086) (the key column as a fourth bound value, the same update-destroys-existing class). Neither is a defect of this fix's diff; neither was previously reported (forge searches 2026-12-11).
