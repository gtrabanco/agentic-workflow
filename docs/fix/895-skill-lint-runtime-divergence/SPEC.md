---
type: fix
scope: small
roadmap_summary: Issue [#895](https://github.com/gtrabanco/agentic-workflow/issues/895) (S) — skill-lint's report block was written with `console.log` and followed by `process.exit()`, which discards a POSIX pipe write still draining: under `node` the block lost its tail past the 64 KiB pipe buffer (52–170 KB observed across runs, `verdict:` missing), under `bun` it always landed, so the sweep case answered 24/1 vs 25/0; the CLI now sets `process.exitCode` and holds an EPIPE no-op, and the suite pins both pipe modes.
ac-hash: b7c103130164df79ed84dd40112191ff7daee9407fc5b3f4fe1a078c5f3e97af
---

# fix/895-skill-lint-runtime-divergence

> One-line: the sweep case was not judging the skills tree on two runtimes — it was
> judging two different amounts of the same report, because the CLI killed the
> process before node finished writing its block through a pipe. The exit path
> becomes drain-first, and the suite pins the block and the early-close mode.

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

`#895` — tracked issue in the project's forge, label `bug`, severity recorded as
`medium (functional but degraded — the remote gate is dead under its own runtime;
nothing requires it green today)`. The PR closes it via `Closes #895`.

## Specs

Requirements, numbered `S#`, quoting the issue's own words verbatim. A later
correction appends its own id and never rewrites the line it corrects.

**S1 — the reported divergence: the sweep case answers differently by runtime.**
> `scripts/skill-lint.test.mjs`'s sweep case answers differently by runtime: under `node --test` the shipped skills tree is **24 pass / 1 fail** (SL-09 REPORT lines from `skills/init-workspace` and `skills/log-session`), under `bun test` the same tree is **25 pass / 0 fail**.

**S2 — the constraint that bounds the repair, and its consequence for the remote gate.**
> The scanner emits the same **983** SL-09 REPORT lines on both sides and at both base and head, so the divergence is the suite against the two runtimes — never the tree's content.
>
> The remote gate (`root-suite.yml`) runs `node scripts/local-gate.mjs`, so **the remote root-suite can never pass under node** while the local gate (bun-first, per `AGENTS.md`) stays green. Today the remote gate is manual-only and not a required check on PRs, but any future CI enforcement fails at the first run, and every gate receipt for this class needs the runtime-divergence caveat.

**S3 — the reproduction steps, which are the frozen reproducer corpus.**
> 1. `node --test scripts/skill-lint.test.mjs` → 24 pass / 1 fail (the sweep case).
> 2. `bun test scripts/skill-lint.test.mjs` → 25 pass / 0 fail.
> 3. Same answer at `origin/main` (`a14c799e7`, `git archive` copy in `mktemp -d`) → base-identical, pre-existing.

**S4 — the evidence the issue records.**
> - Remote run `48135416038` (`root-suite.yml`, branch `fix/880-fold-path-protection-checkpoint`) failed exactly here; `## Log` G5 of unit 880 records the base/head differential (983 REPORT lines both sides).
> - Local: `bun scripts/local-gate.mjs` → PASS 22 steps with the same content.

**S5 — where the issue places the surfaces.**
> - `scripts/skill-lint.test.mjs` (the sweep case)
> - `skills/init-workspace/SKILL.md`, `skills/log-session/SKILL.md` (the SL-09 sources)
> - `.github/workflows/root-suite.yml` (the node runtime)

**S6 — severity.**
> medium (functional but degraded — the remote gate is dead under its own runtime; nothing requires it green today)

**S7 — the recorded ask this lane executes, quoted from the triage row that owns it (not from the issue body).**
> Align the suite with the runtime contract.
>
> — `docs/ROADMAP.md` `## Fixes`, row `[#895] skill-lint-runtime-divergence`, cell `pending` (written by the fold that triaged the issue, 2026-12-09).

```text
spec-requirement@1
kind | shape | what it orders
requirement | **S<n>[a-z]? — <title>.** | one requirement; the id is what a task links and a finding cites
quote | > <the requester's words, verbatim> | the requirement's own text, unedited apart from a marked elision
correction | **S<n><letter> — <title>.** | an appended amendment to requirement S<n>; never an edit of it
```

## Impact

- `scripts/skill-lint.mjs` — the CLI over the crate's screen engine. `main`
  returns the exit code instead of exiting, `usage` returns `2` instead of
  `process.exit(2)`, and the entry point installs an EPIPE no-op on stdout and
  stderr and assigns `process.exitCode`. Every report byte and every exit code
  (`0`/`1`/`2`) is unchanged; what changes is that the block reaches a pipe that
  is still draining.
- `scripts/skill-lint.test.mjs` — the sibling suite. Two new cases (a block
  larger than the pipe buffer, and an early-closing pipe consumer) and their
  helpers; the 25 pre-existing cases keep their assertions byte for byte.
- No change to `packages/agentic-workflow/src/skills/screen.mjs` — the engine is
  the same code on both runtimes (PE-002); nothing under `skills/` is touched
  (S2: the tree is never the cause).
- No change to `.github/workflows/root-suite.yml` — the runtime it names stays
  the runtime it names; the node leg becomes able to pass (S2).
- `docs/ROADMAP.md` `## Fixes` row via the writer, `docs/generated/**` via
  `runner docs-generate`, `.agentic-workflow/journal/` fragment via
  `runner journal write`.
- **The class, measured and not swept.** The same exit shape
  (`process.exit()` after a stdout write) exists at 105 call sites under
  `scripts/` and across the crate's modules. It is live only where a command's
  stdout exceeds the pipe buffer, and the census measured one such command on
  this tree: `scripts/skill-lint.mjs`. `runner skill-context` (1903 B),
  `runner skill-context --documents` (693 B), `runner test-obligation-tags`
  (70 B) and `runner docs-generate --check` (160 B) sit two orders of magnitude
  below the buffer on both runtimes. The rest of the class is recorded under
  Known pre-existing issues as a latent defect — repairing 105 sites is not what
  S1–S7 ask, and a sweep of that size would change commands this unit cannot
  verify. The slice boundary this raises is stated to the owner in the hand-off.

## Surfaces

- `scripts`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `skills/skill-lint/SKILL.md` § Portability — "The fallback is `node scripts/skill-lint.mjs`: same argv, same block." | the claim becomes true: the node leg emits the complete block (the new pipe case runs under `process.execPath` in both legs) | delivered — no edit needed, the sentence already says what the code now does |
| `scripts/local-gate.mjs` step `skill-lint` (and every gate step that reads its block) | unchanged invocation; the block it reads is complete under the gate's own runtime | delivered — E9 proves the gate |
| `.github/workflows/root-suite.yml` (the node runtime, `node scripts/run-root-suite.mjs`) | no wiring change; the node leg of `scripts/skill-lint.test.mjs` exits 0 where it exited 1 | delivered — E6 runs the suite under node |
| `scripts/skill-lint.test.mjs` (the suite the gate inventory and `skill-lint` SKILL.md name) | the new cases land in the declared carrier, not a second file | delivered — `skills/skill-lint/SKILL.md:98` names the same file |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| Error states | a usage error still exits `2` with one stderr usage line and an empty stdout; `FAIL` still exits `1`, `PASS` still `0` | covered — O6, and the pre-existing `--json` case |
| Observability | the block is complete whenever the consumer reads it to the end — `warnings:`, `skill-lint:` and `verdict:` never go missing | covered — O3 |
| Performance | one `stream.on("error")` per stream and one `process.exitCode` assignment; the suite gains two cases, no scan | covered — the measured suite wall clock (E5) stays within the declared budget |
| Security | no new input, no path, no network; the handler swallows only `EPIPE` and rethrows anything else | covered — O4 |
| Accessibility, i18n-and-copy | not applicable — a CLI report block, English-only per the repository's standing rule | n/a — no user-facing rendering surface |

## Retirements

None — strictly additive. No token, flag, finding code, grammar id or exit code
is removed: `SL-01`…`SL-09` keep their ids, the `FINDING`/`REPORT` line shapes and
the `--root`/`--skill`/`--json` argv are untouched, and `process.exit` was a
mechanism, never a published surface.
`rg -c 'process.exit\(' scripts/skill-lint.mjs` → 0 after this unit (it was 3);
that is a deleted mechanism with no consumer, not a retired surface.

## Non-goals

- **The 105-site exit class.** See `## Impact`; the measurement is recorded and the
  slice is stated to the owner. S7 asks for skill-lint's suite, not a repo-wide
  rewrite of every `process.exit()`.
- **`SL-09`'s volume.** 988 `REPORT` lines on the shipped tree is what makes the
  block exceed the pipe buffer, but #834 owns that check's contract and its
  report-only pane. Suppressing, capping or summarising the pane would change
  #834's surface and is not asked for by S1–S7; the block is delivered whole.
- **The two SL-09 sources** (`skills/init-workspace/SKILL.md`,
  `skills/log-session/SKILL.md`) that S5 lists. They are where the warnings come
  from, never why the runtimes disagree (S2), so no skill prose is edited here.
- **Issue #885** (the sibling instance of the family, "the gate fails for
  environment/runtime reasons, never content"). It has its own issue and its own
  unit; this one neither fixes nor re-triages it.

## Risk tier

Computed by the crate's own classifier over this unit's declared paths at cut:

- `runner ceremony tier classify --paths scripts/skill-lint.mjs,scripts/skill-lint.test.mjs`
  — `tier | standard`, `reason_kind | executable-content`, `reason | 2 path(s)
  carry executable content` · **task_size** — `understood: true` ·
  `contained_risk: contained` · `resumable_from_diff: true` ·
  `ceremony: unit-doc` · `verification: gates` · **signals** — `[]` (E2)
- **Named high-risk item** — none — not a high-tier unit

## Acceptance criteria

- **AC1 (S1, S7)** — the two runtimes answer the same on the same tree:
  `bun test scripts/skill-lint.test.mjs` exits 0 and `node --test
  scripts/skill-lint.test.mjs` exits 0, each reporting the same case count and
  zero failures (O1).
- **AC2 (S2)** — the block is complete under `node`, which is the runtime the
  remote gate uses: the new case `a report larger than the pipe buffer reaches
  the reader` passes under `node --test` and asserts the `warnings:` /
  `skill-lint:` / `verdict:` tail on a block measured above 64 KiB (O3).
- **AC3 (S2, S5)** — the tree is never edited: `git diff --name-only
  main...HEAD` names no path under `skills/`, `packages/` or
  `.github/workflows/`, and the three SL-09 suite cases still pass (O2).
- **AC4 (S3)** — the frozen reproducer is honoured: the same new case fails on
  the base commit's `scripts/skill-lint.mjs` and passes on this one, in the same
  `mktemp -d` copy, under the same runtime (O8).
- **AC5 (S5)** — the change is local: the head path list is exactly the paths
  this document declares (O9).
- **AC6 (S4)** — the local gate still passes: `bun scripts/local-gate.mjs`
  prints `PASS` (O10).
- **AC7 (S1)** — no test is weakened: the 25 pre-existing cases keep their
  assertions, so the suite count only grows (O7).
- **AC8 (S7, S2)** — the exit contract holds and the new exit path is not a
  regression: `0`/`1`/`2` are unchanged, and an early-closing pipe consumer
  (`| head -1`) keeps the intended exit code with no stack trace (O4, O6).

## Future

none — nothing was deferred. The 105-site exit class is not deferred to a
follow-up issue: it is measured, recorded under Known pre-existing issues with a
`does-not-affect` verdict for this unit, and stated to the owner in the hand-off.

## Future cost

| Standing obligation | Who it binds |
|---|---|
| A CLI that writes a block and controls its exit code sets `process.exitCode` and never calls `process.exit()` after a stdout write — a POSIX pipe write is asynchronous under `node`, so the exit discards whatever is still queued | every new command in `scripts/` and every crate CLI over a block larger than a few KiB |
| An early-closing pipe consumer is the normal way to read a report: a block writer installs the `EPIPE` no-op or inherits the crash on `head -1` | same |
| A suite whose output can exceed the pipe buffer asserts the block's tail through a pipe, not only that the child's exit code was right | every suite that spawns a CLI and reads its stdout |

## Applicable tests

The set is derived, never guessed: `runner test-impact --paths
scripts/skill-lint.mjs` answers `TEST IMPACT — targeted`, 1 suite,
`sources: path, sibling` (E3).

- `scripts/skill-lint.test.mjs` — the only suite. It gains the two pipe cases and
  keeps its 25 pre-existing cases unchanged.
- No other suite is derived: the touched script is the CLI over
  `packages/agentic-workflow/src/skills/screen.mjs`, which this unit does not
  change, and no other path in the tree names `scripts/skill-lint.mjs`
  (`rg -l 'skill-lint\.mjs' scripts packages --glob '*.test.mjs'` → 1).

## Known pre-existing issues

- **The `process.exit()`-after-a-write class is latent at 105 sites** —
  `rg -c 'process\.exit\(' scripts/*.mjs packages/agentic-workflow/src/**/*.mjs`
  measures it, and any site whose stdout crosses the 64 KiB pipe buffer truncates
  identically under `node`. **Does not affect** this unit: the census measured
  the four heaviest read-only reporters (`runner skill-context` 1903 B,
  `--documents` 693 B, `runner test-obligation-tags` 70 B, `runner docs-generate
  --check` 160 B) and none approaches the buffer; `scripts/skill-lint.mjs` is the
  one live instance on this tree and is repaired here. Recorded for the owner as
  a slice decision, not hidden and not deferred to an issue.
- **Feature 37 owns this defect's precedent** — `scripts/phase-lint.mjs`
  (now `packages/agentic-workflow/src/runner/sensors/phase-lint.mjs`) took the
  identical finding twice: F22 (`process.exit` before the async pipe drains,
  2002 lines to a file vs 914 through a pipe) and F25 (the unhandled `EPIPE`
  that the F22 repair exposed on `| head -1`). **Affects** this unit: the repair
  mirrors both halves rather than inventing a second shape, and the two new
  cases mirror that unit's two. Not a defect; recorded so the next reader can
  find the owner of the shape instead of re-deriving it.
- **The issue's `983` REPORT lines is a snapshot, not a constant** — the live
  count at this head is 988 warnings from 126 files (E4). **Does not affect** this
  unit: no obligation binds the count, which moves with the tree on every skill
  edit; the obligations bind the block's completeness and the case corpus.
- **`ceremony roadmap check --slug` answers `row-missing` for every `## Fixes`
  row** (unit 886's recorded finding): the check compares the row's `nn` against
  the bare number while the key cell is a markdown link. **Does not affect** this
  unit's obligations (the row is written by `ceremony roadmap row-upsert` and
  reconciled by `roadmap-settle`); it is issue #843's family, not repaired here.

## Tasks

- P1 — Cut this unit doc with its embedded planning ledgers and flip the `## Fixes` row to `in-progress` through the writer (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/895-skill-lint-runtime-divergence/SPEC.md` prints `verdict PASS`)
  (Implements: S1, S2, S3, S4, S5, S6, S7)
  - Relevant files: docs/fix/895-skill-lint-runtime-divergence/SPEC.md, docs/ROADMAP.md
- P2 — Land the two pipe cases alone and observe the block case red under `node` (validator: `node --test scripts/skill-lint.test.mjs` exits 1 with `a report larger than the pipe buffer reaches the reader` named in the failure output)
  (Implements: S1, S3)
  - Relevant files: scripts/skill-lint.test.mjs
- P3 — Drain before exit: `main`/`usage` return their code, the entry point sets `process.exitCode` and installs the `EPIPE` no-op (validator: `bun test scripts/skill-lint.test.mjs` exits 0 and `node --test scripts/skill-lint.test.mjs` exits 0)
  (Implements: S1, S2, S7)
  - Relevant files: scripts/skill-lint.mjs
- P4 — Ship the prose currency: the script header states the block/exit contract the repair makes true, including the pipe and early-close rules (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` prints `PASS`)
  (Implements: S2, S7)
  - Relevant files: scripts/skill-lint.mjs
- P5 — Verify and settle: the base/head differential, the gate, the projections, the roadmap status and the journal fragment (validator: `bun scripts/local-gate.mjs` prints `PASS`)
  (Implements: S4, S5, S6)
  - Relevant files: docs/ROADMAP.md, docs/generated/units.md, .agentic-workflow/journal/

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | repository | the divergence is not the tree: `scripts/skill-lint.mjs` is the CLI over the crate's screen engine, so both runtimes run the same checks over the same bytes | `scripts/skill-lint.mjs` imports `screenSkillTree` from `packages/agentic-workflow/src/skills/screen.mjs`; `git diff --name-only main...HEAD` (E1) | current | O2, O7 |
| PE-002 | measurement | the block is truncated only under `node`, only when stdout is a pipe, and by a variable amount: five consecutive `spawnSync(node, [SCANNER])` runs measured 52641 / 170028 / 161279 / 167302 / 170028 bytes, with `^verdict: ` present in 2 of 5 (E4) — the whole block is 170028 bytes / 993 lines | probe under the pinned node v26.13.0 and bun 1.4.6 (`node --version`, `bun --version`) | current | O1, O3, O8 |
| PE-003 | tool-behaviour | on POSIX, node's `process.stdout` write to a **pipe** is asynchronous (files and POSIX TTYs are synchronous), and the kernel pipe buffer is 64 KiB, so a block larger than that is queued in the JS stream when `process.exit()` runs — and `process.exit()` discards the queue | node's documented stream-synchronousness table (`process` docs, "Process I/O"); measured: the truncated runs all stop below 64 KiB of tail loss and the complete ones show 170028 B (E4) | current | O3, D1 |
| PE-004 | repository | the repair is already owned by a precedent this repository paid for twice: feature 37's F22 fixed `scripts/phase-lint.mjs` with `process.exitCode` instead of `process.exit()` ("so piped stdout drains"), and its F25 added the `EPIPE` no-op the F22 repair exposed on `| head -1` | `docs/features/37-phase-lint-script/review-findings.md:76-79`; `packages/agentic-workflow/src/runner/sensors/phase-lint.mjs:1078-1102`; `docs/LOGS.md` F22/F25 entries | current | D1, O1, O4 |
| PE-005 | repository | the skill already publishes the claim this unit makes true — "The fallback is `node scripts/skill-lint.mjs`: same argv, same block" — which the truncation falsifies today | `skills/skill-lint/SKILL.md:110-113` | current | O5, AC3 |
| PE-006 | repository | the class is latent elsewhere, not live: the four heaviest read-only reporters the runner exposes measure 1903 / 693 / 70 / 160 bytes on both runtimes, two orders of magnitude below the pipe buffer | probe over `runner skill-context`, `runner skill-context --documents`, `runner test-obligation-tags`, `runner docs-generate --check` under node and bun (E4b) | current | D2, O9 |
| PE-007 | repository | `SL-09` is a line-based, uncapped, report-only check, so a fixture can be made to emit a block of any size without touching a shipped skill | `packages/agentic-workflow/src/skills/screen.mjs:254-280` (`add("SL-09", …, { report: true })` per matching line, no cap) | current | O3 |
| PE-008 | environment | the worktree installs the workspace bun-first with a frozen lockfile; the suite runs bun-first with the node fallback the gate pins | `bun install --frozen-lockfile` → 169 packages; `bun --version` → 1.4.6 (E0) | current | O1, O10 |
| PE-009 | repository | `runner test-impact` derives exactly one suite for the touched script, and no other suite names it | `runner test-impact --paths scripts/skill-lint.mjs` → `targeted`, 1 suite, `sources: path, sibling` (E3); `rg -l 'skill-lint\.mjs' scripts packages --glob '*.test.mjs'` → 1 | current | O9, O10 |
| PE-010 | tool-behaviour | the reopened-`EPIPE` risk is real on this command because its block is what makes early-closing consumers natural (`| head`, `| grep -m1`), and the pre-repair `process.exit()` masked it by killing the process before the error event fired | feature 37 F25's finding text (`docs/features/37-phase-lint-script/review-findings.md:79`) plus the pre-repair behaviour measured in E8 (base, `| head -1` → exit 0, no stderr) | current | O4 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, S7 | the suite answers identically on both runtimes: same tree, same case count, exit 0 each | P1 | P3 | execute-phase | `bun test scripts/skill-lint.test.mjs` exits 0 with 0 fail and `node --test scripts/skill-lint.test.mjs` exits 0 with 0 fail, both reporting the same case count | both run's pass/fail readout in an E line (E5, E6) | planned |
| O2 | S2 | the tree is never the repair: no path under `skills/`, `packages/` or `.github/workflows/` changes, and the three SL-09 cases keep passing | P1 | P5 | execute-phase | `git diff --name-only main...HEAD` lists no path under those three roots, and `bun test scripts/skill-lint.test.mjs` exits 0 with `SL-09 reports the anchorless rule`, `SL-09 carries a warnings pane`, `REPORT lines do not disturb the hard FINDING block` passing | the path list and the three case names in an E line (E9) | planned |
| O3 | S1, S2 (S3 steps 1–2) | the block survives a pipe larger than the buffer: `warnings:`, `skill-lint:` and `verdict:` reach the reader — the invariant the sweep case implicitly demands | P1 | P2 | execute-phase | `node --test scripts/skill-lint.test.mjs` exits 0 and the case `a report larger than the pipe buffer reaches the reader` is reported passing | the case name and the measured block size in an E line (E5, E7) | planned |
| O4 | S7, PE-010 | an early-closing pipe consumer keeps the intended exit code and prints no stack trace once the exit path drains | P1 | P2 | execute-phase | `node --test scripts/skill-lint.test.mjs` exits 0 and the case `an early-closing pipe consumer keeps the exit code` is reported passing | the case name in an E line (E5, E7) | planned |
| O5 | S7, PE-005 | the published claim holds on both runtimes: same argv, same block — the node leg's block equals the bun leg's, byte for byte | P1 | P4 | execute-phase | `bun scripts/skill-lint.mjs --root <fixture>` and `node scripts/skill-lint.mjs --root <fixture>` (spawned through `process.execPath` in the suite) produce identical stdout, and `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` prints `PASS` | the byte-equal comparison and the `PASS` line in an E line (E5, E11) | planned |
| O6 | S2, S7 | the exit contract is unchanged: `PASS` 0, `FAIL` 1, usage error 2 with one stderr usage line and empty stdout | P1 | P3 | execute-phase | the pre-existing `--json carries the same findings and the scanner writes nothing` case exits 0 on PASS and 1 on FAIL, and `bun scripts/skill-lint.mjs --nope` exits 2 writing only stderr | the three observed codes in an E line (E4, E10) | planned |
| O7 | S1, AC7 | no test is weakened or deleted: the 25 pre-existing cases keep their assertions and the suite only grows | P1 | P2 | execute-phase | `git diff main...HEAD -- scripts/skill-lint.test.mjs` removes no `test(` line and no assertion line of a pre-existing case, and both runtimes report the same, larger, case count | the diff's removed-line count (0) and the case counts in an E line (E5, E6) | planned |
| O8 | S3 | the frozen reproducer is honoured: the same new case is red on the base commit's CLI and green on this one, under the same runtime, in the same `mktemp -d` copy | P1 | P2 | execute-phase | the base copy of `scripts/skill-lint.mjs` (`git show main:scripts/skill-lint.mjs`) under the new case exits 1, and the head CLI exits 0 | both runs in an E line (E7, E8) | planned |
| O9 | S5, S7 | the change is local to the two declared script paths, the unit folder, the roadmap row, the generated projection and the journal fragment | P1 | P5 | execute-phase | `git diff --name-only main...HEAD` lists only those paths | the path list in an E line (E9) | planned |
| O10 | S4 | the repository's deterministic gate still passes with the repair in place | P1 | P5 | execute-phase | `bun scripts/local-gate.mjs` prints `PASS` | the gate's verdict and step count in an E line (E11) | planned |
| O11 | S4, D2 | the class is reported, never swept or hidden: the census and the slice decision are written in this document and stated in the hand-off | P1 | P5 | execute-phase | `rg -n '105 call sites' docs/fix/895-skill-lint-runtime-divergence/SPEC.md` matches at least 2, and the hand-off names the slice | the matched lines and the hand-off text in an E line (E12) | planned |

## Triaged steps

> Verbatim from `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-route
> --triage 895-skill-lint-runtime-divergence` after the doc was cut:

```text
TRIAGE — 895-skill-lint-runtime-divergence (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/895-skill-lint-runtime-divergence
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/895-skill-lint-runtime-divergence/ (charter → docs/fix/895-skill-lint-runtime-divergence/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 895-skill-lint-runtime-divergence P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/895-skill-lint-runtime-divergence/status.md then dispatch_relay(packet: ".agentic-workflow/relays/895-skill-lint-runtime-divergence", leg: "1") as the final action · legs: 6 = 5 phases + 1 coherence review
```

The lane runs the owner's local inline apply workflow: no `review-change`, no
`audit-pr`, no fold cycle. The deterministic readers (`phase-lint`,
`unit-lineage`, `scaffold-contract`, `roadmap-settle`, `docs-generate --check`)
still run over the document, and the owner is the external verifier.

## Findings

No OPEN row: this unit runs the owner's local inline apply workflow (no
`review-change`, no `audit-pr`, no fold cycle), so neither writer of the
`review-findings` truth class ran over it. The owner is the external verifier.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-09, the issue, verbatim:

  ```text
  Origin: external verify of `fix/880-fold-path-protection-checkpoint` (known pre-existing issue 3 and `## Log` G5, recorded in `docs/fix/880-fold-path-guard/SPEC.md`; triaged 2026-12-08 under the owner's scope `D6`)

  ## What happens

  `scripts/skill-lint.test.mjs`'s sweep case answers differently by runtime: under `node --test` the shipped skills tree is **24 pass / 1 fail** (SL-09 REPORT lines from `skills/init-workspace` and `skills/log-session`), under `bun test` the same tree is **25 pass / 0 fail**. The scanner emits the same **983** SL-09 REPORT lines on both sides and at both base and head, so the divergence is the suite against the two runtimes — never the tree's content.

  The remote gate (`root-suite.yml`) runs `node scripts/local-gate.mjs`, so **the remote root-suite can never pass under node** while the local gate (bun-first, per `AGENTS.md`) stays green. Today the remote gate is manual-only and not a required check on PRs, but any future CI enforcement fails at the first run, and every gate receipt for this class needs the runtime-divergence caveat.

  ## Reproduction steps

  1. `node --test scripts/skill-lint.test.mjs` → 24 pass / 1 fail (the sweep case).
  2. `bun test scripts/skill-lint.test.mjs` → 25 pass / 0 fail.
  3. Same answer at `origin/main` (`a14c799e7`, `git archive` copy in `mktemp -d`) → base-identical, pre-existing.

  ## Where

  - `scripts/skill-lint.test.mjs` (the sweep case)
  - `skills/init-workspace/SKILL.md`, `skills/log-session/SKILL.md` (the SL-09 sources)
  - `.github/workflows/root-suite.yml` (the node runtime)

  ## Severity

  medium (functional but degraded — the remote gate is dead under its own runtime; nothing requires it green today)
  ```

## Next

P2 — land the two pipe cases alone in `scripts/skill-lint.test.mjs` and observe
the block case red under `node` (the base commit's CLI truncates; this commit
adds only the suite).

## References

- Issue #895 — `Closes #895`.
- Issue #885 — the sibling instance of the family (gate fails for environment or
  runtime reasons, never content); not this unit's.
