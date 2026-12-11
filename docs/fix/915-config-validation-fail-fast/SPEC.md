---
type: fix
scope: small
roadmap_summary: Issue [#915](https://github.com/gtrabanco/agentic-workflow/issues/915) — a malformed `pi-agentic-workflow.json` aborted three montra-hr sessions without a typed refusal. The loader's `ConfigProblem` now names the resolved file beside the parse offset, `session_start` reports the broken file once before any command runs, `doctor --check config-files` names a broken or unreadable file instead of passing or reporting it absent, and every config writer refuses bytes that do not parse.
ac-hash: ecf05705fcb4c0805e6215c9bb1a35ab546f33e8d21e0e130b1c20fe8356c6e3
---

# fix/915-config-validation-fail-fast

> One-line: a broken config file must name itself before a session is wasted.
> The loader gains the resolved file on its typed problem, the session starts by
> reporting it, the doctor stops reading "unreadable" as "absent", and the one
> config writer refuses text that does not parse.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"nan"},"reasoning_effort":"high"}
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

`#915` — `ISSUE: malformed pi-agentic-workflow.json aborts sessions at triage time — no fail-fast config validation`, label `bug`, state OPEN. Triaged `fix-now` by the owner on 2026-12-10 (issue comment): a malformed config file aborting sessions with an untyped mid-skill exception is a fail-closed violation of the workflow's API posture. The PR closes it via `Closes #915`.

## Specs

Requirements, numbered `S#`, each quoting the issue's own words verbatim. The
owner's dated triage comment is part of the issue and carries `S4`.

**S1 — strict resolution names the file and the offset.**
> At session start (or at minimum at the first read), config loading runs strict resolution: invalid JSON → typed refusal naming the file and the parse offset (line/column), never an opaque mid-skill exception.

**S2 — a config-health check surface.**
> A `-check`/`doctor` surface reports config health (the doctor bundle already exists — `workflow-doctor` could own the check) so an operator verifies the file before /unit-lane rather than discovering it at triage.

**S3 — the emitter never writes malformed JSON.**
> The scaffold template that emits the file never emits malformed JSON (the review-extras writer should be validated at generation time).

**S4 — the triage's delivery scope.**
> strict config resolution + doctor check + validated generation-time write in the pi package.

## Impact

- `packages/pi-agentic-workflow/src/config/load.ts` is read by `routing/dispatch.ts`,
  `settings/view.ts`, `extension/index.ts` (`session_start`, the settings console,
  the hook wiring) and every suite that loads a config. `ConfigProblem` gaining a
  field is additive for readers that build fixtures by hand (the dispatch suite
  does), so the renderer tolerates an absent `file` rather than crashing.
- `packages/agentic-workflow/src/config/store.mjs` is the one write path for
  `config init` / `set` / `reset` / `default` / `validate --sanitize`; the guard
  added there changes the failure of a renderer that would have written
  unparseable bytes from "silently corrupts the file" to "refuses, nothing
  written". `materialize.mjs` plans then writes, so its planning pass gets the
  same check to keep the all-or-nothing promise.
- `ConfigError` moves to `src/config/errors.mjs` only so the writer can raise the
  same typed refusal without an import cycle; `api.mjs` re-exports it, so its
  published surface is unchanged.
- `packages/agentic-workflow/src/doctor/checks.mjs` (`config-files` row) is read
  by `runner doctor`, `runner setup` and `workflow-doctor battery`; an unreadable
  file now reports `mismatch` where it reported `not-applicable`.
- `skills/init-workspace/references/BOOTSTRAP_WRITE.md` step 12 is the scaffold
  step that wrote the pi file by hand; the package README and
  `docs/workflow/CONFIG.md` state the guarantees they now share.
- Live-tree caution: none of the new plumbing is executed against this
  repository's own tree before its suite is green (mutating paths run in
  `mktemp -d` scratch first).

## Surfaces

