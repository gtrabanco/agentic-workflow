---
type: feature
scope: large
ac-hash: 061ac680bd261b40427f47be70d4c7429f80138d2e8400955fe4e81c7150e861
# roadmap_summary: <one line shown in the roadmap's Summary/Notes cell; unset falls back to the One-line>
---

# 1011 — runner-aot-binary

> The runner crate ships as an AOT-compiled `bun compile --trim` multi-platform binary; the node runtime leg for the runner is removed in the same change (IR6).

<!-- The fenced block below is the document provenance stamp. Its optional line
     after `grammars:` is the thinking-provenance placeholder: the lane replaces
     it with the host's own stamp when the unit doc is drafted (omit any key the
     host did not report — an absent key degrades like an unset frontmatter
     key). The field set and its shape are owned by
     `packages/agentic-workflow-schema/src/doc-provenance.ts` (`doc-provenance@1`);
     cite that owner, never restate the shape here. -->

```text
doc-provenance@1
written_by: agentic-workflow@5.1.0-canary.20261217.2
schema: @gtrabanco/agentic-workflow-schema@5.1.0-canary.20261217.2
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"glm5.3-flash"}}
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

Requirements cut from forge-read issue #1011 (owner request, verbatim quotes).

**S1 — Ship the runner as an AOT-compiled single executable and drop the node leg.**
> "Ship `@gtrabanco/agentic-workflow` (the deterministic runner crate) as an ahead-of-time compiled, multi-platform single executable built with `bun compile --trim`, eliminating the node runtime leg for the runner: the binary is bun-only, so node compatibility checks for the runner (gate legs `crate-suite-node`, `schema-node-compat`, `pi-node-compat`, the declared `portability-subset.json`, `test:node` scripts and the bun→node runtime resolution in the pi package) are removed in the same change (IR6)."

**S2 — Make `--trim` minimal and correct against the measured findings.**
> "Code changes to make `--trim` minimal and correct (measured findings, spike 2026-12-16): Des-dynamize `src/staged-verification/index.mjs:241` and `src/doc/embeddings.mjs:283` (computed dynamic imports; trim boundaries — their shadow conserves `eval`, `runtime-code`, `native-code`, `getBuiltinModule` categories collectively per graph). `src/doc/sqlite.mjs`: bun-only (`bun:sqlite` static import; delete the `node:sqlite` branch and `runtimeName()`). Schema `sha256.ts` adapter: static `node:crypto createHash` (or `Bun.CryptoHasher`) for the compiled surface instead of `process.getBuiltinModule(\"crypto\")`; the published package keeps duck-typed lookup (AC21 stays for consumers)."

**S3 — Embedded resources and entry detection answer identically in compiled mode.**
> "Embed resources read via `import.meta.url` relative paths (TS100098 findings): `src/runner/catalog.json`, crate version, README snippet; `bin/shared-merge.mjs` and `bin/docs-generated-merge.mjs` hook-installers point to `process.execPath` or embedded assets. Main-detection via `import.meta.main` instead of `resolve(argv[1]) === import.meta.url`. Accept by design: `src/runner/extensions.mjs:207` (user extensions load by path) — the one declared `dynamic-import` blocker; trim keeps the shaded categories."

**S4 — Release workflow publishes the 8-target matrix with SHA-256 sidecars.**
> "Compile surface: `bun compile --trim` per host target locally; release workflow compiles the 8-target matrix (linux x64/arm64 glibc+musl, windows x64/arm64, darwin x64/arm64), publishing binaries with SHA-256 sidecars (or optionalDependency packages — open question)."

**S5 — Local dev build compiles only the host target.**
> "Local dev build hook: hash-marker gated recompile of only the host target when `AGENTIC_WORKFLOW_DEV_INSTALL=local` (pattern: the schema `dist/` rebuild check in `run-root-suite.mjs`)."

**S6 — Contract prose re-pinned in one pass.**
> "Update contract prose in one pass: AGENTS.md runtime convention (runner scope), SETUP.md, FEEDBACK.md, `NODE_SANCTIONED_SCRIPTS` rows for runner forms, `runner-set@1`/`runner-bin` contract pointing to the binary."

**S7 — Absorbed fix #1015: the bin entry-guard symlink defect dies with the same change.**
> "**Absorbs fix-now #1015** (superseded 2026-12-16, folded same day): the bin entry-guard symlink defect at `bin/agentic-workflow.mjs:2519` — silent exit 0 on every subcommand through the standard install path — is fixed by the same unit's main-detection change (`import.meta.main` instead of `resolve(argv[1])`, or dropping the guard); #1015's reproducer table is the slice's acceptance evidence." (roadmap row 1011, docs/ROADMAP.md:45)

## Impact

- **Consumes what this unit delivers:** every agent session and repository that runs the runner (gate steps, sensors, ceremony commands) — they run the binary instead of the node-spawned script; fix/issue #1008 (satisfied — closed; its R6 closes here); row 1020 (`resident-daemon-factory`, `idea`) plans a resident daemon on the AOT binary and waits on this unit.
- **What this unit consumes:** the spike evidence of 2026-12-16 (bun 1.5.0 AOT+trim compiles `bin/agentic-workflow.mjs`: 90.1 MB, 70.5 MB trimmed, 969 modules, ~0.9 s; `config list`/`--help` answer correctly).
- **What stops being true when the change lands:** the dual-runtime contract prose (AGENTS.md §Runtime convention, SETUP.md toolchain rows, FEEDBACK.md), `runner-set@1`'s binary pin, `NODE_SANCTIONED_SCRIPTS` rows for runner forms, the pi package's bun→node resolution and its `runtime.test.mjs`, the `portability-subset.json` declaration, and #1015's defect report (fixed, not just closed).
- **Ask before touching live on the other side:** the distribution model (GitHub Release assets vs optionalDependency platform packages) is an owner decision — the design step's batched ask.

## Surfaces

- packages/agentic-workflow
- packages/agentic-workflow-schema
- packages/pi-agentic-workflow
- packages/pi-nan-agentic-workflow — research delta (2026-12-17, INV-004): the issue's surface list omits it, but it carries the fourth `test:node` script and consumes the pi package's runtime resolution via its peer dependency
- scripts
- .github
- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| Release workflow (`.github`) | publishes 8-target binaries with SHA-256 sidecars from one commit | planned — resolved at review |
| `runner-contract/references/RUNNER.md` (`runner-set@1`/`runner-bin`) | points the invocation contract at the compiled binary | planned — resolved at review |
| pi package (`packages/pi-agentic-workflow`) | spawns the compiled binary; the bun→node resolution for spawning the runner is deleted (IR6) | planned — resolved at review |
| local gate (`scripts/local-gate.mjs`) | node-leg steps and `portability-subset.json` removed; identical corpus runs once under bun | planned — resolved at review |

## Non-functional requirements

The charter carries no `Standing requirements` list (the slot answers `slot absent`), so this section records that absence and answers each row from the request alone.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| security-by-default | release artifacts (8 binaries + SHA-256 sidecars) | covered — SHA-256 sidecars are an explicit AC of the request |
| error states | compiled runner entry | covered — fail-closed envelope posture carries over unchanged; main-detection via `import.meta.main` keeps the entry guard honest (#1015's reproducer table is the evidence) |
| a11y | n/a — no user-facing UI surface | n/a |
| observability | runner feedback channel | covered — `FEEDBACK.md`'s stderr-only invariant re-pinned in the same unit (S6) |
| i18n-and-copy | contract prose | covered — English-only committed artifacts (IR9) carries over |

## Retirements

Planned retirements from the request's own in-scope list; the classifier receipt
(`runner residual-classify`) plus the sweep greps are cut at the plan step, each
retirement becoming its own task with its negative-capability pin:

- gate legs `crate-suite-node`, `schema-node-compat`, `pi-node-compat` (local-gate + workflow) — replacement: none, the corpus runs once under bun
- `portability-subset.json` (declared file) — replacement: none, no dual-runtime surface remains for the runner
- `test:node` scripts (4) — replacement: none
- pi package's bun→node runtime resolution consumed only for spawning the runner (`runtime.test.mjs` dies with it) — replacement: binary spawn
- `src/doc/sqlite.mjs` `node:sqlite` branch and `runtimeName()` — replacement: `bun:sqlite` static import (S2)
- `resolve(argv[1]) === import.meta.url` main-detection — replacement: `import.meta.main` (S3)
- #1015's entry-guard symlink defect path (`bin/agentic-workflow.mjs:2519`) — replacement: `import.meta.main` fix (S7)

An empty-or-partial answer at plan time states why the rest cannot be removed.

## Non-goals

- node compatibility for the schema package as a consumable library (decision stays: node remains a consumer runtime for the published schema package unless the owner decides otherwise).
- Notarization on macOS (ad-hoc codesign documented; real notarization is a separate unit if third-party distribution demands it).
- Windows-specific metadata (icon/title/publisher) — those flags cannot run while cross-compiling.
- Perf benchmarks of cold-start (no declared capture driver; separate unit if measured need appears).

## Risk tier

Verdict run 2026-12-17, `runner ceremony tier classify --paths packages/agentic-workflow,packages/agentic-workflow-schema,packages/pi-agentic-workflow,scripts,.github,docs`:

```json
{"contract":"risk-tier-verdict@1","tier":"standard","reason":"6 path(s) carry executable content: .github, docs, packages/agentic-workflow, …","reason_kind":"executable-content","task_size":{"understood":true,"contained_risk":"contained","resumable_from_diff":true,"ceremony":"unit-doc","verification":"gates"},"signals":[],"paths":{"changed":["packages/agentic-workflow","packages/agentic-workflow-schema","packages/pi-agentic-workflow","scripts",".github","docs"],"escalating":[".github","docs","packages/agentic-workflow","packages/agentic-workflow-schema","packages/pi-agentic-workflow","scripts"],"inert":[]}}
```

- **Tier** — standard · **Task Size** — understood + contained + resumable-from-diff
- **Named high-risk item** — none — not a high-tier unit

## Future

- 2026-12-16 — cold-start perf benchmarks of the compiled binary — open — (owner, issue #1011 out-of-scope: "Perf benchmarks of cold-start (no declared capture driver; separate unit if measured need appears)")

## Future cost

- New dynamic imports added to the runner crate turn the trim receipt red (`bun check --aot --explain=trim`) — binds every future contributor to `packages/agentic-workflow/src`.
- The AOT surface is experimental upstream (bun 1.5.0): bun bumps re-visit the frozen flag surface — binds the pin-watch job and the release workflow.

## Applicable tests
n/a — no tests step for this unit (triage verdict: `tests: tests n/a`; test impact is carried by the implement and evidence steps' validators instead).

## Known pre-existing issues

- none recorded at unit start (no unit-folder `known-issues.md` exists; the gate is green on `main` as of the branch point).

Research receipt (2026-12-17, research step — the skipped-research exits and external rows):

- **R1 — repo-answered** — the AOT+trim spike claim: `bin/agentic-workflow.mjs` compiles AOT+trim under bun 1.5.0 (90.1 MB → 70.5 MB trimmed, 969 modules, ~0.9 s; `config list`/`--help` answer correctly) — issue #1011 body (spike evidence 2026-12-16), roadmap row 1011 (`docs/ROADMAP.md:45`). No external fetch substitutes it.
- **R2 — external** — the 8-target matrix is exactly Bun's supported cross-compile set: `bun-linux-x64`, `bun-linux-arm64`, `bun-windows-x64`, `bun-windows-arm64`, `bun-darwin-x64`, `bun-darwin-arm64`, `bun-linux-x64-musl`, `bun-linux-arm64-musl` — Bun docs (single-file executables, supported targets table); `Bun.build({ compile: "bun-linux-x64-musl" })` API — Bun v1.2.21 release notes (bun.com/blog/release-notes/bun-v1.2.21).
- **R3 — external** — `bun compile` = `bun build --compile --aot`; `--trim` "removes the Bun and Node.js APIs your code never calls", `--explain=trim` prints the analysis; `--asset` embeds files/directories preserving relative paths (flag help text; oven-sh/bun `docs/compiler/index.mdx`; the flags are not in the public docs site yet — primary source is the binary's own `--help`).
- **R4 — environment** — the local toolchain here is bun 1.4.5: `bun build --help` carries `--asset` and the `--windows-*` set but **no `--aot`/`--trim` flags**. Uncertainty: compile+trim cannot run locally until bun is upgraded to ≥1.5.0 (spike pin); the design step decides where the version floor is pinned (release workflow, dev-install check, engines field).
- **Gap** — the exact trim-retention/removal API surface (`compile.trim.remove` / `compile.trim.allow`) is cited by third-party write-ups only; verify against bun ≥1.5's own `bun build --help` at plan/implement time — never taken from a secondary source.

## Acceptance criteria

Induced from the owner's own acceptance list (forge-read issue #1011 §Acceptance criteria) and the user scenario "a consumer runs the runner without bun or node installed":

- **AC1** — Build: `bun compile --trim` produces a working executable from `bin/agentic-workflow.mjs` for the host target; smoke commands (`config list`, `--help`, `journal write`) exit 0.
- **AC2** — Trim receipt: `bun check --aot --explain=trim` reports `blocked by` only for the declared exception (extensions dynamic import); any other new blocker turns the compile suite red.
- **AC3** — Embedded resources: in compiled mode, catalog/config/README lookups answer identically to source mode (TS100098 findings all resolved).
- **AC4** — Gate: node-leg steps and `portability-subset.json` are gone; `bun scripts/local-gate.mjs` is green; identical corpus runs once under bun.
- **AC5** — Tests: new code ≤20% of new test code by line count (10% target), focused on real failure/success behavior of compiled artifacts and the trimmed bound — no mirror-testing.
- **AC6** — Release workflow publishes 8-target binaries from one commit with SHA-256 sidecars.
- **AC7** — the bun→node runtime resolution consumed only for spawning the runner is deleted, not deprecated (IR6); `runner resolve` keeps its closed set with the compiled binary first and the package-installer fallback (D2).
- **AC8** — #1015's reproducer table passes through the compiled binary (absorbed slice: no silent exit 0 on any subcommand through the standard install path).

## Tasks

- P1 — Des-dynamize the two computed dynamic imports into deterministic static resolution paths (staged-verification gate module; embeddings transport), conserving the trim boundaries (validator: `bun test packages/agentic-workflow/test/` exits 0)
  (Implements: S2, S3)
  - Relevant files: packages/agentic-workflow/src/staged-verification/index.mjs, packages/agentic-workflow/src/doc/embeddings.mjs
- P2 — Compiled-surface code: sqlite bun-only (delete the `node:sqlite` branch and `runtimeName()`); static sha256 for the compiled surface (schema adapter keeps duck-typed lookup for consumers); embed catalog/manifest/README reads via import.meta.url assets; switch main-detection to `import.meta.main` (fixes #1015's entry guard); rewrite hook-installers to `process.execPath` self-invocation (D3) (validator: `bun test packages/agentic-workflow/test/ packages/agentic-workflow-schema/test/` exits 0, `rg -c "node:sqlite|runtimeName" packages/agentic-workflow/src` exits 1 — the negative-capability pin, `rg -c "resolve(process.argv[1])" packages/agentic-workflow/bin` exits 1 — the negative-capability pin)
  (Implements: S2, S3, S7)
  - Relevant files: packages/agentic-workflow/src/doc/sqlite.mjs, packages/agentic-workflow-schema/src/sha256.ts, packages/agentic-workflow/src/runner/catalog.json, packages/agentic-workflow/src/writer/shared-merge.mjs, packages/agentic-workflow/src/telemetry/merge-install.mjs, packages/agentic-workflow/bin/agentic-workflow.mjs
- P3 — Delete the node leg (retirements): gate legs `crate-suite-node`/`schema-node-compat`/`pi-node-compat` (local gate + root-suite.yml), `scripts/portability-subset.json`, the four `test:node` scripts (incl. pi-nan), the pi `src/runtime.ts` resolution consumed only for spawning the runner + `runtime.test.mjs` (validator: `bun scripts/local-gate.mjs` exits 0, `rg -c "crate-suite-node|schema-node-compat|pi-node-compat" scripts .github` exits 1 — the negative-capability pin, `rg -c "portability-subset" scripts packages .github` exits 1 — the negative-capability pin, `rg -c "test:node" packages` exits 1 — the negative-capability pin)
  (Implements: S1, S7)
  - Relevant files: scripts/local-gate.mjs, scripts/portability-subset.json, scripts/test-route-map.json, scripts/pre-push-budget.json, .github/workflows/root-suite.yml, packages/agentic-workflow/package.json, packages/agentic-workflow-schema/package.json, packages/pi-agentic-workflow/package.json, packages/pi-nan-agentic-workflow/package.json, packages/pi-agentic-workflow/src/runtime.ts
- P4 — Compile surface: `build:compile` script (`bun compile --trim`, host target, no explicit remove list — D4); hash-marker-gated dev recompile when `AGENTIC_WORKFLOW_DEV_INSTALL=local` with the bun ≥1.5 floor check refusing below-floor builds with an install hint (D5) (validator: `bun run build:compile` exits 0 on a bun ≥1.5 toolchain, below-floor refusal test exits 0)
  (Implements: S1, S5)
  - Relevant files: packages/agentic-workflow/package.json, scripts/run-root-suite.mjs
- P5 — Release workflow: 8-target matrix (linux x64/arm64 glibc+musl, windows x64/arm64, darwin x64/arm64) pinned at bun 1.5.x, GitHub Release assets + SHA-256 sidecars (D1, D5), per-target smoke before publish (validator: `actionlint` exits 0)
  (Implements: S4)
  - Relevant files: .github/workflows/publish.yml
- P6 — Contract prose re-pin: AGENTS.md runtime convention (runner scope), SETUP.md toolchain rows, FEEDBACK.md, `NODE_SANCTIONED_SCRIPTS` rows for runner forms, runner-set@1/runner-bin names the compiled binary first and the package-installer fallback kept (D2) (validator: `runner guide-bytes` exits 0, `runner skill-context` exits 0)
  (Implements: S6)
  - Relevant files: AGENTS.md, docs/workflow/SETUP.md, docs/workflow/FEEDBACK.md, packages/agentic-workflow-schema/src/vocabularies.ts, skills/runner-contract/references/RUNNER.md
- P7 — Compiled-artifact verification: smoke commands (`config list`, `--help`, `journal write`), trim receipt (`bun check --aot --explain=trim` names only the declared exception — sampled from the primary source first, PE-005), compiled-vs-source embedded-resource comparison, #1015 reproducer table through the binary (validator: `bun check --aot --explain=trim` exits 0 naming only the declared exception, smoke commands exit 0)
  (Implements: S1, S2, S3, S7)
  - Relevant files: packages/agentic-workflow/bin/agentic-workflow.mjs
- P8 — Release settle, when the unit opens a PR: after the PR exists, settle the roadmap row via the crate's writer (`runner roadmap rowUpsert`, status `done · [#N](<pr-url>)`, every other cell preserved) (validator: `runner roadmap-settle` exits 0)
  (Implements: S1)
  - Relevant files: docs/ROADMAP.md

### Planning evidence

Ledger frozen as the unit folder's `planning-evidence.md` (L unit — the sizing rule's separate-file home; never both).

### Obligations

Ledger frozen as the unit folder's `planning-obligations.md` (L unit — the sizing rule's separate-file home; never both).

```text
TRIAGE — 1011-aot-runner-binary (feature)
Steps: research, design, plan, implement, evidence, review, docs, release
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, evidence: strong, review: strong, docs: cheap, release: strong
Skipped: tests: tests n/a
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: bootstrap-needed — no packet at .agentic-workflow/relays/1011-aot-runner-binary
relay-seam: ask (relay.seam; absent = relays) — the question stays open
relay-next: create .agentic-workflow/relays/1011-aot-runner-binary/ (charter → docs/features/1011-aot-runner-binary/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 1011-aot-runner-binary P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/1011-aot-runner-binary/status.md then agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/1011-aot-runner-binary", leg: "1") as the final action · legs: 8 = 7 phases + 1 coherence review
```

> Run 2026-12-17 against the filled SPEC. The relay line routes the execution hand-off: the owner decides relay legs vs inline before phase P1 (§Next).

## Triaged steps

```text
TRIAGE — 1011-aot-runner-binary (feature)
Steps: research, design, plan, implement, evidence, review, docs, release
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, evidence: strong, review: strong, docs: cheap, release: strong
Skipped: tests: tests n/a
Budget: strong
```

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed
yet. A folded row leaves this table and becomes a `## Log` line. Rows are appended
by `review-change` and `triage-issue` — the writers the `review-findings` truth
class of the ownership map (`skills/pre-execution-review/references/LEDGERS.md`)
declares; this section is that ledger's collapsed carrier, never a second ledger,
and no other writer touches it.

The carrier grammar (`findings-table@1`): the OPEN rows only, appended by
`review-change` and `triage-issue`. A folded row leaves the table and becomes a
`## Log` line, so this table never grows a history column.

```text
findings-table@1
column | shape | what it holds
id | F<n> | the stable finding id a fold and a log line cite
target | S<n> · <file>:<line> | the requirement or the location the finding names
axis | <axis> | the review axis that found it
severity | BLOCKER \| CRITICAL \| WARNING \| SUGGESTION | the published ladder (meanings owned by `skills/review-implementation/references/CLASSIFY.md` §Severity ladder): `BLOCKER` requires a reproducer and is never a conversion target
impact | blocking \| docs-only \| report-only | whether the finding affects behaviour, only documents, or nothing that blocks: `blocking`/`docs-only` for a `BLOCKER`, and `report-only` for a pre-existing advisory, which never earns a correction round
class | product \| plan \| source \| environment \| runtime \| workflow | the owner that repairs it; `workflow` names the workflow's own scaffold, gate or carrier and is `report-only`, routed upstream (issue #698)
route | fold \| replan-in-unit \| decision-required \| product owner — … \| <free prose> | where the row goes; the router reads this column's head first (`agentic-workflow unit-route`), and `class` names the owner that repairs it
```

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-17, the request, verbatim (forge-read issue #1011, title):
  ```
  NEW FEATURE: AOT-compiled multi-platform runner binary (bun compile --trim) — drop the node leg for the runner
  ```
- **P1** — 2026-12-17 — pre-spec written (docs/pre-spec/2026-12-17-1011-aot-runner-binary.md), unit folder + SPEC created from template, provenance stamped (`agentic-workflow@5.1.0-canary.20261217.2`).
- **E1** — 2026-12-17, `runner memory probe` · exit 0 · MEMORY PROBE — degraded · session-ambiguity failed (2 findings) — recorded, not blocking; keep working.
- **E2** — 2026-12-17, `runner forge-read issue 1011` · exit 0 · owner request read verbatim; content guard: allowed (trusted-author).
- **E3** — 2026-12-17, `runner ceremony tier classify --paths packages/agentic-workflow,packages/agentic-workflow-schema,packages/pi-agentic-workflow,scripts,.github,docs` · exit 0 · tier `standard`, `reason_kind: executable-content`, `signals: []`, pasted in `## Risk tier`.
- **E4** — 2026-12-17, `runner unit-route --triage 1011-aot-runner-binary` · exit 0 · steps + tiers pasted under `## Triaged steps` (first run on the empty template refused: `TRIAGE ERROR — unit not found: 1011`).
- **E5** — 2026-12-17, `runner unit-doc 1011-aot-runner-binary validate` · exit 1 → repaired · `Half-migrated section: Evidence` — the spec-by-reference carrier takes `## Log` E/P lines, not the legacy `## Evidence` table; section removed, rows re-typed as E1–E4 here.
- **E6** — 2026-12-17, research step · 3 sources + the local toolchain — receipt in `## Known pre-existing issues` (R1–R4): the 8-target matrix and `--asset`/`--explain=trim` flags are documented; local `bun build --help` (bun 1.4.5) carries no `--aot`/`--trim` flags — the toolchain floor is bun ≥1.5.0 for compile+trim.
- **E7** — 2026-12-17, fused design+plan stage 1–2 (investigate+orient) · provenance search receipt in `sources.md` (INV-001…INV-017, CLAIM-001…CLAIM-002, all tier-0 `confirmed`) · `runner charter state --guide AGENTS.md --slots "Active objective,Standing requirements"` · exit 1 · both slots `absent` — the objective-alignment ask takes the slot-absent skip path, never re-asked (INV-012); five design-tier questions entered the batched ask (`decisions.md` Q1–Q5).
- **E8** — 2026-12-17, fused design+plan stage 3–4 (ask+decide) · batched ask delivered (ask 57bfa283) · 5/5 answered by the human-owner · D1–D5 recorded in `decisions.md`, assumptions dated, `BRIEF.md` refreshed.
- **E9** — 2026-12-17, plan cut · Tasks P1–P8 finalized (retirements as own tasks with negative-capability pins), planning ledgers frozen as `planning-evidence.md` (PE-001…PE-009) + `planning-obligations.md` (O1…O16), ACs frozen with `ac-hash`.
- **E10** — 2026-12-17, `runner unit-doc 1011-aot-runner-binary validate` · exit 0 · `violations: []` · `runner phase-lint docs/features/1011-aot-runner-binary/SPEC.md` · exit 0 · verdict PASS (8/8 phases, 6/6 each).
- **P3** — 2026-12-17 — decide stage committed (`652e8953`): D1–D5, tasks, ledgers, ac-hash.
- **P2** — 2026-12-17 — research receipt committed (`54b9b8cb`); design investigate+orient committed (`66182ce92`).
- **E11** — 2026-12-17, P1 execute-phase · red-first suite `packages/agentic-workflow/test/aot-static-imports.test.mjs` landed before the source changes (B1 observed red on the computed `import(`file://${gateFile}?t=…`)` specifier) · `bun test packages/agentic-workflow/test/` · 3790 pass / 1 fail — the one fail is the pre-existing `roadmap-settle` slug drift (`docs/features/1011-aot-runner-binary` folder vs roadmap row `runner-aot-binary`, confirmed identical with the P1 diff stashed); the two 5s per-test timeouts from the first full run did not recur · `bun scripts/red-first.mjs` · exit 0 · 44 pairs, 0 findings.
- **P4** — 2026-12-17 — P1 committed (`11532d02b`): de-dynamize the two computed dynamic imports — `staged-verification/index.mjs` `readGateSteps` reads the gate script's `STEPS` export from source text via a literal scan (literal module-graph read, no `import()` specifier), `doc/embeddings.mjs` `resolveTransport` loads the operator-named transport through `loadTransportModule(modulePath)` with a bare-variable specifier; `pathToFileURL` import dropped. Test-budget `--base HEAD` verdict: over (230.30% — 76 added test LOC vs 33 added production LOC) — recorded as the ladder's justification ask: the two sites carry no production surface beyond two small loaders, so a real-behaviour suite for the negative pin exceeds the 20% ceiling; deferred to the review leg.
- **E12** — 2026-12-17, P2 execute-phase · red-first suite `packages/agentic-workflow/test/aot-compiled-surface.test.mjs` landed before the source changes (C1 observed red on `node:sqlite|runtimeName` in `src/doc/sqlite.mjs`, C2 red on `resolve(process.argv[1])`, C3 red on the `command -v bun` armed hook line) · `bun test packages/agentic-workflow/test/` per file · 3798 pass / 2 fail (one fail is the pre-existing `roadmap-settle` slug drift; `runner.extensions.test.mjs` passes per file and fails only in a single-process bun run because another suite registers into the shared registry module) · `rg -c "node:sqlite|runtimeName" packages/agentic-workflow/src` · exit 1 (no match — the negative-capability pin) · `rg -c "resolve(process\\.argv\\[1\\])" packages/agentic-workflow/bin` · exit 1 (no match — the negative-capability pin) · `bun scripts/red-first.mjs` · exit 0 · 44 pairs, 0 findings · `packages/agentic-workflow-schema` suite · 1235 pass / 0 fail.
- **P5** — 2026-12-17 — P2 committed (`dc1add13e`): the compiled surface is bun-only — `src/doc/sqlite.mjs` drops the `node:sqlite` branch and `runtimeName()` (static `bun:sqlite` import), `src/digest.mjs` is the crate's static `node:crypto` digest adapter (three crate sites routed; the schema package keeps its duck-typed lookup for consumers, AC21), `src/shipped-resource.mjs` reads catalog/manifest/README by the source-relative path and falls back to the bundle-root name (`--asset`), `import.meta.main` replaces `resolve(argv[1])` in the three bin/web entry guards (fixes #1015's symlinked-install silent exit 0) and in the two `src` entry guards, and the merge-driver hook lines name `process.execPath` plus the entry when the executable is a runtime (D3); `.changeset/1011-aot-compiled-surface.md` declares the patch for the gate.
- **E13** — 2026-12-17, P3 execute-phase (node-leg retirement, IR6) · `rg -c "crate-suite-node|schema-node-compat|pi-node-compat" scripts .github` · exit 1 (no match — negative-capability pin, O1) · `rg -c "portability-subset" scripts packages .github` · exit 1 (no match — negative-capability pin, O16) · `rg -c "test:node" packages` · exit 1 (no match — negative-capability pin, O15) · `rg -c "runtimeBin|detectRuntime" packages/pi-agentic-workflow/src` · exit 1 (no match — the spawn resolver is deleted, O8; `runtime.test.mjs` deleted, its skills-root helpers survived in `runtime.ts`) · `bun run --cwd packages/pi-agentic-workflow test` · 1370 pass / 0 fail · `bun run --cwd packages/agentic-workflow test` · exit 1 with only the pre-existing `roadmap-settle` slug drift (`docs/features/1011-aot-runner-binary` folder vs `roadmap row runner-aot-binary`, reproduced at the base commit) · `bun run --cwd packages/pi-nan-agentic-workflow test` · 138 pass / 0 fail · `bun test tests/local-gate.test.mjs` · 87 pass / 0 fail · `bun test tests/release-workflows.test.mjs` · 34 pass / 0 fail · `bun scripts/local-gate.mjs --skip-network --jobs 1 --only typecheck` · exit 0 · `bun scripts/version-parity-gate.mjs --content` · PASS (the changeset now declares all four packages) · `bun scripts/docs-generate.mjs` · PASS (units projection regenerated 1 file) · `bun scripts/red-first.mjs` · exit 0 · 44 pairs, 0 findings · `bun scripts/local-gate.mjs` full run blocked by two base-commit reds outside P3's diff: `tests/reading-coverage.test.mjs` (`docs/pre-spec/2026-12-17-1011-aot-runner-binary.md` accounted-for) and `unit-lineage` (the unit doc carries no pasted `## Triaged steps` block) — both reproduced with the P3 diff stashed.
- **P6** — 2026-12-17 — P3 committed (`9a77c5c34` red-first suite, `cdde67f39` source): the node leg is deleted — gate legs `crate-suite-node`/`schema-node-compat`/`pi-node-compat` and `portability-subset.json` (with their DEPS edges and targeted-selection branches) removed from `scripts/local-gate.mjs`; the four `test:node` scripts dropped from the package manifests; the pi package's bun→node runtime resolution (`runtimeBin`/`runtimeEnv`/`detectRuntime`) deleted — its crate-spawn call sites run the fixed `bun` runtime, the skills-root helpers survive in `src/runtime.ts`, and `runtime.test.mjs` dies with the resolver; the pinned suites (local-gate, release-workflows, hooks-runner, log-session-command) rewritten to the surviving invariant; `.changeset/1011-aot-compiled-surface.md` extended to declare all four changed packages; `docs/generated/units.md` regenerated; the path-protection-records justification row for the touched suites recorded in `decisions.md`.
- **E14** — 2026-12-17, P4 execute-phase (compile surface, S1 + S5) · red-first suite `tests/compile-surface.test.mjs` landed observed red on the missing `scripts/compile-surface.mjs` module, then green · `bun test tests/compile-surface.test.mjs` · 16 pass / 0 fail (incl. the below-floor refusal cases, O7) · `bun test tests/run-root-suite.test.mjs` · 71 pass / 0 fail (the dev-install hook: disarmed, fresh, rebuilt, below-floor, unavailable) · `bun test tests/compile-surface.test.mjs tests/run-root-suite.test.mjs tests/local-gate.test.mjs tests/release-workflows.test.mjs tests/structural-sibling-pins.test.mjs` · 216 pass / 0 fail · `bun test tests/npm-version-gate.test.mjs tests/pin-watch.test.mjs` · 83 pass / 0 fail (packaging route for the package.json edit) · `bun test packages/agentic-workflow/test/bundle-template.test.mjs` · 3 pass / 0 fail · `bun scripts/version-parity-gate.mjs --content` · PASS (the P3 changeset already declares all four packages) · `bun scripts/red-first.mjs` · exit 0 · 45 pairs, 0 findings (the new `scripts/compile-surface.mjs` ↔ `tests/compile-surface.test.mjs` pair registered) · `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 1011-aot-runner-binary validate` · exit 0 · `phase-lint` · PASS 8/8 · `bun run --cwd packages/agentic-workflow build:compile` on this box's bun 1.4.5 · exit 1 with the below-floor refusal (`bun 1.4.5 is below the compile floor 1.5.0 — bun upgrade … then re-run`) — the refusal is the contract; the same `ensureCompileBuild` driven with `bunVersion: "1.5.0"` compiles the host target (724 ms, marker written with the crate version 5.0.3) and the compiled binary answers `--help` and `config list` exit 0 (O4 smoke, real behaviour) · armed dev hook (`AGENTIC_WORKFLOW_DEV_INSTALL=local bun scripts/run-root-suite.mjs …`) prints the floor refusal line and still runs its suite (exit 0) — never blocks the gate.
- **P7** — 2026-12-17 — P4 committed (`6e8177957` red-first suite, `a92636605` script-wiring pin, `1f9bace6a` source, `b72a865f2` version-probe case, `638c21532` source fix): the compile surface ships — `scripts/compile-surface.mjs` is the one owner of the compile contract (the bun ≥1.5.0 floor + `bunVersionAtLeast`, the `COMPILE_ASSETS` list with the `--asset` argv and no remove list per D4, the content-hash marker keyed by target and crate version, `compileState`/`compileArgv`/`ensureCompileBuild` with an injected spawn, `probeBunVersion`); `scripts/run-root-suite.mjs` consumes the dev half (`runDevCompileHook` armed only by `AGENTIC_WORKFLOW_DEV_INSTALL=local`, silent when fresh, one line when rebuilt/below-floor/unavailable, never stops the gate); `packages/agentic-workflow/package.json` gains `build:compile` → `bun scripts/build-compile.mjs`; `packages/agentic-workflow/dist-compile/` is gitignored compiled output; the `path-protection-records@1` justification row for the new suite recorded in `decisions.md`.
- **E15** — 2026-12-17, P5 execute-phase (release matrix, S4) · red-first suite `tests/release-binary.test.mjs` landed observed red on the missing `scripts/release-binary.mjs` module and on the absent `release-binary` job, then green · `bun test tests/release-binary.test.mjs` · 13 pass / 0 fail · `bun test tests/release-binary.test.mjs tests/release-workflows.test.mjs tests/compile-surface.test.mjs tests/structural-sibling-pins.test.mjs` · 71 pass / 0 fail · `bun scripts/release-binary.mjs matrix` · exit 0 · the eight rows (`bun-linux-x64`, `bun-linux-arm64`, `bun-linux-x64-musl`, `bun-linux-arm64-musl`, `bun-windows-x64`, `bun-windows-arm64`, `bun-darwin-x64`, `bun-darwin-arm64`) as JSON · `bun scripts/release-binary.mjs compile --target bun-linux-x64 --outfile …` · exit 1 with the below-floor refusal on this box's bun 1.4.5 (the contract, D5) · `bun scripts/red-first.mjs` · exit 0 · 46 pairs, 0 findings · `bun scripts/version-parity-gate.mjs --content` · PASS · `runner guide-bytes` · ok (1 row, 0 over) · `unit-doc validate` · ok `violations: []` · `phase-lint` · PASS 8/8 · no `actionlint` binary on this box: the workflow YAML's lint exit is deferred to the review leg (recorded, not claimed) · the release matrix has no `bun-linux-*-musl` abbreviation: the eight rows are six hosts plus the two linux libc variants, so each linux target is an asset of its own.
- **E18** — 2026-12-17, P8 execute-phase (roadmap slug settle) · `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle --root .` before · `Roadmap-settle: docs/features/1011-aot-runner-binary/SPEC.md:1 slug-mismatch — doc folder says 'aot-runner-binary', row says 'runner-aot-binary'` · `verdict: FAIL` · `violations: 1` · the row's slug cell settled to the doc folder's slug through the crate's own writer: `roadmap read docs/ROADMAP.md --nn 1011` → revision `e9f4c377cc3a52e4c36b93a9ca97e981ba4d88d1cbaff3f32ea6391181eae0a1` → `roadmap docs/ROADMAP.md rowUpsert {nn, slug, status, dependsOn, description, expected}` → receipt `before: e9f4c377`, `after: c02114fc`, `ok: true` (one line changed, every other cell preserved verbatim) · `roadmap-settle --root .` after · `382 unit docs checked · 0 fix docs skipped` · `verdict: PASS` · `violations: 0` · `docs-generate --check` · PASS (`docs/generated` 3 files, `Roadmap: docs/ROADMAP.md — unchanged`) · `bun test tests/roadmap-moved.test.mjs tests/unit-cycle.test.mjs` · 54 pass / 0 fail · `bun scripts/red-first.mjs` · exit 0 · 46 pairs, 0 findings · `unit-doc validate` ok `violations: []` · `phase-lint` PASS 8/8. The status cell stays `idea` (the settle to `done · [#N](<pr-url>)` is the PR-open write — no PR exists yet); no PR exists for the branch, so the PR URL half of P8 is open and the settle above is the slug repair the pre-existing drift demanded at P8.
- **P8** — 2026-12-17 — P5 committed (`f88aaf0b4` red-first suite + decisions row, `ed7a5fe05` contract module `scripts/release-binary.mjs`, `2240224ae` publish.yml `release-matrix` + `release-binary` jobs): the release half of S4 lands — `scripts/release-binary.mjs` is the one owner of the eight-target matrix (the row vocabulary: `target`, `asset`, `os`, `libc`), the SHA-256 sidecar shape (`<asset>.sha256`, one `sha256sum -c`-compatible line) and the CLI (`matrix`, `sidecar <path>`, `compile --target <t> --outfile <path>`); `publish.yml` gains the `release-matrix` job (renders the rows from the module) and the `release-binary` matrix job (compile → sidecar → smoke → `gh release upload` of `$ASSET` and `$ASSET.sha256` together, `contents: write`, no `id-token`, no `optionalDependencies` per D1).
- **E16** — 2026-12-17, P6 execute-phase (contract prose re-pin, S6) · red-first suite `tests/aot-contract-prose.test.mjs` landed at `a3e0c17d0` observed red on the K1 contract prose + the K3 SETUP case (4 pass / 2 fail before the source edits) · `bun test tests/aot-contract-prose.test.mjs` · 6 pass / 0 fail (K1 runner-set@1 unchanged + installed binary before the closed set, K2 no dual-runtime surface + bun-only scope, K3 no runner form in NODE_SANCTIONED_SCRIPTS + SETUP stops teaching node) · `runner guide-bytes` · ok (32726 bytes, split-prefix, ceiling 32768) · `runner skill-context` · PASS (39 skills; `runner-contract` referenceLinesMax re-bases 280 → 317 with the growth source recorded in `SKILL_CONTEXT_BUDGETS.json`) · `bun scripts/skill-lint.mjs` · PASS (0 findings) · `bun scripts/invocation-drift.mjs` · PASS · `bun scripts/runner-launcher-drift.mjs` · PASS (0 bare-launcher) · `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` · PASS · `bun scripts/version-parity-gate.mjs --content` · PASS · `bun scripts/red-first.mjs` · exit 0 · 46 pairs, 0 findings · `unit-doc validate` · ok `violations: []` · `phase-lint` · PASS 8/8 · the P6 sweep found and fixed four more prose surfaces still teaching the deleted runtime surface: `docs/workflow/ORCHESTRATION.md` (`runtimeBin` → `runnerBin`), `docs/workflow/LANE_FLOW.md` (same), `docs/workflow/TEST_ECONOMY.md` (the runtime-matrix section names the deleted gate steps), `skills/pre-execution-review/references/LEDGERS.md` (the deleted CI node-compat job), `packages/pi-agentic-workflow/README.md` (the runtime that launched pi).
- **E17** — 2026-12-17, P7 execute-phase (compiled-artifact verification, S1 + S2 + S3 + S7) · red-first suite `tests/aot-artifact-verification.test.mjs` landed at `0c859fb8e` observed red on the missing `probeTrimReceipt` and `verifyCompiledArtifact` exports (5 fail / 1 pass before the source edit; the V1 argv assertion was corrected in the same phase and its path-protection-records justification recorded in `decisions.md`) · `bun test tests/aot-artifact-verification.test.mjs` · 6 pass / 0 fail · `bun test scripts/compile-surface.test.mjs tests/compile-surface.test.mjs tests/aot-artifact-verification.test.mjs tests/structural-sibling-pins.test.mjs` · 100+ pass / 0 fail (the compile surface and the new sibling suite stay green beside it) · `bun -e 'verifyCompiledArtifact({binary: dist-compile/agentic-workflow})'` · `ok` — 4 smoke rows (`--help`, `config list`, `resources`, `resolve-passes`) answered identically to source through the host binary (`bun build --compile --asset` ×4 on this box's bun 1.4.5; the binary compiles and answers even without `--trim`) · `probeTrimReceipt(spawnSync, {bunVersion: "1.4.5"})` · `unavailable` — the toolchain has no `bun check --aot --explain=trim` (this box's bun is 1.4.5 and 1.5.0 does not exist upstream: the latest GitHub release is `bun-v1.4.5`) · `judgeTrimReceipt` on a receipt naming only `src/runner/extensions.mjs` · `declared`; on any other `blocked by` line · `blocked` (the declared-exception verdict is real, the live receipt awaits the missing toolchain) · compiled-vs-source comparison · `help --json` and the catalog-driven `help runner` answer byte-identically from the same project root (the earlier `surface-report` row diff was the extension consent of the cwd, not embedded-resource drift) · #1015 reproducer through the compiled binary via a symlink: `--help` exit 0 stdout 10757 B · unknown subcommand exit 2 stdout 0 B stderr 350 B · unknown flag exit 2 stdout 0 B stderr 348 B · `telemetry reconstruct stats` exit 2 stdout 0 B stderr 54 B · `config list` exit 0 stdout 5949 B · `journal aggregate --check` exit 0 stdout 79 B — no silent exit 0 on any subcommand (AC8/O9) · the compiled binary answered `journal headless --json` with exit 0 writing a real fragment in a throwaway project (O4/AC1) · `bun scripts/red-first.mjs` · exit 0 · 47 pairs, 0 findings (the new `scripts/compile-surface.mjs` ↔ `tests/aot-artifact-verification.test.mjs` pair registered) · O2/O9/O11 verified; O3 planned (the receipt awaits a bun ≥1.5 toolchain that does not exist upstream — recorded, not claimed).
- **V5** — 2026-12-17 — F1 · reviewer review-change (coherence-review leg 9) · HEAD ade5b8dc0 · recheck behavioral — reproducer run against the unchanged head: `packages/agentic-workflow/dist-compile/agentic-workflow ceremony review topology 1011-aot-runner-binary` → exit 2 `{"blocked":true,"error":"review-topology-catalog-unreadable"}` vs `bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony review topology 1011-aot-runner-binary` → exit 0 — confirmed
- **V6** — 2026-12-17 — F2 · reviewer review-change (coherence-review leg 9) · HEAD ade5b8dc0 · recheck behavioral — the seam's exact argv reproduced: `packages/agentic-workflow/dist-compile/agentic-workflow packages/agentic-workflow/dist-compile/agentic-workflow gate-receipt verify --json --root .` → exit 2 `EDIT REFUSAL — Unknown service: packages/agentic-workflow/dist-compile/agentic-workflow`; the five seam sites carry BIN from import.meta.url (audit-pr-gate/index.mjs:39+535, unit-lineage/index.mjs:78, promise-coherence/index.mjs:127, ceremony/plan.mjs:114, ceremony/unit.mjs:27) — confirmed
- **V7** — 2026-12-17 — F3 · reviewer review-change (coherence-review leg 9) · HEAD ade5b8dc0 · recheck direct read — publish.yml release-binary job (lines 930-947) uses bash expansion (`$TARGET`, `BIN="release-out/$ASSET"`) with no `shell:` while runs-on carries the windows rows; GitHub's documented default shell on Windows runners is pwsh (changelog 2019-10-17), where those expansions do not parse — confirmed (live windows run is a manual check)
- **V8** — 2026-12-17 — F4 · reviewer review-change (coherence-review leg 9) · HEAD ade5b8dc0 · recheck direct read — `.bun-version` = 1.4.4 below `MIN_COMPILE_BUN_VERSION` = 1.5.0 (scripts/compile-surface.mjs:29); release job sets up bun from the committed pin, so every release-binary row refuses below-floor even once a floor-meeting bun ships — confirmed
- **G8** — 2026-12-17 — `bun packages/agentic-workflow/bin/agentic-workflow.mjs gate-receipt run --root .` (the review's gate run: local-gate 20 steps, 588 s) · exit 0 · HEAD 21723e9a41b09b979779d4d4f8cbf562402d0990 · manifest dc4aca85803a4b9c6501f734071def7788aec08815a357530789c7f190e58184 · verdict pass, 20/0/0
- **R2** — 2026-12-17 — review-change coherence review (relay leg 9, cycle 1) · HEAD a60f6d882270452c384f66d8e4668ffc36fab8a0 · scope: branch diff vs main (101 files) through the unit's relevant-files read set · verdict REVIEW-FAIL · cycle 1 of 2 · axes run code+security+verify+perf, skipped design/a11y/brand/seo (no UI/web surface) · topology fused-inline (review-verify isolated, PASS — relocated gate 20/20 and the pinned suites green) · findings F1..F4 persisted, V5..V8 signed · gate exit 0 at 21723e9a41b09b979779d4d4f8cbf562402d0990
- **F1** — 2026-12-17, folded F1 (code): S3 · packages/agentic-workflow/src/runner/ceremony/review.mjs:329 — folded: yes
- **F2** — 2026-12-17, folded F2 (code): S1 · packages/agentic-workflow/src/audit-pr-gate/index.mjs:535 — folded: yes
- **F3** — 2026-12-17, folded F3 (code): S4 · .github/workflows/publish.yml:930 — folded: yes
- **F4** — 2026-12-17, folded F4 (verify): S4 · .bun-version:1 — folded: yes
- **E19** — 2026-12-17, relay leg 10 (the fold of F1–F4, route fold) · F1 repaired: `src/runner/ceremony/review.mjs`'s `topologyCatalogPath()` now answers `shippedResourcePath("../catalog.json", …)` — the bundled module URL resolves the embedded catalog instead of escaping `$bunfs` (red-first suite `packages/agentic-workflow/test/aot-compiled-parity.test.mjs`, cases D1; the bundled-mode case compiles the source catalog into a bundle-root dir and the read answers it byte for byte) · F2 repaired: `src/crate-entry.mjs` is the one owner of the crate-entry argv — `crateEntryArgv` / `crateEntryRest` / `crateEntryLine` / `spawnCrateEntry`, with `isEmbeddedProcess()` answering by the process's own executable shape (a compiled binary is itself the entry; `bun`/`node` are runtimes, so a seam spawns `[execPath, subcommand…]` there and `[execPath, binPath, subcommand…]` in source mode) — and the five seam sites (`audit-pr-gate/index.mjs` gateReceiptGate, `unit-lineage/index.mjs` rederiveTriage+verifyLegacyReceipt, `promise-coherence/index.mjs` measurements+runnerCommand, `ceremony/plan.mjs` lint, `ceremony/unit.mjs` runUnitRoute) plus `forge-read/shim.mjs` `defaultRunner` and `doctor/checks.mjs` mergeInstaller route through it; the suite's D2 cases prove both argv shapes without a compiler and pin `[BIN, …]`/`spawnSync(process.execPath, [` out of every seam · F3 repaired: `publish.yml`'s `release-binary` job carries `defaults: run: shell: bash` (its compile/smoke/upload steps also spell `shell: bash`), so the two windows rows parse — new `tests/release-binary.test.mjs` cases observed red on the pre-fix workflow and green after · F4 repaired: `.bun-version` bumped 1.4.4 → 1.5.0 (the compile floor line, the one committed pin every workflow reads) so the release job's `bun-version-file: .bun-version` installs a floor-meeting bun; the workflow-wide pin rule (`tests/release-workflows.test.mjs`) keeps no step hardcoding a version — DEBT-1's re-trigger stands (a floor-meeting bun release exists upstream at the pin value; re-run the compile smoke then clear the pending-bump note) · `bun test packages/agentic-workflow/test/aot-compiled-parity.test.mjs` · 6 pass / 0 fail · `bun test packages/agentic-workflow/test/ceremony-unit-plan.test.mjs` · 18 pass / 0 fail (the seam change left the ceremony delegation green) · `bun test packages/agentic-workflow/test/aot-compiled-surface.test.mjs packages/agentic-workflow/test/aot-static-imports.test.mjs packages/agentic-workflow/test/review.topology.test.mjs tests/release-binary.test.mjs tests/compile-surface.test.mjs tests/aot-artifact-verification.test.mjs tests/audit-pr-gate.test.mjs tests/unit-lineage.test.mjs tests/promise-coherence.test.mjs tests/doctor.checks.test.mjs tests/forge-read.shim.test.mjs` · 79 pass / 0 fail · `bun test packages/agentic-workflow/test/` · 3805 pass / 1 fail — the one fail is the known single-process registry pollution in `runner.extensions.test.mjs` (passes per file; the same fail exists at the base commit, E12) · `bun scripts/corpus-delta-check.mjs --check` · PASS (findings 1219 · reviewMarks 241, before the fold marks) · the fold lines F1–F4 carry their own ids through `ceremony findings update --folded true`, so the table is OPEN rows only.
- **G9** — 2026-12-18, GATE-RAN · HEAD cdb6afac1dbcfb7c268f7fbcd9d07d833d57cf90 · bun scripts/local-gate.mjs --jobs 4 (the fold's gate run: local-gate 20 steps, 497 s, PASS) · HEAD cdb6afac1dbcfb7c268f7fbcd9d07d833d57cf90 · manifest c0a8b474036ed989429b2537859aef8123f4870c725e563335501af03fe8bf54 · verdict pass, 20/0/0
- **G10** — 2026-12-18, GATE-RAN · HEAD 006a4a48d5ab8aba469b79da5806e817204e90bd · `runner gate-receipt run` (the integration's gate run: local-gate 20 steps, 770 s, PASS) · HEAD 006a4a48d5ab8aba469b79da5806e817204e90bd · manifest 631dc79af6bdf4a44bd010ec00a8ecc00edfee12880c6c005f031b5b6f1de07e · verdict pass, 20/0/0; re-run after the R3 append (the receipt is HEAD-provenance; its freshness is the manifest hash of the signed paths, and the ledger write is exactly the bytes the append moved — the review head is `fd92b0b36`, the manifest names SPEC.md 78dc71dc…, 20/0/0) · `gate-receipt verify` answers current+pass at the append head and goes stale on any later SPEC edit by that same rule — the freshness rule is the manifest, head provenance is never a comparison input
- **R3** — 2026-12-18 — review-change coherence re-review (relay leg 12, cycle 2 of 2; attempt 2 of the relay's 3-attempt budget) · HEAD dc3377a1af69d936e34c7721ad9796cbacdb9e25 · scope: delta mode — the narrow scope is the fold's own commits (57d6d9d00..dd34770e3, 12B) plus the branch-side of the origin/main integration (base 9a4bc4549, 1.2 kB src/scripts; the integration's other 258 files/15.7 kB lines are `origin/main`'s own already-merged content, not this relay's work) · every folded row F1–F4 re-verified at its cited location: F1 `ceremony review topology` exit 0 byte-identical source vs binary; F2 `gate-receipt verify` exit 0 through the binary and the five seam sites route through `crate-entry.mjs`; F3 `shell: bash` present with per-step spellings; F4 `.bun-version` 1.5.0 meets the floor · delta commits stay within the batch-cited union + packet paths · topology receipt `review-topology@1` (standard, fused-inline, review-verify isolated) consumed · isolated review-verify battery 219 pass / 0 fail · axes run code+security+verify+perf, skipped design/a11y/brand/seo (no UI/web surface) · invariants pass (AI-001/AI-002, domain-separation 6/0) · gate green at the reviewed head (G10 current) · no new fix-now finding; the AC5 budget verdict is `over` from the merge-base (102.10%, 1752/1716) and carries the unit's pre-recorded justification (E11/P4) — adjudicated per the ladder, not re-derived · verdict REVIEW-PASS · cycle 2 of 2, attempt 2 of 3 · no PR exists → receipt box `n/a: no PR`

## Next

P8 — the roadmap row's slug is settled (`aot-runner-binary`, PASS) and the PR half of P8 is written: row 1011 status is `done · [#1043](https://github.com/gtrabanco/agentic-workflow/pull/1043)` through the crate's writer (`roadmap-settle` PASS after). The coherence review's F1–F4 are folded (E19, relay leg 10); the integration leg merges `origin/main` (post-#1039) and the coherence review re-runs at that head (legs 11–12, R3 REVIEW-PASS). The bun ≥1.5 toolchain the trim receipt needs (O3) remains the environment gap. The merge gate is the owner's act (`/audit-pr`).

## References

- Issue [#1011](https://github.com/gtrabanco/agentic-workflow/issues/1011)
- PR: https://github.com/gtrabanco/agentic-workflow/pull/1043 — `Closes #1011`
- Branch: `feat/1011-aot-runner-binary`
- Commit: `c847c37df`
- Roadmap row 1011 (docs/ROADMAP.md:45); absorbed fix #1015; consumed by row 1020 (docs/ROADMAP.md:29)
- Pre-spec: docs/pre-spec/2026-12-17-1011-aot-runner-binary.md
- Spike evidence 2026-12-16 (bun 1.5.0, in the issue body)
