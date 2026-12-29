---
type: fix
scope: small
ac-hash: da54990baca2f0b4a8a06200151d3f3281fcf28e04ca88a9cbaa7a318f2354e2
# roadmap_summary written at P1 through the fixrow writer
---

# fix/1150-pin-drift-fold

> Single umbrella for the six pin-drift reports the scheduled pin watch filed
> (2026-12-28 batch), cut on the already-prepared branch
> (`fix/1150-pin-drift-fold`, worktree `.worktrees/fix-1150-pin-drift-fold`) by
> the owner's `--from-issue #1150` invocation. Follows the #1102 precedent —
> same drift class, same resolution route.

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

`#1150` — tracked issue in the project's forge; it supersedes the six single-pin
reports `#1143` `#1144` `#1145` `#1146` `#1147` `#1148` (all closed as
superseded by the umbrella). The PR closes `#1150` via `Closes #1150` in the
body.

## Specs

**S1 — slice 1: the typebox drift the watch named (`#1143`).**
> "`@gtrabanco/agentic-workflow` pins `typebox` at **1.4.10**, but the registry
> published **1.4.13**. Watched manifest: `packages/agentic-workflow/package.json`.
> Release notes: https://github.com/sinclairzx81/typebox/releases — read the
> release notes that cover this window before bumping, and record in the PR which
> changes matter here and which do not."

**S2 — slice 2: the ajv drift in the schema package (`#1144`).**
> "`@gtrabanco/agentic-workflow-schema` pins `ajv` at **8.20.0**, but the registry
> published **8.21.0**. Watched manifest:
> `packages/agentic-workflow-schema/package.json`. Release notes:
> https://github.com/ajv-validator/ajv/releases"

**S3 — slice 3: the pi-coding-agent peer floor (pi-agentic-workflow) (`#1145`).**
> "`@gtrabanco/pi-agentic-workflow` declares `@earendil-works/pi-coding-agent` with
> the peer floor **>=1.1.0**; the committed lock resolves **1.10.0**, and the
> registry has **1.12.0** admitted by that floor. Watched manifest:
> `packages/pi-agentic-workflow/package.json`. Release notes:
> https://github.com/earendil-works/pi/releases"

**S4 — slice 4: the pi-nan-provider drift (`#1146`).**
> "`@gtrabanco/pi-nan-agentic-workflow` pins `@gtrabanco/pi-nan-provider` at
> **1.10.9**, but the registry published **1.11.0**. Watched manifest:
> `packages/pi-nan-agentic-workflow/package.json`. Release notes:
> https://github.com/gtrabanco/pi-nan-provider/releases"

**S5 — slice 5: the pi-coding-agent peer floor (pi-nan-agentic-workflow) (`#1147`).**
> "`@gtrabanco/pi-nan-agentic-workflow` declares `@earendil-works/pi-coding-agent`
> with the peer floor **>=1.1.0**; the committed lock resolves **1.10.0**, and the
> registry has **1.12.0** admitted by that floor. Watched manifest:
> `packages/pi-nan-agentic-workflow/package.json`. Release notes:
> https://github.com/earendil-works/pi/releases"

**S6 — slice 6: the pi-coding-agent peer floor (pi-qdiv0-agentic-workflow) (`#1148`).**
> "`@gtrabanco/pi-qdiv0-agentic-workflow` declares
> `@earendil-works/pi-coding-agent` with
> the peer floor **>=1.1.0**; the committed lock resolves **1.10.0**, and the
> registry has **1.12.0** admitted by that floor. Watched manifest:
> `packages/pi-qdiv0-agentic-workflow/package.json`.
> Release notes: https://github.com/earendil-works/pi/releases"

**S7 — one umbrella, one root cause, one resolution route.**
> "All six share one root cause — a registry version moving past a committed
> pin — and one resolution route: a deliberate `fix(deps)` PR bumping the pin
> and the package version together, with the CHANGELOG companion rows. The rule
> lives in `docs/workflow/PACKAGES.md` (Version bumps). Nothing is bumped
> automatically — dependency upgrades are never side effects of other work."

**S8 — the landing order is the owner's call; the PR gate half must pass.**
> "Each slice is an individually bounded fix (one manifest, one pin or peer
> floor). The whole group may land as a single `fix(deps)` PR covering the four
> watched manifests plus the CHANGELOG companion rows, or as per-slice PRs — the
> owner decides at execution time. The PR-time `version-parity-gate.ts --pins`
> half must pass on the landing PR."

**S9 — read every window's notes and record what mattered.**
> "Release notes: … — read the release notes that cover this window before
> bumping, and record in the PR which changes matter here and which do not: the
> watch names the version that moved, not what it changed." (stated per slice
> with its own URL; S1's and S4's own notes URLs are named in their slice
> text; S2 names the ajv releases page; S3/S5/S6 name the pi releases page.)

**S10 — the watched manifests are exactly five.**
> "packages/agentic-workflow/package.json ·
> packages/agentic-workflow-schema/package.json ·
> packages/pi-agentic-workflow/package.json ·
> packages/pi-nan-agentic-workflow/package.json ·
> packages/pi-qdiv0-agentic-workflow/package.json"

**S11 — the out-of-scope fence.**
> "Out of scope:
> - The pin-watch mechanism itself (`scripts/pin-watch.ts`) — it worked as designed.
> - Any package version bump beyond the pins named in the slices.
> - Version-parity gate changes."

**S12 — the seventh drift line folded in (owner decision D2, 2026-12-29).**
> "Q2 answer B — expand scope deliberately: bump `pi-qdiv0-unlimited` 1.11.4 →
> 1.12.0 in this unit too; the fence is the owner's to move, recorded in
> decisions.md." The line is the `@gtrabanco/pi-qdiv0-agentic-workflow`
> `devDependencies["pi-qdiv0-unlimited"]` exact pin, the same shape as slice 4;
> the changeset declares the package `patch`, and the watch must answer green
> on **all seven** lines at P4.

**S13 — the host peer resolution refreshes to 1.12.0 (owner decision D1, 2026-12-29).**
> "Q1 answer A — this unit refreshes the lock's `@earendil-works/pi-coding-agent`
> resolution to 1.12.0 inside the floor `>=1.1.0`, manifests untouched, no code
> adoption; the #1119 unit keeps the code-adoption window."

