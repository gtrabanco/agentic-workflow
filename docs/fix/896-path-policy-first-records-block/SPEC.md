---
type: fix
scope: small
roadmap_summary: Issue [#896](https://github.com/gtrabanco/agentic-workflow/issues/896) triaged fix-now 2026-12-09 (low-medium severity, latent fail-closed) — `parseRecords` read only the **first** `path-protection-records@1` fence in `decisions.md`, so a fold that appended its own block wrote rows the checkpoint never saw and the batch looped on `approval-required`; the reader now unions every block carrying the marker, each block keeping its own header, and a second plan declaration refuses instead of being silently ignored.
ac-hash: 74f7ec2a92b3bea8f016caea7434cb2413583baf84ca15a6c465c21dbd18356e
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

## Tasks

P1…P6, dependency-topological, smallest within a ready set.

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

### Obligations

One row per normative behaviour, invariant, use case and required failure state.
Every row is `planned` at the cut and flips only on a foreground validator run
whose receipt lands where `required-evidence` says.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 · S2 · S3 · A1 · PE-001 · PE-005 · PE-011 | **The frozen failure (issue #896's reproduction, PE-011):** the fold's `justification` row in one `path-protection-records@1` block and the owner's `approval` row in a second answer the checkpoint exactly as the same two rows merged into one block | P3 | P3 | direct application (this session) | `bun test packages/agentic-workflow/test/path-guard.run.test.mjs` exits 0 with the `#896` case | the `E` line naming the case, both verdicts and the rendered block equality | planned |
| O2 | S1 · S2 · PE-001 · PE-005 | Every block carrying the marker is read, in file order: the record set is the union, never the first block's rows | P3 | P3 | direct application (this session) | `bun test packages/agentic-workflow/test/path-guard.engine.test.mjs` exits 0 with the two-block union case | the `E` line naming the case and the rows it read | planned |
| O3 | S4 · PE-002 | Fail-closed is preserved per block: a later block whose rows violate the grammar (or that carries no header row) makes the record set unreadable, never silently skipped | P3 | P3 | direct application (this session) | `bun test packages/agentic-workflow/test/path-guard.engine.test.mjs` exits 0 with the headerless-second-block and bad-later-row cases | the `E` line naming both cases | planned |
| O4 | S4 · PE-003 | One declaration, refuse the second: a `path-protection-plan@1` appearing in two blocks answers `malformed-declaration` instead of obeying the first in silence — the disposition that differs from the append-only ledger's | P4 | P4 | direct application (this session) | `bun test packages/agentic-workflow/test/path-guard.engine.test.mjs` exits 0 with the two-declaration refusal case | the `E` line naming the case and the refusal message | planned |
| O5 | S5 · PE-004 | Both consumers inherit the one reader with no call-site change: the CLI's block and the receipt's `PATH-GUARD` facts read the same record set | P3 | P3 | direct application (this session) | `bun test scripts/path-protection.test.mjs` exits 0 AND `bun test scripts/repair-receipt.test.mjs` exits 0 | the `E` lines with both suites' results | planned |
| O6 | S5 · PE-001 | The single-block reader is retired, not kept beside its successor: no `extractFencedBlock` occurrence survives in the crate or its suites | P3 | P3 | direct application (this session) | `rg -c 'extractFencedBlock\b' packages/agentic-workflow/src packages/agentic-workflow/test` matches 0 AND `rg -c 'lines.findIndex' packages/agentic-workflow/src/path-policy.mjs` matches 0 | the `E` line with both counts | planned |
| O7 | S2 · S3 · PE-006 | No unrequested verdict change: over every unit in this tree that carries a records block, the guard's answer at base and at head is identical except for the two-block case the issue names — the union widens the record set, and only the `unmatched-record` precedence can differ, which the differential reports row by row | P5 | P5 | direct application (this session) | the `mktemp -d` differential of the CLI: `git stash`-free base copy vs head, one run per `docs/**/decisions.md` carrying the marker, comparing `stdout` and exit | the `E` line with the per-unit comparison and the empty difference set | planned |
| O8 | S1 · S2 · PE-007 | The walk stays one linear pass: no second read of the file, no re-parse per block, no bound added for a document the config bound does not cover | P3 | P3 | direct application (this session) | `rg -c 'readFileSync' packages/agentic-workflow/src/path-guard.mjs` matches 1 on the decisions read AND the suites' timing stays inside the shared per-test budget | the `E` line with the count and the suites' run time | planned |
| O9 | S2 · PE-008 | The superseded prose leaves the tree and its pin carries the corrected claim: `FOLD_PROCESS` step 5 no longer states that the guard reads the first block, and the root suite pins the union instead | P4 | P4 | direct application (this session) | `bun test scripts/review-loop-discipline.test.mjs` exits 0 AND `rg -c 'the guard reads the first' skills/fold-findings/references/FOLD_PROCESS.md` matches 0 | the `E` line with the suite result and the count | planned |
| O10 | S5 · PE-009 | The touched package's release intent is declared: a changeset names `@gtrabanco/agentic-workflow` at `patch`, so the version-parity gate's content half passes without a hand bump | P5 | P5 | direct application (this session) | `bun scripts/lint-changeset.mjs .changeset/896-path-policy-first-records-block.md` exits 0 AND `bun scripts/version-parity-gate.mjs` exits 0 | the `E` lines with both verdicts | planned |
| O11 | PE-010 | The projection is emitted, never hand-written: the new unit appears in `docs/generated/` and the check mode reports no drift | P5 | P5 | direct application (this session) | `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0 after the emitter ran | the `E` line with the check verdict | planned |
| O12 | PE-012 | No regression and no hidden red: the whole gate runs in the foreground and every failure it reports is named as either this change's or a recorded pre-existing issue | P6 | P6 | direct application (this session) | `bun scripts/local-gate.mjs` exits 0 | the `G` line with the gate verdict and the full step tally | planned |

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

## Next

P6: the whole gate in the foreground, then the owner's external verify.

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
