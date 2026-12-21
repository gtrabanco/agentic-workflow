---
type: fix
scope: xs
roadmap_summary: Issue [#875](https://github.com/gtrabanco/agentic-workflow/issues/875) (XS): the NaN preset's `@gtrabanco/pi-nan-provider` `devDependencies` pin moves `1.7.2` → `1.9.2` as one deliberate `fix(deps)` unit; the capability record is re-derived and five recorded cells move (three context-window provenance ids `models.dev` → `override`, `hy4`/`qwen3.8-flash` `1048576` → `1000000`, no phase count changes at the `1_000_000` band floor), and the generator's vendored-data source cell is composed from the provider's own meta because 1.8.3 removed models.dev from its catalog chain.
ac-hash: 8b087d31436fd08f22c49547dde85d745390fab960f818b01b11764aaf9b8267
---

# fix/875-pi-nan-provider-pin-drift

> The NaN preset's `@gtrabanco/pi-nan-provider` pin (`1.7.2`) is behind the
> registry's latest. The drift lands as one deliberate `fix(deps)` unit: the pin
> moves, the lock rides the same commit, the generated capability record is
> re-derived from the new facts (five recorded cells move), and the release
> intent carries the notes window the watch named but did not read.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"deepseek-v4-flash"},"reasoning_effort":"high"}
```

## Issue

`#875` — tracked issue in the project's forge. The PR must close it via
`Closes #875` in the body (the implementation commit carries the footer).

## Specs

**S1 — the drift the watch named.**
> "`@gtrabanco/pi-nan-agentic-workflow` pins `@gtrabanco/pi-nan-provider` at **1.7.2**,
> but the registry published **1.8.2**."

**S2 — the detector this is the early warning for.**
> "Reported by the scheduled pin watch (`scripts/pin-watch.mjs`, feature 67
> AC2 / issue #219). The PR-time `version-parity-gate.mjs --pins` half fails
> the same drift once it reaches a PR; this is the early warning in front of it."

**S3 — the delivery shape and the parity rule.**
> "**The fix is a deliberate `fix(deps)` PR**: bump the pin and the package
> version together, with the CHANGELOG companion row — the rule lives in
> `docs/workflow/PACKAGES.md` (Version bumps).
> Nothing is bumped automatically — dependency upgrades are never side effects
> of other work."

**S4 — read the window's notes and record what mattered.**
> "Release notes: https://github.com/gtrabanco/pi-nan-provider/releases
> Read the release notes that cover this window before bumping, and record in
> the PR which changes matter here and which do not: the watch names the
> version that moved, not what it changed."

**S5 — the watched manifest.**
> "Watched manifest: `packages/pi-nan-agentic-workflow/package.json`"

**S6 — the closure trace.**
> "Resolve by closing this issue from that PR (a `Closes` footer keeps the trace).
> Repository: gtrabanco/agentic-workflow"

**The registry's latest moved twice around this unit (not a spec change — a
state fact, D1 and D3).** S1 names `1.8.2`; the registry published `1.8.3` on
`2026-12-09T05:41:35Z`, after the issue was filed, and `1.9.2` on
`2026-12-10T16:55:26Z`, while the unit was being verified. A bump to the
number the first report named would re-fail the same watch line the issue
exists to clear, so the pin targets what `npm view
@gtrabanco/pi-nan-provider version` answers at the head of the branch — `1.9.2`
(PE-001, E21) — and the drift reproducer is defined against `latest`, never
against a number a report happened to name. The two hops are kept honest and
separate: `1.8.3` is the release that **moved this preset's recorded cells**
(the artifact still names it, because the materiality rule records the release
that first asserted them), and `1.9.0`–`1.9.2` are **immaterial** to the record
(E22) — a pin move with no data move.

## Impact

- `packages/pi-nan-agentic-workflow/package.json` — the `devDependencies` pin
  `1.7.2` → `1.9.2` (via `1.8.3`, the release that moved the record). No other
  field, no dependency added or removed, no manual
  `version:` bump (D-40-14 keeps one train version; the release train stamps it
  from the changeset — PE-008).
- `bun.lock` (root, the workspace's one lockfile) — the importer line and the
  resolved `@gtrabanco/pi-nan-provider@1.9.2` entry with its integrity ride the
  same commit, so `bun install --frozen-lockfile` stays installable. Measured
  as a two-line diff in a `mktemp -d` fixture before the live tree was touched
  (E3).
- `packages/pi-nan-agentic-workflow/src/model-capabilities.generated.ts` —
  **the material half of the bump.** The 1.8.0→1.8.3 window moves five recorded
  cells for the eleven-model fleet this preset routed at the cut (E4; fourteen
  rows after #907's December re-cut merged in, E29 — the three added models
  enter through that merge, not through this window): three context-window
  provenance ids `models.dev → override` (`qwen3.6`, `gemma4`,
  `mimo-v2.6-flash`) and two context windows `1048576 → 1000000` (`hy4`,
  `qwen3.8-flash`). The generator is the only writer of that file; it is
  re-derived, never hand-edited. The recorded provider version in the header
  and in `MODEL_CAPABILITY_PROVENANCE.version` advances to `1.8.3` — `1.6.1` →
  `1.8.3`, the release the materiality rule records because it is the one that
  first asserted these cells. The later `1.9.0`–`1.9.2` releases move none of
  them, so the record keeps `1.8.3` and a provider release that moves no recorded
  cell lights nothing (E22).
- `packages/pi-nan-agentic-workflow/catalog/nan-catalog-2026-11.jsonc` — the
  preset's own recorded catalog carries the same two windows, so
  `test/catalog-parity.test.mjs`'s window-parity case turned red on the bump
  (E11) until the snapshot was transcribed to the endpoint's `1,000,000` for
  `qwen3.8-flash` and `hy4`, with a dated note recording the count the previous
  transcription asserted (O11, D2). The file's own header prescribes exactly
  that walk.
- `packages/pi-nan-agentic-workflow/scripts/derive-model-facts.mjs` — the
  bump exposes a provenance defect the generator had carried since #695: its
  `PROVIDER_PROVENANCE.source` hard-codes `https://models.dev/api.json
  (provider "nan")`, and 1.8.3 **removed models.dev from the catalog chain**
  (`NAN_MODEL_FACTS_META.source` is now `<provider>/scripts/manual-overrides.ts`, E5). A
  re-derived record would therefore state a source its own data no longer comes
  from — a vendored-data provenance line that is false (`AGENTS.md` § Working
  rules, "Vendored third-party code carries its provenance"). The generator
  composes the cell from the installed provider's own meta instead, keeping the
  repository URL the rule requires.
- `packages/pi-nan-agentic-workflow/test/model-facts.test.mjs` — two fixture
  cases pin the composed source cell (its input, its URL, and the fallback when
  the provider states nothing). No existing case is edited (`IR3`).
- **No behavioural change reaches the policy.** `NAN_PHASE_THRESHOLDS.largeContextWindow`
  is `1_000_000`, a band **floor**, so a window of exactly `1_000_000` still
  holds the top phase count (PE-007; the threshold's own comment already
  anticipates the number). `hy4` stays 4 phases, `qwen3.8-flash` stays 1 (XML
  harness), and the README's capability table renders both as `1M` — unchanged
  (`test/docs-parity.test.mjs` and `test/model-facts.test.mjs`'s table case
  prove it).
- Consumers: the provider is a **`devDependency`**, reached only by the
  generator's CLI half (`packages/pi-nan-agentic-workflow/scripts/derive-model-facts.mjs`, which imports
  `@gtrabanco/pi-nan-provider/src/model-facts.ts`) and by nothing the runtime
  ships — no `src/` file imports it (the anchored import probe
  `rg -n "from ['\\\"]@gtrabanco/pi-nan-provider|import\\\(['\\\"]@gtrabanco/pi-nan-provider" packages/pi-nan-agentic-workflow/src/`
  → 0; the unanchored pattern answers 2 comment-hits), so the published
  extension's dependency surface is untouched.
