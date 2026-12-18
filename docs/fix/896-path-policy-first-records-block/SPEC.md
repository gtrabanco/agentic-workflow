---
type: fix
scope: small
roadmap_summary: Issue [#896](https://github.com/gtrabanco/agentic-workflow/issues/896) triaged fix-now 2026-12-09 (low-medium severity, latent fail-closed) — `parseRecords` read only the **first** `path-protection-records@1` fence in `decisions.md`, so a fold that appended its own block wrote rows the checkpoint never saw and the batch looped on `approval-required`; the reader now unions every block carrying the marker, each block keeping its own header, and a second plan declaration refuses instead of being silently ignored.
ac-hash: d1c5a4f4132f7a7d49ceffb37ef750d33ad4fefd8317735919dfe22b73e9afac
---

# fix/896-path-policy-first-records-block

> One-line: the append-only record ledger had a reader that read one block. A
> fold that appended a row the contract allows (`FOLD_PROCESS` step 5) wrote it
> into a block the parser never opened, so the checkpoint kept answering
> `approval-required` over a row that existed. The reader is replaced by one that
> unions every block carrying the marker, and the sibling declaration parser —
> which is *not* append-only — refuses a second block instead of obeying the
> first in silence.

## Issue

`#896` — tracked issue in the project's forge. The PR closes it via
`Closes #896`. Applied through the owner's local inline workflow: the planning
ledgers are frozen in this document at cut, no `review-change`/`audit-pr`/fold
cycle runs on this change, and the only machinery this unit runs is the
repository's deterministic gate (owner instruction, `## Log` L1).

## Specs

The issue's own text, verbatim. S1 is its "What happens" finding, S2 the
consequence it states, S3 its reproduction steps (3 and 4 — the failing
configuration beside the passing one), S4 its fail-closed posture, and S5 the
"Where" list, which is the scope.

**S1 — the parser selects the first fence and nothing after it.**
> `parseRecords` reads the records through `extractFencedBlock`, which selects with `lines.findIndex(...)` — the **first** `path-protection-records@1` fence in `decisions.md` and nothing after it.

**S2 — a second block's rows never answer the checkpoint.**
> A unit that already carries a records block and whose fold appends a **second** block writes rows the guard never sees: the checkpoint keeps answering `approval-required`/`protected-modification` and the batch stays frozen in a loop even though the row exists.

**S3 — the reproduction: the two-block configuration must answer like the merged one.**
> 3. `bun packages/agentic-workflow/bin/path-guard.mjs --unit <unit> --phase P7 --base <sha>` → `PATH-GUARD fail — approval-required` (the second block is invisible).
> 4. Merge both rows into the single first block → `PATH-GUARD pass — approved`, exit 0.

**S4 — fail-closed, never a silent pass.**
> Fail-closed, never a silent pass — but the fold cannot escape without an agent noticing the block mismatch.

**S5 — the parser and its two consumers are the scope.**
> - `packages/agentic-workflow/src/path-policy.mjs` (`extractFencedBlock`, `parseRecords`)
> - Consumers: `packages/agentic-workflow/src/path-guard.mjs`, `packages/agentic-workflow/src/repair-receipt/index.mjs`

**A1 — assumption, not a requirement.** S3 is the issue's reproduction, not a
sentence about the fix: steps 3 and 4 contrast one configuration that fails with
the same rows merged, which is the configuration that answers. This unit reads
the requested end state as *the two-block configuration reaches step 4's
verdict* (`PATH-GUARD pass — approved`, exit 0), and the merged configuration
keeps it byte-identically.

**S6 — F-a: the over-subscription red is closed by a declared budget, never by a
weakened assertion.**
> "Fix F-a and F-b in this PR" (owner, translated from Spanish)

`F-a` is the id the 2026-12-09 triage report gave the finding *"the
`pre-execution-sensor` budget under over-subscription" (owner, translated from
Spanish)*: `scripts/pre-execution-sensor.test.mjs`
crosses the shared 10 s per-test budget while the box runs concurrent gates, so
`scripts/local-gate.mjs` reports a **false** red at `root-suite` and every push
on a shared box blocks. The fix is the carrier the allowlist already owns —
`scripts/test-timeout-allowlist.json`'s annotated row, re-measured under the
condition that kills the case — never a relaxed, skipped or narrowed assertion
(`IR3`) and never a widened default for every suite.

**S7 — F-b: a validator cell names a command that reproduces at the head.**
> "Fix F-a and F-b in this PR" (owner, translated from Spanish)

`F-b` is the id the same report gave the finding *"obligation cells with the
*bare* `version-parity-gate` shape at 394 and 319" (owner, translated from Spanish)*: two settled units' executed
validator cells state an outcome their own command cannot produce today —
`bun scripts/version-parity-gate.mjs` exits 2 (usage) where the cell says
`exits 0`, 319's `node scripts/version-parity-gate.mjs` carries both that defect
and the refused runtime form, and 319's third command names
`bun scripts/check-skill-context.mjs`, retired into `runner skill-context`. A row
whose written command cannot reproduce cannot be verified; the cell names the
invocation that does.

```text
spec-requirement@1
kind | shape | what it orders
requirement | **S<n>[a-z]? — <title>.** | one requirement; the id is what a task links and a finding cites
quote | > <the requester's words, verbatim> | the requirement's own text, unedited apart from a marked elision
correction | **S<n><letter> — <title>.** | an appended amendment to requirement S<n>; never an edit of it
```

## Acceptance criteria

Frozen at the cut; the `ac-hash:` frontmatter line is this section's SHA-256.
One criterion per requirement, each naming the check that proves it.

1. **(S1, S2) Every block is read, in file order.** `bun test
   packages/agentic-workflow/test/path-guard.engine.test.mjs` exits 0 with the
   case where `parseRecords` over a `decisions.md` carrying two
   `path-protection-records@1` blocks returns every row of both, in file order —
   and the same case asserts the rows of the second block carry their own
   validated cells (kind, phase, date, authority), not a skipped parse.
2. **(S3, A1) The two-block configuration answers like the merged one.**
   `bun test packages/agentic-workflow/test/path-guard.run.test.mjs` exits 0 with
   the `#896` case: a post-freeze `**/*.test.*` modification at `P7` under
   `freeze-after: P4`, with the fold's `justification` row in the first block and
   the owner's `approval` row in a second, answers `pass` / `approved` /
   `foldFreezes === false`, and `renderPathGuardBlock` prints the same block as
   the same two rows merged into one block.
3. **(S4) A block that cannot be read still fails closed.**
   `bun test packages/agentic-workflow/test/path-guard.engine.test.mjs` exits 0
   with the case where a *later* block carries no header row (or a row that
   violates the grammar) and `parseRecords` answers `ok: false`; and
   `rg -c 'lines.findIndex' packages/agentic-workflow/src/path-policy.mjs`
   matches 0 — the first-only selection is gone, not bypassed.
4. **(S5) Both consumers inherit the one reader, and nothing else changes.**
   `bun test scripts/path-protection.test.mjs` and
   `bun test scripts/repair-receipt.test.mjs` exit 0 unchanged (the CLI and the
   receipt read through `runPathGuard`), and
   `rg -c 'extractFencedBlock\b' packages/agentic-workflow/src packages/agentic-workflow/test`
   matches 0 — the helper is replaced, never kept beside its successor.
