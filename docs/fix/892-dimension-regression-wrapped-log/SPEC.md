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

**S3 — fix the three triaged findings in this same PR (owner ask, 2026-12-09).**
> "Arregla 1,3 y 5 en esta misma PR" — findings 1, 3 and 5 of the correction
> turn's triage table, which resolved to: (1) the schema suite's 50 ms F99
> refusal bound flakes under ambient load (observed 53.41 ms at base, 71.76 ms
> and 61.03 ms at head over byte-identical dist); (3) `scripts/unit-route.test.mjs`
> F6 pins an empty stderr, which the feedback contract legitimately fills when
> the run passes `FEEDBACK_START_AFTER_MS`; (5) `Verify.mjs`'s receipt head check
> never reads an entry's continuation lines — a `G`/`R` receipt whose HEAD sha
> wraps is never resolved, and a truncated sha without `…` passes silently,
> voiding the 2026-09-24 fabricated-mark rule this check declares to enforce.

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
  reader the phase linter and the router use) keeps its own one-line read, so
  widening even a second reader without a use case that needs it is the scope
  this unit refuses. **Amended 2026-12-10** — `Verify.mjs` was widened in P8
  (the owner's "arregla 1, 3 y 5" ask, S3/AC12), so this Non-goal now names
  only `parseLog`; the omission of the remaining reader is a reason, not a
  gap.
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
- **AC10 (S3, the F99 bound)** — the measured wall-clock assertion in
  `packages/agentic-workflow-schema/test/verification-preflight.test.mjs` holds
  a bound that reproduces at the 95th percentile of a loaded box, not a corner:
  `cd packages/agentic-workflow-schema && node --test test/verification-preflight.test.mjs`
  exits 0 across repeated runs under ambient load, and the bound's `reason`
  cell in the same file cites its measurement (O10).
- **AC11 (S3, the F6 threshold)** — `scripts/unit-route.test.mjs`'s F6 case no
  longer assumes the run is faster than the feedback threshold: the same case
  (or its environment setup) makes the threshold immaterial, and
  `bun test scripts/unit-route.test.mjs` exits 0 with the case green under a
  deliberately slowed run (O11).
- **AC12 (S3, the Verify receipt head)** — `verify` reads an `R`/`G` receipt's
  whole entry: a receipt whose `HEAD <40-hex>` sits on a continuation line is
  resolved against the repo (no `receipt-malformed-head`), a truncated sha on
  either line is refused, and the entry-boundary rule matches the
  dimension-regression reader — `bun test packages/agentic-workflow/test/verify.test.mjs`
  exits 0 with the new cases green and the pre-existing ones untouched (O12,
  O13).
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

- **`parseLog` keeps its one-line read** — `parseLog`
  (`packages/agentic-workflow/src/runner/unit-doc-phases.mjs`) reads
  `- **<kind><n>**` per physical line, so a wrapped `P`/`E` entry's continuation
  text is not part of the line it reports. **Repaired for `Verify.mjs` by P8**
  (2026-12-10, S3/AC12): the receipt checks now read the whole entry, the same
  rule the dimension-regression reader implements — only `parseLog` keeps the
  one-line read. **Does not affect** this unit for `parseLog`: it reads the id
  line for a token, not a mention that can wrap, and it is not a caller of the
  reader P1–P3 change. Recorded for the owner — widening `parseLog` is a
  separate unit with its own use case.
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
- P6 — Re-measure the F99 refusal bound from loaded-box data and re-state it with
  its reason in the suite (validator: `cd packages/agentic-workflow-schema && node --test test/verification-preflight.test.mjs` exits 0 across repeated runs under ambient load)
  (Implements: S3)
  - Relevant files: packages/agentic-workflow-schema/test/verification-preflight.test.mjs
- P7 — Make the F6 stderr pin threshold-immaterial without weakening its stdout
  and exit assertions (validator: `bun test scripts/unit-route.test.mjs` exits 0 with F6 green under a deliberately slowed run)
  (Implements: S3)
  - Relevant files: scripts/unit-route.test.mjs
- P8 — Teach `Verify.mjs`'s receipt checks the whole-entry read (the same entry
  rule the dimension-regression reader implements): wrapped shas resolved,
  truncated shas refused on any line, entry boundary respected (validator:
  `bun test packages/agentic-workflow/test/verify.test.mjs` exits 0 with the new cases green and every pre-existing case unchanged)
  (Implements: S3)
  - Relevant files: packages/agentic-workflow/src/verify/Verify.mjs, packages/agentic-workflow/test/verify.test.mjs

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
| PE-011 | measurement | the F99 50 ms bound is a corner, not a distribution: the same refusal measured 53.41 ms (base clone), 71.76 ms and 61.03 ms (head), 92.24 ms under deeper load — always with `dist/` byte-identical across trees | the correction turn's repeated runs, recorded in the external-verify addendum and E13 | current | O10, AC10 |
| PE-012 | repository | the feedback contract prints `feedback: start/done` lines to stderr once a run crosses `FEEDBACK_START_AFTER_MS` = 250 ms (`packages/agentic-workflow/src/feedback/index.mjs:54`), and `unit-route --help` wall time crossed it under load (294 ms in the failed gate run; 531–1555 ms in the correction turn's probes) — the stderr contract is legitimate behavior, not noise | `packages/agentic-workflow/src/feedback/index.mjs` (the threshold and the stderr rule); the probes in E13 | current | O11, AC11 |
| PE-013 | repository | `Verify.mjs`'s receipt checks (`extractLogLines` + `checkReceipts`) iterated the Log's **physical lines**, and a 15-entry corpus scan found the head sha on a continuation line in 15 wrapped `G` entries (`docs/features/591-skill-discovery/SPEC.md` G4, `docs/features/728-gate-receipt-producer/SPEC.md` G1/G2 among them) — those shas are never collected nor resolved; the truncated-sha guard (`/[0-9a-f]{4,39}…/u`) fires only on the `…` shape, so a 9-hex prefix without `…` (`HEAD 9addb0bc9`) never reaches `SHA_40` and passes silently. **Repaired by P8 (2026-12-10)** — `checkReceipts` now reads whole entries; this row records the finding it implements, not the current shape | the scan in E14; `git show 728-gate-receipt-producer/SPEC.md` G1 line reading `HEAD 9addb0bc9`; the P8 suite cases (E15) | current | O12, O13, AC12 |
| PE-014 | repository | the entry-boundary rule this unit's own reader already implements (`logEntries`: stop at the next entry bullet, a heading, or a blank line without a following indented line) is the grammar the log actually declares (`log-kind@1` token, per PE-004) — `Verify.mjs` should read the same entries, not its own second grammar | `packages/agentic-workflow/src/dimension-regression/index.mjs` (`logEntries`), `packages/agentic-workflow/src/runner/unit-doc-phases.mjs` (`parseLog`) | current | O12, O13 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, PE-002 | a committed receipt whose `runner dimension-regression` mention sits on a continuation line answers `evidence` = the doc path and `verdict: "clean"` — in the issue's two-line shape and in the blank-line-separated loose-list shape | P1 | P3 | execute-phase | `bun test scripts/dimension-regression.test.mjs` exits 0 and the case `a wrapped receipt is read once committed` is reported passing | the case name and the assertion readout in an E line (E3) | verified |
| O2 | S1 (reproduction steps 1–3), PE-006 | the issue's reproducer passes end to end through the real CLI: a fixture repo whose committed unit doc carries the wrapped receipt answers `^evidence \| docs/fix/z-evidence/SPEC.md$` and `^verdict \| clean$` with exit 0 | P1 | P3 | execute-phase | the same command exits 0 and the case `the CLI finds a committed receipt that wraps` is reported passing | the case name and the emitted block in an E line (E3) | verified |
| O3 | S1, PE-004 | an entry's body never crosses the next entry: an `E` entry without a mention followed by a `P` entry that names the gate stays `evidenceState: "none"` and the range refuses | P1 | P3 | execute-phase | the same command exits 0 and the case `a wrapped entry never borrows the next entry's mention` is reported passing | the case name and its refused assertion in an E line (E3) | verified |
| O4 | S2, regression scope | every unwrapped form keeps its behaviour: the twenty pre-existing cases pass unchanged and the suite reports no failure | P1 | P3 | execute-phase | `bun test scripts/dimension-regression.test.mjs` exits 0 with `27 pass / 0 fail` | the suite's pass/fail readout in an E line (E3) | verified |
| O5 | S1 (the shared reader) | the decision leg judges the same entry: a `D` line whose named dimension id sits on the continuation line still clears `dimension-dropped`, so the two predicates cannot disagree about what an entry says | P1 | P3 | execute-phase | the same command exits 0 and the case `a wrapped decision still names the retirement` is reported passing | the case name in an E line (E3) | verified |
| O6 | repository indexes | the `## Fixes` row is written by its writer (topic `dimension-regression-wrapped-log`, status `in-progress`) and the projections regenerate from the tree | P1 | P1, P4 | execute-phase | `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle` prints `verdict PASS` and `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0 | both verdicts in an E line (E7) | verified |
| O7 | release intent | a changeset declares the crate's patch and its body carries the why | P1 | P4 | execute-phase | `bun scripts/lint-changeset.mjs .changeset/892-dimension-regression-wrapped-log.md` exits 0 | the lint output in an E line (E7) | verified |
| O8 | S1, documentation currency | the three prose surfaces that state the rule name the wrapped read in the same change: the module header, the crate README row and the runner-contract row | P1 | P3 | execute-phase | `rg -n 'wrap' packages/agentic-workflow/README.md skills/runner-contract/references/RUNNER.md packages/agentic-workflow/src/dimension-regression/index.mjs` matches all three files and `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` prints `PASS` | the matches and the budget verdict in an E line (E5) | verified |
| O9 | S1, PE-009, PE-010 | a fenced block is a quote's home, never an entry's: a receipt-shaped sample inside one is not a receipt, and it neither opens an entry nor extends the entry above it | P1 | P3 | execute-phase | `bun test scripts/dimension-regression.test.mjs` exits 0 and the cases `a receipt quoted inside a fenced block is not a receipt` and `a fenced sample never opens an entry and never borrows its fence's neighbor` are reported passing | both case names in an E line (E10) | verified |
| O10 | S3 | the F99 wall-clock assertion holds a bound a loaded box reproduces: the bound is re-measured and its suite runs green repeatedly under ambient load, the assertion itself never weakened | P6 | P6 | execute-phase | `cd packages/agentic-workflow-schema && node --test test/verification-preflight.test.mjs` exits 0 across repeated runs under ambient load | the green runs in an E line (E14) | verified |
| O11 | S3 | the F6 case no longer assumes the run is faster than the feedback threshold: the threshold is made immaterial to the case (the feedback contract legitimately fills stderr on a slow run) without weakening the stdout/exit-code assertions | P6 | P7 | execute-phase | `bun test scripts/unit-route.test.mjs` exits 0 with F6 green under a deliberately slowed run | the case name and the slowed run in an E line (E14) | verified |
| O12 | S3 | `verify` reads an `R`/`G` receipt's whole entry: a wrapped `HEAD <40-hex>` is resolved against the repo, no `receipt-malformed-head` for it | P6 | P8 | execute-phase | `bun test packages/agentic-workflow/test/verify.test.mjs` exits 0 with the wrapped-sha case green | the case name in an E line (E15) | verified |
| O13 | S3 | a truncated sha on a receipt line is refused whether it sits on the head line or a continuation line, and the entry-boundary rule matches the dimension-regression reader (a later entry's text is never this receipt's) | P6 | P8 | execute-phase | the same suite exits 0 with the truncated-sha and boundary cases green and every pre-existing case unchanged | the case names in an E line (E15) | verified |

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

- **P1** — 2026-12-09, the unit cut with its embedded planning evidence, obligations and acceptance criteria, and the `## Fixes` row written by `roadmap fixrow` · `7c5317c3a`.
- **E1** — 2026-12-09, the corpus and the environment this unit rests on: a one-off scan of `docs/fix/*/SPEC.md` + `docs/features/*/SPEC.md` (341 unit docs) read 5310 `[EDG]` entries, of which 1884 span more than one physical line, 12 continue lazily and 74 continue after a blank line, and 2 (`docs/fix/596-test-relevance-sweep/SPEC.md` E16, E21) carry their `dimension-regression` mention on a continuation line only — the live instance of the defect; `bun install --frozen-lockfile` · 169 packages installed · `bun --version` · `1.4.6` (PE-002, PE-007, PE-008).
- **E2** — 2026-12-09, the red-first pair's first half: `bun test scripts/dimension-regression.test.mjs` at `f242de7fe` · **exit 1 · 21 pass / 4 fail** — `a wrapped receipt is read once committed`, `a wrapped command split mid-token is read too`, `a wrapped decision still names the retirement` and `the CLI finds a committed receipt that wraps` all fail on the one-physical-line reader. The fifth case (`a wrapped entry never borrows the next entry's mention`) is green at the base by construction: the base reader cannot over-match, so it is the guard on the rule the others demand, not a reproducer. The run also measured the pre-existing case count at twenty, which corrected AC4/O4 before their first run (`bd84bad1b`) (S1).
- **P2** — 2026-12-09, the cases landed alone, observed red · `f242de7fe`.
- **E3** — 2026-12-09, the entry reader, observed green: `bun test scripts/dimension-regression.test.mjs` at `d428669c1` · **exit 0 · 25 pass / 0 fail** (O1, O2, O3, O4, O5, AC1–AC5).
- **P3** — 2026-12-09, the entry reader plus its prose currency in one commit · `d428669c1`.
- **E4** — 2026-12-09, the differential (§6), first measure: a 13-state harness imported the base revision's module (`git show main:packages/agentic-workflow/src/dimension-regression/index.mjs`) and the change and compared `inspectRange` + `renderReport` output and exit on the same fixture ranges — **5 deltas, all asked for** (the three wrapped receipt shapes, the uncommitted wrapped receipt, the wrapped `D` line); the eight controls byte-identical. Re-measured with the fence rule in E9, which is the measure this unit rests on.
- **E5** — 2026-12-09, the prose currency and its budget: `rg -c 'wrap'` · `packages/agentic-workflow/README.md` 3, `skills/runner-contract/references/RUNNER.md` 1, `packages/agentic-workflow/src/dimension-regression/index.mjs` 2 — the three surfaces that state the rule all name the read; `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` · **PASS context budgets: 35 skills** (O8, AC8).
- **E6** — 2026-12-09, the derived test set: `bun packages/agentic-workflow/bin/agentic-workflow.mjs test-impact --base main` · `TEST IMPACT — targeted`, changed 8, executable 2, **suites (2)** — `scripts/dimension-regression.test.mjs`, `scripts/single-repo-leaks.test.mjs` (`sources: path`).
- **E7** — 2026-12-09, the indexes and the release intent: `roadmap fixrow` · `Receipt: pass`; `docs-generate` · `Files: 1 written · 0 deleted · 2 unchanged` + `Roadmap: docs/ROADMAP.md — updated` + `verdict: PASS`; `docs-generate --check` · `3 checked · 0 missing · 0 stale · 0 orphaned` + `verdict: PASS`; `roadmap-settle` · `verdict: PASS`, 339 unit docs; `bun scripts/lint-changeset.mjs .changeset/892-dimension-regression-wrapped-log.md` · `ok` (O6, O7, AC6, AC7).
- **P4** — 2026-12-09, the release intent and the projection · `41747409e`, `0ae2dd273`.
- **E8** — 2026-12-09, the unit-doc readers: `phase-lint docs/fix/892-dimension-regression-wrapped-log/SPEC.md` · **verdict PASS** (5/5 phases); `unit-doc 892-… validate` · `{"ok": true, "violations": []}`; `unit-lineage --unit 892-dimension-regression-wrapped-log --stage plan` · `LINEAGE OK · obligations declared (9)`.
- **E9** — 2026-12-09, the fence rule and the re-measured differential: the body rule alone read a quoted sample as a receipt, so `bun test scripts/dimension-regression.test.mjs` at `d98fdb8c4` landed the two fence cases and observed **exit 1 · 26 pass / 1 fail** (`a receipt quoted inside a fenced block is not a receipt`; the sibling `a fenced sample never opens an entry…` is the guard, green at the interim reader by construction), then the fence-aware reader at `48eaa1e7e` observed **exit 0 · 27 pass / 0 fail**. The differential re-run over **15 states** prints **6 deltas**: the three wrapped receipt shapes (`evidence | none`/exit 1 → `evidence | <path>`/exit 0), the uncommitted wrapped receipt (`none` → `uncommitted · <path>`, still refused), the wrapped `D` line (`dimension-dropped` → `clean`), and a receipt-shaped sample quoted inside a fence (`clean` → `refused`, the base reader's own false positive closed); the nine controls — unwrapped receipt, no receipt, the `E`-then-`P` boundary, a plain mention inside an `L` quote, an unwrapped decision, a decisionless drop, `not-applicable`, the absent carrier — are byte-identical to the base output.
- **E10** — 2026-12-09, the self-probe that named the fence rule: this document's own `L1` quotes the issue verbatim and that quote carries an entry-shaped sample, so the probe asks three readers whether the document records a run — `git show d98fdb8c4:…index.mjs` (body rule, no fence) · `evidenceState=committed verdict=clean`, `main`'s reader · `none refused`, the fence-aware reader · `none refused`; with the document's real `E`/`G` entries stripped all three answer `none`, so the interim match was the quote and the fence rule is what keeps a quoted sample out of the evidence leg (O9, AC9, PE-010).
- **E11** — 2026-12-09, the repo gate: `bun scripts/local-gate.mjs` (ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` / `NAN_API_KEY` stripped, issue #885's recorded env defect, no gate exception taken). Attempt 1 · **FAIL at `version-parity-content`** — the runner-contract row is `@gtrabanco/pi-agentic-workflow`'s shipped content, repaired the gate's documented way by declaring that package in the changeset (`0ae2dd273`). Attempt 2 · steps 1/22–17/22 green, **FAIL at `crate-suite-bun`**: `doc.structure.test.mjs` SUITE TIMEOUT at 360.3s with every assertion inside passing. Attempt 3 · **`crate-suite-bun` PASS** with the same suite at **346.8s**, then **FAIL at `crate-suite-node`**: the same suite SUITE TIMEOUT at 360.6s, every assertion passing. Attempt 4 (`--only crate-suite-node --jobs 2`) · the same suite SUITE TIMEOUT at 360.5s. The heavy case measured alone on this tree under node: **91s** (`node --test --test-name-pattern='classifies the same headings'`), so the gap between 91s and 360s is the box's ambient load (load 11–14 from a concurrent `feat-890-contributor-route` session running the same crate suite), not this branch's cost: `doc.structure.test.mjs` imports neither file this unit touches. The declared timeouts live in `scripts/test-timeout-allowlist.json`; widening them is a test-policy edit this unit was not asked to make, so the failed step is reported, not excused. `scripts/single-repo-leaks.test.mjs` (the second derived suite) fails 3 of 15 — **identically on the clean `main` checkout** (12 pass / 3 fail, both trees at this head), so it is pre-existing and not this change's.
- **G1** — 2026-12-09 14:37, HEAD d4bdafa2f683afd2c6e81e84f5762115b6c47590, the push gate on an idle box (load 0.26, where E11's attempts met load 11–14 from a concurrent session): `git push` through the installed `pre-push` hook, which runs `bun scripts/local-gate.mjs` over the offline subset with the pushed ref's base · **PASS — 21 step(s) in 561s**, `crate-suite-bun` and `crate-suite-node` both green and `pi-node-compat` `1279 pass / 1 skipped / 0 fail` over 1280 tests — the `doc.structure` suite wall E11 reports is the box's load, measured: the same step passes untouched when the box is free, and no bound was widened.
- **P5** — 2026-12-09, the verification block (E11) and the handoff to the owner as the external verifier; nothing in this unit is self-approved.
- **E12** — 2026-12-09, the correction batch over the external verify receipt (`external-verify.md` · verdict `NEEDS-DECISION (B1)`) and its limited recheck: **B1** repaired — both old-truth sites in `docs/fix/886-dimension-regression-refusal/SPEC.md` now carry their dated resolution (Non-goals: "since repaired by #892 …"; Known pre-existing issues: "This defect was repaired by #892 …"), red-first with the frozen reproducer `rg -n 'reads one physical' docs/fix/886-dimension-regression-refusal/SPEC.md` → 2 hits with no resolution, then green `rg -c 'repaired by #892' docs/fix/886-dimension-regression-refusal/SPEC.md` → **2** (the receipt's original pattern missed the backticked `` `recordsRun` `` — corrected in the addendum); **A3** repaired through the sanctioned errata path (issue #676): `journal write --kind narrative --session 01a25984-… --supersedes 20261209T144408Z-…` first proven on a `mktemp -d` copy of the carrier (`journal aggregate --check` → `ok · checked 79 · refusals 0` there), then landed for real as `20261209T164040Z-…` with issue and PR confirmed `OPEN` at write time, real carrier `journal aggregate --check` → `ok · checked 79 · refusals 0`; **A1** and **A2** triaged no-fix with their reasons in the addendum (a pre-existing environmental timing bound behind IR3; by-design fence parity with the house `parseLog`, zero corpus instances). Recheck, limited to the reported findings: `phase-lint` 886 · **PASS (6/6)** and 892 · **verdict PASS**, `unit-doc … validate` 886 and 892 · `{"ok": true, "violations": []}`, `docs-generate --check` · **PASS** (3 checked · 0 stale), `roadmap-settle` · **PASS** (339 docs), `bun test scripts/dimension-regression.test.mjs` · **27 pass / 0 fail**, `bun test scripts/single-repo-leaks.test.mjs` · **15 pass / 0 fail**, `prose-gate-inventory` · **PASS**, `unit-lineage --stage plan` · **LINEAGE OK (9)**, `skill-context` · **PASS 35 skills**, `journal aggregate --check` · **ok** — O1–O9 stay `verified`, no row reopened, no new finding in the batch.
- **E13** — 2026-12-09, the batch's gate attempts (P5's validator, foreground per §8; the box never went idle — concurrent sessions held load 10–19): `bun scripts/local-gate.mjs` (ambient env stripped) · **4 attempts red at the same two load-bound classes, with every step proven green on this tree** — attempts 1–4 died at `crate-suite-bun` on the `doc.structure.test.mjs` SUITE TIMEOUT wall (360.3–360.8 s, every assertion inside passing — the wall E11 measures); attempt 5 died earlier at `root-suite` on `scripts/unit-route.test.mjs` F6, where a 294 ms `--help` crossed the 250 ms `FEEDBACK_START_AFTER_MS` threshold and the `feedback: start/done` lines landed on the stderr that test pins empty. Not change-caused: the batch is docs-only and both suites are green standalone on this tree — `bun test test/doc.structure.test.mjs` · **19 pass / 0 fail** (194 s at load 7.7), `bun test scripts/unit-route.test.mjs` · **64 pass / 0 fail**, and F6 passed inside gate runs 1–4's green `root-suite` (exit 0, 688–701 s). Per-step proofs on this tree: `--only crate-suite-bun` · **PASS 376 s**, `--only crate-suite-node` · **PASS 511 s**, `--only schema-node-compat` · **exit 0**, `--only pi-node-compat` · **exit 0** (env stripped), `--only pi-compat-guard` · **PASS 92 s**; runs 1–4 carried steps 1–17 green (`root-suite` exit 0, `log-immutability` exit 0 over this batch's commits, `journal-carrier-check` ok). Reported, not excused — no bound widened, no exception taken; a single-shot full PASS needs the idle box G1 had, which is the owner's to run. F6's 250 ms-threshold sensitivity is a **new observation for the owner**, not folded into this batch (§9: a new finding never earns another cycle).

- **E14** — 2026-12-10, the P6/P7/P8 correction batch's validators, run in the foreground (external-verify.md · the 2026-12-10 delta receipt · verdict VERIFIED, advisories A4/A5): O10 — `cd packages/agentic-workflow-schema && node --test test/verification-preflight.test.mjs` · **exit 0 · 8 pass / 0 fail** (bound restated 50→250 ms with its measurement cited in the reason cell); O11 — `bun test scripts/unit-route.test.mjs` · **exit 0 · 65 pass / 0 fail** including `F6: the universal tier flags beside --help still answer help (the #892 S3 threshold finding)` on `--quiet/--help`, `--help/--quiet`, `--quiet/-h`, `--debug/--help`, `--quiet 12-decision-unit`; O12/O13 — `bun test packages/agentic-workflow/test/verify.test.mjs` · **exit 0 · 24 pass / 0 fail** with the three new cases green (`verify resolves a receipt whose HEAD sha wraps onto a continuation line`, `verify refuses a truncated receipt sha without the ellipsis, on either line`, `verify keeps the entry boundary: a later entry's sha is never this receipt's`) and every pre-existing case unchanged; plus the independent verifier's own probes from S3's wording (wrapped sha resolved and really checked via `headExists=false` → `receipt-unknown-head`; truncated 9-hex and 20-hex refused on either line; a fenced truncated sha not refused; the entry boundary never borrows a sibling's sha) (O10–O13, AC10–AC12).
- **E15** — 2026-12-10, this batch (the §9 one-cycle correction batch over the 2026-12-10 delta receipt's advisories): **A4 repaired** — the four `planned` obligation rows O10–O13 flip to `verified` on the E14 foreground validators, and the doc's three now-stale one-line-read sentences are dated: the Non-goal names only `parseLog` (with its 2026-12-10 amendment note), the Known-pre-existing-issues bullet repairs `Verify.mjs` by P8 and names `parseLog` as the remaining one-line reader, and PE-013 is marked repaired-by-P8 so it records a finding, not the current shape; **A5 triaged no-fix** — the quoted-citation path (40-hex in backticks beside prose `head`, no `HEAD` token) is the code comment's documented intent, verified against the repo (`receipt-unknown-head` when absent), recorded in the delta receipt as an owner-visible semantics note. Red-first: `rg -n '\| planned \|' docs/fix/892-dimension-regression-wrapped-log/SPEC.md` → **4 rows**; green: the same pattern → **0** and the affected validators re-run green (E14). Recheck, limited to the reported advisories: `phase-lint docs/fix/892-dimension-regression-wrapped-log/SPEC.md` · **verdict PASS**, `unit-doc 892-… validate` · `ok: true`, `docs-generate --check` · **PASS**, `lint-changeset` · `ok` (A4, A5).

## Next

The owner's verdict on this batch. The P6/P7/P8 code (`Verify.mjs`, its suite,
the P6/P7 suites) and this batch's ledger/status repair sit on the branch for
the owner as the external verifier; commit and push are the owner-authorized
steps of the accepted batch scope.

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
