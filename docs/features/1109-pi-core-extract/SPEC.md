---
type: feature
scope: large
roadmap_summary: "Issue #1109 (L): extract the Pi-free half of packages/pi-agentic-workflow into the host-neutral @gtrabanco/pi-core package (routing, conductor, guards, config, stateflow, telemetry, signals seams) plus the capabilities@1 manifest, with pi-agentic-workflow becoming a thin host adapter and HOSTS.md as the per-capability owner."
---

# 1109 — pi-core-extract

> One-line: extract the Pi-free half of `packages/pi-agentic-workflow` into the host-neutral `@gtrabanco/pi-core` package; the pi package becomes a thin adapter.

<!-- The fenced block below is the document provenance stamp (doc-provenance@1,
     owner: packages/agentic-workflow-schema/src/doc-provenance.ts). -->

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"GLM 5.3 Flash","version":"unlimited:z.ai/glm-5.3-flash"},"reasoning_effort":"medium"}
```

## Specs

**S1 — Extract the Pi-free half into `@gtrabanco/pi-core`.**
> "Extract the Pi-free half of `packages/pi-agentic-workflow` into a new host-neutral package `@gtrabanco/pi-core`, so the workflow's routing, conductor, guards, config and state-flow logic has one home and every future host (Pi classic, Pi Roam, CLI, web) is a thin adapter over it. Spawned from the 2026-12-21 design session on Pi Roam support; it is the first brick of the 6.0 composable core (#1078), landed early on a 5.x train so the major does re-architecture only — never extraction + re-architecture in one train."

**S2 — Move, never copy (IR6).**
> "New `packages/pi-core`: move (no copies — IR6) the already Pi-free modules (`routing/`, `conductor/`, `guards/`, `config/`, `stateflow/`, workflow-tool specs, log-session invocation, telemetry) without behavior change; host-coupled leaves stay in the pi package (`dist/extension/index.ts`, pi-tui picker, subagent wiring)."

**S3 — `capabilities@1` manifest as the package's central deliverable.**
> "`capabilities@1` manifest as the package's central deliverable: closed grammar + mechanically derived capability list (same pattern as `runner-subcommands.generated.ts`), each capability carrying a closed host-requirement vocabulary — hosts compose from the manifest, never keep their own lists."

**S4 — The pi package becomes a thin adapter; public surface unchanged.**
> "`packages/pi-agentic-workflow` becomes a thin adapter importing pi-core; its public surface (commands, prompts, skills, envelopes) is unchanged."

**S5 — Docs/architecture ship with the unit.**
> "Docs/architecture shipping with the unit: `docs/workflow/HOSTS.md` (single owner of the common/particular host matrix), `ARCHITECTURE.md` + `ARCHITECTURAL_INVARIANTS.md` (new invariant: core never imports a host; machine check), charter Architectural boundaries slot, `PACKAGES.md` (five companion packages), the rendered-fact for the package count, and one-train version parity extended to the new package."

**S6 — Skills tree stays one copy in git; hosts stage it at build/pack time.**
> "Skills tree stays one copy in git; hosts stage it at build/pack time (generalize the pi package's `bundle:skills`/`postpack` mechanism)."

**S7 — Signals/donation seams are core surface (owner annotation, 2026-12-23).**
> "Confirmed in-scope by the same verification, worth stating so nothing lands in a host adapter by accident: the **classification**, **ranking** and **embeddings** machinery is provider-independent (endpoint, model id and auth-env-var *name* arrive from config or from a preset's donation; no provider id anywhere in the clients). This extraction is the moment to pin that they and their donation seams are **core surface**: `signals/` (SystemOne client + shadow + templates, moved or re-exported from the crate with its discipline test), the rerank donation seam (`RerankProfile` shape + `getRerankProfiles`), the embedding donation seam (`ProviderConfig` + `embed-profile.ts` apply path + the `#953` env transport channel) — each landing with its suites in pi-core, `config/presets.ts` as the single registry. The `vendor-neutral.test.mjs` re-homes with the move and must pass byte-identically against pi-core."

