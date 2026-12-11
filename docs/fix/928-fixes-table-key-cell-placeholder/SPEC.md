---
type: fix
scope: xs
ac-hash: 8888b2cf959c7a1616b6e976fed9060b485ef9a399405b7449d62cf1ec321948
roadmap_summary: a junk row whose `undefined` sits in the `## Fixes` key cell passes both entry points — the placeholder rule reads only the slug-like column.
---

# fix/928-fixes-table-key-cell-placeholder

> One-line: the issue-#916 table refusals locate the slug-like column by header
> word and read only it, so a junk row whose `undefined` sits in the `## Fixes`
> **key** cell is width-clean and topic-real and both entry points stay green.
> The checker gains a key-cell refusal over the located key column, and the
> closed `ROADMAP_CHECK_CODES` set grows by one; the writer's `fixrow` update
> arm stops silently moving the row's key link.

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

`#928` — tracked issue in the project's forge, label `bug`, triaged `fix-now`
(medium) 2026-12-11. Origin: the fix-#916 external-verify correction batch
(finding 1 of that receipt). The PR closes it via `Closes #928`.

## Specs

**S1 — a placeholder key cell is refused.**
> A key cell carrying the literal `undefined`, `null` or empty is refused — the same writer-bug class issue #916 owns (a template literal interpolating an unset variable), one column to the left of the surface that fix landed.

**S2 — the reported reproducer is refused from both entry points.**
> 1. Add `| undefined | real | done | filler |` beside a real row in a tree's `## Fixes` table.
> 2. `roadmap-settle --root <tree>` → exit 0, `verdict: PASS`.
> 3. `roadmap check <unit-doc>` → exit 0, `verdict: PASS`.

