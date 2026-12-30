---
name: verification-contract
user-invocable: false
version: 5.0.3
author: "Gabriel Trabanco <1969593+gtrabanco@users.noreply.github.com>"
license: MIT
description: >
  Internal contract: the acceptance artifact per delivery unit — legacy (pre-
  feature 61) units may carry a frozen `ACCEPTANCE.md` (binding if present);
  post-feature 61 units use the unit doc's `## Acceptance criteria` section as
  the canonical acceptance source; the unit doc's evidence carrier — `## Evidence`
  table, or `## Log` `E` lines for a re-cut unit — serves as the execution
  receipt. Consumed by planners, execute-phase, and review-change.
---

# Verification Contract (internal)

Single owner of the delivery finish line. Planning freezes it; executors may
strengthen coverage but cannot move it; review checks the same bytes.

## Executable claims

An acceptance criterion or Evidence row stating a count, exit code or length is
a promise: `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") promise-coherence` re-runs it. Write the outcome a command
produces (`` `cmd` matches <N> ``, `` `cmd` exits <N> ``) or, for a shape
promise, name the file and `## Section` the count is about (`` … a 3–5 line
`## Inputs` in `skills/<name>/SKILL.md` ``); a length with no named surface
fails closed.

**Acceptance classes.** Classify each criterion at SPEC time: *single-valid-behavior*
(frozen tests suffice) or *many-valid-solutions* (solution-adaptive verifier plus
grounded quality judging); arXiv 2612.35119 measures 60.7% vs 34.6% with diverging
rankings — why quality axes stay when tests pass.

## Artifact

Legacy (pre-feature 61) units: the frozen `ACCEPTANCE.md` beside the SPEC is
binding if present. Required parts: `Status: frozen`; one stable ID per SPEC
criterion; `Required outcome`; named `Validator`; literal quality floor; project
commands. Prefer commands, else `read-verified: <evidence>` or `manual: <exact
observation>`. Unlabelled prose is invalid. A planned test may name its future
project runner; it cannot substitute a narrower runner later.

Lane-era units (post-feature 61): the unit doc's `## Acceptance criteria` section is
the canonical acceptance source. Criteria are numbered, each induced from a
concrete user scenario, and command-verified where possible (`read-verified`
for prose-only checks); unlabelled prose is invalid.

**Every criterion names its demonstrating command (S5).** A criterion that a
command can settle carries that command — ``<cmd> exits 0``, ``<cmd> matches
<N>`` — so a reviewer re-runs it instead of re-deriving the change, and `audit-pr`
can demand a demonstration for every AC. A criterion only a human can settle
keeps an explicit `manual:` label with the exact observation; a criterion with
neither fails closed at review (the `no command, no claim` admission rule
applied to the acceptance surface). **Artifact evidence:** a criterion naming `artifact: screenshot|video|state-snapshot` records `digest: sha256:<hex>` and the charter's `Evidence driver` command, and with no driver declared it fails closed with `manual: <observation>` — `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") materialize evidence --guide AGENTS.md --unit <doc>` is the check.

**surface-first.** A criterion a command can settle is demonstrated **through the
user-visible surface** — the route the request reaches, the page that renders,
the CLI a user types — never an internal function its scenario never names. An
internal validator **complements, never substitutes**: the row cites the surface
one, or records why it is out of reach as an evidenced `n/a`.