- packages/pi-agentic-workflow
- packages/agentic-workflow
- skills

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `routing/dispatch.ts` refusal text | consumes `describeConfigProblem` from the new `config/health.ts`, so the refusal names the file the loader resolved | `P2` |
| `settings/view.ts` console problem list | the same renderer, so the console and a refusal read identically | `P2` |
| `extension/index.ts` `session_start` | loads the config once and notifies `configHealthNotice` before any other session-start read | `P2` |
| `settings/store.ts` console save | refuses text that does not parse before `writeFileSync` (second writer, same invariant) | `P2` |
| `config/default` and `config init` | `store.mjs`'s writer refuses unparseable rendered bytes; `materialize.mjs` checks its plan before the first write | `P4` |
| `runner doctor --check config-files` | the broken-file branch names the file and offset; an unreadable file is `mismatch`, never `not-applicable` | `P4` |
| `workflow-doctor battery` | carries the doctor envelope as-is — no new wiring, the row it already carries gains the behaviour | `n/a` |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| Error states | every surface above | the module `overwrites`/refuses with a typed message naming file + offset; nothing is left half-written |
| Performance | `extension/index.ts` `session_start` | one config load instead of two in the same handler; the writer's parse check is one pass over the text it is already serializing |
| Security-by-default | config file paths | no new reader of an untrusted project file: the session-start notice uses the loader's existing trust gate |
| a11y / i18n-and-copy | none | `n/a` — no user-facing web surface, and the repo is English-only (IR9) |

## Retirements

Strictly additive for the product: no surface is deleted. The two consumers
that spelled the problem line themselves (`dispatch.ts`, `view.ts`) stop carrying
their own copy and call the one renderer — a deduplication, not a retirement.
The computed surface inventory (`runner residual-classify --inventory --base
main`) is the anti-divergence receipt; every added surface is `used` by the
code above.

## Non-goals

- Reproducing the montra-hr stack itself: the field session is not in this
  repository, so the change targets the declared expected behaviour and the
  issue's reproduction steps, never an unobserved stack (PE-007).
- Declaring `batchScheduler.surfaces` in `.pi/agentic-workflow` (the triage's
  recorded follow-up): a project-config decision, not this fix.
- Global-scope coverage in the doctor's `config-files` row: the row reads the
  project's `.pi/` by design (`#600`); the loader's session-start notice covers
  both scopes, which is where S1 asks for it.

## Risk tier

- **Tier** — `standard` · **Task Size** — understood ✓ · contained · resumable
- **Named high-risk item** — none — not a high-tier unit

```text
risk-tier-verdict@1
tier: standard
reason_kind: executable-content
paths: 16 executable path(s)
```

## Future

none — nothing was deferred out of this unit.

## Future cost

- A new config writer must route through `store.mjs`'s writer (crate) or
  `settings/store.ts` (pi package) to inherit the render check; a third writer
  that bypasses both re-opens S3. Binds: any future config-writing unit.
- A new `LoadedConfig` consumer that renders `problems` itself must call
  `describeConfigProblem` instead of re-spelling the line. Binds: pi-package
  units that add a config surface.

## Applicable tests

The issue's reproduction, frozen as the corpus the change must turn green
(`S1`):

1. Introduce a missing `}` in `pi-agentic-workflow.json` of a bootstrapped project.
2. Start a session and invoke any routed skill (/unit-lane).
3. The session aborts at the first routing/config read; no typed refusal names the offending bytes.

- `bun test packages/pi-agentic-workflow/test/config-health.test.mjs` — loader
  names file + offset; refusal names it; unreadable names it; the clean case
  stays silent.
- `bun test packages/pi-agentic-workflow/test/shipped-adapter.test.mjs` — the
  shipped `session_start` reports the broken project file once.
- `bun test packages/pi-agentic-workflow/test/dispatch-refusals.test.mjs` — the
  previous refusal contract (scope, path, nothing dispatched) still holds.
- `bun test packages/agentic-workflow/test/doctor.checks.test.mjs` — broken and
  unreadable `config-files` cases.
- `bun test packages/agentic-workflow/test/config-writer-guard.test.mjs` — the
  writer refuses unparseable bytes and writes nothing.
- `bun test packages/agentic-workflow/test/config-materialize.test.mjs` and
  `bun test packages/agentic-workflow/test/config-jsonc.test.mjs` — the
  existing write paths still write their valid files.

## Known pre-existing issues

- The `config-files` doctor row's broken-file branch had no test before this
  unit (`rg -n "not valid" packages/agentic-workflow/test/doctor.checks.test.mjs`
  → no match). **Affects** this unit: the new cases are its first pins.