**S3 — the key column is located by the table's own header, never by position.**
> `checkIndexTable` (the issue-#916 table-wide refusals) locates the slug-like column by header word — `SLUG_HEADERS = ["slug", "topic", "summary", "title"]` (`packages/agentic-workflow/src/edit/Roadmap.mjs:372`) — and the `slug-placeholder` rule reads only that column.

**S4 — the fixrow update path stops overwriting the row's key link (the #925 cross-reference).**
> #925 — the same update-destroys-existing class in the writer: `fixRowUpsertEdits` composes the key cell from the caller's `url` (`src/edit/Roadmap.mjs:650`), so a notes-only `roadmap fixrow` silently replaces the row's `[#N](issues/N)` link (observed during that same batch, repaired in-session).

## Acceptance criteria

- **AC1 (S1, S3)** — a key cell reading `undefined`, `null` or empty is refused
  as `key-placeholder` on any table whose header names a key column
  (`KEY_HEADERS`), located by header word never by position; a table without a
  key column checks nothing it cannot locate.
- **AC2 (S1)** — the refusal is bounded like the slug rule: a placeholder key
  cell with no status cell is a stub row, not filler, and answers none.
- **AC3 (S2)** — the reported reproducer is refused from both entry points: the
  verbatim `| undefined | real | done | filler |` row makes `roadmap check <doc>`
  exit 1 and `roadmap-settle --root <tree>` exit 1 naming `key-placeholder`.
- **AC4 (S1)** — the closed vocabulary is the eight codes: the constant, the
  README list and the sibling suite's pin agree in the same change (the
  closed-vocabulary rule fix #916 landed).
- **AC5 (S4)** — a `fixrow` update with a URL that disagrees with the row's own
  existing key link refuses closed (`key-moved`) naming both, while an update
  whose URL matches (or a create) writes as today; the writer never invents a
  link (the README's own wording) and never silently moves one.
- **AC6** — the live index stays green through the widened checker and the
  writer's new guard: `roadmap-settle` on this tree exits 0 and the crate's
  suites stay green on both runtimes.

## Impact

- `packages/agentic-workflow/src/edit/Roadmap.mjs` — `checkIndexTable` gains the
  key-cell refusal over the located key column; `ROADMAP_CHECK_CODES` grows by
  `key-placeholder` (the checker half) and `key-moved` (the writer guard's
  refusal, surfaced through `fixRowUpsertEdits`' fail-closed path); the update
  arm of `fixRowUpsertEdits` compares the caller's `url` against the existing
  key cell and refuses on disagreement.
- `packages/agentic-workflow/README.md` — the code list and the `roadmap`/`roadmap-settle` rows stop being true without the new codes.
- `.changeset/` — the patch intent for the shipped package.
- No skill, no schema package, no generated projection changes: the vocabulary
  lives in the crate (its owner) and the README cites it.

## Surfaces

- packages/agentic-workflow
- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `roadmap check` CLI | the key-cell refusal runs beside the other table refusals | `checkIndexTable` |
| `roadmap-settle` gate | the same refusal runs once per table | `src/roadmap-settle/index.mjs` (no change — it calls `checkIndexTable`) |
| the crate's published code vocabulary | `ROADMAP_CHECK_CODES` carries the two new codes; README lists them | `src/edit/Roadmap.mjs`, `README.md` |
| `roadmap fixrow` (the writer) | an update whose `url` disagrees with the row's key link refuses closed | `fixRowUpsertEdits` |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| Fail-closed at the machine boundary | the checker half | covered — a table whose header names no key column checks nothing it cannot locate |
| Fail-closed at the machine boundary | the writer half | covered — a disagreeing update refuses with a named code, never a silent overwrite |
| No false positive on the live tree | both halves | covered — every live key cell is well-formed (0 non-`[#N]` fix keys probed 2026-12-11) and every live `fixrow` update carries the row's own URL |

## Retirements

Nothing is retired: the change is additive (one checker rule, two codes, one
writer guard).

## Non-goals

- No status-vocabulary work: #921 owns the fixes-table legend.
- No row-removal writer: #926 owns it.
- No `Notes`/`Topic`/`Status` bound-column change: #925 owns the update-preserves
  contract for those; this unit only closes the **key** column's face of that
  class (the link the row is keyed by), which #925's body does not cover.

## Risk tier

- **Tier** — `standard` · **Task Size** — `contained`
- No named high-risk surface: `src/edit/Roadmap.mjs` is the checker/writer crate
  module the unit extends; the bin is untouched this time (both entry points
  reach the refusals through `checkIndexTable`).

## Future

none

## Future cost

A new `ROADMAP_CHECK_CODES` member lands in the constant, the README list and
the sibling suite in the same change — the closed-vocabulary rule.

## Applicable tests

- `packages/agentic-workflow/test/roadmap-check.test.mjs` — the checker suite
  (the key-cell cases + the closed-vocabulary pin).
- `packages/agentic-workflow/test/edit.test.mjs` — the writer suite (the
  `key-moved` guard).
- `scripts/roadmap-settle.test.mjs` — the gate over a fixture tree and the live
  tree.

## Known pre-existing issues

- The bun standalone 5s default vs spawn-heavy suites (the fix-916 receipt's
  postponed finding 3) — gate-only bounds cover it; unaffected here.

## Tasks

- P1 — Cut this unit doc and flip the fix row to `in-progress` (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/928-fixes-table-key-cell-placeholder/SPEC.md` prints `verdict PASS`)
  (Implements: S1, S2, S3, S4)
  - Relevant files: docs/fix/928-fixes-table-key-cell-placeholder/SPEC.md, docs/ROADMAP.md
- P2 — Land the refusal cases and the closed-vocabulary pin alone and observe them red (validator: `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` exits 1 naming `key-placeholder`)
  (Implements: S1, S2, S3)
  - Relevant files: packages/agentic-workflow/test/roadmap-check.test.mjs, scripts/roadmap-settle.test.mjs
- P3 — Implement the key-cell refusal (the code, the codes constant) (validator: `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` exits 0)
  (Implements: S1, S2, S3)
  - Relevant files: packages/agentic-workflow/src/edit/Roadmap.mjs
- P4 — Land the writer guard red-then-green: the `key-moved` refusal cases observed red, then the update-arm comparison (validator: `bun test packages/agentic-workflow/test/edit.test.mjs` exits 0 with the guard cases)
  (Implements: S4)
  - Relevant files: packages/agentic-workflow/src/edit/Roadmap.mjs, packages/agentic-workflow/test/edit.test.mjs
- P5 — Ship the published currency: README code list, changeset (validator: `rg -c 'key-placeholder' packages/agentic-workflow/README.md` matches 2 and `bun scripts/lint-changeset.mjs .changeset/fixes-table-key-cell-placeholder.md` exits 0)
  (Implements: S1, S4)
  - Relevant files: packages/agentic-workflow/README.md, .changeset/fixes-table-key-cell-placeholder.md
- P6 — Verify and settle: both runtimes, the gate, the projection, the row's status (validator: `bun scripts/local-gate.mjs --skip-network` prints PASS)
  (Implements: S2)
  - Relevant files: docs/ROADMAP.md, docs/generated/units.md

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | repository | `checkIndexTable` locates the key column (`KEY_HEADERS`) but reads it only through `keyOf` for detail strings — no refusal judges it | `packages/agentic-workflow/src/edit/Roadmap.mjs:419,424` | current | O1 |
| PE-002 | measurement | the live fix table carries its rows with 0 placeholder key cells, all keyed `[#N](issues/N)` | probe over `roadmapTableRows(docs/ROADMAP.md, "fix")` (2026-12-11, the fix-916 batch) | current | O6 |
| PE-003 | repository | `fixRowUpsertEdits` composes `issueCell` from the caller's `url` on both create and update; the update arm never consults the row's existing key cell | `packages/agentic-workflow/src/edit/Roadmap.mjs:650-658` | current | O5 |
| PE-004 | repository | the closed code set is a published surface with the same three consumers fix #916 named; its own precedent (D2 there) shows the vocabulary pin is re-pinned, strengthened, in the same change | `packages/agentic-workflow/src/edit/Roadmap.mjs` `ROADMAP_CHECK_CODES`; fix-916 SPEC D2 | current | O4 |
| PE-005 | repository | the README's writer wording — "the link passed in explicitly — the writer never invents one" — already promises the create-arm contract; the guard extends it with never-moves-one | `packages/agentic-workflow/README.md:65` | current | O5 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, S3 | a key cell reading `undefined`, `null` or empty beside a status cell is refused as `key-placeholder`, on any layout whose header names a key column | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` exits 0 with the key-placeholder cases passing | the suite readout in an E line | planned |
| O2 | AC2 | the bound carries over: a placeholder key cell with no status cell is not refused | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` exits 0 with the no-status control passing | the control case in an E line | planned |
| O3 | S2 | the reported reproducer is refused from both entry points naming `key-placeholder` | P4 | P4 | execute-phase | `bun test scripts/roadmap-settle.test.mjs` exits 0 with the key fixture case; the CLI case passes in the crate suite | both readouts in E lines | planned |
| O4 | AC4 | `ROADMAP_CHECK_CODES` holds eight codes; the README list and the suite's pin agree | P5 | P5 | execute-phase | `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` exits 0 with the eight-code pin; `rg -c 'key-placeholder' packages/agentic-workflow/README.md` matches 2 | the pin and the README match in E lines | planned |
| O5 | S4 | a `fixrow` update whose `url` disagrees with the row's existing key link refuses closed (`key-moved`) naming both; a matching update and a create write as today | P4 | P4 | execute-phase | `bun test packages/agentic-workflow/test/edit.test.mjs` exits 0 with the guard cases (red observed first) | the red and green readouts in E lines | planned |
| O6 | AC6 | the live index stays green: `roadmap-settle` on this tree exits 0, the crate suites stay green on both runtimes | P6 | P6 | execute-phase | `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle` exits 0; `bun run test` and `test:node` in the crate exit 0 | the readouts in E lines | planned |

## Triaged steps

> Verbatim from `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-route --triage 928-fixes-table-key-cell-placeholder` after the doc is cut (recorded at P6).

## Findings

No OPEN row: this unit runs the owner's local inline apply workflow (no
`review-change`, no `audit-pr`); the owner is the external verifier.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-11, the issue, verbatim:
  ```
  ## What's broken

  `checkIndexTable` (the issue-#916 table-wide refusals) locates the slug-like column by header word — `SLUG_HEADERS = ["slug", "topic", "summary", "title"]` (`packages/agentic-workflow/src/edit/Roadmap.mjs:372`) — and the `slug-placeholder` rule reads only that column. In the `## Fixes` table the **key column** (`Issue`) is not a slug column, so a junk row whose `undefined` sits in the key cell is width-clean and topic-real and nothing fires:

  - `slug-placeholder` reads the `Topic` cell (real) — no.
  - `row-short` sees 4/4 cells — no.
  - `slug-duplicate` is features-only by design (D1 of fix #916) — no.

  Reproduced against the shipped binary (`@gtrabanco/agentic-workflow@5.0.1` plus the PR-#922 head, re-verified 2026-12-11 at `7254c6fd9`):

  1. Add `| undefined | real | done | filler |` beside a real row in a tree's `## Fixes` table.
  2. `roadmap-settle --root <tree>` → exit 0, `verdict: PASS`.
  3. `roadmap check <unit-doc>` → exit 0, `verdict: PASS`.

  ## Expected

  A key cell carrying the literal `undefined`, `null` or empty is refused — the same writer-bug class issue #916 owns (a template literal interpolating an unset variable), one column to the left of the surface that fix landed.
  ```

## Next

Owner external verification of this unit's PR (no merge, no self-approval).

## References

- Issue [#928](https://github.com/gtrabanco/agentic-workflow/issues/928) — `Closes #928`.
- Related: [#916](https://github.com/gtrabanco/agentic-workflow/issues/916) (the landed class), [#925](https://github.com/gtrabanco/agentic-workflow/issues/925) (the writer class), [#921](https://github.com/gtrabanco/agentic-workflow/issues/921) (the fixes-table column vocabulary).

## Branch

`fix/928-fixes-table-key-cell-placeholder`

## Depends on

PR [#922](https://github.com/gtrabanco/agentic-workflow/pull/922) — the `checkIndexTable` surface this unit extends lives on that branch; this unit's PR carries both until it merges.

## Regression scope

| Scenario | Verifying command |
|---|---|
| the six landed refusal codes keep their behaviour | `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` exits 0 |
| the writer ops keep their receipts on matching URLs | `bun test packages/agentic-workflow/test/edit.test.mjs` exits 0 |
| the live index settles green | `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle` prints `verdict: PASS` |