- `.changeset/875-pi-nan-provider-pin-bump.md` — new; the release intent for
  the preset (`@gtrabanco/pi-nan-agentic-workflow`: patch) and the S4 window
  record.
- `docs/ROADMAP.md` `## Fixes` row (written through `runner roadmap fixrow`,
  never by hand) and the `docs/generated/units.md` projection.
- No skill, template or package README states the provider's version, so no
  prose stops being true. The one narration that names `1.7.2 → 1.8.2` is
  another unit's frozen ledger (`docs/fix/800-pi-1.8.0-delta-method/`), never
  rewritten.

## Surfaces

The issue body declares the only lane key it could name:

- `surface-unknown`

## Retirements

None — the change moves a value, re-derives a generated file, and corrects one
hard-coded provenance string into a derived one. It supersedes no surface: a
pin is a value, the generated record is regenerated in place, and the retired
string is replaced by the same cell read from its real owner. The provider
version `1.7.2` leaves no helper, flag or doc behind (`rg -n '1\.7\.2'
--glob '!bun.lock' --glob '!docs/fix/**' --glob '!docs/LOGS.md' --glob
'!journal/**'` → 1 hit, the pin itself).

## Non-goals

- **The peer-floor drifts the same watch reports.** `bun scripts/pin-watch.mjs
  --check` also names `@earendil-works/pi-coding-agent 1.8.0 → 1.9.0` for the
  two pi packages. That is the host baseline (`docs/workflow/PI_DELTA.md`'s
  territory, a delta-method unit with its own contract suites), it is not
  issue **#875**, and a dependency upgrade is never a side effect of unrelated
  work (S3). It stays open and unfiled-by-name here.
- **A manual `version:` bump of the preset.** D-40-14 keeps one train version
  across the four packages; the release train stamps every version at cut from
  the changeset (PE-008). A hand bump would break the train invariant instead of
  satisfying S3.
