---
type: fix
scope: xs
roadmap_summary: Issue [#989](https://github.com/gtrabanco/agentic-workflow/issues/989) (XS): consolidate six pin-drift alerts (#981–#986) into one deliberate fix(deps) unit — `typebox` 1.4.8→1.4.9, `@types/node` 26.6.11→26.6.12 in both Pi packages, `@gtrabanco/pi-nan-provider` 1.10.1→1.10.2 (four recorded `tool_harness` provenance cells move `docs-99`→`live-models`, the capability record re-derived at 1.10.2), and the Pi host peer lock refreshed 1.8.0→1.10.0 (the 1.8.0→1.10.0 delta already verified by #905, its baseline and event citation already at 1.10.0); the lock, the release intent with every window read and the state writes ride the same PR.
ac-hash: faacbf752b670ca00577f0e8b0befc30f6c1b4c5118bb8f1c52ca4242718d324
---

# fix/989-pin-drift-alerts

> Six pins drifted from the registry — one exact runtime pin, three exact
> `devDependencies` pins, and the Pi host peer resolution for both Pi packages —
> consolidated as issue #989 (#981–#986). The drift lands as one deliberate
> `fix(deps)` unit: every pin moves, the peer lock catches up to the host
> resolution #905 already verified, the workspace lock rides the same commit,
> the provider's capability record is re-derived (four provenance cells move),
> and the release intent records each window the watch named but did not read.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@3
grammars: {"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"deepseek-v4-flash"},"reasoning_effort":"high"}
```

## Specs

**S1 — the consolidated drift the watch named.**
> "Reported by the scheduled pin watch (`scripts/pin-watch.mjs`, feature 67
> AC2 / issue #219). The PR-time `version-parity-gate.mjs --pins` half fails
> the same drift once it reaches a PR; this is the early warning in front of it.
>
> This issue consolidates #981–#986 (all open at consolidation time, no
> `blocked-by` relations among them):
>
> | # | Package | Dependency | Pinned | Registry |
> |---|---|---|---|---|
> | #981 | `@gtrabanco/agentic-workflow` | `typebox` | 1.4.8 | 1.4.9 |
> | #982 | `@gtrabanco/pi-agentic-workflow` | `@types/node` | 26.6.11 | 26.6.12 |
> | #983 | `@gtrabanco/pi-agentic-workflow` | `@earendil-works/pi-coding-agent` (peer floor) | >=1.1.0 (lock 1.8.0) | 1.10.0 |
> | #984 | `@gtrabanco/pi-nan-agentic-workflow` | `@gtrabanco/pi-nan-provider` | 1.10.1 | 1.10.2 |
> | #985 | `@gtrabanco/pi-nan-agentic-workflow` | `@types/node` | 26.6.11 | 26.6.12 |
> | #986 | `@gtrabanco/pi-nan-agentic-workflow` | `@earendil-works/pi-coding-agent` (peer floor) | >=1.1.0 (lock 1.8.0) | 1.10.0 |"

**S2 — the delivery shape and the parity rule.**
> "**The fix is a deliberate `fix(deps)` PR**: bump each pin and the package
> versions together, with the CHANGELOG companion rows — the rule lives in
> `docs/workflow/PACKAGES.md` (Version bumps).
> Nothing is bumped automatically — dependency upgrades are never side effects
> of other work."

**S3 — read the window's notes and record what mattered.**
> "Release notes to read before bumping (record in the PR which changes matter
> here and which do not: the watch names the version that moved, not what it
> changed):
>
> - typebox: https://github.com/sinclairzx81/typebox/releases
> - @types/node: https://github.com/DefinitelyTyped/DefinitelyTyped/releases
> - pi-coding-agent: https://github.com/earendil-works/pi/releases
> - pi-nan-provider: https://github.com/gtrabanco/pi-nan-provider/releases"

**S4 — the watched manifests.**
> "Watched manifests: `packages/agentic-workflow/package.json`,
> `packages/pi-agentic-workflow/package.json`,
> `packages/pi-nan-agentic-workflow/package.json`."

**S5 — the closure trace.**
> "Resolve by closing this issue from that PR (a `Closes` footer keeps the trace).
> Repository: gtrabanco/agentic-workflow"

## Acceptance criteria

- **AC1 (S1)** — all six reported drifts are cleared and the watch reproducer is
  green: `bun scripts/pin-watch.mjs --check` exits 0 and prints no `drift:`
  line (it was exit 1 with six `drift:` lines at the cut, E1), the three
  manifests name the new values (`rg -c '"typebox": "1\.4\.9"'` matches 1,
  `rg -c '"@types/node": "26\.6\.12"'` across the two Pi manifests matches 2,
  `rg -c '"@gtrabanco/pi-nan-provider": "1\.10\.2"'` matches 1), and the lock
  resolves them (`rg -c 'typebox@1\.4\.9' bun.lock` matches 1,
  `rg -c '@types/node@26\.6\.12' bun.lock` matches 1,
  `rg -c '@gtrabanco/pi-nan-provider@1\.10\.2' bun.lock` matches 1,
  `rg -c '@earendil-works/pi-coding-agent@1\.10\.0' bun.lock` matches 1,
  `rg -c '@earendil-works/pi-coding-agent@1\.8\.0' bun.lock` matches 0).
- **AC2 (S1, S2)** — the provider's generated capability record is re-derived at
  the new pin instead of carried over: `bun run --cwd
  packages/pi-nan-agentic-workflow check:model-facts` exits 0 naming
  `@gtrabanco/pi-nan-provider@1.10.2`, and the record's four
  `provenance.tool_harness` ids moved `docs-99` → `live-models` with no
  recorded value cell changed (E7, E8).
- **AC3 (S2)** — the release intent declares all three touched packages and the
  content half accepts it in place of a hand bump: `bun scripts/lint-changeset.mjs
  .changeset/989-pin-drift-alerts.md` exits 0 and `bun
  scripts/version-parity-gate.mjs --content --base origin/main` exits 0; the
  package `version:` fields stay `5.0.2` (no hand bump).
- **AC4 (S3)** — each window is read and its record separates what matters from
  what does not: the changeset body names `typebox` `1.4.9` (two changed build
  files plus the version; no surface the crate reaches), `@types/node`
  `26.6.12` (`module.d.ts`'s `SourceMapPayload` arrays become nullable; a
  compile-time-only widening), `@earendil-works/pi-coding-agent` `1.8.0` →
  `1.10.0` (the delta already verified by #905; lock refresh only), and
  `@gtrabanco/pi-nan-provider` `1.10.2` (four provenance ids move to
  `live-models`; no value cell moves; record re-derived at `1.10.2`).
- **AC5 (S4)** — the bumped manifests are the three watched ones, no peer floor
  moves, and the lock installs frozen: `rg -c
  '"@earendil-works/pi-coding-agent": ">=1\.1\.0"'` across the two Pi manifests
  matches 2, `bun install --frozen-lockfile` exits 0 at the root, and the
  branch diff names exactly the declared paths (no other pin moves).
- **AC6 (S5)** — the trace exists: the implementation commit carries
  `Closes #989` (`git log -1 --format=%B` matches 1 on that commit), and the PR
  body carries the same footer when opened.
- **AC7 (S1, the delta method's checks)** — the refreshed host lock keeps every
  delta check green: `bun test packages/pi-agentic-workflow/test/verified-baseline.test.mjs`
  exits 0, `bun test packages/agentic-workflow-schema/test/normative-drift.test.mjs`
  exits 0, and `bun scripts/local-gate.mjs --only pi-compat-guard --jobs 1`
  exits 0 with both legs printing `tsc --noEmit clean`.
- **AC8 (regression scope)** — no new failure against the base commit: the
  preset suite reports 137 pass / 0 fail and the Pi suite 1360 pass / 0 fail,
  the crate suite (`crate-suite-bun`) exits 0, `schema-node-compat` and
  `pi-node-compat` pass, and the only red in
  `bun scripts/local-gate.mjs --no-bail --jobs auto` is the pre-existing
  `root-suite` `scripts/reading-coverage.test.mjs` finding proved at base
  `a5971f46c` (E17, E18, E20–E22).
- **AC9 (state and docs)** — every state write went through its writer and the
  readers pass: `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check`
  exits 0, `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle`
  prints `verdict: PASS`, `bun packages/agentic-workflow/bin/agentic-workflow.mjs
  unit-doc 989-pin-drift-alerts validate` prints `"ok": true`, and the journal
  carrier check exits 0.

## Impact

- `packages/agentic-workflow/package.json` — the `dependencies.typebox` pin
  `1.4.8` → `1.4.9`. No other field, no dependency added or removed, no manual
  `version:` bump (`D-40-14` keeps one train version; the release train stamps
  it from the changeset — PE-007).
- `packages/pi-agentic-workflow/package.json` — the
  `devDependencies.@types/node` pin `26.6.11` → `26.6.12`; the
  `peerDependencies.@earendil-works/pi-coding-agent` floor stays `>=1.1.0` (a
  peer is a range the host resolves, never a manifest bump — PE-008).
- `packages/pi-nan-agentic-workflow/package.json` — the
  `devDependencies.@gtrabanco/pi-nan-provider` pin `1.10.1` → `1.10.2` and the
  `devDependencies.@types/node` pin `26.6.11` → `26.6.12`; the
  `peerDependencies.@earendil-works/pi-coding-agent` floor stays `>=1.1.0`.
- `bun.lock` (root, the workspace's one lockfile) — the importer lines and the
  resolved entries for the four exact pins (the three manifest files carry five
  importer lines: `typebox`, one `@types/node` line in each Pi package, the
  provider) plus the Pi host family advancing `1.8.0` → `1.10.0`
  (`@earendil-works/pi-coding-agent`, `-pi-agent-core`, `-pi-ai`,
  `-pi-codemode`, `-pi-mcp`, `-pi-schema`, `-pi-telemetry`, `-pi-tui`). The
  exact-pin moves come from `bun install --lockfile-only` and the host family
  from `bun update @earendil-works/pi-coding-agent --lockfile-only` — measured
  in a `mktemp -d` fixture before the live tree was touched (E4, PE-005).
- `packages/pi-nan-agentic-workflow/src/model-capabilities.generated.ts` —
  **the material half of the provider bump.** At `1.10.2` the generator reports
  four recorded cells moved, all `provenance.tool_harness` ids from `docs-99` to
  `live-models` (`glm5.4`, `claude-opus-5-5`, `claude-haiku-5-5`,
  `claude-sonnet-5-5`); no recorded cell value changed (`context_window`,
  `tool_harness`, `cache_posture` stay byte-identical). The header and
  `MODEL_CAPABILITY_PROVENANCE.version` advance `1.10.1` → `1.10.2` because
  the materiality rule records the release that first asserted the cells. The
  generator is the only writer of that file; it is re-derived through
  `bun run derive:model-facts`, never hand-edited (E5, PE-006).
- `.changeset/989-pin-drift-alerts.md` — new; declares all three packages
  `patch` and records each dependency window (S3): typebox, `@types/node`,
  the already-verified Pi host range, and the provider release with the four
  moved provenance cells.
- Docs and state: `docs/ROADMAP.md` `## Fixes` row (written through the crate's
  `roadmap fixrow` writer, never by hand), `docs/generated/units.md` through
  `docs-generate`, and the session fragment through `journal write`.
- The Pi host delta itself is **already closed by unit #905**
  (`docs/features/905-pi-host-delta-skill/SPEC.md`): the installed host is
  `1.10.0`, `packages/pi-agentic-workflow/README.md` §Notes carries the single
  dated `Also verified against Pi 1.10.0 (2026-12-12)` baseline, and
  `docs/workflow/CONFIG.md` `pi-event-reliability@1` cites
  `@earendil-works/pi-coding-agent@1.10.0`. This unit only refreshes the lock
  resolution to that verified baseline and re-runs the method's four checks
  (PE-004).
- Consumers: `typebox` is loaded lazily from `packages/agentic-workflow/src/doc/envelope.mjs`
  and `packages/agentic-workflow/src/doc/structure-schema.mjs`; `@types/node`
  is compile-time-only in both Pi packages; `@gtrabanco/pi-nan-provider` is a
  `devDependency` reached only by the capability-record generator, never at
  runtime; the Pi host is a peer with no bundle copy. Two docs/comment surfaces
  did name the old provider pin and moved in place with the bump (D3):
  `packages/pi-nan-agentic-workflow/README.md`'s provider source row and
  `packages/pi-nan-agentic-workflow/src/pi-nan-provider.d.ts`'s provenance
  comment (`1.10.1` → `1.10.2`); the crate/Pi package READMEs state no old pin
  and the host baseline/citation already named `1.10.0`.

## Non-goals

- **A hand `version:` bump of any package or a hand CHANGELOG companion row.**
  S2's literal "bump the pin and the package versions together, with the
  CHANGELOG companion rows" is satisfied by the changeset release intent
  (`docs/workflow/PACKAGES.md` § Version bumps) and the release train's own
  stamping: `D-40-14` keeps one train version across the four packages
  (`scripts/unit-doc-contract.test.mjs`), and no deterministic emitter writes a
  single package's companion CHANGELOG row outside `release.mjs apply`
  (PE-007). A hand bump or a hand row would break the train invariant and
  record a release that never happened — the same decision units #588, #777
  and #874 recorded.
- **Raising either Pi peer floor.** It stays `>=1.1.0`: the delta method moves
  the floor only when a breaking change inside the range touches a surface a
  package uses (`docs/workflow/PI_DELTA.md`), and #905 verified the
  1.8.0→1.10.0 range hit none. The peer finding's fix is the lock refresh, never
  a manifest edit (PE-008).
- **Re-deriving the Pi host delta verdict.** #905 already closed 1.8.0→1.10.0
  and its baseline/citation surfaces already name 1.10.0; this unit refreshes
  the lock to that verified host and re-runs the method's checks — it does not
  reopen the delta's verdict or add host adoption.
- **Any other pin, or a gate behaviour change.** `version-parity-gate.mjs
  --pins` checks exact `dependencies` only and defaults to the Pi package when
  `--package` is absent; those pre-existing gaps are recorded under Known
  pre-existing issues and are not repaired here.

## Future cost

| Standing obligation | Who it binds |
|---|---|
| A pin bump is only ever a deliberate `fix(deps)` unit with its release intent — never a side effect of unrelated work | every future dependency bump |
| A Pi host peer drift is fixed by refreshing the lock to the verified baseline; the peer floor moves only for a live break, never as routine | every future Pi host release |
| A provider bump must be re-derived through `bun run derive:model-facts` — the capability record is generated data, never hand-edited | every future `@gtrabanco/pi-nan-provider` bump |
| A package version and companion CHANGELOG row move on the release train from the changeset, never by hand | anyone tempted to bump one package mid-train |

## Known pre-existing issues

- **`version-parity-gate --pins` checks exact `dependencies` only and defaults
  to the Pi package when `--package` is absent.** `evaluatePins` receives
  `pkg.dependencies ?? {}` and `local-gate.mjs` runs the gate flagless, so the
  three drifted `devDependencies` pins and the two peer resolutions are invisible
  to it (the Pi package run answers `VERDICT: PASS` while `pin-watch` reports
  the drift, E2a–E2c), and the crate's `typebox` drift is only seen with an
  explicit `--package packages/agentic-workflow` (E2d). **does-not-affect** this
  unit's deliverable — `pin-watch` sees all six and is the frozen reproducer;
  it **affects** the premise S1 quotes. Recorded for the owner; repairing the
  gate is its own unit and out of scope.
- **The session shell exports `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_{BASE_URL,MODEL,API_KEY,MAX_REQUEST_CHARS}`
  and `NAN_API_KEY`** (seen in this environment), which makes some Pi-package
  embedding/operator-environment cases read the ambient environment instead of
  the tree (the class issue #885 owns). **does-not-affect** this unit — no file
  it touches reads those variables — and every recorded suite/gate run strips
  them (`env -u …`).
- **`scripts/reading-coverage.test.mjs` is red at base `a5971f46c`** on
  `docs/audits/3-2026-12-15.md` (`unrowed`, in scope and never declared in
  `docs/fix/646-docs-skills-reconciliation/second-read.md`). **does-not-affect**
  this unit — the audit file is `origin/main`'s own and no byte this unit touches
  enters the reading-coverage scope (proved at the base commit in E21). It
  reddens the root-suite step of the gate for every branch until the audit row is
  declared; recorded for the owner, not repaired here.
- **The dependency advisory pass reports two pre-existing rows** — `ws@8.22.0`
  (GHSA-37g9-w4hg-h9qr, high, blocking) and `minimatch@11.0.9`
  (GHSA-3924-r96c-gp9w, low, report-only). Both resolutions are identical at
  base `a5971f46c` and untouched by this lock diff (E23); the pass is
  report-only and exits 0. **does-not-affect** this unit's deliverable; the
  advisory scope reads only dependencies a change adds or updates, and this unit
  moves neither.
- **A gate run under load hit the `phase-lint.test.mjs` suite wall bound** on
  the node crate leg (240s) while every case inside passed elsewhere; the suite
  passes standalone under node (169 pass / 0 fail in 113s, E22). **does-not-affect**
  this unit's deliverable — environmental wall-clock, not a tree failure.

## Log

- **L1** — 2026-12-15, the issue, verbatim:
  ```
  Reported by the scheduled pin watch (`scripts/pin-watch.mjs`, feature 67
  AC2 / issue #219). The PR-time `version-parity-gate.mjs --pins` half fails
  the same drift once it reaches a PR; this is the early warning in front of it.

  This issue consolidates #981–#986 (all open at consolidation time, no
  `blocked-by` relations among them):

  | # | Package | Dependency | Pinned | Registry |
  |---|---|---|---|---|
  | #981 | `@gtrabanco/agentic-workflow` | `typebox` | 1.4.8 | 1.4.9 |
  | #982 | `@gtrabanco/pi-agentic-workflow` | `@types/node` | 26.6.11 | 26.6.12 |
  | #983 | `@gtrabanco/pi-agentic-workflow` | `@earendil-works/pi-coding-agent` (peer floor) | >=1.1.0 (lock 1.8.0) | 1.10.0 |
  | #984 | `@gtrabanco/pi-nan-agentic-workflow` | `@gtrabanco/pi-nan-provider` | 1.10.1 | 1.10.2 |
  | #985 | `@gtrabanco/pi-nan-agentic-workflow` | `@types/node` | 26.6.11 | 26.6.12 |
  | #986 | `@gtrabanco/pi-nan-agentic-workflow` | `@earendil-works/pi-coding-agent` (peer floor) | >=1.1.0 (lock 1.8.0) | 1.10.0 |

  **The fix is a deliberate `fix(deps)` PR**: bump each pin and the package
  versions together, with the CHANGELOG companion rows — the rule lives in
  `docs/workflow/PACKAGES.md` (Version bumps).
  Nothing is bumped automatically — dependency upgrades are never side effects
  of other work.

  Release notes to read before bumping (record in the PR which changes matter
  here and which do not: the watch names the version that moved, not what it
  changed):

  - typebox: https://github.com/sinclairzx81/typebox/releases
  - @types/node: https://github.com/DefinitelyTyped/DefinitelyTyped/releases
  - pi-coding-agent: https://github.com/earendil-works/pi/releases
  - pi-nan-provider: https://github.com/gtrabanco/pi-nan-provider/releases

  Watched manifests: `packages/agentic-workflow/package.json`,
  `packages/pi-agentic-workflow/package.json`,
  `packages/pi-nan-agentic-workflow/package.json`.
  Resolve by closing this issue from that PR (a `Closes` footer keeps the trace).
  Repository: gtrabanco/agentic-workflow
  ```
- **L2** — 2026-12-15, owner apply-request, verbatim: "Apply to this repository: issue #989" — state resolved it to **proceed** with `local-minimal` (branch `chore/989-pin-drift-alerts` at `a5971f46c`, clean worktree, no unit folder for #989; the six consolidated issues #981–#986 are already closed on the forge; the watch's six drift lines reproduce at the cut).
- **D1** — 2026-12-15, decision (the route for S2's two clauses): **the release intent carries the pin and the train carries the version.** S2 asks to "bump the pin and the package versions together, with the CHANGELOG companion rows"; `docs/workflow/PACKAGES.md` states the changeset as the alternative that satisfies the version-parity content half in place of a hand bump, `D-40-14` keeps one version across the four packages (`scripts/unit-doc-contract.test.mjs`), and no deterministic emitter writes a single package's companion row outside `release.mjs apply` (PE-007). A hand `version:` edit or a hand CHANGELOG row would break the train invariant; the same reading units #777 and #874 recorded.
- **D2** — 2026-12-15, decision (the peer half of S1): **the peer finding is cleared by refreshing the lock, never by editing the floor.** Both peer manifests keep `>=1.1.0`; the host delta 1.8.0→1.10.0 was already verified and closed by unit #905 (baseline and event citation already name `1.10.0`), and this unit's `bun update @earendil-works/pi-coding-agent --lockfile-only` advances the lock resolution to that verified host (PE-004, PE-005, PE-008).
- **E1** — 2026-12-15, `bun scripts/pin-watch.mjs --check` at `a5971f46c` · exit 1 · `pins checked: 20`, then `drift: @gtrabanco/agentic-workflow · typebox 1.4.8 → 1.4.9`, `drift: @gtrabanco/pi-agentic-workflow · @types/node 26.6.11 → 26.6.12`, `drift: @gtrabanco/pi-agentic-workflow · @earendil-works/pi-coding-agent 1.8.0 → 1.10.0 (peer floor \`>=1.1.0\`; the lock has fallen behind the host)`, `drift: @gtrabanco/pi-nan-agentic-workflow · @gtrabanco/pi-nan-provider 1.10.1 → 1.10.2`, `drift: @gtrabanco/pi-nan-agentic-workflow · @types/node 26.6.11 → 26.6.12`, `drift: @gtrabanco/pi-nan-agentic-workflow · @earendil-works/pi-coding-agent 1.8.0 → 1.10.0 (peer floor \`>=1.1.0\`; the lock has fallen behind the host)`, `VERDICT: DRIFT` (the §2 frozen failure).
- **E2a** — 2026-12-15, `bun scripts/version-parity-gate.mjs --pins` (flagless, Pi package only) at `a5971f46c` · exit 0 · `exact pins checked: 4`, `VERDICT: PASS` — the devDependency/peer drifts are invisible to it (PE-002).
- **E2b** — 2026-12-15, `bun scripts/version-parity-gate.mjs --pins --package packages/pi-agentic-workflow` at `a5971f46c` · exit 0 · `exact pins checked: 4`, `VERDICT: PASS` — same reason.
- **E2c** — 2026-12-15, `bun scripts/version-parity-gate.mjs --pins --package packages/pi-nan-agentic-workflow` at `a5971f46c` · exit 0 · `exact pins checked: 1`, `VERDICT: PASS` — same reason.
- **E2d** — 2026-12-15, `bun scripts/version-parity-gate.mjs --pins --package packages/agentic-workflow` at `a5971f46c` · exit 1 · `GATE REJECTION — dependency-pin-drift` · `@gtrabanco/agentic-workflow pins typebox at 1.4.8 but the registry published 1.4.9.` (O1's opposing half).
- **E3** — 2026-12-15, the three dependency windows read from npm tarballs in `/tmp` scratch (upstream release objects absent for typebox and the provider; DefinitelyTyped's only release entry is `0.1.450`, 2019): `typebox` 1.4.8 vs 1.4.9 — 0 added, 0 removed, **3 changed** (`build/guard/guard.mjs`, `build/schema/resolve/resolve.mjs`, `package.json`); `@types/node` 26.6.11 vs 26.6.12 — 0 added, 0 removed, **3 changed** (`module.d.ts`, `package.json`, `README.md`), the declaration change being `SourceMapPayload.sources`/`sourcesContent` `string[]` → `Array<string | null>`; `@gtrabanco/pi-nan-provider` 1.10.1 vs 1.10.2 — 0 added, 0 removed, **11 changed** (`AGENTS.md`, `package.json`, `README.es.md`, `README.md`, `scripts/manual-overrides.ts`, `scripts/model-facts.ts`, `scripts/models.generated.ts`, `src/fetch-models.ts`, `src/model-facts-core.ts`, `src/openai-compat-sanitizer.ts`, `src/provider-factory.ts`). Scratch removed.
- **E4** — 2026-12-15, the §3 lock fixture: a `mktemp -d` mirror of the root manifest, the four package manifests and `bun.lock`, with the exact pins set and `bun install --lockfile-only` run, then `bun update @earendil-works/pi-coding-agent --lockfile-only` · exit 0 · the exact-pin step moved five importer/entry pairs and left the Pi peer at 1.8.0; the update step advanced the nine Pi family entries to 1.10.0 (`^ @earendil-works/pi-coding-agent 1.8.0 -> 1.10.0`). Scratch removed.
- **E5** — 2026-12-15, the §3 provider fixture: a `mktemp -d` copy of `packages/pi-nan-agentic-workflow` with `@gtrabanco/pi-nan-provider@1.10.2` installed · `bun scripts/derive-model-facts.mjs --check` exit 1 · `4 recorded cell(s) moved at @gtrabanco/pi-nan-provider@1.10.2` — `claude-haiku-5-5.provenance.tool_harness`, `claude-opus-5-5.provenance.tool_harness`, `claude-sonnet-5-5.provenance.tool_harness`, `glm5.4.provenance.tool_harness` all `docs-99 → live-models`; `--write` exit 0 · `wrote src/model-capabilities.generated.ts (18 rows, material, pin 1.10.2)`; `--check` after · exit 0 · `identical — src/model-capabilities.generated.ts matches @gtrabanco/pi-nan-provider@1.10.2`. Scratch removed.
- **E6** — 2026-12-15, environment: `bun --version` → `1.4.4`, `node --version` → `v26.13.0`, `npm --version` → `12.2.2`, `gh` authenticated; the session exports `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` and `NAN_API_KEY`, so suite/gate runs strip them (Known pre-existing issue 2).
- **E9** — 2026-12-15, `npm view <pkg> version` for the four dependencies · `typebox` `1.4.9`, `@types/node` `26.6.12`, `@earendil-works/pi-coding-agent` `1.10.0`, `@gtrabanco/pi-nan-provider` `1.10.2` (PE-001).
- **E11** — 2026-12-15, the delta baseline already in the tree: `pi --version` → `1.10.0`; `rg -n 'Also verified against' packages/pi-agentic-workflow/README.md` → one hit, `Also verified against Pi 1.10.0 (2026-12-12)`; `rg -n 'pi-event-reliability@1' -A1 docs/workflow/CONFIG.md` → the `source` cell names `@earendil-works/pi-coding-agent@1.10.0`; `rg -n '@earendil-works/pi-coding-agent@1\.8\.0' bun.lock` → one hit at line 116 (PE-004).
- **E7** — 2026-12-15, `bun run --cwd packages/pi-nan-agentic-workflow derive:model-facts` after the refreshed lock/install at `@gtrabanco/pi-nan-provider@1.10.2` · exit 0 · `4 recorded cell(s) moved at @gtrabanco/pi-nan-provider@1.10.2: claude-haiku-5-5.provenance.tool_harness: docs-99 → live-models` (with `claude-opus-5-5`, `claude-sonnet-5-5`, `glm5.4` the same), `wrote src/model-capabilities.generated.ts (18 rows, material, pin 1.10.2)` (O4).
- **E8** — 2026-12-15, `bun run --cwd packages/pi-nan-agentic-workflow check:model-facts` · exit 0 · `identical — src/model-capabilities.generated.ts matches @gtrabanco/pi-nan-provider@1.10.2.`; the artifact diff is exactly six lines (header + `MODEL_CAPABILITY_PROVENANCE.version` `1.10.1` → `1.10.2`, and four `provenance.tool_harness` ids `docs-99` → `live-models`), no value cell moved (O4).
- **E10** — 2026-12-15, `bun install --frozen-lockfile` at the root · exit 0 · `Checked 177 installs across 193 packages (no changes)`; `git diff --stat bun.lock` on the pin/lock commit → 15 insertions / 15 deletions, only the four exact-pin entries and the nine Pi-family entries moving 1.8.0 → 1.10.0 (O9, O5, O1–O3).
- **E12** — 2026-12-15, `bun scripts/lint-changeset.mjs .changeset/989-pin-drift-alerts.md` · exit 0 · `ok 989-pin-drift-alerts.md` (O7, O8).
- **E13** — 2026-12-15, `bun scripts/version-parity-gate.mjs --content --base origin/main` · exit 0 · all three packages accepted by `changeset-intent`, `VERDICT: PASS` (O7).
- **E14** — 2026-12-15, `bun scripts/pin-watch.mjs --check` after the pin/lock refresh · exit 0 · `pins checked: 20`, `no drift — every exact pin matches the registry's latest or its local package version, every partial pin matches the newest release in its range, and every peer floor matches the version the lock resolves (+0 degraded entries)`, `VERDICT: PASS` — all six §2 reproducers green (O6).
- **E15** — 2026-12-15, `bun scripts/version-parity-gate.mjs --pins --package packages/agentic-workflow` at head · exit 0 · `exact pins checked: 3`, `VERDICT: PASS` — E2d's rejection replaced (O1).
- **E16** — 2026-12-15, the delta method's checks at the refreshed host lock: `bun test packages/pi-agentic-workflow/test/verified-baseline.test.mjs` · 3 pass / 0 fail; `bun test packages/pi-agentic-workflow/test/event-reliability-matrix.test.mjs` · 7 pass / 0 fail; `bun test packages/agentic-workflow-schema/test/normative-drift.test.mjs` · 24 pass / 0 fail; `bun scripts/local-gate.mjs --only pi-compat-guard --jobs 1` · exit 0 · `pi leg 1.1.0: tsc --noEmit clean` and `pi leg latest: tsc --noEmit clean` (O11, AC7).
- **E17** — 2026-12-15, preset suite at head: `env -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MAX_REQUEST_CHARS -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MODEL -u NAN_API_KEY bun run --cwd packages/pi-nan-agentic-workflow test` · exit 0 · **137 pass / 0 fail** across 11 files plus `derive-model-facts: identical — … 1.10.2`. First run at `11e4dc1e5` was 135 pass / 2 fail on the old literal `1.10.1` (`embed-transport.test.mjs` O9 and `model-facts.test.mjs` record-pin case); D3 re-pinned both (E24) and the rerun is green (O12).
- **E18** — 2026-12-15, Pi suite at head: `env -u … bun run --cwd packages/pi-agentic-workflow test` · exit 0 · **1360 pass / 0 fail** across 111 files, `tsc` clean, `RUNNER-SUBCOMMANDS — pass: 82 names` (O12).
- **E19** — 2026-12-15, the crate suite and node legs: `crate-suite-bun` · PASS `exit 0 in 644s` (182 suites); `crate-suite-node` · all 182 suites green except `phase-lint.test.mjs` killed at its 240s suite wall bound under load; standalone `node --test --test-timeout=30000 test/phase-lint.test.mjs` in `packages/agentic-workflow` · exit 0 · **169 pass / 0 fail** in 113s; `schema-node-compat` and `pi-node-compat` · PASS (2 steps in 109s; pi-node-compat 1359 pass / 1 skipped / 0 fail) (O12).
- **E20** — 2026-12-15, `env -u … bun scripts/local-gate.mjs --no-bail --jobs auto` · exit 1 · **21 of 22 steps green**, the only red `root-suite` on `scripts/reading-coverage.test.mjs` (`unrowed docs/audits/3-2026-12-15.md`); 5 dependent steps skipped by the fail-fast graph (O12).
- **E21** — 2026-12-15, base proof for E20's red: `git archive a5971f46c` into `/tmp` scratch → `bun scripts/reading-coverage.mjs --repo <scratch> --scope docs-skills` · exit 1 · `FINDING unrowed — docs/audits/3-2026-12-15.md — in scope and never declared`, `verdict: FAIL` — pre-existing on `origin/main`, neither surface touched by this unit. Scratch removed (Known pre-existing issue 3).
- **E22** — 2026-12-15, `bun scripts/local-gate.mjs` dependency-advisory step: `DEPENDENCY ADVISORIES — 189 packages resolved, 2 advisories, 1 blocking, 1 report-only` (`ws@8.22.0` high blocking GHSA-37g9-w4hg-h9qr, `minimatch@11.0.9` low report-only GHSA-3924-r96c-gp9w); both resolutions identical at base `a5971f46c`, untouched by this lock diff; report-only exit 0 (Known pre-existing issue 4).
- **E23** — 2026-12-15, live-tree guard note (accidental side effect, disclosed and cleaned): an early malformed `roadmap … fixrow` invocation with no JSON payload wrote one filler row `| undefined |  |  |  |` into `docs/ROADMAP.md`; caught before commit and restored byte-for-byte to HEAD with `git checkout -- docs/ROADMAP.md`, the writer then exercised on a `/tmp` copy and the real row written with the correct payload and CAS (`fixRowUpsert`, before `7244e9ba` → after `1ff3f7cb`, `ok: true`). The filler row never entered history; no byte outside the writers moved.
- **D3** — 2026-12-15, decision (the two failing literal expectations and the prose that named the old pin): `embed-transport.test.mjs` O9 and `model-facts.test.mjs`'s record-pin case named the provider pin literally and were red at `1.10.2`; the code they judge is the new pin and the re-derived record, so both literals moved `1.10.1` → `1.10.2` — the obligation unchanged, no assertion relaxed, deleted or skipped (`IR3`) — and the README source row + `pi-nan-provider.d.ts` comment followed in place (`IR6`).
- **D4** — 2026-12-15, plan repair of AC8/O12 after the gate surfaced the base red: the frozen AC8/O12 said the full gate exits 0, which `origin/main`'s own `reading-coverage` red makes false (E20–E21); the criterion and row now state the honest condition (both package suites, the crate suite and the node-compat steps green; the only gate red is the base-proved pre-existing finding), and `ac-hash` was recomputed per `DESIGN.md` § acceptance.
- **P1** — 2026-12-15, unit doc, both planning ledgers, `## Fixes` row and projection · `059d80eab`.
- **P2** — 2026-12-15, exact pins moved, lock refreshed (Pi host family 1.10.0) and capability record re-derived at 1.10.2 · `11e4dc1e5`.
- **P3** — 2026-12-15, release intent with all four window records · `9918ad121`.
- **P4** — 2026-12-15, test pin literals re-pinned (`ec1be53de`) and README/declaration comment currency (`67f05455f`), then the evidence/ledger closure in this commit.
- **P5** — 2026-12-15, branch `chore/989-pin-drift-alerts` pushed and PR [#998](https://github.com/gtrabanco/agentic-workflow/pull/998) opened against `main` with `Closes #989` and every window recorded; the `## Fixes` row settled to `done · [#998](…)` through `roadmap fixrow` (CAS `848d69a6` → `0df6633e`) and the projection re-emitted. The push used the documented `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` hatch only after the push-range identity check passed (7 commits verified), because the sole gate red is the base-proved pre-existing `reading-coverage` finding (E20–E21); every step judging this change is green and the PR body records the hatch reason.
- **E24** — 2026-12-15, two validator cells corrected before any status flip: O4's artifact pattern (`"version":` → `version:` matching `version: "1.10.2"`) and O10's placeholder commit (`<impl-commit>` → `11e4dc1e5`); `phase-lint` and `unit-doc validate` re-run green afterwards (E25).
- **E25** — 2026-12-15, readers/writers after the final edits: `phase-lint docs/fix/989-pin-drift-alerts/SPEC.md` · `verdict PASS`, fingerprint `905a29937ec8695ef3423813f04f2789b9c6c3f953bd8ed60444deb19bcc115b`; `unit-doc 989-pin-drift-alerts validate` · `{"ok": true, "violations": []}`; `docs-generate --check` · `3 checked · 0 missing · 0 stale · 0 orphaned`, `verdict: PASS`; `roadmap-settle` · `370 unit docs checked`, `verdict: PASS`, `violations: 0`; `journal aggregate --check` · `{"ok":true,"checked":30,"refusals":[]}`.
- **E26** — 2026-12-15, branch path set: `git diff --name-only origin/main...HEAD` names exactly the thirteen declared paths — `.changeset/989-pin-drift-alerts.md`, `bun.lock`, `docs/fix/989-pin-drift-alerts/SPEC.md`, `docs/ROADMAP.md`, `docs/generated/units.md`, the three package manifests, `packages/pi-nan-agentic-workflow/src/model-capabilities.generated.ts`, its `README.md`, `src/pi-nan-provider.d.ts`, `test/embed-transport.test.mjs`, `test/model-facts.test.mjs` — plus the session journal fragment written through `journal write`; no other pin or surface moved (O9).

## References

Issue [#989](https://github.com/gtrabanco/agentic-workflow/issues/989) · the
consolidated alerts [#981](https://github.com/gtrabanco/agentic-workflow/issues/981),
[#982](https://github.com/gtrabanco/agentic-workflow/issues/982),
[#983](https://github.com/gtrabanco/agentic-workflow/issues/983),
[#984](https://github.com/gtrabanco/agentic-workflow/issues/984),
[#985](https://github.com/gtrabanco/agentic-workflow/issues/985),
[#986](https://github.com/gtrabanco/agentic-workflow/issues/986) · the watch
that filed them, issue [#219](https://github.com/gtrabanco/agentic-workflow/issues/219)
(`scripts/pin-watch.mjs`, feature 67 AC2) · the same drift class' precedents,
[#777](https://github.com/gtrabanco/agentic-workflow/issues/777),
[#874](https://github.com/gtrabanco/agentic-workflow/issues/874),
[#875](https://github.com/gtrabanco/agentic-workflow/issues/875) · the Pi host
delta owner, [`docs/workflow/PI_DELTA.md`](docs/workflow/PI_DELTA.md) and unit
[#905](https://github.com/gtrabanco/agentic-workflow/issues/905) ·
`docs/workflow/PACKAGES.md` (Version bumps).

## Issue

`#989` — tracked issue in the project's forge. The PR must close it via
`Closes #989` in the body (the implementation commit carries the footer). This
issue consolidates the six open pin-drift issues #981–#986, all closed on the
forge when the consolidation landed; this unit's trace closes #989 from the PR.

## Surfaces

- packages/agentic-workflow
- packages/pi-agentic-workflow
- packages/pi-nan-agentic-workflow
- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `bun.lock` (the workspace's sole lockfile) | the four exact-pin resolutions and the Pi host family at `1.10.0`; `bun install --frozen-lockfile` exits 0 at the root | verified (E10) |
| `.changeset/989-pin-drift-alerts.md` release intent | all three packages declared `patch`, so the version-parity content half accepts the change without a hand bump | verified (E12, E13) |
| `packages/pi-nan-agentic-workflow/src/model-capabilities.generated.ts` | re-derived by its generator at `1.10.2`: four provenance ids move `docs-99` → `live-models`, the recorded pin advances to `1.10.2` | verified (E7, E8) |
| `packages/pi-agentic-workflow/README.md` §Notes + `docs/workflow/CONFIG.md` `pi-event-reliability@1` | nothing to wire — both already name the `1.10.0` baseline the refreshed lock now resolves; `verified-baseline.test.mjs` and the drift gate re-run green | verified (E14, E15) |
| `docs/ROADMAP.md` `## Fixes` row + `docs/generated/units.md` | the row written through `roadmap fixrow`, the projection through `docs-generate` | verified (E18) |

## Non-functional requirements

The project charter names no `Standing requirements` list for this repository
(AGENTS.md § Project charter records domain-layer policy, not a standing ladder),
so this section answers the common shapes directly.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| security-by-default | the bumped packages and the lock | covered: no dependency is added or widened; `dependency-advisory-pass` runs in the gate and reports the same state as base |
| error states | the workspace install | covered: a lock that disagrees with the manifests fails `bun install --frozen-lockfile`, which this unit runs |
| observability | the drift watch | covered: the reproducer is `bun scripts/pin-watch.mjs --check`, whose `drift:` lines are the observable this unit turns green |
| a11y, i18n-and-copy | — | `n/a` — no user-facing surface changes |

## Retirements

None — the change moves values only. The superseded pin versions leave no
helper, flag or doc behind; the four moved provenance ids are replaced in place
in the generated record by the generator itself (`IR6`, replaced not kept), and
the old Pi host resolution is deleted from the lock in the same edit that
supersedes it. No surface loses its last consumer.

## Risk tier

Computed by the crate's own classifier over this unit's declared paths at the
cut, copied verbatim, never written from memory.

- **Cut verdict** — `standard` (`reason_kind: executable-content` — 1 path
  carries executable content: `packages/agentic-workflow/package.json`) ·
  **Task Size** — `understood: true`, `contained_risk: contained`,
  `resumable_from_diff: true`, `ceremony: unit-doc`, `verification: gates` ·
  **signals** — `[]`
- **Named high-risk item** — none — not a high-tier unit

## Future

none — nothing was deferred.

## Triaged steps

Verbatim from `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-route
--triage 989-pin-drift-alerts` after the doc was cut:

```
TRIAGE — 989-pin-drift-alerts (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/989-pin-drift-alerts
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/989-pin-drift-alerts/ (charter → docs/fix/989-pin-drift-alerts/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 989-pin-drift-alerts P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/989-pin-drift-alerts/status.md then dispatch_relay(packet: ".agentic-workflow/relays/989-pin-drift-alerts", leg: "1") as the final action · legs: 6 = 5 phases + 1 coherence review
```

The lane runs inline (owner's apply workflow, §4): no Relay packet is cut for
this unit and the `relay-next` addendum is not acted on; the review step is the
owner's external verification. The deterministic readers still run over the doc
— `phase-lint`, `roadmap-settle` and `docs-generate --check` — so it satisfies
the same grammars a lane-cut doc does.

## Branch

`chore/989-pin-drift-alerts` — the worktree the owner created at
`.worktrees/chore-989-pin-drift-alerts`.

## Depends on

none — independent.

## Regression scope

| Scenario | Verified by |
|---|---|
| The crate's `typebox` load paths still build and validate on 1.4.9 | the crate suite in the full gate and the differential (O12) |
| Both Pi packages still compile against `@types/node` 26.6.12 | each Pi package's `bun run test` runs `tsc` first (O12) |
| The preset's capability record derives identical at 1.10.2 after re-derive | `bun run --cwd packages/pi-nan-agentic-workflow check:model-facts` exits 0 naming 1.10.2 (O4) |
| The Pi host lock at 1.10.0 keeps the verified baseline, event citation, both `tsc --noEmit` legs and the event matrix green | `verified-baseline.test.mjs`, `normative-drift.test.mjs`, `pi-compat-guard` and the Pi package suite (O11) |
| A fresh checkout stays installable from the committed lock | `bun install --frozen-lockfile` at the repo root exits 0 (O9) |
| The pins this unit does not touch keep their resolutions | the lock diff names only the four pinned artifacts and the Pi host family moving 1.8.0→1.10.0 (E4, O9) |
| The release train still reads all three packages' intent | `bun scripts/lint-changeset.mjs` and `version-parity-gate --content --base origin/main` exit 0 (O7) |
| The scheduled watch and the PR gate still agree on what they check | `bun scripts/pin-watch.mjs --check` exits 0 and `version-parity-gate --pins --package packages/agentic-workflow` exits 0 (O6, O1) |
