---
type: fix
scope: small
roadmap_summary: Issue [#885](https://github.com/gtrabanco/agentic-workflow/issues/885) triaged fix-now 2026-12-08 (medium severity) — the Pi package's embedding suites read the host shell, so a developer whose session exports `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` / `NAN_API_KEY` gets a red `pi-node-compat` and a blocked push; the decision window moves into one fixture module beside the suite that clears the complete name set, restores it verbatim, and leaves a case proving a genuinely foreign variable still withholds `operator-environment`.
ac-hash: 167d03f174e36702c7f4b5f55a397e046650f368f77277fa6baa6b90ea62bdec
---

# fix/885-embed-e2e-env-isolation

> One-line: two suites asked the operator's shell what a clean process looks like.
> The leak is on the **node** leg only — #872's preload scrubs the bun leg, and
> the node fallback deliberately has no per-file preload — so the fix belongs in
> the fixtures: one module clears the complete variable set for the decision
> window, restores it verbatim, and a new case proves the guard it must not
> weaken.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"claude-opus-4-5"},"reasoning_effort":"high"}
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

`#885` — tracked issue in the project's forge, label `bug`, severity recorded as
`medium (functional but degraded) — it blocks pushes for developers with
embeddings configured, but does not affect shipped behaviour`. The PR closes it
via `Closes #885`.

The unit folder keeps the topic the roadmap's intake row already registered
(`embed-e2e-env-isolation`); the branch keeps the name the worktree was cut
with (`fix/885-embedding-e2e-ambient-shell`). Recorded as `D1` in `## Log` so a
reader does not read the mismatch as drift.

## Specs

Requirements, numbered `S#`, quoting the issue's own words verbatim. A later
correction appends its own id and never rewrites the line it corrects.

**S1 — the reported failure: the suites read the host shell instead of owning one.**
> The Pi package's embedding end-to-end tests are fragile to the ambient shell environment. `packages/pi-agentic-workflow/test/embed-profile-e2e.test.mjs` (`#719 AC6: a query through the tool seam resolves the default provider`) and `test/embed-profile-default-on.test.mjs` fail whenever the running shell exports `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL`, `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MODEL`, `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY`, or `NAN_API_KEY`. The `applyEmbedDefaultOn` resolver then sees those as a foreign operator environment (`operator-environment` withhold) and returns `applied: false` where the test asserts `true`; a sibling case reports `actual: NaN, expected: 36000` (a timeout read from the polluted env).

**S2 — the cost: the push gate, not the suite.**
> Because `pi-node-compat` runs these suites, the pre-push offline gate fails for any developer whose session has doc-embedding variables configured — they cannot push without manually stripping the variables first.

**S3 — AC1: both suites green under the ambient exports.**
> `embed-profile-e2e.test.mjs` and `embed-profile-default-on.test.mjs` pass green with `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` and `NAN_API_KEY` exported in the ambient shell — no manual stripping required.

**S4 — AC2: the fixture owns the decision window and restores it.**
> The fixtures clear the complete `EMBED_DIRECT_ENV` set (plus the provider key variable) for the decision window and restore it afterwards, so the verdict is a function of the fixture, not the host.

**S5 — AC3: the isolation must not weaken the guard it isolates.**
> A case in the suite asserts the resolver still withholds `operator-environment` when a genuinely foreign (non-fixture) variable is present, proving the isolation did not weaken the guard.

**S6 — the rollback: test-only, reversible by its own diff.**
> Revert the test commit; the change is test-only and reversible by reverting its own diff.

**S7 — the detected recipe: five names, the budget included.**
> Re-running the same suite with `env -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MODEL -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MAX_REQUEST_CHARS -u NAN_API_KEY` made all three cases pass.

The recipe names `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MAX_REQUEST_CHARS` beside the
three `EMBED_DIRECT_ENV` names, so the window covers four names plus the
provider key — S4's "complete" set is read with S7's own list, not with the
three-name constant alone.

## Impact

- `packages/pi-agentic-workflow/test/embed-sandbox.mjs` — **new**: the fixture
  module. One exported name set (`EMBED_ENV_NAMES`, derived from the product's
  own constants, never re-typed) and one window function that snapshots the
  declared names, clears them, and returns the restore closure.