**Validator stability.** A validator must never gate on a surface other workflow
actors mutate — the branch diff as a whole, the session log, progress entries,
review ledgers or forge state — because an out-of-unit commit would re-fail a
finished unit. Grep the unit's own files and outputs; a diff-based validator
enumerates its paths or excludes the workflow-mutated surfaces explicitly
(docs/LOGS.md, the unit's own docs directory, harness/toolstate).

**Validator determinism.** A frozen validator is deterministic — pin network,
clock, randomness and unordered-concurrency dependencies (fixed version, frozen
fixture, recorded input) or downgrade the row to `read-verified:`/`manual:`.

**Property / fuzz validators.** A planner may emit a property or fuzz validator as
a bounded `commands` row — deterministic, bounded runtime within the project's
per-command timeout budgets. No new validator kind in `VerificationPlan
v1` is needed: property/fuzz rides the existing `commands` class.

## discriminated-at

A validator row counts as AC evidence only with a **recorded discriminating
run**: one execution where the tested expression is broken and the validator
reports **red**, plus the **restored green**. A suite only ever green proves it
ran, never that it can fail — the F2 shape, *179 pass / 0 fail with the pinned
line never executed*.

**The record** is one annotation on the row the unit doc already writes — an
`## Evidence` row, a `## Log` `E` line, or an obligation row's validator column:

```text
discriminated-at: <red-sha>, restored green at <green-sha>
```

The mutated run's failure recorded beside it (`· red: exit 1, 2 pass / 1 fail`)
separates the two recorded states:

| State | Carries | Earns |
|---|---|---|
| `present` | the two resolvable shas | `verified`-eligible |
| `present-with-red` | the shas plus the mutated run's failure | `verified`-eligible |
| `absent` | no annotation | caps at **advisory**: `verified` is refused |

A **malformed** record is a finding naming the row: an unresolvable or single
sha, a red claim recording a green exit, the same commit twice, an annotation on
a row citing no validator. Absence caps rather than refuses — the rule scopes
forward and merged units are never re-judged.

The gate row this rule's check carries is the inventory's `discriminated-at`
entry; the discriminating runs themselves stay manual.

## Freeze and receipt

The unit doc's evidence carrier is the receipt: `## Evidence` for a legacy-shape
unit, `## Log` `E` lines for a re-cut one. Each row/line records the validator
command, exit code or blob digest, output excerpt and verifier. A frozen
criterion's receipt is its Evidence row — exact match continues; missing or
mismatched evidence stops before edits:

```text
ACCEPTANCE GATE — <unit> BLOCKED
Expected Evidence row for AC<N>: present with blob <sha> · Actual: missing/changed
Reason: the frozen finish line evidence is missing or changed.

→ Next: restore the frozen manifest, or obtain explicit user approval for a
  SPEC amendment and replacement manifest; then record a fresh Evidence row
  · never edit tests, commands, or acceptance to make the current candidate pass
```

A legitimate change requires, in order: explicit user approval; dated SPEC
`## Amendments` row; replacement manifest; committed fresh Evidence row. The
executor never self-authorizes it.

Legacy unit with no manifest mention: fingerprint committed `SPEC.md` and record
`Manifest: legacy SPEC.md`. A new plan naming the manifest fails closed when it
is missing.

## Which tests, and which layer

The acceptance artifact names the tests that judge a change, never "the suite".
A change derives its **test impact set** — affected tests from touched symbols,
paths its tests name, the suite beside each change and LSP references (owner:
`skills/execute-phase/references/TEST_IMPACT.md`) — and that set plus the
project gate is the receipt.

Two verdicts, one receipt:

- **targeted** — the set is non-empty and every criterion points at the tests in
  it. A whole-gate run standing in for the set is a weaker receipt, not a
  stronger one: it does not say what judged the change.
- **empty** — only prose and assets changed, so no test can be affected. The
  recorded empty verdict *is* the evidence for that phase. It is never a missing
  row, and it never justifies an invented test.

The layer follows the change, not the runner: a plan/spec-only unit's evidence is
its document checks; a domain or orchestration change's evidence is its derived
tests. A phase that cannot name the tests it ran has not recorded a receipt, and
a phase that ran everything has not recorded which tests judge the change.

## Validation ladder

Evaluate every row plus the normal project gate:

- `PASS`: commands green; read evidence present; manual checks named. `FAIL`:
  validator disproves the candidate; include compact failure evidence.
- `NEEDS-DECISION`: missing product/architecture choice. `BLOCKED`:
  command/input/environment unavailable; name it.

## Anti-gaming rules

Forbidden: deleting, skipping, narrowing or loosening a validator; suppression,
stub, hard-coded answer or no-op fix used to manufacture green. A command cannot
prove an untested read/manual row. Stronger regression tests are allowed; repair
test setup only when assertions stay at least as strong and the reason is logged.

## Test immutability

A test, once written, is **immutable**. The executor fixes code until green,
never the test — editing an expectation to match behaviour is not a fix, it is
a cover-up. The sole amendment is a **proven mis-encoding of external semantics**: the
expectation contradicts the platform/library/language's documented semantics,
cited from authoritative documentation — never a product decision. It still
surfaces as a **finding plus a SPEC amendment**, never a silent edit.

The deterministic backstop for this rule is the feature 60 path-protection
checkpoint (`path-protection@1` in the turn contract): the Tier 1 gate fails a
protected-path change with no recorded justification/approval, and the pi guard
blocks the write before it lands. This manifest is the finish line those
recorded escapes are checked against.

Prevention rides the research gate (**research-before-encode**): platform
semantics are verified against authoritative documentation **before a test encodes them**, so **adding stronger tests stays allowed**; **editing expectations never** (except the proven-mis-encoding path above).

## Done when

Execution receipt (unit doc `## Log` `E` lines for a re-cut unit, `## Evidence`
table for a post-feature 61 one, or legacy `ACCEPTANCE.md` when present) + named
validators + literal quality floor; executor and reviewer hold identical evidence.
