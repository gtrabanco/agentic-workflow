---
type: fix
scope: xs
roadmap_summary: Issue [#1102](https://github.com/gtrabanco/agentic-workflow/issues/1102) (XS): the six pin-drift reports the scheduled watch filed are folded into one deliberate `fix(deps)` unit — slice 1 moves `typebox` `1.4.9` → `1.4.10` in the crate's `dependencies`, slices 2–4+6 refresh the workspace lock onto `typescript@7.1.2` inside the deliberate partial pin `7` (four importers, manifests untouched), slice 5 moves `@gtrabanco/pi-nan-provider` `1.10.2` → `1.10.9`; every window is read and its materiality recorded, the capability record answers `immaterial`, and the two exact-pin slices satisfy the `--pins` gate half the landing PR owes. Supersedes #1096 #1097 #1098 #1099 #1100 #1101.
ac-hash: d28cc873a68921baf3d3bcbff17a5764eca6519339e2ed97746ce6014cb149ea
---

# fix/1102-pin-drift-fold

> The six pin-drift reports the scheduled pin watch filed (`scripts/pin-watch.ts`,
> feature 67 AC2 / issue #219) share one root cause — a registry version moving
> past a committed pin — and one resolution route. The issue folds them into one
> umbrella; the owner's `--from-issue #1102` invocation cuts one unit on the
> already-prepared branch (`fix/1102-pin-drift-fold`, the owner's chosen
> one-branch shape, worktree `.worktrees/fix-1102-pin-drift-fold`).

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"glm-5.3-flash","version":"unlimited:z.ai/glm-5.3-flash"},"reasoning_effort":"max"}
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

`#1102` — tracked issue in the project's forge; it supersedes the six single-pin
reports `#1096` `#1097` `#1098` `#1099` `#1100` `#1101`. The PR closes `#1102`
via `Closes #1102` in the body.

## Specs

**S1 — slice 1: the typebox drift the watch named (`#1096`).**
> "`@gtrabanco/agentic-workflow` pins `typebox` at **1.4.9**, but the registry
> published **1.4.10**. Watched manifest: `packages/agentic-workflow/package.json`.
> Release notes: https://github.com/sinclairzx81/typebox/releases — read the
> release notes that cover this window before bumping, and record in the PR which
> changes matter here and which do not."

**S2 — slice 2: the typescript lock fell behind the partial pin `7` (`#1097`).**
> "`@gtrabanco/agentic-workflow` pins `typescript` with the deliberate partial
> pin **7**; the committed lock resolves **7.0.2**, and the registry has **7.1.2**
> inside that range. Watched manifest: `packages/agentic-workflow/package.json`."

**S3 — slice 3: the same typescript drift in the schema package (`#1098`).**
> "`@gtrabanco/agentic-workflow-schema` pins `typescript` with the deliberate
> partial pin **7**; the committed lock resolves **7.0.2**, and the registry has
> **7.1.2** inside that range. Watched manifest:
> `packages/agentic-workflow-schema/package.json`."

**S4 — slice 4: the same typescript drift in the Pi package (`#1099`).**
> "`@gtrabanco/pi-agentic-workflow` pins `typescript` with the deliberate
> partial pin **7**; the committed lock resolves **7.0.2**, and the registry has
> **7.1.2** inside that range. Watched manifest:
> `packages/pi-agentic-workflow/package.json`."

**S5 — slice 5: the NaN provider drift (`#1100`).**
> "`@gtrabanco/pi-nan-agentic-workflow` pins `@gtrabanco/pi-nan-provider` at
> **1.10.2**, but the registry published **1.10.9**. Watched manifest:
> `packages/pi-nan-agentic-workflow/package.json`. Release notes:
> https://github.com/gtrabanco/pi-nan-provider/releases"

**S6 — slices 2–4, 6 shared; slice 6: the NaN preset's typescript drift (`#1101`).**
> "`@gtrabanco/pi-nan-agentic-workflow` pins `typescript` with the deliberate
> partial pin **7**; the committed lock resolves **7.0.2**, and the registry has
> **7.1.2** inside that range. Watched manifest:
> `packages/pi-nan-agentic-workflow/package.json`."

**S7 — one umbrella, one root cause, one resolution route.**
> "All six share one root cause — a registry version moving past a committed
> pin — and one resolution route: a deliberate `fix(deps)` PR bumping the pin
> and the package version together, with the CHANGELOG companion row. The rule
> lives in `docs/workflow/PACKAGES.md` (Version bumps). Nothing is bumped
> automatically — dependency upgrades are never side effects of other work."

**S8 — the landing order is the owner's call; the PR gate half must pass.**
> "Each slice is an individually bounded fix (one manifest, one pin). The whole
> group may land as a single `fix(deps)` PR covering all four watched manifests
> plus the CHANGELOG companion rows, or as per-slice PRs — the owner decides at
> execution time. The PR-time `version-parity-gate.ts --pins` half must pass on
> the landing PR."

**S9 — read every window's notes and record what mattered.**
> "Release notes: … — read the release notes that cover this window before
> bumping, and record in the PR which changes matter here and which do not: the
> watch names the version that moved, not what it changed." (stated per slice
> with its own URL; S1 and S5 quoted, S2–S4/S6 name
> https://github.com/microsoft/TypeScript/releases)

**S10 — the watched manifests are exactly four.**
> "packages/agentic-workflow/package.json ·
> packages/agentic-workflow-schema/package.json ·
> packages/pi-agentic-workflow/package.json ·
> packages/pi-nan-agentic-workflow/package.json"

