---
type: fix
scope: xs
---

# fix/484-chore-deps-pin-drift

> The runner crate's `typebox` pin (`1.4.5`) is behind the registry's latest
> (`1.4.6`). The drift lands as one deliberate `fix(deps)` unit: the pin moves,
> the lock rides the same commit, and the release intent carries the notes
> window the watch named but did not read.

## Issue

`#484` — tracked issue in the project's forge. The PR must close it via
`Closes #484` in the body (the commit carries the footer, so the merge closes it).

## Specs

**S1 — the drift the watch named.**
> "`@gtrabanco/agentic-workflow` pins `typebox` at **1.4.5**,
> but the registry published **1.4.6**."

**S2 — the delivery shape and the parity rule.**
> "**The fix is a deliberate `fix(deps)` PR**: bump the pin and the package
> version together, with the CHANGELOG companion row — the rule lives in
> `docs/workflow/PACKAGES.md` (Version bumps)."

**S3 — never an automation side effect.**
> "Nothing is bumped automatically — dependency upgrades are never side effects
> of other work."

**S4 — read the window's notes and record what mattered.**
> "Release notes: https://github.com/sinclairzx81/typebox/releases
> Read the release notes that cover this window before bumping, and record in
> the PR which changes matter here and which do not: the watch names the
> version that moved, not what it changed."

**S5 — the watched manifest.**
> "Watched manifest: `packages/agentic-workflow/package.json`"

**S6 — the closure trace.**
> "Resolve by closing this issue from that PR (a `Closes` footer keeps the trace)."

## Impact

- `packages/agentic-workflow/package.json` — the `typebox` pin `1.4.5` →
  `1.4.6`. No other field changes; no dependency added or removed.