(Acceptance criteria are induced from the user's scenarios — ask-don't-infer;
D1 and D2 above resolved the two gaps this section's shapes depend on.)

## Acceptance criteria

Frozen at the cut; the `ac-hash:` frontmatter line is this section's hash.
(Acceptance criteria are induced from the user's scenarios — ask-don't-infer;
the design step's ask above resolves the two gaps this section depends on.)

1. **S1 — the typebox pin matches the registry.** `rg -c '"typebox": "1.4.13"' packages/agentic-workflow/package.json` matches 1 and `bun scripts/version-parity-gate.ts --pins` exits 0 (it exits 1 with the GATE REJECTION at the cut — E2).
2. **S2 — the ajv pin matches the registry.** `rg -c '"ajv": "8.21.0"' packages/agentic-workflow-schema/package.json` matches 1.
3. **S4 — the provider pin matches the registry.** `rg -c '"@gtrabanco/pi-nan-provider": "1.11.0"' packages/pi-nan-agentic-workflow/package.json` matches 1.
4. **S12 — the qdiv0 provider pin matches the registry.** `rg -c '"pi-qdiv0-unlimited": "1.12.0"' packages/pi-qdiv0-agentic-workflow/package.json` matches 1.
5. **S3, S5, S6, S13 — the host peer resolution moves to 1.12.0 inside the floor's range, manifests untouched.** `rg -c 'pi-coding-agent@1\.12\.0' bun.lock` matches ≥1 with `rg -c 'pi-coding-agent@1\.10\.0' bun.lock` matching 0 (the lock carries one host package entry — a peer resolves through bun auto-install, as every prior host refresh shows), `rg -c '"@earendil-works/pi-coding-agent": ">=1\.1\.0"' bun.lock` matches 3 (the three peer-declaring importer entries keep the floor), and `git diff origin/main -- packages/pi-agentic-workflow/package.json packages/pi-nan-agentic-workflow/package.json packages/pi-qdiv0-agentic-workflow/package.json` leaves every `@earendil-works/pi-coding-agent` peer line unchanged.
6. **S10, S12 — the workspace stays installable frozen.** `bun install --frozen-lockfile` at the root exits 0.
7. **S7, S12 — the release intent satisfies the version-parity content half.** `bun scripts/lint-changeset.ts .changeset/1150-pin-drift-fold.md` exits 0 and `bun scripts/version-parity-gate.ts --content --base origin/main` exits 0.
8. **S9 — every window's materiality is recorded in the release intent.** The changeset names, per dependency, what the window changed and why the consuming surface does not reach it (S13's host window: lock-only resolution, no code adoption — #1119 keeps it).
9. **S4 — the recorded capability artifact answers immaterial** and stays byte-identical (the 1.10.9 → 1.11.0 provider window's facts data is unchanged — E5) and the O9 pin-literal companion moves with the pin, no assertion weakened (precedent 1102 D1): `bun run check:model-facts` in `packages/pi-nan-agentic-workflow` exits 0 printing `immaterial` or `identical`, `git diff --exit-code packages/pi-nan-agentic-workflow/src/model-capabilities.generated.ts` stays silent, and `rg -c '1\.10\.9' packages/pi-nan-agentic-workflow/test packages/pi-nan-agentic-workflow/src/pi-nan-provider.d.ts` matches 0.
10. **S12 — the qdiv0 recorded capability artifact answers through its own generator.** `bun run check:model-facts` in `packages/pi-qdiv0-agentic-workflow` exits 0 (the generator's verdict — `immaterial` if the 1.12.0 catalog moves no recorded cell, else the artifact re-derives through the generator, never a hand edit), and the qdiv0 suites pass (`bun run test` in `packages/pi-qdiv0-agentic-workflow`).
11. **S8 — the watch answers green on all seven lines and the diff names the declared paths.** `bun scripts/pin-watch.ts --check` exits 0 with no `drift:` line (all seven resolved — D1/D2), and `git diff --name-only origin/main...HEAD` names only the declared manifests, `bun.lock`, the release intent, this unit's docs, the journal fragment and the emitter-owned projections — nothing outside that set.

## Impact

- **Slice 1** — `packages/agentic-workflow/package.json` `dependencies.typebox`
  `1.4.10` → `1.4.13`; `bun.lock`'s typebox entry rides the same commit.
- **Slice 2** — `packages/agentic-workflow-schema/package.json`
  `devDependencies.ajv` `8.20.0` → `8.21.0`.
- **Slice 4** — `packages/pi-nan-agentic-workflow/package.json`
  `devDependencies["@gtrabanco/pi-nan-provider"]` `1.10.9` → `1.11.0`; the
  O9 literal in `test/embed-transport.test.ts:239` mirrors the governed pin and
  moves with it (no assertion weakened — the 1102 D1 precedent).
- **Slice 7 (S12)** — `packages/pi-qdiv0-agentic-workflow/package.json`
  `devDependencies["pi-qdiv0-unlimited"]` `1.11.4` → `1.12.0`; the qdiv0
  preset's recorded artifact moves only through its own generator
  (`scripts/derive-model-facts.ts`), never a hand edit — the generator's
  verdict decides whether 1.12.0's catalog touched a recorded cell. Prose that
  names the version stays consistent with the sweep's findings at P4.
- **Slices 3/5/6** — the three Pi packages' manifests are **byte-identical to
  the cut**; the peer floor `>=1.1.0` stays and the lock's resolution moves
  (the Q1 answer decides the target).
- Consumers:
  - `typebox` is reached from the crate's two doc modules
    (`packages/agentic-workflow/src/doc/envelope.ts`,
    `structure-schema.ts`) through dynamic `import("typebox")` /
    `import("typebox/compile")` using plain `Type.*` builders + `Compile`.
    The 1.4.11–1.4.13 window: 1.4.11 (IriReference private-use fragment
    rejection; UniqueItems `-0` normalization), 1.4.12 (Value.Convert
    property matching; Hash delimiters; JSON Pointer decode; Value.Diff
    fixes), 1.4.13 (StringPattern line terminators). The crate's builder
    surface reaches none of the three revisions' code paths; the crate suite
    is the differential.
  - `ajv` 8.20.0 → 8.21.0 is the schema package's test-runner dependency
    (RGBC: `rg -ln ajv packages/agentic-workflow-schema/src` → 0 hits in
    `src/`; the 16 `test/*.test.ts` files import it). The 8.21.0 window is
    three fixes: keywords after a passing `$dynamicRef`/`$recursiveRef` now
    applied, `unevaluatedProperties`/`uniqueItems` handling data keys like
    `toString`/`__proto__`, and `uniqueItems`/`enum`/`const` no longer
    throwing on objects with `valueOf`/`toString` — none touches a schema the
    tests compile; the schema suite is the differential.
  - `@gtrabanco/pi-nan-provider` 1.10.9 → 1.11.0: the facts data layers are
    byte-identical (E5's whitespace-only diff; `NAN_GENERATED_MODELS`,
    `MODEL_FACTS`, `MANUAL_OVERRIDES` unchanged semantically; modelCount 25 in
    both). The window adds the `nan_gpu_*` tool family + `/nan-gpu` command
    (upstream issue #120), not surfaced through `NAN_MODEL_FACTS` — immaterial
    for the preset's recorded artifact (O8).
  - `@earendil-works/pi-coding-agent` is a **peer** — never a manifest bump;
    the resolution is the host version this workspace runs (1.10.0 at the
    cut). The watch's own rule: "drift is that resolution falling behind the
    newest release the floor admits, judged inside the lock's own major".
    **D1 (2026-12-29): the lock refreshes to 1.12.0 here** — lock-only, no
    code adoption; #1119 keeps its code-adoption window and re-runs its
    two-leg check atop whatever resolution lands.
- Prose that stops being true: (sweep owed at P-docs) — the NaN preset's
  declaration-shim provenance comment naming `1.10.9`
  (`packages/pi-nan-agentic-workflow/src/pi-nan-provider.d.ts:4`) moves with
  the pin; the qdiv0 catalog/provenance `@n` placeholder lines (`@1.11.4`)
  follow their own Q2 route; no other prose names the moved version numbers
  (found by the version sweep at P4).
- **Scope note for AC9** (if Q2 answers "record only"): the watch's seventh
  line (`pi-qdiv0-unlimited` 1.11.4 → 1.12.0) stays drifted at the merge; the
  unit doc's Known pre-existing issues carry it and `pin-watch --check` stays
  red on that line alone — the landing PR accepts that, the umbrella does not
  cover what it excludes.

## Surfaces

- `packages/`
- `docs/`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `bun.lock` (the workspace's sole lockfile) | the moved pins' resolutions and the `--frozen-lockfile` install | `bun install --frozen-lockfile` exits 0 at the root |
| `.changeset/1150-pin-drift-fold.md` release intent | the consuming packages declared `patch`, so the version-parity content half accepts the change in place of a hand bump | `bun scripts/version-parity-gate.ts --content --base origin/main` exits 0 |
| `version-parity-gate --pins` (the landing PR's gate half, S8) | the typebox slice is an exact `dependencies` pin the `--pins` half checks; after the bump it passes | `bun scripts/version-parity-gate.ts --pins` exits 0 (it exits 1 at the cut) |
| `packages/pi-nan-agentic-workflow/src/model-capabilities.generated.ts` | nothing to wire — the 1.10.9→1.11.0 window moves no recorded cell (E5), so the recorded pin stays `1.10.2` | `bun run check:model-facts` exits 0 with `immaterial` |
| `packages/pi-qdiv0-agentic-workflow/src/model-capabilities.generated.ts` | the generator decides whether the 1.12.0 catalog moved a recorded cell; if it did, the generator re-derives the artifact (never a hand edit) | `bun run check:model-facts` in `packages/pi-qdiv0-agentic-workflow` exits 0 |
| issue #1119 (the open host-delta migration) | **D1 keeps the code-adoption window theirs** — this unit moves only the lock's resolution; #1119's two-leg check re-runs atop 1.12.0 | the D1 row in decisions.md |

## Non-functional requirements

The charter's `Standing requirements` slot names no list for this repository
(slot answer: none declared beyond the domain layer's policies), so each row is
answered from the request alone or `n/a` (the template's degradation rule).

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| security-by-default | the dependency subjects | `n/a` — no advisory opens in these windows (the 1.12.0 host fixes a semver ReDoS [GHSA-rfgr-cjwv-66j6], which **counts toward** moving the host resolution); the gate's `dependency-advisories` step reports in G-runs |
| error states | the workspace install | covered: a lock that disagrees with the manifests fails `bun install --frozen-lockfile` |
| observability | the drift watch | covered: the reproducer is `bun scripts/pin-watch.ts --check`, whose `drift:` lines are the observable this unit turns green (slices only, per the Q2 answer) |
| performance | typebox 1.4.11–1.4.13's engine changes | `n/a` — the window's changed paths are unreachable from the crate's builder surface (Impact); the crate suite is the differential |
| a11y, i18n-and-copy | — | `n/a` — no user-facing surface changes; every committed artifact is English (`IR9`) |

## Retirements

None — the change only moves pin values and regenerates the lock. It supersedes
no surface: a pin is a value, not a contract. The narrations that name the
older numbers are other units' frozen ledgers (`docs/fix/1102-*`, `docs/fix/777-*`,
`docs/fix/875-*`, `docs/fix/484-*`), never rewritten. Strictly additive; no
`residual-classify` inventory is owed except the declared version sweep at P4.

## Non-goals

- **Any package version bump.** S11 excludes it; D-40-14 keeps one train
  version and the release train stamps every version at cut from the changeset.
- **A hand CHANGELOG companion row.** The changeset is this unit's S7-compliant
  surface; companion rows are the release train's at cut (precedent #1102).
- **The pin-watch mechanism** (`scripts/pin-watch.ts`) and the version-parity
  gate's coverage — S11 fences both.
- **The pin-drift line the slices do not name** (`pi-qdiv0-unlimited` 1.11.4 →
  1.12.0): excluded by S11's fence ("Any package version bump beyond the pins
  named in the slices") unless the owner's Q2 answer expands it deliberately.
- **Any other pin.** A dependency upgrade is never a side effect of unrelated
  work (S7).
- **Host code adoption** (directCallError, pending-namespaces, path-code
  retirement): #1119's unit, not this one — a lock refresh changes no code
  surface this repository owns.

## Risk tier

Computed by the crate's own classifier, copied verbatim, never written from
memory. Scope run at the cut with the watched manifests named:

- **Cut verdict** — `standard` (`reason_kind: executable-content` — 6 path(s)
  carry executable content) · **Task Size** — `understood: true`,
  `contained_risk: contained`, `resumable_from_diff: true`, `ceremony: unit-doc`,
  `verification: gates` · **signals** — `[]`
- **Named high-risk item** — none — not a high-tier unit

## Future

none — nothing was deferred.

## Future cost

| Standing obligation | Who it binds |
|---|---|
| A pin bump is only ever a deliberate `fix(deps)` unit with its release intent — never a side effect of unrelated work | every future dependency bump (S7's own rule) |
| `@earendil-works/pi-coding-agent` stays a peer whose floor is a range the host resolves; its resolution moves only through lock refreshes inside the floor's range, and a host **code adoption** is always #1119-shaped (its own unit) | future host-version work |
| `@gtrabanco/pi-nan-provider` stays compile-time of the preset's generator; a provider release that moves a recorded cell re-derives the artifact through `scripts/derive-model-facts.ts` — never a hand edit | future NaN preset work |
| The qdiv0 preset's `pi-qdiv0-unlimited` devDep stays a deliberate pin whose bump is its own unit (the drift the umbrella did not cover) | future qdiv0 preset work |

## Applicable tests

No new test — the change is manifest pin values plus one lock regeneration,
and every rule it must satisfy already has an owner-backed check. The derived
set (`runner test-impact`) is computed at P4; the suites that carry the weight:

- `scripts/pin-watch.test.ts` and `scripts/version-parity-gate.test.ts` — the
  drift evaluator and both parity halves (unchanged here; root-gate run).
- `packages/pi-nan-agentic-workflow/test/embed-transport.test.ts` (O9) and
  `test/model-facts.test.ts` — the O9 literal and the materiality core.
- `packages/pi-qdiv0-agentic-workflow/test/catalog-parity.test.ts` (and its
  `model-facts.test.ts` matrix) — the qdiv0 affected differential (lock-only).
- `packages/agentic-workflow`'s and `packages/agentic-workflow-schema`'s
  suites — the typebox and ajv consumer differentials.

## Known pre-existing issues

- **`version-parity-gate --pins` never checks a `devDependency`** (the gate
  header's scope statement; #777's E2a–E2c record; #881 carries the wired-flag
  defect). Three of this unit's five manifest slices are devDependencies,
  invisible to `--pins`; only the typebox slice is `dependencies`. **does-not-affect**
  the deliverable — `pin-watch` is the gate that saw them; S8 names the half
  that applies. Repairing the gate is #881's own unit.
- **The seventh drift line, before D2** (`pi-qdiv0-unlimited` 1.11.4 → 1.12.0, published
  2026-12-28T18:59Z): excluded by S11's fence as written. **Owner decision D2
  (2026-12-29) moves the fence deliberately** — the line folds in as S12
  (Q2 answer B). This row records the pre-decision state; the fence's edit is
  the D2 row itself.
- **Pin-literal drift check gap**: the O9 literal and the qdiv0 snapshot's
  `@n` provenance comments re-state governed values in prose — both machine-
  checked today only by their own suites, not by `rendered-facts@1`. **does-not-affect**
  this unit's deliverable; recorded per the restatement rule if the sweep
  reads them (the sweep's re-trigger condition).
- **Session-ambiguity memory degradation** — `runner memory probe` answered
  `degraded: session-ambiguity` at the cut. **does-not-affect** any
  deliverable; recorded per the memory protocol.

## Tasks

- P1 — Cut this unit doc with the frozen ledgers, register the `## Fixes` row
  through the writer, and run the pre-execution normalizers (validator:
  `agentic-workflow unit-doc 1150-pin-drift-fold validate` prints
  `ok: true` and `agentic-workflow phase-lint docs/fix/1150-pin-drift-fold/SPEC.md`
  prints `verdict PASS`)
  (Implements: S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11)
  - Relevant files: docs/fix/1150-pin-drift-fold/SPEC.md, docs/pre-spec/2026-12-28-1150-pin-drift-fold.md
- P2 — Move the four exact pins (`typebox` in the crate, `ajv` in the schema
  package, `@gtrabanco/pi-nan-provider` in the NaN preset,
  `pi-qdiv0-unlimited` in the qdiv0 preset) and refresh the lock's host-peer
  resolution to 1.12.0 (D1); regenerate the workspace lock and prove the lock
  shape in a `mktemp -d` fixture before the live tree (validator:
  `bun install --frozen-lockfile` exits 0 and `bun scripts/pin-watch.ts --check`
  exits 0)
  (Implements: S1, S2, S3, S4, S5, S6, S10, S12, S13)
  - Relevant files: packages/agentic-workflow/package.json, packages/agentic-workflow-schema/package.json, packages/pi-nan-agentic-workflow/package.json, packages/pi-qdiv0-agentic-workflow/package.json, ./bun.lock
- P3 — Ship the release intent with the windows' materiality records, the
  NaN + qdiv0 declarations (validator: `bun scripts/lint-changeset.ts
  .changeset/1150-pin-drift-fold.md`
  exits 0)
  (Implements: S7, S9, S12)
  - Relevant files: .changeset/1150-pin-drift-fold.md
- P4 — Verify the reproducers, both gate halves, the capability records'
  immateriality (NaN + qdiv0), the O9 and provenance-pin companions, and the
  per-package differentials (validator: `bun scripts/pin-watch.ts --check` exits
  0 fully green and
  `bun scripts/version-parity-gate.ts --pins` exits 0 and
  `bun run check:model-facts` in `packages/pi-nan-agentic-workflow` prints
  `immaterial`)
  (Implements: S1, S2, S3, S4, S5, S6, S8, S9, S12, S13)
- P5 — Docs and state: projections through their emitter, session-log fragment
  through `journal write`, then the single PR carrying `Closes #1150`
  (validator: `agentic-workflow docs-generate --check` exits 0 and
  `agentic-workflow roadmap-settle` prints `verdict: PASS`)
  (Implements: S8, S11)
  - Relevant files: docs/fix/1150-pin-drift-fold/SPEC.md, docs/ROADMAP.md

### Planning evidence

One row per Engineering claim (the closed column order and vocabularies are
owned by `skills/pre-execution-review/references/LEDGERS.md`).

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | registry | the three exact-pin targets are the registry's `latest`: `typebox` `1.4.13` (published 2026-12-27T08:56Z), `ajv` `8.21.0` (published 2026-12-26T17:40Z), `@gtrabanco/pi-nan-provider` `1.11.0` (published 2026-12-22T20:45Z) | `npm view <pkg> version` + `time --json`, fetched 2026-12-29 | current | O1, O2, O3 |
| PE-002 | registry | the host's newest in-major release admitted by the floor `>=1.1.0` is `1.12.0` (published 2026-12-25T18:51Z); the lock resolves `1.10.0` | the same `time` payload; `bun.lock:298` | current | O4 |
| PE-003 | repository | the drift is real at the cut HEAD `27826f00e`: `pin-watch --check` reports the six slice lines **plus a seventh** (`pi-qdiv0-unlimited` 1.11.4 → 1.12.0) and `VERDICT: DRIFT` | run 2026-12-29 (E2) | current | O1–O6 |
| PE-004 | tool-behaviour | `version-parity-gate.ts --pins` compares exact `dependencies` pins only; the typebox slice fails it today (`GATE REJECTION — dependency-pin-drift`, VERDICT: FAIL), so the landing PR's S8 half is red until P2 | E2's `version-parity-gate.ts --pins` run; `scripts/version-parity-gate.ts:26-27` (the header's scope statement) | current | O5 |
| PE-005 | repository | the typebox consumer surface is two crate modules using only plain `Type.*` builders + `Compile`; the 1.4.11–1.4.13 window's code changes are IriReference fragment rejection, UniqueItems `-0` normalization, Value.Convert/Hash/Pointer/Diff fixes, and StringPattern line terminators | upstream `changelog/1.4.0.md` at tag 1.4.13, read 2026-12-29 (E4); `rg -n 'from "typebox"' packages/agentic-workflow/src` → envelope.ts + structure-schema.ts | current | O7 |
| PE-006 | repository | the ajv consumer surface is the schema package's 16 test files; `rg -ln ajv packages/agentic-workflow-schema/src` → 0 hits; the 8.21.0 window is three fixes (keywords after a passing `$dynamicRef`/`$recursiveRef`, prototype-like data keys, `valueOf`/`toString` throws) — none on a compiled-schema path the tests exercise | the ajv v8.21.0 release body, read 2026-12-29 (E4); the rg receipt | current | O7 |
| PE-007 | repository | the provider 1.10.9 → 1.11.0 window's facts data is unchanged: `NAN_GENERATED_MODELS`/`MODEL_FACTS`/`MANUAL_OVERRIDES` differ whitespace-only (modelCount 25 in both); the window adds the GPU tool family (`src/gpu/`, 9 files) + `/nan-gpu` command, surfaced through registration, not through `NAN_MODEL_FACTS` | tarball diff 1.10.9 vs 1.11.0, run 2026-12-29 (E5); `rg -n "NAN_MODEL_FACTS" prov 1.11.0/src/model-facts.ts` | current | O6, O8 |
| PE-008 | repository | the peer-floor resolution route is a lock refresh — `pin-watch.ts`'s own peer rule: "a peer is never a manifest bump: its floor is a range the host resolves"; drift is judged "inside the lock's own major (a major is an owner decision)" | `scripts/pin-watch.ts:27-36,473-489` | current | O4 |
| PE-009 | repository | an open host-delta issue #1119 (`pi-host-delta-1-11-0-migration`, status `idea`) owns the 1.10.0→1.11.0 code-adoption window and names a provider companion move to 1.10.10 — slices 3–6 (lock refresh) and slice 4 (1.11.0 jump) interact with it | issue #1119 body read 2026-12-29 (E3); docs/ROADMAP.md:340 | current | O10 |
| PE-010 | environment | the toolchain in this worktree: bun 1.5.0, pi 1.12.0 on PATH (the installed host is already ahead of the lock), engram 3.9.0 answering; schema-dist absent (gitignored build output) — built at P4 before the gates | `setup-env --check` at the cut (E0) | current | O4 |
| PE-011 | repository | `pi-qdiv0-unlimited@1.12.0` published 2026-12-28T18:59:03Z, four minutes before the umbrella issue filed (19:03Z) — the seventh line is a post-filing sweep artifact, not a slice | registry `time` payload (E1) | current | O10 |

### Obligations

One row per normative behaviour, compatibility invariant, affected use case and
required failure state (shape owned by
`skills/pre-execution-review/references/LEDGERS.md`).

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 | the crate's `typebox` pin never lags the registry's latest release | P1 | P2 | execute-phase | `rg -c '"typebox": "1.4.13"' packages/agentic-workflow/package.json` matches 1 | the E line quoting the run | verified |
| O2 | S2 | the schema package's `ajv` devDep never lags the registry's latest release | P1 | P2 | execute-phase | `rg -c '"ajv": "8.21.0"' packages/agentic-workflow-schema/package.json` matches 1 | the E line quoting the run | verified |
| O3 | S4 | the NaN preset's `@gtrabanco/pi-nan-provider` pin never lags the registry's latest release | P1 | P2 | execute-phase | `rg -c '"@gtrabanco/pi-nan-provider": "1.11.0"' packages/pi-nan-agentic-workflow/package.json` matches 1 | the E line quoting the run | verified |
| O3b | S12 | the qdiv0 preset's `pi-qdiv0-unlimited` pin is moved by this unit (D2) | P1 | P2 | execute-phase | `rg -c '"pi-qdiv0-unlimited": "1.12.0"' packages/pi-qdiv0-agentic-workflow/package.json` matches 1 | the E line quoting the run | verified |
| O4 | S3, S5, S6, S13 | the three Pi packages' host peer resolutions move to 1.12.0 inside the floor's major, manifests untouched, installable frozen | P1 | P2 | execute-phase | `rg -c 'pi-coding-agent@1\.12\.0' bun.lock` matches ≥3 and `bun install --frozen-lockfile` exits 0 | the E line with both results | verified |
| O5 | S8, S7 | the release intent declares the consuming packages and the content half accepts it in place of a hand version bump; the `--pins` half passes on the landing PR | P1 | P3 | execute-phase | `bun scripts/lint-changeset.ts .changeset/1150-pin-drift-fold.md` exits 0 · `bun scripts/version-parity-gate.ts --content --base origin/main` exits 0 · `bun scripts/version-parity-gate.ts --pins` exits 0 after P2 | the three E lines with their verdicts | verified |
| O6 | S4 | the recorded capability artifact answers immaterial at the new pin: the generator answers and the file is byte-identical to the cut | P1 | P4 | execute-phase | `bun run check:model-facts` in `packages/pi-nan-agentic-workflow` exits 0 and the normalized verdict is `immaterial`/`identical`; `git diff --exit-code packages/pi-nan-agentic-workflow/src/model-capabilities.generated.ts` exits 0 | the E line with the generator's line and the `git diff --exit-code` exit | verified |
| O7 | S9 | every window's materiality is read and recorded in the release intent, separating what matters from what does not | P1 | P3 | execute-phase | `rg -c '1\.4\.13' .changeset/1150-pin-drift-fold.md` matches ≥1 and the changeset body names each window's changed surface and the consumer's unreachable reach | the E line quoting the changeset's window sections | verified |
| O8 | S4, S9 | the O9 pin-literal companion moves with the pin, no assertion weakened (IR3) | P1 | P4 | execute-phase | `rg -n '1\.10\.9' packages/pi-nan-agentic-workflow/test/embed-transport.test.ts packages/pi-nan-agentic-workflow/src/pi-nan-provider.d.ts` → 0 hits; `bun test packages/pi-nan-agentic-workflow/test/embed-transport.test.ts` exits 0 | the E lines with both results | verified |
| O9 | S8, S11 | every sweep-visible drift line is resolved — `pin-watch --check` exits 0 with all seven lines green (D1+D2) | P1 | P4 | execute-phase | `bun scripts/pin-watch.ts --check` exits 0, no `drift:` line | the E line quoting the run | verified |
| O10 | S13, S7 | the #1119 interaction is recorded: the code-adoption window stays theirs (D1), the provider pin's route is this unit's 1.11.0 move | P1 | P4 | execute-phase | decisions.md carries the D-rows naming the owner for each window | the D-rows | verified |
| O11 | S12 | the qdiv0 recorded capability artifact answers through its own generator and its suites pass on the moved pin | P1 | P4 | execute-phase | `bun run check:model-facts` in `packages/pi-qdiv0-agentic-workflow` exits 0; `bun run test` in `packages/pi-qdiv0-agentic-workflow` exits 0 | the two E lines | verified |

## Triaged steps

> Verbatim from `runner unit-route --triage 1150-pin-drift-fold` after the doc
> was cut (2026-12-29):

```text
TRIAGE — 1150-pin-drift-fold (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/1150-pin-drift-fold
relay-seam: ask (relay.seam; absent = relays) — the question stays open
relay-next: create .agentic-workflow/relays/1150-pin-drift-fold/ (charter → docs/fix/1150-pin-drift-fold/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 1150-pin-drift-fold P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/1150-pin-drift-fold/status.md then agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/1150-pin-drift-fold", leg: "1") as the final action · legs: 6 = 5 phases + 1 coherence review · final duty (coherence-review leg): push the branch, open the PR with `Closes #<issue>` and the unit doc as verification record, post the `/review-change` receipt at the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, and run `runner relay check 1150-pin-drift-fold` to PASS before writing `State: Complete`
```

The triage block's `relay: bootstrap-needed` line routes one ask to the owner
(relay legs or inline phases) before any execution hand-off — recorded as Q3
in `decisions.md`, still open pending the owner's answer. The step list
(`Steps:`/`Skipped:`/`Budget:`) is the authoritative one; the fused design/plan
pass marker is absent because the design ask already ran one turn earlier
(the ask was the design step's own output; `plan` remains a distinct step
whose carrier is this section's task list).

## Findings

No OPEN row at the cut: nothing has been persisted by `review-change` or
`triage-issue` yet.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-28, the issue, verbatim (the forge body as read 2026-12-29
  through `forge-read`; the six slices, the landing-order rule, the out-of-scope
  fence and the five watched manifests are quoted in S1–S11 above).
- **L2** — 2026-12-28, the invocation, verbatim: `--from-issue #1150` — the lane
  opened by the owner with the branch/worktree already prepared
  (`fix/1150-pin-drift-fold` at `27826f00e`, clean worktree, no unit folder).
- **E0** — 2026-12-29, `runner memory probe` · exit 0 · `MEMORY PROBE —
  degraded` (session-ambiguity: 4+20 findings; engram 3.9.0 answering on every
  other check) — degraded recorded, not blocking.
- **E1** — 2026-12-29, `npm view <pkg> time --json` for the five moved targets ·
  exit 0 · the publish dates of PE-001/PE-002/PE-011 receipted (typebox 1.4.13,
  ajv 8.21.0, provider 1.11.0, pi-coding-agent 1.11.0/1.12.0,
  pi-qdiv0-unlimited 1.12.0).
- **E2** — 2026-12-29, `bun scripts/pin-watch.ts --check` at `27826f00e` · exit
  1 · seven `drift:` lines (slices 1–6 plus the seventh `pi-qdiv0-unlimited`
  line) and `VERDICT: DRIFT` — the frozen failure corpus.
- **E3** — 2026-12-29, `forge-read issue 1119` · exit 0 · the open host-delta
  migration's body read: the code-adoption window, the provider companion move
  to 1.10.10, the PI_DELTA six-stage method — the #1119 interaction's receipt.
- **E4** — 2026-12-29, the upstream windows read: typebox `changelog/1.4.0.md`
  at tag 1.4.13 (1.4.11–1.4.13 revisions.name), the ajv v8.21.0 release body,
  the pi v1.11.0/v1.12.0 release bodies · exit 0 · materiality receipts in PE-005/006/PE-002.
- **E5** — 2026-12-29, the provider tarball diff 1.10.9 → 1.11.0 (`npm pack` ×
  2, `diff -rq`) · exit 0 · facts layers whitespace-only (modelCount 25 both);
  +9 files under `src/gpu/`; GPU tools + `/nan-gpu` command — PE-007's receipt.
- **P1a** — 2026-12-29, the pre-spec written
  (`docs/pre-spec/2026-12-28-1150-pin-drift-fold.md`), the unit doc cut from
  the fix template, `runner unit-doc 1150-pin-drift-fold validate` · exit 0 ·
  `ok: true`; `runner phase-lint docs/fix/1150-pin-drift-fold/SPEC.md` · exit 0
  · `verdict PASS` (fingerprint `5d297827…`); the AC hash computed
  (`82bf09ec…`).
- **P1b** — 2026-12-29, `roadmap fixrow` wrote the `## Fixes` row
  (`Receipt: pass`, `1128ac40`), `docs-generate` re-emitted the projection and
  `docs-generate --check` · exit 0 · `verdict: PASS`; triage ran and its block
  pasted verbatim.
- **E6** — 2026-12-29, the lock-shape fixture (`mktemp -d` mirror of the pin
  commit): the four manifests moved, then `bun install --lockfile-only` and
  `bun update @earendil-works/pi-coding-agent` → the crafted `bun.lock` accepted
  by `bun install --frozen-lockfile` · exit 0 · `611 packages installed`; the
  fixture `bun scripts/pin-watch.ts --check` · exit 0 · `pins checked: 37`,
  no `drift:` line, `VERDICT: PASS (degraded)` (the `@gtrabanco/pi-core`
  registry-degraded notice only).
- **E7** — 2026-12-29, the four exact pins moved and the lock refreshed: `rg -c`
  `'"typebox": "1.4.13"'` · 1; `'"ajv": "8.21.0"'` · 1;
  `'"@gtrabanco/pi-nan-provider": "1.11.0"'` · 1;
  `'"pi-qdiv0-unlimited": "1.12.0"'` · 1; `bun install --frozen-lockfile` at the
  root · exit 0 · `611 packages installed` (O1–O4, O11).
- **E8** — 2026-12-29, the host peer refresh (D1): `rg -c
  'pi-coding-agent@1\.12\.0' bun.lock` · 1; `rg -c 'pi-coding-agent@1\.10\.0'
  bun.lock` · 0 (none); `rg -c '"@earendil-works/pi-coding-agent": ">=1\.1\.0"'
  bun.lock` · 3 (the three peer-declaring importer entries keep the floor);
  `git diff origin/main -- packages/pi-agentic-workflow/package.json
  packages/pi-nan-agentic-workflow/package.json
  packages/pi-qdiv0-agentic-workflow/package.json` leaves 0 `pi-coding-agent`
  lines moved (only the two devDep pins moved — O4).
- **E9** — 2026-12-29, `bun scripts/pin-watch.ts --check` at the pin commit ·
  exit 0 · `pins checked: 37`, no `drift:` line, `VERDICT: PASS (degraded)` —
  all seven lines green (O9); `bun scripts/version-parity-gate.ts --pins` · exit
  0 · `exact pins checked: 4`, `VERDICT: PASS` (O5, the half that is red at the
  cut — E2).
- **P2a (plan repair)** — 2026-12-29, AC5's `rg -c 'pi-coding-agent@1\.12\.0'
  bun.lock` ≥3 literal was born unsatisfiable at the cut: a bun lock carries
  one package entry per resolved host (every prior host refresh — `98963a86f`
  1.7.0→1.8.0 — shows the same single-entry shape; a peer entering through bun
  auto-install, per `scripts/pin-watch.ts:27-36`). Repaired per the design
  step's ownership (DESIGN.md §Fixed output contract: an AC change after the
  freeze is a plan repair): AC5 now states the checkable reality — ≥1 host
  entry at 1.12.0, 0 at 1.10.0, the three peer-declaring importer entries at
  `>=1.1.0`, the peer lines byte-unchanged. Same repair re-derived the
  `ac-hash:` frontmatter line: the pin carried `82bf09ec…` (a trimmed-body
  digest), while the runner's own `section-hash` op hashes `sectionText`'s
  untrimmed body → recomputed `da54990b…`, `scaffold-contract authoring`
  `acceptance.state: match`, verdict `SCAFFOLD OK`; `unit-doc 1150-pin-drift-fold
  validate` · `ok: true`.
- **E10** — 2026-12-29, the release intent written at
  `.changeset/1150-pin-drift-fold.md` (commit `fcd304f4f`) declaring the four
  consuming packages `patch` (crate, schema, NaN preset, qdiv0 preset) with
  per-window materiality records; `bun scripts/lint-changeset.ts
  .changeset/1150-pin-drift-fold.md` · exit 0 · `ok 1150-pin-drift-fold.md`;
  `bun scripts/version-parity-gate.ts --content --base origin/main` · exit 0 ·
  `VERDICT: PASS` — every triggered package answers `changeset-intent`
  (O5, O7).
- **E11** — 2026-12-29, the qdiv0 window's record: tarball diff
  `pi-qdiv0-unlimited` 1.11.4 → 1.12.0 · exit 0 · the model-facts table gains
  two catalog-only unlimited models (`unlimited:qwen/qwen4-35b-hermes`,
  `unlimited:qwen/qwen4-35b-opencode`), the runtime restructures (new
  `src/catalog-entry.ts` + `src/qdiv0-catalog.ts`, SDK-update helpers dropped)
  — none of the 15 routed cells moves, so `bun run check:model-facts` in
  `packages/pi-qdiv0-agentic-workflow` · exit 0 · `derive-model-facts:
  immaterial` (O11); `bun run test` in that package · exit 0 · `77 pass`
  (O11).
- **E12** — 2026-12-29, P4 reproducers and gate halves re-run: `bun install
  --frozen-lockfile` at the root · exit 0 · `Checked 638 installs across 747
  packages (no changes)` (AC6); `bun scripts/pin-watch.ts --check` · exit 0 ·
  `pins checked: 37`, no `drift:` line, `VERDICT: PASS (degraded)` — the
  `@gtrabanco/pi-core` registry E404 notice only (O9, AC11); `bun
  scripts/version-parity-gate.ts --pins` · exit 0 · `exact pins checked: 4`,
  `VERDICT: PASS` (O5, AC1); `bun scripts/lint-changeset.ts
  .changeset/1150-pin-drift-fold.md` · exit 0 · `ok` (AC7); `bun
  scripts/version-parity-gate.ts --content --base 27826f00e` · exit 0 ·
  `VERDICT: PASS` — every triggered package answers `changeset-intent` (AC7);
  `git diff --name-only 27826f00e...HEAD` names only the declared manifests,
  `bun.lock`, the release intent, this unit's docs, the pre-spec, the two
  journal fragments and `docs/generated/units.md` (AC11).
- **E13** — 2026-12-29, the capability records and their companions: `bun run
  check:model-facts` in `packages/pi-nan-agentic-workflow` · exit 0 ·
  `derive-model-facts: immaterial — src/model-capabilities.generated.ts matches
  @gtrabanco/pi-nan-provider@1.11.0` (O6, AC9); `git diff --exit-code` on that
  artifact · exit 0 · silent (AC9); `rg -c '1\.10\.9'
  packages/pi-nan-agentic-workflow/test
  packages/pi-nan-agentic-workflow/src/pi-nan-provider.d.ts` · 0 hits (O8,
  AC9); `bun run check:model-facts` in
  `packages/pi-qdiv0-agentic-workflow` · exit 0 · `derive-model-facts:
  immaterial` (O11, AC10).
- **E14 (P4 differentials)** — 2026-12-29, the per-package suites at the moved
  pins: `bun run test` in `packages/agentic-workflow-schema` · exit 0 ·
  `1287 pass / 0 fail` (70 files, ajv 8.21.0 — AC6 differential); `bun run
  test` in `packages/pi-agentic-workflow` · exit 0 · `1054 pass / 0 fail` (81
  files) + `RUNNER-SUBCOMMANDS — pass: 87 names`; `bun run test` in
  `packages/pi-nan-agentic-workflow` · exit 0 · `139 pass / 0 fail` (11 files)
  + `immaterial`; `bun run test` in `packages/pi-qdiv0-agentic-workflow` ·
  exit 0 · `77 pass / 0 fail` (7 files) + `immaterial`; `bun run typecheck` in
  `packages/agentic-workflow` · exit 0 · `No type errors in 452 files`; `bun
  test packages/agentic-workflow/test/embed-transport.test.ts` · exit 0 ·
  `12 pass` (O8's companion case); `bun test
  packages/agentic-workflow/test/model-facts.test.ts` · exit 0 · `25 pass`;
  `bun test packages/pi-qdiv0-agentic-workflow/test/catalog-parity.test.ts` ·
  exit 0 · `7 pass`; `bun test
  packages/pi-qdiv0-agentic-workflow/test/model-facts.test.ts` · exit 0 · `10
  pass`.
- **E15 (crate suite differential)** — 2026-12-29, `bun run test` in
  `packages/agentic-workflow` (213 suites) · exit 0 · every suite PASS on
  `typebox@1.4.13`; one pre-existing timing flake surfaced under full-pool
  load and was retried green by the root gate's own solo retry —
  `doc.docops.test.ts` (the S11 option-grammar case compares exact `stderr`
  bytes, and the 250ms feedback `start`/`done` lines leak onto it when the
  box is loaded) — plus one `TEST TIMEOUT` solo retry
  (`review-due-ban.test.ts`) and one suite-bound solo retry
  (`doc.structure.test.ts`). Every case green standalone (3 standalone runs of
  `doc.docops.test.ts` · exit 0 · 37 pass), the crate `src/` untouched by this
  unit (`git diff --name-only 27826f00e -- packages/agentic-workflow/src` →
  none), and none of them is the unit's deliverable — recorded, not a
  blocker. The derived set from `runner test-impact --base 27826f00e` (verdict
  `targeted`, 18 suites) was run through the same root gate and is covered by
  E14/E15 plus `bun test tests/pin-watch.test.ts
  tests/workspace-lock-policy.test.ts` · exit 0 · `71 pass`.
- **E16 (P5 — docs, state and the landing PR)** — 2026-12-29, the projection
  re-emitted through its emitter (`docs-generate` · `1 written · 2 unchanged`,
  `docs-generate --check` PASS); the reading-coverage ledger row this unit's
  pre-spec owes (`docs/fix/646-docs-skills-reconciliation/second-read.md`,
  same repair the 1138/1102 rows record — `tests/reading-coverage.test.ts` ·
  6 pass); the branch integrated `origin/main` twice and both times the
  emitter-owned `docs/generated/units.md` conflict was resolved by re-running
  the emitter, never by hand; the full local gate at the head · exit 0 ·
  `local-gate: PASS — 22 step(s)`; the site built (`bun run --cwd apps/site
  build`) and the crate's emitted CLI plus compiled binary present
  (`bun run --cwd packages/agentic-workflow build`, `build:compile`), so
  `site-doctor` and `bench-aot` answer green; the branch pushed and PR #1160
  opened (`Closes #1150`, this unit doc as the verification record);
  `runner review-receipt emit --pr 1160 --head 1679ebcd10134a264c899870b5e94a3d7b578294
  --scope-base origin/main` · exit 0 · `receipt current at
  1679ebcd10134a264c899870b5e94a3d7b578294`; `runner relay check
  1150-pin-drift-fold` · exit 0 · `verdict: PASS`.

## Next

complete — P1–P5 done, the PR carries the verification record, the review
receipt is current at the head.

## References

- Closes #1150
- Supersedes #1143 #1144 #1145 #1146 #1147 #1148

Issue [#1150](https://github.com/gtrabanco/agentic-workflow/issues/1150)
(supersedes [#1143](https://github.com/gtrabanco/agentic-workflow/issues/1143),
[#1144](https://github.com/gtrabanco/agentic-workflow/issues/1144),
[#1145](https://github.com/gtrabanco/agentic-workflow/issues/1145),
[#1146](https://github.com/gtrabanco/agentic-workflow/issues/1146),
[#1147](https://github.com/gtrabanco/agentic-workflow/issues/1147),
[#1148](https://github.com/gtrabanco/agentic-workflow/issues/1148)) · the watch
that filed them, issue [#219](https://github.com/gtrabanco/agentic-workflow/issues/219)
(`scripts/pin-watch.ts`, feature 67 AC2) · the same drift class' precedents,
[#1102](https://github.com/gtrabanco/agentic-workflow/issues/1102),
[#777](https://github.com/gtrabanco/agentic-workflow/issues/777),
[#875](https://github.com/gtrabanco/agentic-workflow/issues/875),
[#484](https://github.com/gtrabanco/agentic-workflow/issues/484) · the host
absorption method, `docs/workflow/PI_DELTA.md` · the version-bump rule,
`docs/workflow/PACKAGES.md` (Version bumps).

## Branch

`fix/1150-pin-drift-fold` — the worktree the owner created at
`.worktrees/fix-1150-pin-drift-fold`.

## Depends on

none — independent of every open unit; interacts with #1119 only through O10's
recorded route (the host code-adoption window stays theirs).

## Regression scope

| Scenario | Verified by |
|---|---|
| The crate still typechecks and its suites pass on `typebox@1.4.13` | `packages/agentic-workflow`'s suite (P4 differential) |
| The schema package's suites stay green on `ajv@8.21.0` | `bun run test` in `packages/agentic-workflow-schema` (P4) |
| The preset's recorded capability artifact is unchanged by the provider bump | `bun run check:model-facts` answers `immaterial` and the file is byte-identical (O6) |
| A fresh checkout stays installable from the committed lock | `bun install --frozen-lockfile` at the repo root exits 0 (O4) |
| The pins this unit does not touch keep their resolutions | the lock diff names only the moved entries and their importer specs (P2 fixture) |
| The three Pi packages' peer floors and their verified-baseline record stay consistent | `packages/pi-agentic-workflow`'s suite carries the verified-baseline check (P4) |
| The scheduled watch and the PR gate halves agree on what this unit resolved | `bun scripts/pin-watch.ts --check` reconciled line-by-line (O9) and `bun scripts/version-parity-gate.ts --pins` exits 0 |
| The qdiv0 preset's recorded artifact is unchanged by the pin move | `bun run check:model-facts` in `packages/pi-qdiv0-agentic-workflow` exits 0 and its suites pass (O11) |