**S11 — the out-of-scope fence.**
> "Out of scope: The pin-watch mechanism itself (`scripts/pin-watch.ts`) — it
> worked as designed. Any package version bump beyond the pins named in the
> slices. Version-parity gate changes."

## Acceptance criteria

Frozen at the cut; the `ac-hash:` frontmatter line is this section's hash.

1. **S1 — the typebox pin matches the registry.** `rg -c '"typebox": "1.4.10"' packages/agentic-workflow/package.json` matches 1 and `bun scripts/version-parity-gate.ts --pins` exits 0 (it exits 1 with the GATE REJECTION at the cut — E2).
2. **S5 — the provider pin matches the registry.** `rg -c '"@gtrabanco/pi-nan-provider": "1.10.9"' packages/pi-nan-agentic-workflow/package.json` matches 1.
3. **S2, S3, S4, S6 — the lock resolves 7.1.2 inside the partial pin `7`, manifests untouched.** `rg -c 'typescript@7\.1\.2' bun.lock` matches ≥1, and `git diff origin/main -- packages/agentic-workflow-schema/package.json packages/pi-agentic-workflow/package.json packages/agentic-workflow/package.json packages/pi-nan-agentic-workflow/package.json` leaves every `"typescript": "7"` line unchanged.
4. **S10 — the workspace stays installable frozen.** `bun install --frozen-lockfile` at the root exits 0.
5. **S7 — the release intent satisfies the version-parity content half.** `bun scripts/lint-changeset.ts .changeset/1102-pin-drift-fold.md` exits 0 and `bun scripts/version-parity-gate.ts --content --base origin/main` exits 0.
6. **S5 — the recorded capability artifact answers immaterial.** `bun run check:model-facts` in `packages/pi-nan-agentic-workflow` exits 0 printing `immaterial`, and `git diff --exit-code packages/pi-nan-agentic-workflow/src/model-capabilities.generated.ts` stays silent.
7. **S9 — every window's materiality is recorded in the release intent.** The changeset names, per dependency, what the window changed and why the consuming surface does not reach it (typebox engine files; provider member-facts byte-identity; typescript compile-time-only reach).
8. **S11 — the diff names exactly the declared paths.** `git diff --name-only origin/main...HEAD` names only the two moved manifests, `bun.lock`, the release intent, this unit's docs, the journal fragment and the emitter-owned projections — nothing outside that set.

## Impact

- `packages/agentic-workflow/package.json` — the one `dependencies` pin moves:
  `typebox` `1.4.9` → `1.4.10` (S1). The `typescript: "7"` line beside it does
  not move (S2). No field added or removed; no hand `version:` bump (S7, the
  train stamps it).
- `packages/agentic-workflow-schema/package.json`,
  `packages/pi-agentic-workflow/package.json`,
  `packages/pi-nan-agentic-workflow/package.json` — **byte-identical to the
  cut**. Their only drifted pin is `typescript: "7"`, a partial pin whose
  manifests stay; the resolution moves in `bun.lock` alone (S3, S4, S6).
- `packages/pi-nan-agentic-workflow/package.json` — the `devDependencies` pin
  `@gtrabanco/pi-nan-provider` `1.10.2` → `1.10.9` (S5).
- `bun.lock` (root, the workspace's one lockfile) — the `typebox` entry
  (`1.4.9` → `1.4.10` with its integrity), the `@gtrabanco/pi-nan-provider`
  entry (`1.10.2` → `1.10.9` with its integrity), and the four importer
  specs' resolved `typescript` (`7.0.2` → `7.1.2`, inside the declared `7`)
  ride the same commit, so `bun install --frozen-lockfile` stays installable.
- `.changeset/1102-pin-drift-fold.md` — new; the release intent declaring the
  consuming packages and carrying the three windows' materiality records (S7,
  S9). The CHANGELOG companion rows are the release train's at cut
  (S7's own rule; precedent #777 D1).
- Consumers:
  - `typebox` is reached from exactly two crate modules —
    `packages/agentic-workflow/src/doc/envelope.ts` and
    `packages/agentic-workflow/src/doc/structure-schema.ts` (dynamic
    `import("typebox")`, `import("typebox/compile")`) and through the schema
    package's own published dependency on it (its envelope/schema parsers).
    Both use only plain `Type.*` builders (`Object`, `String`, `Number`,
    `Integer`, `Boolean`, `Literal`, `Null`, `Array`, `Tuple`, `Union`,
    `Record`, `Unknown`) plus `Compile`. The 1.4.10 window touches the
    JSON-Schema engine's `if`/`not`/`unevaluatedItems`/`unevaluatedProperties`
    compositions, deletes the RFC 9557 date-time suffix format, and is
    otherwise test-suite material (the upstream changelog at tag `1.4.10`:
    "General Test Suite Specification Updates") — none of it reachable from a
    `Type.Object({…})` → `Compile` path. Measured: the crate suite and the
    schema suite are the differential (P-verify).
  - `typescript` `7.0.2` → `7.1.2` is compile-time in all four packages;
    the `.d.ts` delta is what a strict typecheck either accepts or refuses —
    `bun run typecheck` and each package's `tsc` step are the differential
    (P-verify). The lock's resolved minor moves **inside** the deliberately
    partial pin `7` — the manifests are untouched (S2–S4, S6).
  - `@gtrabanco/pi-nan-provider` `1.10.2` → `1.10.9` is reached from the NaN
    preset's generator (`scripts/derive-model-facts.ts`, reads
    `NAN_MODEL_FACTS`/`NAN_MODEL_FACTS_META`) and its suites. Measured
    directly in a scratch fixture at 1.10.9 (2026-12-21): the exported facts
    for **all 18 routed members** are cell-identical to 1.10.2 (`modelCount`
    21 → 25 — four catalog-only `-responses` twins added; `gpt-6.1-terra`
    re-measured `responses-only` → `openai-tools-reasoning-only` and is not
    a routed member). `bun run check:model-facts` therefore answers
    `immaterial` and `src/model-capabilities.generated.ts` stays
    byte-identical, keeping the pin that first asserted its facts — the same
    #777 E-materiality outcome (E6/E10), now re-proven at 1.10.9.
  - The preset's snapshot `catalog/nan-catalog-2026-12.jsonc` carries the
    provider 1.10.0 catalog's own rows; `gpt-6.1-terra`'s recorded
    `tool_calling: "openai-tools-reasoning-only"` cell and the
    catalog-only GPT rows already match the 1.10.9 window's facts —
    `test/catalog-parity.test.ts` stays the arbiter and needs no edit.