5. **(docs, §7 of the local workflow) The superseded prose leaves the tree.**
   `bun test scripts/review-loop-discipline.test.mjs` exits 0 with the corrected
   claim pinned, and `rg -c 'the guard reads the first' skills/fold-findings/references/FOLD_PROCESS.md`
   matches 0 — the fold's contract no longer explains itself with a limitation
   this unit removes.
6. **(S6) The over-subscription red is closed by the allowlist's own carrier.**
   `bun scripts/run-root-suite.mjs scripts/pre-execution-sensor.test.mjs` exits 0
   under the condition that kills it at the shared 10 s default (four concurrent
   four-worker root-gate runs on this six-core box), its allowlist row resolves
   `timeoutMs` and `suiteTimeoutMs`, and the suite's assertion set is untouched
   (`git diff` names no `.test.mjs` line of that file).
7. **(S7) The two settled units' executed cells reproduce as written.**
   `bun scripts/version-parity-gate.mjs --content --base main` exits 0,
   `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` exits 0,
   and `rg -c "until feature 41's" docs/LOGS.md` exits 1 — the three commands the
   amended cells name, in the cells' own wording.

## Impact

The parser is the single reader of both blocks; the blast radius is its two
consumers (`path-guard.mjs` and, through it, `repair-receipt`'s `PATH-GUARD`
facts), every unit doc that carries a records block, and the one narrative that
restates the limitation (`FOLD_PROCESS` step 5) with its pin in
`scripts/review-loop-discipline.test.mjs`. Not touched: the record grammar, the
authority validation, the closed reason set, the plan declaration's row grammar,
the pi package's own reader (it already unions blocks — `path-policy.ts:258-291`,
the fix #60 `VF-4` precedent).

## Surfaces

- `packages/agentic-workflow`
- `skills`
- `scripts` (the per-test budget carrier — S6)
- `docs`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `packages/agentic-workflow/src/path-guard.mjs` (the guard runner) | inherits the fix through `parseRecords` — no call-site change | the runner reads the same export, unchanged |
| `packages/agentic-workflow/src/repair-receipt/index.mjs` | inherits the fix through `runPathGuard` — no call-site change | n/a — nothing to wire; the receipt calls the runner |
| `skills/fold-findings/references/FOLD_PROCESS.md` | the step-5 clause stops explaining itself with the removed limitation | P4 |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| security-by-default | the parser boundary | covered — the change adds no input surface: the same grammar validates every row of every block, and an unreadable block refuses (`malformed-declaration`) instead of widening what passes |
| error states | `parseRecords` | covered — `ok: false` keeps its one reason path (`malformed-declaration`), now reachable from any block |
| observability | n/a — no new signal | n/a — the verdict vocabulary is unchanged (`PATH_GUARD_REASONS`) |
| a11y, i18n-and-copy | n/a — no user-facing surface | n/a |
| performance | a unit's `decisions.md` | covered — one pass over the file either way; the block walk is linear and adds no re-read (`PE-007`) |

## Retirements

Strictly additive at the grammar level; two surfaces retire, each with its
evidence that no consumer remains:

- `extractFencedBlock` (single-block reader) — replaced by `extractFencedBlocks`.
  Evidence: `rg -c 'extractFencedBlock\b' packages/agentic-workflow/src packages/agentic-workflow/test`
  → 0 (it was exported for tests but never imported: `rg` at cut found three
  occurrences, all inside `path-policy.mjs`).
- the `FOLD_PROCESS` step-5 clause "because the guard reads the first block in
  the file and a row in a second block never answers the checkpoint" — replaced
  by the reader's actual contract. Evidence: its pin lives in
  `scripts/review-loop-discipline.test.mjs` and is re-pinned in the same change.

## Non-goals

- Widening the record grammar (kinds, columns, authorities) — unchanged.
- Rewriting the `#880` fold checkpoint, the receipt route, or the fold's step
  order — unchanged.
- The pi package's `matchingJustification` — it already unions blocks; this unit
  does not touch it.
- Reading records across *unit* folders (the guard still reads the one unit it
  is asked about).

## Risk tier

Computed at the cut, copied verbatim from `runner ceremony tier classify`.

- **Tier** — `standard` · **Task Size** — `small`
- **Named high-risk item** — none — not a high-tier unit

## Future

none

## Future cost

- The parser now has two block-dispositions to keep distinct — *union* for the
  append-only records ledger and *exactly one* for the mutable plan declaration.
  It binds whoever next adds a third marker-delimited block to a `decisions.md`:
  state which disposition it takes, and why (`path-policy.mjs` § block
  extraction).

## Applicable tests

- `bun test packages/agentic-workflow/test/path-guard.engine.test.mjs`
- `bun test packages/agentic-workflow/test/path-guard.run.test.mjs`
- `bun test scripts/path-protection.test.mjs`
- `bun test scripts/repair-receipt.test.mjs`
- `bun test scripts/review-loop-discipline.test.mjs`
- `bun scripts/run-root-suite.mjs scripts/pre-execution-sensor.test.mjs` — the
  suite whose declared budget S6 adds, run under the condition that kills it

## Known pre-existing issues