- `packages/pi-agentic-workflow/test/embed-profile-default-on.test.mjs` — the
  five cases that meant "a clean process" now say so through the resolver's own
  `processEnv` seam; the new isolation cases land here (this suite owns the
  resolver's decision surface).
- `packages/pi-agentic-workflow/test/embed-profile-e2e.test.mjs` — the `#719
  AC6` case's six-name save list becomes the fixture's window, which clears
  before the decision instead of only restoring afterwards.
- `.changeset/885-embed-e2e-env-isolation.md` — the release intent the
  version-parity content gate requires for any change under the package
  directory (`PE-008`), even a test-only one.
- `docs/ROADMAP.md` — the `## Fixes` row for this unit, written by
  `ceremony roadmap row-upsert` (the emitter owns its Notes cell from
  `roadmap_summary:`); `docs/generated/units.md` is written by
  `runner docs-generate`.
- No production file changes: `src/`, `skills/` and every shipped byte are
  untouched (S6).

## Surfaces

- `packages/pi-agentic-workflow`
- `docs`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `pi-node-compat` (`bun run test:node`) | reads the two suites; the fixture is loaded by them, so the step's verdict stops being a function of the operator's shell | `n/a` — the step's argv is unchanged |
| `crate-suite-node` / every other node-leg suite | `n/a` — no other suite in this tree reads the ambient embedding names (measured: the crate's `doc.*` suites inject `env` explicitly), so nothing else is touched | `n/a` |
| `scripts/test-preload.mjs` (#872's bun-leg scrub) | `n/a` — deliberately unchanged: this unit isolates the fixtures, not the runner; the node leg's missing preload is recorded under Known pre-existing issues | `n/a` |
| `bun test` (the package's own bun leg) | already scrubbed by #872's preload; the fixture's window is idempotent under it (`E0c`, `E0d`) | `n/a` |

## Non-functional requirements

The charter's `Standing requirements` list names none for this repository, so the
section degrades to one recorded `manual:` obligation, answered from the request
and the project guide.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| error states | the fixture's restore | covered: O2 — the restore is a `try`/`finally` and repopulates exactly what it removed, including an absent name staying absent |
| performance | both suites | `n/a` — the window is four `delete`s and a snapshot; the suites' wall clock is dominated by the e2e case's real child process (measured `E1`, `E2`) |
| observability | the fixture | `n/a` — a test-side module prints nothing; the suite's own case names are the record |
| security-by-default | the window | covered: O2 — the fixture never prints a value it removed, and the ambient key is restored, never captured |
| i18n-and-copy | n/a | `manual:` — the repository declares no i18n surface (charter, domain layer) |

## Retirements

Strictly additive except one deletion the issue asks for by name: the `#719
AC6` case's inline six-name save list (`test/embed-profile-e2e.test.mjs`) is
replaced by the fixture's window. It is superseded in the same change that
supersedes it — the fixture clears *and* restores, which the hand-written list
never did — so no compatibility shim and no second copy of the name set
survives (`IR6`). `rg -c 'AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL'` over
`packages/pi-agentic-workflow/test/` answers `0` after the change: every name is
read from the product's own constants.

## Non-goals

- **No change to the resolver.** `planEmbedDefaultOn`'s `operator-environment`
  withhold is correct: an ambient export *is* an operator's choice (S5 forbids
  weakening it). The defect is the fixtures asking the host, not the resolver
  reading it.
- **No `--import ./scripts/test-preload.mjs` on the node leg.** That is #872's
  surface and a different unit (the preload's own header states the intent; this
  unit records it as a Known pre-existing issue with its route).
- **No change to `scripts/git-env.mjs`'s name sets.** The fixture imports them;
  it never re-lists them.
- **No new gate.** The suites are the check.

## Risk tier

- **Tier** — `standard` · **Task Size** — understood / contained-risk / resumable-from-diff
- **Signals** — `[]` (test-only paths under a package's `test/`)
- **Named high-risk item** — none — not a high-tier unit

`bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony tier classify 885-embed-e2e-env-isolation --base origin/main`
answers `risk-tier-verdict@1 tier: standard`, `reason_kind: executable-content`
over the three test paths, `task_size: understood / contained / resumable`
(`E9`).

## Acceptance criteria

- **AC1 (S3, S1)** — both suites are green on the **node** leg while the shell
  exports all five names: `node --test --test-timeout=10000
  test/embed-profile-e2e.test.mjs test/embed-profile-default-on.test.mjs` in
  `packages/pi-agentic-workflow` exits 0 with `32 pass · 0 fail`, run with
  `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_{BASE_URL,MODEL,API_KEY,MAX_REQUEST_CHARS}`
  and `NAN_API_KEY` exported (today: `6 fail`, `E0`) (O1).
- **AC2 (S4, S7)** — the fixture clears the **complete** name set (the three
  `EMBED_DIRECT_ENV` values, the request-budget name and the provider key) for
  the decision window, touches nothing outside its declared set, and restores
  the host's exports verbatim: the suite case `isolation: the fixture clears the
  complete set and restores it verbatim` passes (O2, O6).
- **AC3 (S3, S4)** — the e2e suite's own window is the fixture's, so a bare
  `node --test test/embed-profile-e2e.test.mjs` exits 0 with `3 pass` while the
  shell exports the five names (today: `1 fail`, the `#719 AC6` case) (O3).
- **AC4 (S5)** — a case proves the isolation did not weaken the guard: with the
  fixture's window open and a genuinely foreign value planted inside it,
  `applyEmbedDefaultOn` still answers `applied: false` /
  `reason: "operator-environment"` and leaves the operator's value untouched —
  `isolation: a foreign variable the fixture did not plant still withholds the
  default` passes (O4).
- **AC5 (S2, S7)** — the frozen failure's own carrier is green: the
  `pi-node-compat` invocation (`bun run test:node` in the package, i.e.
  `tsc` + `node --test --test-timeout=10000 test/*.test.mjs`) exits 0 with the
  five names exported (O7), and the request-budget name is inside the window so
  the `tuning:` case's `36000` is derived from the profile, never from the shell
  (O6).
- **AC6 (S6)** — the change is test-only and weakens nothing:
  `git diff --name-only origin/main...HEAD` names no `src/` path, and no
  pre-existing case's assertion, expectation or case line is removed or
  narrowed — the only pre-existing edits are the five cases gaining the
  resolver's `processEnv` seam argument and the `#719 AC6` case's save list
  becoming the fixture's window (O5).
- **AC7 (repository indexes, PE-008)** — the release intent and the indexes are
  written by their writers: `bun scripts/lint-changeset.mjs
  .changeset/885-embed-e2e-env-isolation.md` exits 0, `ceremony roadmap
  row-upsert` reports `upserted: true` for this unit, and `runner docs-generate
  --check` answers `verdict: PASS` (O8).
- **AC8 (regression)** — with the five names **unset** the suites answer the same
  verdicts they did before this change (`30 pass` at base, `32 pass` at head:
  the two new cases), and `bun test` on the same two files stays green (O1's
  second half, `E0c`/`E1`).
- **AC9 (S6 locality)** — the delivered tree is the declared set: the two
  suites, the new fixture module, the changeset, this unit folder, the generated
  projection and this session's journal fragment — nothing else (O9).
- **AC10 (correction batch, F1)** — the `## Fixes` row #885 reads `done` with
  its emitter-owned summary intact, and the projection agrees:
  `ceremony roadmap check --slug 885-embed-e2e-env-isolation` reports the row
  with `status: done`, and `runner docs-generate --check` answers `verdict:
  PASS` (O10).
- **AC11 (correction batch, F2)** — the Active `## Fixes` table carries exactly
  one `#873` row (`rg -c '\| \[#873\]' docs/ROADMAP.md` → `1`), and every
  row-consuming gate stays green: `runner roadmap-settle --json` answers
  `ok: true`, `docs-generate --check` answers `verdict: PASS` (O11).
- **AC12 (correction batch, F3)** — the unit doc's `## Next`/`## Branch` state
  the merge and the verdict (no "unpushed by design" / "awaiting" prose),
  `sed -n '/^## Next/,/^## References/p' docs/fix/885-embed-e2e-env-isolation/SPEC.md | rg -c "unpushed by design|Awaiting"`
  exits 1 (the Findings/O12 rows quoting the phrases are descriptions, not live
  prose), and
  `phase-lint docs/fix/885-embed-e2e-env-isolation/SPEC.md` still answers
  `verdict PASS` (O12).

## Future

none — nothing is deferred out of this unit. The node leg's missing per-file
preload is recorded under Known pre-existing issues with a `does-not-affect`
verdict and its route, not as a deferred row: S4 asks the fixtures to own the
window, and that is what ships.

## Future cost

| Standing obligation | Who it binds |
|---|---|
| A suite that decides on `process.env` owns that window through the fixture, never through the host — and restores it | every future suite that reads the process surface |
| A fixture's name set is imported from the product's own constant, never re-typed: a new resolver variable joins the window by being published | every future embedding-adjacent fixture |

## Applicable tests

The set is derived, never guessed: `runner test-impact --base origin/main` over
this change's paths answers `TEST IMPACT — targeted`, `changed: 7`,
`executable: 3`, three suites — the two suites plus the fixture module it loads —
and `symbols: EMBED_ENV_NAMES, sandboxEmbedEnv, sources: symbol` (`E8`). No root
suite is in the set: the paths sit outside the root suite set the gate
enumerates.

- `packages/pi-agentic-workflow/test/embed-profile-default-on.test.mjs` — the
  resolver's decision suite: gains the two isolation cases (O2, O4) and the
  `processEnv` seam argument on the five cases that meant "a clean process".
- `packages/pi-agentic-workflow/test/embed-profile-e2e.test.mjs` — the `#719
  AC6` end-to-end case: its save list becomes the fixture's window (O3).
- `bun run test:node` in `packages/pi-agentic-workflow` — the `pi-node-compat`
  step itself, run in the foreground as the frozen failure's own carrier (O7).

## Known pre-existing issues

- **The node leg has no per-file preload, so the ambient service profile reaches
  every `node --test` suite.** `scripts/test-preload.mjs` states it in its own
  header (“`node --test` runs `node --test --import ./scripts/test-preload.mjs`
  **or inherits a clean environment**”), and #872 wired it into every
  `bunfig.toml` — the bun leg only. **Does not affect** this unit's deliverable:
  S4 asks the fixtures to own the window, and they do, so both legs are green
  without a runner change. **Route** — a future unit on #872's surface could pass
  `--import ./scripts/test-preload.mjs` from the gate's node-leg steps
  (`scripts/local-gate.mjs`) and the package `test:node` scripts; recorded, not
  built here (the root cause the issue states is the fixtures, and changing the
  gate's argv is not this issue's AC).
- **`packages/pi-nan-agentic-workflow/test/embed-*.test.mjs` read the same
  names.** **Does not affect** this unit: that package has no gate step
  (`rg -n 'pi-nan' scripts/local-gate.mjs` answers `0`), its `dist/` is not built
  by this gate, and the issue names the Pi package's two suites. Its own suite
  owns its own window if it ever joins the gate.
- **A sibling session removed this worktree twice while the unit was being cut**
  (a cleanup loop matching `.worktrees/fix-885-embedding-e2e-ambient-shell` when
  `git status --short` was empty). **Does not affect** the deliverable — the
  branch survived, the checkout was re-created from it, and nothing uncommitted
  was lost (the tree is kept dirty while working). Disclosed in the handoff as
  the accidental side effect it was.

## Tasks

- P1 — Cut this unit doc with its embedded planning ledgers and register the
  `## Fixes` row through the writer (validator:
  `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/885-embed-e2e-env-isolation/SPEC.md`
  prints `verdict PASS`)
  (Implements: S1, S2, S3, S4, S5, S6, S7)
  - Relevant files: docs/fix/885-embed-e2e-env-isolation/SPEC.md
- P2 — Land the two isolation cases alone against the missing fixture module and
  observe them failing (validator:
  `node --test test/embed-profile-default-on.test.mjs` in
  `packages/pi-agentic-workflow` exits 1 naming the two new cases)
  (Implements: S4, S5)
  - Relevant files: packages/pi-agentic-workflow/test/embed-profile-default-on.test.mjs
- P3 — Ship the fixture module and wire the default-on suite: one window
  function deriving its name set from the product's constants, the two cases
  GREEN, and the five host-reading cases taking the resolver's `processEnv` seam
  (validator: `node --test test/embed-profile-default-on.test.mjs` with the five
  names exported exits 0 with `29 pass`)
  (Implements: S1, S4, S5, S7)
  - Relevant files: packages/pi-agentic-workflow/test/embed-sandbox.mjs, packages/pi-agentic-workflow/test/embed-profile-default-on.test.mjs
- P4 — Replace the e2e case's six-name save list with the fixture's window and
  observe the ambient failure gone (validator: `node --test
  test/embed-profile-e2e.test.mjs` with the five names exported exits 0 with
  `3 pass`)
  (Implements: S1, S3, S4)
  - Relevant files: packages/pi-agentic-workflow/test/embed-profile-e2e.test.mjs
- P5 — Documentation and state: this document's evidence/log rows, the
  changeset intent, the roadmap row and the generated projection (validator:
  `bun scripts/lint-changeset.mjs .changeset/885-embed-e2e-env-isolation.md`
  exits 0 and `bun packages/agentic-workflow/bin/agentic-workflow.mjs
  docs-generate --check` answers `verdict: PASS`)
  (Implements: S6)
  - Relevant files: .changeset/885-embed-e2e-env-isolation.md, docs/ROADMAP.md, docs/fix/885-embed-e2e-env-isolation/SPEC.md
- P6 — Verification: the frozen failure's own carrier in the foreground, the
  clean-environment differential, and the repository gate (validator: `bun run
  test:node` in `packages/pi-agentic-workflow` exits 0 with the five names
  exported, and `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S2, S3, S6, S7)
  - Relevant files: packages/pi-agentic-workflow/test/embed-sandbox.mjs, packages/pi-agentic-workflow/test/embed-profile-default-on.test.mjs, packages/pi-agentic-workflow/test/embed-profile-e2e.test.mjs

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | source-read | `EMBED_DIRECT_ENV` is exactly three names, and the request-budget name is the fourth the resolver writes — so the window's completeness is a derivation, not a list a fixture author retypes | `packages/pi-agentic-workflow/src/config/embed-profile.ts:344-348` (`EMBED_DIRECT_ENV`), `:414-421` (`profileTrio`, `...budgetVariable`), `packages/agentic-workflow/src/doc/config.mjs:95` (`MAX_REQUEST_CHARS_ENV`) | current | O2, O6 |
| PE-002 | source-read | the `operator-environment` withhold reads the **process surface**, and `processEnv` defaults to `process.env`, so an ambient export is indistinguishable from an operator's own choice by construction | `packages/pi-agentic-workflow/src/config/embed-profile.ts:521` (`processEnv = process.env`), `:541-546` (`selfInjected`/`foreign`) | current | O1, O3, O4 |
| PE-003 | sampled | exactly five `default-on` cases pass no `processEnv` — the five the ambient run fails — and the sixth failure is the e2e `#719 AC6` case | `E0`: `node --test` on both suites with the five names exported · exit 1 · `30 tests · 24 pass · 6 fail`, the six names recorded there | fresh (2026-12-10) | O1 |
| PE-004 | source-read | the `#719 AC6` case snapshots six names and **deletes none**, so its decision runs with whatever the host exported | `packages/pi-agentic-workflow/test/embed-profile-e2e.test.mjs:152-166` (the `saved` list and `restore`) | current | O3 |
| PE-005 | sampled | the bun leg is already scrubbed (#872's preload through `bunfig.toml`), so the defect is **node-leg-only**: `bun test` on both suites passes ambiently, and `node --test --import ../../scripts/test-preload.mjs` passes too | `E0b`/`E0c`/`E0d`: `bun test …` · `30 pass`, `node --test --import ../../scripts/test-preload.mjs …` · `30 pass`, bare `node --test` · `6 fail` | fresh (2026-12-10) | O1, O7, Known pre-existing issue 1 |
| PE-006 | source-read | the node fallback deliberately has no per-file preload, and `pi-node-compat` is `bun run test:node` = `tsc` + `node --test --test-timeout=10000 test/*.test.mjs` | `scripts/test-preload.mjs:16-18` (the header's node sentence), `packages/pi-agentic-workflow/package.json` (`scripts.test:node`), `scripts/local-gate.mjs:435-441` (the `pi-node-compat` step) | current | O7 |
| PE-007 | source-read | this package already answers this defect class with a fixture module beside the suite (`test/git-sandbox.mjs`), so the window belongs in a sibling module rather than in copies of a save list | `packages/pi-agentic-workflow/test/git-sandbox.mjs:1-21` (the header and `sandboxGitEnv`) | current | O2 |
| PE-008 | source-read | any change under `packages/pi-agentic-workflow/` triggers the version-parity **content** gate, so a test-only unit still needs a `.changeset/*.md` intent (or a version + CHANGELOG bump) | `scripts/version-parity-gate.mjs:88-97` (`contentTriggerPrefixes` → `skills/` + `${packageDir}/`), `:198-220` (the changeset route) | current | O8 |
| PE-009 | sampled | no other suite in this tree reads the ambient embedding names, and the crate's `doc.*` suites inject `env` explicitly, so the crate's node leg is green ambiently | `rg -ln 'AGENTIC_WORKFLOW_DOC_EMBEDDINGS\|NAN_API_KEY' packages/*/test/` → only the two Pi suites (plus `scripts/`'s own); `E0e` · `node --test doc.embeddings.test.mjs doc.store.test.mjs` · `72 pass · 0 fail` with the names exported | fresh (2026-12-10) | O7, Known pre-existing issue 2 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 · S3 · PE-002 · PE-003 | **The frozen failure itself:** both suites pass on the node leg with the shell exporting `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_{BASE_URL,MODEL,API_KEY,MAX_REQUEST_CHARS}` and `NAN_API_KEY` — no manual stripping, no `env -u` | P6 | P6 | direct application (this session) | `node --test --test-timeout=10000 test/embed-profile-e2e.test.mjs test/embed-profile-default-on.test.mjs` in `packages/pi-agentic-workflow` exits 0 with `32 pass · 0 fail` while all five names are exported | the `E` line carrying the export check and the run's counters | verified |
| O2 | S4 · S7 · PE-001 · PE-007 | The fixture clears the **complete** set — the three `EMBED_DIRECT_ENV` names, the request-budget name and the provider key — for the decision window, leaves a name outside its declared set untouched, and restores the host's exports verbatim (an absent name comes back absent) | P3 | P3 | direct application (this session) | the suite case `isolation: the fixture clears the complete set and restores it verbatim` passes | the `E` line naming the case and the restored-record assertion | verified |
| O3 | S1 · S3 · S4 · PE-004 | The e2e `#719 AC6` case's decision window is the fixture's: the six-name save list that cleared nothing is replaced, so the case's verdict is a function of the fixture | P4 | P4 | direct application (this session) | `node --test --test-timeout=10000 test/embed-profile-e2e.test.mjs` exits 0 with `3 pass · 0 fail` while the five names are exported | the `E` line with the counters and the `#719 AC6` case named passing | verified |
| O4 | S5 | **The guard the isolation must not weaken:** with the fixture's window open and a genuinely foreign value planted inside it, `applyEmbedDefaultOn` still answers `applied: false` / `reason: "operator-environment"` and leaves the operator's value untouched | P3 | P3 | direct application (this session) | the suite case `isolation: a foreign variable the fixture did not plant still withholds the default` passes | the `E` line naming the case and the reason it asserted | verified |
| O5 | S6 · IR3 | **No assertion weakened:** every pre-existing case keeps its assertion, expectation and name; the suite total grows by exactly the two new cases, and the only pre-existing edits are the `processEnv` seam argument and the save list becoming the window | P4 | P4 | direct application (this session) | `git diff origin/main -- packages/pi-agentic-workflow/test/embed-profile-default-on.test.mjs packages/pi-agentic-workflow/test/embed-profile-e2e.test.mjs` shows no removed assertion line, and `node --test` on both files answers `32 pass · 0 fail` | the `E` line with the diff's added/removed counts and the run's counters | verified |
| O6 | S7 · PE-001 | The request-budget name is inside the window, so the `tuning:` case's `36000` is derived from the profile's measured pair, never read from the shell's export | P3 | P3 | direct application (this session) | `node --test --test-timeout=10000 test/embed-profile-default-on.test.mjs` exits 0 with `tuning: the default-on path exports the preset's measured pair as the request budget` passing while `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MAX_REQUEST_CHARS=1` is exported | the `E` line with the exported value, the case name and the `36000` assertion passing | verified |
| O7 | S2 · PE-005 · PE-006 · PE-009 | **The frozen failure's carrier:** the `pi-node-compat` invocation passes on this box with the five names exported, which is the blocked push S2 describes | P6 | P6 | direct application (this session) | `bun run test:node` in `packages/pi-agentic-workflow` exits 0 while all five names are exported, and `bun scripts/runner-subcommands.mjs --check` (its last step) exits 0 | the `E` line with the command, exit and the node counters | verified |
| O8 | repository indexes · PE-008 | The release intent and the two indexes are written by their writers: a valid changeset intent, the `## Fixes` row upserted for this unit, and the generated projection current | P5 | P5 | direct application (this session) | `bun scripts/lint-changeset.mjs .changeset/885-embed-e2e-env-isolation.md` exits 0; `ceremony roadmap row-upsert --slug 885-embed-e2e-env-isolation --status in-progress` prints `"upserted": true`; `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0 | the `E` line with all three results | verified |
| O9 | S6 · AC9 | **Locality:** the delivered tree is the declared set — the two suites, the new fixture module, the changeset, this unit folder, the generated projection and this session's journal fragment — and no shipped byte moves | P6 | P6 | direct application (this session) | `git diff --name-only origin/main...HEAD` lists only the declared paths and no `packages/pi-agentic-workflow/src/` path | the `E` line with the path list | verified |
| O10 | F1 · AC10 | The `## Fixes` row #885 states the unit's real lifecycle state (`done`) with the emitter-owned summary preserved, and the generated projection agrees | P7 | P7 | direct application (this session) | `bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony roadmap check --slug 885-embed-e2e-env-isolation` reports the row with `status: done`; `runner docs-generate --check` exits 0 with `verdict: PASS` | the `E` line with the row receipt and the check verdict | verified |
| O11 | F2 · AC11 | The Active `## Fixes` table carries exactly one `#873` row, and every gate that reads the table stays green | P7 | P7 | direct application (this session) | `rg -c '\| \[#873\]' docs/ROADMAP.md` prints `1`; `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle --json` answers `"ok": true`; `runner docs-generate --check` answers `verdict: PASS` | the `E` line with the count and both verdicts | verified |
| O12 | F3 · AC12 | The unit doc's handoff prose states the merge and the verdict — no "unpushed by design" / "awaiting" sentence survives in the `## Next`/`## Branch` sections — and the doc's own grammar gate still passes | P7 | P7 | direct application (this session) | `sed -n '/^## Next/,/^## References/p' docs/fix/885-embed-e2e-env-isolation/SPEC.md \| rg -c "unpushed by design\|Awaiting"` exits 1 (no match); `phase-lint docs/fix/885-embed-e2e-env-isolation/SPEC.md` exits 0 with `verdict PASS` | the `E` line with the search receipt and the lint verdict | verified |

## Triaged steps

> Verbatim from `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-route
> --triage 885-embed-e2e-env-isolation` after the doc was cut (`E10`); the
> machine's block is authoritative and the lane never re-derives it.

```text
TRIAGE — 885-embed-e2e-env-isolation (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/885-embed-e2e-env-isolation
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/885-embed-e2e-env-isolation/ (charter → docs/fix/885-embed-e2e-env-isolation/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 885-embed-e2e-env-isolation P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/885-embed-e2e-env-isolation/status.md then dispatch_relay(packet: ".agentic-workflow/relays/885-embed-e2e-env-isolation", leg: "1") as the final action · legs: 7 = 6 phases + 1 coherence review
```

The `relay-seam` question the block leaves open is answered by the owner's own
instruction for this change (`L1`): local, inline, no relay packet — the lane
runs the phases directly and hands the diff back (`D1`'s sibling decision, `D2`).

## Findings

No OPEN row: this unit runs no `review-change`/`audit-pr` cycle (owner
instruction, `## Log` L1); the owner is the external verifier and every finding
it reports comes back as one correction batch.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|
| F1 | docs/ROADMAP.md:295 (## Fixes row #885) + docs/generated/units.md | sibling-sweep (index drift) | low | the row read `pending` after the unit merged — a false state of a shipped unit (F51/F53 class); introduced by PR #914's conflict resolution, not by this change | surviving-mention | fixed in the correction batch (row-upsert `done`) |
| F2 | docs/ROADMAP.md:320 (duplicate #873 row) | sibling-sweep (index drift) | low | a byte-identical duplicate of the row at :301, shipped by the same #914 merge; no writer can express a row deletion | surviving-mention | fixed in the correction batch (one-line hand splice, disclosed — no deletion writer exists; a writer for row removal is upstream scope, not this batch) |
| F3 | docs/fix/885-embed-e2e-env-isolation/SPEC.md (## Next / ## Branch) | handoff currency | low | the handoff said "unpushed by design" / "awaiting external verify" after the branch had merged and the verdict landed | stale handoff prose | fixed in the correction batch (dated note) |

## Log

Append-only. `L1` is the request verbatim; every later line carries one kind
token from `log-kind@1`.

- **L1** — 2026-12-10, the owner's instruction, verbatim:

  ```
  Apply to this repository: issue #885
  ```

  with the local-workflow protocol body that governs it (resolve the intent from
  state before acting, freeze the ledgers before the first line of code, work
  inline — no `review-change`/`audit-pr`/fold cycle —, fixtures before the real
  tree, RED before implementation, docs in the same change, and hand the diff
  back to the owner as the external verifier).
- **D1** — 2026-12-10, the unit folder keeps the topic the roadmap's intake row
  registered (`embed-e2e-env-isolation`, `docs/ROADMAP.md` `## Fixes`) while the
  branch keeps the name it was cut with
  (`fix/885-embedding-e2e-ambient-shell`): the row is the intake surface and the
  branch predates triage's naming, so matching the row needs no rename and the
  writer's `row-upsert` stays a status update.
- **P1** — 2026-12-10, this document was cut with nine obligations, nine
  evidence rows and nine acceptance criteria frozen at cut; the branch was at
  `9281884b3` (`origin/main`) with no commits and no unit dir, so the resolved
  intent was `proceed`. `phase-lint` answered `PASS (6/6)` for all six phases,
  `scaffold-contract authoring` answered `ACCEPTANCE MATCH · SCAFFOLD OK` and the
  frontmatter's `ac-hash` re-derives from the section it names.
- **E0** — 2026-12-10, the frozen failure reproduced on the **unchanged** tree at
  `9281884b3`: `env | rg -c '^(AGENTIC_WORKFLOW_DOC_EMBEDDINGS|NAN_API)'` → `5`
  (all five names exported in this shell); `node --test
  --test-timeout=10000 test/embed-profile-e2e.test.mjs
  test/embed-profile-default-on.test.mjs` in `packages/pi-agentic-workflow` ·
  **exit 1** · `30 tests · 24 pass · 6 fail` — `default-on: an absent provider
  block with the key present…`, `default-on: an index.json carrying no
  \`provider\` key…`, `withhold: without the key variable…`, `withhold: an empty
  key variable…`, `tuning: …` (`NaN !== 36000`, the issue's own line) and
  `#719 AC6 …` (`the profile resolved by default · false !== true`). The same
  command with `env -u` on the five names · exit 0 · `30 pass` (S1, S3).
- **E0b** — 2026-12-10, the same two files through `bun test` in the same shell ·
  exit 0 · `30 pass`: the bun leg was already scrubbed by #872's
  `scripts/test-preload.mjs` (declared by every `bunfig.toml`), so the leak is
  **node-leg-only** (PE-005).
- **E0c** — 2026-12-10, `node --test --import ../../scripts/test-preload.mjs` on
  the same two files with the five names exported · exit 0 · `30 pass`. The
  preload would have hidden the fixtures' dependence; that is why the window is
  a suite-side contract and the runner flag stays a Non-goal.
- **E0d** — 2026-12-10, the base **e2e** file alone: `git show
  origin/main:packages/pi-agentic-workflow/test/embed-profile-e2e.test.mjs` copied
  to `test/zz-base-e2e-probe.test.mjs`, run, then removed (no committed probe) ·
  `node --test` · exit 1 · `3 tests · 2 pass · 1 fail` — `#719 AC6`, the case
  AC3 names (PE-004).
- **E0e** — 2026-12-10, no other suite is a victim: `node --test
  doc.embeddings.test.mjs doc.store.test.mjs` in `packages/agentic-workflow` with
  the five names exported · exit 0 · `72 pass · 0 fail` (PE-009).
- **E1** — 2026-12-10, the RED run at `b0fa243e7` (the two cases alone):
  `node --test test/embed-profile-default-on.test.mjs` · **exit 1** · `1 test ·
  0 pass · 1 fail` — `Cannot find module
  …/packages/pi-agentic-workflow/test/embed-sandbox.mjs`. The cases landed before
  the module they judge.
- **P2/P3/P4** — 2026-12-10, the slices: `c1c28b01f` (this document, the
  changeset, the roadmap row and the projection), `b0fa243e7` (the two
  isolation cases alone), `6e7b8559d` (the fixture module + the default-on suite's
  wiring: `74+/8-`), `4573a837a` (the e2e case's save list → the window,
  `8+/14-`).
- **E2** — 2026-12-10, the GREEN default-on run at `6e7b8559d` with the five
  names exported · exit 0 · `29 tests · 29 pass`; with
  `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MAX_REQUEST_CHARS=1` exported as well · exit 0 ·
  `29 pass`, `✔ tuning: the default-on path exports the preset's measured pair as
  the request budget` — the `36000` is the profile's, never the shell's (O6);
  with the five names unset · exit 0 · `29 pass`.
- **E3** — 2026-12-10, the GREEN e2e run at `4573a837a` with the five names
  exported · exit 0 · `3 tests · 3 pass`, including `✔ #719 AC6: a query through
  the tool seam resolves the default provider (no degradation) (3005ms)`; both
  suites in one invocation · exit 0 · `32 tests · 32 pass` (O1, O3).
- **E4** — 2026-12-10, the head's clean-environment differential: both suites
  with the five names unset · exit 0 · `32 pass` (base was `30`; the delta is
  exactly the two new cases).
- **E5** — 2026-12-10, the bun leg at head with the five names exported ·
  `bun test test/embed-profile-e2e.test.mjs test/embed-profile-default-on.test.mjs`
  · exit 0 · `32 pass · 0 fail`.
- **E6** — 2026-12-10, the two cases the ledgers name, observed passing:
  `✔ isolation: the fixture clears the complete set and restores it verbatim
  (0.58ms)` and `✔ isolation: a foreign variable the fixture did not plant still
  withholds the default (0.63ms)` (O2, O4).
- **E7** — 2026-12-10, the differential, base `9281884b3` against head `4573a837a`
  in the same polluted shell: `24 pass · 6 fail` → `32 pass · 0 fail`; and no
  assertion was weakened — `git diff origin/main...HEAD --
  packages/pi-agentic-workflow/test/ | rg -c '^-\s*assert'` → no match, the only
  removed lines being the obligation-tag lines, the five `planEmbedDefaultOn(`
  calls that gained their seam, and the e2e save list (`74+/8-` default-on,
  `8+/14-` e2e, `62+/0-` the new module) (O5).
- **E8** — 2026-12-10, `runner test-impact --base origin/main` · `TEST IMPACT —
  targeted` · `changed: 7`, `executable: 3`, `suites (3)`: the two suites and
  `packages/pi-agentic-workflow/test/embed-sandbox.mjs`; `symbols: EMBED_ENV_NAMES,
  sandboxEmbedEnv`; `sources: symbol`.
- **E9** — 2026-12-10, the doc-side readers: `phase-lint` · `PASS (6/6)` for
  P1–P6, `verdict PASS`; `scaffold-contract authoring` · `ACCEPTANCE MATCH`,
  `verdict SCAFFOLD OK`; `ceremony tier classify 885-embed-e2e-env-isolation
  --base origin/main` · `risk-tier-verdict@1 tier: standard`,
  `reason_kind: executable-content`, `task_size` understood / contained /
  resumable.
- **E10** — 2026-12-10, `unit-route --triage 885-embed-e2e-env-isolation`, pasted
  verbatim into `## Triaged steps` above.
- **E11** — 2026-12-10, the state writers: `bun scripts/lint-changeset.mjs
  .changeset/885-embed-e2e-env-isolation.md` · exit 0 · `ok
  885-embed-e2e-env-isolation.md`; `ceremony roadmap row-upsert --slug
  885-embed-e2e-env-isolation --status in-progress --issue 885` →
  `"upserted": true`; `runner docs-generate` · `Files: 1 written · 0 deleted · 2
  unchanged`, `Roadmap: docs/ROADMAP.md — updated`, `verdict: PASS`; the re-run
  `docs-generate --check` · `verdict: PASS`, `Roadmap: unchanged` (O8).
- **E12** — 2026-12-10, the repository gate on this box with the five names still
  exported: `bun scripts/local-gate.mjs --skip-network --jobs 2 --no-bail` ·
  **exit 1** · `local-gate: 19 step(s)`, 4 network steps skipped by the flag; 158
  root suites `PASS` and one red, `FAIL scripts/corpus-delta-check.test.mjs
  (11.0s)`; every other step that ran answered exit 0 — `schema-build`,
  `version-parity-content`, `secret-scan`, `docs-generated-projection`,
  `unit-lineage`, `skill-context-budgets`, `journal-carrier-check`,
  `log-immutability`, `identity-resolved`, `temp-hygiene`, `tmp-gc`,
  `worktree-guard`, `rigidity-review`, `machine-ledger-commit` — and
  `root-suite`'s four dependents (`crate-suite-bun`, `crate-suite-node`,
  `schema-node-compat`, `pi-node-compat`) were skipped by the bail logic. The two
  **range-bound** steps (`corpus-delta-check`, `dimension-regression`) drop out of
  a run with no proven push base, so they were run directly (E13, E16).
- **E13** — 2026-12-10, that red is **base-identical and not this unit's**: a
  detached checkout of `origin/main` (`9281884b3`) at `/tmp/wt-main-885`
  (`bun install` + the schema build, removed afterwards) answers the same
  `bun test scripts/corpus-delta-check.test.mjs` · **exit 1** · `37 pass · 1
  fail`, the same eleven commits (`df12aaa…773edd0`) each reporting `findings
  1205 · reviewMarks 228` measured against `1205 · 229` accounted — a carrier
  movement on that range, no path this unit touches. The shipped step answers the
  same: `node scripts/corpus-delta-check.mjs --check` · exit 1 · `verdict: FAIL`,
  the same eleven rejections.
- **E15** — 2026-12-10, the frozen failure's own carrier, run in the foreground
  with the five names exported: `bun run test:node` in
  `packages/pi-agentic-workflow` · **exit 0** · `1292 tests · 1291 pass · 0 fail ·
  1 skipped` in `151.9s`, `tsc` clean and `runner-subcommands --check` clean (O7).
  The two embed suites inside it are the `32 pass` of E3/E5.
- **E14** — 2026-12-10, the gate's transient `worktree-guard` finding in the
  first `--only` sweep (`.worktrees/tmp-hook-probe` — `DETACHED: a detached
  worktree is a leftover`) belonged to a sibling session; the standalone re-run
  answered `5 worktree(s)`, `0 finding(s)`, `verdict: PASS`, and the full gate
  above scored it `exit 0`.

- **E16** — 2026-12-10, the other range-bound step:
  `runner dimension-regression --base origin/main` · `verdict |
  not-applicable`, `changed review surfaces 0`, `carrier | … present` — this unit
  moves no review-surface dimension, so the leg has nothing to judge.
- **E17** — 2026-12-10, the crate's node leg on this box, so the handoff states it
  instead of hiding it: `bun scripts/local-gate.mjs --skip-network --only
  crate-suite-bun,crate-suite-node,schema-node-compat,pi-node-compat --jobs 1` ·
  `crate-suite-bun: exit 0 in 218s`, then **`crate-suite-node: exit 1 in 501s`**
  — `FAIL packages/agentic-workflow/test/journal.write.test.mjs (120.7s) — SUITE
  TIMEOUT` and `FAIL packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs
  (120.6s) — SUITE TIMEOUT`, the gate's 120s wall under the sibling sessions
  running their own gates on this box, not an assertion. Standalone, same tree,
  same shell: `node --test --test-timeout=60000 test/journal.write.test.mjs
  test/runner.ceremony-p1p2.test.mjs` in `packages/agentic-workflow` · exit 0 ·
  `53 tests · 53 pass · 0 fail` in `68.7s`. This unit touches no crate file
  (`test-impact`: three pi suites), and the bail then skipped
  `schema-node-compat`/`pi-node-compat` in that wrapper — `pi-node-compat`'s own
  argv is E15.
- **E18** — 2026-12-10, the working tree is clean at the delivered head
  (`git status --porcelain` prints nothing once the session's guard file is
  removed) and `ceremony tier classify 885-embed-e2e-env-isolation --base
  origin/main` re-reads `standard` over the three committed test paths.
- **E18** — 2026-12-10, the working tree is clean at the delivered head
  (`git status --porcelain` prints nothing once the session's guard file is
  removed) and `ceremony tier classify 885-embed-e2e-env-isolation --base
  origin/main` re-reads `standard` over the three committed test paths.
- **E19** — 2026-12-10, the session fragment landed through its writer
  (`journal write --kind narrative`) as
  `.agentic-workflow/journal/20261210T173809Z-fix-885-embedding-e2e-ambient-shell-narrative-local.md`;
  `journal aggregate --check` · exit 0 · `{"ok":true,"checked":96,"refusals":[]}`
  and `bun scripts/log-immutability.mjs` · exit 0 · `0 violations · base
  9281884b3 · range 5 commits · verdict: PASS`. The fragment's own `Commits:` and
  `Files:` cells were rendered before its commit, so they name five commits and
  seven files; the change that ships it is one commit and one file larger — the
  render-then-commit lag the grammar produces, recorded here so the ledger is not
  read as stale.
- **E20** — 2026-12-10, O10's validators, foreground: `ceremony roadmap
  check --slug 885-embed-e2e-env-isolation` · exit 0 · the row reports
  `["[#885](…)", "embed-e2e-env-isolation", "done", <the emitter-owned summary
  verbatim>]`; `runner docs-generate --check` · exit 0 · `Files: 3 checked · 0
  missing · 0 stale · 0 orphaned`, `Roadmap: unchanged`, `verdict: PASS` (the
  projection was re-rendered first: `Files: 1 written`, flipping 885 to `done`).
- **E21** — 2026-12-10, O11's validators, foreground: `rg -c '\| \[#873\]'
  docs/ROADMAP.md` · `1` (was `2`); `roadmap-settle --json` · exit 0 ·
  `{"checked":347,"ok":true,"violations":[]}`; `docs-generate --check` ·
  `verdict: PASS`. The splice's differential: `git diff --stat` answers `1
  file changed, 1 insertion(+), 2 deletions(-)` — the one replaced #885 line
  and the one deleted duplicate #873 line, nothing else.
- **E22** — 2026-12-10, O12's validators, foreground: the section-scoped probe
  (`sed -n '/^## Next/,/^## References/p' … | rg -c …`) · exit 1 · no match —
  the stale handoff prose survives nowhere outside the Findings/O12 rows that
  quote it as a description; `phase-lint docs/fix/885-embed-e2e-env-isolation/SPEC.md`
  · exit 0 · `verdict PASS`, all seven phases `PASS (6/6)`; the refused shape
  during authoring (a 10-cell obligations row — the unescaped `\|` inside the
  validator cell) was repaired by escaping, and `unit-doc 885-embed-e2e-env-isolation
  validate` · exit 0 · `{"ok":true,"violations":[]}`.
- **V2** — 2026-12-10, the correction batch's own loop (the owner's "start the
  loop again until you fixed full symbol/related stuff"): after C1/P7 the
  sibling sweep re-ran — `rg '\| \[#885\]' docs/ROADMAP.md` → one row `done`;
  `rg "unpushed by design|Awaiting the owner's external verify"` over the whole
  tree → only the Findings/O12 quote rows; `rg -c '\| \[#873\]'` → `1`; the
  duplicate-row class has no third instance (`rg -o '\| \[#\d+\]\(' docs/ROADMAP.md
  | sort | uniq -d` → empty). Loop closed: no surviving mention of any fixed
  symbol remains.
- **V1** — 2026-12-10, the owner's external verify ran at the worktree and
  returned **VERIFIED** — 0 blockers, 2 advisories (the roadmap row and this
  doc's handoff prose), sibling sweep otherwise clean, all S1–S7 and O1–O9
  re-validated first-hand (the base failure reproduced in scratch at
  `9281884b3`, `bun run test:node` 1291 pass with the five names exported). The
  receipt is `external-verify.md` beside this SPEC; the verify session's own
  journal fragment is
  `.agentic-workflow/journal/20261210T224246Z-fix-885-embedding-e2e-ambient-shell-narrative-01a26211-07d3-724b-bccc-0af75563bdaa.md`.
- **F1** — 2026-12-10, the verify's advisory 1: `docs/ROADMAP.md` `## Fixes`
  row #885 read `pending` after the merge (`ab08cb490`) — the 910 branch cut
  its ROADMAP edits from a pre-885 base, its merge `c58121749` resolved the
  row conflict to its own stale side, and squash `8e43e353a` shipped the
  revert; `a91802bb6` synced `docs/generated/units.md` to match. Not this
  change's defect — a sibling's conflict resolution asserting the old truth.
- **F2** — 2026-12-10, the verify's sibling-sweep extra: a byte-identical
  duplicate of the #873 row at `docs/ROADMAP.md:320`, shipped by the same
  `8e43e353a` merge.
- **L2** — 2026-12-10, the owner's instruction, verbatim:

  ```
  Apply to this repository: triage and fix those that deserve to fix but
  understand the context before fix and check you haven't broke another
  different thing, if you have done, start the loop again until you fixed full
  symbol/related stuff
  ```

  — the correction-batch verb against the verify block's findings (§9 bounds:
  one batch, reported rows only).
- **D3** — 2026-12-10, the row's end state: the retention eligibility predicate
  (`docs/workflow/RETENTION.md` § Eligibility) requires the lifecycle row to
  read `done` before a unit can settle, and every sibling merged unit (884,
  873, 910) reads `done`, so the correction sets `done` through the writer
  (`ceremony roadmap row-upsert`) — not a row removal, which the retention
  flow owns later.
- **D4** — 2026-12-10, the duplicate #873 row: no writer in the edit surface
  (`packages/agentic-workflow/src/edit/Roadmap.mjs`) can express a row
  deletion, so the one-line splice of the byte-identical artifact is a
  disclosed hand edit — the smallest action that removes the lie — and a row-removal
  writer stays upstream scope, not this batch.
- **P7** — 2026-12-10, the correction batch: F1 via
  `ceremony roadmap row-upsert --slug 885-embed-e2e-env-isolation --status done
  --summary <frontmatter roadmap_summary verbatim>` (`upserted: true`; the
  fixture rehearsal first proved the no-summary call clobbers the notes cell —
  `/tmp/aw885-correction-XJp7`, removed), F2 via the one-line splice (D4), F3
  via the dated `## Next`/`## Branch` notes above; `docs-generate` re-rendered
  the projection (`Files: 1 written`), finding the row and this doc's own
  grammar states.

## Next

Delivered: merged to `main` by the owner at `ab08cb490` (2026-12-10, no forge
PR — the owner-merge path), externally verified the same day (see
`external-verify.md` — VERIFIED, 0 blockers, 2 index advisories) and the
correction batch below applied. Nothing awaits this unit except the owner
closing forge issue #885 (no PR merged, so `Closes #885` never fired).

## References

- Issue [#885](https://github.com/gtrabanco/agentic-workflow/issues/885) — the
  request this unit closes.
- `packages/pi-agentic-workflow/src/config/embed-profile.ts` — the resolver the
  fixtures isolate (`planEmbedDefaultOn`, `applyEmbedDefaultOn`).
- `scripts/test-preload.mjs` and `scripts/git-env.mjs` — #872's bun-leg scrub and
  the name sets this unit imports rather than retypes.
- `packages/pi-agentic-workflow/test/git-sandbox.mjs` — the fixture module this
  unit's sibling follows.

## Branch

`fix/885-embedding-e2e-ambient-shell` — merged to `main` at `ab08cb490`
(2026-12-10); the branch advanced to main's tip afterwards, so its delta is
zero and the unit range is read at `9281884b3..5e4616151`.

## Depends on

Empty — independent.

## Regression scope

What previously-working behaviour must NOT break.

| Scenario | Verified by |
|---|---|
| A clean-environment run answers the verdicts it answered before (`30 pass` at base) | `node --test --test-timeout=10000 test/embed-profile-e2e.test.mjs test/embed-profile-default-on.test.mjs` with the five names unset — exit 0, `32 pass` (the two new cases are the delta) |
| The bun leg stays green under the ambient exports (#872's preload) | `bun test test/embed-profile-e2e.test.mjs test/embed-profile-default-on.test.mjs` — `32 pass` ambient and clean |
| The resolver still withholds on an explicit block, a partial block, a missing key, an empty key, an unreadable config and a hand-picked trio | the suite's pre-existing `withhold:`/`unreadable:`/`self-injection:` cases, all passing unchanged |
| The e2e chain still resolves a real provider through the tool seam and ranks the term first | the `#719 AC6` case's own assertions (`applied: true`, no degradation, `b.md` first) — unchanged |
| No shipped byte moves | `git diff --name-only origin/main...HEAD` names no `packages/pi-agentic-workflow/src/` path |