- **`main` is red before this change.** `docs/ROADMAP.md` carries two
  `| [#873](…) | nan-fleet-billing-recut |` rows (`git show
  main:docs/ROADMAP.md | rg -c '^\| \[#873\]'` → 2; reproduced in the `main`
  checkout: `bun test scripts/index-document.test.mjs` → `1 fail`). The gate's
  `root-suite` step therefore fails at that suite for every branch, and this
  unit's whole-gate receipt (`G1`) inherits it. **Affects** the gate receipt
  only: no path this unit touches. The repair is a one-row delete through the
  index's owner, never a third unit's hand edit here.
- Landed classes #921 (`## Fixes` status vocabulary) and #920
  (`contributor-route` S5) are known-red on `main` and unrelated to this unit.
  **Does not affect** it: neither file is touched here.

## Tasks

- P1 — Land the pi package's RED corpus alone and observe it fail on the missing
  names (validator: `bun test packages/pi-agentic-workflow/test/config-health.test.mjs` exits 1)
  (Implements: S1)
  - Relevant files: packages/pi-agentic-workflow/test/config-health.test.mjs, packages/pi-agentic-workflow/test/shipped-adapter.test.mjs
- P2 — Implement the typed, file-named problem, the one renderer, the health
  notice and the session-start wiring (validator: `bun test packages/pi-agentic-workflow/test/config-health.test.mjs` exits 0 and `bun test packages/pi-agentic-workflow/test/dispatch-refusals.test.mjs` exits 0)
  (Implements: S1, S4)
  - Relevant files: packages/pi-agentic-workflow/src/config/health.ts, packages/pi-agentic-workflow/src/config/load.ts, packages/pi-agentic-workflow/src/config/types.ts, packages/pi-agentic-workflow/src/routing/dispatch.ts, packages/pi-agentic-workflow/src/settings/view.ts, packages/pi-agentic-workflow/src/extension/index.ts, packages/pi-agentic-workflow/src/settings/store.ts
- P3 — Land the crate's RED corpus alone and observe it fail on the passing
  doctor and the unguarded writer (validator: `bun test packages/agentic-workflow/test/config-writer-guard.test.mjs` exits 1 and `bun test packages/agentic-workflow/test/doctor.checks.test.mjs` reports failing cases)
  (Implements: S2, S3)
  - Relevant files: packages/agentic-workflow/test/config-writer-guard.test.mjs, packages/agentic-workflow/test/doctor.checks.test.mjs
- P4 — Implement the writer's render guard and the doctor's broken/unreadable
  reporting (validator: `bun test packages/agentic-workflow/test/config-writer-guard.test.mjs` exits 0 and `bun test packages/agentic-workflow/test/doctor.checks.test.mjs` exits 0)
  (Implements: S2, S3, S4)
  - Relevant files: packages/agentic-workflow/src/config/errors.mjs, packages/agentic-workflow/src/config/store.mjs, packages/agentic-workflow/src/config/api.mjs, packages/agentic-workflow/src/config/materialize.mjs, packages/agentic-workflow/src/doctor/checks.mjs
- P5 — Route the scaffold's config write through the validated CLI (validator:
  `rg -n "runner config set" skills/init-workspace/references/BOOTSTRAP_WRITE.md` exits 0 and prints step 12's write)
  (Implements: S3)
  - Relevant files: skills/init-workspace/references/BOOTSTRAP_WRITE.md
- P6 — State the guarantees in the package README, the config doc, the doctor
  inventory row and the changeset (validator: `bun scripts/lint-changeset.mjs` exits 0)
  (Implements: S2, S3)
  - Relevant files: packages/pi-agentic-workflow/README.md, docs/workflow/CONFIG.md, packages/agentic-workflow/README.md, .changeset/915-config-validation-fail-fast.md
