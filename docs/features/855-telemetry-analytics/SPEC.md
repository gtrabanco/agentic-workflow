---
# type: feature
# scope: unset — the plan step derives it from the task set
# roadmap_summary: unset — falls back to the One-line
---

# 855 — telemetry-analytics

> One-line: PR/feature/session-duration tracking, multi-criteria `telemetry query`, aggregation, library API, JSON/CSV export, historical reconstruction merge, and an anonymous-by-construction egress posture with per-stat opt-out and an operator-added external writer.

```text
doc-provenance@1
written_by: agentic-workflow@5.1.0-canary.20261205.1
schema: @gtrabanco/agentic-workflow-schema@5.1.0-canary.20261205.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"nan/glm5.3-flash","version":"glm5.3-flash"},"reasoning_effort":"high"}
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

Requirements, each numbered `S#` and quoting the requester's own words verbatim
between the quote markers. Cut one requirement per distinct ask, in the order the
request states them. **A later correction is appended under its own id**
(`S1a`, `S2a`, …) and never rewrites the id it corrects — that is what makes the
change diffable: a correction moves one line, everything else stays put.

**S1 — PR-level tracking.**
> **PR-level tracking**: Auto-tag sessions with their PR number via git branch detection

**S2 — Feature/unit tracking.**
> **Feature/unit tracking**: Tag sessions with their feature or fix unit directory

**S3 — Session duration.**
> **Session duration**: Capture wall-clock time (not just model_ms)

**S4 — Cross-referencing queries.**
> **Cross-referencing queries**: Filter by PR, feature, model, date range, phase, and combinations

**S5 — Library API.**
> **Library API**: Export telemetry reading/filtering functions from @gtrabanco/agentic-workflow

**S6 — Structured export.**
> **Structured export**: JSON/CSV export for external tools and web UI

**S7 — CLI enhancements.**
> **CLI enhancements**: New `telemetry query` command with multi-criteria filtering

**S8 — Aggregation by PR/feature.**
> **Aggregation by PR/feature**: Group samples by PR number or feature unit

