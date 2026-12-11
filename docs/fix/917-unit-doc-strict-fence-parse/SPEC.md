---
type: fix
scope: small
roadmap_summary: Issue [#917](https://github.com/gtrabanco/agentic-workflow/issues/917) (S) — the block readers that consume `@n`-stamped record grammars paired fences tolerantly, so a nested opener closed a record early and a corrupt ledger read as `violations: []`; one strict reader now owns the pairing, `unbalanced-fence` / `nested-opener` are appended to the verifier's closed codes, and `unit-doc validate` sweeps the unit folder's records.
---

# fix/917-unit-doc-strict-fence-parse

> One-line: a fenced block whose first line is a contract id (`residual-promise@1`,
> `path-protection-records@1`, `doc-provenance@1`, …) is a **record** some command
> consumes — and the readers that consume records paired fences by toggling on any
> line that starts with a fence run, so a second opener inside a record closed it
> early and the corruption cascaded into whatever block followed. The pairing is
> now strict, the two failure classes are named, and the plan-close chokepoint
> refuses a unit whose records cannot be read unambiguously instead of answering
> `violations: []`.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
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

`#917` — tracked issue in the project's forge, label `bug`, severity recorded as
`field defect — a corrupt ledger survived two relay legs while the verifier
answered violations: []`. The PR closes it via `Closes #917`.

## Specs

Requirements, numbered `S#`, quoting the issue's own words verbatim. A later
correction appends its own id and never rewrites the line it corrects.

**S1 — strict mode for the consumed blocks, with two appended violation classes.**
> `Verify.mjs`'s block reader gains a strict mode for **consumed** blocks (the `@1`-stamped grammars it validates): an unterminated opener inside a consumed region, or a second opener before the current block closes, is a violation (`unbalanced-fence` / `nested-opener` class, appended to the closed violation-code vocabulary — never renamed).

**S2 — the carve-out is prose fences only.**
> A tolerance carve-out is allowed only for unconsumed prose fences (highlighting, code samples), which are not records.

**S3 — the violation is foldable without asking anybody.**
> The violation names the file and line of the offending opener so the fold is mechanical.

**S4 — the reproducer fails instead of passing.**
> 1. In any unit's `decisions.md`, open a ` ```text ` block, then nest a second ` ```text ` opener before closing the first, and leave a stray opener after the closing pair.
> 2. Run `runner unit-doc <slug> validate`.
> 3. Exit 0, `violations: []` — while a strict fence parse of the same file yields unclosed openers.

**S5 — the corruption stops cascading into the block that follows.**
> `violations: []` on a file whose consumed blocks are unreadable unambiguously; the corruption cascades into whatever block-follows reads next, silently rebinding grammars.

## Impact

- `packages/agentic-workflow/src/edit/Fences.mjs` — **new**, the one owner of the
  pairing rule. It implements the markdown rule the readers were approximating (a
  closing fence is a bare run of the same character, at least as long as the
  opener, with no info string; an unclosed fence runs to the end of the document),
  classifies each block as a **record** when its first content line is a contract
  id, and reports the two failure classes for records only.
- `packages/agentic-workflow/src/verify/Verify.mjs` — a sixth check,
  `consumed-fences`, appended to the receipt's `checks`: the document under
  verification plus the unit folder's sibling records (an injected `siblings`
  list, the same shape `headExists`/`pathExists` use — `verify` is doc-scoped, so
  a caller with no tree passes nothing and the check judges the document alone).
  No existing code is renamed and no existing check changes: `unbalanced-fence`
  and `nested-opener` are appended to the module's closed code set and the README
  row states them.
- `packages/agentic-workflow/src/residual-classify/index.mjs` — `parsePromises`
  stops toggling on any fence run and reads through the shared reader, so a
  nested opener no longer rebinds the block that follows; each fence defect on a
  `residual-promise@1` block is a `quarantined` row (the refusal input the
  function already declares), never a silent drop.
- `packages/agentic-workflow/bin/agentic-workflow.mjs` — `unit-doc <slug>
  validate` sweeps every `*.md` in the resolved unit folder through the same
  reader and appends a `consumed-fence <code>: <file>:<line>` violation, so the
  issue's reproduction step 2 refuses. The named high-risk item the computed tier
  cites is this file (`destructive`, module-level — the CLI carries the guard and
  journal writers); this unit adds one read-only sweep before the existing
  `violations` array is printed and touches no destructive path.
- `packages/agentic-workflow/README.md` — the `verify` and `unit-doc` rows state
  the sweep and the two appended codes.