- P7 — Verification: the differential sweep against the base commit, the
  package suites, the repository gate and this unit's own state rows (validator:
  `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S2, S3, S4)
  - Relevant files: docs/fix/915-config-validation-fail-fast/SPEC.md, docs/ROADMAP.md

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|----|----------------|-------|--------|-----------|---------------------------------|
| PE-001 | repository | the pi loader answers `ConfigProblem{scope,path,message}` and discards the resolved path in `readText`/`loadScope`/`loadBaseScope`, so no problem can name its file | `packages/pi-agentic-workflow/src/config/load.ts:96-147` | current | O1, O4 |
| PE-002 | repository | the dispatch refusal renders `${scope} config, ${path}: ${message}` and the suite pins that substring, so the file must be appended after it, never inserted | `packages/pi-agentic-workflow/src/routing/dispatch.ts:231-240`, `test/dispatch-refusals.test.mjs:71-77` | current | O2 |
| PE-003 | repository | `session_start` loads the config twice and reads only `guardPlugins`/`telemetry`/`logSession`/`memory`; `problems` reaches nothing but `provisionEngram`'s `configInvalid` | `packages/pi-agentic-workflow/src/extension/index.ts:602-686` | current | O3 |
| PE-004 | repository | the crate's `config validate` already names the file and `line:column`, exit 2 on issues, exit 0 clean | scratch run at `/tmp/r915/proj` (`.pi/pi-agentic-workflow.json` truncated at line 3) | current | O5, O10 |
| PE-005 | repository | the doctor's `readText` returns `null` for any read error and `config-files` maps `null` to `exists: false`, so an unreadable file reports `not-applicable` | `packages/agentic-workflow/src/doctor/probes.mjs:124-130`, `src/doctor/checks.mjs:474-492` | current | O6 |
| PE-006 | repository | every config write lands in `writeAtomic` (crate) or `writeConfigFile` (pi console); `stringifyJsoncValue` is the crate's only serializer | `packages/agentic-workflow/src/config/store.mjs:76-91`, `packages/pi-agentic-workflow/src/settings/store.ts:22` | current | O7, O8 |
| PE-007 | unknown | whether the field abort threw from this package's own code: montra-hr's stack is not in this repository and no throw path reproduces locally (fuzzed root shapes `[]`, `null`, `42`, `{"commands": []}` all answer `ok:false`/degrade, never a throw) — owner: issue #915's field report | `bun /tmp/r915/fuzz.mjs` output | unknown | O1, O3 |
| PE-008 | repository | `parseJsonc` is the acceptance boundary on both runtimes and rejects a truncated object with `line:column` | `packages/agentic-workflow-schema/src/config-jsonc.ts:370`, `test/config-jsonc.test.mjs:44-58` | current | O1, O7 |
| PE-009 | repository | `shipped-adapter.test.mjs` drives the real `dist/extension/index.js` `session_start` with a Pi-shaped double and an isolated agent dir/cwd | `packages/pi-agentic-workflow/test/shipped-adapter.test.mjs:122-215` | current | O3 |
| PE-010 | repository | init-workspace step 12 hands the operator's agent the exact JSON to write, so the scaffold's config write is a hand edit with no validation | `skills/init-workspace/references/BOOTSTRAP_WRITE.md:196-206` | current | O9 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 | a malformed `pi-agentic-workflow.json` yields `ok:false` and a problem carrying the resolved file path beside `line:column` | P1 | P1 | execute-phase | `bun test packages/pi-agentic-workflow/test/config-health.test.mjs` exits 0 with the named-file case | `E` line naming the case | verified |
| O2 | S1 | the dispatch refusal names the file and the offset, and still dispatches nothing (no model, no skill, no thinking change) | P2 | P2 | execute-phase | `bun test packages/pi-agentic-workflow/test/dispatch-refusals.test.mjs` exits 0 | `E` line with the suite result | verified |
| O3 | S1 | `session_start` reports the broken file once, as an error naming file + offset, and says nothing for a clean config | P2 | P2 | execute-phase | `bun test packages/pi-agentic-workflow/test/shipped-adapter.test.mjs` exits 0 with the session-start case | `E` line with the case name and the notification text | verified |
| O4 | S1 | a present-but-unreadable file keeps refusing **and** names the file (the F7 rule, now with the path) | P1 | P1 | execute-phase | `bun test packages/pi-agentic-workflow/test/config-health.test.mjs` exits 0 with the unreadable case | `E` line naming the case | verified |
| O5 | S2 | `doctor --check config-files` reports a project config that exists but does not parse as `mismatch`, naming the file and `line:column` | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/doctor.checks.test.mjs` exits 0 with the broken-file case | `E` line with the row status and advisory | verified |
| O6 | S2 | a project config that exists but cannot be read is `mismatch`, never `not-applicable` | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/doctor.checks.test.mjs` exits 0 with the unreadable case | `E` line with the row status | verified |
| O7 | S3 | the crate's config writer refuses a text that does not parse and leaves the existing file bytes untouched | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/config-writer-guard.test.mjs` exits 0 | `E` line with the refusal message and the unchanged bytes | verified |
| O8 | S3 | the pi console's writer refuses a text that does not parse before `writeFileSync` | P2 | P2 | execute-phase | `bun test packages/pi-agentic-workflow/test/config-health.test.mjs` exits 0 with the console-writer case | `E` line naming the case | verified |
| O9 | S3 | the scaffold's config write routes through the validated CLI, and the step no longer instructs a hand-written JSON | P5 | P5 | execute-phase | `rg -n "runner config set" skills/init-workspace/references/BOOTSTRAP_WRITE.md` exits 0 and prints step 12's write line | `E` line with the printed line | verified |
| O10 | S1, S2 | documentation currency: the package README, `docs/workflow/CONFIG.md` and the doctor inventory row state the named-file refusal, the session-start report and the writer check | P6 | P6 | execute-phase | `rg -n "names the file" docs/workflow/CONFIG.md` exits 0 and `rg -n "session_start" packages/pi-agentic-workflow/README.md` exits 0 | `E` lines with both printed lines | verified |
| O11 | S1, S2, S3 | no touched command regresses: the differential sweep against the base commit shows only the declared differences | P7 | P7 | execute-phase | `bun scripts/local-gate.mjs` exits 0 — n/a: red before this change on `main` (§Known pre-existing issues, `G1`) | `G` line with the gate result | n/a |