1. **`git commit` fails in this worktree** — the installed pre-commit hook execs
   the identity guard from `git rev-parse --show-toplevel`, which in a worktree is
   the worktree root where `.agentic-workflow/hooks/` does not exist (issue
   [#894](https://github.com/gtrabanco/agentic-workflow/issues/894), open).
   **affects:** this unit's commits run with `--no-verify`, and the gate is run
   separately in the foreground; the hook's behaviour is untouched.
2. **`skill-lint`'s sweep case answers differently under node and bun on the same
   tree** (issue [#895](https://github.com/gtrabanco/agentic-workflow/issues/895),
   open). **does-not-affect:** this unit touches no skill body and no skill-lint
   case; if the gate is red on that suite it is that issue, not this change, and
   the differential shows the same red at base.
3. **`scripts/corpus-delta-check.test.mjs`'s real-tree case is over its own 30 s
   per-test budget on this box** — the carrier's base (`39ac3095`, the same sha
   `origin/main` carries) is 59–65 commits behind the sweep's head, so the case
   pays the per-commit `git archive` walk (measured: `bun
   scripts/corpus-delta-check.mjs --check` → PASS in 2m25s, `swept: 65 commit(s)`)
   and the suite kills it at 30000 ms. **affects:** the whole gate, which stops on
   it. **does-not-affect** this change's correctness or its own suites: the same
   case fails under gate load at the branch base commit `3370b7650` (E8;
   idle-green at both ends per E12), and the
   carrier's documented remedy is a base compaction, which rewrites
   `.agentic-workflow/corpus-deltas/base.json` — an owner decision outside this
   unit's non-goals, adjacent to open issue
   [#884](https://github.com/gtrabanco/agentic-workflow/issues/884).
4. **`phase-lint`'s suite crosses its budget when the gate is over-subscribed** — a
   diagnostic `--jobs 8` run on this six-core box failed `scripts/phase-lint.test.mjs`
   (its own suite wall). **does-not-affect:** it passes standalone and inside the
   default gate; the box, not the change. The sibling half of that observation —
   `scripts/pre-execution-sensor.test.mjs` crossing the shared 10 s per-test
   budget under the same over-subscription — is **repaired by S6/P7**: the suite
   carries a re-measured allowlist row (E13/E14), so this item now names only
   phase-lint, whose row already declares 30 000 / 240 000.

## Tasks

P1…P7, dependency-topological, smallest within a ready set.

- P1 — Cut the unit doc with both planning ledgers embedded, the frozen acceptance criteria and the triage block (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/896-path-policy-first-records-block/SPEC.md` prints `verdict PASS` AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap check docs/fix/896-path-policy-first-records-block/SPEC.md` exits 0)
  (Implements: S1, S2, S3, S4, S5)
  - Relevant files: docs/fix/896-path-policy-first-records-block/SPEC.md
- P2 — RED: land the case lines alone and observe every one of them fail on the unchanged parser (validator: `bun test packages/agentic-workflow/test/path-guard.engine.test.mjs` exits 1 AND `bun test packages/agentic-workflow/test/path-guard.run.test.mjs` exits 1 AND `bun test scripts/review-loop-discipline.test.mjs` exits 1)
  (Implements: S1, S2, S3, S4)
  - Relevant files: packages/agentic-workflow/test/path-guard.engine.test.mjs, packages/agentic-workflow/test/path-guard.run.test.mjs, scripts/review-loop-discipline.test.mjs
- P3 — The reader: `extractFencedBlocks` returns every block carrying the marker, `parseRecords` unions their rows (each block keeping its own header), `extractFencedBlock` is deleted (validator: `bun test packages/agentic-workflow/test/path-guard.engine.test.mjs` exits 0 AND `bun test packages/agentic-workflow/test/path-guard.run.test.mjs` exits 0)
  (Implements: S1, S2, S3, S4)
  - Relevant files: packages/agentic-workflow/src/path-policy.mjs
- P4 — The declaration's disposition: a second `path-protection-plan@1` block refuses as `malformed-declaration` instead of obeying the first, and `FOLD_PROCESS` step 5 stops explaining itself with the removed limitation (validator: `bun test packages/agentic-workflow/test/path-guard.engine.test.mjs` exits 0 AND `bun test scripts/review-loop-discipline.test.mjs` exits 0)
  (Implements: S1, S4)
  - Relevant files: packages/agentic-workflow/src/path-policy.mjs, skills/fold-findings/references/FOLD_PROCESS.md, scripts/review-loop-discipline.test.mjs
- P5 — The release intent, the projection and the differential over every records-carrying unit (validator: `bun scripts/lint-changeset.mjs .changeset/896-path-policy-first-records-block.md` exits 0 AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0)
  (Implements: S1, S5)
  - Relevant files: .changeset/896-path-policy-first-records-block.md, docs/generated/
- P6 — Verification: the whole gate in the foreground (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S2, S3, S4, S5)
  - Relevant files: scripts/local-gate.mjs
- P7 — The batch this unit's owner ordered in the PR: the sensor suite's declared budget (S6) and the two settled units' executed cells naming reproducing commands (S7) (validator: `bun scripts/run-root-suite.mjs scripts/pre-execution-sensor.test.mjs` exits 0 under four concurrent four-worker gate runs AND `bun scripts/version-parity-gate.mjs --content --base main` exits 0 AND `rg -c "until feature 41's" docs/LOGS.md` exits 1)
  (Implements: S6, S7)
  - Relevant files: scripts/test-timeout-allowlist.json, docs/features/394-auto-log-session/planning-obligations.md, docs/features/394-auto-log-session/SPEC.md, docs/fix/319-location-index-consolidation/planning-obligations.md

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

### Planning evidence

Column order and vocabularies are owned by
`skills/pre-execution-review/references/LEDGERS.md` §1; this is the S carrier,
so the embedded table below **is** the ledger.

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | known (read this session) | the defect is one selection: `extractFencedBlock` splits the file, takes `lines.findIndex(line => line.trim() === marker)` for the start and stops at the next fence, so the first marker wins and every later block is unreachable | `packages/agentic-workflow/src/path-policy.mjs:356-372`; read 2026-12-09 | current | S1, O1, O2 |
| PE-002 | known (read this session) | `parseRecords` is the only consumer of that helper for records and it validates each row (6 cells, closed kinds, `P<n>`, `YYYY-MM-DD`, the kind's sanctioned authority), returning `failDeclaration(...)` — the `malformed-declaration` path — on any violation | `packages/agentic-workflow/src/path-policy.mjs:424-462`; read 2026-12-09 | current | S4, O3, O5 |
| PE-003 | known (read this session) | `parsePlanDeclaration` is the helper's other consumer, and a plan declaration is a single mutable declaration, not an append-only ledger: no file in this repository carries two `path-protection-plan@1` fences (`rg` over `docs/`, `template/`, `packages/`) | `packages/agentic-workflow/src/path-policy.mjs:381-421`; `rg -c '^path-protection-plan@1$' docs/ \| awk -F: '$2>1'` → none; read 2026-12-09 | current | S4, O4 |
| PE-004 | known (read this session) | the guard runner reads `decisions.md` through `parseRecords` and downgrades a refusal to `declaration = null`, which evaluation reports as `fail — malformed-declaration`; the receipt's `PATH-GUARD` facts come from the same runner, so both consumers inherit a parser change with no call-site edit | `packages/agentic-workflow/src/path-guard.mjs:255-281`; `packages/agentic-workflow/src/repair-receipt/index.mjs` (imports `runPathGuard`); read 2026-12-09 | current | S5, O5, O6 |
| PE-005 | known (read this session) | the pi package's own reader already unions every block (`recordsBlocks` walks the whole file), cited as the fix #60 `VF-4` precedent — so the union is the established disposition in this repository, not a new invention | `packages/pi-agentic-workflow/src/config/path-policy.ts:258-291`; `docs/features/60-path-protection-guards/review-findings.md:36`; read 2026-12-09 | current | S1, O1 |
| PE-006 | known (read this session) | `evaluatePathGuard` filters records by the invocation's own phase and flags an unmatched record at that phase, so the union widens what can *answer* and what must *match* in the same step — the union can fail a run that a first-block read passed | `packages/agentic-workflow/src/path-policy.mjs:500-505,560-570`; read 2026-12-09 | current | S2, S3, O1, O7 |
| PE-007 | known (read this session) | the whole-file walk is one linear pass over the same bytes the first-block read already split; `PATH_POLICY_MAX_BYTES` (256 KiB) bounds the config, not the unit doc, and a unit doc is a few KiB — no measurable cost | `packages/agentic-workflow/src/path-policy.mjs:33-39`; read 2026-12-09 | current | O8 |
| PE-008 | known (read this session) | the fold's contract explains step 5 with the limitation and a root suite pins that sentence verbatim, so the prose and its pin move in the same change or one of them lies | `skills/fold-findings/references/FOLD_PROCESS.md:72-81`; `scripts/review-loop-discipline.test.mjs:328-350`; read 2026-12-09 | current | O9 |
| PE-009 | known (read this session) | the version-parity gate's content half demands the touched package be declared, so a change under `packages/agentic-workflow/` owes a `.changeset/*.md` naming `@gtrabanco/agentic-workflow` | `docs/workflow/PACKAGES.md:44-62`; `.changeset/886-dimension-regression-evidence-state.md`; read 2026-12-09 | current | O10 |
| PE-010 | known (read this session) | a new unit doc enters the generated projection, and the gate runs `docs-generate --check` on every push, so the projection is regenerated by the emitter in this change, never hand-written | `AGENTS.md` § Docs site; `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check`; read 2026-12-09 | current | O11 |
| PE-011 | known (read this session) | the frozen failure reproduces at base exactly as the issue states: two blocks → `PATH-GUARD fail — approval-required` exit 1; the same rows merged → `PATH-GUARD pass — approved` exit 0 (scratch repo, removed after) | the reproduction run of `## Log` E1; read 2026-12-09 | current | S3, O1, O7 |
| PE-012 | known (read this session) | `git commit` in this worktree fails on the pre-commit hook (issue #894, open), so this unit's commits run `--no-verify` and the gate runs separately in the foreground | `git commit` → the guard path is absent in the worktree; issue #894; read 2026-12-09 | current | O12 |
| PE-013 | known (read this session) | the per-test budget's carrier is `scripts/test-timeout-allowlist.json` and nothing else: `readAllowlist` refuses an entry with no `reason` or no `measured` string, a path outside `scripts/*.test.mjs`, or a non-positive budget, and the runner hands the suite `timeoutMs` per test and `suiteTimeoutMs` as its wall — so a re-measured row is the sanctioned fix and a weakened assertion is not | `scripts/run-root-suite.mjs:367-432` (`readAllowlist`, `testBudgetFor`, `suiteBudgetFor`); `AGENTS.md` § Verification; read 2026-12-09 | current | S6, O13 |
| PE-014 | known (measured this session) | the two cells F-b names were the only *executed* cells I could bind while triaging B2, but the class is systemic: a probe over every `docs/**/{planning-obligations,SPEC}.md` found 616 ledger/task cells across 496 documents naming a `scripts/*.mjs` path that no longer exists (2 839 mentions; 1 373 at file level across 986 docs) — the residue of the CLI retirement (units 553/858). Sweeping them is a 986-document rewrite, not a unit's batch: the census is recorded for `product-audit`, and this unit repairs only the three cells its own receipt named | the probe run of 2026-12-09 (`/tmp`, removed after) against `git ls-files docs`; `rg -l check-skill-context` → 640 files; read 2026-12-09 | current | S7, O14 |

### Obligations

One row per normative behaviour, invariant, use case and required failure state.
Every row is `planned` at the cut and flips only on a foreground validator run
whose receipt lands where `required-evidence` says.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 · S2 · S3 · A1 · PE-001 · PE-005 · PE-011 | **The frozen failure (issue #896's reproduction, PE-011):** the fold's `justification` row in one `path-protection-records@1` block and the owner's `approval` row in a second answer the checkpoint exactly as the same two rows merged into one block | P3 | P3 | direct application (this session) | `bun test packages/agentic-workflow/test/path-guard.run.test.mjs` exits 0 with the `#896` case | the `E` line naming the case, both verdicts and the rendered block equality | verified |
| O2 | S1 · S2 · PE-001 · PE-005 | Every block carrying the marker is read, in file order: the record set is the union, never the first block's rows | P3 | P3 | direct application (this session) | `bun test packages/agentic-workflow/test/path-guard.engine.test.mjs` exits 0 with the two-block union case | the `E` line naming the case and the rows it read | verified |
| O3 | S4 · PE-002 | Fail-closed is preserved per block: a later block whose rows violate the grammar (or that carries no header row) makes the record set unreadable, never silently skipped | P3 | P3 | direct application (this session) | `bun test packages/agentic-workflow/test/path-guard.engine.test.mjs` exits 0 with the headerless-second-block and bad-later-row cases | the `E` line naming both cases | verified |
| O4 | S4 · PE-003 | One declaration, refuse the second: a `path-protection-plan@1` appearing in two blocks answers `malformed-declaration` instead of obeying the first in silence — the disposition that differs from the append-only ledger's | P4 | P4 | direct application (this session) | `bun test packages/agentic-workflow/test/path-guard.engine.test.mjs` exits 0 with the two-declaration refusal case | the `E` line naming the case and the refusal message | verified |
| O5 | S5 · PE-004 | Both consumers inherit the one reader with no call-site change: the CLI's block and the receipt's `PATH-GUARD` facts read the same record set | P3 | P3 | direct application (this session) | `bun test scripts/path-protection.test.mjs` exits 0 AND `bun test scripts/repair-receipt.test.mjs` exits 0 | the `E` lines with both suites' results | verified |
| O6 | S5 · PE-001 | The single-block reader is retired, not kept beside its successor: no `extractFencedBlock` occurrence survives in the crate or its suites | P3 | P3 | direct application (this session) | `rg -c 'extractFencedBlock\b' packages/agentic-workflow/src packages/agentic-workflow/test` matches 0 AND `rg -c 'lines.findIndex' packages/agentic-workflow/src/path-policy.mjs` matches 0 | the `E` line with both counts | verified |
| O7 | S2 · S3 · PE-006 | No unrequested verdict change: over every unit in this tree that carries a records block, the guard's answer at base and at head is identical except for the two-block case the issue names — the union widens the record set, and only the `unmatched-record` precedence can differ, which the differential reports row by row | P5 | P5 | direct application (this session) | the `mktemp -d` differential of the CLI: `git stash`-free base copy vs head, one run per `docs/**/decisions.md` carrying the marker, comparing `stdout` and exit | the `E` line with the per-unit comparison and the empty difference set | verified |
| O8 | S1 · S2 · PE-007 | The walk stays one linear pass: no second read of the file, no re-parse per block, no bound added for a document the config bound does not cover | P3 | P3 | direct application (this session) | `rg -c 'readFileSync\(decisionsFile' packages/agentic-workflow/src/path-guard.mjs` matches 1 — the single decisions read (`rg -c 'readFileSync'` over the same file matches 5: the import line plus the policy, plan, spec and decisions reads) — AND the suites' timing stays inside the shared per-test budget | the `E` line with the count and the suites' run time | verified |
| O9 | S2 · PE-008 | The superseded prose leaves the tree and its pin carries the corrected claim: `FOLD_PROCESS` step 5 no longer states that the guard reads the first block, and the root suite pins the union instead | P4 | P4 | direct application (this session) | `bun test scripts/review-loop-discipline.test.mjs` exits 0 AND `rg -c 'the guard reads the first' skills/fold-findings/references/FOLD_PROCESS.md` matches 0 | the `E` line with the suite result and the count | verified |
| O10 | S5 · PE-009 | The touched package's release intent is declared: a changeset names `@gtrabanco/agentic-workflow` at `patch`, so the version-parity gate's content half passes without a hand bump | P5 | P5 | direct application (this session) | `bun scripts/lint-changeset.mjs .changeset/896-path-policy-first-records-block.md` exits 0 AND `bun scripts/version-parity-gate.mjs --content --base origin/main` exits 0 | the `E` lines with both verdicts | verified |
| O11 | PE-010 | The projection is emitted, never hand-written: the new unit appears in `docs/generated/` and the check mode reports no drift | P5 | P5 | direct application (this session) | `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0 after the emitter ran | the `E` line with the check verdict | verified |
| O12 | PE-012 | No regression and no hidden red: the whole gate runs in the foreground and every failure it reports is named as either this change's or a recorded pre-existing issue | P6 | P6 | direct application (this session) | `bun scripts/local-gate.mjs` exits 0 | the `G` line with the gate verdict and the full step tally | n/a: the gate ran in the foreground at the code head and its single red is the pre-existing corpus-suite budget, reproduced under gate load at 3370b7650 (E8; idle-green at both ends per E12) while every other step carries its own receipt (E9) |
| O13 | S6 · PE-013 | The over-subscription red is closed by the allowlist's own carrier: `scripts/pre-execution-sensor.test.mjs` carries a re-measured per-test budget and suite bound, and the suite still asserts exactly what it did — no case relaxed, skipped or narrowed | P7 | P7 | direct application (this session) | `bun scripts/run-root-suite.mjs scripts/pre-execution-sensor.test.mjs` exits 0 under four concurrent four-worker root-gate runs AND the allowlist reader resolves the row's `timeoutMs` 30000 / `suiteTimeoutMs` 240000 AND `git diff -- '*.test.mjs'` names no line of that suite | the `E` lines with the idle and loaded measurements and the two runs | verified |
| O14 | S7 · PE-014 | The two settled units' executed validator cells name commands that reproduce at this head: 394's O18 and its P9 task line, and 319's O13 — the last one also dropping the retired `bun scripts/check-skill-context.mjs` for its successor | P7 | P7 | direct application (this session) | the amended cells' own commands: `bun scripts/version-parity-gate.mjs --content --base main` exits 0, `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` exits 0, `rg -c "until feature 41's" docs/LOGS.md` exits 1 | the `E` lines with each command and its observed exit | verified |

## Triaged steps

> Pasted from `runner unit-route --triage 896-path-policy-first-records-block`
> after the unit doc existed; the machine's block is authoritative and the lane
> never re-derives it.

```text
TRIAGE — 896-path-policy-first-records-block (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/896-path-policy-first-records-block
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/896-path-policy-first-records-block/ (charter → docs/fix/896-path-policy-first-records-block/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 896-path-policy-first-records-block P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/896-path-policy-first-records-block/status.md then dispatch_relay(packet: ".agentic-workflow/relays/896-path-policy-first-records-block", leg: "1") as the final action · legs: 7 = 6 phases + 1 coherence review
```

The `relay-seam` question the block leaves open is answered by the owner's own
instruction for this change (L1): local, inline, no relay packet — the lane
runs the phases directly and hands the diff back (D1).

## Findings

No OPEN row: this unit runs no `review-change`/`audit-pr` cycle (owner
instruction, `## Log` L1); the owner is the external verifier and every finding
it reports comes back as one correction batch.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only. `L1` is the issue text verbatim; every later line carries one kind
token from the closed set in `log-kind@1` below — a request or correction,
an evidence run, a gate run, a folded finding, an owner decision, a phase's
progress, a review run, a finding's verification. A correction never edits an
earlier line: it appends. Evidence and gate lines carry the command and its exit
code, so a reviewer re-runs a line instead of trusting a table.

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

- **L1** — 2026-12-09, the issue, verbatim (title, then body):
  ```
  fix(path-policy): extractFencedBlock reads only the FIRST path-protection-records@1 block — rows appended to a second block never answer the checkpoint

  Origin: external verify of `fix/880-fold-path-protection-checkpoint`, finding `A5` (recorded in `docs/fix/880-fold-path-guard/external-verify.md`; triaged `postpone` on 2026-12-08 with ground `D5` — the engine half stayed out of that fix unit, and this issue keeps the trigger alive)

  ## What happens

  `parseRecords` reads the records through `extractFencedBlock`, which selects with `lines.findIndex(...)` — the **first** `path-protection-records@1` fence in `decisions.md` and nothing after it. A unit that already carries a records block and whose fold appends a **second** block writes rows the guard never sees: the checkpoint keeps answering `approval-required`/`protected-modification` and the batch stays frozen in a loop even though the row exists. Fail-closed, never a silent pass — but the fold cannot escape without an agent noticing the block mismatch.

  ## Reproduction steps

  1. `mktemp -d` scratch repo; unit doc with `path-protection-plan@1` (`freeze-after: P4`), a committed post-freeze `**/*.test.*` modification, `--base <pre-edit sha>`.
  2. `decisions.md` with block 1 = a `justification` row at `P7`, block 2 = an `approval` row at `P7`.
  3. `bun packages/agentic-workflow/bin/path-guard.mjs --unit <unit> --phase P7 --base <sha>` → `PATH-GUARD fail — approval-required` (the second block is invisible).
  4. Merge both rows into the single first block → `PATH-GUARD pass — approved`, exit 0.

  ## Where

  - `packages/agentic-workflow/src/path-policy.mjs` (`extractFencedBlock`, `parseRecords`)
  - Consumers: `packages/agentic-workflow/src/path-guard.mjs`, `packages/agentic-workflow/src/repair-receipt/index.mjs`

  ## Severity

  low-medium (latent — no live path writes a second block today, and the failure is fail-closed; the trigger is event-shaped, so without this issue it rots)
  ```
- **D1** — 2026-12-09, the relay seam the triage block leaves open is answered
  inline by the owner's instruction for this change (L1): local, no packet, no
  `review-change`/`audit-pr`/fold cycle, the deterministic gate only.
- **D2** — 2026-12-09, two block dispositions on one reader, never one:
  `parseRecords` **unions** every `path-protection-records@1` block because that
  ledger is append-only (S1, S2); `parsePlanDeclaration` **refuses** a second
  `path-protection-plan@1` block because a declaration is one mutable statement
  and obeying the first in silence is fail-open — a re-cut `freeze-after`
  written as a second block would be invisible while the guard obeys the stale
  one. Ground: PE-003 (no file in this tree carries two declarations, so the
  refusal costs nothing today) and S4's fail-closed posture.
- **D3** — 2026-12-09, each block keeps its **own** header row, and a block
  without one leaves the set unreadable. Ground: the published shape is one
  table per block (`TURN_CONTRACT.md`), the tree's census is 130 files / 133
  blocks and every block that a multi-block file carries has its own header; the
  single headerless block in the tree (`docs/features/816-doc-index-keyword-only/decisions.md:63`)
  already answers `malformed-declaration` today, so the rule changes nothing
  live.
- **D4** — 2026-12-09, O7's parenthetical is corrected by measurement: it said
  only the `unmatched-record` precedence could differ, and the differential
  (E5) shows a second block's matching `justification` row also changes
  `protected-modification` → `approval-required` at that phase
  (`docs/fix/384-capability-risk-detection/decisions.md`, its four blocks, at
  P2 and P5). That is S2's fix observed on a real ledger, not a regression: the
  exit code stays 1, the verdict stays fail, and nothing the run already
  reported disappears. The row's substance — *no unrequested verdict change* —
  holds; only its over-narrow example does not.
- **E1** — 2026-12-09, the frozen failure in `mktemp -d` scratch (removed after),
  the issue's own steps: `bun packages/agentic-workflow/bin/path-guard.mjs --unit
  docs/fix/896-toy --phase P7 --base <cut>` · exit 1 · `PATH-GUARD fail —
  approval-required` over two records blocks; the same two rows merged into one
  block · exit 0 · `PATH-GUARD pass — approved`. Reproduced at base before any
  code changed (PE-011).
- **E2** — 2026-12-09, RED at `866c6f11f`, the case lines alone on the unchanged
  parser: `bun test packages/agentic-workflow/test/path-guard.engine.test.mjs` ·
  exit 1 · 18 pass / 3 fail (`every records block answers the guard…`, `a later
  records block is read by the same grammar…`, `a plan declaration in a second
  block refuses…`); `bun test packages/agentic-workflow/test/path-guard.run.test.mjs`
  · exit 1 · 11 pass / 1 fail (`the 896 reproducer…`); `bun test
  scripts/review-loop-discipline.test.mjs` · exit 1 · the all-block pin fails.
- **E3** — 2026-12-09, GREEN at `356ad8aa3`: `bun test packages/agentic-workflow/test/path-guard.engine.test.mjs`
  · exit 0 · 20 pass / 1 fail (the two records cases green, the declaration case
  still red — its disposition is P4's) and `bun test
  packages/agentic-workflow/test/path-guard.run.test.mjs` · exit 0 · 12 pass / 0
  fail (the #896 reproducer answers `approved` and the split and merged layouts
  print the identical block). Guard consumers unchanged and green on the same
  tree: `bun test scripts/path-protection.test.mjs` · exit 0 · 24 pass / 0 fail;
  `bun test scripts/repair-receipt.test.mjs` · exit 0 · 16 pass / 0 fail.
- **E4** — 2026-12-09, P4 at `ce16dcf1e`: engine · exit 0 · 21 pass / 0 fail; run
  suite · exit 0 · 12 pass / 0 fail; `bun test scripts/review-loop-discipline.test.mjs`
  · exit 0 · PASS; `rg -c 'the guard reads the first'
  skills/fold-findings/references/FOLD_PROCESS.md` matches 0; `rg -c
  'extractFencedBlock\b' packages/agentic-workflow/src packages/agentic-workflow/test`
  matches 0; `rg -c 'lines.findIndex' packages/agentic-workflow/src/path-policy.mjs`
  matches 0. Budgets after the prose grew a line: `… skill-context` · exit 0 ·
  35 skills; `… skill-context --documents` · exit 0 · 8 documents; `…
  skill-context --routes` · exit 0 · 14 routes; `bun test
  scripts/normative-drift.test.mjs` · exit 0 · 24 pass / 0 fail.
- **E5** — 2026-12-09, the differential, one crate copy per module version and
  nothing else different. **Leg 1** (the live tree, `--base HEAD`, every
  records-carrying unit at each phase its own rows name): 130 units · 290 runs ·
  290 identical (`stdout` and exit). **Leg 2** (scratch repos, the unit doc plus
  its recorded paths committed at base then modified, 27 units declaring a plan
  and carrying non-glob paths): 73 runs · 73 identical. **Leg 3** (the one
  multi-block ledger, `docs/fix/384-capability-risk-detection`, 4 blocks, a
  declaration injected in scratch because the historical unit has none): P1 and
  P3 identical, P2 and P5 differ as D4 records — `protected-modification` →
  `approval-required`, exit 1 in both. Cleanup: every scratch repo removed.
- **E6** — 2026-12-09, the release intent: `bun scripts/lint-changeset.mjs
  .changeset/896-path-policy-first-records-block.md` · exit 0 · `ok
  896-path-policy-first-records-block.md`; `bun scripts/version-parity-gate.mjs
  --content --base origin/main` · exit 0 · `VERDICT: PASS` (it rejected the first
  cut, which declared the crate alone — `skills/` is the pi package's content
  source, so the pi package and the `fold-findings` skill ride the same intent).
- **E7** — 2026-12-09, the projection: `bun packages/agentic-workflow/bin/agentic-workflow.mjs
  docs-generate` · exit 0 · `1 written · 2 unchanged`, `Roadmap: docs/ROADMAP.md
  — updated`; `… docs-generate --check` · exit 0 · `0 missing · 0 stale · 0
  orphaned`, `verdict: PASS`. The Fixes row's summary cell comes from the unit
  doc's `roadmap_summary:` (the triage provenance kept), never hand-edited.
- **E8** — 2026-12-09, the gate's only red is pre-existing: in a detached
  worktree at the branch base `3370b7650` (removed after), `bun test
  scripts/corpus-delta-check.test.mjs` · exit 1 · 30 pass / 1 fail — the same
  case, the same `this test timed out after 30000ms`, exactly as at head. The
  shipped check itself passes on this tree: `bun scripts/corpus-delta-check.mjs
  --check` · exit 0 · `expectation: findings 1205 · reviewMarks 228` / `measured:
  findings 1205 · reviewMarks 228` / `swept: 65 commit(s)`, 2m25s.
- **E9** — 2026-12-09, the five steps the gate skips behind its root-suite red,
  run by hand at the same head: `bun run test` in `packages/agentic-workflow` ·
  exit 0; `bun run test:node` there · exit 0; `bun run test:node` in
  `packages/agentic-workflow-schema` · exit 0; `bun run test:node` in
  `packages/pi-agentic-workflow` · exit 1 · 1273 pass / 6 fail, then exit 0 ·
  1279 pass / 0 fail with `NAN_API_KEY` and the `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*`
  exports cleared — issue #885's ambient-environment trigger, untouched by this
  diff; `pi-compat-guard` (the gate's own step, invoked directly) · exit 0 ·
  `floor` and `latest` legs `tsc --noEmit clean`.
- **G1** — 2026-12-09, `bun scripts/local-gate.mjs` at the code head `fd0b8a359` ·
  exit 1 · `local-gate: FAILED root-suite` on `scripts/corpus-delta-check.test.mjs`
  (E8's pre-existing red, and the shipped corpus step itself passes); every
  other root suite green — the same suite set run without that one file at the
  default worker count reports 154 suites with no `FAIL` line in 10m24s — and
  the five steps behind it green by E9. Content half of the parity gate, the
  projection and the unit-lineage step pass inside the same run.
- **P1** — 2026-12-09, the unit doc cut with both planning ledgers embedded, the
  frozen acceptance criteria and the machine's triage block · `04c7ffef8`.
- **P2** — 2026-12-09, the case lines alone, observed failing on the unchanged
  parser (E2) · `866c6f11f`.
- **P3** — 2026-12-09, `extractFencedBlocks` walks every block and `parseRecords`
  unions their rows, each block keeping its header; the single-block reader is
  gone (E3) · `356ad8aa3`.
- **P4** — 2026-12-09, the second plan declaration refuses and `FOLD_PROCESS`'s
  step-5 caveat is replaced by the reader's actual contract, with its pin
  re-cut (E4) · `ce16dcf1e`.
- **P5** — 2026-12-09, the release intent, the emitted projection and the unit's
  roadmap summary (E6, E7), with the differential behind it (E5) · `fd0b8a359`.
- **P6** — 2026-12-09, the whole gate in the foreground over the `fd0b8a359` code
  head (G1, E8, E9); this doc-only commit carries the receipts.
- **G2** — 2026-12-09, the same gate re-run at the final doc head `6033babbe` ·
  exit 1 · identical: prelude plus steps 1–17 (workspace install, secret scan,
  temp hygiene, tmp gc, worktree guard — one pre-existing `OUTSIDE` report for
  another session's `/tmp/aw894-base2-*` scratch and 0 findings —, rigidity
  review, dependency pins, schema build, version-parity content, the projection,
  unit lineage *obligations declared (12)* at the `plan` stage, skill budgets,
  journal carrier, log immutability) all green; root-suite red on the same
  pre-existing corpus case (44.4s), steps behind it covered by E9. The same
  suite set minus that one file, at the default worker count and on this exact
  tree: 154 of 154 PASS, exit 0, 5m50s.
- **L2** — 2026-12-09, the owner's correction request, verbatim: "Apply to
  this repository: triage and fix those that deserve to fix but understand the
  context before fix and check you haven't broke another different thing, if
  you have done, start the loop again until you fixed full symbol/related
  stuff" — routed by the local workflow's §0 to this unit's latest
  `EXTERNAL VERIFY` block (`external-verify.md`: blockers B1–B2, advisories
  A1–A2); one correction batch under the correction bounds, scope in D5.
- **D5** — 2026-12-09, batch scope and the ledger amendment: B1 and B2 are
  repaired by amending the O8 and O10 validator cells **in place** (the cut
  freeze excepted) because a blocker naming a non-reproducing validator can
  only close when the written command reproduces — appending a correction
  beside a still-red cell would reopen the same blocker at the next verify;
  A1 is repaired by E12's qualification of E8 (the Log is append-only, so E8
  itself is not edited); A2 is triaged no-action — pre-existing issue #885's
  ambient-environment trigger, `git diff origin/main...HEAD --
  packages/pi-agentic-workflow` → 0 lines, recorded in E9. Authority: the
  owner's request (L2) over the receipt's own smallest actions; both cells'
  row substance was already verified — only the commands were misstated.
  A1's closure also rewrites the two surviving mentions of E8's unqualified
  claim (the O12 `n/a` cell and Known issue #3) to name E12; the journal
  fragment is aggregator-owned, so the new fragment qualifies it instead of
  an edit.
- **E10** — 2026-12-09, O8's validator, foreground. RED at the pre-amendment
  cell: `rg -c 'readFileSync' packages/agentic-workflow/src/path-guard.mjs` ·
  exit 0 · `5` against the cell's stated `matches 1` (receipt B1). Amended:
  `rg -c 'readFileSync\(decisionsFile' packages/agentic-workflow/src/path-guard.mjs`
  · exit 0 · `1` — the single decisions read; the file's other four
  `readFileSync` lines are the import and the policy, plan and spec reads.
  Suites: `bun test packages/agentic-workflow/test/path-guard.engine.test.mjs`
  · exit 0 · 21 pass / 0 fail · 358 ms; `bun test
  packages/agentic-workflow/test/path-guard.run.test.mjs` · exit 0 · 12 pass /
  0 fail · 880 ms — every test far inside the shared 10 s per-test budget.
- **E11** — 2026-12-09, O10's validator, foreground. RED at the pre-amendment
  cell: bare `bun scripts/version-parity-gate.mjs` · exit 2 (usage) against
  the cell's stated `exits 0` (receipt B2). Amended:
  `bun scripts/lint-changeset.mjs .changeset/896-path-policy-first-records-block.md`
  · exit 0 · `ok 896-path-policy-first-records-block.md`; `bun
  scripts/version-parity-gate.mjs --content --base origin/main` · exit 0 ·
  `VERDICT: PASS` — the same two runs E6 records, now named by the cell.
- **E12** — 2026-12-09, A1 of `external-verify.md`: E8 qualified by
  measurement — `bun test scripts/corpus-delta-check.test.mjs` · exit 0 ·
  31 pass / 0 fail (suite 23.6 s) at the branch base `3370b7650` in a
  `mktemp -d` clone, and · exit 0 · 31 pass / 0 fail (suite 25.2 s) at head in
  this tree; the real-tree case E8 names passed within its 30 s budget in both
  runs, so the G1/G2 red is wall-clock conditioned on the gate's worker load:
  E8's "reproduced at base" holds under gate load, not on an idle box. Scratch
  clone removed after.
- **G3** — 2026-12-09, the gate after this correction batch at head
  `a76de8891` with this batch's SPEC edits in the worktree (ambient #885 keys
  cleared for the run, disclosed — with them set the pi leg reds exactly as E9
  records): `bun scripts/local-gate.mjs` · exit 1 · steps 1–17 all exit 0
  (projection, lineage *obligations declared (12)*, budgets *35 skills*,
  journal carrier, log immutability, identity, advisories) and root-suite red
  **only** on `scripts/corpus-delta-check.test.mjs` (35.0 s — its 30 s case
  under the 4-worker pool, E12's load-conditioned class, idle-green at both
  ends in this batch); fail-fast left steps 18–22 to two follow-ups:
  `bun scripts/run-root-suite.mjs <every suite except corpus-delta-check>` ·
  exit 0 · 154 PASS / 0 FAIL, and `bun scripts/local-gate.mjs --only
  crate-suite-bun,crate-suite-node,schema-node-compat,pi-node-compat,pi-compat-guard`
  · exit 0 · `PASS — 5 step(s) in 336s`. No red beyond the known corpus
  budget case.
- **L3** — 2026-12-09, the owner's second request on this PR, verbatim:
  "Fix F-a and F-b in this PR" (owner, translated from Spanish) — F-a and F-b are the ids the 2026-12-09 triage
  report gave the two no-issue findings (the `pre-execution-sensor` per-test
  budget under over-subscription, and the bare `version-parity-gate` cells in
  394/319); both land on this branch and this unit's ledgers (D6).
- **D6** — 2026-12-09, batch scope: S6 (F-a) is a carrier row in
  `scripts/test-timeout-allowlist.json`, re-measured under the condition that
  kills the case, because PE-013 shows the allowlist is the budget's only owner
  and a weakened assertion is forbidden (`IR3`); S7 (F-b) amends **two settled
  units' executed cells** — 394's O18 plus its P9 task line and 319's O13 — on
  the owner's L3 authority, the same in-place amendment B1/B2 needed, and the
  third half of 319's cell (`bun scripts/check-skill-context.mjs`, retired into
  `runner skill-context`) rides with it because leaving one stale command in a
  repaired cell would reopen the same blocker; the class's 616-cell census goes
  to `product-audit`, never into this unit (PE-014).
- **E13** — 2026-12-09, S6's frozen reproducer, foreground. Idle: `bun test
  scripts/pre-execution-sensor.test.mjs` · exit 0 · 25 pass / 0 fail, suite
  16.7 s, slowest case 1.56 s (`RS13: a plan receipt whose Product lineage moved
  is attributed to the parent`). Under the gate's own over-subscription
  condition — four concurrent four-worker root-gate runs on this six-core box,
  load 11.0 before / 18.2 after — `bun scripts/run-root-suite.mjs
  scripts/pre-execution-sensor.test.mjs` · exit 1 · `FAIL
  scripts/pre-execution-sensor.test.mjs (111.1s)`, 24 pass / 1 fail, that same
  case killed at **10045.14 ms** against the shared 10 s default: 6.4x its idle
  cost, zero assertion failures inside. A lighter 8-worker run of the
  spawn-heavy family measured 39.4 s, which is the inflation between the two.
- **E14** — 2026-12-09, S6's GREEN, same condition and heavier (load 19.9
  before / 26.6 after, four concurrent four-worker gate runs): with the
  allowlist row in place, `bun scripts/run-root-suite.mjs
  scripts/pre-execution-sensor.test.mjs` · exit 0 · `PASS
  scripts/pre-execution-sensor.test.mjs (126.8s)` — the declared 30 s per-test
  budget holds the case and the declared 240 s suite wall holds the 126.8 s
  wall that the shared 120 s bound would have killed. `readAllowlist` resolves
  the row to `timeoutMs: 30000` / `suiteTimeoutMs: 240000` (16 entries read) and
  `git diff -- '*.test.mjs'` names no line of that suite: the assertion set is
  untouched.
- **E15** — 2026-12-09, S7's cells, run as the amended text now reads, at head
  `bf28a29d9` plus this batch in the worktree: `bun
  scripts/version-parity-gate.mjs --content --base main` · exit 0 ·
  `VERDICT: PASS` (the same command on `origin/main` also exit 0; the pre-edit
  bare form was exit 2); `bun packages/agentic-workflow/bin/agentic-workflow.mjs
  skill-context` · exit 0 · `PASS context budgets: 35 skills` (the pre-edit
  `bun scripts/check-skill-context.mjs` was `Module not found`); `rg -c "until
  feature 41's" docs/LOGS.md` · exit 1 (no match, the cell's expected answer).
- **E16** — 2026-12-09, the class behind S7, measured rather than assumed: a
  read-only probe over every `docs/**/{planning-obligations,SPEC}.md` (`git
  ls-files docs`, `/tmp` script, removed after) found **616** ledger and task
  cells in **496** documents naming a `scripts/*.mjs` path that no longer exists
  — 2 839 mentions at cell level, 1 373 at file level across 986 docs, and 640
  files that still name the retired `bun scripts/check-skill-context.mjs`. Reported
  for `product-audit`; this unit repaired only the three cells its receipt
  named (D6).
- **E17** — 2026-12-09, `runner dimension-regression --base efd6131` · exit 0,
  the delivery having carried a review-surface change: `dimension-regression@1`
  — base `efd6131` (22 dimensions), head 22 dimensions, 1 changed review surface
  (`packages/agentic-workflow/src/findings-corpus/index.mjs`, the reader's
  file-set seam the corpus sweep now uses), carrier present. No dimension is
  added or retired, so the run itself is the receipt this leg asks for; G5
  records the same command from the gate.
- **P7** — 2026-12-09, the owner-ordered batch: the sensor suite's declared
  budget (E13/E14) and the three settled cells (E15), with the class's census
  recorded (E16).
- **G4** — 2026-12-09, the gate over this batch at head `bf28a29d9` with these
  bytes in the worktree (ambient #885 keys cleared for the run, disclosed — with
  them set the pi leg reds exactly as E9 records): `bun scripts/local-gate.mjs` ·
  exit 1 · steps 1–17 all exit 0 (workspace install, version-parity content,
  secret scan, temp hygiene, tmp gc, worktree guard, rigidity review, dependency
  pins, schema build, the projection, unit lineage *obligations declared (14)*,
  skill budgets, journal carrier, log immutability, identity, advisories) and
  root-suite red **only** on `scripts/corpus-delta-check.test.mjs` (39.6 s — its
  30 s case under the 4-worker pool, E12's load-conditioned class); fail-fast
- **P8** — 2026-12-09, the push-gate repair this batch carries: the journal
  carrier's correction chain (repaired forge-side at `efd61313`, two superseded
  fragments of one slot removed so the surviving correction is the slot's
  oldest), the writer rule that produced the fault (`--supersedes` naming a
  shared-slug fragment is refused while the conversation's own slot holds a
  fragment) and the corpus sweep's measurement (the reader accepts its bytes,
  the check keys a measurement by the two directory trees the reader walks and
  reuses what it already read). E17 is the review-surface receipt; G5 is the
  gate.
  left steps 18–22 to two follow-ups: `bun scripts/run-root-suite.mjs <every
  suite except corpus-delta-check>` · exit 0 · **154 PASS / 0 FAIL** (`PASS
  scripts/pre-execution-sensor.test.mjs (16.6s)` among them), and `bun
  scripts/local-gate.mjs --only
  crate-suite-bun,crate-suite-node,schema-node-compat,pi-node-compat,pi-compat-guard`
  · exit 0 · `PASS — 5 step(s) in 567s`. No red beyond the known corpus budget
  case.

## Next

The external verify ran — `external-verify.md`, 2026-12-09, NEEDS-DECISION
(B1, B2) — batch 1 repaired B1, B2 and A1 with A2 triaged no-action (D5), and
the owner's second request (L3) ordered F-a and F-b onto this same branch:
batch 2 closes them as S6/P7 (the sensor suite's re-measured budget, E13/E14)
and S7/P7 (the three settled-unit cells, E15), with the 616-cell class routed to
`product-audit` (E16). G4 is the gate over the batch; next: the owner's verdict
on this batch's head.

## References

- Issue [#896](https://github.com/gtrabanco/agentic-workflow/issues/896) —
  `Closes #896` in the PR body.
- Issue [#880](https://github.com/gtrabanco/agentic-workflow/issues/880) and
  `docs/fix/880-fold-path-guard/external-verify.md` finding `A5` — the receipt
  that filed this trigger, and its `D5` (the engine half stayed out of that
  fix unit).
- `docs/features/60-path-protection-guards/review-findings.md` `VF-4` — the same
  defect repaired on the pi side, the precedent for the union disposition.

## Branch

`fix/896-extract-fenced-block-first-only`

## Depends on

none — the one soft relation is #880, already merged.

## Regression scope

| Scenario | Proving check |
|---|---|
| A single-block unit still answers the same verdict before and after | `bun test packages/agentic-workflow/test/path-guard.engine.test.mjs`, `bun test packages/agentic-workflow/test/path-guard.run.test.mjs` exit 0 with every pre-existing case unchanged |
| The CLI's fixed block, exit codes and closed reasons are unchanged | `bun test scripts/path-protection.test.mjs` exits 0 |
| The receipt's `PATH-GUARD` facts, quote and route are unchanged | `bun test scripts/repair-receipt.test.mjs` exits 0 |
| A unit whose `decisions.md` carries several blocks answers as at base, when they were already read | the O7 differential over every `docs/**/decisions.md` carrying the marker |
| A unit with no records block still reads as no records | `bun test packages/agentic-workflow/test/path-guard.run.test.mjs` exits 0 (`no plan declaration…` and the empty-records cases) |
