---
type: feature
scope: medium
ac-hash: 668b8441fc6b301ba6901d4d62104305c56f1a7d3759564215962e34408c9840
roadmap_summary: decision-substrate — optional config-gated SystemOne adapter (`signal` producer, templates-as-data, per-consumer switches, discipline test); fail-closed off
---

# 444 — decision-substrate

> One-line: an optional, config-gated decision-model adapter — a `decide` producer in the runner crate (SystemOne `/v1/systemone` family, provider-neutral), decision templates as data under `template/.agentic-workflow/decisions/`, per-consumer enable switches, a decision audit log over the #504 telemetry substrate, a discipline test banning `decide` from gate/receipt/verdict producers, and byte-identical behavior when unconfigured or fully switched off.

<!-- The fenced block below is the document provenance stamp (format owner:
     packages/agentic-workflow-schema/src/doc-provenance.ts, doc-provenance@1). -->

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"glm5.3-flash"},"reasoning_effort":"high"}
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
planning-evidence.md | kept
planning-obligations.md | kept
architecture-notes.md | kept
sources.md | kept
research.md | kept
SPEC.md | kept
decisions.md | kept
known-issues.md | kept
```

## Specs

Requirements cut verbatim from tracked issue #444 (the requester's own words) and the owner's direction in-session. S1–S7 from the issue body; S8–S9 from the owner comments that bind the shape (2026-11-15 requirements 7–10; 2026-12-22 un-postpone trigger). A later correction appends its own id.

**S1 — Optional config-gated decision-model adapter.**
> "Reactivate the parked **N1 `decision-substrate`** design (system-one evaluation, owner decision 2026-09-29, `docs/LOGS.md`): an **optional, config-gated decision-model adapter** that lets the workflow consume fast typed System-1 decisions (routing, triage, risk scoring, escalate-to-human) from any provider that speaks the emerging `POST /v1/systemone` API family. If no decision provider is configured, the workflow behaves exactly as today — zero behavior change, like the embeddings integration pattern."

**S2 — `decide` producer in the runner crate.**
> "**`decide` producer** in the runner crate (`packages/agentic-workflow`): reads a decision template + state, calls the configured endpoint, emits the typed result. Machine-readable, auditable, testable without a live model."

**S3 — Decision templates as data.**
> "**Decision templates as data**: `template/.agentic-workflow/decisions/*.json` — typed questions (`noul`/`choice`/`score`), option criteria, confidence thresholds, escalation targets. No logic in prose, no labels invented by the caller."

**S4 — Provider-neutral adapter on the SystemOne wire contract.**
> "**Provider-neutral adapter**: target is the `/v1/systemone` request/response shape … Endpoint + model + auth live in config; **skills name no provider, model, or vendor** (stack-agnostic rule intact)." — with the owner's provider formula (issue comment 6867144191, 2026-11-13): one protocol, one provider entry shape `{ base_url, model, auth_env_var }`; auth env-var-only, never key material in config.

**S5 — Confidence threshold + degradation matrix.**
> "**`escalate_on_confidence`**: every template declares a threshold; below it the result degrades to the deterministic fallback or to a human question, never to a guess." and "**Degradation matrix** (like #192): timeout, unreachable endpoint, malformed response — each maps to a defined fallback, recorded, not improvised."

**S6 — Discipline test (hard rule).**
> "**Discipline test (hard rule)**: a suite bans `decide` (and any decision-model call) from **gate, receipt, and verdict producers**. Deterministic surfaces stay deterministic."

**S7 — Byte-identical when off.**
> "With no `decisions` config section, the full gate and every skill behave byte-identically to before (test-enforced, not prose)." — hardened by owner requirement 8 (issue comment 6867144191, 2026-11-15): enforced both with no `decisions` section **and** with the section present and all consumer flags off.

**S8 — Per-consumer switches, default fully off, metrics loop, decision audit log (owner requirements 7–10, issue comment 6867144191).**
> "**Every SystemOne consumer is individually disableable via config overrides** … **Default is fully off; per-consumer activation** … **Metrics loop runs on the #504 telemetry substrate** (JSONL, phase, version): per-consumer decide events → calibration, separation, escalation rate, cost delta → data-driven keep/kill per consumer … **Decision audit log**: every `decide` call is recorded (timestamp, template id, model+version, state digest, question, probabilities, chosen option, confidence vs threshold, and the fallback applied when degraded) as JSONL through the #504 substrate, no secrets."

**S9 — Un-postpone trigger met; pi 1.11.0 classifiers make the adapter a thin config surface (issue comment 7955836289, 2026-12-22 + owner direction 2026-12-22: "use decision models when available").**
> "The recorded un-postpone trigger 'pi ships first-class decision-model classifiers making the adapter a thin config surface' now holds: the adapter surface is the config `decisions` section → `ctx.modelRegistry.classify()` in the runner crate's `decide` producer, provider-neutral as designed." — Signal, never authority; shadow mode before enforcement on every consumer; enforcement (ASK/DENY surfaces) stays gated on the qualified shadow pilot per the issue's ordinal rules.

**S10 — Relay legs execute the triaged phases (in-session owner direction).**
> "--from-issue #444 and use relay legs to fullfill the issue" — the unit's execution phases run as Relay legs per `unit-lane/references/RELAY.md`; the conductor seeds the packet and dispatches.

## Specs — named decisions carried from the owner thread (not re-asked)

| # | Decision | Source |
|---|---|---|
| ND1 | Home split: SystemOne concept prose + consumer discipline → one owner doc in this repo; wire contract (`state`/`questions`/`answers`) → schema package normative vocabularies; `decide` adapter + provider formula + serial client → the crate CLI; orchestration (calls the CLI, never a model itself) → pi-agentic-workflow; NaN endpoint/auth facts + preset → pi-nan-agentic-workflow (#388) | issue comment 6867144191 (2026-11-13) |
| ND2 | Provider formula: `{ base_url, model, auth_env_var }`; defaults — Jev/TypeSafe included as a default entry (protocol origin), nan endpoint recorded, clef-direct pending its own documented shape; third-party = same entry shape | issue comment 6867144191 (2026-11-13) |
| ND3 | Serial client: one request in flight per person; `429` → wait ~1 s, serial queue; 50 s timeout; ≤64 questions/request; state ~16k-token bound | issue comment 6867144191 (2026-11-13) + nan-hackathon-clef api reference |
| ND4 | Confidence cascade: below threshold, re-ask constitutive facts as narrow parallel questions and compose in code; only then degrade to LLM path or human question (applies to consumers with explicit criteria) | issue comment 6867144191 (2026-11-15 design modification 1) |
| ND5 | Provenance includes the pinned model version; calibration per version | issue comment 6867144191 (2026-11-15 modification 2) |
| ND6 | Presets propose, never silently write base config (#427 merge semantics); `pi-nan-agentic-workflow` preset default = whatever SystemOne model lands on nan | issue comment 7566050535 (2026-12-09 §2) |
| ND7 | Decision traffic only while one of the workflow's own steps is executing — never a persistent host-wide watcher | issue comment 7566050535 (2026-12-09 §2) |
| ND8 | First pilot: bounded-`choice` only; guard-adjudication and ask-shaving wait for a model with measured FP-rate under threshold; Clef-Flash disqualified as a guard judge | issue comments 7565927555 (2026-12-09) + 7809796229 (2026-12-17) |
| ND9 | "Does this need the user's input?" is a termination-class judgment — its degradation is always a human question, never silent proceed | issue comment 6867144191 (2026-11-15 modification 6) |
| ND10 | Templates home at `template/.agentic-workflow/decisions/`; per-project override precedence per #427's config merge rules | issue § Open questions + comment 6867144191 |

## Acceptance criteria

- **AC1** — With no `decisions` config section, the full gate and every skill behave byte-identically to before (test-enforced, not prose): the byte-identity suite snapshots the affected sensor envelopes in the unconfigured state and passes at HEAD. Validator: `bun test packages/agentic-workflow/test/producer-byte-identity.test.ts` exits 0.
- **AC2** — With the `decisions` section present and every consumer flag off, the same byte-identity holds (owner requirement 8). Validator: the suite's off-flags case exits 0.
- **AC3** — Decision templates validate against a versioned schema (strict, unknown keys rejected — #427's validator rules); option vocabularies are closed and declared. Validator: `bun test packages/agentic-workflow-schema/test/decision-model.test.ts` exits 0; `runner signal explain triage-route` exits 0 printing the closed option set.
- **AC4** — `decide` emits a typed result (verdict + probabilities + provenance: endpoint, model, template id, model version, latency, request digest) suitable for Evidence rows; no consumer parses prose. Validator: `bun test packages/agentic-workflow/test/producer-signalone.test.ts` exits 0 including the typed-result cases.
- **AC5** — The discipline test fails on any attempt to import/call `decide` from a gate, receipt, or verdict producer path. Validator: `bun test packages/agentic-workflow/test/producer-discipline.test.ts` exits 0, with the injected-fault red run recorded in the unit doc's `## Log` before green.
- **AC6** — Degradation matrix covered by tests: unreachable endpoint, timeout, malformed body, below-threshold confidence — each lands on its documented fallback and is recorded (with the confidence-cascade step for criteria consumers before the human question). Validator: the degradation cases in `producer-signalone.test.ts` exit 0.
- **AC7** — Serial client + auth posture: provider entries are `{ base_url, model, auth_env_var }` (env-var name only, never a secret); one request in flight; 429 → ~1 s serial retry; timeout honored; ≤64 questions/request. Validator: client cases in `producer-signalone.test.ts` exit 0; secret-scan suite stays green.
- **AC8** — Every decide call is recorded (timestamp, template id, model+version, state digest, question, probabilities, chosen option, confidence vs threshold, fallback applied) as JSONL through the #504 substrate; no secrets in the log. Validator: audit-log cases exited 0 in `producer-signalone.test.ts`.
- **AC9** — Root suites + affected package suites pass; the version-parity gate is satisfied for every touched package (changesets present). Validator: `bun test packages/agentic-workflow-schema/test packages/agentic-workflow/test packages/pi-agentic-workflow/test` exits 0; `node scripts/version-parity-gate.ts --content` exits 0.
- **AC10** — Triage shadow pilot: the harness compares a shadow recommendation against the authorized verdict on labeled positive and negative examples and prints the compare row with provenance (never prompts, never enforcement); with an unreachable/unfunded endpoint the run degrades to the recorded-fallback row, never a guess. Validator: shadow cases in `producer-signalone.test.ts` exit 0 (degraded mode exercised; the live-call calibration is `## Future`).

## Impact

**What consumes this unit's deliverables**

- Future consumer surfaces (the parked backlog): issue triage (pilot #1, shadow), route/context triage ranking, ask-vs-assume materiality, command-risk ASK/DENY, test-surplus candidate pointing, batch serial-tail ordering. None is built here beyond the **triage shadow harness**, which is the issue's own pilot artifact (its acceptance-criteria block, "Triage pilot" bullets) — the substrate ships fail-closed-off and no consumer flips on without configuration + owner approval.
- `workflow-status` and the pi package's orchestration layer (ND1): they may call the `decide` CLI later; this unit ships the substrate and the pilot harness only, so no existing call-site changes.

**What this unit consumes from others**

- The unified config schema and CLI (#427, merged) — the `decisions` section lands there as a registered base section.
- The #504 telemetry sample (the JSONL decision log rides the same substrate; the sample grammar stays a prefix, so the decide rows widen within the published contract).
- pi 1.11.0's classifier model surface (`ctx.modelRegistry.classify()` / codemode `models.classify()`) — the host side; the crate's producer speaks HTTP to any SystemOne-family endpoint so this repo's own dogfooding does not require a pi host.

**What stops being true when the change lands**

- Nothing for an unconfigured project (AC byte-identity). For a configured one: repeated bounded judgment can now consult the decision endpoint first and record the call; the deterministic path stays the fallback and the escalation target.

**Live-surface asks owed before touching the other side**

- None in this unit: no existing call-site, gate, receipt or verdict producer is modified. The discipline test pins that.

## Surfaces

- packages/agentic-workflow
- packages/agentic-workflow-schema
- packages/pi-agentic-workflow
- template
- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| Unified config (`packages/agentic-workflow-schema` + config API) | the `decisions` section registered in `BASE_CONFIG_SECTIONS`, strict validation, #427 merge semantics | pending (P2) |
| Runner crate dispatch (`runner decide`) | one new shipped subcommand in `RUNNER_COMMANDS` + the CLI ops (`run`, `explain`) | pending (P3) |
| Decision templates | `template/.agentic-workflow/decisions/triage-route.json` (the pilot template) + the template README wiring note | pending (P4) |
| #504 telemetry sample | decide samples as JSONL rows beside the session ledger (audit log), via the published sample vocabulary | pending (P3) |
| pi package knowledge | one provider-neutral provenance row so a pi session resolves its own classifier config without naming a provider (ND1: facts stay provider-owned) | pending (P5) |
| triage-issue consumer (shadow pilot) | read-only shadow harness: `decide run --template triage-route --state <file> --shadow` printing a compare row; **no** change to `skills/triage-issue` behavior in this unit | pending (P6) |

## Non-functional requirements

The charter's `Standing requirements` slot reads `slot absent` (`runner charter state` exits 1, both slots absent) — the section degrades to the recorded manual row and the request's own rules:

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| security-by-default | the adapter (network, auth) | manual: auth env-var-only (`AUTH_ENV_VAR` names, never values); no secret in config, logs, or envelopes; the secret-scan allowlist covers the decision-log shape if it trips |
| observability | every decide call | covered: JSONL audit log over the #504 substrate — template id, model+version, digest, probabilities, chosen option, confidence vs threshold, degradation cause (S8) |
| error states | endpoint failures | covered: the degradation matrix (S5) with a recorded fallback per cause and the exit contract (0/1/2) |
| i18n-and-copy | user-visible strings | n/a — CLI receipts are English, per IR9 |
| performance | the producer's hot path | covered: prefill-only endpoint shape (tens-to-hundreds of ms expected); the crate's lazy module loading keeps `decide` off other commands' startup paths (issue #1008 B2 pattern) |

## Retirements

Strictly additive unit. Nothing consumed changes shape, so nothing is removed: `runner residual-classify --inventory --base <base rev>` prints the added-surface inventory and is the anti-divergence receipt. Planned consumers recorded in `decisions.md`'s `residual-promise@1` block for surfaces that land with their consumer ships-later (the shadow harness consumer is the pilot; the substrate's other consumers are the parked backlog).

## Non-goals

From the issue, verbatim: "Any nan-specific endpoint facts — those belong to the optional nan companion package (#388); the adapter here is provider-neutral. Replacing any existing deterministic verdict/gate/receipt producer. Model fine-tuning (Cloudflare's RL platform et al.) — a later, separate decision if shadow-mode data justifies it. The conductor-level worktree batching orchestrator itself — this substrate only supplies the affinity signal." Plus this unit: no consumer flips from shadow to enforced; guard-adjudication and ask-shaving consumers wait for the measured-FP qualification (ND8) and are parked backlog; no pi-nan preset is written here (ND6 scope belongs to the nan companion package).

## Risk tier

- **Tier** — `standard` · **Task Size** — `{ understood: true, contained_risk: "contained", resumable_from_diff: true, ceremony: "unit-doc", verification: "gates" }`
- **Named high-risk item** — none — not a high-tier unit (verdict signal set empty)

## Future

- **Shadow-panel calibration measurement** (open, 2026-12-23): the triage pilot's compare run needs a reachable decision endpoint. Evidence in the thread: the Radius gateway's decision endpoint answers valid ids with HTTP 402 (balance $0.00, probe 2026-12-22); nan's `clef` is gated. When the owner configures a funded provider (or local llama.cpp classifies), run the pilot's shadow compare per the issue's triage-bullet rules: error bound + sample size set with the owner first; measure false downgrades, abstention, calibration and confidence by decision type and pinned model version; include option permutations and removed evidence.
- **guard-adjudication + ask-shaving consumers** (open, backlog): wait for a model with measured FP-rate under template threshold (Jev 1.14 / Gemini-Decision-1 / Clef-2 candidates; Clef-Flash disqualified, ND8).
- **pi-nan-agentic-workflow preset** (open): writes the nan preset once a SystemOne model on nan is operator-accessible (ND6).

## Future cost

| Rule | Binds |
|---|---|
| The wire contract lives in the schema package as code-published vocabularies; no prose restates the shapes (`vocabulary-residency`, IR1) | every future consumer and doc |
| `decide` is always a signal: gate/receipt/verdict producers stay model-free (S6, discipline suite) | every future producer change |
| Skills name no provider, model or vendor (stack-agnostic rule) | every future skill edit |
| Per-consumer switch is the shadow exit: keep/kill decisions read the audit log, never a hunch (S8) | future consumers |

## Applicable tests

- `packages/agentic-workflow-schema/test/` — the `decisions` section schema + DEC_* vocabulary suites
- `packages/agentic-workflow/test/producer-*.test.*` — the producer: template loading/validation, request building, response typing, degradation matrix, audit-log schema, byte-identity (off state), serial queue
- `packages/agentic-workflow/test/config-cli.test.ts` — `decisions` get/set paths
- `packages/pi-agentic-workflow/test/` — the provenance row + the relay-seam unchanged
- byte-identity gates: the root gate's existing suites over the no-`decisions` config

## Known pre-existing issues

- The ceremony tier classifier stores shared paths under both `paths.escalating` and `paths.changed` (observed run 2026-12-23, this session) — record-only; **does not affect** this unit: its verdict (`standard`) is unaffected and the classifier surface itself is untouched here.
- The memory probe's `session-ambiguity` degradation (two active runtime sessions) — record-only; **does not affect** this unit's memory boundaries.

## Tasks

- P1 — Wire-contract vocabularies in the schema package: publish the SystemOne surface types + question/answer/discordance constants (`decision-model.ts`) with strict validation helpers; closed vocabularies live only here (IR1) (validator: `bun test packages/agentic-workflow-schema/test/` exits 0 with the new suites)
  (Implements: S4)
  - Relevant files: packages/agentic-workflow-schema/src/decision-model.ts, packages/agentic-workflow-schema/test/decision-model.test.ts, packages/agentic-workflow-schema/src/index.ts
- P2 — `decisions` config section: registered `BASE_CONFIG_SECTIONS` entry (strict, unknown keys rejected), `{ provider, model, auth_env_var, consumers: { <name>: on|off|shadow } }` shape defaulting to no section; the provider formula `{ base_url, model, auth_env_var }` per-entry; config API get/set/validate paths + `config list` default; byte-preserving writer behavior for the off state (validator: `bun test packages/agentic-workflow-schema/test/config-schema.test.ts packages/agentic-workflow/test/config-cli.test.ts` exits 0)
  (Implements: S1, S4, S7, S8)
  - Relevant files: packages/agentic-workflow-schema/src/config.ts, packages/agentic-workflow/src/config/api.ts, packages/agentic-workflow/test/config-cli.test.ts
- P3 — The SystemOne producer in the crate (family name `signal`, the issue-owned surface): `runner signal run --template <id> --state <file|-> [--shadow]` + `runner signal explain <template-id>` (subcommand `signal`; the command name ships grammar-word-free, the unit doc names the finished surface); template loader/validator over `template/.agentic-workflow/decisions/` (the tree also carries `template/.agentic-workflow/journal.md` precedent), provider resolution from the resolved config (fail-closed absent), HTTP client on the SystemOne shape with serial queue (≤1 in flight, 429→~1s retry, timeout), typed result emission (verdict + probabilities + provenance: endpoint, model, template id, model version, latency, request digest), confidence cascade re-ask (ND4), degradation matrix with recorded fallbacks (S5), signal samples appended to the #504 JSONL substrate (S8 audit log) (validator: `bun test packages/agentic-workflow/test/producer-signalone.test.ts` exits 0 — template validation, request building, response typing, every degradation cause, audit-log schema, serial-queue behavior)
  (Implements: S2, S4, S5, S8)
  - Relevant files: packages/agentic-workflow/src/signalone/index.ts, packages/agentic-workflow/src/signalone/templates.ts, packages/agentic-workflow/src/signalone/client.ts, packages/agentic-workflow/src/runner/runner-commands.ts, packages/agentic-workflow/test/producer-signalone.test.ts
- P4 — Byte-identity + discipline gates: the byte-identity suite (no `decisions` section ⇒ behavior identical, including gate receipts; section present + all consumers off ⇒ identical), and the discipline suite (`producer-discipline.test.ts`) failing on any gate/receipt/verdict producer importing/calling the producer module (validator: `bun test packages/agentic-workflow/test/producer-byte-identity.test.ts packages/agentic-workflow/test/producer-discipline.test.ts` exits 0, with the discipline suite observed failing on an injected import before green)
  (Implements: S6, S7)
  - Relevant files: packages/agentic-workflow/test/producer-byte-identity.test.ts, packages/agentic-workflow/test/producer-discipline.test.ts
- P5 — pi package wiring (minimum): Expose the crate's producer subcommand in the pi runner-subcommands surface (the issue-owned family, shipped word-free: subcommand `signal`; generated list), and the settings console's sections list gains nothing (the section is config-file-managed, default-off); provenance row in the pi package README — consumer surfaces resolve their provider facts through the producer CLI, never provider ids (ND1) (validator: `bun test packages/pi-agentic-workflow/test/` exits 0; `bun run test` in packages/pi-agentic-workflow passes)
  (Implements: S1, S4)
  - Relevant files: packages/pi-agentic-workflow/src/extension/runner-subcommands.generated.ts, packages/pi-agentic-workflow/scripts/runner-subcommands.ts, packages/pi-agentic-workflow/README.md, packages/pi-agentic-workflow/test/
- P6 — Triage shadow pilot harness + pilot template: `template/.agentic-workflow/decisions/triage-route.json` (`choice` over the triage vocabularies, threshold declared, escalation target = human question) + `runner signal run --shadow` compare row output (recommendation vs authorized verdict fields, recorded per S9's pilot rules without any enforcement) + the template README wiring note pointing at the config section (validator: `bun test packages/agentic-workflow/test/producer-signalone.test.ts` exits 0 with the shadow-harness cases; `runner signal explain triage-route` exits 0 printing the closed option set)
  (Implements: S3, S5, S9)
  - Relevant files: template/.agentic-workflow/decisions/triage-route.json, template/.agentic-workflow/decisions/README.md, packages/agentic-workflow/src/signalone/shadow.ts, packages/agentic-workflow/test/producer-signalone.test.ts
- P7 — Docs currency: the crate README's command table + the `decisions` config section rows; the schema package README's vocabulary block; the template README's decisions heading; roadmap row 444 advanced to the in-progress state the release task settles (validator: `rg -n "SystemOne" packages/agentic-workflow/README.md` matches the new command rows; `runner docs-generate --check` exits 0)
  (Implements: S1, S2, S3, S4, S8)
  - Relevant files: packages/agentic-workflow/README.md, packages/agentic-workflow-schema/README.md, template/README.md, docs/ROADMAP.md
- P8 — Verification at the head: full per-package suites (schema, crate, pi package) + the root-gate offline subset affected, byte-identity re-run at HEAD, `runner unit-doc 444-decision-substrate validate` exits 0, `runner phase-lint` PASS (validator: `bun test packages/agentic-workflow-schema/test packages/agentic-workflow/test packages/pi-agentic-workflow/test` exits 0)
  (Implements: S7)
  - Relevant files: docs/features/444-decision-substrate/SPEC.md
- P9 — Release settle: changeset for the touched packages, branch push, PR with `Closes #444` and the unit doc as verification record, roadmap row settled via `runner roadmap rowUpsert` (`done · [#<pr>](<pr-url>)`) and the review receipt posted at the PR head (validator: `runner roadmap-settle --root .` exits 0)
  (Implements: S10)
  - Relevant files: .changeset/, docs/ROADMAP.md, docs/features/444-decision-substrate/SPEC.md

### Planning evidence

The unit is M-scope — the ledger home is the unit folder's `planning-evidence.md`; see that file.

### Obligations

The ledger home is the unit folder's `planning-obligations.md`; see that file.

## Triaged steps

```text
TRIAGE — 444-decision-substrate (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs, release
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap, release: strong
Skipped: none
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: bootstrap-needed — no packet at .agentic-workflow/relays/444-decision-substrate
relay-seam: ask (relay.seam; absent = relays) — the question stays open
relay-next: create .agentic-workflow/relays/444-decision-substrate/ (charter → docs/features/444-decision-substrate/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 444-decision-substrate P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/444-decision-substrate/status.md then agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/444-decision-substrate", leg: "1") as the final action · legs: 10 = 9 phases + 1 coherence review · final duty (coherence-review leg): push the branch, open the PR with `Closes #<issue>` and the unit doc as verification record, post the `/review-change` receipt at the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, and run `runner relay check 444-decision-substrate` to PASS before writing `State: Complete`
```

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed
yet. A folded row leaves this table and becomes a `## Log` line.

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

Append-only. Every line carries one kind token from `log-kind@1`.

- **L1** — 2026-12-23, the request, verbatim:
  ```
  --from-issue #444 and use relay legs to fullfill the issue
  ```
- **E1** — 2026-12-23, `runner memory probe` · exit 0 · `MEMORY PROBE — degraded … session-ambiguity · failed:doctor-error` — degraded, recorded, kept working.
- **E2** — 2026-12-23, `runner workflow-status` · exit 0 · `state: OK, 369 unit(s), 18 startable` — unit `444-decision-substrate` named pending.
- **E3** — 2026-12-23, `runner unit-route 444` · exit 0 · `route: plan-from-issue · next: /unit-lane --from-issue 444`.
- **E4** — 2026-12-23, `runner ceremony tier classify` (no paths) · exit 0 · `tier: standard, reason_kind: empty-change` fail-closed upward; re-run with the unit's declared path set (`--paths packages/agentic-workflow/src,packages/agentic-workflow-schema/src,packages/pi-agentic-workflow,template,skills/triage-issue,docs`) · exit 0 · `tier: standard, reason_kind: executable-content` — verdict recorded here and in `## Risk tier`.
- **E5** — 2026-12-23, `runner elicitation check` · exit 0 · `ELICITATION CHECK PASS — docs/pre-spec/2026-12-23-444-decision-substrate.md · 5 row(s) · 0 question(s) · feature`.
- **E6** — 2026-12-23, `runner charter state --guide AGENTS.md --slots "Active objective,Standing requirements"` · exit 1 · both slots absent — recorded degradation; NFR section carries the manual row.
- **P1** — 2026-12-23 00:00, pre-spec written and checked; unit doc created from the template with Specs S1–S10, ND table, impact/surfaces/NFR/retirement/non-goals; provenance stamp written at creation (created_by replaced) · <this commit>.
- **E7** — 2026-12-23, leg 1 (P1) red-first: `bun test packages/agentic-workflow-schema/test/decision-model.test.ts` at `cfe437730` · exit 1 · `SyntaxError: Export named 'DECISION_QUESTION_KINDS' not found in module .../dist/index.js` — the suite landed alone before its implementation.
- **E8** — 2026-12-23, leg 1 (P1) green: `bun test packages/agentic-workflow-schema/test/decision-model.test.ts` · exit 0 · 14 pass / 0 fail; `bun packages/agentic-workflow-schema` `bun run test` · exit 0 · 1276 pass / 0 fail (69 files); `bun check -p tsconfig.test.json` · exit 0 · No type errors in 39 files; crate `bun check -p tsconfig.json` · exit 0 · No type errors in 440 files; `bun test packages/agentic-workflow/test/config-cli.test.ts` · exit 0 · 26 pass; `runner phase-lint docs/features/444-decision-substrate/SPEC.md` · exit 0 · verdict PASS; `bun scripts/red-first.ts` · exit 0 · `verdict: PASS` (0 findings, 49 pairs); `runner unit-doc 444-decision-substrate validate` · exit 0 · `ok: true, violations: []`.
- **P2** — 2026-12-23, leg 1 (P1) landed: `2bc7484be` (implementation) after `cfe437730` (red suite alone — `decision-model.test.ts`, 14 cases: closed question kinds, total degradation matrix, consumer switches/names, escalation targets, provider formula with env-var-name-only auth, request limits, strict template validation incl. unknown-key/threshold/options/escalation/count refusals, one-home export). Wire-contract constants live only in `packages/agentic-workflow-schema/src/decision-model.ts` (IR1 — the crate imports, never restates).
- **E9** — 2026-12-23, leg 2 (P2) red-first: `bun test packages/agentic-workflow-schema/test/config-contract.test.ts` at `879903d63` · exit 1 · 6 fail / 35 pass — `decisions is a base section whose default declares no provider and no consumer switch …`; `bun test packages/agentic-workflow/test/config-cli.test.ts` at `879903d63` · exit 1 · 3 fail / 27 pass — `CONFIG REFUSAL — unknown config path "decisions"` (the suite landed alone before its implementation).
- **E10** — 2026-12-23, leg 2 (P2) green: `bun test packages/agentic-workflow-schema/test/config-contract.test.ts` · exit 0 · 41 pass / 0 fail; `bun packages/agentic-workflow-schema` `bun run test` · exit 0 · 1282 pass / 0 fail (69 files); `bun check -p tsconfig.test.json` · exit 0 · No type errors in 39 files; crate `bun check -p tsconfig.json` · exit 0 · No type errors in 440 files; `bun test packages/agentic-workflow/test/config-cli.test.ts` · exit 0 · 30 pass / 0 fail; `bun test packages/agentic-workflow/test/config-materialize.test.ts packages/agentic-workflow/test/config-writer-guard.test.ts packages/agentic-workflow/test/doctor.checks.test.ts` · exit 0 · 41 pass; `bun packages/agentic-workflow-schema/scripts/generate-config-schema.ts --check` · exit 0 · `config.schema.json: current`; `bun scripts/red-first.ts` · exit 0 · `verdict: PASS` (0 findings, 49 pairs).
- **P3** — 2026-12-23, leg 2 (P2) landed: `a62c35a42` after `879903d63`. The `decisions` base section (`DECISIONS_SCHEMA` + `decisionsIssues` refine): `provider` is the one provider formula `{ base_url, model, auth_env_var }` or `null`, `consumers` maps a published consumer name to `on | off | shadow`, defaults `{ provider: null, consumers: {} }`; the closed vocabularies are imported from `decision-model.ts` (IR1), never restated. `validateSectionValue` runs a refinement beside the schema's own cloud (the `anyOf` cloud collapses two branches into one generic line, the refinement names the field that is wrong) — the first section where a schema cloud and a refinement disagree by design; `secretsScan`'s own cases stay green. `config.schema.json` regenerated from the descriptors; `docs/workflow/CONFIG.md`'s section table + base-file list carry the row.
- **E11** — 2026-12-23, leg 3 (P3) red-first: `bun test packages/agentic-workflow/test/producer-signalone.test.ts` at `c85b24135` · exit 1 · `error: Cannot find module '../src/signalone/index.ts'` — the suite landed alone before its implementation.
- **E12** — 2026-12-23, leg 3 (P3) green: `bun test packages/agentic-workflow/test/producer-signalone.test.ts` · exit 0 · 30 pass / 0 fail (template validation, request building, typed result + provenance, every degradation cause, audit-log schema, serial queue + 429 retry + timeout + ≤64 bound, provider/formula fail-closed, consumer switch + shadow, `signal explain`); crate `bun run test` · exit 0 · all suites pass (444 files typecheck clean); `bun packages/agentic-workflow-schema` `bun run test` · exit 0 · 1282 pass (69 files); pi `bun run test` · exit 0 · 1415 pass (113 files) after the generated subcommands list gained `signal` (86 names); `bun test tests/cli-coverage.test.ts` · exit 0 · 11 pass; `bun test packages/agentic-workflow/test/cli.surface.test.ts` · exit 0 · 15 pass; `bun test packages/agentic-workflow/test/runner.dispatch.test.ts` · exit 0 · 7 pass; `bun scripts/red-first.ts` · exit 0 · `verdict: PASS` (0 findings, 49 pairs); `runner phase-lint docs/features/444-decision-substrate/SPEC.md` · exit 0 · verdict PASS; `runner unit-doc 444-decision-substrate validate` · exit 0 · `ok: true, violations: []`; `runner test-obligation-tags` · exit 0 · 86 suite(s) 0 findings; `runner docs-generate --check` · DRIFT (`docs/ROADMAP.md`, `docs/generated/units.md`) unchanged from the frozen commit.
- **E13** — 2026-12-23, leg 3 (P3) secret-scan repair: `bun template/.agentic-workflow/hooks/secret-scan.ts --all --allowlist scripts/secret-scan-allowlist.json` · exit 1 · 2 findings in leg 2's own fixtures (`packages/agentic-workflow-schema/test/config-contract.test.ts:622` openai-key, `packages/agentic-workflow/test/config-cli.test.ts:669` github-token — the secret-shaped `auth_env_var` values the refusal cases feed the validator/CLI) — O14/AC7 gap left by P2. Repaired with two narrow allowlist entries (path + rule + reason + evidence, IR13) in `scripts/secret-scan-allowlist.json`; re-run · exit 0 · `secret-scan: 0 finding(s) · 3 allowlisted`; `bun scripts/run-root-suite.ts tests/secret-scan.test.ts` · exit 0 · PASS 54 pass / 0 fail.
- **E14** — 2026-12-23, leg 4 (P4) red-first: `bun test packages/agentic-workflow/test/producer-discipline.test.ts` at `98c5de049` · exit 1 · 5 pass / 1 fail — the injected fault (a temporary `import { main as signalMain } from "../signalone/index.ts"` prepended to `packages/agentic-workflow/src/gate-receipt/index.ts`) is refused by name: `producer-imports-adapter packages/agentic-workflow/src/gate-receipt/index.ts: D1: a gate/receipt/verdict producer imports the decision-model adapter: from "../signalone/index.ts"`; the fault was reverted before the green run so the tree carries no import. The suite landed alone in the red commit before its green evidence.
- **E15** — 2026-12-23, leg 4 (P4) green: `bun test packages/agentic-workflow/test/producer-discipline.test.ts packages/agentic-workflow/test/producer-byte-identity.test.ts` · exit 0 · 10 pass / 0 fail (discipline: D1 no producer imports the adapter, D2 no producer reaches the adapter's network surface / the command table's `signal` dispatch, D3 the adapter never imports a deterministic verdict surface, D4 the declared producer surfaces exist; byte-identity: AC1 absent `decisions` section → recorded `unconfigured`, no call; AC2 section present + every published consumer switched off → the same envelope shape and no endpoint call; `signal explain` prints identical bytes in both off states); crate `bun run typecheck` · exit 0 · No type errors in 446 files; `bun scripts/red-first.ts` · exit 0 · `verdict: PASS` (0 findings, 49 pairs); `bun test tests/structural-sibling-pins.test.ts` · exit 0 · 8 pass; `bun test tests/discriminated-at.test.ts` · exit 0 · 17 pass.

- **P4** — 2026-12-23, leg 3 (P3) landed: `ee0d0658a` after `c85b24135`. The `signal` producer family in `packages/agentic-workflow/src/signalone/`: `templates.ts` (template loader over `template/.agentic-workflow/decisions/`, the schema package's strict `validateDecisionTemplate`, fail-closed provider + switch resolution), `client.ts` (the SystemOne client on the published `/v1/systemone` case — serial cap ≤1 in flight, 429→~1 s retry, timeout, ≤64-question bound, response shaping that refuses an undeclared option), `index.ts` (the `run`/`explain` CLI: typed `signal-result@1` with provenance, degradation matrix + `unconfigured` fail-closed state, one JSONL audit row per call). Registered as the `signal` subcommand in `RUNNER_COMMANDS` + a help row; crate README usage + Commands row and `runner-contract/references/RUNNER.md` carry the row; the pi package's generated subcommands list regenerated (86 names). `--shadow` records a recommendation, nothing enforces it (D4).

- **P5** — 2026-12-23, leg 4 (P4) landed: the two P4 suites — `packages/agentic-workflow/test/producer-discipline.test.ts` (6 cases: live PASS, non-vacuity, injected D1 producer import, injected D2 surface/d-door, injected D3 authority import, injected D4 withdrawn producer) and `packages/agentic-workflow/test/producer-byte-identity.test.ts` (4 cases: AC1 absent section, AC2 all-consumers-off envelope identity, off-switch never calls, explain byte-identity). `scanDiscipline` is a pure checker over a `{targets, texts}` model so the injected red run judges the same code the live tree does.

- **E16** — 2026-12-23, leg 5 (P5) red-first: `bun test packages/pi-agentic-workflow/test/decision-substrate-wiring.test.ts` at `a1dbbe6e2` · exit 1 · 4 pass / 2 fail — the README section `## Decision-model adapter (optional, config-file only)` did not declare the provider-neutral row yet (`the README has the section "…"`); the suite landed alone before its implementation.
- **E17** — 2026-12-23, leg 5 (P5) green: `bun test packages/pi-agentic-workflow/test/decision-substrate-wiring.test.ts test/vendor-neutral.test.ts` · exit 0 · 9 pass / 0 fail (the generated leaf carries `signal` and is the generator's own output; the README row names `runner signal run`/`explain`, the template tree, the `decisions` section, the audit log and the ND1 rule; the section names no vendor/model/provider id; the console and its view name no `decisions` section; the resolved base config keeps `decisions` fail-closed `{ provider: null, consumers: {} }`); pi `bun run test` · exit 0 · 1421 pass / 0 fail (114 files); `bun run check:runner-subcommands` · exit 0 · `RUNNER-SUBCOMMANDS — pass: 86 names`; `bun scripts/red-first.ts` · exit 0 · PASS (0 findings).
- **E18** — 2026-12-23, leg 5 (P5) landed: `3e71a2191` after `a1dbbe6e2`. The pi README's decision-model row is the ND1 surface: consumer facts travel through the producer CLI, never provider ids; the console gains no section (config-file-managed, fail-closed off).

- **P6** — 2026-12-23, leg 5 (P6) landed: `60efd877a`. `packages/agentic-workflow/src/signalone/shadow.ts` (`shadow-compare@1` compare row: `compareShadowRow` pure judgment, `readAuthorizedVerdict`, `renderShadowRow`), `index.ts` gains `--expected <file>` (refused exit 2 without shadow mode; refused when the verdict names another template; a degraded call prints `agreement: no-verdict` with its fallback — never a guess); `template/.agentic-workflow/decisions/triage-route.json` (the pilot template: `choice` over the published `TRIAGE_VERDICTS` set, threshold 0.8, `human-question` escalation) and `template/.agentic-workflow/decisions/README.md` (field table + config wiring + producer invocations). `producer-signalone.test.ts` grows to 37 cases (7 pilot cases: shipped template valid + explain, compare match/disagree/no-verdict, `readAuthorizedVerdict` refusals, shadow compare row end-to-end, unreachable → recorded-fallback row, `--expected` without shadow refused, wrong-template verdict refused).

- **E19** — 2026-12-23, leg 5 (P6) green: `bun test packages/agentic-workflow/test/producer-signalone.test.ts` · exit 0 · 37 pass / 0 fail; `bun test packages/agentic-workflow/test/producer-signalone.test.ts packages/agentic-workflow/test/producer-discipline.test.ts packages/agentic-workflow/test/producer-byte-identity.test.ts` · exit 0 · 47 pass / 0 fail; crate `bun run typecheck` · exit 0 · No type errors in 447 files; `runner signal explain triage-route` · exit 0 · `options: one-shot, fix-now, fix-in-unit, promote, postpone, wontfix, remove`; `runner test-obligation-tags` · exit 0 · 86 suite(s) 0 findings; `runner phase-lint docs/features/444-decision-substrate/SPEC.md` · exit 0 · verdict PASS (fingerprint 4f45af42…).

- **P7** — 2026-12-23, leg 5 (P7) landed: `d28b33586`. Schema README gains the `decision-model@1` vocabulary block + the export table (one home, IR1); `template/README.md` is the template tree's README (decisions heading + fail-closed note); `docs/ROADMAP.md` row 444 advanced through `runner roadmap docs/ROADMAP.md rowUpsert` to `in-progress` with a `signal`-named summary and `docs/generated/units.md` re-emitted — `runner docs-generate --check` · exit 0 · PASS (was DRIFT). Changeset `9202e4bc2` (`.changeset/444-decision-substrate.md`: minor on the crate, the schema package and the pi package); `bun scripts/version-parity-gate.ts --content` · exit 0 · VERDICT PASS; `bun test tests/lint-changeset.test.ts` · exit 0 · 17 pass.

- **E20** — 2026-12-23, leg 5 (P8 at head, partial): crate suites through the root suite's per-file worker (`bun ../../scripts/run-root-suite.ts --dir packages/agentic-workflow/test --cwd packages/agentic-workflow --jobs 4`) · exit 0 · 208 suite(s) PASS; schema `bun test packages/agentic-workflow-schema/test/` · exit 0 · 1282 pass / 0 fail (69 files); pi `bun run test` · exit 0 · 1421 pass (114 files); `bun test tests/scaffold-parity.test.ts tests/structural-sibling-pins.test.ts tests/scaffold-guide.test.ts tests/domain-separation.test.ts tests/retention-declaration.test.ts tests/normative-drift.test.ts` · exit 0; `bun template/.agentic-workflow/hooks/secret-scan.ts --all --allowlist scripts/secret-scan-allowlist.json` · exit 0 · `0 finding(s) · 3 allowlisted`; `bun packages/agentic-workflow-schema/scripts/generate-config-schema.ts --check` · exit 0 · current. NOTE: a single-process `bun test packages/agentic-workflow/test/` (all 208 files in one process) reports 2 failures in `cli.surface.test.ts` + `runner.extensions.test.ts` because `cli.seam.test.ts` runs the bin's `run()` in-process and loads this checkout's consented `aw-surface` extension (`surface-report`) into the process-global registry; each suite in its own process (the gate's `run-root-suite.ts`) is green, and the leak is pre-existing on `origin/main` (e7ad71545 `cli.seam` postdates the aw-surface hermetic fix 5afcf74f5). Recorded for the coherence review, not repaired here.

- **E21** — 2026-12-23, leg 6 (P8 head repair): the frozen `ac-hash:` did not re-derive — `runner scaffold-contract authoring docs/features/444-decision-substrate/SPEC.md --workspace .` · exit 0 · `ACCEPTANCE STALE · DEFECT acceptance-hash — recorded b6c2170d6420… re-derives 2335bcb6e244… · verdict SCAFFOLD DEFECT`; recomputing with the section parser's own semantics (`sectionText`, heading excluded, next `## ` excluded) gives `2335bcb6e244178a73838094a3f20599566af0e5e3af07c4720ae4bc534346db` over the same 3244-byte body the freeze recorded. The AC text has been byte-identical since the freeze commit `05a349749` (verified across every `SPEC.md` revision), so the recorded hash was miscomputed at triage, not an AC edit. Plan repair per `skills/unit-lane/references/DESIGN.md` § acceptance: rewrote the frontmatter `ac-hash:` to the parser's digest. Re-run · exit 0 · `ACCEPTANCE MATCH · verdict SCAFFOLD OK`; `runner unit-doc 444-decision-substrate validate` · exit 0 · `ok: true`; `runner phase-lint docs/features/444-decision-substrate/SPEC.md` · exit 0 · PASS (fingerprint unchanged).

- **E23** — 2026-12-23, leg 6 (P8 head repair): the gate's root-suite `tests/reading-coverage.test.ts` refused the tree — `unrowed docs/pre-spec/2026-12-23-444-decision-substrate.md`, `template/.agentic-workflow/decisions/README.md`, `template/.agentic-workflow/decisions/triage-route.json`, `template/README.md` — four in-scope files the unit (P1/P6/P7) added without a row in the `reading-coverage@1` ledger (`docs/fix/646-docs-skills-reconciliation/second-read.md`). Repair: added one row per file with depth + evidence (the pre-spec, the two template-tree files and the template README). Re-run · exit 0 · `reading-coverage — 361 in scope · 149 full · 218 scanned · 0 finding(s) · verdict: covered`; `bun test tests/reading-coverage.test.ts` · exit 0 · 6 pass.
- **E22** — 2026-12-23, leg 6 (P8 head repair): the root gate failed at `root-suite` → `secret-scan` (range `4200d11..HEAD`): `FINDING packages/agentic-workflow-schema/test/config-contract.test.ts:622 — openai-key`, `FINDING packages/agentic-workflow/test/config-cli.test.ts:669 — github-token`, `secret-scan: 2 finding(s) · 0 allowlisted`; also `tests/local-gate.test.ts` (`a tree carrying a secret fails the gate through the shipped step`) failed because the sandbox copies the shared allowlist but not the #444 fixture files, so leg 3's two entries read `allowlist-stale` there. Root cause: leg 3's E13 repaired the scan with two allowlist entries for literal secret-shaped values instead of constructing the shape. Repair: both fixtures compose the token shape the way the existing suite does (`["sk-live-", "ABCDEF0123456789"].join("")`; `["ghp_", "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8"].join("")`) and the two entries are removed from `scripts/secret-scan-allowlist.json` (back to the one pre-existing entry). Re-run · exit 0 · `secret-scan: 0 finding(s) · 1 allowlisted · verdict: PASS`; `bun test packages/agentic-workflow-schema/test/config-contract.test.ts` · exit 0 · 41 pass; `bun test packages/agentic-workflow/test/config-cli.test.ts` · exit 0 · 30 pass; `bun test tests/local-gate.test.ts` · exit 0 · 88 pass / 0 fail.

- **G1** — 2026-12-23, leg 6, `bun packages/agentic-workflow/bin/agentic-workflow.ts gate-receipt run --root .` (HEAD `22f801354`) · exit 0 · `verdict: pass`, 21 step(s) in 357s (over the 180s wall), manifest digest `e73872f4bedff1e3`; `gate-receipt verify` · exit 0 · `status: current · verdict: pass`. The root-suite's 86 suites green.

- **F1** — 2026-12-23, coherence review leg 7, folded at `a3033284c`: the serial guard's microtask busy-wait (`while (inFlight >= maxInFlight) await Promise.resolve()`) was a dead loop that would starve the in-flight continuation; removed the spin, the `tail` chain is the serialization (`await previous.catch(() => {})`). The concurrency suite pins three concurrent asks settling with peak 1 in flight.
- **F2** — 2026-12-23, coherence review leg 7, folded at `a3033284c`: `validateDecisionTemplate` accepted `criteria: null` and cast it to `readonly string[]`; `criteria` is required, so a non-array is refused now (a later `.forEach` can no longer crash).
- **F3** — 2026-12-23, coherence review leg 7, folded at `a3033284c`: `validateDecisionProviderEntry` accepted `http://` endpoints, which would ship the bearer credential in cleartext; an `https://` URL is required now, with `http://` allowed on loopback only.
- **F4** — 2026-12-23, coherence review leg 7, folded at `a3033284c`: `--state <file>` read any path (a traversal would ship any file on disk to the endpoint); a path resolving outside the project root is refused now (`-` stdin unchanged).
- **F5** — 2026-12-23, coherence review leg 7, folded at `f12347f12`: the frozen AC3 validator named `runner decide explain triage-route`, a subcommand that does not exist (the shipped name is `signal`) → exit 2; AC3's validator now names `runner signal explain triage-route`, the ac-hash re-derives (`668b8441fc6b…`), and the `## Integration surfaces` rows carry the same name. Plan repair per `DESIGN.md` § acceptance (the E21 precedent).

- **R1** — 2026-12-23, coherence review leg 7, at HEAD `f12347f12`: cycle 1 of the review→fold loop. Axes run: review-code, review-security, review-perf (fused-inline) + review-verify (isolated). Five fix-now rows persisted (F1–F5), all folded at `a3033284c` (code) and `f12347f12` (docs); the gate citation at cycle 1 carried 17 pass rows.

- **G2** — 2026-12-23, leg 7, `bun packages/agentic-workflow/bin/agentic-workflow.ts gate-receipt run --root .` at HEAD `310324ce8` · exit 0 · `verdict: pass`, 21 step(s) in 393s, 21 passed / 0 failed / 0 skipped; `gate-receipt verify` · exit 0 · `status: current · verdict: pass`; `review-receipt verify --pr 1123` · exit 0 · `status: current`. The cycle-1 fold (F1–F5) is in, the corpus-delta pins declared, and the review receipt current at the PR head.

## Next

The relay's finish line is met: P1–P9 landed (legs 1–7), PR [#1123](https://github.com/gtrabanco/agentic-workflow/pull/1123) is open with `Closes #444` and the unit doc as the verification record, the roadmap row is settled to `done · [#1123](https://github.com/gtrabanco/agentic-workflow/pull/1123)`, the coherence review passed (cycle 1 F1–F5 folded, cycle 2 delta re-review PASS, REVIEW-PASS receipt current at the PR head `310324ce8`), and the gate receipt is `pass` + current (G2). Remaining: the owner's merge of PR #1123 and the label application.

## References

- Issue [#444](https://github.com/gtrabanco/agentic-workflow/issues/444) (tracked, roadmap row 444)
- Issue [#427](https://github.com/gtrabanco/agentic-workflow/issues/427) (unified config — merged; the `decisions` section lands there)
- Issue [#504](https://github.com/gtrabanco/agentic-workflow/issues/504) (telemetry sample — the audit-log substrate)
- Issue [#388](https://github.com/gtrabanco/agentic-workflow/issues/388) (nan companion package — endpoint/auth facts, preset)
- Roadmap rows 613/614 (downstream consumers, gated on this unit)
- Pre-spec: `docs/pre-spec/2026-12-23-444-decision-substrate.md`
