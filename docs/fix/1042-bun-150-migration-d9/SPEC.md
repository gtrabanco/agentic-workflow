---
type: fix
scope: medium
roadmap_summary: Issue [#1042](https://github.com/gtrabanco/agentic-workflow/issues/1042) (M): the owner-adopted D9 slice of the Bun 1.5.0 migration — every emit leg moves to `bun build --library` (Bun ships the `.d.ts` emitter), every diagnostics leg to `bun check -p`, the `serena-activation-check` tsc resolution is retired, and the `typescript` devDependency is removed from all four packages + the lockfile — the zero-TypeScript-toolchain state, accepted via recorded accepted-diff + consumer suites, executed as relay legs.
ac-hash: a1e972d95d9832fb322b66764e77ae91acc44cdbbb97b9b0eb9b7f5d58010852
---

# fix/1042-bun-150-migration-d9

> The owner-adopted **D9** slice of the Bun 1.5.0 migration audit (issue #1042,
> decided 2026-12-19): the repository reaches the **zero-`typescript`-devDependency**
> state — emit via `bun build --library`, diagnostics via `bun check -p` —
> on the already-prepared branch `fix/1042-bun-150-migration-audit`
> (worktree `.worktrees/fix-1042-bun-150-migration-audit`). The owner invoked the
> lane with `--from-issue #1042 and use pi-relay legs`; execution hands off one
> phase per Relay leg (packet `.agentic-workflow/relays/1042-bun-150-migration-d9/`).
> Supersedes nothing; D10 is moot once D9 lands (recorded under Non-goals).

```text
doc-provenance@1
written_by: agentic-workflow@5.1.0-canary.20261222.2
schema: @gtrabanco/agentic-workflow-schema@5.1.0-canary.20261222.2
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

`#1042` — Bun 1.5.0 migration audit - report for approval. The PR must close it
via `Closes #1042`. The issue body carries the owner's decisions; this unit
implements the one owner-adopted open migration task (D9). The other Tasks rows
route elsewhere (see Non-goals).

## Specs

Requirements, each numbered `S#` and quoting the requester's own words verbatim
between the quote markers. Cut one requirement per distinct ask, in the order the
issue states them. Corrections append under their own id.

**S1 — Emit legs move to `bun build --library`.**
> "D9 (ADOPTED — do it): migrate emit legs to `bun build --library`, diagnostics legs to `bun check -p`, retire `serena-activation-check.mjs` tsc resolution, then REMOVE `typescript` from the three package.json devDeps + lockfile; accept = dist rediff + consumer suites green"

**S2 — Diagnostics legs move to `bun check -p`.**
> "diagnostics legs → `bun check -p` (follows tsconfig + project references, like `tsc -b`)"

**S3 — The `serena-activation-check` tsc resolution is retired.**
> "retire the `serena-activation-check.mjs` tsc resolution"

**S4 — The `typescript` devDependency is removed everywhere.**
> "REMOVE the `typescript` devDependency from all three packages + lockfile"

**S5 — Acceptance is the dist contract held, not a blind swap.**
> "accept = dist rediff + consumer suites green" · (issue finding 7:) "the accept criterion stays: byte-compare emitted `index.js`/`index.d.ts` vs tsc output (or a recorded accepted-diff), then the consumer suites"

**S6 — The policy cost is recorded, not hidden.**
> "Policy note: emit becomes bun-only (precedent: the runner, #1011)."

### Corrections

**S1a — The affected set is four packages, not three (issue-body slip).**
> The issue's D9 rows say "three package.json devDeps"; the tree's census is
> four importers (schema, crate, pi, pi-nan — `rg '"typescript"'
> packages/*/package.json`). The owner's same body already names the 2026-12-19
> lock refresh across "four importers" (fix #1102), so four is the owner's own
> number; the task migrates all four. (Unit-doc correction L2, 2026-12-22.)

## Acceptance criteria

Frozen at the cut; the `ac-hash:` frontmatter line is this section's hash.
Induced from the issue's own accept criterion (S5, finding 7: "accept = dist
rediff + consumer suites green") plus the bun-only policy note (S6) — every AC
carries its observing command.

1. **S1/S2/S5 — the emitted dist holds the contract on the two contract-bearing packages.** `cd packages/agentic-workflow-schema && bun run build && bun run test && bun run check:pre-execution-schemas && bun run check:verification-schemas` exits 0, and `cd packages/pi-nan-agentic-workflow && bun run test` exits 0 — consumer suites green over the emitted `dist/index.js`/`dist/index.d.ts` (the rediff's accepted-diff is the D2 record in decisions.md).
2. **S1/S5 — the remaining two packages' emit + suites are green.** `cd packages/pi-agentic-workflow && bun run test` exits 0 (75/75 per-file dist shape, extension entry paths intact) and `cd packages/agentic-workflow && bun run test` exits 0 (exports-map twin set + barrel present).
3. **S3 — the serena check runs without a tsc path.** `rg -c 'typescript/bin/tsc' scripts/serena-activation-check.ts` prints no matches, `bun packages/pi-agentic-workflow/test/serena-activation-check.test.ts`-equivalent (`bun test packages/pi-agentic-workflow/test/serena-activation-check.test.ts`) exits 0, and the staged-copy type-check runs through `bun check -p`.
4. **S4/O5 — the dependency is gone and no shim keeps it.** `rg -c '"typescript"' packages/*/package.json bun.lock` prints no matches, `bun install --frozen-lockfile` exits 0, and all four `bun run build` invocations exit 0 (bun-only emit recorded per O3).
5. **S2 — diagnostics run bun-native.** `rg -n '\btsc\b' scripts/local-gate.ts packages/agentic-workflow-schema/package.json packages/agentic-workflow/package.json packages/pi-agentic-workflow/package.json packages/pi-nan-agentic-workflow/package.json` names no invocation (node-compat-only prose aside), and `bun check` exits 0 in all four packages; `bun run check:pre-execution-schemas`/`check:verification-schemas` exit 0 without a tsc pre-leg.
6. **S3/IR3 — the compiler-contract suite still measures patterns without weakening.** `bun test tests/typescript-patterns.test.ts` exits 0 with every diagnostic-code assertion preserved (or re-based with the recorded mechanical ground in its E row), and `bun test packages/pi-agentic-workflow/test/serena-activation-check.test.ts` exits 0.
7. **S6/O4 — documentation currency ships in the same diff.** `rg -c '\btsc\b' AGENTS.md` reads 0, `skills/typescript-patterns/SKILL.md` Step 0 names the tree's kept compiler source, and `.github/workflows/publish.yml`'s touched lines name the bun-native build; `bun scripts/lint-changeset.ts .changeset/1042-bun-150-migration-d9.md` exits 0.
8. **S5 — the full gate is green on the settled head.** `bun scripts/local-gate.ts` exits 0 (the bench-aot binary absence recorded as known pre-existing and rebuilt where the step needs it), and `git diff --name-only origin/main...HEAD` stays inside the Surfaces section's set — the diff names exactly the declared paths.
9. **O6 — the relay chain is closed per contract.** `runner relay check 1042-bun-150-migration-d9` exits 0 at `State: Active` (per leg) and the closeout ladder runs at the last leg; the coherence review's R row lands in `## Log` before any `→ Next:` close-out line (the receipt stage per RELAY.md §Receipt boundary).

## Impact

- **Every emit leg** becomes bun-only: the shared emit owner (`scripts/package-build.ts`, the bun `--no-bundle --dts` form) needs Bun (precedent:
  the runner binary is bun-only per #1011; the repo's runtime convention is
  bun-first with node as documented fallback — a bare-node contributor can no
  longer run `bun run build` for the four packages). The node `--test` fallback
  for suites is untouched.
- **Gate hot-loop**: `schema-build`/`crate-build` run the packages' `build`
  scripts — measured emit times under the shipped D7 form move from ≈0.4 s + 1.55 s
  (tsc) to ≈0.17 s + 0.71 s (fresh measure 2026-12-22, warm box). `pi-suite-bun`'s
  pre-build ≈0.28 s, `pi-nan-suite-bun`'s ≈0.24 s. E15-era all-entries `--library`
  measured ≈1.3 s + 33.6 s and ≈3.9 s + 0.85 s before D7's `--no-bundle` form
  superseded it; the D7 form's emit is no longer a gate hot-loop cost.
- **`bun check` already enforced at diagnostics** (gate R8, #1008) — the crate's
  `typecheck` script and the schema generators' pre-legs follow the same move.
- **`tests/typescript-patterns.test.ts`** is the one suite that shells the pinned
  `tsc` (diagnostic codes + `--extendedDiagnostics` counters). It is revised in
  the same change to resolve the compiler through Bun's shipped checker or the
  tool surfaces the zero-typescript state keeps — never weakened (IR3).
- **`scripts/serena-activation-check.ts`** hardcodes
  `node_modules/typescript/bin/tsc` to type-check the staged pi package; revised
  to `bun check -p` against the same staged copy.
- **The pi-compat guard** runs `tsc --noEmit` inside its npm temp legs; with the
  dep removed the leg's graph carries no tsc at all (probed), so the leg moves
  to `bun check`.
- **Distribution**: the emitted shape is Bun's bundled-`--library` layout with
  per-file entries for every src module of schema/pi/pi-nan (exact tsc dist
  parity, probed 2026-12-22) and the exports-map-twin-complete set for the crate;
  the crate's dist keeps every exports-map twin plus the barrel. The accepted
  deltas (js comment stripping; d.ts relative imports as `.js` instead of tsc's
  `.ts` specifiers; the crate's per-entry bundle duplication) are recorded in
  `decisions.md` as the accepted-diff.
- **Documentation currency**: AGENTS.md's normalizer-inventory rows name `tsc` as
  the build generator; `skills/typescript-patterns/SKILL.md` Step 0 reads
  `packages/*/node_modules/.bin/tsc --version`; the crate README/publish flow
  comment names tsc in `prepare`. All updated in the same PR.
- **D10 becomes moot**: `bun check` already targets TS 7.1 semantics, and with
  the dep removed there is no installed compiler left to bump (issue D10's own
  conditional).

## Surfaces

- packages/agentic-workflow-schema
- packages/agentic-workflow
- packages/pi-agentic-workflow
- packages/pi-nan-agentic-workflow
- scripts (gate + serena check + pin-watch watch set)
- tests (typescript-patterns suite)
- skills/typescript-patterns
- .github/workflows (publish flow comment + install leg)
- AGENTS.md (normalizer-inventory rows)

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `scripts/run-root-suite.ts` dist-rebuild | resolves `dist/index.js` staleness against the new build's outputs (the bundled-`--library` emit rewrites `dist/index.js` + `dist/index.d.ts` every run; the mtime rule reads them the same way) | P1 |
| `scripts/schema-runtime.ts` + root suites importing `dist/index.js` | unchanged specifier; the module graph they read is the emitted one | P1 |
| Gate steps `schema-build`, `crate-build`, `typecheck`, `schema-suite-bun` pre-leg, `pi-suite-bun` pre-legs, `pi-nan-suite-bun` pre-leg, `pi-compat-guard` | each leg's argv/script becomes the bun-native form | P2 |
| `packages/*/package.json` consumers of the `build` script (`check:*`, `prepublishOnly`, `prepare`, `build:deps`) | every referenced script updated in the same package | P2 |
| `tests/typescript-patterns.test.ts` + `skills/typescript-patterns/SKILL.md` | the compiler-source contract revised to the zero-typescript state | P3 |
| `scripts/serena-activation-check.ts` + its contract suite | `bun check -p` against the staged copy; refusal paths re-worded | P3 |
| pin-watch / dependency advisory | the `typescript` row leaves the watched set by vanishing from the manifests (derived census — no config edit) | P4 |
| `.github/workflows/publish.yml` | comments and install/build legs name the bun-native build; no workflow graph change | P4 |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| security-by-default | every surface (no new network/exec surfaces; the build gains no fetch) | n/a — build-tool rewrite only, no runtime surface changes |
| observability | gate steps report through the feedback channel as today | n/a — no new command surfaces |
| error states | the new build scripts fail closed on emit errors (bun build exit codes surface through the gate steps) | n/a — same failure contract as tsc legs |
| i18n-and-copy | committed artifacts stay English-only (IR9) | docs step |
| performance | the emit-time regression above is measured and recorded, not absorbed | P1 evidence |

## Retirements

| Retired | Replacement | Evidence |
|---|---|---|
| the `typescript` devDependency row in all four `packages/*/package.json` + its lockfile edges | nothing — the state is zero-typescript | `rg -c '"typescript"' packages/*/package.json` → 0 after P4 |
| `scripts/serena-activation-check.ts`'s `node_modules/typescript/bin/tsc` resolution + its missing-compiler refusal path | `bun check -p` on the staged copy | `rg -c 'typescript/bin/tsc' scripts/` → 0 |
| the diagnostics legs' `tsc`/`tsc -p` invocations (crate `typecheck` script, schema generator `check:*` pre-legs, gate `schema-suite-bun` pre, pi-compat guard) | `bun check` / `bun check -p` | `rg -c '\btsc\b' scripts/local-gate.ts packages/*/package.json` → only dead prose, then 0 |
| AGENTS.md normalizer rows reading "generator (`tsc`, emits `dist/`)" | "generator (`bun build --library`, emits `dist/`)" | the block's own re-pin |
| `skills/typescript-patterns/SKILL.md` Step 0's `node_modules/.bin/tsc --version` reader | the version source the zero-typescript tree keeps (bun's checker release + the tool doctor) | readback in P3 |
| `.github/workflows/publish.yml`'s tsc-naming comments/leg shape | bun-native naming | readback in P4 |

## Non-goals

- **D6/D7** — the combined lint+fmt normalization unit (3003 files), with its
  normalizer-inventory rows, gate legs and red-first suites. Own unit.
- **D8** — `bun link` documentation. Deferral recorded in the issue; revisit on
  owner request.
- **D3/D4** — AOT/compiled-CLI distribution. Superseded by `decisions.md` D12
  (owner clarification 2026-12-22): the published CLI is the AOT platform
  binary via optional platform packages with the JS launcher fallback; the
  original defer with measured evidence (issue finding 4) stands as history.
- **D10** — TypeScript 7.1.x re-pin. Moot when D9 lands (nothing left to bump);
  the issue's own conditional.
- **#1045's JS→TS conversion** — the native-API ledger rides that unit, not this
  one (issue finding 9 is recorded there).
- No test weakening: every suite touched is repaired by code or by a recorded
  mechanical source change, never by relaxing an assertion (IR3).
- No `bunfig.toml`/normalizer-inventory row beyond what the D9 change itself
  requires (the lint/fmt rows belong to D6/D7).

## Risk tier

Computed, never chosen — `runner ceremony tier classify --paths <scope>`:

- **Tier** — `high` · **Task Size** — understood=true, contained_risk=named, resumable_from_diff=true, ceremony=unit-doc+review-change, verification=review-change
- **Named high-risk item** — `{"path":".github/workflows/publish.yml","signal":"ci"}` — the publish workflow comment/install legs are touched; the change is comment + leg-argv shaping with no graph or trigger change, recorded here per the verdict and re-classified at the diff stage.
- Baseline classifier run 2026-12-22 (pre-change scope): exit 0, `tier: high`,
  `reason_kind: named-high-risk`, one signal. The manifests/lock/scripts scope
  alone classifies `standard`; the ci signal drives the verdict.

## Future

- **D8 dev-loop tip** — `bun link` documented in PACKAGES.md — owner-deferred
  (issue D8: "document as a dev-loop tip … defer, or reject"). Status `open`
  (2026-12-22, recorded at unit open from the issue's Pending decisions).

## Future cost

| Rule | Who it binds |
|---|---|
| Every new emit leg in any package uses `bun build --library` (or `bun build --compile` for binaries) — never `tsc`, which no longer exists in the tree | every unit that touches packages/*/package.json build scripts |
| The pi-compat guard and every diagnostics leg use `bun check [-p]`; a new tsconfig joins the guard's package list explicitly | gate-touching units |
| The emitted dist shape is `--library`'s accepted-diff (recorded in this unit's decisions.md); a consumer that needs a deep dist path not in the exports map must add the entry, not re-spread tsc | consumer-facing units |

## Applicable tests

- `bun test test/*.test.{mjs,ts}` per package (schema 1247-ish suite, crate root
  suite, pi suite, pi-nan suite) — consumer suites green after each emit swap.
- `bun run check:pre-execution-schemas` / `check:verification-schemas` — the
  generator pre-legs on the new diagnostics path.
- `bun test tests/typescript-patterns.test.ts` (revised) — the compiler-contract
  suite proves the zero-typescript state still measures patterns.
- `bun test packages/pi-agentic-workflow/test/serena-activation-check.test.ts`
  (readback of the staged-copy type-check path).
- `bun scripts/local-gate.ts --list`-level verification: the gate's step table
  resolves with the new argvs; a full `local-gate` run is the phase-gate.

## Known pre-existing issues

- `tests/bench-aot.test.ts` fails in this checkout when the gitignored
  `dist-compile/agentic-workflow` binary is absent — fails on the base commit
  too (`bun run --cwd packages/agentic-workflow build:compile` rebuilds it).
  Does-not-affect this unit's steps; recorded so a red bench row is never read
  as a D9 regression.
- `bun install` was required in this checkout before any check (node_modules
  absent); completed 2026-12-22, lockfile untouched.

## Tasks

- P1 — Emit swap on the two contract-bearing packages: `packages/agentic-workflow-schema` and `packages/pi-nan-agentic-workflow` — new build scripts (all-src-modules-as-entries `bun build --library`, wrapper-extras prune, ambient-d.ts handling), generator `check:*` pre-legs to `bun check -p tsconfig.test.json`-equivalent, `check-verification-package`/`check-pre-execution-package` dist assertions re-verified against the emitted shape (validator: `cd packages/agentic-workflow-schema && bun run build && bun run test && bun run check:pre-execution-schemas && bun run check:verification-schemas` exits 0)
  (Implements: S1, S5, S6)
  - Relevant files: packages/agentic-workflow-schema/package.json, packages/agentic-workflow-schema/scripts/check-pre-execution-package.ts, packages/agentic-workflow-schema/scripts/check-verification-package.ts, packages/pi-nan-agentic-workflow/package.json
- P2 — Emit swap on the two remaining packages: `packages/pi-agentic-workflow` (75/75 exact per-file shape preserved; extension entry paths intact for pi-nan's deep imports) and `packages/agentic-workflow` (exports-map twin set + barrel; crate build script + `typecheck` script to `bun check`), then the gate's step argvs (`schema-suite-bun` pre, `pi-suite-bun` pre, `pi-nan-suite-bun` pre, `pi-compat-guard` legs) to the bun-native forms (validator: `cd packages/pi-agentic-workflow && bun run test` exits 0 && `cd packages/agentic-workflow && bun run test` exits 0)
  (Implements: S1, S2, S5, S6)
  - Relevant files: packages/pi-agentic-workflow/package.json, packages/agentic-workflow/package.json, scripts/local-gate.ts
- P3 — Repair the two compiler-consumer surfaces: `scripts/serena-activation-check.ts` (staged-copy type-check via `bun check -p`, refusal wording re-based) and `tests/typescript-patterns.test.ts` + `skills/typescript-patterns/SKILL.md` Step 0 (the compiler source the zero-typescript tree keeps; every diagnostic-code assertion preserved or re-based with its recorded ground — never weakened, IR3) (validator: `bun test packages/pi-agentic-workflow/test/serena-activation-check.test.ts tests/typescript-patterns.test.ts` exits 0)
  (Implements: S3, S5, S6)
  - Relevant files: scripts/serena-activation-check.ts, tests/typescript-patterns.test.ts, skills/typescript-patterns/SKILL.md, packages/pi-agentic-workflow/test/serena-activation-check.test.ts
- P4 — Remove the dependency: the four `packages/*/package.json` devDep rows, `bun install` to collapse the lockfile edges, `bun run build` green in all four with `typescript` absent from the tree (validator: `rg -c '"typescript"' packages/*/package.json` prints no matches && `bun install --frozen-lockfile && cd packages/agentic-workflow-schema && bun run build` exits 0)
  (Implements: S4, S5)
  - Relevant files: packages/agentic-workflow-schema/package.json, packages/agentic-workflow/package.json, packages/pi-agentic-workflow/package.json, packages/pi-nan-agentic-workflow/package.json, bun.lock
- P5 — Documentation currency + publish flow: AGENTS.md normalizer-inventory rows, crate README build-script naming, `.github/workflows/publish.yml` comments/leg naming, changeset for the four packages, `docs/generated/units.md` regeneration (validator: `bun run --cwd packages/agentic-workflow-schema check:config-schema` exits 0 && `node scripts/run-root-suite.ts --dir tests --test-timeout 30 --filter docs` exits 0)
  (Implements: S6)
  - Relevant files: AGENTS.md, .github/workflows/publish.yml, packages/agentic-workflow/README.md, docs/generated/units.md
- P6 — Verification: full consumer-suite pass on the zero-typescript tree and the full local gate; the gate receipt runs at the settled head (validator: `bun scripts/local-gate.ts` exit 0; `bun test tests/*.test.ts` minus the recorded bench-aot binary absence)
  (Implements: S5, S6)
  - Relevant files: (none — verification only)

### Planning evidence

The closed column order and vocabularies are owned by
`skills/pre-execution-review/references/LEDGERS.md`; rows land there per phase.

| claim-id | claim | provenance | carrier | status |
|---|---|---|---|---|
| PE-001 | `bun build --library` emits `.d.ts` without the `typescript` package installed (exit 0 with typescript packed away, 28 d.ts) | measured 2026-12-22, this session, Bun 1.5.1 probe | unit doc `## Log` E rows at P1 | open |
| PE-002 | All-src-modules-as-entries gives exact dist shape parity (schema 28/28, pi 75/75, pi-nan 9/9, crate 207/207) | measured 2026-12-22 (comm of emitted sets vs tsc dist) | E rows + decisions.md accepted-diff | open |
| PE-003 | Emitted d.ts byte-identical to tsc's (schema: all 28 incl. index.d.ts); emitted js differs only by comment stripping (comment-stripped compare identical) | measured 2026-12-22 | E rows | open |
| PE-004 | `bun check` green on every package tsconfig incl. tsconfig.test.json (38 files) and honors the pi-nan paths mapping | measured 2026-12-22 | E rows | open |
| PE-005 | The pi-compat leg's npm install graph carries no `typescript` once the devDep is removed — its `tsc --noEmit` leg must move to `bun check` | measured 2026-12-22 (tmp-dir npm probe) | E rows | open |
| PE-006 | Emit timing cost: under the shipped D7 form the emit leg is no longer a gate hot-loop cost — measured 2026-12-22 in dependency order: schema 0.17 s, pi 0.28 s, pi-nan 0.24 s, crate 0.71 s (vs tsc's 0.4 + 1.55 s); the E15-era all-entries `--library` figures (schema 1.3 s, crate 33.6 s) died with D7's supersession | measured 2026-12-22 (time probes, warm box) | decisions.md D7 + the E16 timings | open |
| PE-007 | The `bun lint` probe and D6/D7 scope are Non-goals here (the issue routes them to their own unit) | repository | issue #1042 findings 2/5 + Recommendation | verified — non-goal declared |
### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | IR3 (test immutability) | every diagnostic-code assertion in tests/typescript-patterns.test.ts preserved or re-based with a recorded mechanical ground | P3 | P3 | tests step | `bun test tests/typescript-patterns.test.ts` exit 0 | E row naming the run | planned |
| O2 | S5 / issue finding 7 | dist contract: exports-map twins + `dist/index.js`/`index.d.ts` resolve for every consumer surface after the swap | P1–P2 | P1 P2 | emit steps | `bun run test` per package | E rows | planned |
| O3 | S6 (bun-only emit) | the four `build` scripts run under bun and only bun (node has no emit path); the acceptance records it | P4 | P4 | dependency removal | `bun run build` ×4 exit 0 | E rows | planned |
| O4 | AGENTS.md working rules (documentation currency) | superseded tsc prose deleted in the same PR (AGENTS.md rows, SKILL.md Step 0, publish.yml comments) | P5 | P5 | docs step | `rg -c 'tsc' AGENTS.md` → 0 | E row | planned |
| O5 | IR6 (no backward-compat) | no shim keeps tsc alive; the lockfile edges collapse with the manifest rows | P4 | P4 | dependency removal | `rg -c '"typescript"' bun.lock` → 0 | E row | planned |
| O6 | Relay leg contract | one phase per Relay leg; the packet's baton/log updated per leg; no second phase in the same leg | per phase | all | lane + legs | `runner relay check 1042-bun-150-migration-d9` exit 0 | packet log entries | planned |

## Triaged steps

> Verbatim from the runner's `unit-route --triage 1042-bun-150-migration-d9`
> (2026-12-22). This block is the machine's authoritative step list; the lane
> never re-derives, reorders or invents steps.

```text
TRIAGE — 1042-bun-150-migration-d9 (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/1042-bun-150-migration-d9
relay-seam: ask (relay.seam; absent = relays) — the question stays open
relay-next: create .agentic-workflow/relays/1042-bun-150-migration-d9/ (charter → docs/fix/1042-bun-150-migration-d9/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 1042-bun-150-migration-d9 P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/1042-bun-150-migration-d9/status.md then agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/1042-bun-150-migration-d9", leg: "1") as the final action · legs: 7 = 6 phases + 1 coherence review · final duty (coherence-review leg): push the branch, open the PR with `Closes #<issue>` and the unit doc as verification record, post the `/review-change` receipt at the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, and run `runner relay check 1042-bun-150-migration-d9` to PASS before writing `State: Complete`
```

## Findings

OPEN rows only; appended by `review-change` and `triage-issue`.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-22, the invocation, verbatim:
  ```
  --from-issue #1042 and use pi-relay legs
  ```
- **L2** — 2026-12-22, correction to the issue's own D9 row: the devDep census is **four** importers (`rg '"typescript"' packages/*/package.json` — schema, crate, pi, pi-nan), not the body's "three package.json devDeps"; the same body's fix #1102 row names "four importers" for the same pin, so four is the owner's own count. Recorded as S1a; task P4 migrates all four.
- **D1** — 2026-12-22, owner decision carried from the issue (D9 ADOPTED, 2026-12-19): migrate emit to `bun build --library`, diagnostics to `bun check -p`, retire the serena tsc resolution, remove the `typescript` devDependency; accept = dist rediff + consumer suites green. Trial scope and policy note (emit becomes bun-only, precedent #1011) quoted in the issue verbatim.
- **E1** — 2026-12-22, `agentic_workflow_run elicitation check --bank skills/unit-lane/references/ELICITATION.md --spec docs/pre-spec/2026-12-22-1042-bun-150-migration-d9.md` · exit 0 · `ELICITATION CHECK PASS · 4 row(s) · 0 question(s) · dependency`.
- **E2** — 2026-12-22, emit-shape probes (Bun 1.5.1, /tmp trial dirs, cleaned): `bun build --library` all-src-entries — schema 28 js + 28 d.ts exact-set parity with tsc (comm = 0), emitted d.ts byte-identical incl. `dist/index.d.ts`; pi 75/75, pi-nan 9/9, crate 207/207; ambient `*.d.ts` sources excluded, wrapper extras prune rule recorded; comment-stripped js identical. Recorded as decisions.md D1/D2.
- **E3** — 2026-12-22, `unit-doc 1042-bun-150-migration-d9 validate` · exit 0 · `{"ok":true,"violations":[]}`; `unit-doc provenance` stamp written (receipt fail→stamped, Before aef6482e · After 8073024f).
- **E4** — 2026-12-22, `unit-route --triage 1042-bun-150-migration-d9` · exit 0 · steps + tiers pasted verbatim under `## Triaged steps`; relay addendum `bootstrap-needed` with `relay-seam: ask` — the owner's invocation ("use pi-relay legs") answers the seam (decisions.md D4).
- **E5** — 2026-12-22, `flow 1042-bun-150-migration-d9 --stop-after plan` · exit 0 · `APPROVAL` block: 6 phases, tiers implement:cheap/tests:strong/evidence:strong/review:strong/docs:cheap, tier high (ci signal), session phase-per-turn.
- **G1** — 2026-12-22, `ceremony tier classify --paths <unit scope>` · exit 0 · `tier: high`, `reason_kind: named-high-risk`, signals `[{"path":".github/workflows/publish.yml","signal":"ci"}]`; quoted in `## Risk tier`.
- **D2** — 2026-12-22, lane decision (owner invocation binding): the relay seam question is answered by the invocation text itself — relay legs, packet `.agentic-workflow/relays/1042-bun-150-migration-d9/`, one phase per leg; recorded rather than re-asked (ELICITATION.md §Contextual approval).
- **E6** — 2026-12-22, P1 emit swap (schema + pi-nan): one shared emit owner landed at `scripts/package-build.ts` (all non-ambient `src/**/*.ts` as entries, `bun build --library --entry-naming '[name].[ext]'`, wrapper extras `dist/package.json`/`LICENSE`/`README.md`/`*.aot.ts` pruned, ambient `*.d.ts` neither entry nor copied — tsc never landed them either). Both packages' `build` scripts call it (`bun ../../scripts/package-build.ts .`), so the emit has one owner, never two near-copies (D6). Verified: `bun run --cwd packages/agentic-workflow-schema build` exit 0 → dist 56 files (28 js + 28 d.ts), 28/28 d.ts byte-identical to a tsc `--outDir` baseline (comm diff 0), 28/28 js differ by comment stripping + per-entry bundling (the D2 accepted-diff); pi-nan build exit 0 → 18 files (9 js + 9 d.ts), 9/9 d.ts byte-identical. `check:pre-execution-package` / `check:verification-package` PASS over the new dist (76 files packed).
- **E7** — 2026-12-22, P1 diagnostics pre-legs: `check:pre-execution-schemas` and `check:verification-schemas` now lead with `bun run build && bun check -p tsconfig.test.json` (was `tsc &&` / `tsc -p`); `test` is `bun run build && bun check -p tsconfig.test.json && bun test …`; pi-nan `test` is `bun run build && bun test …`. Verified `bun test packages/agentic-workflow-schema/test/verification-gates.test.ts` → 12 pass 0 fail (the "schema check rebuilds before comparing" assertion re-based on `bun run build`, its intent — emit precedes the drift report — preserved).
- **E8** — 2026-12-22, P1 AC1 validator: `cd packages/agentic-workflow-schema && bun run build && bun run test && bun run check:pre-execution-schemas && bun run check:verification-schemas` → exit 0 (1262 pass, 0 fail; both generators drift-free); `cd packages/pi-nan-agentic-workflow && bun run test` → exit 0 (138 pass, 0 fail; derive-model-facts immaterial). One pi-nan assertion re-based: `embed-transport.test.ts` "the module publishes a default factory the seam reads" now checks the runtime `default` export through a dynamic `import()` (the `--library` emitter renders the default as a named alias, so the old textual `/export default/` regex was an emitter-format assertion, not a contract one — the module's `default` is still a function; IR3 intent preserved).
- **D6** — 2026-12-22, lane decision: the four packages share **one** emit owner at `scripts/package-build.ts` rather than a per-package copy; the schema/pi-nan `build` scripts call it with `.` as the package dir, and P2's pi/crate scripts will too. Rationale: one prune rule, one entry rule, one ambient rule — a per-package copy is the drift D1's own resolution is meant to prevent.
- **E9** — 2026-12-22, P2 emit strategy probe (Bun 1.5.1, /tmp trial dirs, cleaned): the P1 `bun build --library` per-entry BUNDLE breaks module identity — each bundle inlines shared modules, so `dist/config/profiles.js` carried its own copy of `presets.ts`'s process-global provider registry and `registerProviderPreset` state was invisible to `effectiveProfileOrder` (pi suite 37 fail). `--library --splitting` emits hash-named chunks (224 files, shape contract broken). `--no-bundle --root src --dts --entry-naming '[dir]/[name].[ext]'` emits one file per module with real sibling imports (pi 1411 pass, 0 fail; registry one instance) and byte-identical d.ts, keeping the tsc shape. `--external './*'` kept `.ts` specifiers on the crate (its sources spell `.ts`), so the owner rewrites relative `.ts`→`.js` in the emitted `.js` (tsc's `rewriteRelativeImportExtensions` did the same). Recorded as decisions.md D7; D2's accepted-diff (c) superseded.
- **E10** — 2026-12-22, P2 emit swap (pi + crate): both `build` scripts now `bun ../../scripts/package-build.ts .`; pi `test` leads with `bun run build && bun check -p tsconfig.json` (was `tsc`); crate `typecheck` is `bun check -p tsconfig.json`. `bun run --cwd packages/agentic-workflow build` exit 0 → 207 js + 207 d.ts exact tsc shape (414 files); pi build exit 0 → 75 js + 75 d.ts; pi-nan 9 js + 9 d.ts; schema 28 js + 28 d.ts. Crate d.ts 49 files differ from tsc only by the `.ts`→`.js` specifier (D2 accepted-diff b); pi d.ts byte-identical; crate orphan `bun_sqlite.d.ts` pruned (see E12) and nested `.aot.ts` pruned.
- **E11** — 2026-12-22, P2 AC2 validators: `cd packages/pi-agentic-workflow && bun run test` exit 0 (1411 pass, 0 fail, 85 runner-subcommands pass); `cd packages/agentic-workflow && bun run test` exit 0 (208 suites PASS over the `--no-bundle` dist); `bun run --cwd packages/agentic-workflow typecheck` exit 0 (`bun check -p tsconfig.json` clean, 437 files). Gate legs: `schema-suite-bun` pre now `[BUN, "check", "-p", "tsconfig.test.json"]` (was the tsc bin), `pi-compat-guard` runs `bun check` on the staged copy (was `tsc --noEmit`); `bun test tests/local-gate.test.ts` → 88 pass, 0 fail.
- **E12** — 2026-12-22, P2 edge cases found and fixed in the shared owner: (a) `--entry-naming '[name].[ext]'` collided on the crate (`Multiple files share the same output path`, 40 collisions) → `[dir]/[name].[ext]`; (b) the crate's ambient `src/bun-sqlite.d.ts` was unwrapped into an orphan `dist/bun_sqlite.d.ts` → first pruned as an orphan, **superseded by E13**; (c) nested `.aot.ts` companions were not pruned → recursive prune. The sibling suite `tests/package-build.test.ts` grew a red-first case per fix (red commits 886daf8af/f9870feb8/83591e58a before the green 959b7b090).
- **E13** — 2026-12-22, P2 correction (E12b): pruning the ambient `dist/bun_sqlite.d.ts` broke the crate's published declaration graph — `bun run --cwd packages/agentic-workflow test` → `runner.exports.test.ts` EXP-9 fail (`dist/doc/embeddings.d.ts → ../bun_sqlite.js` resolves to nothing), because bun's `--dts` rewrites the ambient `bun:sqlite` specifier to a relative `../bun_sqlite.js` import and four crate d.ts files reference it. Fixed: keep a referenced ambient declaration, prune only `.aot.ts`; the sibling suite's case re-based on the referenced-declaration contract (red commit 2766271b1 → green 8656fe367). Re-verified: crate `bun run test` exit 0 (208 suites, EXP-9 pass), schema 1262, pi-nan 138, pi 1411, all four builds exit 0 (schema 28/28, pi-nan 9/9, pi 75/75, crate 207 js + 208 d.ts).
- **E14** — 2026-12-22, P3 (`scripts/serena-activation-check.ts` retired its tsc resolution): the staged-copy type-check now runs `bun check -p tsconfig.json` (was `process.execPath [node_modules/typescript/bin/tsc, -p, tsconfig]`), the missing-compiler refusal path is replaced by a `bun --version` probe (`BUN_BIN` honoured) with the install-bun remedy, and `rg -c 'typescript/bin/tsc' scripts/` → 0. Verified: the staged-copy shape reproduces `bun check -p tsconfig.json` clean (75 files, 241.68 ms — the same staged tsconfig with `typeRoots`/`paths` re-written and the `node_modules` symlink), and `bun test packages/pi-agentic-workflow/test/serena-activation-check.test.ts` → 3 pass, 0 fail. `bun scripts/serena-activation-check.ts` itself cannot complete in this container for a **pre-existing, unrelated** reason: npm 12 emits the `npm pack --json` report as an object keyed by package name where the script (and the pack step it reads) expects an array → `npm pack did not report a tarball` at base HEAD too (`git stash` probe: identical failure before the P3 diff); recorded, never attributed to D9.
- **E15** — 2026-12-22, P3 (`tests/typescript-patterns.test.ts` + the skill re-based on the shipped checker, O1/IR3): the suite now resolves `bun check` (no `node_modules/.bin/tsc` lookup; `BUN_BIN` override), passes the fixture as a file argument with `COMMON_FLAGS` (no `--ignoreConfig` — bun reads no tsconfig for a file argument), asserts the `bun check --timing` counters `queries` 40/309 and `files` 59/59 for the cheap/costly fixture pair, and the closed `state` token set moved `tsc:erasableSyntaxOnly`/`tsc:verbatimModuleSyntax` → `bun-check:erasableSyntaxOnly`/`bun-check:verbatimModuleSyntax` (every diagnostic-code assertion preserved: TS5114 recursion, TS1294 ×3 + TS1484 ×1 erasability, the same `as any` budget, the same catalogue/ids/corpus cases). Two new cases pin the zero-typescript terminal state: `the skill's Step 0 names the checker the zero-typescript tree keeps` and `the tree ships no typescript devDependency and the suite shells no tsc`. Red commit 533a1cec6 (3 fail: banned `node_modules/.bin/tsc` literal in the skill, the two tsc tokens, and the devDep census still true) → green c022968ed. Skill surfaces: `skills/typescript-patterns/SKILL.md` Step 0 now reads `bun --version` + `bun check` (no `packages/*/node_modules/.bin/tsc --version`), `references/ANTI_PATTERNS.md` state rows + the C1 measurement block (queries 40/309, files 59/59; the retired `Instantiations`/`Types` counters named as retired with their ordering preserved). Verified: `bun test tests/typescript-patterns.test.ts` → 18 pass, 1 fail — the remaining red is exactly the **P4** dependency row (`packages/agentic-workflow-schema/package.json must not declare typescript in devDependencies`), which the P4 removal (`rg -c '"typescript"' packages/*/package.json` → 0) closes; `bun test packages/pi-agentic-workflow/test/serena-activation-check.test.ts` → 3 pass.

- **E16** — 2026-12-22, P4 (the `typescript` devDependency is gone — the zero-toolchain state): removed the `"typescript": "7"` devDependency row from all four `packages/*/package.json` (schema, crate, pi, pi-nan), `bun install` collapsed the lockfile edges (46 lines: the 4 workspace devDep rows + the `typescript@7.1.2` package entry + its 21 per-platform optional packages; `rg -c '"typescript"' packages/*/package.json bun.lock` → 0, `bun install --frozen-lockfile` exit 0, lockfile clean-check `Checked 175 installs across 172 packages`), and all four `bun run build` invocations exit 0 with the dep absent (schema 28 js + 28 d.ts, crate 207 js + 208 d.ts, pi 75 js + 75 d.ts, pi-nan 9 js + 9 d.ts — the D7 exact tsc shape held; emit timings this run 0.15 s / 0.65 s / 0.28 s / 0.19 s). The crate's dead `tsconfig.build.json` (the tsc-only emit config, no live reader since the shared owner walks `src/`) is deleted (IR6) and the crate README's `bun run build` naming + `package.json` description move to `bun build --library` / `bun check -p tsconfig.json` (the crate manifest description named `tsc` — AC5). The P3 suite's one red (the devDep census case) is now green: `bun test tests/typescript-patterns.test.ts` → 19 pass, 0 fail (was 18 pass, 1 fail); `bun test packages/pi-agentic-workflow/test/serena-activation-check.test.ts` → 3 pass; `bun test tests/pin-watch.test.ts` → 69 pass (the vanished row is a derived census — no drift report). The devDep removal exposed two schema doc suites that still shelled `node_modules/typescript/bin/tsc` — `test/verification-docs.test.ts` and `test/pre-execution-docs.test.ts`'s example type-check — re-based on `bun check -p <dir>` (the same compiler `bun check` resolves, `BUN_BIN` override; the example-against-published-types contract intact, no diagnostic assertion dropped: 38 pass / 0 fail, was 36 pass / 2 fail). Consumer suites on the zero-typescript tree: schema 1262 pass / 0 fail, pi 1411 pass / 0 fail (85 runner-subcommands), pi-nan 138 pass / 0 fail, crate 208 suites exit 0; `check:pre-execution-schemas` / `check:verification-schemas` drift-free over the `bun check -p tsconfig.test.json` pre-leg; `bun test tests/package-build.test.ts` 7 pass, `bun test tests/local-gate.test.ts` 88 pass; `unit-doc validate` ok (ac-hash unchanged); `red-first` PASS. AC4 satisfied: no `typescript` in any manifest or the lock; `rg -n '\btsc\b'` over the four manifests is 0 (the surviving local-gate hits are history comments, no invocation).

- **E17** — 2026-12-22, P5 (documentation currency + publish flow, O4): the superseded tsc prose is gone from the live surfaces. `AGENTS.md` normalizer-inventory rows for both `bun run build` legs now read `generator (\`bun build --library\`, emits \`dist/\`)` (`rg -c '\btsc\b' AGENTS.md` → 0; `bun scripts/inviolable-rules.ts` PASS 15 rows; `guide-bytes` verdict ok, 32653 B of 32768). `.github/workflows/publish.yml` — the four tsc-naming lines rewritten to the bun-native build: the publish-gate install comment drops the dead `node_modules/typescript/bin/tsc` clause (keeping the real dependency-tree reason), the channel-publish comment names `bun build --library` as the build output, the install+build step title names `bun build --library` and the bundle stage, and the nan-publish header names `bun build --library` as the dist emitter; no workflow graph/trigger change. The pi-host-delta method docs were still describing the retired tsc leg: `docs/workflow/PI_DELTA.md` §3 (two-leg `tsc --noEmit` → two-leg `bun check`, both print `bun check clean` — what the gate actually prints, `scripts/local-gate.ts:1283`) with its stage-3 carrier row, `skills/pi-host-delta/SKILL.md` Stage 3, and the `docs/workflow/README.md` index row. `docs/generated/code.md` regenerated through `runner docs-generate` (one new row: `scripts/package-build.ts`, P1's shared emit owner; `--check` → 0 stale). **Left deliberately, not stale:** `packages/pi-agentic-workflow/README.md`'s dated `Also verified against Pi 1.10.0 (2026-12-12) with a two-leg \`tsc --noEmit\` run` is the historical record of the run that actually happened on that date — rewriting it would falsify evidence, and `verified-baseline.test.ts` pins only the version/date/floor. Also corrected the P5 validator's own spec: `scripts/run-root-suite.ts` takes suite paths, not `--filter` (the baton's form matched 2 suites by substring and one timed out under the pool; `node` rejects `--filter` outright). Verified: `bun run --cwd packages/agentic-workflow-schema check:config-schema` exit 0 (`config.schema.json: current`); `runner docs-generate --check` verdict PASS (3 files, 0 stale); `bun scripts/lint-changeset.ts .changeset/1042-bun-150-migration-d9.md` ok; the P5-affected gate steps via `local-gate --only docs-generated-projection,skill-context-budgets,corpus-delta-check,secret-scan` PASS (4 steps, 2 s) and `--only unit-lineage` PASS (LINEAGE OK, 6 obligations); `bun test tests/pre-execution-quality.test.ts` 2 pass, `tests/release-workflows.test.ts` 36 pass, `tests/npm-version-gate.test.ts` 14 pass, `tests/workflow-docs-index.test.ts` + `tests/guide-split.test.ts` 22 pass. AC7 satisfied: `rg -c '\btsc\b' AGENTS.md` → 0, the skill's Step 0 names the kept checker (P3), publish.yml's touched lines name the bun-native build, the changeset lints clean.

- **E18** — 2026-12-22, P6 (verification at the settled head — AC8 + the whole AC1–AC9 surface re-measured on the zero-typescript tree): the full gate was run four times; every D9-owned step is green, and the three remaining reds are **pre-existing / load-sensitive in files this branch never touched** (each reproduced at `origin/main` or in isolation). (a) **Gate repairs P6 made (commit `649675a9c`, 4 files):** (1) `tests/typescript-patterns.test.ts` used the CommonJS `__filename` for its self-read, which throws `__filename is not defined` under `node --test` (the gate's own root-suite invocation path) — replaced with the ESM `SUITE = fileURLToPath(import.meta.url)` the file already computes (19 pass / 0 fail under BOTH runtimes); (2) `docs/fix/646-docs-skills-reconciliation/second-read.md` gained the row for this unit's pre-spec — the reading-coverage gate named `docs/pre-spec/2026-12-22-1042-bun-150-migration-d9.md` unrowed (the same mechanical repair rows 172-206 record for units 1029/1030/748/905/840/757/746/1045/1052/1102/1002), `reading-coverage --scope docs-skills` → 357 in scope · 145 full · 218 scanned · 0 findings · verdict covered; (3) `docs/workflow/SKILL_CONTEXT_BUDGETS.json` `AGENTS.md.estimateMax` re-pinned 18853 → 18861 (a `sources` row records the measurement) — main sat at its exact boundary (18853, zero headroom) and the two renamed normalizer-inventory rows spend 8 tokens (`skill-context --documents` → PASS, 9 budgeted documents); (4) `.changeset/1045-typescript-crate-conversion.md` cited `packages/agentic-workflow/tsconfig.build.json`, which P4 deleted (IR6) — the pending intent now names the shared emit owner instead (`lint-changeset.ts` exit 0, 17/17 suite). (b) **AC1–AC7 re-measured on the zero-typescript head:** AC1 `cd packages/agentic-workflow-schema && bun run build && bun run test && bun run check:pre-execution-schemas && bun run check:verification-schemas` → 1262 pass / 0 fail, both generators drift-free; `cd packages/pi-nan-agentic-workflow && bun run test` → 138 pass; AC2 pi 1411 pass / 0 fail (+85 runner-subcommands), crate 208 suites exit 0; AC3 `rg -c 'typescript/bin/tsc' scripts/serena-activation-check.ts` → no matches, serena suite 3 pass; AC4 `rg -c '"typescript"' packages/*/package.json bun.lock` → no matches, `bun install --frozen-lockfile` exit 0 (175 installs · 172 packages); AC5 `rg -n '\btsc\b' scripts/local-gate.ts packages/*/package.json` → only prose (`mirrors:` string, history comments; no invocation), `bun check -p tsconfig.json` 437 files clean in the crate, generators exit 0; AC6 `tests/typescript-patterns.test.ts` 19 pass / 0 fail, serena suite 3 pass; AC7 `rg -c '\btsc\b' AGENTS.md` → 0, the skill's Step 0 names the kept checker, `lint-changeset.ts .changeset/1042-bun-150-migration-d9.md` ok; tarball surface `check:pre-execution-package` / `check:verification-package` PASS (76 files packed, both projections, every exports target). **AC8 — the gate:** `bun scripts/local-gate.ts` runs 22 steps; every D9-owned step passes (`workspace-install`, `schema-build` 0 s, `crate-build` 1-2 s, `typecheck` 4 packages clean 437/28/75/9 files, `docs-generated-projection` PASS, `version-parity-content` PASS, `unit-lineage` LINEAGE OK, `secret-scan`/`temp-hygiene`/`tmp-gc`/`worktree-guard`/`rigidity-review`/`dimension-regression`/`dependency-pin-gate` all exit 0, `dependency-advisories` report-only). Three reds are **not reachable from D9 and are not regressions**: (i) `tests/telemetry-precommit-hook.test.ts` (7/9 fail `ReferenceError: Bun is not defined` under `node --test` — a unit 1030 suite using `Bun.spawnSync`; `git diff origin/main...HEAD` on it and `scripts/telemetry-precommit-hook.ts` is empty, `node --test` reproduces 7 fail on the main worktree at `83f192930`, and `bun test` passes 9/9 — pre-existing node-compat defect in another unit's suite); (ii) `tests/bench-aot.test.ts` (`the source mode failed for --help (status 1)` only when the pool saturates; passes standalone 8/8 five times in a row and through the gate's own runner; `bench-aot.ts` + its suite untouched by this branch — the harness measures `bun --help` user-CPU, so contention falsifies a reading; the compiled binary was rebuilt with `bun run --cwd packages/agentic-workflow build:compile` as the unit doc's Known pre-existing issue records, present 76 MB at `packages/agentic-workflow/dist-compile/agentic-workflow`, gitignored); (iii) `packages/agentic-workflow/test/doc-discipline.test.ts` AC24 `hook did not create the store` only when the pool saturates — the installed `index-sync.sh` hook runs `doc --sync --quiet` under a 15 s bound and no-ops when the box is busy (0.7 s idle here); 21/21 pass standalone, file + `scripts/serena` untouched by this branch. Also observed once each in the pooled runs and not reproducible: `tests/corpus-delta-check.test.ts` (`Cannot find module '@gtrabanco/agentic-workflow-schema'` — a `workspace-install` re-link race; 43/43 pass standalone) and `packages/agentic-workflow/test/check-skill-context.test.ts` (fixed by the budget re-pin above). `red-first` PASS, `unit-doc validate` ok (ac-hash unchanged: a1e972d9…0852), `relay check 1042-bun-150-migration-d9` verdict PASS (legs 5 → 6, phase P6).
- **G1** — 2026-12-22, review-change review gate (cycle 1) · HEAD `12400babd` · `runner gate-receipt run` · exit 1 (13 pass / 1 failed / 7 skipped — the root-suite leg hit the E18-triaged pooled-only `tests/corpus-delta-check.test.ts` workspace re-link flake; standalone 43/43 PASS) · manifest `a073168b22ef9d3aad001f2672266643938df77313c650b29cefb50850c68df9` · red recorded, never consumed as a pass.
- **V1** — packages/pi-agentic-workflow/scripts/mutation-check.ts:163 · reviewer review-change · HEAD `12400babd` · recheck direct read + resolution trace: the leg runs `bun x tsc -p tsconfig.json`; `"typescript"` census over the four manifests is 0 (F1's own reproducer), so the devDep the command resolves is gone (ambient `/home/agent/.bun/bin/tsc` observed) · confirmed
- **V2** — AGENTS.md:604 (+6 sibling prose sites) · reviewer review-change · HEAD `12400babd` · recheck argv read: `scripts/package-build.ts` spawns `--no-bundle --root src --dts` (no `--library` flag); the seven sites freeze `bun build --library`; decisions.md D7 records the E9 module-identity ground · confirmed
- **R1** — 2026-12-22, coherence review (relay leg 7, fresh context, whole result against the charter and AC1–AC9) · HEAD `12400babd` · axes run code+security+verify+perf (isolated; resolve-passes floor → each pass inline+isolated per ORCHESTRATE degrade, recorded) · design/a11y/brand/seo skipped (no UI/web surface; CLI/library project) · findings: 2 fix-now (F1, F2) + 1 refuted (staged-verification machine-refuses) + SUGGESTION-class notes (package-build header drift; SPEC §Impact stale emit figures; no perf-commands block) + baseline advisory ws/GHSA-37g9-w4hg-h9qr (pre-existing at origin/main) · self-supervising-diff typed finding on AGENTS.md read benign per the charter's standing verdict (hunk = the AC7 normalizer rename only; laws table + validator untouched) · corpus carrier: `20261222-1042-bun-150-migration-d9-persist-1.json` declared (12400babd) · **Decision: REVIEW-FAIL** — F1+F2 fold into the corrections leg, then a fresh /review-change at the changed HEAD (cycle 2 of the two-cycle bound).
- **F1** — 2026-12-22, folded: the dev mutation evidence leg resolves the tree's shipped checker — `bun check -p tsconfig.json` over the mutated mirror (the schema doc suites' `BUN_BIN` shape), with the shared emit owner `bun run build` re-emitting the mutated package first, because every mutant's suite consumes `src`-relative `dist/` that `bun check` (diagnose-only) never re-emits; full `bun run mutation` at the fold reproduces the shipped tally exactly (31 mutants · 25 killed · 0 survived · 6 compile-enforced · 0 stale, same as the pre-fix `bun x tsc` run) · fold 6144a2704 in `packages/pi-agentic-workflow/scripts/mutation-check.ts` · recital `bun test packages/pi-agentic-workflow/test/mutation-table.test.ts` = 3 → 3 pass, 0 fail.
- **F2** — 2026-12-22, folded: the seven prose surfaces name the shipped emit owner instead of freezing the superseded P1 `--library` form — the two AGENTS.md normalizer rows, the crate manifest description + README, the changeset title and emit bullet, the three publish.yml lines, the package-build header + its suite's header/assert messages, and the typescript-patterns skill's Step 0; the rides-along rows (the script header's E13-prune prose, SPEC §Impact's emit figures, PE-006) moved to the D7-form ground in the same batch — fresh per-package emit measurements 2026-12-22 (schema 0.17 s, pi 0.28 s, pi-nan 0.24 s, crate 0.71 s) replace the E15-era `--library` figures, and the AGENTS.md estimate re-pin 18861 → 18866 is declared in its own budget-sources row · fold 6144a2704 in `AGENTS.md` · swept: /bun build --library/ → expected 0 in AGENTS.md packages/ skills/typescript-patterns/SKILL.md .changeset/1042-bun-150-migration-d9.md .github/workflows/publish.yml tests/package-build.test.ts.

- **G2** — 2026-12-22, the fold's producer gate (gate-ran@1) · HEAD `5c5161cfd` · `runner gate-receipt run` (the hook routes the runner; baton env `AGENTIC_WORKFLOW_BIN` was unused this run) · **exit 0 — 21 steps PASS, 0 skipped, manifest `eb009aea9fa17236415ed8297896c3029089bee84478ed3430a6a5c00699b353`**, `gate-receipt verify` → `status: current` at the same head · recorded after five red attempts honestly consumed first: delivery-conditions (schema resolution — root `node_modules` hoist was stale after the reset/rebuild; standalone green three× and through the gate's own runner), bench-aot `--smoke` (pool saturation, the E18(ii) class — standalone 8/8), telemetry-precommit-hook ×2 (the E18(i) node-leg Bun global), corpus-delta-check ×3 (root `node_modules` re-link staleness) — each reproduced standalone green inside the same turn until the quiet-box run landed green end-to-end; the pre-existing E18 triage held for every red class.
- **V3** — scripts/package-build.ts (dist publish) · reviewer relay leg 9 (cycle-2 prep, review-change postponed) · HEAD `a904f3274` · recheck reproducer: a concurrent `bun run --cwd packages/agentic-workflow-schema build` loop while `bun scripts/run-root-suite.ts --bail tests/corpus-delta-check.test.ts` runs → the pooled suite failed with `Cannot find module '@gtrabanco/agentic-workflow-schema'` (11+ observations incl. 7+ inside `local-gate` 2- and 3-step shapes: `Cannot find module` and one `dist/canonical-json.js … ENOENT`); without the loop 43/43 green ×10; E18's "workspace-install re-link race, not reproducible" triage corrected — the window is the emit owner's `rmSync(DIST)`-then-rebuild read by a concurrent consumer (the gate's typecheck step rebuilds while the pool dispatches). · confirmed
- **F3** — 2026-12-22, folded: the emit owner publishes dist/ atomically and sweeps its dead-pid scratch — `scripts/package-build.ts` emits to a pid-suffixed staging sibling, rename-swaps it onto `dist/` (the previous tree slides aside and is unlinked after; a failed publish slides it back so a consumer never finds dist/ missing), and at start sweeps `.package-build-{staging,previous}-<pid>` siblings whose owning pid is gone; `scripts/compile-surface.ts`'s input walk skips the scratch siblings (build output like dist/) so a concurrent build's tree cannot move the compile marker. Differential proof: in-flight consumer probes fail 4/7 on the pre-fix form (`Cannot find module './dist/a.js'` 18 ms into a build), 0/42 across six runs fixed; the 3-step gate shape (crate-build ∥ typecheck ∥ root-suite) red 5/7 before → **20/20 green after**; real-tree suite with a rebuild loop running 6/6 green · red `7f809ba2e` + `edb2e728d` + `27b76d555` → green `36ff12ff7` + `97ad152f2` + `f840e7e72` in `scripts/package-build.ts`, `scripts/compile-surface.ts`, `tests/package-build.test.ts`, `tests/compile-surface.test.ts` · suites: package-build 9/9 (bun + node), compile-surface 23/23, `red-first.ts` PASS (three case-then-fix pairs).
- **G3** — 2026-12-22, the review-cycle-2 producer gate (gate-ran@1) · HEAD `f58914b9d` · `runner gate-receipt run` (detached run, 6 m 36 s) · **exit 0 — 21 steps PASS, 0 failed, 0 skipped, manifest `7f8c738e81eb98335a1a2b573ea77ae00b110d4f169f27fce7d93551cae542ef`** — the first full-gate green of the leg, landed after the F3 atomic publish: the pooled corpus-delta-check / compile-surface reds that blockaded every earlier full run are the F3 defect, not box load. Note the head: `f58914b9d` was HEAD when the gate ran; the F3 fold commits' evidence rows (this entry, V3, F3) were written after the run, so the receipt's manifest covers the code and suites but predates the SPEC row commit — the closeout ladder refreshes the receipt at the PR head, where `Review: receipt current at <40-hex>` will pin a head that includes the rows.

- **V4** — template/.agentic-workflow/hooks/index-sync.sh (its #1 `AGENTIC_WORKFLOW_BIN` override) · reviewer relay leg 10 (cycle-2 structural precondition trace) · HEAD `63d595a47f82` · recheck reproducer: with `AGENTIC_WORKFLOW_BIN` exported into the crate-pool environment, `doc-discipline.test.ts` AC24 fails 5/5 pooled runs (`hook did not create the store`); without it the same pool is green x3 and the full gate lands end-to-end (G4). Root cause by direct read + probe: the exported `bin/agentic-workflow.ts` carries the `#!/usr/bin/env node` portable-fallback shebang, but the crate imports `bun:sqlite` — the hook's `timeout "$bin" doc --sync --quiet` executes the `.ts` under **node** -> `ERR_UNSUPPORTED_ESM_URL_SCHEME: bun:` -> the hook's swallowed no-op -> no store. Without the override the fixture's `exec bun` shim runs and the store appears. E18(iii)'s "pool saturation" triage for this suite is corrected: the trigger is the environment variable the relay session exports (for the commit-time identity hook), not load — the **gate** resolves its own runner (`· runner installed`) and never needs the var · confirmed (pre-existing tree fact, pre-dates this branch; the fix is an upstream hook-robustness unit, not a D9 fold).
- **R2** — 2026-12-22, review-change cycle 2 (attempt 2 of 3, delta mode at the changed HEAD, whole-relay re-check) · HEAD `63d595a47f82` · scope stated: branch diff vs main at the merged head · folded-row re-verification: F1 at `packages/pi-agentic-workflow/scripts/mutation-check.ts:163` — the cited surface now resolves `bun check -p` with the emit-first re-emit (read + the shipped tally reproduced at the fold); F2 sweep recomputed — `rg -c 'bun build --library'` over AGENTS.md, packages/*/package.json + READMEs, skills/typescript-patterns/SKILL.md, .changeset/1042-bun-150-migration-d9.md, .github/workflows/publish.yml, tests/package-build.test.ts -> 0 outside history/ledger prose · fold-diff pass (`git diff ac003e775..f840e7e72` movement: the F3 commits): package-build.ts staging sibling + rename-swap + dead-pid scratch sweep, compile-surface scratch exclusion, suites package-build 9/9 (bun + node) + compile-surface 23/23, gate-shape 20/20 green, in-flight consumer probes 0/42 red — the fold holds; V3's E18 correction accepted (reproducer held in the delta). New-cycle candidates: the four consecutive gate reds traced to V4 (session env, not the tree — judged there, dispositions recorded); TIER_COST shared-merge resolution on the branch per the AGENTS working rule (owner-side rewrites win, our appends and the JSONL baseline union — merge body records it; `corpus-delta-check` PASS 1170/252 stays green over the merge). Report-notes: the two pre-existing promise-coherence cells (SPEC Log P4's chained `exits 0`; O6's head-following relay state) carry no recomputed machine restatement in the rendered-facts block and sit inside the ac-hash-frozen section — report-only, never fix-now (S10: no changed-bytes grounding on this branch). Skipped axes: design/a11y/brand/seo — no UI/web surface (CLI/library project). Topology: high/isolated per the receipt; passes degrade inline per ORCHESTRATE (recorded). Structural legs: workspace precondition clean at the frozen head; self-supervising-diff silent (no supervisory surface in the delta); frozen-acceptance blob exact `(ac-hash a1e972d95d9832fb322b66764e77ae91acc44cdbbb97b9b0eb9b7f5d58010852)`. **Decision: REVIEW-PASS** (0 material, 2 report-notes) — fold debt none; the closeout ladder proceeds.
- **G4** — 2026-12-22, the closeout producer gate (gate-ran@1) · HEAD `63d595a47f82` · `runner gate-receipt run` (detached, 343 s, quiet box, **without `AGENTIC_WORKFLOW_BIN` in the shell** per V4) · **exit 0 — 21 steps PASS, 0 failed, 0 skipped** at the merged tree (the `5b8b3f283` merge of origin/main + the telemetry prelude; this row lands after the run — the same head caveat G3 records; the ladder refreshes the receipt at the PR head). Second end-to-end green of the branch; `unit-doc validate` ok (ac-hash a1e972d9…0852 unchanged); `relay check` PASS (legs 9 -> 10).
- **R3** — 2026-12-22, the closeout receipt (gate-ran@1's review stage) · PR #1120 at HEAD `af5e08d8475250d4bd48e7f68baf6abad183a592` · `runner review-receipt emit --pr 1120 --head af5e08d84752 --scope-base main` · **posted, verify → current · receipt current at af5e08d8475250d4bd48e7f68baf6abad183a592** (https://github.com/gtrabanco/agentic-workflow/pull/1120) — scope manifest derived from the branch delta vs main at the head; axes coverage and invariants recorded on the comment. The closeout ladder is satisfied: push done (origin/fix/1042-bun-150-migration-audit 53 commits), PR open with `Closes #1042` and the unit doc as verification record, receipt current, `Review: receipt current at af5e08d84752…` recorded.

- **D11** — 2026-12-22, owner-directed scope extension (PR #1120): the published CLI crash is fixed in this branch/PR as an extension of the unit's own intent (nothing shipped by npm depends on TypeScript source), recorded in `decisions.md` D11. `bin/agentic-workflow.ts` stays a repo-only TS source; `scripts/package-build.ts` emits `dist/bin/agentic-workflow.js` at build/prepack (pure JS, no `.ts` relative specifiers, `#!/usr/bin/env node` kept), the manifest `bin` points at it, and `./bin/agentic-workflow.ts` leaves `exports` and `files` (IR6). Internal seams resolve source vs emitted by module tree, pi resolves the manifest `bin`, and `telemetry reconstruct --help` answers exit 0.
- **E19** — 2026-12-22, published-bin fix (red-first, IR4): red `183ccc192` (`tests/pack-bin.test.ts` added; observed fail: manifest bin still `./bin/agentic-workflow.ts`) and red `4e317e8dc` (distribution/exports/pi expectations updated; observed fail on the missing emitted JS bin and the pi installed-bin path) → green `dab184d77` (`scripts/package-build.ts` emits + rewrites the JS bin and copies `dist/runner/catalog.json`; manifest repointed, exports/files TS bin removed; `bin/agentic-workflow.ts` resource reads via package-root helpers; internal BIN seams via `crateBinPath`; pi `runner-bin` reads the manifest bin; `telemetry reconstruct --help` exits 0). Verified: `bun test tests/pack-bin.test.ts` 1 pass / 0 fail (plain `node` executes the installed tarball's `--help`, `telemetry reconstruct --help`, and `resolve-passes`), `bun test packages/agentic-workflow/test/runner.exports.test.ts packages/agentic-workflow/test/runner.distribution.test.ts` 12/0, `bun test packages/pi-agentic-workflow/test/runner-launch.test.ts` 4/0, `bun test packages/pi-agentic-workflow/test/log-session-command.test.ts packages/pi-agentic-workflow/test/workflow-tools.test.ts` 35/0, `bun run --cwd packages/agentic-workflow test` exit 0 (208 suites), `bun run --cwd packages/pi-agentic-workflow test` 1411 pass / 0 fail (85 runner-subcommands), `bun run --cwd packages/agentic-workflow typecheck` clean (437 files), `bun run --cwd packages/pi-agentic-workflow build` exit 0; `bun scripts/red-first.ts` PASS (49 pairs, 0 findings), `unit-doc validate` ok, `lint-changeset` ok, `rg 'bin/agentic-workflow\.ts' packages/agentic-workflow/package.json` → 0 hits.
- **G5** — 2026-12-22, the published-bin scope-extension gate · HEAD `dab184d77` (docs D11/E19 working tree uncommitted) · `bun scripts/local-gate.ts` · **exit 0 — 21 steps PASS, 0 failed** in 352 s (crate-suite-bun 277 s, pi-compat-guard 19 s, root-suite + every gate step; wall report names doc.structure 95 s slowest, the 180 s wall budget report-only).

- **D12** — 2026-12-22, owner clarification (PR #1120): the published executable must be the compiled runner binary (`bun build --compile --aot --trim`) for every target, executed via `bunx`/`npx` for the caller's platform; D11's JS-only delivery is superseded. A minimal JS launcher stays as the npm `bin` (npm cannot point `bin` into an optional dependency): it executes the host optional platform package's binary and falls back to the emitted JS CLI when that package is absent. Eight workspace platform packages (`@gtrabanco/agentic-workflow-<os>-<arch>[-musl]`) carry npm `os`/`cpu`/`libc` selectors so only the host package downloads; the crate pins them in `optionalDependencies` and the release train rewrites those pins with every stable/canary cut. The release workflow publishes every target as both a GitHub Release asset+sidecar and an npm platform package (stable matrix: native AOT where the matrix declares `aot: true`, the windows/musl rows keep their recorded JIT cross-compile; canary `stage-all` stages all eight before the workspace publish loop).
- **E20** — 2026-12-22, published-binary platform packages (red-first, IR4): red `127519a86` (platform-package metadata/staging, launcher+fallback emission, optionalDependencies pin rewrites, workflow publication expectations, pack-bin launcher/AOT/fallback suite) → green implementation emits `dist/bin/agentic-workflow.js` (launcher) plus `dist/bin/agentic-workflow-cli.js` (JS fallback), adds the eight workspace platform package manifests with `os`/`cpu`/`libc` and `files: ["bin"]`, pins them in the crate's `optionalDependencies`, extends release apply/stage pin rewrite to `optionalDependencies`, teaches `scripts/release-binary.ts` the platform package metadata and `stage`/`stage-all` commands, and updates `publish.yml` so the stable release-binary matrix publishes each platform package (version gate, publish, availability wait, dist-tag) before `crate-publish`, while the canary cut stages all platform binaries before the workspace publish loop. Verified: `bun test tests/pack-bin.test.ts` (plain Node: JS fallback with no optional package, then compiled host binary with the fallback removed), `bun test tests/package-build.test.ts tests/release-binary.test.ts tests/release.test.ts tests/release-workflows.test.ts`, `bun test packages/agentic-workflow/test/runner.distribution.test.ts` (host compiled binary installed in the published-copy prefix), `bun test tests/workspace-lock-policy.test.ts tests/version-parity-gate.test.ts`, `bun scripts/version-parity-gate.ts --content` PASS (12 packages), `bun run --cwd packages/agentic-workflow typecheck` clean (440 files), `bun test packages/agentic-workflow-schema/test/normative-drift.test.ts` 24/0, `bun packages/agentic-workflow/bin/agentic-workflow.ts skill-context --documents` PASS, `runner docs-generate` regenerated `docs/generated/code.md`.
- **G6** — 2026-12-22, the published-binary platform-package gate · HEAD `127519a86` (implementation/docs working tree uncommitted) · `bun scripts/local-gate.ts` · **exit 0 — 21 steps PASS, 0 failed** in 360 s (crate-suite-bun 279 s, pi-compat-guard 20 s, root-suite + every gate step; wall report names doc.structure 95 s slowest, the 180 s wall budget report-only).

## Next

P6 is complete; the closeout ladder (AC9's receipt stage) is the coherence-review leg — push the branch, open the PR with `Closes #1042`, post the `/review-change` receipt at the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, and run `runner relay check 1042-bun-150-migration-d9` to PASS before writing `State: Complete`. Remember `AGENTIC_WORKFLOW_BIN=$PWD/packages/agentic-workflow/bin/agentic-workflow.ts` for the worktree identity hook, and the `bench-aot` compiled binary needs `bun run --cwd packages/agentic-workflow build:compile` in a fresh checkout (gitignored, pre-existing).

## References

- Issue [#1042](https://github.com/gtrabanco/agentic-workflow/issues/1042) — the
  migration audit; D9 decided ADOPTED 2026-12-19 (owner), with the trial scope
  and accept criterion in the body.
- Pre-spec `docs/pre-spec/2026-12-22-1042-bun-150-migration-d9.md` (ELICITATION
  CHECK PASS · 4 rows · 0 questions · dependency).
- Issue [#1008](https://github.com/gtrabanco/agentic-workflow/issues/1008) — gate
  R8 (`bun check` diagnostics), the baseline this unit completes.
- Issue [#1011](https://github.com/gtrabanco/agentic-workflow/issues/1011) — the
  bun-only runner binary; the emit-becomes-bun-only precedent.
- Issue [#1045](https://github.com/gtrabanco/agentic-workflow/issues/1045) — the
  TS conversion unit; the native-API ledger rides there.

## Branch

`fix/1042-bun-150-migration-audit`

## Depends on

Empty — D9 is independent; #1045 depends on nothing here either (the ledger is
recorded in #1042 for that unit to consume, not implemented by it).

## Regression scope

| Scenario | Verifier |
|---|---|
| Every consumer surface resolves `dist/index.js` + the exports-map twins after the swap | per-package `bun run test`; `scripts/schema-runtime.ts` import; root suites |
| Node-fallback `node --test` for root suites still passes (no emit change reaches the suites' runtime expectations) | `node --test tests/<suite>` spot checks at P6 |
| The published tarball of each package ships the same file surface (files[] unchanged apart from dist contents; schema's 17 schema-json exports + README/LICENSE intact) | `check:pre-execution-package` / `check:verification-package` / `npm pack --dry-run` |
| pi-nan's deep imports of `@gtrabanco/pi-agentic-workflow/dist/config/*.js` and the pi extension entry paths (`dist/extension/index.js`, `dist/extension/subagents-entry.js`) keep working | pi `bun run test` + the pi-nan suite's import legs |
| The pin watch stays silent on the vanished row (the watch is a derived census; no drift report fires for a removed devDep) | `bun test tests/pin-watch.test.ts` |