- Unit `docs/fix/880-fold-path-guard/` — the external verify that produced the
  issue, and its `## Log` G5 differential.
- Feature 37 — `docs/features/37-phase-lint-script/review-findings.md` F22/F25,
  the owner of the exit-path shape this unit mirrors.
- `docs/ROADMAP.md` `## Fixes` row `[#895]`.

## Branch

`fix/895-skill-lint-node-bun-divergence`

## Depends on

none — independent.

## Regression scope

| Scenario | Verifies |
|---|---|
| a clean skill tree scans PASS with the header and tally lines intact | the pre-existing `a clean skill passes and the report names the scan scope (O10)` case |
| every `SL-01`…`SL-09` fixture still produces exactly its own finding, and each ablation still produces none | the 18 pre-existing check cases, unchanged |
| `--skill` still narrows to the named skill and refuses an unknown one with exit 2 | the pre-existing `--skill reports the named skill alone (O14)` case and the usage path |
| `--json` still carries the same findings, a `warnings` pane and the tally, and writes nothing | the pre-existing `--json carries the same findings and the scanner writes nothing (O1)` case |
| the shipped tree still scans PASS over ≥ 88 files | the pre-existing `the shipped skills tree passes the sweep (S12, O11)` case, now under both runtimes |
| the linter's reference docs still own the skip list and the numbered authoring rules | the two pre-existing reference cases |