## Acceptance criteria

- **AC1 (S1)** — a truncated `.pi/pi-agentic-workflow.json` makes `loadConfig`
  answer `ok:false` with a problem whose `file` is that resolved path and whose
  message carries `line:3:1`; `dispatch` refuses with a message naming the same
  file and offset, and `session_start` emits one `error` notification naming them
  while a clean config emits none (O1, O2, O3, O4).
- **AC2 (S2)** — `runner doctor --check config-files` on a project whose pi
  extension is discovered answers `MISMATCH` naming
  `.pi/pi-agentic-workflow.json` and its `line:column` for a broken file, and
  `MISMATCH` (never `N/A`) for a file that exists but cannot be read (O5, O6).
- **AC3 (S3)** — the crate's config writer refuses a text that does not parse
  with a typed `CONFIG REFUSAL`, writes nothing, and the pi console's writer
  refuses the same way; `config init` and `config default` still write their
  valid files (O7, O8).
- **AC4 (S3)** — the init-workspace config step writes through
  `runner config set` and no longer hands the agent JSON to write by hand (O9).
- **AC5 (S1, S2)** — the package README, `docs/workflow/CONFIG.md` and the
  `config-files` inventory row state the three guarantees in the same change
  (O10).
- **AC6 (S4)** — the change touches only the three declared surfaces: every path
  in `git diff --name-only main` is under `packages/pi-agentic-workflow/`,
  `packages/agentic-workflow/`, `skills/init-workspace/`, `docs/`, or
  `.changeset/` (O11).
- **AC7 (regression)** — the previously green suites stay green:
  `bun test packages/pi-agentic-workflow/test/config-jsonc.test.mjs`,
  `test/untrusted-project-config.test.mjs`, `test/default-inherit.test.mjs`,
  `test/settings-console*.test.mjs`, `bun test packages/agentic-workflow/test/config-*.test.mjs`
  and `bun test packages/agentic-workflow/test/doctor.*.test.mjs` exit 0 (O11).

## Triaged steps

The block `runner unit-route --triage 915-config-validation-fail-fast` printed at
the cut, pasted verbatim. This local run executes it inline (no relay packet),
per the owner's instruction that the ledgers are the plan.

```text
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/915-config-validation-fail-fast
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: inline `/execute-phase 915-config-validation-fail-fast P1` — the owner's local workflow keeps this unit in one session
```

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-10, the owner's instruction, verbatim:

  ```
  Apply to this repository: issue #915
  ```

  under the local, unpublished workflow for changing agentic-workflow itself:
  no `review-change`, no `audit-pr`, no fold cycle; ledgers frozen at cut; the
  owner is the external verifier. The tracked unit is issue `#915`, triaged
  `fix-now` in its own comment.
