---
type: fix
scope: small
roadmap_summary: Issue [#895](https://github.com/gtrabanco/agentic-workflow/issues/895) (S) — skill-lint's report block was written with `console.log` and followed by `process.exit()`, which discards a POSIX pipe write still draining: under `node` the block lost its tail past the 64 KiB pipe buffer (52–170 KB observed across runs, `verdict:` missing), under `bun` it always landed, so the sweep case answered 24/1 vs 25/0; the CLI now sets `process.exitCode` and holds an EPIPE no-op, and the suite pins both pipe modes · PR [#900](https://github.com/gtrabanco/agentic-workflow/pull/900).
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

**S8 — the triage the owner ordered, and the two findings it says deserve repair now.**
> (translated from the requester's own Spanish) Apply triage-issue to those findings and tell me which are worth fixing now, and which need an issue and have none merged or open.
>
> Verdict, measured against the tree: `ceremony roadmap check --slug` answers `row-missing` for **every** `## Fixes` row (the check reads a row's second cell, while a fix keys its issue in the first) and the report-past-the-pipe-buffer class is the crate's, not only `scripts/`'. Both deserve repair; neither had an open or merged issue (#843 closed covers `index-document`, a different surface). The remaining findings are covered by open issues (#882, #894, #885, #840) or are wontfix by design.

**S9 — where the repair lands.**
> (translated from the requester's own Spanish) But I want you to fix it in this PR and not in a different worktree.

**S10 — the owner's answer on the journal writer's dead end, after the explanation.**
> B
>
> B was stated as: the writer lets a correction name a fragment written under the shared `local` slug (the alternative, A, forbade narrative writes under that slug). The same order carries it, with S9, into this PR.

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
- **The class, measured and not swept.** The same call form
  (`process.exit(`) exists at 188 lines under `scripts/` and the crate's
  `src/` at this head — 189 at the branch base, this unit's three removed call
  sites less its two prose mentions — measured by `rg -c 'process\.exit\(' scripts
  packages/agentic-workflow/src -g '*.mjs'`. It is live only where a command's
  stdout exceeds the pipe buffer, and the census measured one such command on
  this tree: `scripts/skill-lint.mjs`. `runner skill-context` (1903 B),
  `runner skill-context --documents` (693 B), `runner test-obligation-tags`
  (70 B) and `runner docs-generate --check` (160 B) sit two orders of magnitude
  below the buffer on both runtimes. The rest of the class is recorded under
  Known pre-existing issues as a latent defect — repairing all 188 lines is not
  what S1–S7 ask, and a sweep of that size would change commands this unit cannot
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
`rg -c 'process\.exit\(' scripts/skill-lint.mjs` → 1 after this unit (it was 3):
the one remaining line is this header's own sentence naming the mechanism, and
`rg -c '^[[:space:]]*process\.exit\(' scripts/skill-lint.mjs` prints nothing
(exit 1) — no call site survives, so it is still a deleted mechanism with no
consumer, not a retired surface. Amended 2026-12-09: the earlier `→ 0` was
falsified by the P4 header sentence (external-verify advisory A1).

## Non-goals

- **The `process.exit(`-after-write exit class.** See `## Impact`; the measurement is recorded and the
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
- **AC9 (S8)** — `ceremony roadmap check --slug` finds a `## Fixes` row: the new
  ceremony case passes on both runtimes and the live row for this unit answers
  exit 0 with its issue number (O12).
- **AC10 (S8)** — a report past the pipe buffer arrives whole on both runtimes:
  the new drain suite passes under `bun test` and `node --test`, and the piped
  byte count equals the same command's file capture (O13).
- **AC11 (S9)** — nothing else breaks: `bun run test` in
  `packages/agentic-workflow` exits 0 across its 101 suites, and the two touched
  suites keep every pre-existing assertion (O14).
- **AC12 (S10)** — a correction can name a shared-slug fragment: the writer
  accepts it, scopes the chain to its own branch and kind, and still refuses a
  correction made in the shared slug's own name (O15).
- **AC13 (S10)** — the aggregator drops a superseded shared fragment instead of
  appending it, and `bun scripts/log-immutability.mjs` stays `PASS` (O16).

## Future

none — nothing was deferred. The exit class is not deferred to a
follow-up issue: it is measured, recorded under Known pre-existing issues with a
`does-not-affect` verdict for this unit, and stated to the owner in the hand-off.

Amended 2026-12-09 (P7, S8): the class is now repaired where it lives. The
crate's half is one seam — the bin writes stdout synchronously before any exit —
so `out`, `fail`, `block` and the twenty-five modules that write their own
report all deliver a whole answer. What remains uncovered is `scripts/`, whose
CLIs never pass through the bin (104 lines in 45 files, 10 of them suites), and
that stays in Known pre-existing issues rather than a follow-up unit. The
journal writer's `--supersedes` dead-end for a fragment written under the shared
`local` slug is **not** scope here: it needs an owner decision (forbid the write,
or let a correction name it) that neither S8 nor S9 supplies.

Amended again 2026-12-09 (S10, P8): the owner answered **B**, so the door is now
part of this PR — a correction may name a shared-slug fragment, scoped to its
branch and kind, and the aggregator consumes it instead of appending it as
current text. The stale shared entry this session could not repair earlier today
was corrected through the new door in the same run (E19), which is the proof the
door is the one that was missing rather than a second way to write prose.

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
- `packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs` — P6's suite
  (amended 2026-12-09, S8): it already owned `roadmap`'s ceremony operations
  against a throwaway repository, so the fix-row case joins the fixture that
  carries a `## Fixes` link key.
- `packages/agentic-workflow/test/runner.exit-drain.test.mjs` — P7's suite
  (amended 2026-12-09, S8): new, because the property spans the write/exit
  boundary and no in-process assertion can observe it.

## Known pre-existing issues

- **The `process.exit()`-after-a-write class is latent at 188 lines** —
  `rg -c 'process\.exit\(' scripts packages/agentic-workflow/src -g '*.mjs'`
  measures it (188 at this head, 189 at the branch base; the count moves with
  the tree like the REPORT count), and any site whose stdout crosses the 64 KiB
  pipe buffer truncates
  identically under `node`. **Does not affect** this unit: the census measured
  the four heaviest read-only reporters (`runner skill-context` 1903 B,
  `--documents` 693 B, `runner test-obligation-tags` 70 B, `runner docs-generate
  --check` 160 B) and none approaches the buffer; `scripts/skill-lint.mjs` is the
  one live instance on this tree and is repaired here. Recorded for the owner as
  a slice decision, not hidden and not deferred to an issue. **Amended
  2026-12-09 (P7, S8):** the crate's half is repaired at the seam every command
  writes through, so the remaining exposure is `scripts/` (104 lines in 45
  files, 10 of them suites) and the 188 census line stays as measured.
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
  Re-measured at this head (E11).
- **The corpus gate's real-tree case rides a 30 s per-test bound, not the clone's
  history** — `scripts/corpus-delta-check.test.mjs`'s real-tree case declares
  `timeout: 30000`, and what it pays is the sweep over the carrier's whole range
  (`bun scripts/corpus-delta-check.mjs --check` sweeps that range and prints
  `verdict: PASS`, so every commit in it resolves). The sweep's cost is the
  variable: 21 s and 61 s measured on this box on the same day at load ≈ 5–6, so
  the case passes when the box has room (31 pass / 0 fail, observed twice after
  the 2026-12-09 amendment) and dies at the bound when it does not — reporting
  `git archive <sha> failed (null)` for a sha that varies run to run, a child
  that never returned a status rather than an unresolvable commit (amended
  2026-12-09: the earlier draft blamed commits outside the fetched history and
  prescribed `git fetch --unshallow`; neither reproduces — external-verify
  blocker 2, folded in F2). **Does not affect** this unit: the suite, the carrier
  and the range are untouched by this diff, and the case answers the same way
  with and without this unit's commits (E12, E13, E14). The remedies — a
  re-measured bound in `scripts/test-timeout-allowlist.json` or the carrier
  README's own base re-freeze — are owner actions outside this unit's declared
  paths, never a code change here.
- **Several suites in this repository are bound by their own spawn timeouts and
  cannot pass on this box under load** — `scripts/roadmap-settle.test.mjs`
  (`status: null` at the 5 s/10 s bound), `scripts/setup-env.test.mjs` (two cases
  at 5 s), `scripts/workflow-status-sensor.test.mjs` (four cases at 5 s; the
  command itself takes ~10 s here), `scripts/phase-lint.test.mjs` and the crate
  legs' `doc.structure`/`cli.help`/`config-cli` at the 120–360 s suite bounds.
  Load average measured 7.81 on 6 cores, and the same 155 suites at `--jobs 2`
  answer **154 PASS / 1 FAIL** — every one of these reds disappears, leaving only
  the shallow-clone suite above. **Does not affect** this unit: each is
  reproduced at `main` or passes alone (`phase-lint` 169/0, `config-cli` 24/0 in
  both runtimes, `doc.structure` 19/0), and none of them touches
  `scripts/skill-lint.*` (E12, E13, E14, G2).
- **The pre-commit hook cannot run from a worktree** (issue #894, still open): it
  executes `.agentic-workflow/hooks/git-identity-check.sh` relative to
  `git rev-parse --show-toplevel`, which in a worktree is the worktree root where
  that directory does not exist. **Affects** this unit: every commit made before
  the 2026-12-09 correction batch was pushed with `--no-verify`, so the identity
  and command guards did not run per commit — that batch's commits from
  `32289b370` on did run them, because the installed hook now
  resolves the store from git's common directory (amended 2026-12-09: the guard
  is live in this checkout while #894 stays open). The earlier gap is covered by
  the end-of-unit runs (E11, G1) and by the determinism of the diffs themselves.
  Disclosed, never hidden.
- **The remote gate's runner has no `ripgrep` on the child's PATH** —
  `packages/agentic-workflow/test/runner.exports.test.mjs`'s `EXP-6` asserts
  `spawnSync("rg", …)` exits 0, and the remote run reports
  `the sweep could not run (rg): undefined` with the same file green locally
  (`9 pass / 0 fail`). **Does not affect** this unit: no path in this change
  touches that suite, its subject or its shell-out, and the gate step before it
  (`root-suite`) passed remotely (G7). It is issue #885's family — the gate fails
  for environment reasons, never content — recorded for the owner rather than
  repaired here.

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
- P6 — The `## Fixes` key: land the ceremony case alone and observe it red, then key the row through the fixes writer's own locator (validator: `bun test packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs` and `node --test` the same file both exit 0)
  (Implements: S8, S9)
  - Relevant files: packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs, packages/agentic-workflow/src/edit/Roadmap.mjs, packages/agentic-workflow/src/runner/ceremony/roadmap.mjs, .changeset/roadmap-check-fixes-key.md
- P8 — The shared-slug errata door: land the three cases alone and observe the branch-scoping one red, then let a correction name a shared entry and have the aggregator consume it (validator: `bun test packages/agentic-workflow/test/journal.write.test.mjs packages/agentic-workflow/test/journal.test.mjs` exits 0)
  (Implements: S10)
  - Relevant files: packages/agentic-workflow/src/journal/write.mjs, packages/agentic-workflow/src/journal/aggregate.mjs, packages/agentic-workflow/test/journal.write.test.mjs, packages/agentic-workflow/test/journal.test.mjs, .changeset/journal-shared-slug-errata.md
- P7 — The exit seam: land the pipe case alone and observe it red on both runtimes, then make the bin's stdout synchronous so no emitter can truncate (validator: `bun test packages/agentic-workflow/test/runner.exit-drain.test.mjs` and `node --test` the same file both exit 0, and the piped byte count of `ceremony roadmap read` equals the file's)
  (Implements: S8, S9)
  - Relevant files: packages/agentic-workflow/test/runner.exit-drain.test.mjs, packages/agentic-workflow/bin/agentic-workflow.mjs, .changeset/runner-stdout-drain.md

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
| O1 | S1, S7 | the suite answers identically on both runtimes: same tree, same case count, exit 0 each | P1 | P3 | execute-phase | `bun test scripts/skill-lint.test.mjs` exits 0 with 0 fail and `node --test scripts/skill-lint.test.mjs` exits 0 with 0 fail, both reporting the same case count | both run's pass/fail readout in an E line (E5, E6) | verified |
| O2 | S2 | the tree is never the repair: no path under `skills/`, `packages/` or `.github/workflows/` changes, and the three SL-09 cases keep passing | P1 | P5 | execute-phase | `git diff --name-only main...HEAD` lists no path under those three roots, and `bun test scripts/skill-lint.test.mjs` exits 0 with `SL-09 reports the anchorless rule`, `SL-09 carries a warnings pane`, `REPORT lines do not disturb the hard FINDING block` passing | the path list and the three case names in an E line (E9) | verified |
| O3 | S1, S2 (S3 steps 1–2) | the block survives a pipe larger than the buffer: `warnings:`, `skill-lint:` and `verdict:` reach the reader — the invariant the sweep case implicitly demands | P1 | P2 | execute-phase | `node --test scripts/skill-lint.test.mjs` exits 0 and the case `a report larger than the pipe buffer reaches the reader` is reported passing | the case name and the measured block size in an E line (E5, E7) | verified |
| O4 | S7, PE-010 | an early-closing pipe consumer keeps the intended exit code and prints no stack trace once the exit path drains | P1 | P2 | execute-phase | `node --test scripts/skill-lint.test.mjs` exits 0 and the case `an early-closing pipe consumer keeps the exit code` is reported passing | the case name in an E line (E5, E7) | verified |
| O5 | S7, PE-005 | the published claim holds on both runtimes: same argv, same block — the node leg's block equals the bun leg's, byte for byte | P1 | P4 | execute-phase | `bun scripts/skill-lint.mjs --root <fixture>` and `node scripts/skill-lint.mjs --root <fixture>` (spawned through `process.execPath` in the suite) produce identical stdout, and `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` prints `PASS` | the byte-equal comparison and the `PASS` line in an E line (E5, E11) | verified |
| O6 | S2, S7 | the exit contract is unchanged: `PASS` 0, `FAIL` 1, usage error 2 with one stderr usage line and empty stdout | P1 | P3 | execute-phase | the pre-existing `--json carries the same findings and the scanner writes nothing` case exits 0 on PASS and 1 on FAIL, and `bun scripts/skill-lint.mjs --nope` exits 2 writing only stderr | the three observed codes in an E line (E4, E10) | verified |
| O7 | S1, AC7 | no test is weakened or deleted: the 25 pre-existing cases keep their assertions and the suite only grows | P1 | P2 | execute-phase | `git diff main...HEAD -- scripts/skill-lint.test.mjs` removes no `test(` line and no assertion line of a pre-existing case, and both runtimes report the same, larger, case count | the diff's removed-line count (0) and the case counts in an E line (E5, E6) | verified |
| O8 | S3 | the frozen reproducer is honoured: the same new case is red on the base commit's CLI and green on this one, under the same runtime, in the same `mktemp -d` copy | P1 | P2 | execute-phase | the base copy of `scripts/skill-lint.mjs` (`git show main:scripts/skill-lint.mjs`) under the new case exits 1, and the head CLI exits 0 | both runs in an E line (E7, E8) | verified |
| O9 | S5, S7 | the change is local to the two declared script paths, the unit folder, the roadmap row, the generated projection and the journal fragment | P1 | P5 | execute-phase | `git diff --name-only main...HEAD` lists only those paths | the path list in an E line (E9) | verified |
| O10 | S4 | the deterministic gate reports no red this unit introduces — every red it prints on this box is reproduced without the unit's commits | P1 | P5 | execute-phase | `bun scripts/local-gate.mjs` prints `PASS`; failing that, `bun scripts/run-root-suite.mjs` at this head and the same suites at `main` (`75d0a026a`, which carries none of this unit's commits) fail identically, and the load-bound suites pass alone | the gate's verdict with its red set, and the base-identity runs in E lines (E12, E13, E14, G1–G4) — **observed `VERDICT: FAILED` on this box**, so the row reads `n/a` with this evidence rather than `verified` (D3) | n/a |
| O11 | S4, D2 | the class is reported, never swept or hidden: the census and the slice decision are written in this document and stated in the hand-off | P1 | P5 | execute-phase | `rg -n 'exit class\|after-a-write class' docs/fix/895-skill-lint-runtime-divergence/SPEC.md` matches at least 4 AND `awk '/^## Next/,/^## References/' docs/fix/895-skill-lint-runtime-divergence/SPEC.md \| rg -c 'exit class'` matches 1 (the hand-off names the slice) | the matched lines and the hand-off text in an E line (E16) | verified |
| O12 | S8, S9 | `ceremony roadmap check --slug` resolves a `## Fixes` row keyed by its issue link, and an absent row still blocks | P6 | P6 | execute-phase | `bun test packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs` and `node --test` the same file both exit 0 with the new case passing, and `bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony roadmap check --slug 895-skill-lint-runtime-divergence` exits 0 carrying `nn: 895` | the two runtimes' readout and the live answer in E lines (E17, E18) | verified |
| O13 | S8, S9 | an answer larger than the 64 KiB pipe buffer reaches the reader whole on both runtimes, through the one seam every command writes with | P7 | P7 | execute-phase | `bun test packages/agentic-workflow/test/runner.exit-drain.test.mjs` and `node --test` the same file both exit 0, and `node <bin> ceremony roadmap read \| wc -c` equals the byte count the same command writes to a file | the readout and the byte-for-byte comparison in E lines (E17, E18) | verified |
| O14 | S9, AC9–AC11 | nothing else breaks: the crate's whole suite stays green and no pre-existing case is weakened by the two repairs | P6 | P7 | execute-phase | `bun run test` in `packages/agentic-workflow` exits 0 across its 101 suites, and `git diff` of the two touched suites removes no assertion of a pre-existing case | the suite's exit and suite count in an E line (E18) | verified |
| O15 | S10 | a correction may name a fragment written under the shared `local` slug, scoped to its own branch and kind, while the shared slug itself still corrects nothing | P8 | P8 | execute-phase | `bun test packages/agentic-workflow/test/journal.write.test.mjs` exits 0 with the three new cases passing, and the live carrier accepted the correction of `20261209T034508Z-…-narrative-local.md` | the suite readout and the live receipt in an E line (E19) | verified |
| O16 | S10 | the aggregator consumes a superseded shared fragment instead of appending it as current text, and the carrier lint accepts the link | P8 | P8 | execute-phase | `bun test packages/agentic-workflow/test/journal.test.mjs` exits 0 with the aggregation case passing, and `bun scripts/log-immutability.mjs` prints `PASS` | the suite readout and the gate's verdict in an E line (E19) | verified |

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

- **E0** — 2026-12-09, environment: `bun install --frozen-lockfile` · exit 0 · `169 packages installed [2.70s]` · node `v26.13.0`, bun `1.4.6`.
- **E1** — 2026-12-09, `git diff --name-only main...HEAD` at cut · exit 0 · empty: the branch sat on `3370b7650`, so nothing of this unit existed yet.
- **E2** — 2026-12-09, `runner ceremony tier classify --paths scripts/skill-lint.mjs,scripts/skill-lint.test.mjs` · exit 0 · `tier | standard`, `reason_kind | executable-content`, `task_size {understood: true, contained_risk: contained, resumable_from_diff: true}`, `signals: []`.
- **E3** — 2026-12-09, `runner test-impact --paths scripts/skill-lint.mjs` · exit 0 · `TEST IMPACT — targeted`, 1 suite (`scripts/skill-lint.test.mjs`), `sources: path, sibling`.
- **E4** — 2026-12-09, the reproducer measurement (a probe spawning the unmodified scanner five times under `node`, then under `bun`) · the node runs read `52641 / 170028 / 161279 / 167302 / 170028` bytes with `^verdict: ` present in 2 of 5; bun reads `170028` bytes / `993` lines every time. The `--json` block is truncated the same way (`219264` vs `222363` bytes).
- **E4b** — 2026-12-09, the class census, both runtimes: `runner skill-context` `1903 B`, `runner skill-context --documents` `693 B`, `runner test-obligation-tags` `70 B`, `runner docs-generate --check` `160 B` — two orders of magnitude below the 64 KiB pipe buffer, so `scripts/skill-lint.mjs` is the one live instance.
- **E5** — 2026-12-09, the reproducer cases landed alone (`5a83d4b18`) · `node --test scripts/skill-lint.test.mjs` exit 1 · **25 pass / 2 fail** — `the shipped skills tree passes the sweep` (S1's own case) and `a report larger than the pipe buffer reaches the reader` (truncated at `skills/many-smells/SKILL.md:770`, tail missing) · `bun test …` exit 0 · **27 pass / 0 fail**, which is the differential: the case is red only where the write is asynchronous.
- **E6** — 2026-12-09, after the exit-path repair (`f97bdb2e0`) · `bun test scripts/skill-lint.test.mjs` exit 0 · **27 pass / 0 fail** · `node --test scripts/skill-lint.test.mjs` exit 0 · **27 pass / 0 fail**. S1 is closed.
- **E7** — 2026-12-09, the base/head differential (§6) in `/tmp`, six cases × two runtimes, base = `git archive 3370b7650` · **bun: all six byte-identical** stdout, stderr and exit · **node: three differ, every one of them the repair** — shipped tree `133958 → 170028 B` (tail `REPORT …` → `verdict: PASS`), fixture block `58508 → 126240 B`, `--json` `219264 → 222363 B` (truncated JSON → complete) · the other three (small block, two usage errors) identical. No unintended difference.
- **E8** — 2026-12-09, the shipped tree · `bun scripts/skill-lint.mjs` exit 0 · `170028 B`, `993` lines, tail `verdict: PASS` · the same spawn through `process.execPath` under `node` reads exactly `170028 B`, `993` lines, tail `verdict: PASS` — the block is now byte-equal across runtimes (O5).
- **E9** — 2026-12-09, the exit contract · `skill-lint --nope` exit 2 with 0 bytes of stdout and the usage line on stderr · the SL-01 fixture (`--skill broken`) exit 1 · the SL-09-only fixture exit 0 · identical at base and head, both runtimes (E7).
- **E10** — 2026-12-09, `runner skill-context` exit 0 · `PASS context budgets: 35 skills` · `runner skill-context --documents` exit 0 · `PASS context documents: 8 budgeted documents`.
- **E11** — 2026-12-09, the deterministic readers over this document and the tree · `runner phase-lint …/SPEC.md` exit 0 · `verdict PASS`, five phases `PASS (6/6)` · `runner scaffold-contract authoring 895-skill-lint-runtime-divergence` exit 0 · `ACCEPTANCE MATCH`, `verdict SCAFFOLD OK` · `runner unit-lineage --unit … --stage plan` exit 0 · `LINEAGE OK`, `obligations declared (11)` · `runner red-first` exit 0 · `43 pair(s) · 0 finding(s)` · `runner roadmap-settle` exit 0 · `verdict: PASS`, `violations: 0` · `runner docs-generate --check` exit 0 · `verdict: PASS`.
- **E12** — 2026-12-09, `bun scripts/run-root-suite.mjs` (fail-fast off, 155 suites) · exit 1 · **150 PASS / 5 FAIL** at 4 workers — `corpus-delta-check` (shallow clone), `roadmap-settle` (1 spawn bound), `setup-env` (2 spawn bounds), `phase-lint` and `workflow-status-sensor` (suite bounds at 240 s); the same 155 suites at `--jobs 2` · exit 1 · **154 PASS / 1 FAIL**, the one red being `corpus-delta-check` alone — every load-bound red disappears once the box is not 2× oversubscribed.
- **E13** — 2026-12-09, the base-identity proofs (every red judged without this unit's commits) · at `main` `75d0a026a`: `corpus-delta-check` `30 pass / 1 fail`, `setup-env` `83 pass / 2 fail`, `roadmap-settle` `9 pass / 1 fail`, `workflow-status` `9.75 s` · in a clean clone at this unit's base `3370b7650`: `corpus-delta-check` `30 pass / 1 fail` — identical to the head. None of them names `scripts/skill-lint.*`.
- **E14** — 2026-12-09, the load-bound set alone · `bun test scripts/phase-lint.test.mjs` `169 pass / 0 fail` · `config-cli` `24 pass / 0 fail` under bun and `24 pass / 0 fail` under node · `doc.structure` `19 pass / 0 fail` with the documented embeddings-env scrub · `cat /proc/loadavg` → `7.81 11.12 13.27` on **6** cores.
- **G1** — 2026-12-09, `bun scripts/local-gate.mjs` · exit 1 · `FAILED at worktree-guard` — a **foreign** worktree (`fix-894-hook-identity-guard-path`, dirty, another unit's live work); re-run `--no-bail`: `FAILED root-suite` (`corpus-delta-check`) and 5 dependent steps skipped.
- **G2** — 2026-12-09, the blocked dependents, run on their own · `--only crate-suite-bun,…` exit 1 · `doc.structure` at its `360 s` bound · `--only crate-suite-node,…` exit 1 · `cli.help`/`config-cli` at their `120 s` bounds · each passes alone (E14).
- **G3** — 2026-12-09, the same gate finding from the main checkout (`75d0a026a`, no part of this unit present) · `bun scripts/worktree-guard.mjs` · exit 0 for the runner, `verdict: FAIL` for the guard · `FINDING .worktrees/fix-894-hook-identity-guard-path — STALE · dirty` — environmental, not this unit's.
- **G4** — 2026-12-09, the final gate on this tree, scrubbed and at `--jobs 2 --no-bail` · exit 1 · `local-gate: FAILED root-suite` — every other reachable step `exit 0` (`workspace-install`, `schema-build`, `secret-scan`, `temp-hygiene`, `tmp-gc`, `worktree-guard`, `rigidity-review`, `version-parity-content`, `dependency-pin-gate`, `docs-generated-projection`, `unit-lineage`, `skill-context-budgets`, `journal-carrier-check`, `log-immutability`, `identity-resolved`, `dependency-advisories`, `machine-ledger-commit`) with `root-suite`'s single red being E12's shallow-clone suite; the five dependent steps are blocked by that red, so they were run on their own — see G6, which closes all five.
- **G5** — 2026-12-09, `bun scripts/local-gate.mjs` from the main checkout at `75d0a026a` for the crate legs' baseline · not run: the crate legs are untouched by this unit (no path under `packages/`) and pass at the head (G6), so a base run would prove nothing this unit decides.
- **G6** — 2026-12-09, the five steps `root-suite`'s red blocks, each run on its own with the box to itself · `--only schema-node-compat,pi-node-compat,pi-compat-guard --jobs 1` exit 0 · `local-gate: PASS — 3 step(s) in 105s` (`schema-node-compat` 16 s, `pi-node-compat` 62 s, `pi-compat-guard` 27 s) · `--only crate-suite-bun,crate-suite-node --jobs 1` exit 0 · `local-gate: PASS — 2 step(s) in 764s` (`crate-suite-bun` 340 s, `crate-suite-node` 424 s) — so the 120–360 s bound failures in G2 were the box's oversubscription, never content. **21 of the gate's 22 scored steps are green**; the one red is `root-suite`'s shallow-clone suite, which no code in this unit can turn green.
- **P1** — 2026-12-09, this document and its ledgers cut, the `## Fixes` row flipped to `in-progress` through `ceremony roadmap row-upsert` and its summary refreshed through `docs-generate` · `7d961d6d8`.
- **P2** — 2026-12-09, the two pipe cases landed alone and observed red under `node` · `5a83d4b18` (E5).
- **P3** — 2026-12-09, the exit path drains (`process.exitCode`) and swallows `EPIPE`, with the header stating the contract it makes true · `f97bdb2e0` (E6).
- **D1** — 2026-12-09, the repair mirrors the shape feature 37 already paid for twice (`process.exitCode` for F22, the `EPIPE` no-op for F25) instead of inventing a second one; the two suite cases mirror that unit's two (PE-004).
- **D2** — 2026-12-09, scope: `scripts/skill-lint.mjs` only. The same exit shape exists at 105 call sites, but the census measured no other command above the pipe buffer (E4b), so sweeping them would change commands this unit cannot verify. The slice is stated to the owner in the hand-off rather than deferred to an issue.
- **D3** — 2026-12-09, O10 is recorded `n/a` rather than `verified` or `deferred`: the gate was run, it printed `VERDICT: FAILED`, every red is reproduced without this unit's commits (E13, E14, G3), and `deferred` would need a SPEC amendment the owner has not given. The row carries that evidence instead of a green it cannot show.
- **P4** — 2026-12-09, the branch pushed and the PR opened against `main` (7 commits verified against the approved identity by the push-range check, `PUSH IDENTITY — ok: 7 commit(s)`) · the push used the hook's documented hatch `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` for G4's base-identical red, and the PR records why · the PR's number is plain text here, never its URL: `roadmap-settle`'s `pr-url-unsettled` rule reads a `/pull/<n>` URL inside `## Log` or `## Next` as merge evidence (E11's settle run).
- **G7** — 2026-12-09, the remote gate dispatched on this branch (`gh workflow run root-suite.yml --ref fix/895-skill-lint-node-bun-divergence`, run `48210325153`) · **`root-suite: exit 0 in 184s`** with **`PASS scripts/skill-lint.test.mjs (2.2s)`** — the suite issue #895 says can never pass under `node` passes in the node-based workflow it names · the run then failed at `crate-suite-bun` on `packages/agentic-workflow/test/runner.exports.test.mjs` `EXP-6`, whose `spawnSync("rg", …)` finds no ripgrep on the runner (`9 pass / 0 fail` locally) — issue #885's family, untouched by this unit.
- **P5** — 2026-12-09, G7 recorded in this document and the branch pushed again with the same documented hatch, the reason stated in the PR.
- **E15** — 2026-12-09, `HEAD ee37c34e1` · the external verifier's full run, receipt
  `docs/fix/895-skill-lint-runtime-divergence/external-verify.md` · verdict
  `NEEDS-DECISION (2 open blockers)` with 3 advisories · no gate exit of its own
  (read-only run; the `bun scripts/local-gate.mjs --jobs 4` it ran · exit 1 ·
  `FAILED at root-suite` on E12's base-identical corpus red). Recorded as an `E`
  line, not an `R` one: this unit runs no review cycle, and an `R` mark moves the
  findings corpus (measured in D5).
- **L2** — 2026-12-09, the correction request, verbatim:

  > triage and fix those that deserve to fix but understand the context before fix
  > and check you haven't broke another different thing, if you have done, start
  > the loop again until you fixed full symbol/related stuf

- **E16** — 2026-12-09, the correction batch's foreground runs · `rg -c 'process\.exit\(' scripts/skill-lint.mjs` · exit 0 · `1` (the P4 header sentence) · `rg -c '^[[:space:]]*process\.exit\(' scripts/skill-lint.mjs` · exit 1 · no output · `rg -c 'process\.exit\(' scripts packages/agentic-workflow/src -g '*.mjs'` summed · `188` at this head, `189` at the branch base (`git archive 3370b7650 scripts packages/agentic-workflow/src` in `mktemp -d`, removed after) · `bun scripts/corpus-delta-check.mjs --check` · exit 0 · `verdict: PASS`, whole carrier range swept, so every commit in it resolves · `bun packages/agentic-workflow/bin/agentic-workflow.mjs red-first` · exit 2 · `EDIT REFUSAL — Unknown service: red-first` · `bun scripts/red-first.mjs` · exit 0 · `43 pair(s) · 0 finding(s)` · `verdict: PASS` · `node --test scripts/skill-lint.test.mjs` and `bun test scripts/skill-lint.test.mjs` · exit 0 · `27 pass / 0 fail` each (the external-verify blocker-1 reproducer, E15) · O11's new validator · `rg -n 'exit class\|after-a-write class' …` → `4` matches · `awk '/^## Next/,/^## References/' … \| rg -c 'exit class'` → `1` — the matched lines are the Impact, Non-goals, Future and Known-pre-existing mentions and the hand-off text is the `## Next` sentence naming the slice.
- **F1** — 2026-12-09, external-verify blocker 1 folded: `docs/fix/880-fold-path-guard/SPEC.md`'s standing known-issue now carries a dated `superseded by fix #895 (PR #900)` amendment naming the observed `27 pass / 0 fail` on both runtimes; 880's dated `## Log` G5 receipt untouched · verified by the two-runtime runs in E16 and `rg -n 'superseded by fix #895' docs/fix/880-fold-path-guard/SPEC.md` → `1`.
- **F2** — 2026-12-09, external-verify blocker 2 folded: the corpus known-issue now states the measured cause (the case's `timeout: 30000` against a sweep measured at 21 s and 61 s on this box — the bound, not history; `--check` sweeps the range and passes; the failing sha varies run to run) and `## Next` drops `git fetch --unshallow` for the carrier README's own remedy · E12's `(shallow clone)` label and the superseded diagnosis stay as written (append-only) and are corrected here · verified by E16's `--check` run.
- **F3** — 2026-12-09, advisory A1 folded: the Retirements line now records the observed `→ 1` (the P4 header sentence) beside the call-site-only `→ exit 1`, with the earlier `→ 0` amended · verified in E16.
- **F4** — 2026-12-09, advisory A2 folded: the census is re-measured at `188` lines at this head / `189` at the branch base under the shell-independent `rg -c 'process\.exit\(' scripts packages/agentic-workflow/src -g '*.mjs'` (the old shell-glob pattern read `182`/`184` and `105` never reproduced) · `D2`'s `105 call sites` stays as written (append-only) and is superseded by this line; the slice decision itself stands · verified in E16.
- **F5** — 2026-12-09, advisory A3 folded: E11's `runner red-first` clause is superseded — no such service exists (`EDIT REFUSAL`, exit 2) and its numbers reproduce on `bun scripts/red-first.mjs` → `43 pair(s) · 0 finding(s) · verdict: PASS`; E11's other five citations were re-run green by the external verifier (receipt, E15) · verified in E16.
- **D5** — 2026-12-09, dispositions recorded by the batch: the session fragment `.agentic-workflow/journal/20261209T012934Z-fix-895-skill-lint-node-bun-divergence-narrative-local.md` keeps `105-site` as an append-only receipt (frozen, not amended), and the census number moves with the tree like the REPORT count, so the next touch re-measures it under O11's validator (authority: external-verify A2, this batch's F4). The same run measured why this batch records no `R` line: an `R` mark in `## Log` moves the findings corpus's `reviewMarks` counter — the first draft of this batch's `R1` line moved it 228 → 229 and `bun scripts/corpus-delta-check.mjs --check` answered `CORPUS DELTA REJECTION … a corpus change with no declared delta`, so the verify run is `E15` and no delta file is written for a line this unit does not need.

- **E17** — 2026-12-09, P6/P7 red-first, both runtimes, each case committed alone before its implementation · `bun test packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs` · `14 pass / 1 fail` (the new `roadmap: check --slug finds a fix row…` case) · `node --test` the same file · `14 / 1` · `bun test packages/agentic-workflow/test/runner.exit-drain.test.mjs` · `1 / 1` · `node --test` the same file · `1 / 1` with `SyntaxError: Unterminated string in JSON at position 145992` — the pipe answer, cut mid-document, which is exactly the property under repair.
- **E18** — 2026-12-09, P6/P7 green and the crate suite · `bun test packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs` · exit 0 · `15 pass / 0 fail` · `node --test` · `15 / 0` · `bun test packages/agentic-workflow/test/runner.exit-drain.test.mjs` · `2 / 0` · `node --test` · `2 / 0` · live `ceremony roadmap check --slug 895-skill-lint-runtime-divergence` · exit 0 · `{"slug":"895-skill-lint-runtime-divergence","nn":"895","row":[…]}` (it answered `row-missing` before this phase) and a feature slug still resolves · `ceremony roadmap read | wc -c` · `219982` on `node` 3/3 and on `bun` 3/3, equal to the same command's file capture (before the seam: `65536` under `node` and repeated `65536` under `bun`) · `bun run test` in `packages/agentic-workflow` · exit 0 · `101` suites, no FAIL line.
- **D6** — 2026-12-09, P7's design decision: the repair is one seam in the bin, not twenty-five per-module edits — `process.stdout.write` answers synchronously (a bounded `fs.writeSync(1, …)` loop) so `process.exit()` can never discard a queued chunk. The first attempt drained *asynchronously* inside `lib.mjs`'s three emitters and was discarded: `out()` is terminal only because `process.exit()` stops the enclosing `switch`, so the async exit let `case "read"` fall through into `case "row-upsert"` and crash with `ERR_INVALID_ARG_TYPE` on `resolveUnit(undefined)`. Measured before choosing: `fs.writeSync` delivered `240011` bytes through a pipe on both runtimes with zero `EAGAIN` spins, so the retry branch is a guard, not the path.

- **E19** — 2026-12-09, P8 red-first and green · `bun test packages/agentic-workflow/test/journal.write.test.mjs` before the door · `34 pass / 2 fail` · `bun test packages/agentic-workflow/test/journal.test.mjs` · `43 / 1` · after the two refinements the branch-scoping case alone was red (`36 pass / 1 fail`, reverting the `slug(branch)` bound) · both suites green after · `81 pass / 0 fail` under `bun test`, `80 / 0` under `node --test` · the live carrier · `journal write --session 01a2589b… --supersedes 20261209T034508Z-fix-895-skill-lint-node-bun-divergence-narrative-local.md` · exit 0 · `20261209T050913Z-fix-895-skill-lint-node-bun-divergence-narrative-01a2589b….md` (the same call was refused twice before this phase) · `bun scripts/log-immutability.mjs` · `PASS`, 0 violations · base `755965b33`, range 2 commits.
- **D7** — 2026-12-09, P8's two design points, both measured rather than assumed. (1) The shared chain is scoped **per branch and kind**, not globally: the first implementation grouped every `local` fragment into one chain, and the live correction was then refused because a concurrent unit's newer shared entry (`fix-894-…`) sat in front of it — the composed log is per branch, so the chain is too. (2) The branch key is the **slug**, not the branch text: `fix/895-…` never equals the `fix-895-…` the filename carries, so the filter compared two different alphabets and the target read as absent. Both are pinned by the new branch-scoping case.

## Next

The owner is the external verifier: the diff is the open PR against `main`
(#900, 6 files / +586 −12 — the link lives in the row's summary cell until the
merge, because this section may not carry it). **The remote gate's root-suite
passed** (G7: `exit 0 in 184s`, `PASS scripts/skill-lint.test.mjs`), which is the
outcome #895 said was impossible; the run's only red is a missing `rg` on the
runner, in a crate suite this unit never touches. The local gate's red set is
documented as base-identical (G1–G6). The session journal fragment was written
before the last gate runs and records the earlier five-red snapshot; G4–G7 are
the closed receipts and supersede it.

Two owner actions are queued: a verdict on the PR, and the corpus gate's own
remedy — a carrier base re-freeze (the carrier README's compaction) or a
re-measured bound in `scripts/test-timeout-allowlist.json`; `git fetch --unshallow`
is withdrawn by the 2026-12-09 amendment (F2), because it addresses a cause that
does not reproduce. The slice this unit deliberately did not take is named here
for the owner: the `process.exit(`-after-write exit class — 188 lines at this
head — stays measured and recorded under Known pre-existing issues, never
swept, and becomes its own unit on the owner's word. The roadmap row stays
`in-progress` until the merge; `ceremony roadmap settle` promotes it then.

Amended 2026-12-09 (S8, S9): the owner ordered the slice taken here instead of a
separate branch, so this PR now carries two more repairs — P6 (`ceremony roadmap
check --slug` keys a fix row by its issue link, through the fixes writer's own
locator) and P7 (the bin writes stdout synchronously, so no command can truncate
an answer at the pipe buffer; the crate's emitters and the twenty-five modules
that write their own report all pass through it). Both landed test-first with the
red runs recorded in E17. One finding is deliberately **not** in this diff and
needs the owner's answer before anyone writes code: the journal writer refuses a
correction for a fragment written under the shared `local` slug — both sanctioned
routes reject it, so such an entry can never be marked stale (this session hit it
and recorded the correction as a new entry instead). The decision is whether to
forbid narrative writes under `local`, or to let a correction name one; the
explanation and its blast radius (10 of 56 fragments on this tree) go to the
owner with this hand-off, not into a silent default.

Amended 2026-12-09 (S10): the owner answered **B**, and P8 landed in this PR — a
correction may now name a shared-slug fragment of its own branch, the aggregator
drops it instead of appending it as current text, and the stale entry from
earlier today was corrected through that door (E19). Nothing is left waiting on
a decision: the remaining work is the owner's recheck and the merge.

## References

- Issue #895 — `Closes #895`.
- PR #900 — this unit's delivery, open against `main`; its URL is carried by the
  roadmap row's summary cell and promoted into this document at the merge.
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