- Suites: `packages/agentic-workflow/test/verify.test.mjs` (the verifier's),
  `scripts/obligations-invocation.test.mjs` (the plan-close chokepoint's, the file
  `docs/workflow/GATE_INVENTORY.md` cites) and `scripts/residual-classify.test.mjs`
  (the classifier's).
- `.changeset/917-unit-doc-strict-fence-parse.md` — the release intent (crate
  patch). `docs/ROADMAP.md` `## Fixes` row through `runner roadmap fixrow`,
  `docs/generated/**` through `runner docs-generate`.
- Consumers that are **not** touched: `path-policy.extractFencedBlocks` (the
  `path-protection-records@1` / `path-protection-plan@1` reader),
  `retention-declaration.readDeclaration` and `Verify.mjs`'s own `unfenced` /
  `inlineSpans` quote readers. Each already answers its own question; widening
  them without a consumer that needs it is the scope this unit refuses (see
  `## Non-goals`), and the pre-existing corpus instances those readers meet are
  recorded under `## Known pre-existing issues`.

## Surfaces

- `packages/agentic-workflow`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `runner verify <unit-doc-path>` (the CLI dispatch) | unchanged signature, exit contract and receipt shape; the receipt's `checks` gains `consumed-fences` and the refusal gains the two codes | delivered — the CLI case runs the real entry point over a fixture folder |
| `runner unit-doc <slug> validate` (the plan-close chokepoint) | the same `{ ok, violations }` envelope and exit code; the sweep is one more `violations` entry | delivered — `scripts/obligations-invocation.test.mjs` drives the real CLI, the file the gate inventory cites |
| `runner residual-classify <surface>` (the classifier) | unchanged document shape, states and exit codes; only the pairing a record is read through changes | delivered — `scripts/residual-classify.test.mjs` drives the real CLI |
| `phase-lint`'s planned-consumer cell (a `parsePromises` consumer) | unchanged: a `quarantined` row still refuses by name; a fence defect is now one more quarantine entry, so the refusal names a corrupt record instead of a guessed resolution | delivered — the pre-existing suite cases that pin `planned-consumer-quarantined` stay green; no wiring edit is needed because the shape is unchanged |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| Error states | a record that cannot be read unambiguously refuses by name and line; a verdict nobody fails on is the defect this unit closes | covered — `unit-doc validate` exits 1, `verify` exits 2, both naming `<file>:<line>` (O1–O5) |
| Observability | the operator who has to fold the corruption is told the file and the opener line, not the block index | covered — the message shape is asserted by both suites and stated in the README row (O5) |
| Security | no new input, no shell interpolation, no write: the sweep reads `*.md` in the unit folder the caller already resolved | covered — the reader is a pure string pass; the only filesystem read is `readdir` + `readFile` over the unit's own documents |
| Performance | one linear pass per document over lines already in memory; a unit folder holds a handful of `*.md` files | covered — no second parse and no regex backtracking; the reader is `O(lines)` |
| Accessibility, i18n-and-copy | not applicable — CLI output, English-only per the repository's standing rule | n/a — no user-facing rendering surface |

## Retirements

None — strictly additive. Every existing violation code keeps its name and its
exit semantics (`receipt-malformed-head`, `receipt-unknown-head`,
`receipt-future-date`, `obligations-open`, `section-missing`, `section-duplicate`,
`section-misordered`, `section-shape`, `provenance-invalid`,
`provenance-unpublished`, `provenance-newer-than-reader`,
`provenance-format-mismatch`, `provenance-grammar-mismatch`, `empty-document`,
`evidence-columns`, `progress-entry`, `log-kind`, `cited-path-missing`,
`cited-gate-unknown`); the README row keeps every one of them and appends the two
new ones. No command, flag, state, exit code or document section is removed. The
removal the pairing change does perform is internal: `parsePromises`' own
toggle loop is deleted in favour of the shared reader (one owner, never a second
copy).

## Non-goals

- **`path-policy.extractFencedBlocks`.** The `path-protection-records@1` and
  `path-protection-plan@1` reader walks from the marker line to the first
  fence-prefixed line and accepts an unterminated block at EOF. It is a
  second record reader and it meets six records in this repository's own corpus
  that this unit's reader now refuses (see `## Known pre-existing issues`), so
  widening it is a real follow-up — but it is a different consumer with its own
  refusal vocabulary (`malformed-declaration`) and S1 names the verifier's
  reader. Filed as an observation for the owner, not fixed here.
- **`retention-declaration.readDeclaration`.** It already fails closed on a
  missing closing fence (`the declaration block has no closing fence`); it does
  not detect a nested opener, and it is a `scripts/` gate step whose sibling suite
  pins the current message. Changing it is a gate-behaviour change nobody asked
  for in this unit.
- **`Verify.mjs`'s quote readers.** `unfenced` and `inlineSpans` answer "what is
  quoted here", where an unclosed fence legitimately swallows the tail (a quote's
  home). They stay tolerant by design; the new check is a separate read with a
  different question.
- **Rewriting the corpus.** The six unclosed `path-protection-records@1` blocks
  and the one nested `findings-ledger@1` opener this unit's scan finds are
  reported, not repaired: they are merged units nobody asked to re-cut, and the
  new check refuses them the moment a command reads them.
- **A second gate, flag, `--json` shape or exit code.** The usage block, the
  command list and the receipt contract id are unchanged.

## Risk tier

Computed by the crate's own classifier over this unit's declared paths at the
cut, copied verbatim, never written from memory.

- **Cut verdict** — `high` (`reason_kind: named-high-risk` — "2 path(s) touch a
  named high-risk surface: destructive (`packages/agentic-workflow/bin/agentic-workflow.mjs`
  · `../src/doc/retrieval.mjs` · (module-level))") · **Task Size** —
  `understood: true`, `contained_risk: named`, `resumable_from_diff: true`,
  `ceremony: unit-doc+review-change`, `verification: review-change`
- **Named high-risk item** — `destructive` on
  `packages/agentic-workflow/bin/agentic-workflow.mjs`: the CLI carries the guard
  and journal writers, and the classifier flags the module because those paths are
  present in it. This unit adds one read-only sweep to the `unit-doc validate`
  branch and a sibling list to the `verify` branch; it deletes nothing, writes
  nothing and touches no guard, journal or destructive path.
- The full review pass is the owner's external verification of this inline
  application (§4 of the local workflow), not a self-granted cycle.

## Acceptance criteria

- **AC1 (S1, unterminated)** — a consumed block whose opener never closes is a
  violation: `bun test packages/agentic-workflow/test/verify.test.mjs` exits 0 and
  the case `verify refuses a consumed block whose opener never closes` reports
  exactly one `unbalanced-fence` naming the opener line (O1).
- **AC2 (S1, nested)** — a second opener before the record closes is a violation:
  the same run reports `verify refuses a second opener inside a consumed block`
  passing, with one `nested-opener` naming the nested line and the record it sits
  in (O2).
- **AC3 (S1, never renamed)** — the two codes are appended, never substituted:
  the same suite keeps every pre-existing case green, and
  `rg -c 'receipt-malformed-head|obligations-open|cited-path-missing' packages/agentic-workflow/src/verify/Verify.mjs`
  still matches (O3).
- **AC4 (S2)** — a prose fence is tolerated: the same run reports
  `verify tolerates an unbalanced prose fence` passing for an unterminated
  ` ```js ` sample, and `verify refuses a record opener swallowed by a tolerated
  fence` passing for the one case the carve-out must not excuse (O4).
- **AC5 (S3)** — the violation is foldable: both codes' messages carry
  `<file>:<line>`, asserted by the same cases (O5).
- **AC6 (S4)** — the issue's reproducer refuses:
  `bun test scripts/obligations-invocation.test.mjs` exits 0 with
  `a corrupt consumed ledger refuses the plan-close op, naming the file and the opener line`
  and its balanced twin `a balanced consumed ledger keeps the plan-close op green`
  (O6).
- **AC7 (S5)** — the cascade is closed: `bun test scripts/residual-classify.test.mjs`
  exits 0 with `a nested opener never rebinds the block that follows` and
  `a fence defect on a promise block is quarantined, never dropped` (O7).
- **AC8 (regression)** — every balanced document keeps its verdict: over the
  350 unit folders this repository holds, the base revision and this change
  answer the same exit status and the same violation set; the verifier's
  receipt gains exactly one key, the `consumed-fences` check name, which
  `## Regression scope` declares (amended 2026-12-10 as measured — the
  cut-time wording said "answer identically", and a receipt that gains a
  declared check name is not byte-identical). **Amended 2026-12-10** (O8).
- **AC9 (documentation currency)** — the README's `verify` and `unit-doc` rows
  state the sweep and the two codes:
  `rg -c 'unbalanced-fence|nested-opener' packages/agentic-workflow/README.md`
  matches twice and `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context`
  prints `PASS` (O9).
- **AC10 (repository indexes)** — the `## Fixes` row and the projection are
  written by their writers: `runner roadmap fixrow` wrote the row,
  `runner roadmap-settle` prints `verdict PASS` and `runner docs-generate --check`
  exits 0 (O10).
- **AC11 (release intent)** — `.changeset/917-unit-doc-strict-fence-parse.md`
  declares the crate patch with its why:
  `bun scripts/lint-changeset.mjs .changeset/917-unit-doc-strict-fence-parse.md`
  exits 0 (O11).

## Future

none — nothing was deferred.

## Future cost

| Standing obligation | Who it binds |
|---|---|
| A fenced block whose first line is a contract id is a record: its fences pair strictly, and a reader that consumes a record reads it through `src/edit/Fences.mjs` rather than toggling on a fence run | every future reader of an `@n`-stamped grammar |
| `unbalanced-fence` and `nested-opener` are appended codes: a new check appends its own code to the verifier's closed set and never renames an existing one | every future `Verify.mjs` check and every consumer of its refusal text |
| A tolerance carve-out exists for prose fences only, and the one exception — a record opener swallowed by a tolerated fence — is a violation, because a record is never prose | every future reader that decides what a fence's content is |

## Applicable tests

The set is derived, never guessed: `runner test-impact --paths
packages/agentic-workflow/src/edit/Fences.mjs
packages/agentic-workflow/src/verify/Verify.mjs
packages/agentic-workflow/src/residual-classify/index.mjs
packages/agentic-workflow/bin/agentic-workflow.mjs` answers the suites below.

- `packages/agentic-workflow/test/verify.test.mjs` — the verifier's sibling suite:
  five new cases for S1/S2/S3 (the two failure classes, the prose carve-out, the
  swallowed record, and the corpus control), the pre-existing cases untouched.
- `scripts/obligations-invocation.test.mjs` — the plan-close chokepoint's suite
  `docs/workflow/GATE_INVENTORY.md` cites: two new cases (the reproducer's corrupt
  ledger refuses; the balanced twin passes).
- `scripts/residual-classify.test.mjs` — the classifier's suite: the pairing
  cases that pin S5 through the real CLI.
- The repo-wide gate (`bun scripts/local-gate.mjs`) and the crate suite run as
  their own validators; the differential against the base revision is E-measured.

## Known pre-existing issues

- **Six unterminated `path-protection-records@1` blocks and one nested
  `findings-ledger@1` opener in this repository's own corpus** —
  `docs/features/871-advanced-typescript-patterns/decisions.md:137`,
  `docs/features/67-serena-provisioning/decisions.md:47`,
  `docs/features/801-delta-corpus-pins/decisions.md:69`,
  `docs/features/28-evidence-grounded-spec-plan-review/decisions.md:1057`,
  `docs/fix/332-agents-md-split/decisions.md:51`,
  `docs/fix/local-suite-wall-load-fragility/decisions.md:3`, and
  `docs/features/37-phase-lint-script/planning-findings.md:72` — measured by the
  scan recorded in E2. **Does not affect** this unit's green state: no suite
  validates those folders, and the new check reports them the moment a command
  reads them. **Affects** the owner: they are the class this unit names, and a
  repair is a one-line closing fence per file, deliberately not taken here (see
  `## Non-goals`).
- **`path-policy.extractFencedBlocks` runs a record block to EOF** — it accepts
  an unterminated `path-protection-records@1` block copied verbatim to the end of
  the document. **Does not affect** this unit (it is not a caller of the reader
  this unit adds) and it is recorded as the follow-up the `## Non-goals` names.

## Tasks

- P1 — Cut this unit doc with its planning evidence, obligations and acceptance
  criteria; write the `## Fixes` row through the writer and the changeset
  (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/917-unit-doc-strict-fence-parse/SPEC.md` prints `verdict PASS`)
  (Implements: S1, S2, S3)
  - Relevant files: docs/fix/917-unit-doc-strict-fence-parse/SPEC.md, .changeset/917-unit-doc-strict-fence-parse.md
- P2 — Land the cases alone and observe them red against the tolerant pairing
  (validator: `bun test packages/agentic-workflow/test/verify.test.mjs scripts/obligations-invocation.test.mjs scripts/residual-classify.test.mjs` exits 1 with the new case names in the failure output)
  (Implements: S1, S2, S3, S4, S5)
  - Relevant files: packages/agentic-workflow/test/verify.test.mjs, scripts/obligations-invocation.test.mjs, scripts/residual-classify.test.mjs
- P3 — Land the strict reader and wire it: `Verify.mjs`'s `consumed-fences` check,
  `unit-doc validate`'s folder sweep, `parsePromises`' shared read, and the README
  currency in the same commit (validator: `bun test packages/agentic-workflow/test/verify.test.mjs scripts/obligations-invocation.test.mjs scripts/residual-classify.test.mjs` exits 0 with the new cases green)
  (Implements: S1, S2, S3, S4, S5)
  - Relevant files: packages/agentic-workflow/src/edit/Fences.mjs, packages/agentic-workflow/src/verify/Verify.mjs, packages/agentic-workflow/src/residual-classify/index.mjs, packages/agentic-workflow/bin/agentic-workflow.mjs, packages/agentic-workflow/README.md
- P4 — Regenerate the projections and settle the indexes
  (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0 and `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle` prints `verdict PASS`)
  (Implements: S1)
  - Relevant files: docs/ROADMAP.md, docs/generated/
- P5 — Verify the unit and hand it over: the differential against the base
  revision, the obligation validators in the foreground and the repo gate
  (validator: `bun scripts/local-gate.mjs` prints `PASS`)
  (Implements: S1, S2, S3, S4, S5)
  - Relevant files: docs/fix/917-unit-doc-strict-fence-parse/SPEC.md

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | repository | the readers that consume a `@n`-stamped record pair fences by toggling on **any** line that starts with a fence run, so an opener carrying an info string closes the record early: `residual-classify`'s `parsePromises` uses `/^\s*(\`{3,}\|~{3,})/` and flips `fence` on every match, `path-policy`'s `extractFencedBlocks` walks to the first ``` ``` ```-prefixed line, and `retention-declaration`'s `readDeclaration` accepts only a bare ``` ``` ``` but has no nested-opener rule | `packages/agentic-workflow/src/residual-classify/index.mjs` (`parsePromises`), `packages/agentic-workflow/src/path-policy.mjs` (`extractFencedBlocks`), `scripts/retention-declaration.mjs` (`readDeclaration`), `packages/agentic-workflow/src/verify/Verify.mjs` (`unfenced`, `inlineSpans`) | current | O1, O2, O7, D1 |
| PE-002 | repository | the issue's reproduction step 2 cannot pass today, and not only because of pairing: `unit-doc <slug> validate` reads the resolved `SPEC.md` plus the sibling `planning-obligations.md`, and never opens `decisions.md` at all — so no fence defect in a decisions ledger can reach its `violations` array | `packages/agentic-workflow/bin/agentic-workflow.mjs` (the `unit-doc` `validate` branch) | current | O6, AC6, D2 |
| PE-003 | measurement | the reproducer is red at this head: a throwaway `docs/fix/917-corrupt-ledger/` fixture carrying the issue's corrupt `decisions.md` answers `{"ok": true, "violations": []}` with exit 0 from `unit-doc 917-corrupt-ledger validate --dir <fixture>` | the probe recorded in E1 | current | O6, AC6 |
| PE-004 | measurement | the class has live instances in this repository's own corpus: a one-off strict scan of 1485 markdown documents under `docs/` plus `AGENTS.md` finds 6 unterminated consumed blocks and 1 nested opener (the paths in `## Known pre-existing issues`), and 0 false positives for the carve-out rule (a record opener swallowed by a tolerated fence) outside those 7 | the scan recorded in E2 | current | O4, O8, AC4, AC8 |
| PE-005 | tool-behaviour | markdown's own pairing rule is the strict rule: "The closing code fence must use the same character as the opening fence", "must be at least as long as the opening fence", "Closing code fences cannot have info strings", and "Unclosed code blocks are closed by the end of the document" — so a fence-run line inside an open block that is not a bare same-character run of sufficient length is a **second opener**, never a closer | `https://spec.commonmark.org/0.31.2/#fenced-code-blocks` (read this session) | current | O1, O2, O4, D1 |
| PE-006 | repository | a record is identifiable without a contract list: every consumed grammar stamps its block with `<name>@<n>` as the block's first line (`doc-provenance@1`, `residual-promise@1`, `path-protection-records@1`, `retention-declaration@1`, `findings-ledger@1`, `spec-requirement@1`, …), and the generation is not fixed at 1 (`tier-cost@2`) — so the reader matches `^[a-z][a-z0-9-]*@[0-9]+$` and carries no second inventory to drift | the `normative-surfaces@1` `grammar` cells (AGENTS.md) and `docs/workflow/TIER_COST.md` (`tier-cost@2`) | current | O1, O4, D3 |
| PE-007 | repository | the verify violation codes are not published by the schema package: `rg -n 'receipt-malformed-head' packages/agentic-workflow-schema/src` answers nothing, so the closed set lives in `Verify.mjs` plus its README row — appending a code is a module edit and a README edit, never a schema version bump | `packages/agentic-workflow/src/verify/Verify.mjs`, `packages/agentic-workflow/README.md` (`verify` row) | current | O3, O9 |
| PE-008 | repository | `parsePromises` already declares `quarantined` as its refusal input ("never silently dropped") and `phase-lint` consumes it (`planned-consumer-quarantined`), so a fence defect can be reported through the existing channel without a new field or vocabulary | `packages/agentic-workflow/src/residual-classify/index.mjs` (`parsePromises`), `packages/agentic-workflow/src/runner/sensors/phase-lint.mjs` (`specByReferenceFindings`) | current | O7, AC7 |
| PE-009 | environment | the worktree runs bun `1.4.6-canary.1+a2ad925ac` with the workspace installed (`bun install` · 169 packages), so the suites run bun-first with the node fallback the gate pins | the probe recorded in E1 | current | O8, P5 |
| PE-010 | repository | `Verify.mjs` already injects its repo context instead of assuming one (`headExists`, `pathExists`, `rootHasDir`, `gateKnown`, all `null` under `--no-git` and reported as skipped), so the sibling-record sweep follows the same contract: injected, absent by default, and absent from `checks` is never a silent pass | `packages/agentic-workflow/src/verify/Verify.mjs` (module header and `verifyUnitDoc`) | current | O1, AC1, D4 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, PE-001, PE-005 | a consumed block whose opener never closes is a violation — `unbalanced-fence`, one per record, carrying the opener's file and line | P1 | P3 | execute-phase | `bun test packages/agentic-workflow/test/verify.test.mjs` exits 0 and the case `verify refuses a consumed block whose opener never closes` is reported passing with exactly one `unbalanced-fence` | the case name and the code in an E line | verified |
| O2 | S1, PE-005 | a second opener inside a consumed block before it closes is a violation — `nested-opener`, carrying the nested line and the record it sits in | P1 | P3 | execute-phase | the same command exits 0 and the case `verify refuses a second opener inside a consumed block` is reported passing | the case name and the code in an E line | verified |
| O3 | S1, PE-007 | the two codes are appended to the closed set, never renamed: every pre-existing code keeps its name, its message and its exit semantics | P1 | P3 | execute-phase | `bun test packages/agentic-workflow/test/verify.test.mjs` exits 0 with every pre-existing case unchanged and `rg -c 'receipt-malformed-head\|obligations-open\|cited-path-missing' packages/agentic-workflow/src/verify/Verify.mjs` matches | the suite readout and the `rg` count in an E line | verified |
| O4 | S2, PE-004, PE-006 | a fenced block that is not a record is prose: its imbalance, its info string and its nesting are not judged — with one exception, a record opener swallowed by a tolerated fence, which is `nested-opener` | P1 | P3 | execute-phase | `bun test packages/agentic-workflow/test/verify.test.mjs` exits 0 and the cases `verify tolerates an unbalanced prose fence` and `verify refuses a record opener swallowed by a tolerated fence` are reported passing | both case names in an E line | verified |
| O5 | S3 | the violation is foldable without asking: its message names the file and the offending opener's line | P1 | P3 | execute-phase | the same suite exits 0 and its assertions read `<file>:<line>` out of both codes' messages | the asserted strings in an E line | verified |
| O6 | S4, PE-002, PE-003 | the issue's reproduction step 2 refuses: `unit-doc <slug> validate` over a unit folder whose `decisions.md` carries the corrupt record exits 1 with the fence violation, and the balanced twin folder still exits 0 | P1 | P3 | execute-phase | `bun test scripts/obligations-invocation.test.mjs` exits 0 with `a corrupt consumed ledger refuses the plan-close op, naming the file and the opener line` and `a balanced consumed ledger keeps the plan-close op green` reported passing | both case names and the CLI exit codes in an E line | verified |
| O7 | S5, PE-008 | the corruption stops cascading: a nested opener no longer rebinds the block that follows, and a fence defect on a `residual-promise@1` block is a `quarantined` row rather than a dropped one | P1 | P3 | execute-phase | `bun test scripts/residual-classify.test.mjs` exits 0 with `a nested opener never rebinds the block that follows` and `a fence defect on a promise block is quarantined, never dropped` reported passing | both case names in an E line | verified |
| O8 | regression scope, PE-004 | every balanced document keeps its verdict: the base revision and the change answer the same exit status and the same violation set over the unit corpus, and the verifier's receipt gains exactly the declared `consumed-fences` check name (amended 2026-12-10 as measured — the cut-time cell said "0 deltas", and a declared check name is a delta the regression scope already names) | P1 | P3, P5 | execute-phase | the differential harness over the base modules and the change reports 0 exit-status and 0 violation-set deltas over the 350 unit folders (the only receipt delta is the appended check name), and `bun test packages/agentic-workflow/test/verify.test.mjs scripts/obligations-invocation.test.mjs scripts/residual-classify.test.mjs` exits 0 | the differential table and the suite readout in an E line | verified |
| O9 | S1, documentation currency, PE-007 | the surfaces that state the rule name it in the same change: the crate README's `verify` and `unit-doc` rows | P1 | P3 | execute-phase | `rg -c 'unbalanced-fence\|nested-opener' packages/agentic-workflow/README.md` matches twice and `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` prints `PASS` | the count and the budget verdict in an E line | verified |
| O10 | repository indexes | the `## Fixes` row is written by its writer and the projections regenerate from the tree | P1 | P1, P4 | execute-phase | `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle` prints `verdict PASS` and `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0 | both verdicts in an E line | verified |
| O11 | release intent | a changeset declares the crate's patch and its body carries the why | P1 | P1 | execute-phase | `bun scripts/lint-changeset.mjs .changeset/917-unit-doc-strict-fence-parse.md` exits 0 | the lint output in an E line | verified |

## Triaged steps

> Verbatim from `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-route
> --triage 917-unit-doc-strict-fence-parse`:

```text
TRIAGE — 917-unit-doc-strict-fence-parse (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/917-unit-doc-strict-fence-parse
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/917-unit-doc-strict-fence-parse/ (charter → docs/fix/917-unit-doc-strict-fence-parse/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 917-unit-doc-strict-fence-parse P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/917-unit-doc-strict-fence-parse/status.md then dispatch_relay(packet: ".agentic-workflow/relays/917-unit-doc-strict-fence-parse", leg: "1") as the final action · legs: 6 = 5 phases + 1 coherence review
```

The lane runs inline (the owner's local apply workflow, `docs/workflow/LOCAL_MODE.md`):
no Relay packet is cut, the `relay-next`/`relay-seam` addendum is not acted on, and
the review step is the owner's external verification.

**One step-list disagreement, recorded not resolved by this unit:** triage answers
`tests: tests n/a` while this document declares four test-bearing surfaces. The
cause is the detector, not the document — `triageFacts`
(`packages/agentic-workflow/src/runner/unit-route.mjs`) decides `tests` with
`/n\/a/i.test(testsBody)` over the whole `## Applicable tests` section, and the
`bin/agentic-workflow.mjs` path every command-carrying unit cites contains the
characters `n/a` (`bi`**`n/a`**`gentic-…`). The owner's ordered procedure for this
application (tests first, §6 of the local workflow) therefore governs the tasks,
and the tasks below keep the tests step. The detector is an observation for the
owner; this unit does not edit the router.

**Resolved 2026-12-11 (the owner's second correction wave, `## Log` P7/E12):**
the owner directed the detector's repair onto this same PR, and the red-first
pair (`3f15bb079` → `6a3970da1`) landed it — the detector now reads lines, never
the whole body, and this unit's live triage carries the tests step (E12). The
block above stays as the dated record of what the detector answered at the cut;

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-10, the issue, verbatim:
  ````md
  ### What's broken

  `Verify.mjs` (the unit-doc verifier) reads ledgers like `decisions.md` through its fenced-block reader, but the read is not strict about fence balance: a ledger whose ```` ```text ```` blocks are unbalanced (nested content swallowed, a stray opener after a record) parses "successfully" as a sequence of blocks where two openers never close, and the pairing only balances by accident. In field data (montra-hr, unit 02-days-off-request) a corrupted `residual-promise@1` block in `decisions.md` — assumptions prose nested inside the block plus a stray second opener — survived **two relay legs** while `runner unit-doc validate` returned `violations: []` throughout. The review (R2, F3) had to establish the defect by strict fence-parsing the inherited file itself (12 "blocks", two unclosed).

  The workflow's fail-closed posture (typed envelopes, refusal receipts) expects a consumed ledger to fail loudly when it cannot be parsed unambiguously; today the verifier mixes a tolerant read with a strict schema, so corruption reads as "not a violation".

  ### Detected in

  montra-hr (workflow v5.0.1), unit 02-days-off-request: corruption introduced before leg 6, found only at review attempt R2 (2026-12-10, finding F3), folded in `fd29d75`-class docs commit by the review leg itself.

  ### Expected behaviour

  - `Verify.mjs`'s block reader gains a strict mode for **consumed** blocks (the `@1`-stamped grammars it validates): an unterminated opener inside a consumed region, or a second opener before the current block closes, is a violation (`unbalanced-fence` / `nested-opener` class, appended to the closed violation-code vocabulary — never renamed).
  - A tolerance carve-out is allowed only for unconsumed prose fences (highlighting, code samples), which are not records.
  - The violation names the file and line of the offending opener so the fold is mechanical.

  ### Actual behaviour

  `violations: []` on a file whose consumed blocks are unreadable unambiguously; the corruption cascades into whatever block-follows reads next, silently rebinding grammars.

  ### Reproduction

  1. In any unit's `decisions.md`, open a ```` ```text ```` block, then nest a second ```` ```text ```` opener before closing the first, and leave a stray opener after the closing pair.
  2. Run `runner unit-doc <slug> validate`.
  3. Exit 0, `violations: []` — while a strict fence parse of the same file yields unclosed openers.
  ````
- **P1** — 2026-12-10, the unit cut with its planning evidence, eleven obligations, eleven acceptance criteria and the pasted triage block; the `## Fixes` row written by `roadmap fixrow` (and the pre-existing `## Features` row 917 marked `in-progress · carried by fix #917` by `roadmap rowUpsert`, the shape fixes #858/#890 already use), the changeset linted · `f3f51ba32`.
- **E1** — 2026-12-10, the environment and the reproducer at the cut: `bun install` · 169 packages installed · `bun --version` · `1.4.6-canary.1+a2ad925ac`; a throwaway `docs/fix/917-corrupt-ledger/` fixture carrying the issue's corrupt `decisions.md` (a `residual-promise@1` record with prose nested inside it and a second opener) answers `{"ok": true, "violations": []}` with **exit 0** from `unit-doc 917-corrupt-ledger validate --dir <fixture>` — the issue's reproduction step 3 reproduced, and step 2's command never opened `decisions.md` at all (PE-002, PE-003, PE-009).
- **E2** — 2026-12-10, the corpus scan the carve-out rests on: `src/edit/Fences.mjs` read every markdown document under `docs/` plus `AGENTS.md`, `README.md` and `CHANGELOG.md` — **1488 documents, 7 violations** — six unterminated `path-protection-records@1` records (`docs/features/871-advanced-typescript-patterns/decisions.md:137`, `docs/features/67-serena-provisioning/decisions.md:47`, `docs/features/801-delta-corpus-pins/decisions.md:69`, `docs/features/28-evidence-grounded-spec-plan-review/decisions.md:1057`, `docs/fix/332-agents-md-split/decisions.md:51`, `docs/fix/local-suite-wall-load-fragility/decisions.md:3`) and one nested `findings-ledger@1` opener (`docs/features/37-phase-lint-script/planning-findings.md:72`), with **0** false positives for the prose carve-out and 0 for the swallowed-record rule (PE-004, PE-005).
- **P2** — 2026-12-10, the cases landed alone, observed red · `74ec79770`.
- **E3** — 2026-12-10, the red run over the tolerant pairing: `bun test packages/agentic-workflow/test/verify.test.mjs` · **exit 1 · 25 pass / 5 fail** (the unterminated record, the second opener, the swallowed record, the balanced control and the CLI sweep — the prose-tolerance case is green by construction, the guard on the carve-out the others demand); `bun test scripts/obligations-invocation.test.mjs` · **exit 1 · 9 pass / 1 fail** (the corrupt ledger passes with `violations: []`); `bun test scripts/residual-classify.test.mjs` · **exit 1 · 25 pass / 2 fail** (PF1 binds the record after a corrupt one to the wrong pair; PF2 finds no quarantine at all) (S1–S5).
- **P3** — 2026-12-10, the strict reader plus its four wirings and the README currency in one commit · `50f96c2a5`.
- **E4** — 2026-12-10, the suites observed green: `bun test packages/agentic-workflow/test/verify.test.mjs` · **exit 0 · 30 pass / 0 fail**; `bun test scripts/obligations-invocation.test.mjs` · **exit 0 · 10 pass / 0 fail**; `bun test scripts/residual-classify.test.mjs` · **exit 0 · 27 pass / 0 fail** — every pre-existing case unchanged (O1–O5, O7, O9).
- **E5** — 2026-12-10, the differential against the base revision (`git archive f3f51ba32`, the same `node_modules`): 350 unit folders, three commands. `verify <SPEC>` × 350 — **0 exit-status deltas, 0 violation-set deltas**, 29 receipt deltas and every one of them the `checks` array gaining `consumed-fences` (the declared key). `unit-doc <slug> validate` × 350 — **7 deltas, every one a `consumed-fence` violation added and nothing else**: `332-agents-md-split` (ok → refused), `67-serena-provisioning` (ok → refused), `871-advanced-typescript-patterns` (ok → refused) and the four already-red folders `local-suite-wall-load-fragility`, `28-evidence-grounded-spec-plan-review`, `37-phase-lint-script`, `801-delta-corpus-pins` (refused → refused, one violation more). `residual-classify` × 5 recorded surfaces (`applyRecord`, `evidence_addRow`, `sectionBounds`, `parsePromises`, `parseTasks`) — **identical documents** (O8, AC8).
- **P4** — 2026-12-10, the projection regenerated by its emitter · `9ba02b28b`.
- **E6** — 2026-12-10, the indexes, the projection and the release intent, all through their writers: `roadmap fixrow` · `Receipt: pass`; `docs-generate` · `Files: 1 written · 0 deleted · 2 unchanged` + `verdict: PASS`; `docs-generate --check` · `3 checked · 0 missing · 0 stale · 0 orphaned` + `verdict: PASS`; `roadmap-settle` · `verdict: PASS`, 348 unit docs; `bun scripts/lint-changeset.mjs .changeset/917-unit-doc-strict-fence-parse.md` · `ok`; `runner skill-context` · `PASS context budgets: 35 skills` (O9, O10, O11, AC9–AC11).
- **E7** — 2026-12-10, the repo gate (`bun scripts/local-gate.mjs`, the ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` / `NAN_API_KEY` variables stripped per issue #885, no gate exception taken): steps 1/22–17/22 green (`log-immutability` PASS over the 4 commits, `journal-carrier`, `identity-resolved`, `skill-context-budgets`), **FAILED at `root-suite`**: 154 suites PASS, 5 FAIL, and each one reproduced on the base checkout at `f3f51ba32` under the same box (load 11–17, four sessions) — `scripts/index-document.test.mjs` (`duplicate Fixes rows (issue keys): 873`, identical at base, the #843 class), `scripts/next-step-ranking.test.mjs` (`Reason codes are from the closed set` and `the emitted envelope is a valid Envelope v2 document` time out at the 5 s per-test budget, identical at base), `scripts/phase-lint.test.mjs` (`SUITE TIMEOUT` at its 240 s allowlisted bound; the same suite **169 pass / 0 fail in 149.7 s** run alone on this head, so the bound is the box's load), `scripts/roadmap-settle.test.mjs` (`the live tree is green` times out at its per-test budget, identical at base), `scripts/setup-env.test.mjs` (two 5 s probes: the `--check` subprocess at the repo root and the `--doctor` carrier, identical at base). Reported, never excused: no bound widened, no test edited, and none of the five touches a path this change edits.

- **E8** — 2026-12-10, the gate re-run on the final head (after the README row and this evidence landed): `bun scripts/local-gate.mjs` · **FAILED at `root-suite`** again, with **16 of 23 steps green** and **one** failing suite instead of five — `scripts/index-document.test.mjs` (`duplicate Fixes rows (issue keys): 873`, identical on the base checkout; the row pair is the one issue #843's class records) — so fail-fast stopped the dispatch before its range-bound and crate/pi steps. The five-suite red E7 reports is the earlier head under a heavier box; the surviving red is that one pre-existing suite.
- **E9** — 2026-12-10, the steps E8's fail-fast never reached, run explicitly and in the foreground: `bun scripts/local-gate.mjs --only crate-suite-bun,crate-suite-node,dimension-regression,schema-node-compat,pi-node-compat,pi-compat-guard,corpus-delta-check,push-identity` · **PASS — 5 step(s) in 1147s** (`crate-suite-bun` 354 s, `crate-suite-node` 593 s, `schema-node-compat` 37 s, `pi-compat-guard` 149 s, `pi-node-compat` 162 s; the three range-bound steps were dropped with no `--push-base`, exactly as the hook drops them). `runner dimension-regression --base a91802bb6` · `verdict | not-applicable` (0 changed review surfaces). So every step this change can reach is green, and the one red is a roadmap row pair neither this unit's writer nor its reader touches.

- **L2** — 2026-12-10, the owner's follow-up ask, verbatim: "Create the PR".
- **E10** — 2026-12-10, the push and the pull request: `git push -u origin HEAD` refused twice on the push-time hook at `scripts/index-document.test.mjs` (`duplicate Fixes rows (issue keys): 873`) — reproduced on the clean base checkout, so it is the pre-existing red the #843/#921 units own and not this change's; every step this change reaches is green (E4, E6, E9), so the push used the hook's own documented hatch (`AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1`, which requires recording why in the PR) after `PUSH IDENTITY — ok: 6 commit(s) verified`. Branch pushed; **PR #924** opened against `main` with `Closes #917`, the gate disclosure and the per-criterion evidence table. The row stays `in-progress` while the PR is open — `roadmap-settle`'s `pr-url-unsettled` rule is why this document names the PR by number, not by URL.

- **L3** — 2026-12-11, the owner's second correction wave (the findings the 2026-12-11 external verify named and no issue carried): two `fix-in-unit` rows landed on this branch, both red-first.
- **P6** — 2026-12-11, `extractFencedBlocks` pairs strictly: the records/plan reader rides `src/edit/Fences.mjs` (`UnreadableRecord` carries the `unbalanced-fence` / `nested-opener` code and the opener's line; the parsers map it to their own `malformed-declaration`); the fenceless legacy shape (the engine suite's bare-body calls) keeps working, and #896's dispositions hold — the declaration is one block, the records union every balanced block · red `7f17a0bbe`, green `548cc2f10`.
- **E11** — 2026-12-11, the pairing validators in the foreground: `bun test packages/agentic-workflow/test/path-policy.strict-pairing.test.mjs` · **exit 0 · 5 pass / 0 fail**; `bun test packages/agentic-workflow/test/path-guard.engine.test.mjs` · **exit 0 · 21 pass / 0 fail**; the crate suite (`bun run test`) · 103 suites PASS; `test:node` · 103 suites PASS; the real-CLI differential (scratch, removed after): an unterminated `path-protection-records@1` block answers `PATH-GUARD pass — approved` at base and `PATH-GUARD fail — malformed-declaration` at head — the corruption is named, never silently complete (the row the #896 comment records).
- **P7** — 2026-12-11, the triage detector reads lines, never the whole body: `/n\/a/i` over the whole `## Applicable tests` section matched the character run `n/a` inside `bin/agentic-workflow.mjs` ("bi**n/a**gentic..."), triaging a tests-declared unit as `tests: tests n/a` and skipping the tests step; a line whose own text is the mark is the only n/a reading now · red `3f15bb079` (fixture 57 keeps the field shape pinned), green `6a3970da1`.
- **E12** — 2026-12-11, the detector validators in the foreground: `bun test scripts/unit-route.test.mjs` · **exit 0 · 66 pass / 0 fail**; the live triage of this very unit answers `Steps: plan, implement, tests, evidence, review, docs` — the tests step this document declares is present, and the pasted triage block above is now the dated record of what the detector answered at the cut.
- **P8** — 2026-12-11, the crate README and this unit's indexes re-checked through their own writers: `roadmap-settle` · `verdict PASS`; `docs-generate --check` · PASS (the projection regenerates from the tree).

## Next

The owner's verdict on the applied change, on PR #924. Nothing in this unit is
self-approved: the obligation rows are flipped only on foreground validators, and
the external verification is the owner's. The PR body carries the gate
disclosure (`index-document`'s pre-existing duplicate `#873` rows blocked the
push-time hook) and the per-criterion evidence table.

## References

Issue [#917](https://github.com/gtrabanco/agentic-workflow/issues/917) · the
verifier's introducing unit, [260-subagent-first-execution](../260-subagent-first-execution/SPEC.md) ·
the plan-close chokepoint's unit, [842-obligations-verdict-late-fire](../842-obligations-verdict-late-fire/SPEC.md) ·
the classifier's unit, [438-residual-classify](../438-residual-classify/SPEC.md) ·
the closest sibling, [892-dimension-regression-wrapped-log](../892-dimension-regression-wrapped-log/SPEC.md) ·
`skills/pre-execution-review/references/LEDGERS.md` (the ledger shapes) ·
`docs/workflow/GATE_INVENTORY.md` (the suite that carries the chokepoint).

## Branch

`fix/917-unit-doc-strict-fence-parse`

## Depends on

none — independent.

## Regression scope

| Scenario | Proof |
|---|---|
| a balanced unit folder keeps its `unit-doc validate` verdict (`{"ok": true, "violations": []}`) | the differential harness over the base `bin` and the change on every merged unit folder, plus `a balanced consumed ledger keeps the plan-close op green` |
| a document whose fences are all balanced keeps its `verify` receipt codes, `checks` and exit code — the one added key is the `consumed-fences` check name | `bun test packages/agentic-workflow/test/verify.test.mjs` with every pre-existing case unchanged, and the 892 unit folder verified at both revisions |
| a `residual-promise@1` ledger read today as `andamio` still classifies `andamio` | the differential harness over `classify` for every recorded promise surface, plus the pre-existing `scripts/residual-classify.test.mjs` cases |
| a fenced verbatim quote in a `## Log` still never counts as an entry, and `inlineSpans` still never sees inside a fence | the pre-existing `verify.test.mjs` fence cases stay green (the quote readers are untouched) |