- **P1** — 2026-12-10, unit doc and planning ledgers cut; risk tier `standard`
  read from `ceremony tier classify` over the planned paths · `9ecc1c13d`.
- **E1** — 2026-12-10, `bun test packages/pi-agentic-workflow/test/config-health.test.mjs` (before the implementation) · exit 1 · `6 fail · 1 pass` — the file name, the notice and the writer guard were absent.
- **E2** — 2026-12-10, `bun test packages/pi-agentic-workflow/test/shipped-adapter.test.mjs` (before the implementation) · exit 1 · `1 fail` — `session_start` reported the Engram consequence and never the file.
- **P2** — 2026-12-10, the pi package names the resolved file on every problem, renders it once (`config/health.ts`), reports it at `session_start` (one config load instead of two) and the console writer refuses unparseable text · `af614d111`.
- **E3** — 2026-12-10, `bun test test/config-health.test.mjs` · exit 0 · `7 pass · 0 fail`.
- **E4** — 2026-12-10, `bun test test/shipped-adapter.test.mjs` · exit 0 · `33 pass · 0 fail` (the two `#915` cases included).
- **E5** — 2026-12-10, `bun test test/dispatch-refusals.test.mjs` · exit 0 · `7 pass · 0 fail` — the scope/path refusal contract still holds.
- **P3** — 2026-12-10, the crate's RED corpus landed and observed failing · `b1e819442`.
- **E6** — 2026-12-10, `bun test packages/agentic-workflow/test/config-writer-guard.test.mjs test/doctor.checks.test.mjs` (before the implementation) · exit 1 · `2 fail · 27 pass` — the writer wrote unparseable bytes and the doctor read an unreadable file as `not-applicable`; the broken-file row already reported correctly and had no pin.
- **P4** — 2026-12-10, the config writer refuses bytes that do not parse (`errors.mjs`, `assertConfigRender`, the materialize planning check) and `config-files` asks `exists` before it reads · `719415a23`.
- **E7** — 2026-12-10, `bun test test/config-writer-guard.test.mjs test/doctor.checks.test.mjs` · exit 0 · `29 pass · 0 fail`.
- **E8** — 2026-12-10, `bun test test/config-*.test.mjs test/doctor.*.test.mjs` (crate) · exit 0 · `115 pass · 0 fail` (9 files).
- **E9** — 2026-12-10, `bun test test/runner.exports.test.mjs` · exit 0 · `8 pass · 0 fail` — the `ConfigError` move keeps the published API's names.
- **P5** — 2026-12-10, the scaffold's config step writes through `runner config set`, and the reference states the health-check route.
- **P6** — 2026-12-10, README, `docs/workflow/CONFIG.md`, the `config-files` inventory row and the changeset state the three guarantees.
- **E10** — 2026-12-10, `bun scripts/lint-changeset.mjs` · exit 0 · `ok 915-config-validation-fail-fast.md`; `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` → `PASS context budgets: 35 skills`; `skill-context --documents` → `PASS context documents: 8 budgeted documents` (the pi README's `estimateMax` re-pinned 22,010 → 22,054 with its growth source); `bun scripts/skill-lint.mjs` → `verdict: PASS`.
- **E11** — 2026-12-10, `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate` · exit 0 · `1 written · 0 deleted · 2 unchanged`, roadmap unchanged; `docs-generate --check` answers `verdict: PASS`.
- **E12** — 2026-12-10, differential sweep against `git archive main` in `/tmp/r915`: `config validate --scope both`, `config show`, `config init`, `config set` (two values) and `config default` are byte-identical (stdout, stderr without the `feedback:` timing lines, exit codes, and the resulting `.json5` files). `doctor --check config-files` differs only by this unit's declared claims: `is not valid JSON5` → `cannot be used` on a broken file, and `N/A · VERDICT: PASS` → `MISMATCH · ATTENTION` on a file that exists but cannot be read.
- **E13** — 2026-12-10, `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-lineage --unit 915-config-validation-fail-fast --stage plan` · exit 0 · `LINEAGE OK — lane-era · obligations declared (11) · stage plan`.
- **E14** — 2026-12-10, package suites green end to end: pi `bun run test` → `1301 pass · 0 fail` (106 files); crate `bun run test` and `bun run test:node` → exit 0; schema `bun run test:node` → exit 0; pi `bun run test:node` → exit 0.
- **G1** — 2026-12-10, `bun scripts/local-gate.mjs --jobs auto --no-bail` · root-suite red on `scripts/index-document.test.mjs` (`duplicate Fixes rows (issue keys): 873`), the pre-existing `main` defect in §Known pre-existing issues; every other executed step PASS · `unit-lineage` blocked at that run for the missing `## Triaged steps` block, fixed at `E13`.
- **G2** — 2026-12-10, the five root-suite dependents, run individually after the bail: `crate-suite-bun`, `crate-suite-node`, `schema-node-compat`, `pi-node-compat` and `pi-compat-guard` · exit 0 each (the guard: `pi leg latest: tsc --noEmit clean`).
- **P7** — 2026-12-10, unit doc, projection and indexes current: `unit-doc validate` → `ok: true`, `unit-lineage --stage plan` and the close stage → `LINEAGE OK · obligations declared (11)` / `closed (11)`, `phase-lint` → `verdict PASS`, `promise-coherence` → `verdict PASS` (52 claims checked), `docs-generate --check` → `verdict: PASS`. The session entry is the journal fragment `20261210T232444Z-fix-915-config-validation-fail-fast-narrative-01a26205-….md`, written through `journal write` (never hand-appended to `docs/LOGS.md`).
- **G3** — 2026-12-10, `bun scripts/local-gate.mjs --jobs 4 --no-bail` after the docs phase · `157` root suites PASS, the one red is `scripts/index-document.test.mjs` on the pre-existing `#873` duplicate (`G1`); every other step PASS, and the five dependents are `G2`.

- **C1** — 2026-12-11, in-unit correction on the verify's only unreported fixable finding (the journal-consume deadlock, filed then folded as [#927]): red corpus first (`3f8711722`, 3 new + 1 superseded case observed failing), then the quarantine contract at the consume side (`79c264312`) — `readFragment` returns a mechanical byte fault, `aggregateJournal` moves the fragment untouched into the carrier's `quarantine/` dir and names it in the receipt's `quarantined` rows; identity and ambiguity faults still refuse; `--check` keeps refusing pre-merge. Crate suites green (bun + node legs), `log-immutability` 25/0, `journal aggregate --check` on this tree 130 fragments / 0 refusals · issue #927 closed fixed-by-PR.

## Next

Verification hand-off to the owner in pull request
[#923](https://github.com/gtrabanco/agentic-workflow/pull/923): the diff summary,
the obligation ledger (10 verified, `O11` evidenced `n/a` on the pre-existing
`main` red), the verification block and the one-line repair the `#873` duplicate
needs before any branch's gate can be green.

## References

- Issue [#915](https://github.com/gtrabanco/agentic-workflow/issues/915) — the
  tracked unit; its 2026-12-10 triage comment carries `S4`.
- Pull request [#923](https://github.com/gtrabanco/agentic-workflow/pull/923) —
  `Closes #915`; pushed with the pre-push hook's documented hatch because the
  duplicate `#873` row reds `root-suite` on `main` (`G1`, §Known pre-existing
  issues).
- `docs/workflow/CONFIG.md` — the unified config's human guide (owner of the
  CLI/API contract).
- `packages/agentic-workflow/README.md` § `tool-inventory@1` — the `config-files`
  row this unit extends.

## Branch

`fix/915-config-validation-fail-fast`

## Depends on

none — independent of every open fix.

## Regression scope

- A config file that parses still loads to the same effective configuration, and
  a schema-mismatched value still degrades silently (`#740 S6`): verified by
  `config-jsonc`, `default-inherit`, `untrusted-project-config` and
  `settings-console-jsonc`.
- A dispatch with a valid config still routes exactly as before: verified by
  `dispatch-refusals` AC12 cases and `shipped-adapter`.
- `config init`, `config set`, `config default` and `config validate --sanitize`
  still write their valid files: verified by `config-materialize` and the
  config CLI suite.
- `runner doctor` still answers the same statuses for a clean tree: verified by
  `doctor.checks`/`doctor.cli`.