**S9 — Historical reconstruction folded into the analytics (owner comment, extends #624's S3 which never landed).**
> Add capability to reconstruct telemetry from existing Pi JSONL transcripts: … **Auto-reconstruct on enable**: When telemetry is first enabled and the ledger is empty, automatically scan for Pi transcripts and reconstruct historical samples … **Incremental reconstruction**: Ability to reconstruct only new transcripts since last sync … **Merge into main telemetry**: Reconstructed samples merge into the main JSONL and ledger without duplication

**S10 — Completely anonymous stats.**
> I want completely anon stats

**S10a — What the anonymity covers (the requester's own definition).**
> With anonymous stats I mean no secret details, user must be able to disable certain stats and be able to add a writer of the telemetry/stats to external provider

### Leftovers from the older telemetry issues (#504, #624 — the "read old telemetry issues" ask)

**S11 — Auto-reconstruct on first telemetry enable (#624 S3 — verified absent today).**
> S3 — Auto-reconstruct on first telemetry enable: when `telemetry.enabled` is true and the ledger is empty (zero rows), automatically reconstruct samples from Pi JSONL transcripts in the project's cwd.

**S12 — Incremental reconstruction and dedup into the live corpus (the concrete S9 mechanics).**
> **Incremental reconstruction**: Ability to reconstruct only new transcripts since last sync … merge into the main JSONL and ledger without duplication

**S13 — Default-in-scope identifiers and the wider usage corpus (2026-12-06 chat turn 5).**
> unit names, pr numbers, issues, and titles are in scope by default... Other interesting data, time start-end, elapsed time to fullfill a feature/issue/fix, used provider, model, used input/output/cache tokens, used subcommands, used skills, used tools, used mcps, and any other interesting to check which features of agentic-workflow is using and how

**S14 — Field-level disable and an operator-owned egress wrapper (2026-12-06 chat turn 5).**
> User must be able to disable any of the params we collected and write their own wrapper to externalize all this data

## Acceptance criteria

Seeded from the tracked issue's own acceptance criteria (receipts name them); the design step refines with tier-0 receipts and freezes the section by hash.

1. Sessions on a branch resolving to a PR carry that PR identity in the sample (auto-tagged, no manual flag); sessions that cannot resolve a PR carry none — absent, never a guessed zero. *(Scenario: the owner opens analytics by PR; issue AC1.)*
2. Sessions working in a feature/fix unit directory carry their unit in the sample, and the sample emits even when only the session-scoped identity is known (the no-unit silence is reviewed at design). *(Issue AC2.)*
3. The sample carries a wall-clock session duration — `session_start` → `agent_settled` — as its own field, distinct from `model_ms`/`tool_ms`, named so no reader can mistake it for model time. *(Issue AC3.)*
4. `telemetry query` filters by PR, unit, model, date range and phase, in combinations. *(Issue AC4.)*
5. `telemetry query` aggregates by PR, by unit, by model and by phase. *(Issue AC5.)*
6. `readTelemetry()`, `filterSamples()` and `aggregateBy()` import from `@gtrabanco/agentic-workflow`. *(Issue AC6.)*
7. `telemetry export --format json` and `telemetry export --format csv` work against the live corpus. *(Issue AC7/AC8.)*
8. On first enable with an empty ledger, the wiring reconstructs from Pi transcripts automatically; incremental reconstruction picks up only new transcripts; and the merge is dedup-keyed so a forced second run adds nothing. *(Issue comment + #624 S3/S2.)*
9. Anonymity by construction: no sample field and no external payload ever carries prompt text, model output, diffs or file content (already the accumulator's rule), and the egress posture the requester asked for — per-stat opt-out plus an operator-declared external writer — is config-gated and off unless declared. *(Chat turn 3, verbatim in the SPEC's `## Specs`; the accumulator's content-free rule in `packages/pi-agentic-workflow/src/session-telemetry.ts`.)*
10. Per-stat opt-out: the operator can disable chosen stats, and a disabled stat is absent from the sample — never a zero that reads as measured. *(Chat turn 3.)*
11. External writer: an operator-declared writer can carry the telemetry payload to an external provider; everything it receives comes from the anonymity posture decided at design. *(Chat turn 3.)*
12. Documentation ships with query examples and library usage, and the README prose that names the telemetry surface is updated in the same PR. *(Issue AC9 + documentation-currency working rule.)*
13. The unit is procedurally clean: new suites land red-first in their own commits (`IR4`), `bun scripts/local-gate.mjs` exits 0 at close, and the privacy assertions are pinned by the sibling suites — not by prose. *(Charter tests & gate policy + chat turn 3.)*
14. The identifiers the requester named are in scope **by default**: unit names, PR numbers, issue numbers and titles are captured (where the session's own context can derive them honestly) unless the operator disables the field. *(Chat turn 5, S13.)*
15. The wider usage corpus is captured: time start–end, elapsed time to fulfil a feature/issue/fix (derived at query time from the per-session samples' window, never guessed), used provider, model, input/output/cache token counts, subcommands, skills, tools, MCPs — enough to answer "which features of agentic-workflow are being used and how". A datum the session honestly cannot observe stays absent, never default-filled. *(Chat turn 5, S13.)*
16. Field-level opt-out: the operator can disable **any** of the collected params, and a disabled param is absent from the sample — absent, never a zero — everywhere the sample lands (ledger, JSONL, query, export, external writer). *(Chat turn 5, S14.)*
17. Operator-owned egress: the operator can write their own wrapper that externalizes the collected data — a declared writer hook receives the (posture-filtered) sample payload, additive next to the existing sinks, off unless declared. *(Chat turn 5, S14.)*

## Impact

- **Consumers of this unit's deliverables**: the `tier-cost@2` ledger and `.pi/.telemetry/sessions.jsonl` sample writers (`packages/pi-agentic-workflow/src/extension/telemetry-wiring.ts`, `packages/pi-agentic-workflow/src/session-telemetry.ts`, `packages/pi-agentic-workflow/src/telemetry-sinks.ts`); the schema package's telemetry vocabulary and `config.ts` `telemetry` section; `scripts/telemetry-report.mjs` and `scripts/telemetry-coverage.test.mjs`; the crate's `telemetry` service family (`reconstruct`, `commit`, `merge-install`) and the `packages/agentic-workflow/bin/agentic-workflow.mjs` dispatch; the crate README's `telemetry` service rows; the pi package (new session tagging hook, new config surface wiring, usage-corpus observation points for subcommands/skills/tools/MCPs).
- **This unit consumes**: the existing accumulator, its sinks and their idempotency contract (#623/#624); `TELEMETRY_SAMPLE_FIELDS` as the schema-level field order (a widening is additive at the row level, which is what lets a `@1` ledger keep being written without losing anything — the same move #504 made); the `config-extension@1` contract for new keys; #504's `PHASE_LABELS` coverage invariant.
- **What stops being true**: the config section's comment "a consent gate, a sampling rate or a remote destination is not a key this section carries" — the requester explicitly added opt-out and external writers, so this key list is superseded in the change that supersedes it (IR6); `scripts/telemetry-report.mjs`'s `GROUP_KEYS` closed set (`phase`, `unit`) widens to PR/model; #624 S3's "manual only: no session event reads a transcript" — the empty-ledger auto-reconstruct changes exactly that sentence, and the place that states it is updated in the same PR.
- **What must be asked before touching something live**: the schema sample widening and the config section contract are published surfaces — the schema exports, the config `defaults`, and the config-schema validator all move in the same PR as their consumers (AI-001's token-change row); the telemetry sample schema (`telemetrySampleJsonSchema()`) is derived from `TELEMETRY_SAMPLE_FIELDS`, so the field list is the only edit surface.

## Surfaces

- packages/agentic-workflow-schema (telemetry sample schema, config section)
- packages/agentic-workflow (CLI commands, library exports)
- packages/pi-agentic-workflow (session tagging hook, wiring)
- scripts/telemetry-report.mjs (reporting engine)

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `@gtrabanco/agentic-workflow` package exports | `readTelemetry()`, `filterSamples()`, `aggregateBy()` exported from the crate's public entry | planned (P-tasks) |
| crate `telemetry` service family | `telemetry query`, `telemetry export`, incremental/reconstruct merge into the closed family, help-registry + README rows | planned (P-tasks) |
| `agentic-workflow.json` `telemetry` section | new opt-out keys + external-writer declaration, schema + defaults + validator in the schema package | planned (P-tasks) |
| pi package session telemetry | session-duration capture + PR/unit auto-tagging at `session_start`; empty-ledger auto-reconstruct | planned (P-tasks) |
| pi extension usage observation | subcommand/skill/tool/MCP usage counters ride the existing `noteCommand`/tool-event seams — one counter path, not a second event net | planned (P-tasks) |
| `docs/workflow/TIER_COST.md` / sessions JSONL | widened sample fields (PR, duration) in the same additive move #504 established | planned (P-tasks) |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| Security-by-default | every new egress point (external writer, export, query) | the sample stays content-free (#504 I3: local, anonymous, never sent anywhere unless the operator declared a writer); payloads carry exactly the fields the decided posture allows |
| Error states | every new CLI command | refusals name what was rejected on stderr, data-only stdout (`IR12` feedback channel; `docs/workflow/FEEDBACK.md`) |
| Performance | the emission path (per settled run) and reconstruct | no new spawn in the hot path — the PR tag resolves offline at `session_start`; reconstruct stays batch |
| Observability | sink/egress failures | the existing `onSinkError`/degraded-report channel carries the new writer's failures (one line per sink per session, never silent) |
| i18n-and-copy | CLI help rows, README | English-only committed artifacts (`IR9`) |

## Retirements

Strictly additive so far: no surface is removed — the superseded prose named under Impact is updated in the same PR, and the plan computes the additive inventory with
`runner residual-classify --inventory --base main` before the first implementation commit. If the plan retires a surface (for example folding the old `report` script into the new `query`/`export` commands), that surface's negative-capability pin, sweep grep and before/after reference count land as planned tasks there.

## Non-goals

From the tracked issue (verbatim): **Web UI** (future work, this issue only provides the data layer); **Real-time streaming** (batch analysis only); **Prompt text storage** (privacy concern, not in scope). Plus: no automatic upload of anything anywhere — an external writer exists only where the operator declared one, and it never sends what the posture forbids; no backward-compatibility support for a superseded sample-field list or command surface (`IR6`); no per-phase multi-row accumulation inside one session unless the design's ask promotes it (the #504 Future row stays future, dated below if deferred).

## Risk tier

Verdict read, never decided, before the unit doc was created:

```text
{"contract":"risk-tier-verdict@1","tier":"standard","reason":"the change names no path, so nothing proves it inert — fail closed upward","reason_kind":"empty-change","task_size":{"understood":true,"contained_risk":"contained","resumable_from_diff":true,"ceremony":"unit-doc","verification":"gates"},"signals":[],"paths":{"changed":[],"escalating":[]}}
```

- **Tier** — `standard` · **Task Size** — `understood / contained / resumable-from-diff`
- **Named high-risk item** — none — not a high-tier unit

`runner ceremony tier classify --paths <the unit's paths>` re-runs at plan with the real path set; a promotion is recorded in the Log, never absorbed silently.

## Future

Ideas the user deferred, captured verbatim with a date and a status. This unit never implements, specs, or tasks a row here.

- 2026-12-06 · planned 2026-12-12 — *Per-phase attribution inside one session (one row per phase)* (`docs/features/494-telemetry-by-turn/SPEC.md` `## Future`, D3): "It is the natural next widening of `phase`, and it needs its own accumulator." Offered plan-now / keep-deferred / discard at the design pass; the owner chose **plan now** at unit close — registered as [#946](https://github.com/gtrabanco/agentic-workflow/issues/946), blocked-by #855.
- 2026-12-06 · open — *Web UI over the data layer this unit provides* (issue #855 out-of-scope, explicit future work). Offered plan-now / keep-deferred / discard at unit close (2026-12-12); the owner chose **keep deferred**.
- 2026-12-06 · planned 2026-12-12 — *Unit attribution for reconstructed historical samples from git history* (#624 S5: "Do NOT implement full unit attribution from git history (future work)") —- reconstructed samples carry `unit: null` by the same reasoned absence. Offered plan-now / keep-deferred / discard at unit close; the owner chose **plan now** — registered as [#947](https://github.com/gtrabanco/agentic-workflow/issues/947), blocked-by #855.
- 2026-12-06 · planned 2026-12-12 — *Usage-corpus backfill for subcommands/skills/tools/MCPs on historical sessions* (the S13 corpus is live-only in this unit; whether the Pi transcripts can honestly yield the tool/MCP identity is a reconstruction question pending design — if they can, it rides S9's merge; if not, it stays open, never guessed). Offered plan-now / keep-deferred / discard at unit close; the owner chose **plan now** — registered as [#948](https://github.com/gtrabanco/agentic-workflow/issues/948), blocked-by #855.
- 2026-12-06 · planned 2026-12-12 — *A per-feature/issue/fix elapsed-time rollup as a first-class named aggregate* (S13's derivation answers it at query time; a persisted rollup needs its own carrier and its own retention policy, so it stays open unless a consumer asks). Offered plan-now / keep-deferred / discard at unit close; the owner chose **plan now** — registered as [#949](https://github.com/gtrabanco/agentic-workflow/issues/949), blocked-by #855.

## Future cost

- The closed-config-comment rule ("a sampling rate or a remote destination is not a key this section carries") is superseded by this unit: every future telemetry key answers the config policy's four questions before entering the section (`docs/workflow/CONFIG.md` §Adding a config key).
- A new sample field is again additive-at-the-row-level: the schema package's field list stays the one home, and every consumer (ledger columns, JSONL, JSON Schema projections, the report's sum fields) moves in the same PR.
- The external writer's payload contract, once published, is a surface a driver can consume — vocabulary residency applies from the day it lands (AI-001).

## Applicable tests

- New: the schema package's telemetry suite widens for the new fields + config keys (`bun run test` inside `packages/agentic-workflow-schema`).
- New: the crate's telemetry suites for query/export/egress posture (`bun test packages/agentic-workflow/test/…`).
- New: the pi package's wiring suites for session duration, PR tagging and empty-ledger reconstruct (`bun test packages/pi-agentic-workflow/test/…`).
- Updated: `scripts/telemetry-report.test.mjs`, `scripts/telemetry-coverage.test.mjs` (phase vocabulary + report surface), root gate at close.

## Known pre-existing issues

- Memory probe degraded (`session-ambiguity` — one ambiguous active runtime session; engram 3.7.2 answered): affects the lane's memory evidence only; `does-not-affect` the unit's code. Recorded in Evidence; recorded once, worked past.
- #624 reconstruction carries `unit`/`phase`/`version`/`tool_ms` as reasoned nulls (a transcript cannot answer them): `does-not-affect` the ACs (the ACs name PR/unit tags on live sessions; reconstruction's attribution gap is a Future row).

## Tasks

- [x] P1 — The sample vocabulary and the telemetry config section widen together: eleven new sample fields (`provider`, `pr`, `issue`, `title`, `started_at`, `ended_at`, `duration_ms`, `subcommands`, `skills`, `tools`, `mcps`) join `TELEMETRY_SAMPLE_FIELDS`, `TELEMETRY_NULLABLE_FIELDS` is published, and the section gains `fields` (opt-out), `writer` (operator egress) and `autoReconstruct` (validator: `bun test packages/agentic-workflow-schema/test/telemetry.test.mjs packages/agentic-workflow-schema/test/config-contract.test.mjs` exits 0)
  (Implements: S3, S10, S10a, S13, S14)
  - Relevant files: packages/agentic-workflow-schema/src/telemetry.ts, packages/agentic-workflow-schema/src/config.ts, packages/agentic-workflow-schema/src/index.ts, packages/agentic-workflow-schema/test/telemetry.test.mjs, packages/agentic-workflow-schema/test/config-contract.test.mjs, packages/agentic-workflow-schema/config.schema.json, packages/pi-agentic-workflow/src/config/types.ts, packages/pi-agentic-workflow/test/default-inherit.test.mjs
- [x] P2 — The ledger grammar learns absence: `tier-cost@3` publishes the `@2` column set with any cell allowed to be `null`, `@1`/`@2` keep their accepted shapes byte for byte, and a reconstructed sample fills every published field with `null` where a transcript cannot answer (validator: `bun test packages/agentic-workflow/test/telemetry-grammar.test.mjs packages/agentic-workflow/test/telemetry-reconstruct.test.mjs` exits 0)
  (Implements: S9, S10a, S12, S14)
  - Relevant files: packages/agentic-workflow/src/telemetry/ledger.mjs, packages/agentic-workflow/src/telemetry/ledger.d.mts, packages/agentic-workflow/src/telemetry/reconstruct.mjs, packages/agentic-workflow/src/telemetry/reconstruct.d.mts, packages/agentic-workflow/test/telemetry-grammar.test.mjs, packages/agentic-workflow/test/telemetry-reconstruct.test.mjs, scripts/tier-cost.mjs, scripts/tier-cost.test.mjs, packages/agentic-workflow/test/writer.merge.test.mjs, packages/agentic-workflow/test/machine-ledger-commit.test.mjs, packages/agentic-workflow/test/runner.exports.test.mjs, scripts/shared-doc-merge.test.mjs
- [x] P3 — The analytics engine and its two doors: `readTelemetry`/`filterSamples`/`aggregateBy` behind a published package entry, the `telemetry query` and `telemetry export` operations with their refusals, and the elapsed-time derivation answered from the samples' window at read time (validator: `bun test packages/agentic-workflow/test/telemetry-query.test.mjs packages/agentic-workflow/test/telemetry-library.test.mjs` exits 0)
  (Implements: S4, S5, S6, S7, S8, S13)
  - Relevant files: packages/agentic-workflow/src/telemetry/query.mjs, packages/agentic-workflow/src/telemetry/index.mjs, packages/agentic-workflow/src/telemetry/export.mjs, packages/agentic-workflow/src/index.mjs, packages/agentic-workflow/src/index.d.mts, packages/agentic-workflow/src/telemetry/query.d.mts, packages/agentic-workflow/src/telemetry/index.d.mts, packages/agentic-workflow/src/telemetry/export.d.mts, packages/agentic-workflow/src/telemetry/query.d.mts, packages/agentic-workflow/src/telemetry/reconstruct.d.mts, packages/agentic-workflow/bin/agentic-workflow.mjs, packages/agentic-workflow/src/runner/help.mjs, packages/agentic-workflow/package.json, packages/agentic-workflow/test/telemetry-query.test.mjs, packages/agentic-workflow/test/telemetry-library.test.mjs
- [x] P4 — The accumulator measures the widened corpus: provider, the wall-clock session window and duration, the subcommand/skill/tool/MCP counter paths, and the field opt-out that turns any collected param into an absent value (validator: `bun test packages/pi-agentic-workflow/test/session-telemetry.test.mjs` exits 0)
  (Implements: S1, S2, S3, S13, S14)
  - Relevant files: packages/pi-agentic-workflow/src/session-telemetry.ts, packages/pi-agentic-workflow/test/session-telemetry.test.mjs
- [x] P5 — The session learns its identity and its egress: offline PR resolution from the branch, unit/issue/title from the unit directory, the declared external writer as one more sink, and the empty-ledger auto-reconstruct at `session_start` (validator: `bun test packages/pi-agentic-workflow/test/telemetry-wiring.test.mjs packages/pi-agentic-workflow/test/telemetry-identity.test.mjs packages/pi-agentic-workflow/test/telemetry-external-writer.test.mjs packages/pi-agentic-workflow/test/telemetry-auto-reconstruct.test.mjs` exits 0)
  (Implements: S1, S2, S9, S10, S10a, S11, S12, S14)
  - Relevant files: packages/pi-agentic-workflow/src/telemetry-identity.ts, packages/pi-agentic-workflow/src/telemetry-external-writer.ts, packages/pi-agentic-workflow/src/telemetry-reconstruct-once.ts, packages/pi-agentic-workflow/src/extension/telemetry-wiring.ts, packages/pi-agentic-workflow/src/extension/index.ts, packages/pi-agentic-workflow/test/telemetry-wiring.test.mjs, packages/pi-agentic-workflow/test/telemetry-identity.test.mjs, packages/pi-agentic-workflow/test/telemetry-external-writer.test.mjs, packages/pi-agentic-workflow/test/telemetry-auto-reconstruct.test.mjs, packages/pi-agentic-workflow/test/telemetry-jsonl-sink.test.mjs
- [x] P6 — Documentation, state and verification: the `tier-cost@3` grammar and the widened sample documented where their readers look, the command and grammar rows registered, the changeset, the roadmap row through its writer, and the obligation ledger closed (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S4, S5, S6, S7, S8, S10, S13, S14)
  - Relevant files: docs/workflow/TIER_COST.md, AGENTS.md, packages/agentic-workflow/README.md, packages/agentic-workflow-schema/README.md, packages/pi-agentic-workflow/README.md, scripts/telemetry-report.mjs, .changeset/855-telemetry-analytics.md, docs/ROADMAP.md, docs/generated/units.md, docs/workflow/SKILL_CONTEXT_BUDGETS.json, docs/workflow/GATE_INVENTORY.md, docs/telemetry/schema.json, docs/features/855-telemetry-analytics/decisions.md, docs/features/855-telemetry-analytics/planning-evidence.md, docs/features/855-telemetry-analytics/planning-obligations.md, docs/features/855-telemetry-analytics/Log.md, .agentic-workflow/journal/*.md, scripts/contributor-route.test.mjs, docs/fix/646-docs-skills-reconciliation/second-read.md, .agentic-workflow/journal/

## Triaged steps

```text
TRIAGE — 855-telemetry-analytics (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: release: small scope
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: bootstrap-needed — no packet at .agentic-workflow/relays/855-telemetry-analytics
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/855-telemetry-analytics/ (charter → docs/features/855-telemetry-analytics/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 855-telemetry-analytics P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/855-telemetry-analytics/status.md then dispatch_relay(packet: ".agentic-workflow/relays/855-telemetry-analytics", leg: "1") as the final action · legs: 1 = 0 phases + 1 coherence review
```

_This block is the machine's authoritative step list; the lane never re-derives or reorders it._

<!-- The relay legs / inline ask is the execution hand-off's owning question (see below: the fusion pass plans the phases first). -->

## Findings

| id | eligible | route | owner | re-trigger | notes |
|---|---|---|---|---|---|
| F1 | yes | fold-findings | execute-phase (integrate `origin/main` into the branch) | re-run `/audit-pr` after the integration merge lands on the branch | [Mergeability] branch `feat/855-telemetry-analytics` @ `2a1ffa80a446b238bbedaa3229204241c49ed368` conflicts with `main` — forge `mergeable=CONFLICTING`, `mergeStateStatus=DIRTY`; `git merge-tree` names one semantic conflict: `docs/workflow/SKILL_CONTEXT_BUDGETS.json` (`shared-doc-merge` on `documents.files.packages/pi-agentic-workflow/README.md.estimateMax`, both sides' changes marked). Fix: integrate `origin/main`, resolve the budgets conflict taking main's re-based ceilings (E16 class), re-run `bun scripts/local-gate.mjs`, then post the fresh review receipt at the new head and re-audit. Never a force push (IR2). |

## Log

Append-only. `L1` is the request verbatim.

```text
log-kind@1
kind | token | what the line records
L | L<n> | the request or a correction, quoting the requester verbatim
E | E<n> | an evidence run — the command, its exit code and its output
G | G<n> | a gate run — the command and its exit code
F | F<n> | a folded finding — the fold commit and what was verified
D | D<n> | an owner decision — the authority and what was decided
P | P<n> | a phase's progress — what was done and the commit
R | R<n> | a review run — `HEAD <sha>`, the verdict, the cycle and the gate exit
V | V<n> | a finding's verification — the row it signs, the recheck and its result
```

- **L1** — 2026-12-06, the tracked request — issue [#855](https://github.com/gtrabanco/agentic-workflow/issues/855) (open, labels `needs-triage,feature`, owner gtrabanco): "NEW FEATURE: Enhanced telemetry analytics — PR/feature tracking, cross-referencing, and library API" (body: Goal, In scope S1–S8, Out of scope, Surfaces, 9 ACs, 5 open questions; owner comment adds the historical-reconstruction items quoted in S9).
- **L2** — 2026-12-06, the chat correction extending the request: "Read old telemetry issues to add all requested features that were left as well." — mined: #504's Future rows and #624's never-landed S3 (+ S5's reasoned non-scope), folding into S9–S12.
- **L3** — 2026-12-06, the chat privacy ask: "I want completely anon stats"
- **L4** — 2026-12-06, the chat privacy definition: "With anonymous stats I mean no secret details, user must be able to disable certain stats and be able to add a writer of the telemetry/stats to external provider"
- **L5** — 2026-12-06, the chat scope note: unit names, pr numbers, issues, and titles are in scope by default... Other interesting data, time start-end, elapsed time to fullfill a feature/issue/fix, used provider, model, used input/output/cache tokens, used subcommands, used skills, used tools, used mcps, and any other interesting to check which features of agentic-workflow is using and how (now S13).
- **L6** — 2026-12-06, the chat control note: User must be able to disable any of the params we collected and write their own wrapper to externalize all this data (now S14).
- **L7** — 2026-12-06, the owner directive (chat, in Spanish, verbatim, translated from English rendering): "We are going to wait until 842 and 854 are finished to start implementing, and so incorporate the changes from those issues, since there will possibly be merge-conflicts otherwise." — execution (and the fused design+plan pass) holds until #842 and #854 land on main; recorded as D1.
- **E1** — 2026-12-06, `runner memory probe` · exit 0 · `MEMORY PROBE — degraded` (verdict + checks recorded in Log.md; the one ambiguity finding is host-side session bookkeeping, not a store outage; recorded once, worked past).
- **E2** — 2026-12-06, `runner elicitation check --bank skills/unit-lane/references/ELICITATION.md --spec docs/pre-spec/2026-12-06-855-telemetry-analytics.md` · exit 0 · `ELICITATION CHECK PASS — 5 row(s) · 0 question(s) · feature` (two intermediate findings — an unescaped pipe in one cell, a misnamed row — repaired in place, re-run to pass).
- **E3** — 2026-12-06, `runner ceremony tier classify` · exit 0 · tier `standard`, `reason_kind: empty-change` (no paths named yet; fail-closed upward), `signals: []`, task_size `understood/contained/resumable-from-diff` — verdict block quoted verbatim in `## Risk tier`; the path-scoped re-run happens at the fused design+plan pass.
- **P1** — 2026-12-06, pre-spec written and validated (PASS), unit doc created from the features template, triage pasted — commit c71dc1293; follow-ups 8f01de68b (triage + evidence), a8dc04304/649f51ebf (memory boundary notes).
- **P2** — 2026-12-06, owner hold recorded (D1): the lane pauses before research/design/implementation; the pre-spec, unit doc, triage and memory start boundary are committed (c71dc1293…). Resume: on #842 (PR #851) and #854 merged to main, continue with the fused design+plan pass, then the execution hand-off (relay legs vs inline ask).
- **E4** — 2026-12-06, `runner unit-route --triage 855-telemetry-analytics` · exit 0 · block pasted verbatim under `## Triaged steps`. `release` skipped (`small scope`); `relay: bootstrap-needed` recorded (the seam ask happens at the execution hand-off).
- **E5** — 2026-12-12, `runner flow 855-telemetry-analytics` · exit 0 · `next-step: implement` · `next: /execute-phase 855-telemetry-analytics P3 (tier: cheap)` — D1's hold resolved: #842 landed as PR #851 (commit 967abe152 on main) and #854 landed as PR #856 (commit 97d3c6d6c on main), so execution resumed. P1/P2 were already recorded by the merged slices' carrier reconciliation (the execution event log below); the router answers P3 because the doc's Tasks section is the plan, not a progress ledger.
- **E6** — 2026-12-12, `runner diff-guard --base 888f0493b --unit 855` · exit 1 · `DIFF-GUARD BREACH — Lines: 5050 > 400 · Files: 68 > 8` (re-run after the gate repairs: `Lines: 4609 > 400 · Files: 70 > 8`) — the whole unit's diff, recorded as the lane's diff-guard exception: the six implementation slices were committed one phase per turn under their own per-phase budgets (the phase commits are individually scoped: 1fe3d4074/d2dfac1d5, 7b70b439b/8a07c96a1, c82084e58/53a0e2664, 8c44b8197/936721085, 2dd811cb1/14c6eb52b, and the docs pair 49f600002/a2cb37739), so the breach measures the accumulated unit against the pre-execution base, not an oversized phase. No diff was shrunk to fit (no comment/blank/docs/test deletion); the exception is recorded here and in the Progress entries.
- **E7** — 2026-12-12, `runner relevant-files docs/features/855-telemetry-analytics/SPEC.md --base 888f0493b` · exit 1 then 0 · first run named 29 unlogged-changed paths; the discovery was folded by appending each path to its phase's `Relevant files:` line (P1–P6) — second run: `RELEVANT FILES pass — covered 65, logged 4, unlogged 0 (70 changed)`.
- **E8** — 2026-12-12, P1 validator — `bun test packages/agentic-workflow-schema/test/telemetry.test.mjs packages/agentic-workflow-schema/test/config-contract.test.mjs` · exit 0 · `45 pass · 0 fail` (replicated at the merged head, 2026-12-12).
- **E9** — 2026-12-12, P2 validator — `bun test packages/agentic-workflow/test/telemetry-grammar.test.mjs packages/agentic-workflow/test/telemetry-reconstruct.test.mjs` · exit 0 · `28 pass · 0 fail`.
- **E10** — 2026-12-12, P3 validator — `bun test packages/agentic-workflow/test/telemetry-query.test.mjs packages/agentic-workflow/test/telemetry-library.test.mjs` · exit 0 · `15 pass · 0 fail`; plus the family surface `bun test packages/agentic-workflow/test/cli.surface.test.mjs` · exit 0 · `13 pass · 0 fail`.
- **E11** — 2026-12-12, P4 validator — `bun test packages/pi-agentic-workflow/test/session-telemetry.test.mjs` · exit 0 · `32 pass · 0 fail`.
- **E12** — 2026-12-12, P5 validator — `bun test packages/pi-agentic-workflow/test/telemetry-wiring.test.mjs packages/pi-agentic-workflow/test/telemetry-identity.test.mjs packages/pi-agentic-workflow/test/telemetry-external-writer.test.mjs packages/pi-agentic-workflow/test/telemetry-auto-reconstruct.test.mjs` · exit 0 · `41 pass · 0 fail`.
- **E13** — 2026-12-12, P6 validator — `env -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MAX_REQUEST_CHARS bun scripts/local-gate.mjs --jobs auto` · exit 0 · `local-gate: PASS — 22 step(s) in 556s`. (The two env vars are unset per the recorded ambient-leak class — fix 722 E14 / fix 734 E17 precedent; they leak into child processes from this host's shell.)
- **E14** — 2026-12-12, `bun scripts/lint-changeset.mjs` · exit 0 · `ok 855-telemetry-analytics.md`.
- **E15** — 2026-12-12, `runner docs-generate --check` · exit 0 · `verdict: PASS` (the roadmap rows settled through `runner roadmap rowUpsert` — 823/857/859/870/871/929 to main's landed states — and the projection re-emitted; the first --check answered `DRIFT` and the emitter's write closed it).
- **E16** — 2026-12-12, gate repairs from the merge: the hand-resolved `SKILL_CONTEXT_BUDGETS.json` took this branch's older pre-merge re-bases for 14 route rows and 8 skill rows main had re-based meanwhile (#823, #929) — the measured floors refused them at the merged head (`skill-context --routes` · exit 1 · 26 failures; `--budgets` · 12 failures). The rows take main's re-based ceilings with their named growth sources verbatim, the three `documents` rows re-pin to this head's own measurements (AGENTS.md 833/256/577/18563 · GATE_INVENTORY machine 104 · pi README 1598/22681, growth named), the manifest's 216 retired `scripts/check-skill-context.mjs` citations re-spell to the runner form main already uses (the promise-coherence shipped-path rule refused them), and the #940 fix's S5 subject-rule repair (`contributor-route` · 10 pass) is merged forward from PR #944 — commit a29c8f731, 4a5babe10, c70d0f772.
- **E17** — 2026-12-12, P1–P6 obligations ledger closed: every row's validator ran in the foreground (E8–E13) and the statuses flipped to `verified` in `planning-obligations.md` (validator: this unit's `## Log` `E` lines name each row's evidence).
- **P3** — 2026-12-12, P1+P2 executed as merged slices — schema vocabulary widened to 27 fields (`telemetry-sample@2`, `TELEMETRY_NULLABLE_FILES` published) + the config section's `disabledStats`/`writer`/`autoReconstruct` keys (red 1fe3d4074 → green d2dfac1d5); `tier-cost@3` with null-as-absent cells, @1/@2 byte-for-byte unchanged (red 7b70b439b → green 8a07c96a1) — next: P3.
- **P4** — 2026-12-12, P3 executed as a merged slice — `readTelemetry`/`filterSamples`/`aggregateBy` behind the published package entry (`main` + `exports`, deep imports kept resolvable), `telemetry query`/`telemetry export` with their refusals and the elapsed derivation (red c82084e58 → green 53a0e2664) — next: P4.
- **P5** — 2026-12-12, P4 executed as a merged slice — the accumulator measures the widened corpus: provider, session window/duration, subcommand/skill/tool/MCP counters, field opt-out (red 8c44b8197 → green 936721085) — next: P5.
- **P6** — 2026-12-12, P5 executed as a merged slice — offline PR/unit identity resolution, the `execFile` external writer post-opt-out, the once-only empty-ledger auto-reconstruct through the #624 merge (red 2dd811cb1 → green 14c6eb52b) — next: P6.
- **P7** — 2026-12-12, P6 executed — the docs pair (TIER_COST three generations, CONFIG.md, pi README rewrite, AGENTS.md normative row, changeset, roadmap row, budgets re-pin: 49f600002, a2cb37739), the origin/main integration (merge 0d47f69b4, seven conflicts resolved), the gate repairs (E16), and the carrier reconciliation (this Log's E5–E17 lines) — next: review step.
- **G1** — 2026-12-12, review's producer gate run — `runner gate-receipt run` (bun scripts/local-gate.mjs, 22 checks) · exit 0 · verdict pass · HEAD 9d9a80a23bbee6e3b0f36d2f1e175a49ba11f9e5 · manifest 66e72c129ef7…
- **R1** — 2026-12-12, review at HEAD 9d9a80a23bbee6e3b0f36d2f1e175a49ba11f9e5 · verdict REVIEW-PASS · cycle 1 · gate exit 0
- **G2** — 2026-12-12, close-out's producer gate run — `runner gate-receipt run` (full local-gate, 22 checks, exit 0, verdict pass) at this carrier's final tree — the receipt the merge gate audits; its `provenance.head_sha` and `manifest.digest` name the exact head and bytes it signed (`gate-receipt verify` answers `current` at the settle head)

## Review verdict

```text
REVIEW-VERDICT: PASS (cycle 1, whole-unit diff at 9d9a80a23, fused-inline + isolated review-verify)
- Findings: 0 material, 0 report-notes — one candidate (--issue filter untested) verified against the corpus fixture itself: every sample() row rides issue 855, so the filter's all-rows answer is the fixture's property, not a defect; the case line landed as a test commit instead (9d9a80a23)
- Evidence reproduced: yes — the 12 telemetry suites re-run at the review head (183 pass · 0 fail), the producer receipt consumed (66e72c12, gate-receipt.json), unit-lineage OK, phase-lint PASS, promise-coherence PASS
- AC integrity: unchanged from the plan-freeze commit a19e604e0 (## Acceptance criteria byte-identical; no ac-hash frontmatter was recorded at triage — the section itself is the compared bytes)
- Skipped axes: design / a11y / SEO / brand — no UI surface, no public web surface; API ergonomics covered inline (USAGE text + d.mts projections read)
```

## Next

<!-- The closing `→ Next:` block prints when the lane ends its turn at a hand-off. -->

## References

- Closes #855
- PR: https://github.com/gtrabanco/agentic-workflow/pull/950
- Branch: feat/855-telemetry-analytics
- Commit: 4a3fad4a20f02bee9e7a36be5cf361e45841db6606343472fee4058ee5fa2df6bfe1315

- Issue [#855](https://github.com/gtrabanco/agentic-workflow/issues/855) — the tracked issue; roadmap row `855 | telemetry-analytics` (`docs/ROADMAP.md` § Features).
- Issue [#504](https://github.com/gtrabanco/agentic-workflow/issues/504) — the base schema and its invariants (I1–I5), plus the Future rows mined above.
- Issue [#624](https://github.com/gtrabanco/agentic-workflow/issues/624) — the reconstruction CLI and its empty-ledger S3 (the never-landed half).
- Unit [494-telemetry-by-turn](../494-telemetry-by-turn/SPEC.md) — the telemetry accumulator's unit; its `## Future` is read at design for open rows.
- Pre-spec: `docs/pre-spec/2026-12-06-855-telemetry-analytics.md`.