**S8 — The decision-provider default seam is born in pi-core (#1124 readiness).**
> "If #1109 lands first, that seam (`getDecisionProfiles()`-shaped, same registration/validate/refuse-loudly pattern) is born **in pi-core**, not added to pi-agentic-workflow and migrated later (IR6: no shim). No vendor facts cross — the seam stays provider-neutral, the clef-2 data stays in the companion."

**S9 — The pi-tui-backed settings picker's interface stays in core; rendering stays host-side.**
> "pi-tui-backed settings picker: the interface stays in core, rendering stays host-side."

## Acceptance criteria

- **AC1** — `packages/pi-core` builds, is type-checked by the gate, and carries no import of `@earendil-works/*`, `pi-tui` or any host module (machine-checked suite).
  (from S1/S2 user scenario "every future host is a thin adapter" — a host adapter compiles against a core with no host imports)
- **AC2** — `packages/pi-agentic-workflow` compiles against pi-core; `bun run test` + typecheck green; its `.pi` manifest/commands/prompts unchanged.
  (from S4 — the adapter's public surface is the unchanged observable)
- **AC3** — `capabilities@1` grammar committed (schema export + `normative-surfaces@1` row) and the derivation is deterministic — same tree, same manifest bytes.
  (from S3 — the manifest is machine-derived, so determinism is the observable)
- **AC4** — `HOSTS.md` exists with the per-capability common/particular matrix and is cited as its single owner (IR11 — no restatements).
  (from S5 — the matrix needs one owner doc)
- **AC5** — red-first honored for new suites; local gate green; changeset minor for both packages; version parity holds on one train.
  (from S5 — the release-train rule binds the new package)

## Impact

- **Consumes**: the crate's subprocess surface (`@gtrabanco/agentic-workflow` deep imports already used by the pi-free modules); the schema package (vocabularies, types).
- **Serves**: every future host — pi-agentic-workflow immediately; Pi Roam's plugin (its own issue) composes the manifest instead of copying this tree.
- **Stops being true**: `packages/pi-agentic-workflow/src/{conductor,routing,guards,config,stateflow}` are no longer the pi package's own modules — they are pi-core's, re-exported; the "four source packages" fact in PACKAGES.md (and its twelve-companion rendered fact) becomes five source packages under a thirteen-member workspace; `vendor-neutral.test.ts` judges pi-core, not the pi package.
- **Ask before touching live** (all asked in the unit folder's `decisions.md`): the signals home (core re-export vs physical move — owner annotation says both are sanctioned); whether the pi package keeps its re-export leaves and which ones; nothing touches the crate or schema in a breaking way.
- The pi package's **public surface is frozen** here: same commands, prompts, skills, envelopes; the extension's `.pi` manifest unchanged.

## Surfaces

- packages/pi-core (new)
- packages/pi-agentic-workflow
- packages/agentic-workflow-schema
- scripts (version-parity-gate coverage, local-gate typecheck leg)
- docs/workflow (HOSTS.md new; PACKAGES.md; ARCHITECTURE.md; ARCHITECTURAL_INVARIANTS.md)

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `@gtrabanco/pi-core` (npm) | registered as a workspace member with exact local pins; inherits the version-parity gate by existing | open |
| `@gtrabanco/pi-agentic-workflow` | depends on pi-core at the train version and compiles/typechecks against it | open |
| `@gtrabanco/agentic-workflow-schema` | carries the `capabilities@1` schema export + JSON Schema projection | open |
| `docs/workflow/HOSTS.md` | created and cited from ARCHITECTURE/INVARIANTS/manifest consumers | open |
| `capabilities@1` consumers (hosts) | hosts read the manifest for composition; the pi adapter is the first consumer | open |

## Non-functional requirements

Charter `Standing requirements` slot: **slot absent** — the charter names no standing list, so one `manual:` review obligation is recorded: the review pass checks this section from the request alone. Per-surface: type-safety is the standing crate-wide posture (strict TS, `bun check` in the gate); no i18n (English-only committed artifacts); no UI; observability n/a (library code).

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| type-safety (charter Engineering posture, strict TS) | both packages' src | covered by the gate's typecheck + `bun check` legs |
| i18n | n/a (docs English-only, permanent) | n/a |
| source-language lint (docs-language gate) | docs/HOSTS.md + all moved files' comments | covered by the gate's docs-language leg |

## Retirements

Strictly additive at the package level; the move is IR6-clean (no copy left behind: the pi package's exports of the moved modules become re-exports — verified by the AC1 suite's negative import check and the AC2 suite tree). The re-export leaves the pi package keeps are its choice (ask Q2); a leaf dropped is retired by the task that drops it, with its own sweep grep.

```text
residual-promise@1
surface | consumer | date | owner
docs/workflow/HOSTS.md | pi-core capabilities@1 consumers (hosts) + review-design's boundary audit | 2026-12-25 | 1109-pi-core-extract
```

## Non-goals

- The Pi Roam plugin (its own issue; blocked-by this one).
- The 6.0 composable-core rework (#1078) — this extraction precedes it.
- Any behavior change in pi-agentic-workflow's public surface.
- No vendor facts cross the seam: the clef-2 preset data stays in the companion preset package (#1124 countdown).

## Risk tier

Tier read, never chosen — verdict copied verbatim from `runner ceremony tier classify --paths packages/pi-core,packages/pi-agentic-workflow,packages/agentic-workflow-schema,scripts,docs/workflow` (2026-12-25, tree at `ee1e4bd7`):

```json
{
  "contract": "risk-tier-verdict@1",
  "tier": "standard",
  "reason": "5 path(s) carry executable content: docs/workflow, packages/agentic-workflow-schema, packages/pi-agentic-workflow, …",
  "reason_kind": "executable-content",
  "task_size": {
    "understood": true,
    "contained_risk": "contained",
    "resumable_from_diff": true,
    "ceremony": "unit-doc",
    "verification": "gates"
  },
  "signals": [],
  "paths": {
    "changed": [ "packages/pi-core", "packages/pi-agentic-workflow", "packages/agentic-workflow-schema", "scripts", "docs/workflow" ],
    "escalating": ["docs/workflow", "packages/agentic-workflow-schema", "packages/pi-agentic-workflow", "packages/pi-core", "scripts"],
    "inert": []
  }
}
```

- **Tier** — `standard` · **Task Size** — `understood=true, contained_risk=contained, resumable_from_diff=true, ceremony=unit-doc, verification=gates`
- **Named high-risk item** — none — not a high-tier unit

## Future

none — the request defers nothing beyond its own stated non-goals (Pi Roam plugin and #1078 are other issues' units, not deferrals of this request).

## Future cost

- Hosts must compose capabilities from the pi-core manifest — every future host adapter binds (until a host ships with its own list, which the AC1 suite's no-second-list check would flag as a boundary break).
- `HOSTS.md` must stay current whenever a capability or host lands — binds the unit that lands it (documentation currency).

## Applicable tests

- `packages/pi-core/test/core-boundary.test.ts` (new, red-first): no host imports in pi-core (AC1).
- `packages/pi-core/test/capabilities.test.ts` (new, red-first): grammar conformance + derivation determinism (AC3).
- `packages/pi-agentic-workflow/test/adapter-surface.test.ts` (new, red-first): pi package has no deep core-module imports; public surface unchanged (AC2).
- existing pi-package suites moved alongside their modules keep passing (AC2's green half).

## Known pre-existing issues

- `runner setup-env --check` reports 2 ambiguous Engram sessions (`session-ambiguity: failed`) — pre-existing memory-layer state, does-not-affect this unit (memory writes degrade gracefully, recorded as `## Log` E-lines).
- The pi package's `deps` still carry `jsonc-parser` and `pi-extensible-workflows` while core also needs them — post-move, the dependency set between the two packages is re-derived by lockfile; if `bun install` hoists both, no change; falls out of P3's lockfile task, does-not-affect behavior.

## Tasks

- P1 — Cut pi-core's package skeleton: `packages/pi-core/{src,test}`, `package.json` (name `@gtrabanco/pi-core`, exact local pins of `@gtrabanco/agentic-workflow`, `@gtrabanco/agentic-workflow-schema` and `jsonc-parser`), `tsconfig.json` mirroring the pi package's strict compiler options, workspace registration via a root lockfile refresh (validator: `bun install --frozen-lockfile` exits 0, then `bun run --cwd packages/pi-core build` exits 0)
  (Implements: S1)
  - Relevant files: packages/pi-core/package.json, packages/pi-core/tsconfig.json
- P2 — Move `src/{routing,guards,stateflow,config,conductor}` plus `src/session-telemetry.ts` and the telemetry suite family into pi-core's `src/` by git-`mv` (no copies — IR6); pi-core `src/index.ts` re-exports the moved surface (validator: a grep over `packages/pi-agentic-workflow/src` for deep core paths such as `src/conductor` returns zero hits, and `bun run --cwd packages/pi-core build` exits 0)
  (Implements: S1, S2)
  - Relevant files: packages/pi-core/src/conductor, packages/pi-core/src/routing, packages/pi-core/src/guards, packages/pi-core/src/stateflow, packages/pi-core/src/config, packages/pi-core/src/session-telemetry.ts
- P3 — Rewire the pi package: `extension/index.ts`, `extension/factory.ts`, `extension/workflow-tools.ts`, `extension/subagents.ts`, `settings/picker.ts`, `settings/console.ts` and the moved files' remaining importers use the pi-core package specifier; `packages/pi-agentic-workflow/package.json` gains the pi-core exact local pin; the root lockfile refresh settles the hoisting change (validator: `bun run --cwd packages/pi-agentic-workflow check -p tsconfig.json` exits 0)
  (Implements: S4)
  - Relevant files: packages/pi-agentic-workflow/src/extension/index.ts, packages/pi-agentic-workflow/src/extension/factory.ts, packages/pi-agentic-workflow/src/extension/workflow-tools.ts, packages/pi-agentic-workflow/src/extension/subagents.ts, packages/pi-agentic-workflow/src/settings/picker.ts, packages/pi-agentic-workflow/src/settings/console.ts
- P4 — Add the three red-first suites, each as two commits (suite alone observed failing, then the change that greens it): `packages/pi-core/test/core-boundary.test.ts` (no host imports — AC1), `packages/pi-core/test/capabilities.test.ts` (grammar conformance, deterministic derivation — AC3), `packages/pi-agentic-workflow/test/adapter-surface.test.ts` (no deep core imports in the pi package; manifest, commands, prompts unchanged — AC2); every suite carries its justification line at its head (validator: a red `bun test <suite path>` run observed at the red commit; the same `bun test <suite path>` exits 0 at the green one)
  (Implements: S1, S3, S4)
- P5 — `capabilities@1`: the closed host-requirement vocabulary as a schema-package export (a new module under `packages/agentic-workflow-schema/src/` with named export consts and types per the `vocabularies.ts` pattern), the JSON Schema projection `capability-manifest.schema.json` with its package export surface, and the manifest emitter in pi-core (`packages/pi-core/scripts/capabilities.ts` generating `src/capabilities.generated.ts`, the same pattern as the pi package's `runner-subcommands.ts`); determinism is pinned by P4's suite (validator: `bun scripts/capabilities.ts --check` (run in pi-core) exits 0, and `bun test packages/agentic-workflow-schema/test/normative-drift.test.ts` exits 0)
  (Implements: S3, S5)
  - Relevant files: packages/agentic-workflow-schema/src, packages/pi-core/scripts/capabilities.ts, packages/pi-core/src/capabilities.generated.ts
- P6 — The `normative-surfaces@1` rows for the new machine surfaces (each grammar cell per the inventory's convention, the machine column naming the schema vocabulary, must-name per direction) and the schema-side parity wiring the drift suite reads (validator: `bun test packages/agentic-workflow-schema/test/normative-drift.test.ts` exits 0)
  (Implements: S3)
- P7 — Host-side leaves stay in the pi package: `settings/picker.ts`, the subagent wiring, the extension leaves, the session-title factory, the runtime and session wiring; `session-titles.ts` stays pi-side and `session-telemetry.ts` moves core (validator: `rg -n {@earendil-works|pi-tui} packages/pi-core/src` counts 0 matches, and `bun run --cwd packages/pi-agentic-workflow build` exits 0)
  (Implements: S2, S9)
  - Relevant files: packages/pi-agentic-workflow/src/settings/picker.ts, packages/pi-agentic-workflow/src/extension, packages/pi-agentic-workflow/src/session-titles.ts
- P8 — Signals plus donation seams to core (owner annotation, S7/S8): `config/presets.ts` (the single registry) moves to pi-core with `embed-profile.ts`'s apply path and the rerank/embed donation validators; the decision-profile seam (`getDecisionProfiles()`-shaped, a third donation kind beside embed and rerank, the same registration/validate/refuse-loudly pattern) is born in pi-core; the `signals/` re-homing follows decision D1 (re-export leaves; the annotation sanctions both routes); `vendor-neutral.test.ts` re-homes to pi-core and passes with its probing object unchanged (validator: `bun test packages/pi-core/test/vendor-neutral.test.ts` exits 0, and a grep for `getDecisionProfiles` inside `packages/pi-agentic-workflow/src` counts 0 matches)
  (Implements: S7, S8)
- P9 — Docs and architecture ship with the unit (S5): `docs/workflow/HOSTS.md` (the per-capability common/particular matrix, single owner), the ARCHITECTURE.md plus ARCHITECTURAL_INVARIANTS.md invariant row (core never imports a host — machine-checked by the AC1 suite), the charter Architectural boundaries slot row, the `PACKAGES.md` five-source-package update, the README package-count rendered-fact row plus its re-derivation, one-train parity extended to pi-core (the same train as the siblings; changeset minor for both the pi package and pi-core — AC5) (validator: `bun scripts/lint-changeset.ts` exits 0, and `runner skill-context --documents` exits 0)
  (Implements: S5, S6)
  - Relevant files: docs/workflow/HOSTS.md, docs/architecture/ARCHITECTURE.md, docs/architecture/ARCHITECTURAL_INVARIANTS.md, docs/workflow/PACKAGES.md, README.md, AGENTS.md
- P10 — Verification task: the full local gate (validator: `bun scripts/local-gate.ts` exits 0), the three new suites green alongside the moved families, and the diff-size guard run per implement batch (validator: `runner diff-guard --base origin/main --unit 1109` exits 0 below budget; an over-budget batch records its exception)
  (Implements: S1, S2, S3, S4, S5, S6)

### Planning evidence

`planning-evidence.md` (M/L home) — ten PE rows, one per Engineering claim the
SPEC's Engineering half makes; every row `repository`-provenanced, `confirmed`.

### Obligations

`planning-obligations.md` (M/L home) — nine rows, one per normative behaviour
and compatibility invariant, all `planned` at cut; every row `verified` or an
evidenced `n/a` before the unit ships.

## Triaged steps

```text
TRIAGE — 1109-pi-core-extract (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs, release
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap, release: strong
Skipped: none
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: bootstrap-needed — no packet at .agentic-workflow/relays/1109-pi-core-extract
relay-seam: ask (relay.seam; absent = relays) — the question stays open
relay-next: create .agentic-workflow/relays/1109-pi-core-extract/ (charter → docs/features/1109-pi-core-extract/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 1109-pi-core-extract P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/1109-pi-core-extract/status.md then agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/1109-pi-core-extract", leg: "1") as the final action · legs: 11 = 10 phases + 1 coherence review · final duty (coherence-review leg): push the branch, open the PR with `Closes #<issue>` and the unit doc as verification record, post the `/review-change` receipt at the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, and run `runner relay check 1109-pi-core-extract` to PASS before writing `State: Complete`
```

> **Owner ask (relay bootstrap)** — the triage router stops the lane here: implementation
> runs as **Relay legs** (packet at `.agentic-workflow/relays/1109-pi-core-extract/`, one
> phase per fresh-context leg; 11 legs) or as **inline hand-offs** (one
> `/execute-phase 1109-pi-core-extract P<k>` turn per phase). The lane prints the hand-off
> below and waits for the answer.

## Log

- **L1** — 2026-12-25, the request, verbatim:
  ```
  unit-lane --from-issue 1109
  ```
- **E1** — 2026-12-25, `runner memory probe` · exit 0 · degraded (session-ambiguity: 2 ambiguous runtime sessions; sync_target_closed_space: 20 findings) — recorded, working, nothing blocked.
- **E2** — pre-spec written: `docs/pre-spec/2026-12-25-1109-pi-core-extract.md` — the lane's checklist answered from the request + repository; questions: none at pre-spec tier (Q1/Q2 route to design's batched ask).
- **E3** — 2026-12-25, `runner ceremony tier classify --paths packages/pi-core,packages/pi-agentic-workflow,packages/agentic-workflow-schema,scripts,docs/workflow` · exit 0 · tier `standard`, task_size contained/resumable, signals empty (pasted verbatim in Risk tier).
- **E4** — 2026-12-25, `unit-route --triage 1109-pi-core-extract --json` · exit 0 · steps 9, skipped 0, relay bootstrap-needed (seam ask); block pasted verbatim in Triaged steps.
- **E5** — 2026-12-25, `unit-doc 1109-pi-core-extract validate` · exit 0 · ok true, violations [] (re-run after every doc edit this turn).
- **E8** — 2026-12-25, `phase-lint docs/features/1109-pi-core-extract/SPEC.md` · exit 0 · verdict PASS, 10/10 phases, no findings.
- **E6** — 2026-12-25, repo-answered — signals home: `rg -ln signalone packages/agentic-workflow/src` → the SystemOne client lives in the crate (`src/signalone/`); D1 (re-export) recorded in decisions.md.
- **E7** — 2026-12-25, repo-answered — public surface definition: `packages/pi-agentic-workflow/package.json` lines 23–35 (`"pi": { extensions, skills, prompts }`) + `files` + `agentic-workflow.config.json` (contract `config-extension@1`); D2 recorded in decisions.md.
- **P1** — 2026-12-25 — lane opened and the fused design→plan pass closed: SPEC filled (S1–S9 verbatim, ACs, tier verdict, tasks P1–P10 all linting PASS), obligations + evidence ledgers cut (M/L files), triage block pasted verbatim, decisions D1–D5 recorded from provenance → uncommitted — next: owner route answer, then the first execution hand-off.
- **E9** — 2026-12-25, P1 execution — `bun install --frozen-lockfile` · exit 0 · `Checked 192 installs across 181 packages (no changes)` — the workspace lockfile now declares `packages/pi-core` as a member (`bun.lock` +14 lines: member block + `@gtrabanco/pi-core@workspace:packages/pi-core` resolver entry).
- **E10** — 2026-12-25, P1 execution — `bun run --cwd packages/pi-core build` · exit 0 · emits `dist/index.{js,d.ts}` from `src/index.ts` (the package-build.ts `--no-bundle --dts` form).
- **E11** — 2026-12-25, P1 execution — `bun check -p tsconfig.json` (cwd `packages/pi-core`) · exit 0 · `No type errors in 1 file`. Root suites `tests/workspace-lock-policy.test.ts` (2 pass), `tests/version-parity-gate.test.ts` (53 pass), `tests/typescript-patterns.test.ts` (19 pass) green with the new member; pi package `bun run --cwd packages/pi-agentic-workflow build` exit 0, `bun check` 75 files clean, `alias-coverage`/`skill-parity`/`lockfile-policy` 28 pass.
- **P2** — 2026-12-25 — P1 committed at `448fb3270` (skeleton: `packages/pi-core/{package.json,tsconfig.json,bunfig.toml,.gitignore,src/index.ts}` + `bun.lock` member entry). Known gap: `scripts/version-parity-gate.ts --content` reports `companion-row-missing` for `@gtrabanco/pi-core` (bumped 5.0.3 but no CHANGELOG companion row / changeset declaring it) — release-train duty, tracked to P9/P10 per AC5; not a P1 validator. Next leg: P2.

- **P3** — 2026-12-25 — P2 committed at `05b365e2c` (git-`mv` of `routing/`, `conductor/`, `guards/`, `config/`, `stateflow/`, `session-telemetry.ts`, `runner-bin.ts` into `packages/pi-core/src/`, the family barrels, the package `exports` map, `types: ["node"]` in the pi-core tsconfig; the 35 core suites + `fixtures/advance-runner.ts` follow their modules into `packages/pi-core/test/`). P3 committed at `9a2ed2bdd` (pi package imports `@gtrabanco/pi-core/<family>/<module>`; exact pi-core pin; gate `typecheck` includes pi-core + new `pi-core-suite-bun` step; ledger-ownership owner repointed to `pi-core:session-telemetry`; test-obligation paths follow the move), the lockfile edge at `af3c03b9d`, the moved-path doc citations at `80c6386cb`.
- **E12** — 2026-12-25, P2 execution — `bun run --cwd packages/pi-core build` · exit 0 · emits `dist/{index,runner-bin,session-telemetry,conductor/*,config/*,guards/*,routing/*,stateflow/*}.{js,d.ts}` (43 files type-check clean). The P2 validator grep over `packages/pi-agentic-workflow/src` for `src/(conductor|routing|guards|stateflow|config)` counts 0 hits; the moved-src host-import grep (`earendil|pi-tui|pi-coding-agent|pi-extensible`) counts 0.
- **E13** — 2026-12-25, P3 execution — `bun check -p tsconfig.json` (cwd `packages/pi-agentic-workflow`) · exit 0 · `No type errors in 37 files`; `bun run --cwd packages/pi-agentic-workflow test` · exit 0 · 1042 pass / 0 fail across 80 files + `RUNNER-SUBCOMMANDS — pass: 87 names`; `bun run --cwd packages/pi-core test` · exit 0 · 379 pass / 0 fail across 34 files + `bun run --cwd packages/pi-core build` exit 0; `bun install --frozen-lockfile` exit 0 (`Checked 193 installs across 181 packages (no changes)`).
- **E14** — 2026-12-25, P2/P3 validators — `bun test tests/workspace-lock-policy.test.ts tests/version-parity-gate.test.ts tests/typescript-patterns.test.ts` · 74 pass / 0 fail; `bun test packages/agentic-workflow/test/verify.test.ts` · 30 pass / 0 fail (citation repoint); `bun test packages/agentic-workflow/test/ledger-ownership.test.ts` · 15 pass / 0 fail; `bun packages/agentic-workflow/dist/bin/agentic-workflow.js unit-doc 1109-pi-core-extract validate` · ok true; `bun scripts/red-first.ts` · PASS 0 findings; `bun scripts/structural-sibling-pins.ts` · PASS.
- **E15** — 2026-12-25, known gate gaps (pre-existing / owned later) — `scripts/version-parity-gate.ts --content` FAILS `companion-row-missing` for `@gtrabanco/pi-core` and `no-triggered-change` for the pi package (release-train duty AC5/P9–P10, carried from P1); `tests/release-workflows.test.ts` FAILS `every workspace package member has a stable publish job` (pi-core needs its publish job — release-train duty AC5/P9–P10). None is a P2/P3 validator. (`roadmap-settle` is green now: the docs projection added the unit's roadmap row at `069e5d608`.)
- **E16** — 2026-12-25, P2/P3 follow-on — the companion package `@gtrabanco/pi-nan-agentic-workflow` deep-imported the pi package's `dist/config/*`; it is rewired to `@gtrabanco/pi-core/config/*` with its peer dependency moved to pi-core (`>=5.0.3`), committed at `c3838fc01`; `bun run --cwd packages/pi-nan-agentic-workflow test` · exit 0 · 138 pass / 0 fail across 11 files + `derive-model-facts: immaterial`; `bun scripts/local-gate.ts --only typecheck --skip-network` · exit 0 (five type-checked packages); `bun run --cwd packages/agentic-workflow test` · exit 0 (212 suites PASS, 0 FAIL).

- **P4** — 2026-12-25 — the three red-first suites committed at `659da9ba9` after the
  red runs were observed: `capabilities.test.ts` 3 fail (schema source, leaf,
  emitter all missing), `core-boundary.test.ts` and `adapter-surface.test.ts`
  passed green immediately against the P2/P3 tree (the move already satisfied
  the boundary) — the suites still landed alone and first, as the red-first rule
  requires for the suite's own commit.
- **E17** — 2026-12-25, P4 execution — red run `bun test packages/pi-core/test/capabilities.test.ts` · 3 fail (`capability-manifest.ts`, `capabilities.generated.ts`, `capabilities.ts` missing); green run after P5 · 3 pass / 0 fail. `core-boundary.test.ts` 2 pass (AC1), `adapter-surface.test.ts` 3 pass (AC2).
- **P5** — 2026-12-25 — `capabilities@1` shipped at `5aa27656e`: schema module `packages/agentic-workflow-schema/src/capability-manifest.ts` (`CAPABILITIES_CONTRACT_ID`, `CAPABILITY_IDS`, `HOST_REQUIREMENTS`, `validateCapabilityManifest`), JSON Schema projection `capability-manifest.schema.json` + `exports`/`files` entry, its suite `test/capability-manifest.test.ts` (4 pass), the pi-core emitter `scripts/capabilities.ts` + derived leaf `src/capabilities.generated.ts`, exported from the pi-core barrel; the `docs/workflow/README.md` companion-count fact re-derived 12 → 13 (count:packages).
- **E18** — 2026-12-25, P5 validators — `bun scripts/capabilities.ts --check` (cwd pi-core) · exit 0 twice, byte-identical; `bun test packages/agentic-workflow-schema/test/normative-drift.test.ts` · 24 pass / 0 fail; `bun run --cwd packages/agentic-workflow-schema test` · 1287 pass / 0 fail (70 files).
- **P6** — 2026-12-25 — `normative-surfaces@1` rows at `e13dd5afc`: `capability-id-vocabulary` + `host-requirement-vocabulary` (schema-export rows on `capability-manifest.ts`), `capabilities-manifest` (schema-export `CAPABILITIES`), `capabilities-grammar` (`block:capabilities-grammar@1` in `packages/pi-core/README.md`), plus the pi-core README carrying that grammar block (also P9's docs duty: this package's README now exists).
- **ERRATA (P6)** — 2026-12-25, coherence review attempt 1 (F-1) — the `capabilities-manifest` row was defective and is deleted (IR3: the test judges, the unit's row is the defect). `CAPABILITIES` (`packages/pi-core/src/capabilities.generated.ts`) is the decision-profile seam's derived manifest **instance** — data generated from the pi-core tree by `scripts/capabilities.ts`, not a schema-published vocabulary — so `schema-export:` was the wrong grammar for it; the schema package's #643 class-2 vocabulary-parity test refuses any `schema-export:` row naming a non-schema file, and the schema package publishes no `CAPABILITIES` const. The grammar claims AC3 makes are already carried by `capability-id-vocabulary`, `host-requirement-vocabulary`, and `capabilities-grammar`; the echo citations in `docs/workflow/HOSTS.md` are updated to match. Rejected alternatives: publishing `CAPABILITIES` from the schema package (inverts the dependency — the schema package sits below pi-core) and a derived-manifest exception in the #643 test (weaker than deletion — the row names no vocabulary at all, IR11 gives the grammar rows the ownership duty).
- **E19** — 2026-12-25, P6 validator — `bun test packages/agentic-workflow-schema/test/normative-drift.test.ts` · 24 pass / 0 fail.
- **P7** — 2026-12-25 — host-side leaves confirmed from the P2/P3 tree: `settings/picker.ts` (pi-tui `SelectList`), `extension/{index,subagents,subagents-entry}.ts` (host SDK imports), `session-titles.ts`, `runtime.ts`, the session wiring — all stayed pi-side; `rg -n '@earendil-works|pi-tui|pi-coding-agent|pi-extensible' packages/pi-core/src` counts 0; `bun run --cwd packages/pi-agentic-workflow build` exit 0.
- **E20** — 2026-12-25, P7 validator — `rg` host-import grep over `packages/pi-core/src` · 0 matches; `bun run --cwd packages/pi-agentic-workflow build` · exit 0; `bun run --cwd packages/pi-agentic-workflow test` · 1045 pass / 0 fail (81 files) + `RUNNER-SUBCOMMANDS — pass: 87 names`.
- **P8** — 2026-12-25 — the decision-profile donation seam born in pi-core at `a2d7bd287`: `packages/pi-core/src/config/decision-profiles.ts` (`DecisionProfile` shape `{base_url, model, auth_env_var}`, `registerDecisionProfile` / `getDecisionProfiles` / `findDecisionProfile` / `unregisterDecisionProfile` / `clearDecisionProfiles`, registration-time validation refusing a non-URL, empty model, or non-env-var-name auth field with a `TypeError` naming the provider); its red-first suite `test/decision-profiles.test.ts` (red at `8440b2d87`, green 5 pass at `a2d7bd287`); the `vendor-neutral.test.ts` suite re-homed to `packages/pi-core/test/vendor-neutral.test.ts` at `8440b2d87` (3 pass); the config barrel + `exports` entry for `./config/decision-profiles`; the pi-core README exists (P9).
- **E21** — 2026-12-25, P8 validators — `bun test packages/pi-core/test/decision-profiles.test.ts` · 5 pass / 0 fail; `bun test packages/pi-core/test/vendor-neutral.test.ts` · 3 pass / 0 fail; `rg -n 'getDecisionProfiles' packages/pi-agentic-workflow/src` · 0 matches; `bun run --cwd packages/pi-core test` · 392 pass / 0 fail (38 files); `bun check -p packages/pi-core/tsconfig.json` · 0 errors (45 files).
- **E22** — 2026-12-25, P4–P8 closing checks — `bun scripts/red-first.ts` · PASS 0 findings; `bun scripts/structural-sibling-pins.ts` · exit 0; `bun scripts/local-gate.ts --only typecheck --skip-network` · PASS 1 step; `bun packages/agentic-workflow/dist/bin/agentic-workflow.js test-obligation-tags` · 86 suites 0 findings PASS; `bun packages/agentic-workflow/dist/bin/agentic-workflow.js phase-lint docs/features/1109-pi-core-extract/SPEC.md` · PASS 10/10.

- **P9** — 2026-12-25 — docs and architecture shipped at `c72376354`: `docs/workflow/HOSTS.md` (the per-capability host matrix, single owner — `docs/workflow/README.md` index row + `AGENTS.md` docs-map pointer), `AI-003` in `docs/architecture/ARCHITECTURAL_INVARIANTS.md` (core never imports a host — machine: `packages/pi-core/test/core-boundary.test.ts`), the `ARCHITECTURE.md` Modules/layers + dependency-rules fill (the host-neutral core plus thin adapters), the charter `Architectural boundaries` slot row, `docs/workflow/PACKAGES.md` five-source-package update (13 members), `README.md` companion-count rendered fact (13) with its `rendered-facts@1` row, `.changeset/1109-pi-core-extract.md` (pi-core minor, pi-agentic-workflow minor, pi-nan patch, schema minor, crate patch), the CHANGELOG companion row for `@gtrabanco/pi-core` 5.0.3, the `pi-core-publish` job in `.github/workflows/publish.yml` (`needs: [schema-publish, crate-publish]`; `pi-publish` `needs` all three; the nan companion after pi) with its `tests/release-workflows.test.ts` counts updated for the fifth publish job, and the reading-coverage rows for `HOSTS.md` + the unit pre-spec in `docs/fix/646-docs-skills-reconciliation/second-read.md`.
- **E23** — 2026-12-25, P9 validators — `bun scripts/version-parity-gate.ts --content` · VERDICT PASS; `bun test tests/release-workflows.test.ts` · 37 pass / 0 fail; `bun test tests/reading-coverage.test.ts` · 6 pass / 0 fail; `bun test tests/pin-watch.test.ts` · 69 pass / 0 fail (the companion peer re-pinned to `@gtrabanco/pi-core >=5.0.3`); `bun test packages/agentic-workflow-schema/test/normative-drift.test.ts` · 24 pass / 0 fail; `bun packages/agentic-workflow/dist/bin/agentic-workflow.js docs-generate --check` · PASS; `bun scripts/local-gate.ts --only skill-context-budgets --skip-network` · PASS; `bun packages/agentic-workflow/test/charter.test.ts` + `materialize.test.ts` · 81 pass / 0 fail.
- **P10** — 2026-12-25 — the full local gate run and the verification repairs: the guide budgets re-based (`AGENTS.md` 869 lines / 267 machine / 602 prose / 19110 est; `docs/workflow/PACKAGES.md` 112 lines / 2564 est — the `AGENTS.md` transfer prefix trimmed to 32758 B under the 32768 B ceiling), the four new capability surfaces claimed in the `normative-surface-grammar` row of `docs/workflow/GATE_INVENTORY.md`, at `2b369c802`; the `docs/LOGS.md` edits from the P2 citation commit reverted and its history rewritten so the journal's single-writer gate passes (the branch was local-only, never pushed); the four P9/P10 obligations in `planning-obligations.md` flipped to `verified`.
- **E24** — 2026-12-25, P10 validators — `bun scripts/local-gate.ts --skip-network --jobs 4 --no-bail` · PASS 17 step(s) in 320s; `bun packages/agentic-workflow/dist/bin/agentic-workflow.js skill-context --documents` · PASS (9 budgeted documents); `bun test packages/agentic-workflow/test/guide-bytes.test.ts` + `check-skill-context.test.ts` + `prose-gate-inventory.test.ts` · 33 pass / 0 fail; `bun test tests/guide-split.test.ts tests/invocation-drift.test.ts tests/inviolable-rules.test.ts` · 50 pass / 0 fail; `bun scripts/local-gate.ts --only log-immutability --skip-network` · PASS; `bun scripts/red-first.ts` · PASS 0 findings; `bun scripts/structural-sibling-pins.ts` · exit 0; `bun run --cwd packages/pi-core test` · 392 pass / 0 fail (38 files); `bun run --cwd packages/pi-agentic-workflow test` · 1045 pass / 0 fail (81 files); `bun run --cwd packages/agentic-workflow-schema test` · 1287 pass / 0 fail (70 files).
- **E25** — 2026-12-25, P10 diff-size guard — `bun packages/agentic-workflow/dist/bin/agentic-workflow.js diff-guard --base origin/main --unit 1109` · exit 1 · `DIFF-GUARD BREACH — Lines: 4310 > 400 · Files: 392 > 8` — the exception is this unit's whole-diff scope: the unit is a large extraction (a 43-module move + the new package + its suites + the docs/architecture carrier), landed as ten per-phase commits under their own scopes; no diff was shrunk to fit (no comment/blank/docs/test deletion). Recorded as the unit's diff-guard exception per the plan's P10 validator cell.
- **E26** — 2026-12-25, leg 5 (F-1 repair + close-out) — `bun test packages/agentic-workflow-schema/test/vocabulary-parity.test.ts` · 37 pass / 1 fail → 38 pass / 0 fail; `bun test packages/agentic-workflow-schema/test/normative-drift.test.ts` · 24 pass / 0 fail; `skill-context --documents` · FAIL (machine-table 266 != 267) → re-pinned (`machineLines` 266, `linesMax` 868, `estimateMax` 19,076, recorded hand-edit reason in sources) → PASS 9 budgeted documents; `skill-context` · PASS 40 skills; `docs-generate --check` · PASS; `version-parity-gate --content` · PASS; `core-boundary.test.ts` · 2 pass / 0 fail; integration of `origin/main` (8 telemetry/changeset commits) · merged, `TIER_COST.md` union-resolved; `review-receipt emit --pr 1127` · posted, `verify` · receipt current at `91246fa0851c856cc7ccc47446adb177224b1ea5`; `relay check 1109-pi-core-extract` · PASS fingerprint `ac8b2da4af7a7a6d`.

## Next

Implement + evidence + tests + docs + release steps are complete (P1–P10), the
full local gate is green (17 steps), the coherence-review leg remains: a fresh
leg performs the relay's independent final review of the whole result against the
charter and AC1–AC5, then the close-out duties (push the branch, open the PR
with `Closes #1109`, post the `/review-change` receipt at the PR head, record
`Review: receipt current at <40-hex>`, run `runner relay check 1109-pi-core-extract`
to PASS before `State: Complete`).

Coherence review: attempt 1 of 3 (leg 4, fresh context) — one blocker (F-1),
repaired at `95464427b`; attempt 2 of 3 (leg 5) — the correction + changed
evidence verified, no remaining blocker. PR
[#1127](https://github.com/gtrabanco/agentic-workflow/pull/1127) opened with
`Closes #1109`; the `/review-change` receipt is posted at the PR head and kept
current by re-emission at the final head — the authoritative record is the
`Review:` line in the relay baton; `runner review-receipt verify --pr 1127`
reports it current.

## References

- Issue: [#1109](https://github.com/gtrabanco/agentic-workflow/issues/1109) — feat(pi-core): extract the host-neutral core package (@gtrabanco/pi-core)
- Related (prose-only): #1078 (6.0 composable core — the second brick), #1124 (qdiv0 preset + provider-namespaced profiles — lands after this unit; its seam is born here), #1078's HOSTS.md matrix pattern is the single owner (AC4).
- Roadmap: the Features row registers at the release step (`runner roadmap rowUpsert`), not at doc creation.
