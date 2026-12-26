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
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@3
grammars: {"log-kind":1,"obligations":1,"unit-doc":1}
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
  `bun test packages/pi-core/test/config-jsonc.test.ts`,
  `test/untrusted-project-config.test.mjs`, `test/default-inherit.test.mjs`,
  `test/settings-console*.test.mjs`, `bun test packages/agentic-workflow/test/config-*.test.mjs`
  and `bun test packages/agentic-workflow/test/doctor.*.test.mjs` exit 0 (O11).

## Impact

- `packages/pi-core/src/config/load.ts` is read by `routing/dispatch.ts`,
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

## Non-goals

- Reproducing the montra-hr stack itself: the field session is not in this
  repository, so the change targets the declared expected behaviour and the
  issue's reproduction steps, never an unobserved stack (PE-007).
- Declaring `batchScheduler.surfaces` in `.pi/agentic-workflow` (the triage's
  recorded follow-up): a project-config decision, not this fix.
- Global-scope coverage in the doctor's `config-files` row: the row reads the
  project's `.pi/` by design (`#600`); the loader's session-start notice covers
  both scopes, which is where S1 asks for it.

## Future cost

- A new config writer must route through `store.mjs`'s writer (crate) or
  `settings/store.ts` (pi package) to inherit the render check; a third writer
  that bypasses both re-opens S3. Binds: any future config-writing unit.
- A new `LoadedConfig` consumer that renders `problems` itself must call
  `describeConfigProblem` instead of re-spelling the line. Binds: pi-package
  units that add a config surface.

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

## Issue

`#915` — `ISSUE: malformed pi-agentic-workflow.json aborts sessions at triage time — no fail-fast config validation`, label `bug`, state OPEN. Triaged `fix-now` by the owner on 2026-12-10 (issue comment): a malformed config file aborting sessions with an untyped mid-skill exception is a fail-closed violation of the workflow's API posture. The PR closes it via `Closes #915`.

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