- `bun.lock` (root, the workspace's one lockfile) — the resolved artifact and
  its integrity ride the same commit, so `bun install --frozen-lockfile` stays
  installable.
- `.changeset/484-typebox-pin-bump.md` — new; the release intent for the crate
  (`@gtrabanco/agentic-workflow`: patch) and the S4 notes record.
- `docs/ROADMAP.md` `## Fixes` row + `docs/LOGS.md` session entry + the
  `docs/generated/` projections that read the unit tree.
- Consumers: the crate imports `typebox` lazily from one place
  (`src/doc/envelope.mjs:32-34`, `import("typebox")` + `import("typebox/compile")`)
  and builds only `Type.Object/…` schemas — no changed export of 1.4.6 is
  reached (PE-006). No skill, template, or package README states the typebox
  version, so no prose stops being true.

## Retirements

None — the change only adds. It supersedes no surface: the pin is a value, not
a contract, and the previous version leaves no helper, flag or doc behind. The
one narration that names the old number (`docs/fix/374-pluggable-session-journal/`
PE-010 and `docs/fix/366-doc-cli/` PE-012) is a historical ledger of what that
unit read at its own cut, which is never rewritten.

## Non-goals

- The `--pins` gate's default wiring. `scripts/version-parity-gate.mjs:672`
  resolves `packageDir` to `PACKAGE_DIR` (the Pi package) when `--package` is
  absent, and `scripts/local-gate.mjs:309` runs it without `--package`, so the
  crate's pins are checked only when a caller passes the flag — while the
  script's own header says "by default every package under `packages/` is
  checked". S1's premise ("the PR-time `--pins` half fails the same drift")
  therefore does not hold for the wired gate. Reported as F1, not fixed here:
  it is a behavior change to a gate, needs its own unit, and this unit must not
  widen its own diff.
- The runner's `node` **is** installed (`v26.13.0` via `fnm`, `/home/agent/.local/share/fnm/node-versions/v26.13.0/installation/bin`) — it is missing from the non-interactive shell's `PATH`, not from the machine. An earlier pass of this unit concluded the opposite from `which node`; PE-009 corrects it and E12–E14 re-run every leg under the real binary.
- A version bump of the crate itself: the release train moves package versions
  at cut (`scripts/release.mjs apply`), and the release intent is the changeset
  (PE-004). No manual bump, no second 4.10.x row.

## Risk tier

Computed by `bun scripts/ceremony.mjs tier classify --paths …` over this unit's
declared paths at the cut; copied verbatim, never written from memory.

- **Cut verdict** — `standard` (`reason_kind: executable-content` — 2 paths
  carry executable content: `bun.lock`, `packages/agentic-workflow/package.json`)
  · **Task Size** — `understood: true`, `contained_risk: contained`,
  `resumable_from_diff: true`, `ceremony: unit-doc`, `verification: gates` ·
  **signals** — `[]`
- **Named high-risk item** — none — not a high-tier unit

## Acceptance criteria

- **AC1 (S1)** — the crate's `typebox` pin names the registry's latest release
  and the drift reproducer turns green: `bun scripts/pin-watch.mjs --check`
  exits 0 with no `drift:` line, and
  `bun scripts/version-parity-gate.mjs --pins --package packages/agentic-workflow`
  exits 0 (both were exit 1 at the cut, E1/E2).
- **AC2 (S2)** — the release intent declares the package and the content half
  accepts it in place of a manual bump:
  `bun scripts/lint-changeset.mjs .changeset/484-typebox-pin-bump.md` exits 0
  and `bun scripts/version-parity-gate.mjs --content --base origin/main`
  exits 0.
- **AC3 (S3)** — the drift lands only through this unit's own commits: the
  branch's diff is the pin, the lock, the changeset and the unit's docs, and
  no other work is folded in — `git diff --stat origin/main...HEAD` names
  exactly those paths.
- **AC4 (S4)** — the window is read and its record separates what matters from
  what does not: the changeset body names the 1.4.5→1.4.6 surface change
  (`Schema.Pointer` / `Schema.Resolve` namespace re-export, `Indices` →
  `Fragments` plus `EncodeFragment`/`DecodeFragment`, the `_pathing` module
  removed, the engine's namespace-import rewrite) and states that the crate
  reaches none of it.
- **AC5 (S5)** — the bumped manifest is the crate's and the lock agrees with
  it: `rg -c '"typebox": "1.4.6"' packages/agentic-workflow/package.json`
  matches 1, `rg -c 'typebox@1\.4\.6' bun.lock` matches 1, and
  `bun install --frozen-lockfile` exits 0.
- **AC6 (S6)** — the trace exists: `git log -1 --format=%B | rg -c 'Closes #484'`
  matches 1 on the implementation commit.

## Future

none — nothing was deferred. The `--pins` default wiring is a finding for the
owner's triage (F1), not a deferred row of this unit.

## Future cost

| Standing obligation | Who it binds |
|---|---|
| A pin bump is only ever a deliberate `fix(deps)` unit with its release intent — never a side effect of unrelated work | every future dependency bump |
| The crate's `typebox` surface stays the `Type` builders plus `typebox/compile`; reaching for `Schema.Pointer` / `Schema.Resolve` / pointer helpers would put a second 1.4.x-renamed API in the load path | future `doc` / schema work in the crate |

## Applicable tests

No new test — the change is a manifest value and its lock, and every rule it
must satisfy already has an owner-backed check. The suite set it runs:

- `scripts/pin-watch.test.mjs` — the drift evaluator that produced the finding
  (its fixtures cover exact-pin drift, the local-sibling rule and partial pins;
  the change adds no code to it).
- `scripts/version-parity-gate.test.mjs` — the content/pins matrix the gate
  change would live in (unchanged here).
- `packages/agentic-workflow/test/` (crate suite, `bun test --timeout=30000 test/`)
  — the regression set for the bumped runtime: the `doc` envelope validation is
  the only path that loads `typebox`.

The differential (§6) is the crate suite at base vs head: no new failure is
allowed, and the base copy's three `node`-spawning failures disappear once the
runner is on `PATH` (E12: 586/586 at head on both runtimes).

## Known pre-existing issues

- **`version-parity-gate --pins` defaults to the Pi package only** — the
  script's header and `docs/workflow/PACKAGES.md` both say every package under
  `packages/` is checked, `main()` does not. `scripts/local-gate.mjs:309` runs
  it flagless, so a crate-only pin drift passes the wired gate.
  **does-not-affect** this unit's deliverable (the drift is caught by
  `pin-watch` and by `--pins --package packages/agentic-workflow`); it
  **affects** the premise S1 quotes. Recorded as F1 for the owner.
- **No `node` on the non-interactive `PATH`** (it is installed via `fnm` at
  `/home/agent/.local/share/fnm/node-versions/v26.13.0/installation/bin`) —
  with it on `PATH` every leg is green (E12–E14); without it three crate suites
  that spawn `node` fail and the `node --test` leg cannot run at all.
  **does-not-affect** the verdict; it is a shell-environment gap, corrected by
  PE-009.
- **A stale, dirty worktree other than this one**
  (`feat-427-config-unified-config-file-schema`, merged into `origin/main`) —
  `scripts/worktree-guard.mjs` reports it and the local gate therefore fails
  that one step. Reproduced from the primary checkout itself, so it is
  repository-local state **does-not-affect** this unit; it is not repaired here
  (deleting another session's worktree is not this unit's business).
- **Worktree root carries git's admin files as untracked entries** (`HEAD`,
  `index`, `logs/`, …) because the worktree lives at `.git/worktrees/<name>` —
  **does-not-affect** this unit; explicit revs are used for every diff.

