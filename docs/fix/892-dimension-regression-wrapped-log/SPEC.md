---
type: fix
scope: small
roadmap_summary: Issue [#892](https://github.com/gtrabanco/agentic-workflow/issues/892) (S) — the `dimension-regression` evidence predicate read one physical `## Log` line, so a receipt whose `runner dimension-regression` mention wrapped onto a continuation line stayed invisible even after it was committed; the reader now judges the whole entry (a fenced quote is still never an entry, so a quoted sample is never a run), and the suite pins the wrapped shapes beside every unwrapped form.
---

# fix/892-dimension-regression-wrapped-log

> One-line: the evolution-regression gate's log reader treated `## Log` as a list of
> physical lines, so an entry whose receipt text wrapped onto its continuation line
> carried the id on one line and the mention on the other — the gate answered
> `evidence | none` for a receipt the operator had written and committed. The reader
> judges the entry the grammar actually declares, and the wrapped shape stops being
> a state the gate cannot see.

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

`#892` — tracked issue in the project's forge, label `bug`, severity recorded as
`low (cosmetic / docs) — workflow friction, no correctness impact on the states
the gate can distinguish today`. The PR closes it via `Closes #892`.

## Specs

Requirements, numbered `S#`, quoting the issue's own words verbatim. A later
correction appends its own id and never rewrites the line it corrects.

**S1 — a receipt that wraps onto a second physical line is read once committed.**
> A receipt wrapped across two physical lines, once committed, answers `evidence | <path>` and `verdict | clean`, with a suite case in `scripts/dimension-regression.test.mjs`.

**S2 — every unwrapped form keeps the behaviour it has today.**
> The unwrapped forms keep their behaviour: the suite's existing cases stay green.

## Impact

- `packages/agentic-workflow/src/dimension-regression/index.mjs` — the log reader
  behind both predicates (`recordsRun` for the evidence leg, `decisionNames` for
  the `dimension-dropped` leg). `logLines` becomes an entry reader: a bullet line
  matching `LOG_LINE` opens an entry and its body runs to the next entry bullet,
  the next heading, or a blank line that is not an indented continuation. Both
  predicates read the entry's whole text, so a mention on a continuation line
  counts and neither predicate can drift from the other. A fenced block is dropped
  before the read, the way the repository's other log reader drops it, so a quoted
  sample of a receipt is never a receipt.
- `scripts/dimension-regression.test.mjs` — the gate's sibling suite, the carrier
  the gate inventory names. Seven new cases (the issue's two-line shape, the
  markdown shape the live corpus carries, the same receipt through the real CLI,
  the entry boundary a following entry must not cross, the decision leg over a
  wrapped `D` line, and the two fence cases that keep a quoted sample out of the
  evidence leg); the twenty pre-existing cases stay untouched.
- `packages/agentic-workflow/README.md` — the `dimension-regression` row states
  that the receipt is an entry, not a physical line.
- `skills/runner-contract/references/RUNNER.md` — the runtime command row gains the
  same one-line statement (the shipped contract a target project reads).
- `.changeset/892-dimension-regression-wrapped-log.md` — the release intent (crate
  patch). `docs/ROADMAP.md` `## Fixes` row through `runner roadmap fixrow`,
  `docs/generated/**` through `runner docs-generate`.
- No consumer parses the reader or the report: `rg -n 'dimension-regression'
  packages/agentic-workflow/src/runner/sensors/` answers nothing (PE-005), so the
  corrected read is internal to the gate and its suite.

## Surfaces

- `packages/agentic-workflow`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `runner dimension-regression` (the CLI dispatch) | unchanged signature, report shape and exit contract; only what the predicate reads changes | delivered — the CLI case `the CLI finds a committed receipt that wraps` runs the real entry point |
| `local-gate` step `dimension-regression` (push-range step) | unchanged wiring `runner.dimension-regression`, `pushBase: true` | delivered — no edit to `scripts/local-gate.mjs`; the step reads the same module |
| `scripts/dimension-regression.test.mjs` (the gate inventory's declared carrier) | the seven new cases land in the file the inventory row names | delivered — `docs/workflow/GATE_INVENTORY.md` `file` cell unchanged, `prose-gate-inventory` still resolves |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| Error states | the refusal still exits 1 with one fixed block and a usage error still exits 2 | covered — the suite's exit assertions; no new exit code |
| Observability | the operator who wraps a receipt is no longer told to record a run that exists | covered — the evidence leg reads the entry (O1, O2) |
| Security | no new input, no shell interpolation, no new filesystem or git read | covered — the change is pure string work over text already read |
| Performance | the reader is one linear pass over the same text; the entry body costs the continuation lines it already split | covered — no added allocation class beyond the entry join (PE-006) |
| Accessibility, i18n-and-copy | not applicable — a CLI report, English-only per the repository's standing rule | n/a — no user-facing rendering surface |

## Retirements

None — strictly additive. No token, flag, finding code or report line is removed:
`missing-reverification-evidence`, `dimension-dropped` and `carrier-missing` keep
their names and their exit semantics, and the `evidence |` line keeps its three
renderings. The one boundary this unit draws is internal and new: an entry's body
is bounded so a later entry's mention can never satisfy an earlier one (O3).

## Non-goals

- The other `## Log` readers. `unit-doc-phases.mjs#parseLog` (the `log-kind@1`
  reader the phase linter and the router use) and `Verify.mjs` keep their own
  one-line read: S1–S2 name this gate's predicate, and widening a second reader
  without a use case that needs it is the scope this unit refuses. Recorded under
  Known pre-existing issues so the omission is a reason, not a gap.
- The `## Log` section bound. The reader stays whole-document, exactly as it is
  today, so no unit doc that a predicate reads today stops being read. Narrowing
  it to the section is a behaviour change nobody asked for.
- Any second gate, vocabulary, flag or exit code. No `--json` is added and the
  usage block is unchanged.
- Reflowing existing `## Log` lines. The corpus stays as written; the reader meets
  it where it is.

## Risk tier

Computed by the crate's own classifier over this unit's declared paths at the
cut, copied verbatim, never written from memory.

- **Cut verdict** — `standard` (`reason_kind: executable-content` — 2 paths carry
  executable content: `packages/agentic-workflow/src/dimension-regression/index.mjs`,
  `scripts/dimension-regression.test.mjs`) · **Task Size** — `understood: true`,
  `contained_risk: contained`, `resumable_from_diff: true`, `ceremony: unit-doc`,
  `verification: gates` · **signals** — `[]` (`ceremony tier classify --paths …`)
- **Named high-risk item** — none — not a high-tier unit

## Acceptance criteria

- **AC1 (S1)** — a committed receipt whose mention wraps onto a continuation line
  is found: `bun test scripts/dimension-regression.test.mjs` exits 0 with the case
  `a wrapped receipt is read once committed`, asserting `evidence` = the doc path
  and `verdict: "clean"` for the issue's exact two-line shape and for the
  blank-line-separated form (O1).
- **AC2 (S1, reproduction steps 1–3)** — the issue's reproducer passes end to end:
  the same command exits 0 with `the CLI finds a committed receipt that wraps`,
  which commits the two-line receipt in a fixture repo and asserts
  `^evidence \| docs/fix/z-evidence/SPEC.md$` and `^verdict \| clean$` from the
  real CLI (O2).
- **AC3 (S1)** — the entry boundary holds: the same command exits 0 with
  `a wrapped entry never borrows the next entry's mention`, asserting that an `E`
  entry with no mention followed by a `P` entry that names the gate stays
  `evidenceState: "none"` and refuses (O3).
- **AC4 (S2)** — every unwrapped form keeps its behaviour: the same command exits
  0 with all twenty pre-existing cases passing, the suite's total reported
  `27 pass / 0 fail` (O4).
- **AC5 (S1, the shared reader)** — the decision leg reads the same entry: the
  same command exits 0 with `a wrapped decision still names the retirement`,
  asserting `dimension-dropped` is cleared by a `D` line whose named id sits on
  the continuation line (O5).
- **AC6 (repository indexes)** — the `## Fixes` row and the projection are written
  by their writers: `runner roadmap fixrow` wrote the row with topic
  `dimension-regression-wrapped-log` and status `in-progress`, `runner
  roadmap-settle` prints `verdict PASS` and `runner docs-generate --check` exits 0
  (O6).
- **AC7 (release intent)** — `.changeset/892-dimension-regression-wrapped-log.md`
  declares the crate patch and its body carries the why: `bun
  scripts/lint-changeset.mjs .changeset/892-dimension-regression-wrapped-log.md`
  exits 0 (O7).
- **AC9 (S1, the quote rule)** — a fenced block is never an entry, so a quoted
  sample is never a receipt: the same command exits 0 with `a receipt quoted
  inside a fenced block is not a receipt` and `a fenced sample never opens an
  entry and never borrows its fence's neighbor` (O9).
- **AC8 (documentation currency, S1)** — the three prose surfaces that state the
  rule name the wrapped read in the same change: the module header, the crate
  README row and the runner-contract row — `rg -n 'wrap' <the three files>` matches
  each of them, and `runner skill-context` still prints `PASS` (O8).

## Future

none — nothing was deferred.

## Future cost

| Standing obligation | Who it binds |
|---|---|
| A log receipt is an entry, not a physical line: a reader that judges a `## Log` mention reads the entry's body, so a wrapped receipt is a fact the gate can see | every future predicate over the unit doc's `## Log` |
| An entry's body is bounded by the next entry: a later line's mention never satisfies an earlier entry | every future reader that widens a log entry's body |
| A fenced block is a quote's home: text inside one never counts as a receipt, so quoting a sample can never stand in for running it | every future predicate over a document that quotes command output |

## Applicable tests

The set is derived, never guessed: `runner test-impact --paths
packages/agentic-workflow/src/dimension-regression/index.mjs
scripts/dimension-regression.test.mjs` answers `TEST IMPACT — targeted`
(E6). The sibling suite is the carrier the gate inventory names; the derived
suites that read the same surfaces (the crate's contract suites, the docs
readers) run through the root gate.

- `scripts/dimension-regression.test.mjs` — the gate's sibling suite: seven new
  cases for S1 (the wrapped shapes, the entry boundary, the decision leg and the
  fence rule), and the twenty pre-existing cases are the S2 proof.
- `scripts/single-repo-leaks.test.mjs` — derived, not chosen: the census reads the
  crate's command surfaces, and the reader change is a surface of that module.
- The unit-doc readers (`phase-lint`, `unit-lineage --stage plan`,
  `scaffold-contract authoring`) and the gate-bearing docs surfaces (`runner
  skill-context`, `runner prose-gate-inventory`) run as validators of their own
  obligations; the repo-wide gate is E8.

## Known pre-existing issues

- **The other `## Log` readers keep their one-line read** — `parseLog`
  (`packages/agentic-workflow/src/runner/unit-doc-phases.mjs`) reads
  `- **<kind><n>**` per physical line, so a wrapped `P`/`E` entry's continuation
  text is not part of the line it reports, and `Verify.mjs` reads the same shape.
  **Does not affect** this unit: both read the id line for a token, not a mention
  that can wrap, and neither is a caller of the reader this unit changes.
  Recorded for the owner — widening them is a separate unit with its own use case.
- **The head-side dimension table is read from the working tree** while the base
  side is read at the commit — a pre-existing asymmetry from unit 590.
  **Does not affect** this unit (neither revision read is touched) and it is
  tracked as issue #893, whose own unit owns the repair.

## Tasks

- P1 — Cut this unit doc with its embedded planning ledgers and write the
  `## Fixes` row through the writer (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/892-dimension-regression-wrapped-log/SPEC.md` prints `verdict PASS`)
  (Implements: S1, S2)
- P2 — Land the cases alone and observe them failing on the missing
  behaviour (validator: `bun test scripts/dimension-regression.test.mjs` exits 1 with the five new case names in the failure output)
  (Implements: S1)
- P3 — Implement the entry reader and ship the prose currency in the same commit
  (validator: `bun test scripts/dimension-regression.test.mjs` exits 0 with 27 pass / 0 fail)
  (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow/src/dimension-regression/index.mjs, packages/agentic-workflow/README.md, skills/runner-contract/references/RUNNER.md
- P4 — Write the release intent and regenerate the projections (validator:
  `bun scripts/lint-changeset.mjs .changeset/892-dimension-regression-wrapped-log.md` exits 0 and `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0)
  (Implements: S2)
- P5 — Verify the unit and hand it over: the differential against the base
  revision, the obligation validators, the repo gate (validator: `bun scripts/local-gate.mjs` prints `PASS`)
  (Implements: S1, S2)
  - Relevant files: docs/fix/892-dimension-regression-wrapped-log/SPEC.md, docs/ROADMAP.md

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | repository | both predicates of this gate read one physical line per log entry: `logLines` maps every line matching `LOG_LINE` to `{ id, body: line }`, so the id and the mention must share the physical line | `packages/agentic-workflow/src/dimension-regression/index.mjs` (`LOG_LINE` line 84, `logLines`, `recordsRun`); the defect recorded in `docs/fix/886-dimension-regression-refusal/SPEC.md` § Known pre-existing issues | current | O1, O3, O5, AC1 |
| PE-002 | repository | the defect has live instances in this repository's own corpus: of 5310 `[EDG]` entries across 341 unit docs, 1884 span more than one physical line and 2 carry their `dimension-regression` mention on a continuation line only (`docs/fix/596-test-relevance-sweep/SPEC.md` E16, E21) — measured by a one-off scan of `docs/fix/*/SPEC.md` and `docs/features/*/SPEC.md` (the same body rule this unit implements: stop at a blank line, a heading, or the next entry bullet) | the scan reproduced in E1; the two entries read at this head | current | O1, AC1, D1 |
| PE-003 | repository | the grammar already declares multi-line entries: the unit-doc template's own `## Log` example puts the `L1` quote in a fenced block on continuation lines, and every `E` line in the corpus that outgrew one line continues indented | `docs/fix/_TEMPLATE/SPEC.md` § Log (the `L1` example), `rg -n '^- \*\*E' docs/fix/*/SPEC.md` sample | current | O1, D2 |
| PE-004 | repository | the repository's own `log-kind@1` reader spells "a new entry starts here" as `- **<KIND><n>**` for any kind (`LOG_LINE` above `parseLog`), not as the narrower `[EDG]` set this module matches — so the entry terminator is the broad token shape, and the `[EDG]` set stays the filter on which entries count | `packages/agentic-workflow/src/runner/unit-doc-phases.mjs` (`LOG_LINE`, `parseLog`) | current | O3, D3 |
| PE-005 | repository | nothing outside this module and its suite reads the reader, the report or the finding codes: the codes are local strings, no schema vocabulary publishes them, and no sensor consumes the block | `rg -n 'missing-reverification-evidence' packages/agentic-workflow-schema/src packages/agentic-workflow/src/runner/sensors/` → 0 hits | current | O2, O8 |
| PE-006 | tool-behaviour | the change needs no git behaviour: the module already reads each doc's working text and its committed text (`readTree`, `git show HEAD:<rel>`) as raw file bytes, so a wrapped entry arrives whole whichever side is judged | `packages/agentic-workflow/src/dimension-regression/index.mjs` (`readTree`, `readCommit`); the CLI fixture case commits the wrapped receipt and reads it back | current | O2, AC2 |
| PE-007 | tool-behaviour | a markdown list item's continuation may be indented (two or more spaces) or lazy (unindented), and a blank line followed by an indented line is still the same item (a loose list) — measured shapes in the corpus: 1884 multi-line entries, 12 of them continuing lazily, 74 continuing after a blank line | the scan in E1; CommonMark list-item continuation (`https://spec.commonmark.org/0.31.2/#list-items`, read this session) | current | O1, D2 |
| PE-008 | environment | the worktree runs bun `1.4.6` with the workspace installed, so the suite runs bun-first with the node fallback the gate pins | `bun install --frozen-lockfile` · 169 packages installed; `bun --version` · `1.4.6` (E1) | current | O4, P5 |
| PE-009 | repository | the repository's own `## Log` reader is fence-aware: `parseLog` skips a fenced block's delimiters and content before it looks for an entry, so "text inside a fence is not a log line" is the house rule this reader was the only one to break | `packages/agentic-workflow/src/runner/unit-doc-phases.mjs` (`FENCE_OPEN`, `closesFence`, `parseLog`) | current | O9, D4 |
| PE-010 | repository | without the fence rule the body read over-matches: a probe of this unit's own document — whose `L1` quotes the issue verbatim, and that quote carries an entry-shaped sample of the receipt — answers `evidenceState: committed` / `clean` on the interim reader (the body rule alone) while the same document answers `none` / `refused` on the fence-aware reader and on the base reader, so the fence rule is what keeps a quoted sample from standing in for a run | the probe in E10: `git show d98fdb8c4:packages/agentic-workflow/src/dimension-regression/index.mjs` + this document's text | current | O9, AC9, D4 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, PE-002 | a committed receipt whose `runner dimension-regression` mention sits on a continuation line answers `evidence` = the doc path and `verdict: "clean"` — in the issue's two-line shape and in the blank-line-separated loose-list shape | P1 | P3 | execute-phase | `bun test scripts/dimension-regression.test.mjs` exits 0 and the case `a wrapped receipt is read once committed` is reported passing | the case name and the assertion readout in an E line (E3) | planned |
| O2 | S1 (reproduction steps 1–3), PE-006 | the issue's reproducer passes end to end through the real CLI: a fixture repo whose committed unit doc carries the wrapped receipt answers `^evidence \| docs/fix/z-evidence/SPEC.md$` and `^verdict \| clean$` with exit 0 | P1 | P3 | execute-phase | the same command exits 0 and the case `the CLI finds a committed receipt that wraps` is reported passing | the case name and the emitted block in an E line (E3) | planned |
| O3 | S1, PE-004 | an entry's body never crosses the next entry: an `E` entry without a mention followed by a `P` entry that names the gate stays `evidenceState: "none"` and the range refuses | P1 | P3 | execute-phase | the same command exits 0 and the case `a wrapped entry never borrows the next entry's mention` is reported passing | the case name and its refused assertion in an E line (E3) | planned |
| O4 | S2, regression scope | every unwrapped form keeps its behaviour: the twenty pre-existing cases pass unchanged and the suite reports no failure | P1 | P3 | execute-phase | `bun test scripts/dimension-regression.test.mjs` exits 0 with `27 pass / 0 fail` | the suite's pass/fail readout in an E line (E3) | planned |
| O5 | S1 (the shared reader) | the decision leg judges the same entry: a `D` line whose named dimension id sits on the continuation line still clears `dimension-dropped`, so the two predicates cannot disagree about what an entry says | P1 | P3 | execute-phase | the same command exits 0 and the case `a wrapped decision still names the retirement` is reported passing | the case name in an E line (E3) | planned |
| O6 | repository indexes | the `## Fixes` row is written by its writer (topic `dimension-regression-wrapped-log`, status `in-progress`) and the projections regenerate from the tree | P1 | P1, P4 | execute-phase | `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle` prints `verdict PASS` and `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0 | both verdicts in an E line (E7) | planned |
| O7 | release intent | a changeset declares the crate's patch and its body carries the why | P1 | P4 | execute-phase | `bun scripts/lint-changeset.mjs .changeset/892-dimension-regression-wrapped-log.md` exits 0 | the lint output in an E line (E7) | planned |
| O8 | S1, documentation currency | the three prose surfaces that state the rule name the wrapped read in the same change: the module header, the crate README row and the runner-contract row | P1 | P3 | execute-phase | `rg -n 'wrap' packages/agentic-workflow/README.md skills/runner-contract/references/RUNNER.md packages/agentic-workflow/src/dimension-regression/index.mjs` matches all three files and `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` prints `PASS` | the matches and the budget verdict in an E line (E5) | planned |
| O9 | S1, PE-009, PE-010 | a fenced block is a quote's home, never an entry's: a receipt-shaped sample inside one is not a receipt, and it neither opens an entry nor extends the entry above it | P1 | P3 | execute-phase | `bun test scripts/dimension-regression.test.mjs` exits 0 and the cases `a receipt quoted inside a fenced block is not a receipt` and `a fenced sample never opens an entry and never borrows its fence's neighbor` are reported passing | both case names in an E line (E10) | planned |

## Triaged steps

> Verbatim from `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-route
> --triage 892-dimension-regression-wrapped-log` after the doc was cut:

```
TRIAGE — 892-dimension-regression-wrapped-log (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/892-dimension-regression-wrapped-log
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/892-dimension-regression-wrapped-log/ (charter → docs/fix/892-dimension-regression-wrapped-log/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 892-dimension-regression-wrapped-log P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/892-dimension-regression-wrapped-log/status.md then dispatch_relay(packet: ".agentic-workflow/relays/892-dimension-regression-wrapped-log", leg: "1") as the final action · legs: 6 = 5 phases + 1 coherence review
```

The lane runs inline (the owner's local apply workflow): no Relay packet is cut
for this unit and the `relay-next`/`relay-seam` addendum is not acted on — the
review step is the owner's external verification, and the deterministic readers
(`phase-lint`, `unit-lineage`, `scaffold-contract`, `roadmap-settle`,
`docs-generate --check`) still run over the document.

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-09, the issue, verbatim:
  ````md
  **Checked:** backlog sweep 2026-12-08 — `gh issue list --state all --limit 300` filtered on `recordsRun|wrapped|physical line` → no open or closed issue owns this defect; `rg -n 'recordsRun|logLines'` over the tree → only this repository's `docs/fix/886-dimension-regression-refusal/SPEC.md` known-issue record and the module itself; `runner doc --query` degraded (`unavailable-embeddings-not-indexed`), so grep was the exhaustive fallback (AC21).

  ## What's broken

  The `dimension-regression` evidence predicate reads one physical line per `## Log` entry (`LOG_LINE` / `recordsRun`), so a receipt whose `runner dimension-regression` mention wraps onto the next physical line is invisible even after it is committed. The operator recorded the run, committed it, and the gate still answers `evidence | none` with `verdict | refused` — the same two-step confusion issue #886 fixed for the uncommitted state, in the wrapped shape.

  ## Detected in

  External verify of `fix/886-dimension-regression-refusal` (2026-12-08): the unit recorded this under *Known pre-existing issues* ("`recordsRun` reads one physical Log line"); reproduced at `09f1b0d14` in a `mktemp -d` fixture.

  ## Reproduction steps

  1. In a fixture repo, commit a unit doc whose `## Log` carries the receipt split across two physical lines:

     ```md
     - **E1** — 2026-12-08,
       `runner dimension-regression --base x` · exit 0 · clean
     ```

  2. Commit the line.
  3. Run `bun packages/agentic-workflow/bin/agentic-workflow.mjs dimension-regression --root <fixture> --base <rev>`.

  ## Expected behaviour

  `evidence | docs/fix/z-evidence/SPEC.md` / `verdict | clean` — a committed receipt the grammar intends to match is found.

  ## Actual behaviour

  `evidence | none` / `verdict | refused` with `missing-reverification-evidence`.

  ## Root cause (if known)

  `packages/agentic-workflow/src/dimension-regression/index.mjs` — `LOG_LINE` matches `- **<id>**` per physical line and `recordsRun` requires the id and the `runner dimension-regression` mention on the same line; a continuation line carries the mention without the id. Pre-existing before #886, whose Non-goals recorded it ("a repair would change the reader's grammar, which S1–S10 do not ask for").

  ## Acceptance criteria

  - [ ] A receipt wrapped across two physical lines, once committed, answers `evidence | <path>` and `verdict | clean`, with a suite case in `scripts/dimension-regression.test.mjs`.
  - [ ] The unwrapped forms keep their behaviour: the suite's existing cases stay green.

  ## Rollback strategy (if known)

  Revert the reader change; local to the module and its suite.

  ## Severity

  low (cosmetic / docs) — workflow friction, no correctness impact on the states the gate can distinguish today.

  ## Depends on

  none

  ## Surfaces

  - `surface-unknown`
  ````

## Next

Hand the unit over to the owner as the external verifier: the diff, the closed
obligation ledger and the verification block are the handoff (§8), and the
verdict is theirs.

## References

Issue [#892](https://github.com/gtrabanco/agentic-workflow/issues/892) · the unit
that detected it and recorded the defect,
[886-dimension-regression-refusal](../886-dimension-regression-refusal/SPEC.md)
(§ Known pre-existing issues) · the gate's introducing unit,
[590-coverage-gap-audit](../../features/590-coverage-gap-audit/SPEC.md) · the
wrapped entries this reader meets in this repository's own corpus,
[596-test-relevance-sweep](../596-test-relevance-sweep/SPEC.md) (E16, E21) ·
`docs/workflow/GATE_INVENTORY.md` (its row) ·
`skills/pre-execution-review/references/LEDGERS.md` (the ledger shapes).

## Branch

`fix/892-dimension-regression-wrapped-log`

## Depends on

none — independent.

## Regression scope

| Scenario | Verified by |
|---|---|
| A range touching no review surface still answers `not-applicable` | the suite case `a range touching no review surface is not-applicable, never a pass` (O4) |
| A review surface touched with no recorded run still refuses `missing-reverification-evidence` | the suite cases `adding a dimension without the recorded run is refused` and `the CLI refuses a pushed range that adds a dimension without the run` (O4) |
| An unwrapped committed receipt still renders `evidence \| <path>` and exits 0 | the CLI case `the CLI is clean once the unit records the re-verification run` (O4) |
| The uncommitted-vs-none distinction (#886) holds | the suite cases `no evidence line names the commit-first requirement`, `uncommitted evidence is refused naming the commit step`, `the #874 reproducer reports uncommitted, not none` (O2, O4) |
| A dropped dimension still needs its `D` line, and an uncommitted one still never clears it | the suite cases `dropping a prior dimension is refused unless a D line names it` and `an uncommitted decision line never clears a dropped dimension` (O4) |
| A tree without the carrier still refuses `carrier-missing` | the suite case `S7: an absent carrier is named instead of compared` (O4) |
| The CLI argument contract is unchanged (`--root`, `--base`, `--remote`, no base = `not-applicable`) | the suite cases `the CLI without a base is not-applicable, never a pass` plus the usage path (exit 2) (O4) |