- Prose that stops being true: the typescript-patterns skill footers named the
  pinned compiler `TypeScript 7.0.2` and the recursion refusal `TS2589`, and
  the README's provider source row said "the pin this package installs" —
  all now stale at the new pins, re-measured/rewritten in D2 and D1 (the
  ones that stop being true are the typescript-patterns references and that
  README row; no other skill, template or README names the three version
  numbers — E-sweep).
- **Scope note for AC8**: the declared path set did not anticipate the 7.1.2
  compiler re-measure (D2) — `tests/typescript-patterns.test.ts`,
  `scripts/fixtures/typescript-patterns/recursion.ts` and four
  `skills/typescript-patterns/**` files join the final diff, because the
  typescript slice's materiality turned out to include the compiler's own
  diagnostics. Recorded for the reviewer.

## Surfaces

- `packages/`
- `docs/`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `bun.lock` (the workspace's sole lockfile) | the three pins' resolutions and the `--frozen-lockfile` install | `bun install --frozen-lockfile` exits 0 at the root |
| `.changeset/1102-pin-drift-fold.md` release intent | the consuming packages declared `patch`, so the version-parity content half accepts the change in place of a hand bump | `bun scripts/version-parity-gate.ts --content --base origin/main` exits 0 |
| `version-parity-gate --pins` (the landing PR's gate half, S8) | the typebox slice is an exact `dependencies` pin the `--pins` half checks; after the bump it passes | `bun scripts/version-parity-gate.ts --pins` exits 0 (it exits 1 with the GATE REJECTION at the cut) |
| `packages/pi-nan-agentic-workflow/src/model-capabilities.generated.ts` | nothing to wire — the 1.10.2→1.10.9 window moves no recorded cell, so the recorded pin stays `1.10.2` | `bun run check:model-facts` exits 0 with `immaterial` |

## Non-functional requirements

The charter's `Standing requirements` slot names no list for this repository
(slot answer: none declared beyond the domain layer's policies), so each row is
answered from the request alone or `n/a` (the template's degradation rule).

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| security-by-default | the three dependency subjects | `n/a` — no lockfile advisory is opened by these windows; the gate's `dependency-advisories` step reports in G-runs |
| error states | the workspace install | covered: a lock that disagrees with the manifests fails `bun install --frozen-lockfile`, which is the check the unit runs |
| observability | the drift watch | covered: the reproducer is `bun scripts/pin-watch.ts --check`, whose `drift:` lines are the observable this unit turns green |
| performance | `typebox` 1.4.10's engine changes | `n/a` — the window's code changes are unreachable from the crate's plain-builder surface (Impact); the crate suite is the differential |
| a11y, i18n-and-copy | — | `n/a` — no user-facing surface changes; every committed artifact is English (`IR9`) |

## Retirements

None — the change only moves values and one lock regeneration. It supersedes no
surface: a pin is a value, not a contract, and the previous versions leave no
helper, flag or doc behind. The narrations that name the older numbers are other
units' frozen ledgers of what they read at their own cut (`docs/fix/777-*`,
`docs/fix/875-*`, `docs/fix/484-*`), which are never rewritten. Strictly
additive; no `residual-classify` inventory is owed.

## Non-goals

- **Any package version bump.** S11 excludes it; D-40-14 keeps one train
  version and the release train stamps every version at cut from the changeset.
  A hand `version:` edit would break the train invariant (precedent #777 D1).
- **A hand CHANGELOG companion row.** No deterministic emitter writes a single
  package's row: `insertCompanionRow` runs only inside `release.ts apply` (the
  whole train). The release intent is this unit's S7-compliant surface.
- **The pin-watch mechanism** (`scripts/pin-watch.ts`) and the version-parity
  gate's coverage — S11 fences both; the `--pins`-vs-devDependencies gap
  (#881's own text) is not this unit's repair.
- **Any other pin.** The watch reports these six drift lines only, and a
  dependency upgrade is never a side effect of unrelated work (S7).
- **Catalog/rung changes.** The 1.10.2→1.10.9 provider window re-measures only
  catalog-only models (`gpt-6.1-terra`, the four `-responses` twins) that no
  ladder routes; no rung, tier row or recorded cell moves, so no fleet re-cut
  opens here.

## Risk tier

Computed by the crate's own classifier, copied verbatim, never written from
memory. Scoping run at the cut with the four watched manifests named (the
classifier refuses an empty-change verdict):

- **Cut verdict** — `standard` (`reason_kind: executable-content` — 4 path(s)
  carry executable content: the four watched manifests) · **Task Size** —
  `understood: true`, `contained_risk: contained`, `resumable_from_diff: true`,
  `ceremony: unit-doc`, `verification: gates` · **signals** — `[]`
- **Named high-risk item** — none — not a high-tier unit

## Future

none — nothing was deferred.

## Future cost

| Standing obligation | Who it binds |
|---|---|
| A pin bump is only ever a deliberate `fix(deps)` unit with its release intent — never a side effect of unrelated work | every future dependency bump (S7's own rule) |
| `typescript` stays a deliberate partial pin `7`; its resolution moves only through lock refreshes inside the range, and publishing a 7.x outside `7` is its own unit | future toolchain bumps |
| `@gtrabanco/pi-nan-provider` stays a compile-time of the preset's generator; a provider release that moves a recorded cell re-derives the artifact through `scripts/derive-model-facts.ts` — never a hand edit | future NaN preset work |
| The provider's recorded cells stay three (`context_window`, `tool_harness`, `cache_posture`); a fourth cell widens what an immaterial release can silently move | future `derive-model-facts` work |

## Applicable tests

No new test — the change is two manifest pin values plus one lock
regeneration, and every rule it must satisfy already has an owner-backed
check. The derived set (`runner test-impact`) is computed at P-verify; the
suites that carry the weight:

- `scripts/pin-watch.test.ts` and `scripts/version-parity-gate.test.ts` — the
  drift evaluator that produced the six findings and both parity halves
  (unchanged here; run by the root gate).
- `packages/pi-nan-agentic-workflow/test/model-facts.test.ts` — the
  generator's pure core, including the materiality case this slice exercises
  ("a newer provider release with byte-identical cells lights nothing and
  keeps the pin").
- `packages/pi-nan-agentic-workflow/test/catalog-parity.test.ts` — the
  snapshot's arbiter (unchanged; proves the terra/`-responses` window needs no
  catalog edit).
- `packages/agentic-workflow`'s and `packages/agentic-workflow-schema`'s
  suites — the typebox consumer differential.

## Known pre-existing issues

- **`version-parity-gate --pins` never checks a `devDependency`** (the gate
  header states the scope; the #777 record E2a–E2c proved it, and issue #881
  carries the wired-flag defect). Five of this unit's six drift lines are
  devDependencies or partial-pin locks, invisible to `--pins`; only the typebox
  slice is `dependencies`. **does-not-affect** this unit's deliverable —
  `pin-watch` is the gate that sees them and the issue's own S8 names the
  `--pins` half that does apply. Recorded for the owner; repairing the gate is
  a behaviour change needing its own unit (#881 is filed).
- **Session-ambiguity memory degradation** — `runner memory probe` answered
  `degraded: session-ambiguity (2+20 findings)` at the cut (engram 3.8.0
  healthy; the ambiguous active runtime sessions are this host's own pi-web
  pair). **does-not-affect** any deliverable; recorded per the memory protocol.
- **The workspace `bun install` prepare chain failed at the cut session**
  (`pi-agentic-workflow`'s prepare ran a full `tsc` before the crate's
  `dist/` existed, surfacing TS5097s) — resolved by building the schema then
  the crate first, exit 0. Does-not-affect the lock regeneration; the local
  gate's ordered dependency graph (`workspace-install` → `schema-build` →
  `crate-build`) is the durable answer.

## Tasks

- P1 — Cut this unit doc with the frozen ledgers, register the `## Fixes` row
  through the writer, and run the pre-execution normalizers (validator:
  `runner unit-doc 1102-pin-drift-fold validate` prints `ok: true` and
  `runner phase-lint docs/fix/1102-pin-drift-fold/SPEC.md` prints
  `verdict PASS`)
  (Implements: S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11)
  - Relevant files: docs/fix/1102-pin-drift-fold/SPEC.md, docs/pre-spec/2026-12-21-1102-pin-drift-fold.md
- P2 — Move the two exact pins (`typebox` in the crate, the provider pin in the
  NaN preset) and regenerate the workspace lock so the four `typescript`
  importers resolve `7.1.2`; prove the lock shape in a `mktemp -d` fixture
  before the live tree (validator: `bun install --frozen-lockfile` exits 0 and
  `bun scripts/pin-watch.ts --check` exits 0)
  (Implements: S1, S2, S3, S4, S5, S6, S10)
  - Relevant files: packages/agentic-workflow/package.json, packages/pi-nan-agentic-workflow/package.json, ./bun.lock
- P3 — Ship the release intent with the three windows' materiality records
  (validator: `bun scripts/lint-changeset.ts .changeset/1102-pin-drift-fold.md`
  exits 0)
  (Implements: S7, S9)
  - Relevant files: .changeset/1102-pin-drift-fold.md
- P4 — Verify the reproducers, both gate halves, the capability record's
  immateriality and the per-package differentials (validator:
  `bun scripts/pin-watch.ts --check` exits 0 and
  `bun scripts/version-parity-gate.ts --pins` exits 0 and
  `bun run check:model-facts` in `packages/pi-nan-agentic-workflow` prints
  `immaterial`)
  (Implements: S1, S2, S3, S4, S5, S6, S8, S9)
- P5 — Docs and state: projections through their emitter, session-log fragment
  through `journal write`, then the single PR carrying `Closes #1102`
  (validator: `runner docs-generate --check` exits 0 and
  `runner roadmap-settle` prints `verdict: PASS`)
  (Implements: S8, S11)
  - Relevant files: docs/fix/1102-pin-drift-fold/SPEC.md, docs/ROADMAP.md

### Planning evidence

One row per Engineering claim (the closed column order and vocabularies are
owned by `skills/pre-execution-review/references/LEDGERS.md`).

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | registry | the two exact-pin targets are the registry's `latest`: `typebox` `1.4.10` (published 2026-12-17T13:26:14Z) and `@gtrabanco/pi-nan-provider` `1.10.9` (published 2026-12-20T23:55:32Z) | `npm view <pkg> version` + `npm view <pkg> time --json`, fetched 2026-12-21 | current | O1, O2 |
| PE-002 | registry | the typescript target inside the partial pin `7` is `7.1.2` (published 2026-12-17T21:07:07Z); no `7.1.0`/`7.1.1` stable exists between `7.0.2` (2026-07-08) and it | the same `time` payload | current | O3 |
| PE-003 | repository | the drift is real at the cut HEAD `7bafdc887`: `pin-watch --check` reports exactly these six lines and `VERDICT: DRIFT` | run 2026-12-21 (E1) | current | O1–O6 |
| PE-004 | tool-behaviour | `version-parity-gate.ts --pins` compares exact `dependencies` pins only; the typebox slice fails it today (`GATE REJECTION — dependency-pin-drift`, VERDICT: FAIL), so the landing PR's S8 half is red until P2 | `bun scripts/version-parity-gate.ts --pins` at the cut (E2); `scripts/version-parity-gate.ts:1-60` (the header's scope statement) | current | O5 |
| PE-005 | repository | the typebox consumer surface is two crate modules using only plain `Type.*` builders + `Compile`; the 1.4.10 window's code changes are the engine's `if`/`not`/`unevaluated*` compositions and the RFC 9557 date-time suffix removal | `rg -n 'from "typebox"' packages/agentic-workflow/src` → 2 hits; upstream `changelog/1.4.0.md` at tag 1.4.10 ("General Test Suite Specification Updates"); the 1.4.9…1.4.10 compare (14 src/changed files, engine + format + tests) | current | O7 |
| PE-006 | tool-behaviour | the provider window is immaterial for the recorded cells: a scratch install of `@gtrabanco/pi-nan-provider@1.10.9` answered cell-identical facts for all 18 routed members at 2026-12-21 (window: member cells untouched; `gpt-6.1-terra` re-measured is not routed; four `-responses` twins added, `modelCount` 21 → 25) | `scripts/derive-model-facts.ts` reads `NAN_MODEL_FACTS` for `Object.keys(NAN_MODELS)` only; the scratch fixture run (E3) | current | O6 |
| PE-007 | environment | the toolchain is complete in this worktree: bun on PATH, the workspace installs green once schema+crate build precede the Pi package's prepare (the gate's `workspace-install` step carries that order) | the cut session's install (Known pre-existing issue 3) | current | O4 |
| PE-008 | repository | the snapshot `catalog/nan-catalog-2026-12.jsonc` already records the 1.10.9 window's terra row (`openai-tools-reasoning-only`) and the catalog-only GPT rows; `test/catalog-parity.test.ts` pins them and needs no edit | `rg -n 'openai-tools-reasoning-only' packages/pi-nan-agentic-workflow/catalog/nan-catalog-2026-12.jsonc` → 1 hit (`gpt-6.1-terra` row) | current | O6 |

### Obligations

One row per normative behaviour, compatibility invariant, affected use case and
required failure state (shape owned by
`skills/pre-execution-review/references/LEDGERS.md`).

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 | the crate's `typebox` pin never lags the registry's latest release | P1 | P2 | execute-phase | `rg -c '"typebox": "1.4.10"' packages/agentic-workflow/package.json` matches 1 | the E line quoting the run | verified |
| O2 | S5 | the NaN preset's `@gtrabanco/pi-nan-provider` pin never lags the registry's latest release | P1 | P2 | execute-phase | `rg -c '"@gtrabanco/pi-nan-provider": "1.10.9"' packages/pi-nan-agentic-workflow/package.json` matches 1 | the E line quoting the run | verified |
| O3 | S2, S3, S4, S6 | the four packages' typescript partial pin `7` resolves `7.1.2` from the committed lock, with every manifest line untouched | P1 | P2 | execute-phase | `rg -c 'typescript@7\.1\.2' bun.lock` matches ≥1 and `git diff origin/main -- packages/agentic-workflow-schema/package.json packages/pi-agentic-workflow/package.json` names only expected lines, with `"typescript": "7"` unchanged | the E line with both results | verified |
| O4 | S10 | the workspace lock resolves exactly the touched artifacts and stays installable frozen | P1 | P2 | execute-phase | `bun install --frozen-lockfile` exits 0 at the root | the E line with both results | verified |
| O5 | S8, S7 | the release intent declares the consuming packages and the content half accepts it in place of a hand version bump | P1 | P3 | execute-phase | `bun scripts/lint-changeset.ts .changeset/1102-pin-drift-fold.md` exits 0 and `bun scripts/version-parity-gate.ts --content --base origin/main` exits 0 | the two E lines with their verdicts | verified |
| O6 | S5 | the recorded capability artifact is immaterial at the new pin: the generator answers `immaterial` and the file is byte-identical to the cut | P1 | P4 | execute-phase | `bun run check:model-facts` in `packages/pi-nan-agentic-workflow` exits 0 and prints `immaterial` | the E line with the generator's line and `git diff --exit-code src/model-capabilities.generated.ts` | verified |
| O7 | S1, S9 | the typebox window is read and its record separates what matters from what does not | P1 | P3 | execute-phase | `rg -c '1\.4\.10' .changeset/1102-pin-drift-fold.md` matches at least 1 while the body names the engine files the window changed and the crate's unreachable builder surface | the E line quoting the changeset body's window section | verified |
| O8 | S7, S11 | the bump arrives only as this unit's deliberate work — no schedule, hook or unrelated commit touches a pin | P1 | P4 | execute-phase | `git log origin/main..HEAD -- packages/agentic-workflow/package.json packages/pi-nan-agentic-workflow/package.json` names P2's commit only | the E line quoting the run | verified |

## Triaged steps

> Verbatim from `bun packages/agentic-workflow/bin/agentic-workflow.ts
> unit-route --triage 1102-pin-drift-fold` after the doc was cut:

```text
TRIAGE — 1102-pin-drift-fold (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: active (leg 1)
```

> The block was pasted at the cut (`Steps: implement, evidence` — the one-shot
> roof) and re-derived at P4 after the relay packet flipped the sensor to
> `relay: active`; the relay lines' owner answer is recorded in
> `decisions.md` / `## Log` D-rows. The gate (`runner unit-lineage`) compares
> only the `Steps:`/`Skipped:`/`Budget:` lines against the live re-derivation.

## Findings

No OPEN row at the cut: nothing has been persisted by `review-change` or
`triage-issue` yet.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-21, the issue, verbatim:
  ```
  ## What

  Single umbrella for the six pin-drift reports opened by the scheduled pin watch
  (`scripts/pin-watch.ts`, feature 67 AC2 / issue #219). All six share one root
  cause — a registry version moving past a committed pin — and one resolution
  route: a deliberate `fix(deps)` PR bumping the pin and the package version
  together, with the CHANGELOG companion row. The rule lives in
  `docs/workflow/PACKAGES.md` (Version bumps). Nothing is bumped automatically —
  dependency upgrades are never side effects of other work.

  Supersedes #1096 #1097 #1098 #1099 #1100 #1101.

  ### Slice 1 — #1096 · typebox 1.4.9 → 1.4.10 (agentic-workflow)
  [... full issue body as read from the forge, `gh issue view 1102` ...]
  ```
- **L2** — 2026-12-21, the invocation, verbatim: `--from-issue #1102` — the lane
  opened by the owner with the branch/worktree already prepared
  (`fix/1102-pin-drift-fold` at `7bafdc887`, clean worktree, no unit folder).
- **E0** — 2026-12-21, `runner memory probe` · exit 0 · `MEMORY PROBE —
  degraded` (session-ambiguity, 2+20 findings; engram 3.8.0 answering on every
  other check) — degraded is recorded, not blocking.
- **E1** — 2026-12-21, `bun scripts/pin-watch.ts --check` at `7bafdc887` · exit
  1 · `pins checked: 22`, six `drift:` lines (slices 1–6) and `VERDICT: DRIFT`
  — the frozen failure corpus, one line per slice.
- **E2** — 2026-12-21, `bun scripts/version-parity-gate.ts --pins --package
  packages/agentic-workflow` at the cut · exit 1 · `GATE REJECTION —
  dependency-pin-drift` naming `typebox 1.4.9` vs the registry's `1.4.10` — S8's
  PR-time half is red at the cut and green after P2.
- **E3** — 2026-12-21, the lock-shape fixture (`mktemp -d` mirror of `HEAD`):
  the two manifest pins moved and the `typescript` entry re-resolved from the
  registry at `7.1.2` (`7.1.2` published, `7.0.2` the lock's `7` entry) → the
  crafted `bun.lock` accepted by `bun install --frozen-lockfile --ignore-scripts`
  · exit 0 · `169 packages installed`; the installed modules answer `ts: 7.1.2`,
  `typebox: 1.4.10`, `prov: 1.10.9` (O1–O4). Note: `bun install --lockfile-only`
  alone keeps the stale `typescript@7.0.2` resolution for a still-matching
  range, and a fresh resolve moves unrelated transitive deps — the curated
  entry rewrite is the pin-only lock refresh.
- **E4** — 2026-12-21, `packages/agentic-workflow/package.json` `typebox` and
  `packages/pi-nan-agentic-workflow/package.json` `@gtrabanco/pi-nan-provider`
  moved (`rg -c` 1 each); `bun.lock` carries `typescript@7.1.2` (`rg -c` 1)
  and both moved package entries; `bun install --frozen-lockfile` at the root ·
  exit 0 · `5 packages installed` (O1–O3).
- **E5** — 2026-12-21, `bun scripts/pin-watch.ts --check` at the pin commit ·
  exit 0 · `pins checked: 22`, no `drift:` line, `VERDICT: PASS` (O1–O3);
  `bun scripts/version-parity-gate.ts --pins` · exit 0 · `VERDICT: PASS`
  (4 exact pins checked).
- **E6** — 2026-12-21, `bun scripts/lint-changeset.ts
  .changeset/1102-pin-drift-fold.md` · exit 0 · `ok 1102-pin-drift-fold.md` and
  `bun scripts/version-parity-gate.ts --content --base origin/main` · exit 0 ·
  `VERDICT: PASS` (O5); the changeset names `1.4.10` (`rg -c` 3) and records the
  three windows' materiality (O7).
- **E7** — 2026-12-21, `bun run check:model-facts` in
  `packages/pi-nan-agentic-workflow` · exit 0 · `derive-model-facts:
  immaterial — src/model-capabilities.generated.ts matches
  @gtrabanco/pi-nan-provider@1.10.9.`; `git diff --exit-code
  packages/pi-nan-agentic-workflow/src/model-capabilities.generated.ts` · exit 0
  (O6).
- **E8** — 2026-12-21, the per-package differentials at the resolved toolchain:
  `bun run test` in `packages/agentic-workflow-schema` · exit 0 · `1247 pass /
  0 fail`; in `packages/pi-agentic-workflow` · exit 0 · `1391 pass / 0 fail`;
  in `packages/agentic-workflow` · exit 0 · all suites PASS; in
  `packages/pi-nan-agentic-workflow` · exit 0 · `138 pass / 0 fail` plus the
  immutable generator line (O6).
- **E9** — 2026-12-21, the reading-coverage gate named the unit's own pre-spec
  unrowed (`docs/pre-spec/2026-12-21-1102-pin-drift-fold.md`) — the row added to
  `docs/fix/646-docs-skills-reconciliation/second-read.md`, `bun test
  tests/reading-coverage.test.ts` · 6 pass / 0 fail.
- **E10** — 2026-12-21, `bun scripts/local-gate.ts --only unit-lineage` was
  BLOCKED on triage-block currency (`Steps`/`Skipped` differed from the live
  re-derivation: the relay packet flipped the sensor to `relay: active`, so the
  pasted one-shot roof line was stale); the pasted block refreshed to the
  current re-derivation · `LINEAGE OK`.
- **D2** — 2026-12-21, the typescript 7.1.2 window turned out NOT immaterial:
  the pinned compiler re-codes the recursion refusal `TS2589` → `TS5114` and
  moves the `--extendedDiagnostics` counters the `tests/typescript-patterns.test.ts`
  suite pins literally (`Instantiations 2046/2211 → 2423/2587`, `Types 6342/6881 →
  7091/7619`, two runs stable). The skill's measured claims (`skills/typescript-patterns/**`)
  and the suite's literals were re-measured against the new compiler — the
  obligation unchanged, no assertion weakened — per feature 871's own Future
  note ("re-measure the version matrix against the next pinned TypeScript at
  every train bump"); the recursion fixture's comment and the compiler-version
  footers followed. `skills/` is `@gtrabanco/pi-agentic-workflow`'s content
  source, so the intent now also declares that package patch.
- **D1** — 2026-12-21, the O9 literal and its currency: the provider bump made
  `test/embed-transport.test.ts`'s O9 case (a literal mirror of the governed
  pin) red at `1.10.2`; the obligation is unchanged and the published
  `nanEmbedRaw` surface the transport consumes is identical at 1.10.9, so the
  literal moved to `1.10.9` — no assertion relaxed, deleted or skipped (IR3),
  following the 989 D3 precedent — and the declaration shim's provenance
  comment plus the README source row's stale "the pin this package installs"
  clause followed (the facts' asserting release stays `1.10.2`).
- **V1** — 2026-12-21, `skills/typescript-patterns/SKILL.md:15` sweep-receipt
  candidate · reviewer review-change (relay leg 3, fresh context) · HEAD
  `260f1728b1b4cc9ee4b3599da6982621dbd36340` · recheck direct read — the D2
  re-measure claimed a token/claim-shaped surface (TS2589→TS5114 and the
  diagnostic counters) across `skills/`, `tests/` and `scripts/` with no
  `swept:` declaration line in this carrier; `rg -n "TS2589" scripts/fixtures
  skills tests` answers exactly two survivors (recursion.ts:3,
  ANTI_PATTERNS.md:118), both historical-context parentheticals, and every
  live assertion answers `TS5114`/7.1.2 — `runner promise-coherence` PASS
  (67 claims) — confirmed as an observation; classified `workflow ·
  report-only` (the declaration rule binds folds, D2 is an execution re-measure
  under feature 871's own Future note; no derived-blocking citation fails — AC
  table met, obligations verified, gate green, no open fix-now row never
  existed) — recorded here, never persisted as a blocking row.
- **G1** — 2026-12-21, GATE-RAN · HEAD `260f1728b1b4cc9ee4b3599da6982621dbd36340`
  · `runner gate-receipt run` run 1 (the review's own gate run: local-gate 21
  steps, 702 s, PASS 21/0/0; manifest
  `e09c4006b94fa52a5bce0ee1a1035f6d6cc876d06e79c3e94fb5ee884eaafcd0`) · run 2
  after the V1/R1 append · exit 1 · **the root-suite's corpus pin was red at
  the append head**: `tests/corpus-delta-check.test.ts` measured
  `reviewMarks 248` against an expectation of 247 — the R1 mark was a corpus
  movement with no declared delta (the review's own induced repair, the
  declared-delta carrier `.agentic-workflow/corpus-deltas/README.md`; the
  smallest fix, never a gate edit) — `20261221-1102-pin-drift-fold-review-1.json`
  declares the `review` event (`reviewMarks: 1`, `260f1728b…` → `8e6d741e5`) —
  commit `8e6d741e5` (the marks append) then `de71f6329` (the declared
  delta), pinned by the check itself (`scripts/corpus-delta-check.ts --check`
  PASS, expectation 248 = measured 248) · run 3 (the producer run, after the
  marks commit and the delta's own `chore(1102)` commit) PASS — local-gate 21
  steps, 413 s, then run 4 after the G1-record commit itself — the record of a
  gate run is also a signed byte — PASS again: local-gate 21 steps, 394 s,
  final manifest
  `fddf6fded6838c10ddeeaaafe3ea1dcb87e110d922339c1e0f6a7f52a381c7d4` at head
  `6cb84c996…` (the branch head at the receipt emit; the last four runs all
  green, the chain converging because each run records only bytes a later
  already-pushed commit moved) — `gate-receipt verify` answers
  `current`+`pass`; freshness is the manifest, the journal teardown fragment
  `260f1728b` and the delta file are not signed patterns.
- **R1** — 2026-12-21 — review-change final review (relay leg 3, fresh context,
  cycle 1; attempt 1 of the relay's 3-attempt budget) · HEAD
  `d3c5257223c4c361a653fa79d3e9bd8cfd1ff517` (the teardown journal fragment
  `260f1728b` landed machine-authored mid-review; the affecting-path delta is
  byte-identical, both receipts current at `260f1728b`) · scope: branch diff
  vs `origin/main` (merge-base `7bafdc887`, 20 affecting paths) through the
  unit's relevant-files read set · topology `review-topology@1` degraded
  `isolated` (risk-tier block failed to parse; the safe mode) · axes run
  code+security+verify+perf in isolated context-clean sessions, skipped
  design/a11y/brand/seo (no UI/web surface) · citation `review-citation@1`
  PASS 16 rows/0 reruns after the gate run (digest `e09c4006…`) ·
  self-supervising-diff PASS 0 findings 0 surface errors (through this
  checkout's own crate: the installed canary pin still names the pre-1045
  `.mjs` surfaces `scripts/inviolable-rules.mjs`, `scripts/red-first.mjs`,
  `src/runner/findings-carrier.mjs` and its `ceremony review cite` crashes
  `citeMain is not defined` — tool drift, upstream advisory, not this unit's
  defect) · supervisory surfaces byte-identical to `origin/main` · invariants
  pass (AI-001/AI-002 untouched, both gate-enforced) · AC1–AC8 coverage table
  fully met (AC8's five extra paths carry D2's disclosed scope note) · findings:
  one confirmed workflow-scope note (V1, report-only), zero fix-now · verdict
  REVIEW-PASS · cycle 1 of 2 · gate exit 0 at the append head (G1) · receipt
  emitted at the PR head after the marks append and the declared review delta
  (a later receipt supersedes; the affecting-path delta is unchanged by the
  journal teardown fragment, the marks append and the delta declare — the
  scope manifest excludes them, per fix/286)

## Next

P5 — done: the journal fragment landed through `journal write` (session-close
commit `75e4c9bfd`), the single PR opened at
[#1104](https://github.com/gtrabanco/agentic-workflow/pull/1104) carrying
`Closes #1102`, the `## Fixes` row settled `done · [#1104]` through the
`fixrow` writer and the projections re-checked (`docs-generate --check` PASS,
`roadmap-settle` PASS). Remaining: the `/review-change` receipt at the PR head
and `runner relay check` PASS.

## References

- Closes #1102
- PR: https://github.com/gtrabanco/agentic-workflow/pull/1104

Issue [#1102](https://github.com/gtrabanco/agentic-workflow/issues/1102)
(supersedes [#1096](https://github.com/gtrabanco/agentic-workflow/issues/1096),
[#1097](https://github.com/gtrabanco/agentic-workflow/issues/1097),
[#1098](https://github.com/gtrabanco/agentic-workflow/issues/1098),
[#1099](https://github.com/gtrabanco/agentic-workflow/issues/1099),
[#1100](https://github.com/gtrabanco/agentic-workflow/issues/1100),
[#1101](https://github.com/gtrabanco/agentic-workflow/issues/1101)) · the watch
that filed them, issue [#219](https://github.com/gtrabanco/agentic-workflow/issues/219)
(`scripts/pin-watch.ts`, feature 67 AC2) · the same drift class' precedents,
[#777](https://github.com/gtrabanco/agentic-workflow/issues/777),
[#875](https://github.com/gtrabanco/agentic-workflow/issues/875),
[#588](https://github.com/gtrabanco/agentic-workflow/issues/588),
[#484](https://github.com/gtrabanco/agentic-workflow/issues/484) ·
`docs/workflow/PACKAGES.md` (Version bumps).

## Branch

`fix/1102-pin-drift-fold` — the worktree the owner created at
`.worktrees/fix-1102-pin-drift-fold`.

## Depends on

none — independent of every open unit.

## Regression scope

| Scenario | Verified by |
|---|---|
| Both packages still typecheck against `typescript@7.1.2` | each package's `tsc` step in its `bun run test` (P4 differential) |
| The crate's envelope/structure parsers still validate on `typebox@1.4.10` | `packages/agentic-workflow`'s suite (P4) |
| The schema package's suites stay green on the resolved 7.1.2 toolchain | `bun run test` in `packages/agentic-workflow-schema` (P4) |
| The preset's recorded capability artifact is unchanged by the provider bump | `bun run check:model-facts` answers `immaterial` and the file is byte-identical (O6) |
| A fresh checkout stays installable from the committed lock | `bun install --frozen-lockfile` at the repo root exits 0 (O4) |
| The pins this unit does not touch keep their resolutions | the lock diff names only the two moved entries, the typescript resolution, and their importer specs (P2 fixture) |
| The release train still reads the intent | `bun scripts/release.ts plan` resolves with the new changeset (P4) |
| The scheduled watch and the PR gate halves agree | `bun scripts/pin-watch.ts --check` exits 0 and `bun scripts/version-parity-gate.ts --pins` exits 0 (O1–O3, O5's half) |