## Tasks

- P1 — Cut the unit doc, both planning ledgers and the `## Fixes` row (validator: `bun scripts/unit-route.mjs --triage 484-chore-deps-pin-drift` exits 0)
  (Implements: S1, S2, S3, S4, S5, S6)
- P2 — Move the pin in the crate manifest and refresh the root lockfile (validator: `bun install --frozen-lockfile` exits 0 and `rg -c 'typebox@1\.4\.6' bun.lock` matches 1)
  (Implements: S1, S5)
- P3 — Ship the release intent with the notes window record (validator: `bun scripts/lint-changeset.mjs .changeset/484-typebox-pin-bump.md` exits 0)
  (Implements: S2, S4)
  Relevant files: .changeset/484-typebox-pin-bump.md
- P4 — Verify the drift reproducers and the crate differential (validator: `bun scripts/pin-watch.mjs --check` exits 0 and `bun scripts/version-parity-gate.mjs --content --base origin/main` exits 0)
  (Implements: S1, S2, S3)
- P5 — Docs and state: roadmap row, session log, projections (validator: `bun scripts/docs-generate.mjs --check` exits 0 and `bun scripts/roadmap-settle.mjs` verdict PASS)
  (Implements: S1, S2, S6)

### Planning evidence

One row per Engineering claim (column order and vocabularies owned by
`skills/pre-execution-review/references/LEDGERS.md`).

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | registry | `typebox`'s latest published release is `1.4.6` (2026-11-08T10:59:01Z); `1.4.5` published 2026-11-06T10:28:44Z, so the window is one release | `https://registry.npmjs.org/typebox` (`dist-tags.latest`, `time`) fetched 2026-11-09 | current | O1, O2 |
| PE-002 | repository | the drift is real at the cut HEAD `2a28f038`: the crate pins `1.4.5` and the watch reports it | `packages/agentic-workflow/package.json:31`; `bun scripts/pin-watch.mjs --check` → exit 1, `drift: @gtrabanco/agentic-workflow · typebox 1.4.5 → 1.4.6` (E1) | current | O1, O2 |
| PE-003 | repository | `version-parity-gate --pins` defaults to `PACKAGE_DIR` (Pi only) when `--package` is absent, and the local gate calls it flagless — so the crate's pins are only checked with an explicit `--package` | `scripts/version-parity-gate.mjs:672`; `scripts/local-gate.mjs:309`; `bun scripts/version-parity-gate.mjs --pins` → PASS (E2a) vs `--pins --package packages/agentic-workflow` → FAIL (E2b) | current | O1, F1 |
| PE-004 | repository | a valid `.changeset/*.md` declaring the package satisfies the version-parity content half in place of a manual version bump, and the release train applies it at cut | `docs/workflow/PACKAGES.md:37-41`; `scripts/version-parity-gate.mjs` header; precedent `3135e366` (#425, the same package and the same drift class) | current | O4, O7 |
| PE-005 | repository | no deterministic emitter writes a single package's companion CHANGELOG row: `insertCompanionRow` runs only inside `release.mjs apply` (the whole train), and the crate's `changelog` op cannot address the `#### [\`name\`](path)` heading | `scripts/release.mjs:817`; `packages/agentic-workflow/src/edit/Changelog.mjs:44` (`^#### \`(.+)\`` regex); `packages/agentic-workflow/bin/agentic-workflow.mjs:1145` | current | O4 |
| PE-006 | tool-behaviour | `typebox` 1.4.6 changes no surface the crate reaches: the crate imports `Type` builders and `typebox/compile` only, while the release's changes are in `Schema.Pointer` / `Schema.Resolve` namespacing, pointer fragments and the engine's internal imports | `packages/agentic-workflow/src/doc/envelope.mjs:32-34`; npm tarball diff 1.4.5 vs 1.4.6 (24 files differ, 2 removed: `build/schema/engine/_pathing.{mjs,d.mts}`, none added, `fileCount` 1421 → 1419) | current | O6 |
| PE-007 | registry | upstream publishes no GitHub release notes for this window: the `releases` API answers an empty array, so the recorded effect is the npm tarball diff | `https://api.github.com/repos/sinclairzx81/typebox/releases?per_page=5` fetched 2026-11-09 → `[]` | current | O4 |
| PE-008 | environment | ~~this checkout has no `node` and no `npm` in PATH (bun 1.4.4 only), so three crate suites that spawn `node` fail at base and at head alike, and the `node --test` fallback cannot run~~ — **superseded by PE-009** | `which node npm` → nothing (a `PATH` gap, not an absent binary) | superseded 2026-11-09 | O6 |
| PE-009 | environment | the runner is installed and usable: `node` `v26.13.0` + `npm` `11.20.0` at `/home/agent/.local/share/fnm/node-versions/v26.13.0/installation/bin`; with it on `PATH` the crate suite is 586/586 and the root suite 97/97 under **both** runtimes, and the local gate runs its own harness | `node --version` → `v26.13.0`; E12–E14, G4 | current | O6, O1, O2, O7 |

### Obligations

One row per normative behaviour, compatibility invariant, affected use case and
required failure state (shape owned by
`skills/pre-execution-review/references/LEDGERS.md`).

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 | the crate's `typebox` pin never lags the registry's latest release | P1 | P2 | execute-phase | `bun scripts/version-parity-gate.mjs --pins --package packages/agentic-workflow` exits 0 | the E line quoting the run, replacing E2b's red | verified |
| O2 | S1 | the scheduled watch's drift reproducer turns green (the §2 frozen failure) | P1 | P4 | execute-phase | `bun scripts/pin-watch.mjs --check` exits 0 and prints no `drift:` line | the E line with exit 0 and `VERDICT: PASS` | verified |
| O3 | S3 | the bump arrives only as this unit's deliberate work — no schedule, hook or unrelated commit touches a pin | P1 | P2 | execute-phase | `git diff --stat origin/main...HEAD` names only the pin, `bun.lock`, the changeset and this unit's docs | the stat listed in the Log's P line | verified |
| O4 | S2, S4 | the release intent declares `@gtrabanco/agentic-workflow` and its body records the window: what changed and what does not reach the crate | P1 | P3 | execute-phase | `bun scripts/lint-changeset.mjs .changeset/484-typebox-pin-bump.md` exits 0 | the E line with the lint's output | verified |
| O5 | S5 | the bumped manifest is the crate's and the workspace lock resolves exactly that artifact, installable frozen | P1 | P2 | execute-phase | `bun install --frozen-lockfile` exits 0 and `rg -c 'typebox@1\.4\.6' bun.lock` matches 1 | the E line with both results | verified |
| O6 | regression scope | the crate's behaviour on 1.4.6 is unchanged: no new failure against the base commit | P1 | P4 | execute-phase | `bun test --timeout=30000 test/` in `packages/agentic-workflow` shows the same 583 pass / 3 environment failures as the base copy | the differential pair of E lines (base vs head) | verified |
| O7 | S2 | the version-parity gate's content half accepts the change without a manual version bump | P1 | P4 | execute-phase | `bun scripts/version-parity-gate.mjs --content --base origin/main` exits 0 | the E line with the gate's verdict | verified |
| O8 | S6 | the tracked issue is closed by the landing commit (a `Closes` footer keeps the trace) | P1 | P2 | execute-phase | `git log -1 --format=%B \| rg -c 'Closes #484'` matches 1 | the commit subject line in the Log's P line | verified |

## Triaged steps

Verbatim from `bun scripts/unit-route.mjs --triage 484-chore-deps-pin-drift`
after the doc was cut:

```
TRIAGE — 484-chore-deps-pin-drift (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .pi-web/relays/484-chore-deps-pin-drift
```

The lane runs inline (owner's apply workflow, §4): no Relay packet is cut for
this unit and the `relay-next` addendum is not acted on; the review step is the
owner's external verification.

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|
| F1 | S1 · scripts/version-parity-gate.mjs:672 | correctness | WARNING | report-only | source | product owner — the `--pins` default is the Pi package while the script header and `docs/workflow/PACKAGES.md` say every package under `packages/`; `scripts/local-gate.mjs:309` runs it flagless, so a crate-only pin drift passes the wired gate. Needs its own unit (a gate behaviour change), deliberately out of this unit's scope. |

## Log

- **L1** — 2026-11-09, the issue, verbatim:
  ```
  `@gtrabanco/agentic-workflow` pins `typebox` at **1.4.5**,
  but the registry published **1.4.6**.

  Reported by the scheduled pin watch (`scripts/pin-watch.mjs`, feature 67
  AC2 / issue #219). The PR-time `version-parity-gate.mjs --pins` half fails
  the same drift once it reaches a PR; this is the early warning in front of it.

  **The fix is a deliberate `fix(deps)` PR**: bump the pin and the package
  version together, with the CHANGELOG companion row — the rule lives in
  `docs/workflow/PACKAGES.md` (Version bumps).
  Nothing is bumped automatically — dependency upgrades are never side effects
  of other work.

  Release notes: https://github.com/sinclairzx81/typebox/releases
  Read the release notes that cover this window before bumping, and record in
  the PR which changes matter here and which do not: the watch names the
  version that moved, not what it changed.

  Watched manifest: `packages/agentic-workflow/package.json`
  Resolve by closing this issue from that PR (a `Closes` footer keeps the trace).
  ```
- **L2** — 2026-11-09, owner apply-request, verbatim: "Apply to this repository: issue #484" — plain prose; state resolved it to **continue** (`HEAD == origin/main`, no unit folder, no open PR).
- **E1** — 2026-11-09, `bun scripts/pin-watch.mjs --check` at `2a28f038` (with a scratch `npm view` shim on PATH, PE-008) · exit 1 · `drift: @gtrabanco/agentic-workflow · typebox 1.4.5 → 1.4.6`, `VERDICT: DRIFT`.
- **E2a** — 2026-11-09, `bun scripts/version-parity-gate.mjs --pins` (flagless) at `2a28f038` · exit 0 · `VERDICT: PASS` — the Pi package only, the crate unchecked (PE-003, F1).
- **E2b** — 2026-11-09, `bun scripts/version-parity-gate.mjs --pins --package packages/agentic-workflow` at `2a28f038` · exit 1 · `GATE REJECTION — dependency-pin-drift … pins typebox at 1.4.5 but the registry published 1.4.6`.
- **E3** — 2026-11-09, `bun test --timeout=30000 test/` in `packages/agentic-workflow` at `2a28f038` · 583 pass / 3 fail — the three `node`-spawning suites (PE-008). Differential baseline.
- **D1** — 2026-11-09, decision (route for S2): the release intent carries the version, per `docs/workflow/PACKAGES.md`'s own alternative, `scripts/pin-watch.mjs`'s `--file-pr` prose ("the package versions themselves move on the release train, never here") and the same package's precedent `3135e366` (#425). No manual `package.json` version bump and no hand-written CHANGELOG row: the train stamps both at cut, and a hand row for an unpublished version would record a release that never happened (PE-004, PE-005). Disclosed to the owner in the handoff as the one reading of S2 that could go the other way.
- **D2** — 2026-11-09, decision (F1 boundary): the `--pins` default gap is reported, not repaired — it changes a gate's behaviour and belongs to its own unit (§4 forbids widening this diff; a new finding never earns a cycle).
- **P1** — 2026-11-09, the unit doc, both planning ledgers (every obligation row `planned` at cut) and the roadmap Fixes row · `67a3dfb3`.
- **P2** — 2026-11-09, the pin moves (`1.4.5` → `1.4.6`), the root lock is refreshed with `bun install --lockfile-only`, and the release intent ships — P2 and P3 landed in one commit because they are one change unit · `a7c9beb9`.
- **E4** — 2026-11-09, `bun scripts/pin-watch.mjs --check` at `a7c9beb9` (scratch `npm view` shim on PATH, PE-008) · exit 0 · `no drift — every exact pin matches the registry's latest…`, `VERDICT: PASS` — E1's reproducer is green (O2).
- **E5** — 2026-11-09, `bun scripts/version-parity-gate.mjs --pins --package packages/agentic-workflow` · exit 0 · `[@gtrabanco/agentic-workflow] exact pins checked: 2`, `VERDICT: PASS` (O1), replacing E2b's rejection.
- **E6** — 2026-11-09, `bun scripts/version-parity-gate.mjs --content --base origin/main` · exit 0 · `[@gtrabanco/agentic-workflow] … changeset`, `VERDICT: PASS` (O7).
- **E7** — 2026-11-09, `bun test --timeout=30000 test/` in `packages/agentic-workflow` at `a7c9beb9` · 583 pass / 3 fail — byte-identical to the base run E3, the same three `node`-spawning suites (O6). `node_modules/typebox` in the crate resolves `1.4.6`.
- **E8** — 2026-11-09, the frozen differential against a `git archive` copy of `2a28f038` in `/tmp` (base installed 1.4.5): 12 envelope cases through `validateEnvelope` (`valid-*` accepted, `bad-*` refused with the same error strings, `null`/`array` refused), `DOC_COMMANDS`, the degradation vocabulary and `buildResultRow` — **byte-identical** between base and head; four crate CLI invocations (no args, `changelog`, an unknown op, `manifest` on a missing file) — identical stdout/stderr/exit (O6).
- **E9** — 2026-11-09, `bun install --frozen-lockfile` at the root · exit 0 · `Checked 169 installs across 186 packages (no changes)`; `rg -c '"typebox": "1.4.6"' packages/agentic-workflow/package.json` matches 1; `rg -c 'typebox@1\.4\.6' bun.lock` matches 1 (O5).
- **E10** — 2026-11-09, `bun scripts/lint-changeset.mjs .changeset/484-typebox-pin-bump.md` · exit 0 · `ok 484-typebox-pin-bump.md` (O4); `bun scripts/release.mjs plan` reads the intent (`changesets (61)`, `484-typebox-pin-bump.md`) and resolves without it breaking the plan (regression scope).
- **E11** — 2026-11-09, `git diff --stat origin/main...HEAD` names only `.changeset/484-typebox-pin-bump.md`, `bun.lock`, `packages/agentic-workflow/package.json`, `docs/ROADMAP.md`, `docs/generated/units.md` and the unit folder — no unrelated work folded in (O3). `git log -1 --format=%B a7c9beb9 \| rg -c 'Closes #484'` matches 1 (O8).
- **G1** — 2026-11-09, `bun scripts/run-root-suite.mjs` · exit 1 · 84 suites PASS / 16 FAIL, and the failing set is a subset of the base copy's (`/tmp` archive: 80 PASS / 20 FAIL — the archive has no `.git`, so four git-dependent suites fail there only). Every head failure is the environment: no `node` (the `node --test` leg, the CLI smoke spawn, the ceremony/crate node spawns) and no `gh` (the forge fixtures). No new failure (O6).
- **G2** — 2026-11-09, the gate's steps run individually (G3 explains why): `bun scripts/version-parity-gate.mjs --content` · exit 0 · `VERDICT: PASS` · `bun scripts/docs-generate.mjs --check` · exit 0 after regenerating `docs/generated/units.md` with the renderer · `bun packages/agentic-workflow/bin/agentic-workflow.mjs journal aggregate --check` · exit 0 · `{"ok":true,"checked":16,"refusals":[]}` · `bun scripts/log-immutability.mjs` · exit 0 · `0 violations · base 2a28f038 · range 2 commits` · `bun scripts/roadmap-settle.mjs` · `verdict: PASS`, `violations: 0` · `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap check docs/fix/484-chore-deps-pin-drift/SPEC.md` · `verdict: PASS` · `bun scripts/phase-lint.mjs docs/fix/484-chore-deps-pin-drift/SPEC.md` · `verdict PASS` · `bun scripts/unit-route.mjs --triage 484-chore-deps-pin-drift` · exit 0 · `bun scripts/promise-coherence.mjs` · `verdict PASS` (34 checked, 16 skipped) · `bun scripts/lint-changeset.mjs` · exit 0 · `bun scripts/version-parity-gate.mjs --pins` (as wired, flagless) · exit 0.
- **G3** — 2026-11-09, `bun scripts/local-gate.mjs --only …` is unrunnable in this checkout: the harness spawns `node`, which is absent (`local-gate: could not run node: Executable not found in $PATH`) — no gate exception was granted, every step's own script was run under bun instead (G2). Disclosed in the handoff.
- **D3** — 2026-11-09, decision (evidence shape): the two local commits were re-made after the cut because the first version wrote every obligation row `verified` before any validator ran. Rows are `planned` at cut and flip only on a foreground run (E4–E11); the hashes above are the re-made pair — unpublished, my own, same session.
- **L3** — 2026-11-09, owner correction, translated from Spanish: "node does exist on the system, so also run the test with nodejs" — state resolves it to **re-verify** with the runner on `PATH`; it also corrects PE-008.
- **E12** — 2026-11-09, runner located at `/home/agent/.local/share/fnm/node-versions/v26.13.0/installation/bin` (`node v26.13.0`, `npm 11.20.0`) and put on `PATH` · crate suite `bun test --timeout=30000 test/` in `packages/agentic-workflow` · **586 pass / 0 fail** (163s), i.e. the three failures of E4/E7 were the missing binary, nothing else (O6).
- **E13** — 2026-11-09, `node --test test/` in `packages/agentic-workflow` · **586 pass / 0 fail** (67s) — the `node --test` fallback leg now runs and AGREES with the bun leg (O6).
- **E14** — 2026-11-09, `bun scripts/run-root-suite.mjs` · exit 0 · **97/97 suites PASS**; `node scripts/run-root-suite.mjs` · exit 0 · **97/97 suites PASS** — the 16 failures of G1 were the same missing binary (no `gh` failure survived either; the forge fixtures use their own fakes) (O6).
- **E15** — 2026-11-09, the pin reproducers re-run with the real `npm` (the scratch shim of E1/E4 is gone): `bun scripts/pin-watch.mjs --check` · exit 0 · `VERDICT: PASS`; `bun scripts/version-parity-gate.mjs --pins --package packages/agentic-workflow` · exit 0 · `VERDICT: PASS`; `--pins` flagless · exit 0 · `VERDICT: PASS` (O1, O2).
- **G4** — 2026-11-09, the gate's own harness now runs: `node scripts/local-gate.mjs --only version-parity-content,docs-generated-projection,journal-carrier-check,log-immutability,temp-hygiene,tmp-gc,dependency-pin-gate` · **PASS — 7 step(s) in 9s**; `node scripts/local-gate.mjs --no-bail` over all 17 steps completed 15 (all green) before this session's 50-minute cap — `crate-suite-node` `exit 0 in 216s`, `crate-suite-bun` `exit 0 in 291s`, `pi-node-compat` `exit 0 in 61s`, `pi-compat-guard` `exit 0 in 108s`, plus `schema-node-compat` `PASS — 1 step(s)`, and `root-suite` run separately at 97/97 under both runtimes (E14) · the one red is **`worktree-guard`** (`exit 1`), reporting a **different, stale and dirty worktree** (`feat-427-config-unified-config-file-schema`, merged into `origin/main`) — reproduced from the primary checkout, so repository-local state, not this change (G3's "harness unrunnable" is superseded by G4).
- **D4** — 2026-11-09, decision (the owner's correction stands): the environment verdict was wrong, not the tooling — `which node` answers the non-interactive shell's `PATH`, and the runner is installed, so E12–E14 replace the "environment failures" narration of E7/G1, and PE-009 supersedes PE-008. Nothing else in the ledger moved: the pin, the lock, the changeset and the differential are unchanged by the correction.

## Next

The unit is verified end to end under both runtimes (E12–E15, G4) and handed
back for the owner's external verdict. Open, deliberately out of this unit: F1
(the `--pins` default never checks the crate) and the owner's question whether
the local-sibling pin rule still earns its keep now the train moves every
package to one version.

## References

Issue [#484](https://github.com/gtrabanco/agentic-workflow/issues/484) · the watch
that filed it, issue [#219](https://github.com/gtrabanco/agentic-workflow/issues/219)
(`scripts/pin-watch.mjs`, feature 67 AC2) · the same package's previous bump,
`3135e366` (#425) · `docs/workflow/PACKAGES.md` (Version bumps).

## Branch

`feat/484-chore-deps-pin-drift` — the harness-created branch. The repo's
convention for a fix unit is `fix/<issue>-<slug>`; the worktree path and the
branch name are the owner's, so the name is recorded as it is rather than
renamed under the harness.

## Depends on

none — independent.

## Regression scope

| Scenario | Verified by |
|---|---|
| The crate's `doc` envelope validation still accepts the shipped envelopes on 1.4.6 (the only `typebox` load path) | `bun test --timeout=30000 test/` in `packages/agentic-workflow` — 586/586 at head on both runtimes (E12) |
| The rest of the crate suite is unchanged by the bump — no new failure, no newly-skipped case | the base-vs-head differential in E3/E7/E12 (O6) |
| A fresh checkout stays installable from the committed lock | `bun install --frozen-lockfile` at the repo root exits 0 (O5) |
| The sibling packages' pins that live in the same lock are untouched | `git diff origin/main...HEAD -- bun.lock` touches only the `typebox` entry (O3) |
| The release train still reads the crate's intent | `bun scripts/release.mjs plan` lists `@gtrabanco/agentic-workflow` and resolves without the new changeset breaking the plan (E6) |