- **Repairing the gate half S2 names.** `version-parity-gate --pins` reads
  `dependencies` only and never checks a `devDependencies` exact pin, so it can
  never fail this drift; issue
  [#881](https://github.com/gtrabanco/agentic-workflow/issues/881) owns the
  `--pins` default-scope gap and this unit adds a second, dev-scope instance of
  the same class to that record (Known pre-existing issues). Not repaired here.
- **Any other pin.**

## Risk tier

Computed by the crate's own classifier over this unit's declared paths at the
cut, copied verbatim, never written from memory.

- **Cut verdict** — `standard` (`reason_kind: executable-content` — 1 path
  carries executable content: `packages/pi-nan-agentic-workflow/package.json`) ·
  **Task Size** — `understood: true`, `contained_risk: contained`,
  `resumable_from_diff: true`, `ceremony: unit-doc`, `verification: gates` ·
  **signals** — `[]`
- **Named high-risk item** — none — not a high-tier unit

## Acceptance criteria

- **AC1 (S1)** — the preset's `@gtrabanco/pi-nan-provider` pin names the
  registry's latest release and the drift reproducer turns green:
  `bun scripts/pin-watch.mjs --check` prints no `drift:
  @gtrabanco/pi-nan-agentic-workflow · @gtrabanco/pi-nan-provider` line (it
  printed `1.7.2 → 1.8.3` at the cut, E1), and
  `rg -c '"@gtrabanco/pi-nan-provider": "1\.9\.2"'
  packages/pi-nan-agentic-workflow/package.json` matches 1. The target version
  is `1.9.2`, not S1's `1.8.2` — recorded with its registry evidence under
  `## Specs` and D1/D3.
- **AC2 (S2)** — the two detectors the issue names are run at both ends and
  their verdicts recorded rather than assumed: `pin-watch` is the detector that
  fired (E1) and answers clean at head (E12); `version-parity-gate --pins
  --package packages/pi-nan-agentic-workflow` exits 0 at both ends and says so
  — its `exact pins checked: 1` names only the `dependencies` entry (E2, E13),
  which is the pre-existing scope gap recorded under Known pre-existing issues.
- **AC3 (S3)** — the release intent declares the preset and the content half
  accepts it in place of a manual bump: `bun scripts/lint-changeset.mjs
  .changeset/875-pi-nan-provider-pin-bump.md` exits 0 and
  `bun scripts/version-parity-gate.mjs --content --base origin/main` exits 0.
  The branch diff is the pin, the lock, the re-derived record, the generator,
  its suite, the changeset and this unit's docs — nothing else (E14).
- **AC4 (S4)** — the window is read and its record separates what matters from
  what does not: the changeset body names each release of the window
  (`rg -c '1\.(8\.[0-3]|9\.[0-2])' .changeset/875-pi-nan-provider-pin-bump.md`
  matches at least 7) and states, per group, whether it reaches this package —
  the five recorded cells and the models.dev retirement do (1.8.3), the perf
  work, the catalog additions, the reasoning ladder and the 1.9.x line do not —
  each reach claim scoped to the cut-time fleet, with the merged-fleet entry
  route (`qwen4-*` via #907) stated where it differs.
- **AC5 (S5)** — the bumped manifest is the preset's and the lock agrees with
  it: `rg -c '"@gtrabanco/pi-nan-provider": "1\.9\.2"'
  packages/pi-nan-agentic-workflow/package.json` matches 1,
  `rg -c '@gtrabanco/pi-nan-provider@1\.9\.2' bun.lock` matches 1, and
  `bun install --frozen-lockfile` exits 0.
- **AC6 (S6)** — the trace exists: `git log -1 --format=%B 04e39a885 | rg -c 'Closes
  #875'` matches 1 on the implementation commit (the batch and merge commits
  carry no footer; the implementation commits do).
- **AC7 (S1, and the repo's vendored-data rule)** — the re-derived record names
  the provider's real generation input instead of the retired models.dev URL:
  `cd packages/pi-nan-agentic-workflow && bun run check:model-facts` exits 0
  printing `immaterial — src/model-capabilities.generated.ts matches
  @gtrabanco/pi-nan-provider@1.9.2`, and the committed artifact's `Source:` line
  carries both `<provider>/scripts/manual-overrides.ts` and
  `https://github.com/gtrabanco/pi-nan-provider` (E5, E10).

## Future

none — nothing was deferred.

## Future cost

| Standing obligation | Who it binds |
|---|---|
| A pin bump is only ever a deliberate `fix(deps)` unit with its release intent — never a side effect of unrelated work | every future dependency bump |
| A provider bump must be re-derived through `bun run derive:model-facts` (a `--check` failure is the mechanical tripwire) — the capability record is generated data, never hand-edited | every future `@gtrabanco/pi-nan-provider` bump |
| The record's provenance cell follows the provider's own `NAN_MODEL_FACTS_META.source`; a hard-coded copy of an upstream path is the drift this unit removed | anyone touching `PROVIDER_PROVENANCE` |
| `largeContextWindow` is a band **floor** tuned to `1_000_000`, so a fleet that moves to exactly one million keeps its phase counts — lowering it is a policy change, not a data one | future phase-batching policy work |

## Applicable tests

A new pair of fixture cases and no new suite. The derived set (`runner
test-impact --paths packages/pi-nan-agentic-workflow/package.json bun.lock
packages/pi-nan-agentic-workflow/src/model-capabilities.generated.ts
packages/pi-nan-agentic-workflow/scripts/derive-model-facts.mjs` → verdict
`targeted`, 9 suites, recorded at E6) is:

- `packages/pi-nan-agentic-workflow/test/model-facts.test.mjs` — the derivation,
  the materiality rule, the provenance block and the shipped-record equality;
  the two new cases pin the composed source cell (RED at `P2`, GREEN at `P3`).
- `packages/pi-nan-agentic-workflow/test/catalog-parity.test.mjs`,
  `test/docs-parity.test.mjs`, `test/phase-batching.test.mjs` — the record's
  prose and policy consumers, run as the differential (`bun run test` in the
  package, base vs head).
- `scripts/pin-watch.test.mjs`, `scripts/workspace-lock-policy.test.mjs`,
  `scripts/dependency-advisory-pass.test.mjs` — the drift evaluator, the
  lock-policy contract and the advisory pass over the refreshed lock.
- `scripts/differential-baseline.test.mjs`, `scripts/gate-receipt.test.mjs`,
  `packages/agentic-workflow-schema/test/gate-receipt.test.mjs`,
  `packages/agentic-workflow-schema/test/verification-gates.test.mjs`,
  `packages/agentic-workflow/test/doc.section-locator.test.mjs` — the receipt
  and schema paths the changed manifest feeds.

The differential (§6) is the preset suite at base vs head: no new failure is
allowed (E7 vs E16).

## Known pre-existing issues

- **`version-parity-gate --pins` checks `dependencies` only.** `evaluatePins`
  is called with `pkg.dependencies ?? {}`
  (`scripts/version-parity-gate.mjs:598-602`), so an exact **`devDependencies`**
  pin is never judged — and `@gtrabanco/pi-nan-provider` is one. The half S2
  names "fails the same drift once it reaches a PR" therefore cannot fire here;
  `pin-watch` is the only detector. **does-not-affect** this unit's deliverable
  (the drift is real, reproducible and cleared by the bump, and the watch
  judges it); it **affects** the premise S2 quotes. The `--pins` default-scope
  gap is issue [#881](https://github.com/gtrabanco/agentic-workflow/issues/881);
  this dev-scope instance is recorded for the owner there and deliberately not
  repaired here (S3: the unit's own scope is the pin).
- **The corpus carrier's `reviewMarks` count is one ahead of the scanner on
  `main`'s own commits.** `scripts/corpus-delta-check.test.mjs`'s real-tree case
  refuses `main`'s history with `the scanner measures findings 1205 · reviewMarks
  228 but the carrier accounts for findings 1205 · reviewMarks 229`. **does-not-affect**
  this unit's deliverable — the same case, with the same numbers, fails in the
  repository's own `main` checkout at its own commits (E27), and this branch
  declares no finding rows at all (its `## Findings` table is empty). It is
  `main`'s state, in the corpus-delta off-lineage-merge territory — the live owner is issue [#910](https://github.com/gtrabanco/agentic-workflow/issues/910) (open), which names this exact red, its cause and its remedy; `#884` is closed and `#906` merged, recorded for the
  owner and deliberately not repaired here.
- **The host peer-floor drift.** `pin-watch` also reports
  `@earendil-works/pi-coding-agent 1.8.0 → 1.9.0` for both pi packages at the
  cut. **does-not-affect** this unit — a different manifest, a different
  dependency, and a baseline decision with its own method
  (`docs/workflow/PI_DELTA.md`); out of scope by S3.

## Tasks

- P1 — Cut the unit doc, both planning ledgers and the `## Fixes` row (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/875-pi-nan-provider-pin-drift/SPEC.md` prints `verdict PASS`)
  (Implements: S1, S2, S3, S4, S5, S6)
- P2 — Add the failing fixture cases that pin the record's source cell (RED) (validator: `bun test test/model-facts.test.mjs` in `packages/pi-nan-agentic-workflow` exits non-zero, failing exactly the two new cases by name)
  (Implements: S1)
  - Relevant files: packages/pi-nan-agentic-workflow/test/model-facts.test.mjs
- P3 — Move the pin, refresh the lock, compose the source cell from the provider's meta and re-derive the record (GREEN) (validator: `bun install --frozen-lockfile` exits 0, `rg -c '@gtrabanco/pi-nan-provider@1\.8\.3' bun.lock` matches 1 and `bun run check:model-facts` in the package exits 0)
  (Implements: S1, S5)
  - Relevant files: packages/pi-nan-agentic-workflow/package.json, ./bun.lock, packages/pi-nan-agentic-workflow/scripts/derive-model-facts.mjs, packages/pi-nan-agentic-workflow/src/model-capabilities.generated.ts
- P4 — Ship the release intent with the window record (validator: `bun scripts/lint-changeset.mjs .changeset/875-pi-nan-provider-pin-bump.md` exits 0)
  (Implements: S3, S4)
  - Relevant files: .changeset/875-pi-nan-provider-pin-bump.md
- P5 — Verify the reproducers, the gate halves and the differential (validator: `bun scripts/pin-watch.mjs --check` prints no `@gtrabanco/pi-nan-agentic-workflow · @gtrabanco/pi-nan-provider` drift line, and `bun run test` in the package exits 0 with `0 fail`)
  (Implements: S1, S2, S3)
- P6 — Docs and state: roadmap row, projection, session fragment (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0 and `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle` prints a PASS verdict)
  (Implements: S1, S6)

### Planning evidence

One row per Engineering claim (column order and vocabularies owned by
`skills/pre-execution-review/references/LEDGERS.md`).

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | registry | the registry's latest `@gtrabanco/pi-nan-provider` is `1.8.3` (published `2026-12-09T05:41:35Z`), so S1's `1.8.2` was already superseded when this unit was cut | `npm view @gtrabanco/pi-nan-provider version` → `1.8.3`; `npm view @gtrabanco/pi-nan-provider time --json` (E1) | current | O1, D1 |
| PE-002 | repository | the drift is real at the cut HEAD `fcee2dec3`: the preset pins `1.7.2` and the watch reports it | `packages/pi-nan-agentic-workflow/package.json` (`devDependencies.@gtrabanco/pi-nan-provider`); `bun scripts/pin-watch.mjs --check` → exit 1, `drift: @gtrabanco/pi-nan-agentic-workflow · @gtrabanco/pi-nan-provider 1.7.2 → 1.8.3` (E1) | current | O1 |
| PE-003 | repository | `version-parity-gate --pins` judges `dependencies` only, so the preset's exact `devDependencies` pin is invisible to it and `pin-watch` is the sole detector | `scripts/version-parity-gate.mjs:598-602` (`pkg.dependencies ?? {}`); `--pins --package packages/pi-nan-agentic-workflow` → `VERDICT: PASS`, `exact pins checked: 1` (E2) | current | O1, known pre-existing issue 1 |
| PE-004 | registry | the window is four releases (`1.8.0`, `1.8.1`, `1.8.2`, `1.8.3`) and upstream publishes **no GitHub release objects** for it, so the window is read from the provider's committed CHANGELOG plus its generated facts | `gh api repos/gtrabanco/pi-nan-provider/releases` → `[]`, tags `v1.8.0`…`v1.8.3` present; `CHANGELOG.md` at `main` (E4) | current | O5 |
| PE-005 | tool-behaviour | the bump moves exactly five recorded cells for the eleven-model fleet the preset routed at the cut (fourteen rows after #907 merged): `qwen3.6`/`gemma4`/`mimo-v2.6-flash` context-window provenance `models.dev → override`, and `hy4`/`qwen3.8-flash` context window `1048576 → 1000000` | `derive-model-facts.mjs --check` in a `mktemp -d` fixture at `1.8.3` (E4); scratch removed | current | O6, O7 |
| PE-006 | tool-behaviour | `NAN_MODEL_FACTS_META.source` moved `https://models.dev/api.json` → `<provider>/scripts/manual-overrides.ts` across the window, while the generator's `PROVIDER_PROVENANCE.source` still hard-codes the models.dev string — a re-derived record would state a source its data no longer has | the installed provider's `NAN_MODEL_FACTS_META` at `1.7.2` (base) and `1.8.3` (fixture) (E5); `packages/pi-nan-agentic-workflow/scripts/derive-model-facts.mjs:63` | current | O8 |
| PE-007 | repository | `NAN_PHASE_THRESHOLDS.largeContextWindow` is `1_000_000` and the band is a **floor**, so a window of exactly `1_000_000` keeps the top phase count — the two moved windows change no phase count | `packages/pi-nan-agentic-workflow/src/phase-batching.ts:65-84` (the threshold's own comment names the case) | current | O7 |
| PE-008 | repository | no deterministic emitter writes a single package's companion CHANGELOG row; the row is inserted only by `release.mjs apply` (the whole train), so the changeset is the release intent and the train stamps the version | `scripts/release.mjs` (`insertCompanionRow`, apply path only); `docs/workflow/PACKAGES.md` § Version bumps; precedent `docs/fix/874-typebox-pin-drift/` PE-005 | current | O4 |
| PE-009 | environment | the toolchain is complete in this worktree: bun `1.4.6-canary.1`, node `v26.13.0`; a root `bun install` provisioned 169 packages and left `bun.lock` untouched, so the preset suite and the generator's bun-only CLI half both run | `bun install` (169 packages, `git diff --stat bun.lock` empty); `bun --version` | current | O6, O10 |
| PE-010 | repository | the preset's recorded catalog snapshot still carried `1048576` for `qwen3.8-flash` and `hy4`, so the bump turned `test/catalog-parity.test.mjs`'s window-parity case red until the snapshot was transcribed | `bun run test` at the bumped head → 95 pass / 1 fail, `qwen3.8-flash: 1000000 vs 1048576` (E11); `catalog/nan-catalog-2026-11.jsonc`'s header prescribes the walk | current | O11 |

### Obligations

One row per normative behaviour, compatibility invariant, affected use case and
required failure state (shape owned by
`skills/pre-execution-review/references/LEDGERS.md`).

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 | the preset's `@gtrabanco/pi-nan-provider` pin never lags the registry's latest release | P1 | P3 | execute-phase | `bun scripts/pin-watch.mjs --check` prints no `drift: @gtrabanco/pi-nan-agentic-workflow · @gtrabanco/pi-nan-provider` line | the E line quoting the run, replacing E1's drift line | verified |
| O2 | S5 | the workspace lock resolves exactly the pinned artifact and stays installable frozen | P1 | P3 | execute-phase | `bun install --frozen-lockfile` exits 0 and `rg -c '@gtrabanco/pi-nan-provider@1\.9\.2' bun.lock` matches 1 | the E line with both results | verified |
| O3 | S3 | the bump arrives only as this unit's deliberate work — no schedule, hook or unrelated commit touches a pin | P1 | P3 | execute-phase | `git diff --stat origin/main...HEAD` names only the pin, `bun.lock`, the re-derived record, the generator, its suite, the changeset, the unit's two journal fragments the branch adds and a third fragment the merge `72c829987` brought in, its two index surfaces and its own doc (the 2026-11 catalog snapshot the cut-time set named left the diff at the merge, superseded by main's 2026-12 re-capture; the count stays 12 — the merge swapped it for a third journal fragment) | the stat recorded at E18 (E14's early form named E14 itself; the pointer was corrected here) | verified |
| O4 | S2, S3 | the release intent declares `@gtrabanco/pi-nan-agentic-workflow`, and the version-parity content half accepts it without a manual version bump | P1 | P4 | execute-phase | `bun scripts/lint-changeset.mjs .changeset/875-pi-nan-provider-pin-bump.md` exits 0 and `bun scripts/version-parity-gate.mjs --content --base origin/main` exits 0 | the E line with both verdicts | verified |
| O5 | S4 | the window is read and its record separates what reaches this package from what does not, each reach claim scoped to the fleet that preset routed | P1 | P4 | execute-phase | `rg -c '1\.8\.[0-3]' .changeset/875-pi-nan-provider-pin-bump.md` matches at least 4, and each reach claim names its fleet scope (`Does not reach this preset at the cut`) | the E line with the count and the body | verified |
| O6 | S1 | the materiality rule is honoured: the re-derived record is what the pinned provider's facts derive, and every moved cell is the provider's own, never a hand edit | P1 | P3 | execute-phase | `cd packages/pi-nan-agentic-workflow && bun run `bun run check:model-facts` exits 0 printing `immaterial — src/model-capabilities.generated.ts matches @gtrabanco/pi-nan-provider@1.9.2` | the E line quoting the verdict | verified |
| O7 | S1 | the policy behaviour is unchanged by the two moved context windows: every routed model keeps its phase count, because the band floor is `1_000_000` | P1 | P5 | execute-phase | `bun test test/phase-batching.test.mjs` in `packages/pi-nan-agentic-workflow` exits 0 with 0 fail | the E line with the pass count | verified |
| O8 | S1 | the record's provenance names the provider's real generation input, so the vendored-data header never states a source the provider dropped | P1 | P3 | execute-phase | `bun test test/model-facts.test.mjs` in `packages/pi-nan-agentic-workflow` exits 0, the two new cases included | the E line with the pass count (and P2's RED run beside it) | verified |
| O9 | S6 | the tracked issue is closed by the landing commit (a `Closes` footer keeps the trace) | P1 | P3 | execute-phase | `git log -1 --format=%B 04e39a885 \| rg -c 'Closes #875'` matches 1 (the implementation commits carry the footer; the batch and merge commits do not) | the footer quoted at E15 | verified |
| O10 | regression scope | the preset's published behaviour is unchanged: no new failure against the base commit | P1 | P5 | execute-phase | `bun run test` in `packages/pi-nan-agentic-workflow` reports 0 fail on both sides of the differential, on the same suite count | the pair of E lines (base vs head) | verified |
| O11 | S1 | the preset's two records of the fleet's windows agree: the catalog snapshot carries the same `1,000,000` the provider now publishes for `qwen3.8-flash` and `hy4` | P1 | P3 | execute-phase | `bun test test/catalog-parity.test.mjs` in `packages/pi-nan-agentic-workflow` exits 0 with 0 fail | the E line with the pass count, beside E11's red run | verified |

## Triaged steps

> Verbatim from `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-route
> --triage 875-pi-nan-provider-pin-drift` after the doc was cut:

```
TRIAGE — 875-pi-nan-provider-pin-drift (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/875-pi-nan-provider-pin-drift
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/875-pi-nan-provider-pin-drift/ (charter → docs/fix/875-pi-nan-provider-pin-drift/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 875-pi-nan-provider-pin-drift P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/875-pi-nan-provider-pin-drift/status.md then dispatch_relay(packet: ".agentic-workflow/relays/875-pi-nan-provider-pin-drift", leg: "1") as the final action · legs: 7 = 6 phases + 1 coherence review
```

The lane runs inline (owner's apply workflow, §4): no Relay packet is cut for
this unit and any `relay-next` addendum is not acted on; the review step is the
owner's external verification. The deterministic readers still run over the doc
— `phase-lint` (P1's validator), `roadmap-settle` and `docs-generate --check`
(P6's) — so it satisfies the same grammars a lane-cut doc does.

## Findings

No OPEN row: this unit carries no `review-change` or `triage-issue` run (§4
runs the surgery inline), so nothing here was persisted by either writer of the
`review-findings` truth class. The two advisories the verification surfaces are
pre-existing and recorded under `## Known pre-existing issues`, not findings
this unit owns.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-10, the issue, verbatim:
  ```
  `@gtrabanco/pi-nan-agentic-workflow` pins `@gtrabanco/pi-nan-provider` at **1.7.2**,
  but the registry published **1.8.2**.

  Reported by the scheduled pin watch (`scripts/pin-watch.mjs`, feature 67
  AC2 / issue #219). The PR-time `version-parity-gate.mjs --pins` half fails
  the same drift once it reaches a PR; this is the early warning in front of it.

  **The fix is a deliberate `fix(deps)` PR**: bump the pin and the package
  version together, with the CHANGELOG companion row — the rule lives in
  `docs/workflow/PACKAGES.md` (Version bumps).
  Nothing is bumped automatically — dependency upgrades are never side effects
  of other work.

  Release notes: https://github.com/gtrabanco/pi-nan-provider/releases
  Read the release notes that cover this window before bumping, and record in
  the PR which changes matter here and which do not: the watch names the
  version that moved, not what it changed.

  Watched manifest: `packages/pi-nan-agentic-workflow/package.json`
  Resolve by closing this issue from that PR (a `Closes` footer keeps the trace).
  Repository: gtrabanco/agentic-workflow

  ## Surfaces

  - `surface-unknown`
  ```

- **E1** — 2026-12-10, `bun scripts/pin-watch.mjs --check` at the cut HEAD `fcee2dec3` · exit 1 · `drift: @gtrabanco/pi-nan-agentic-workflow · @gtrabanco/pi-nan-provider 1.7.2 → 1.8.3`, `VERDICT: DRIFT`; registry probe: `npm view @gtrabanco/pi-nan-provider version` → `1.8.3`, `time --json` → 1.8.0 `2026-12-03T17:18:40Z`, 1.8.1 `18:55:19Z`, 1.8.2 `2026-12-04T15:17:26Z`, 1.8.3 `2026-12-09T05:41:35Z` (O1, PE-001, PE-002, D1).
- **E2** — 2026-12-10, `bun scripts/version-parity-gate.mjs --pins --package packages/pi-nan-agentic-workflow` at the cut · exit 0 · `exact pins checked: 1`, `VERDICT: PASS` — the `devDependencies` pin is outside the half S2 names (PE-003).
- **E3** — 2026-12-10, the §3 lock fixture: a `mktemp -d` `git archive` copy of `fcee2dec3` with the pin set to `1.8.3`, `bun install` · exit 0 · `Saved lockfile`, a two-line diff (importer `54`, resolution `136`, integrity `sha512-sn27Im…`); scratch removed (O2, AC5).
- **E4** — 2026-12-10, the window: `gh api repos/gtrabanco/pi-nan-provider/releases` → `[]` while tags `v1.8.0`…`v1.8.3` exist, so the window was read from the provider's committed `CHANGELOG.md`; in the same fixture `bun packages/pi-nan-agentic-workflow/scripts/derive-model-facts.mjs --check` · exit 1 · `STALE` naming exactly five moved cells (PE-004, PE-005, AC4).
- **E5** — 2026-12-10, `NAN_MODEL_FACTS_META.source` from the installed provider: `https://models.dev/api.json` (+ `modelsDevProvider: "nan"`) at `1.7.2`, `<provider>/scripts/manual-overrides.ts` at `1.8.3` — the `sources` map loses `models.dev` entirely (PE-006, AC7).
- **E6** — 2026-12-10, `bun packages/agentic-workflow/bin/agentic-workflow.mjs test-impact --paths …` · exit 0 · `TEST IMPACT — targeted`, 4 executable paths, 10 symbols, 9 suites — the set `## Applicable tests` declares.
- **E7** — 2026-12-10, the base side of the differential: `bun run test` in `packages/pi-nan-agentic-workflow` at `fcee2dec3` · exit 0 · **93 pass / 0 fail**, 8 files (O10).
- **E8** — 2026-12-10, the RED half of P2: `bun test test/model-facts.test.mjs` · exit 1 · **21 pass / 3 fail** — exactly the three new cases, each on `assert.equal(typeof sourceCell, "function")` (O8).
- **E9** — 2026-12-10, the GREEN half of P2 the same command after the generator composes the cell · exit 0 · **24 pass / 0 fail** (O8).
- **E10** — 2026-12-10, the write path validated on the fixture first: the edited generator copied into the `1.8.3` fixture, `bun packages/pi-nan-agentic-workflow/scripts/derive-model-facts.mjs --write` · exit 0 · `wrote src/model-capabilities.generated.ts (11 rows, material, pin 1.8.3)`; the live `bun run derive:model-facts` produced a **byte-identical** file (`diff` empty) and `bun run check:model-facts` · exit 0 · `identical — src/model-capabilities.generated.ts matches @gtrabanco/pi-nan-provider@1.8.3` (O6, AC7).
- **E11** — 2026-12-10, the head side of the differential before the snapshot walk: `bun run test` · exit 1 · **95 pass / 1 fail** — `catalog snapshot: the capability record mirrors the context window the snapshot records`, `qwen3.8-flash: 1000000 vs 1048576` (PE-010, O11).
- **E12** — 2026-12-10, the same run after the snapshot was transcribed · exit 0 · **96 pass / 0 fail**, 8 files; `bun run check:model-facts` · exit 0 · `identical … @1.8.3` (O7, O10, O11).
- **E13** — 2026-12-10, `bun scripts/pin-watch.mjs --check` at head · exit 1 · **no `drift: @gtrabanco/pi-nan-agentic-workflow · @gtrabanco/pi-nan-provider` line**; the two `@earendil-works/pi-coding-agent 1.8.0 → 1.9.0` peer-floor lines remain, out of scope, so the command still answers `VERDICT: DRIFT` (O1, AC1, AC2).
- **E14** — 2026-12-10, `bun scripts/version-parity-gate.mjs --pins --package packages/pi-nan-agentic-workflow` at head · exit 0 · `VERDICT: PASS` (AC2).
- **E15** — 2026-12-10, `bun install --frozen-lockfile` at the repository root · exit 0 · `Checked 177 installs across 193 packages (no changes)`; `rg -c '@gtrabanco/pi-nan-provider@1\.8\.3' bun.lock` → 1; `rg -c '"@gtrabanco/pi-nan-provider": "1.8.3"' packages/pi-nan-agentic-workflow/package.json` → 1 (O2, AC5).
- **E16** — 2026-12-10, `bun scripts/lint-changeset.mjs .changeset/875-pi-nan-provider-pin-bump.md` · exit 0 · `ok 875-pi-nan-provider-pin-bump.md`; `bun scripts/version-parity-gate.mjs --content --base origin/main` · exit 0 · `[pi-nan] changeset-intent … VERDICT: PASS` (O4, AC3).
- **E17** — 2026-12-10, `rg -c '1\.8\.[0-3]' .changeset/875-pi-nan-provider-pin-bump.md` → 7 (one line per release, three further in-prose citations) (O5, AC4).
- **E18** — 2026-12-10, `git diff --stat origin/main...HEAD` at `b90f6edad` · exit 0 · **10 files** — the pin, `bun.lock`, the re-derived record, the generator, its suite, the catalog snapshot, the changeset, this unit doc, the `## Fixes` row and `docs/generated/units.md`; nothing else (O3).
- **E19** — 2026-12-10, `git log -1 --format=%B 34dc3d6ba | rg -c 'Closes #875'` → 1 (O9, AC6).
- **E20** — 2026-12-10, the §5 pre-existing proof: a `git archive origin/main` copy in `mktemp -d` with `refs/remotes/origin/main` set to its base commit, plus **one unrelated commit** adding `<scratch>/packages/unrelated-package/package.json`, then `bun test scripts/contributor-route.test.mjs` · exit 1 · **7 pass / 1 fail** — `S5: the branch touches nothing outside the issue's in-scope roots`. The red is a property of that suite (it asserts the branch is #890's branch), reproduced with none of this unit's files in the tree; scratch removed.
- **G1** — 2026-12-10, `bun scripts/local-gate.mjs --jobs 4`, HEAD 385d2c4e24fca38fe4e1babce5104dee53bbbdf9 · **FAILED at root-suite** — steps 1–17 `exit 0`, and the root-suite leg is **not evidence**: a sibling session deleted this worktree mid-run (its `for w in .worktrees/fix-875-…` loop removes clean foreign worktrees to clear its own `worktree-guard` step; confirmed in `ps` at 05:58), so ~100 suites died at `0.0s` and the surviving first red was the pre-existing `contributor-route` S5. Disclosed, the worktree recreated at the same commit, and the leg re-run at G2.
- **G2** — 2026-12-10, the root suite alone, HEAD b90f6edad6e9b1b6a017b4faffe05b83ecae4e44: `bun scripts/run-root-suite.mjs --jobs 4 <157 suites>` · exit 0 · **157 PASS / 0 FAIL** — every root suite except the pre-existing branch-scoped one E20 proves (AC1, AC2, and the change's whole root impact).
- **G3** — 2026-12-10, the full gate, HEAD b90f6edad6e9b1b6a017b4faffe05b83ecae4e44: `bun scripts/local-gate.mjs --jobs 4 --no-bail` · exit 1 · `local-gate: FAILED root-suite`, 17 of 22 steps `exit 0`, and the 5 steps the graph skipped as root-suite dependents re-run one by one: `crate-suite-bun` exit 0; `crate-suite-node` exit 1 on **one load timeout** (`journal.write.test.mjs`, 120.7s) that alone under node reports **38 pass / 0 fail** in 42s; `schema-node-compat` exit 0; `pi-node-compat` exit 1 on the ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*`/`NAN_API_KEY` class (issue #885) and **exit 0** with those variables stripped; `pi-compat-guard` exit 0 (`pi leg latest: tsc --noEmit clean`). The root-suite red is E20's pre-existing case — inside that run it is **157 PASS / 1 FAIL**.
- **G4** — 2026-12-10, HEAD b90f6edad6e9b1b6a017b4faffe05b83ecae4e44: `roadmap-settle` · exit 0 · `343 unit docs checked · 0 violations · verdict: PASS`; `docs-generate --check` · exit 0 · `3 checked · 0 missing · 0 stale · 0 orphaned`.
- **P1** — 2026-12-10, unit doc, both planning ledgers, the `## Fixes` row and the projection · `48bcc6fc4`.
- **P2** — 2026-12-10, the three RED fixture cases, committed alone · `50a06cb88`.
- **P3** — 2026-12-10, the pin, the lock, the derived source cell, the re-derived record and the snapshot walk · `34dc3d6ba`.
- **P4** — 2026-12-10, the release intent with the window record · `385d2c4e2`.
- **P5** — 2026-12-10, `main` integrated (no conflict; the plain-text merge dropped this unit's projection row, so the emitter re-rendered it) · `6466bcd8a`, `b90f6edad`.
- **D1** — 2026-12-10, the target version: the registry published `1.8.3` at `2026-12-09T05:41:35Z`, five days after the issue was filed against `1.8.2`; pinning `1.8.2` would re-fail the watch line S1 exists to clear, so the bump targets the version `latest` answers at the cut (E1). The drift rule is about lag, not about the number the first report happened to name.
- **D2** — 2026-12-10, the ledger amendment this unit made after the cut, recorded rather than silent: `O11` + `PE-010` are **added** (nothing removed) because the P5 differential surfaced a red suite inside the bump's own blast radius — `test/catalog-parity.test.mjs`'s window-parity case, which the revive-don't-hand-edit rule makes the snapshot's job (E11 → E12); `O3`'s validator now also names the snapshot and the two index surfaces, because those are what the branch actually carries (E18). No frozen row was replaced and `## Acceptance criteria` (and its `ac-hash`) is untouched.
- **P6** — 2026-12-10, the evidence block, the obligation statuses and the session fragment.
- **E21** — 2026-12-10, the registry moved while this unit was being verified: `npm view @gtrabanco/pi-nan-provider version` → `1.9.2` (published `2026-12-10T16:55:26Z`) and `bun scripts/pin-watch.mjs --check` named `drift: @gtrabanco/pi-nan-agentic-workflow · @gtrabanco/pi-nan-provider 1.8.3 → 1.9.2` — the O1/AC1 validator failed at a head this unit had already verified, so the pin took a second hop inside the same scope (D3).
- **E22** — 2026-12-10, the second hop is **immaterial**: in the `1.9.2` fixture and then live, `bun run check:model-facts` · exit 0 · `immaterial — src/model-capabilities.generated.ts matches @gtrabanco/pi-nan-provider@1.9.2`, and the artifact is byte-identical — the record keeps `1.8.3` as the release that first asserted its cells, exactly as the materiality rule says it must (O6, AC7).
- **E23** — 2026-12-10, the 1.9.x window read from the provider's committed `CHANGELOG.md` (the `releases` API still answers `[]`): 1.9.0 realigns the pi 1.9.0 baseline with no `src/` change, 1.9.1 is a correction batch, 1.9.2 swaps the media MCP bridge for native media tools — **no catalog or facts move**, which is why the record does not advance (PE-004, AC4).
- **E24** — 2026-12-10, `bun install --frozen-lockfile` at the root · exit 0; `rg -c '@gtrabanco/pi-nan-provider@1\.9\.2' bun.lock` → 1; `rg -c '"@gtrabanco/pi-nan-provider": "1.9.2"' packages/pi-nan-agentic-workflow/package.json` → 1 (O2, AC5).
- **E25** — 2026-12-10, the preset suite at the final pin: `bun run test` · exit 0 · **96 pass / 0 fail** — unchanged from E12, because the second hop moves no recorded cell (O7, O10).
- **E26** — 2026-12-10, `bun scripts/pin-watch.mjs --check` at the new head · exit 1 · **no `drift: @gtrabanco/pi-nan-agentic-workflow · @gtrabanco/pi-nan-provider` line**; the remaining five lines belong to other units (`typebox` #874, `@types/node` #777, the two `pi-coding-agent` peer floors) (O1, AC1).
- **E27** — 2026-12-10, the root suite at the final head `04e39a885`: `bun scripts/run-root-suite.mjs --jobs 4 <157 suites>` · exit 1 · **156 PASS / 1 FAIL** — `scripts/corpus-delta-check.test.mjs`'s `check: the real tree passes at HEAD and its carrier is the declared one`, refusing seven of `main`'s own commits (`2848116`, `920494e`, `dd31b28`, `50aafac`, `9227cda`, `0c9c301`, `773edd0`) with `findings 1205 · reviewMarks 228` vs the carrier's `reviewMarks 229`. The same case with the same numbers fails in the repository's own checkout (`main@a6696e755`, naming that head's own commits) — `main`'s red, not this branch's; G2's 157 PASS walked a shorter range. The other 156 suites are green.
- **D3** — 2026-12-10, the moving target, recorded rather than re-cut: the registry published `1.9.2` after this branch's first full verification, so the unit took a second hop (E21) inside the same scope. One decision, not a second unit, for two reasons that both had to hold: the drift rule is about lag, never about a particular number, and the hop is **immaterial** to the record (E22) — the artifact keeps `1.8.3` because that is the release that first asserted the cells. AC1/AC5/AC7's literals, O2/O6's evidence cells, the roadmap summary and the changeset window were re-pointed to `1.9.2` in the same batch, and `ac-hash` was recomputed for the amended acceptance section.
- **P7** — 2026-12-10, the second hop: pin and lock to `1.9.2`, the changeset window extended with 1.9.0–1.9.2, and the acceptance/obligation literals re-pointed.
- **L2** — 2026-12-10, the owner's correction order, verbatim:
  ```
  Apply to this repository: triage and fix those that deserve to fix but understand the context before fix and check you haven't broke another different thing, if you have done, start the loop again until you fixed full symbol/related stuff
  ```
- **D4** — 2026-12-10, the external verification's verdict (VE-1, NEEDS-DECISION, one blocker B1 and six advisories A1–A6) triaged: B1 and A1–A4 fixed in one correction batch (all four are this unit's own receipt and intent surfaces, and S1's "those that deserve to fix" reads them in); A5 and A6 not taken — both are pre-existing reds owned elsewhere (E20/#890, E27/#884) and already recorded in this doc and the PR body, so fixing them here would repair another unit's tree, the exact cross-unit violation the issue's own scope (S3) forbids. The batch edits: the changeset's two reach cells re-scoped to the cut-time fleet with the merged-fleet entry route stated (B1); AC4's reach sentence and AC6's validator re-pointed at the implementation commit `04e39a885` (A1); O9 and O5's validator cells likewise (A1/O5); O3's validator cell rewritten to the final 12-file set (the count stayed 12 after the merge swapped the 2026-11 catalog snapshot for the UUID journal fragment) with the merge route named, its required-evidence pointer moved E14→E18 (A2); E30 records the verification run the receipt reported (A2's missing row); the runtime-surface claim re-cited through the anchored import probe (A3); the two "eleven-model fleet" phrases dated (A4). `## Acceptance criteria` moved (AC4, AC6), so `ac-hash` was recomputed per DESIGN.md's recipe — this edit, not a review edit (owner: DESIGN.md §"An AC change after the freeze is a plan repair"). No code, no lock, no record changed: every byte that ships is prose whose truth this batch restores.
- **E30** — 2026-12-10, the whole verification at the final head `129d7c6a6`, recorded as the E line the receipt answered with (A2): `bun scripts/pin-watch.mjs --check` · exit 1 · no `drift: @gtrabanco/pi-nan-agentic-workflow · @gtrabanco/pi-nan-provider` line (the five lines are #874, #777 and the two `pi-coding-agent` peer floors — out of scope); `bun scripts/version-parity-gate.mjs --pins --package packages/pi-nan-agentic-workflow` · exit 0 · `exact pins checked: 1`, `VERDICT: PASS`; `bun scripts/version-parity-gate.mjs --content --base origin/main` · exit 0 · `[pi-nan] changeset-intent … VERDICT: PASS`; `bun scripts/lint-changeset.mjs .changeset/875-pi-nan-provider-pin-bump.md` · exit 0 · `ok`; `cd packages/pi-nan-agentic-workflow && bun run test` · exit 0 · **112 pass / 0 fail**; `bun run check:model-facts` · exit 0 · `immaterial — src/model-capabilities.generated.ts matches @gtrabanco/pi-nan-provider@1.9.2`; `bun install --frozen-lockfile` · exit 0 · no changes; the base side of the differential re-run from the true merge-base `23fc065a2` in a `mktemp -d` fixture with its own lock · exit 0 · **109 pass / 0 fail**, the base record still naming the retired models.dev source (the defect real at base, fixed here); targeted trio `catalog-parity` + `phase-batching` + `model-facts` · 61 pass / 0 fail; `git log -1 --format=%B 04e39a885 | rg -c 'Closes #875'` → 1. All numbers match the verification receipt's report.

- **D5** — 2026-12-10, the pre-existing reds' routes re-verified at the owner's request ("Check the third red; A5 and A6, if I understand correctly, are already reported, right?" — owner, translated from Spanish) and corrected rather than trusted: the `pi-node-compat` ambient-env class is owned by the **open** issue [#885](https://github.com/gtrabanco/agentic-workflow/issues/885) (five triage rounds, last 2026-12-09) — correctly cited all along; the corpus-delta real-tree red's live owner is the **open** issue [#910](https://github.com/gtrabanco/agentic-workflow/issues/910) (the off-lineage-merge refusal — it names this exact red, its measured cause and its remedy), not `#884`/`#906` as E27 first cited (#884 closed, #906 merged); and A5 (`contributor-route` S5) was **ownerless** — #890 is closed (via #902) without revisiting the case and no open issue carried it — so it was filed upstream as [#920](https://github.com/gtrabanco/agentic-workflow/issues/920) (bug, needs-triage), and the PR body, this doc's `## Next` pointer and the receipt's A5/A6 cells were re-pointed in the same batch. No code, lock or record byte moved.

## Next

The unit is built and verified; the owner's external verification (VE-1) returned NEEDS-DECISION on one documentation blocker, its correction batch (D4) is applied and awaiting the recheck and the owner's verdict. The reds left in the tree are pre-existing
and evidenced (E20, G3, D5): the branch-scoped `contributor-route` S5 case — filed upstream as
[#920](https://github.com/gtrabanco/agentic-workflow/issues/920), the corpus-delta real-tree case — owned by open issue [#910](https://github.com/gtrabanco/agentic-workflow/issues/910), and the
ambient-embedding `pi-node-compat` class of issue [#885](https://github.com/gtrabanco/agentic-workflow/issues/885).

## References

Issue [#875](https://github.com/gtrabanco/agentic-workflow/issues/875) · the
same pin's previous bump, [#779](https://github.com/gtrabanco/agentic-workflow/issues/779)
(`1.6.1` → `1.7.2`, landed as unit
[#777](https://github.com/gtrabanco/agentic-workflow/issues/777)) · the record's
generator, [#695](https://github.com/gtrabanco/agentic-workflow/issues/695) ·
the watch that filed it, issue
[#219](https://github.com/gtrabanco/agentic-workflow/issues/219)
(`scripts/pin-watch.mjs`, feature 67 AC2) · the sibling drift unit of the same
hour, [`docs/fix/874-typebox-pin-drift/`](../874-typebox-pin-drift/SPEC.md) ·
`docs/workflow/PACKAGES.md` (Version bumps).

## Branch

`fix/875-pi-nan-provider-pin-drift`

## Depends on

none — independent.

## Regression scope

| Scenario | Verified by |
|---|---|
| Every routed model keeps its phase count after the two moved context windows | `bun test test/phase-batching.test.mjs` in the preset — the band floor is `1_000_000` (O7) |
| The README's capability table still quotes the shipped record cell for cell | `bun test test/model-facts.test.mjs` (`docs: the README's capability table quotes the shipped record`) |
| The catalog snapshot, the billing map and the prose still agree | `bun test test/catalog-parity.test.mjs` |
| The published extension's runtime surface is untouched — the provider is a `devDependency` no `src/` file imports | the anchored import probe `rg -n "from ['\"]@gtrabanco/pi-nan-provider\|import\(['\"]@gtrabanco/pi-nan-provider" packages/pi-nan-agentic-workflow/src` → 0 hits; the base-vs-head differential (O10) |
| A fresh checkout stays installable from the committed lock | `bun install --frozen-lockfile` at the repository root exits 0 (O2) |
| The sibling packages' pins that live in the same lock are untouched | `git diff origin/main...HEAD -- bun.lock` touches only the provider's importer and resolution lines (O3, E3) |
| The release train still reads the preset's intent | `bun scripts/release.mjs plan` lists the new changeset and resolves (O4) |
| The preset's catalog snapshot and the generated record agree on every routed window | `bun test test/catalog-parity.test.mjs` — the window-parity case (O11) |
| The wired watch and the scheduled watch still agree | `bun scripts/pin-watch.mjs --check` prints no preset/provider drift line; the two pi-host peer-floor lines stay, out of scope (O1) |
- **E28** — 2026-12-10, `git diff --stat origin/main...HEAD` at the final head `434364206` · exit 0 · **12 files** — E18's ten plus this unit's two session fragments (`.agentic-workflow/journal/…-narrative-local.md`), the only paths the second hop and the evidence batch added (O3).
- **E29** — 2026-12-10, integrating `main` (merge `72c829987`): #907 (issue #873) landed the December fleet re-cut while this unit was open, conflicting on four files. Every generated surface was re-derived, never hand-merged: main's `nan-catalog-2026-12.jsonc` snapshot wins wholesale (its re-capture already carries the provider's 1.8.3 facts — `qwen3.8-flash` and `hy4` at `1000000` — so this branch's 2026-11 transcription edits are superseded and the file is deleted with main's rename); the pin stays `1.9.2`; `bun install` re-resolved the lock with no drift; `derive:model-facts` · `wrote … (14 rows, immaterial, pin 1.8.3)` and `check:model-facts` · `immaterial — … matches @1.9.2`. The record keeps `1.8.3` as the release that first asserted the cells (D3), and the composed `Source:` cell survives the merge — main's re-cut had not carried the #695-era fix. Package suite at the merge: `bun run test` · exit 0 · **112 pass / 0 fail**. `docs-generate` re-rendered the projection after the merge; `roadmap-settle`, `unit-doc validate`, `verify` and `phase-lint` all re-run green at the merge head.
