---
type: feature
scope: small
roadmap_summary: Issue [#905](https://github.com/gtrabanco/agentic-workflow/issues/905) (M): close the Pi host delta 1.8.0→1.10.0 for both Pi packages (1.9.0 + 1.9.1 + 1.10.0 read together, installed-host CHANGELOG as authority) — no breaking hit to either package's used API surface, both `tsc` legs clean, dated baseline replaced, event citation re-pinned with the 41-event set re-derived — codify the delta+package-update method as the repo-internal `pi-host-delta` skill so every future release train updates pi-agentic-workflow and pi-nan-agentic-workflow in the provider-first order without re-deriving the method, and carry the dependency half: the provider pin moves `1.9.2`→`1.10.0`, both packages get a re-scan verdict (MCP check included), and the seven new catalog models get one route/hold verdict each — four enter the fleet (14→18, record re-derived materially at the new pin), three stay catalog-only with the reason recorded; no ladder byte moves (issue #942 owns the rungs).
---

# 905 — pi-host-delta skill and the 1.8.0→1.10.0 delta

> One-line: the Pi host delta 1.8.0→1.10.0 investigated with a verdict per entry, and the delta method itself becomes the repo-internal `pi-host-delta` skill (candidate legal: a feat unit rode the generic `pi-host-delta` name).

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi-coding-agent","model":{"name":"glm-5.3-flash","version":"glm-5.3-flash"},"reasoning_effort":"high"}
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

**S1 — run the 1.10.x delta investigation for issue #905.**
> "Issue #905 needs the same review and investigation of pi 1.10.0 which has just been released https://pi.dev/changelog/releases/1.10.1. We need to review all the APIs we use and what changes to see whether anything changes or whether we can/should adopt something." (owner, translated from Spanish)

**S2 — an internal skill carrying the package-update method.**
> "I think we need an internal skill that carries all the instructions for these package-update cases, especially with pi, which is our whole core, and every time there is an update at least pi-agentic-workflow and pi-nan-agentic-workflow must be updated." (owner, translated from Spanish)

**S3 — the provider dependency half (issue #905 In scope 2, redefined 2026-12-12).**
> "**Provider dependency bump in `pi-nan-agentic-workflow`** (the remaining half of the original "provider FIRST" item; the provider itself is done upstream): the `@gtrabanco/pi-nan-provider` pin moves to the registry's latest (`1.10.0`), the workspace lock rides the same commit, and the generated capability record's re-derive verdict is **recorded, stated not assumed** — `bun run check:model-facts` answers at the new pin."

**S4 — the post-bump re-scan, both Pi packages (issue #905 In scope 3).**
> "**Re-scan both Pi packages** for provider-side changes that now also improve `pi-agentic-workflow` (the re-scan is the point), with an explicit verdict per candidate. The scan includes the **MCP-dependency check**: the provider retired its own media MCP bridge upstream (pi-nan-provider#85, native `pi.registerTool()` tools since 1.9.2) and this repo never depended on `nan-mcp-server`; the only MCP surfaces here are Engram's session-scoped fallback registration (`src/extension/engram.ts`) and the optional Serena opt-in, neither removable by this delta — the verdict records that, no code."

**S5 — the fleet re-cut verdict per new catalog model (issue #905 In scope 7).**
> "**Fleet re-cut verdict for the new catalog models** (added in-scope 2026-12-12 — the only new-capability item without an open owner issue): pi-nan-provider 1.9.3–1.10.0 add seven catalog models — `glm5.4`, `claude-haiku-5-5`, `claude-sonnet-5-5`, `claude-opus-5-5`, `gpt-6.1-sol`, `gpt-6.1-terra`, `gpt-6-astra` — plus explicit per-token credit rates for the pool. One route/hold verdict per model, against the preset's routed ladder (`NAN_MODELS` in `src/preset.ts`, 14 models) and the explicit rates, per the closed precedent issue #873's fleet re-cut. Models the verdict routes land in the preset's routing data this unit (tier from the explicit rates, ladder position beside their profile peers), and the capability record re-derives at the new pin (a material re-cut when a routed row changes); models held stay catalog-only with the reason recorded. The provider-side capability adoptions (`label`/`rank`, sampling) stay on the out-of-scope list below."

## Impact

- The host delta 1.8.0→1.10.0 is investigated: adopt/dismiss/route verdicts in §Log, the method's re-pins landed.
- `skills/pi-host-delta/SKILL.md` exists, repo-internal, and encodes the per-release update order.
- Correction batch 2 (2026-12-12): the provider devDep pin moves `1.9.2` → `1.10.0`, both Pi packages carry a re-scan verdict, and the seven new catalog models get one route/hold verdict each — four routed into the preset's fleet (with the tariff snapshot, the capability record and the README tables), three held catalog-only.
- No peer floor changes, no ladder re-cut (issue #942 owns the ladders).

## Surfaces

- skills/pi-host-delta
- docs
- packages/pi-agentic-workflow (README Notes baseline only)
- packages/pi-nan-agentic-workflow (correction batch 2: the provider pin, the tariff snapshot, `NAN_MODELS`, the capability record, the README fleet/capability tables, the two data-pin suites)

## Non-goals

- No peer-floor bump, no package CHANGELOG hand edit (`release.mjs apply` writes them at cut).
- The provider-side adoptions (`label`/`rank`, `samplingParamsByThinkingLevel`) are routed to pi-nan-provider's own issue list, never implemented here.
- **No ladder re-cut** (`PROFILE_LADDERS` keeps its bytes): the owner's recorded decision (session 2026-12-12T045912Z, decision 5) split the fleet work — binary route/hold verdicts here, the benchmark-driven ladder redesign in issue #942. A routed model therefore lands as a recorded fleet member; the rung it earns is #942's answer, exactly as `qwen3.8-max` and `qwen4-max` already are.
- No changeset intent beyond the train's ordinary stamping: the skill is repo-internal (excluded from the pi-package bundle), so no distributed surface moves; the provider pin and the fleet growth carry their own package changeset.

## Risk tier

- **Mode** — local-minimal via `aw-local-apply` (owner a or accept the lane; D2 has the owner consent record). The tier below was **recomputed** for correction batch 2's planned set; its class moved from `passive` to `standard` because the batch touches executable content (the preset data, the generator's output and two data-pin suites).
- **Reported** — `standard` / `executable-content` — computed never chosen — 2026-12-12 UTC (`ceremony tier classify --paths` over batch 2's planned set: `bun.lock`, `package.json`, `src/preset.ts`, `src/model-capabilities.generated.ts`, `catalog/nan-catalog-2026-12.jsonc` and the two suites escalating; the README, the changeset and the unit doc inert). The pre-batch verdict was `passive` / `no-executable-effect` (prose-only set).
- **Named high-risk item** — `none — not a high-tier unit`

## Future

none

## Future cost

- Every future Pi host release re-runs `skills/pi-host-delta/SKILL.md` instead of re-deriving the method; the skill binds who lands the per-package updates (D4).

## Applicable tests

- `packages/pi-agentic-workflow/test/verified-baseline.test.mjs` — exactly-one dated entry, at/above floor (runs in the crate suite)
- `packages/pi-nan-agentic-workflow/test/{tier-routing,catalog-parity,model-facts,docs-parity}.test.mjs` — the fleet re-cut's data pins (tier map, snapshot, capability record, README tables); the pin bump also rides this package's own `bun run test` (`tsc` + suite + `check:model-facts`)
- `bun scripts/skill-lint.mjs` and `bun scripts/local-gate.mjs` — the skill's authoring and the root gate
- Read-backs recorded in §Log (two-leg tsc, event re-count, `check:model-facts`) — none is a new suite: no test-bearing surface changes. The machine's impact verdict over the branch range is `targeted` — at the correction-batch-1 head one executable path (the budgets manifest JSON) named six suites (E9, PE-007), and at batch 2's head 17 executable paths name 22 suites (E14); no suite is invented

## Known pre-existing issues

- Duplicate `## Fixes` rows for #928/#915 in `docs/ROADMAP.md` (merge-integration artifact) — repaired by this branch itself (d0bd23030, both rows once each at the head); the #873 duplicate the fix-915 log recorded does not exist at this branch's merge-base or head (one row at both). Nothing outstanding here.
- `gh pr edit` fails on this repo (Projects-classic GraphQL deprecation; use `gh api repos/.../pulls/N -X PATCH`) — still true, forge-side, does-not-affect (no PR body edit planned in the apply).

## Tasks

- P1 — Cut the pre-spec and the route: tier computed (`passive`), one-shot evaluated and disqualified on the multi-surface count, local-minimal adopted (validator:
  `rg -n "^- questions: none" docs/pre-spec/2026-12-12-905-pi-host-delta-skill.md` exits 0)
  (Implements: S1, S2)
  - Relevant files: docs/pre-spec/2026-12-12-905-pi-host-delta-skill.md, docs/features/905-pi-host-delta-skill/SPEC.md
- P2 — Investigate the 1.8.0→1.10.0 delta: read the installed CHANGELOG entries, build the adopt/dismiss/route table one row per entry, run the read-only evidence (two-leg `tsc`, the event re-count, `check:model-facts`) (validator:
  `bun scripts/local-gate.mjs --only pi-compat-guard --jobs 1` exits 0 with both legs printing `tsc --noEmit clean`)
  (Implements: S1)
  - Relevant files: docs/features/905-pi-host-delta-skill/SPEC.md
- P3 — The repo-internal delta skill: `skills/pi-host-delta/SKILL.md` carries the per-package update order and cites `docs/workflow/PI_DELTA.md` as the method owner, its stages never restated (validator:
  `bun scripts/skill-lint.mjs` exits 0 with `verdict: PASS`)
  (Implements: S2)
  - Relevant files: skills/pi-host-delta/SKILL.md, docs/workflow/SKILL_CONTEXT_BUDGETS.json
- P4 — Method re-pins: the README dated baseline replaced with the 1.10.0 record (exactly one entry), `pi-event-reliability@1`'s `source` cell re-pinned with the re-derived count, every row the count moves re-rendered (validator:
  `bun test packages/pi-agentic-workflow/test/verified-baseline.test.mjs` exits 0 and `bun test scripts/normative-drift.test.mjs` exits 0)
  (Implements: S1, S2)
  - Relevant files: packages/pi-agentic-workflow/README.md, docs/workflow/CONFIG.md, docs/ROADMAP.md, README.md, docs/workflow/SKILLS.md, docs/workflow/REPLICATE.md, docs/generated/code.md, docs/generated/units.md
- P5 — Authoring-gate pass at the head: skill budgets re-based, the rendered counts and both tables re-derived, every obligation validator run in the foreground (validator:
  `bun scripts/local-gate.mjs` exits 0 with `local-gate: PASS`)
  (Implements: S1, S2)
  - Relevant files: docs/workflow/SKILL_CONTEXT_BUDGETS.json, docs/generated/units.md, docs/generated/code.md, docs/features/905-pi-host-delta-skill/SPEC.md
- P6 — Correction batch 1 on the external-verify receipt: B1 (the PR URL leaves Log/Next and lands in References), A1 (the P1 validator cell re-pinned to the list form), A2 (the impact verdict sentence re-pinned to the machine's `targeted` answer), A3 (the commit count corrected to 9) — fixtures first, then the blockers-only recheck (validator:
  `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261211.1 roadmap-settle` exits with `verdict: PASS`, `violations: 0`)
  (Implements: S1)
  - Relevant files: docs/features/905-pi-host-delta-skill/SPEC.md
- P7 — Correction batch 2, the provider half: the devDep pin `@gtrabanco/pi-nan-provider` `1.9.2` → `1.10.0`, the workspace lock rides the same commit, `check:model-facts` answers at the new pin, and both Pi packages carry a re-scan verdict (the MCP-dependency check included) (validator:
  `rg -c '"@gtrabanco/pi-nan-provider": "1.10.0"' packages/pi-nan-agentic-workflow/package.json` answers 1 and `bun run --cwd packages/pi-nan-agentic-workflow check:model-facts` exits 0 naming `@gtrabanco/pi-nan-provider@1.10.0`)
  (Implements: S3, S4)
  - Relevant files: packages/pi-nan-agentic-workflow/package.json, ./bun.lock, docs/features/905-pi-host-delta-skill/SPEC.md
- P8 — Correction batch 2, the fleet re-cut: one route/hold verdict per new catalog model, the routed four entering `NAN_MODELS` + the tariff snapshot + the capability record + the README tables, the held three recorded with their reason, and the record re-deriving at the new pin as a material re-cut (validator:
  `bun test packages/pi-nan-agentic-workflow/test/tier-routing.test.mjs packages/pi-nan-agentic-workflow/test/catalog-parity.test.mjs packages/pi-nan-agentic-workflow/test/model-facts.test.mjs` exits 0 and `bun scripts/local-gate.mjs` exits 0)
  (Implements: S5)
  - Relevant files: packages/pi-nan-agentic-workflow/src/preset.ts, packages/pi-nan-agentic-workflow/src/model-capabilities.generated.ts, packages/pi-nan-agentic-workflow/catalog/nan-catalog-2026-12.jsonc, packages/pi-nan-agentic-workflow/README.md, packages/pi-nan-agentic-workflow/test/tier-routing.test.mjs, packages/pi-nan-agentic-workflow/test/catalog-parity.test.mjs, packages/pi-nan-agentic-workflow/test/model-facts.test.mjs, .changeset/905b-nan-provider-1-10-0-and-fleet-recut.md, skills/pi-host-delta/SKILL.md

### Planning evidence

| id | claim | evidence | freshness | source |
|---|---|---|---|---|
| PE-001 | installed host is 1.10.0 and its CHANGELOG.md carries 1.10.0 (2026-12-11), 1.9.1 (2026-12-10), 1.9.0 (2026-12-09) — the pi.dev `/1.10.1` URL the issue links is a 404; the installed file is the stage-1 authority | `pi --version` → `1.10.0`; `rg -n "^## "` CHANGELOG.md head (session 01a2656b, 2026-12-12) | 2026-12-12 | local run |
| PE-002 | the delta has no breaking hit on a used surface: the structural triangle (`registerMcpServer`, `getMcpServers`, `registerTool`) is unchanged in the installed types; the only breaking entry (codemode `reachesTools` returns no tools) names no call site in either package | `rg -n "reachesTools|registerPendingNamespace" packages/` → no src hit; types.d.ts read (2026-12-12) | 2026-12-12 | local run |
| PE-003 | the registered event set is unchanged: 41 distinct `pi.on(` events counted from the installed `dist/core/extensions/types.d.ts`, same as the 1.8.0 citation | stage-5 re-count command (2026-12-12) | 2026-12-12 | local run |
| PE-004 | NaN catalog facts derive identical against the installed provider peer (pi-nan-provider 1.8.3 in-tree): `check:model-facts` → `identical` | `bun run check:model-facts` exit 0 (2026-12-12) | 2026-12-12 | local run |
| PE-005 | provider package (`pi-nan-provider@1.8.3`) does not set `label`/`rank` on its models today; adopting them per #905's route is a provider-package change (its own issue), not a `pi-agentic-workflow` byte | `rg -n "label|rank" packages/pi-nan-agentic-workflow/node_modules/@gtrabanco/pi-nan-provider/src/*.ts` → no model-label hit | 2026-12-12 | local run |
| PE-006 | `checkUnitDoc`'s own-PR-URL scope is Log/Evidence/Next plus the `- PR:` bullet shape anywhere (`ownPrUrls`, `packages/agentic-workflow/src/edit/Roadmap.mjs:319`); a References prose bullet that does not start `- PR:` is exempt — the settled docs (396, 174) carry their links there post-settle, an in-progress doc may not carry them in the lifecycle sections | source read 2026-12-12; scratch fixture: `ownPrUrls` over the fixed shape → `[]`; scratch-clone `roadmap-settle` → `PASS, violations: 0` | 2026-12-12 | local run |
| PE-007 | at the correction-batch-1 head the machine's impact verdict over the branch range was `targeted`, not `empty`: `.json` is not in `INERT_EXTENSIONS` (`packages/agentic-workflow/src/test-impact/index.mjs:56`), so the budgets manifest is the one executable path; the six named suites all pass | `runner test-impact --base origin/main` (2026-12-12, correction batch); suites re-run green same session | 2026-12-12 | local run |
| PE-008 | PR #939 carries 9 commits at the correction batch (c7f752fc0 landed after E8's first draft); the E8 count was true when written and stale at review | `gh pr view 939 --json commits` → 9 (2026-12-12) | 2026-12-12 | forge read |
| PE-009 | `@gtrabanco/pi-nan-provider@1.10.0` is the registry's latest and exports the seven new chat models with their own documented per-token credit rates | `npm view @gtrabanco/pi-nan-provider version` → `1.10.0`; the tarball's `scripts/models.generated.ts` detail notes carry each model's rate trio (glm5.4 70/13/220, haiku 5/0.5/25, sonnet 100/5/500, opus 200/10/1000, sol 100/5/500, terra 50/2.5/250, astra 500/50/2500) | 2026-12-12 | local run |
| PE-010 | the generator's protocol union has no value for the GPT trio (`responses-only`, `openai-tools-reasoning-only`), so routing any of them throws `unsupported toolCalling`; pi speaks only `/v1/chat/completions`, where sol and astra answer 400 to client function tools and terra needs reasoning off | `rg -n "TOOL_HARNESS_BY_PROTOCOL" -A5 packages/pi-nan-agentic-workflow/scripts/derive-model-facts.mjs`; the provider 1.10.0 detail notes for the three entries | 2026-12-12 | local run |
| PE-011 | `opt-in` caching is `flat` by policy — the executor path sends no cache key — so the Claude trio's snapshot rows must record the provider's `cacheMode`, or the snapshot's rate-pair formula would claim a discount the executor never earns | `cachePostureOf` source + the `opt-in` matrix case in `test/model-facts.test.mjs` | 2026-12-12 | local run |
| PE-012 | a routed fleet that grows changes the record's row set, so the generator answers `material` and the artifact's pin moves to the installed release (the one that first asserted the new rows) | the materiality rule in `scripts/derive-model-facts.mjs` (`status = changes.length > 0 ? "material"`) | 2026-12-12 | local run |
| PE-013 | the ladder re-cut is issue #942's, not this unit's: the owner's recorded decision split binary route/hold verdicts (here) from the benchmark-driven ladder redesign (#942) | issue #942 body; the session journal of 2026-12-12T04:59:12Z, decision 5 | 2026-12-12 | forge read |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| OB1 | docs/workflow/PI_DELTA.md stage 4 | exactly one dated baseline entry, at/above the floor | P4 | P4 | owner+session | `bun test packages/pi-agentic-workflow/test/verified-baseline.test.mjs` exits 0 | G-line in §Log | verified |
| OB2 | docs/workflow/PI_DELTA.md stage 5 | the event citation names the installed version and the re-derived total | P4 | P4 | session | `bun test scripts/normative-drift.test.mjs` exits 0 | G-line in §Log | verified |
| OB3 | docs/workflow/SKILL_AUTHORING.md | the new skill is authoring-clean (name match, budget, no runner drift, internal-only) | P3 | P3, P5 | session | `bun scripts/skill-lint.mjs` exits 0 | G-line in §Log | verified |
| OB4 | AGENTS.md verbatim request S2 | the skill encodes the per-package order and cites PI_DELTA.md as the method owner (never restates its stages) | P3 | P3 | session | read-back: the skill's method pointer names PI_DELTA.md | §Log E-line | verified |
| OB5 | AGENTS.md IR9 | committed artifacts English-only | P3, P4 | P3, P4 | session | `ceremony docs check-docs-language` exits 0 · `bun test scripts/doc-discipline.test.mjs` (the gate-inventory `docs-language` carrier) exits 0 | G-line in §Log | verified |
| OB6 | external-verify.md B1 (correction batch 1) | roadmap-settle is green at the head: no `pr-url-unsettled` on the tree while the row is `in-progress` | P6 | P6 | session | `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261211.1 roadmap-settle` exits with `verdict: PASS`, `violations: 0` | §Log E-line | verified |
| OB7 | external-verify.md A1 (correction batch 1) | the P1 validator's declared command exits 0 as spelled against the bytes it names | P6 | P6 | session | `rg -n "^- questions: none" docs/pre-spec/2026-12-12-905-pi-host-delta-skill.md` exits 0 | §Log E-line | verified |
| OB8 | external-verify.md A2+A3 (correction batch 1) | the Applicable-tests sentence and E8 carry the machine's actual verdict and the PR's actual commit count | P6 | P6 | session | `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261211.1 test-impact --base origin/main` answers `verdict: targeted` and `gh pr view 939 --json commits --jq '.commits\|length'` answers 9 — both match the doc's claim | §Log E-line | verified |
| OB9 | issue #905 In scope 2 (S3) | the preset's provider devDep pin is the registry's latest and the workspace lock rides the same commit | P7 | P7 | session | `rg -c '"@gtrabanco/pi-nan-provider": "1.10.0"' packages/pi-nan-agentic-workflow/package.json` answers 1 · `rg -c '@gtrabanco/pi-nan-provider@1.10.0' bun.lock` answers ≥1 · `bun install --frozen-lockfile` exits 0 | §Log E-line | verified |
| OB10 | issue #905 In scope 2 (S3) | the capability record's re-derive verdict at the new pin is stated, never assumed | P7 | P7 | session | `bun run --cwd packages/pi-nan-agentic-workflow check:model-facts` exits 0 and names `@gtrabanco/pi-nan-provider@1.10.0` with its verdict token | §Log E-line | verified |
| OB11 | issue #905 In scope 3 (S4) | both Pi packages carry an explicit re-scan verdict and the MCP-dependency check is answered, not skipped | P7 | P7 | session | read-back: the unit doc's re-scan section names `pi-nan-agentic-workflow` and `pi-agentic-workflow` with a verdict each, and `rg -n 'nan-mcp-server' packages/ --glob '!node_modules'` answers 0 hits | §Log E-line | verified |
| OB12 | issue #905 In scope 7 (S5) | one route/hold verdict per new catalog model; a routed model enters the preset's routing data and the record re-derives; a held one stays catalog-only with its reason recorded | P8 | P8 | session | `bun test packages/pi-nan-agentic-workflow/test/tier-routing.test.mjs packages/pi-nan-agentic-workflow/test/catalog-parity.test.mjs packages/pi-nan-agentic-workflow/test/model-facts.test.mjs` exits 0 with 0 fail | §Log E-line | verified |
| OB13 | issue #905 In scope 7 (S5) + docs currency | the README (the human source of truth) documents every routed model, its tariff trio and its capability row, and the snapshot keeps its provenance header current | P8 | P8 | session | `bun test packages/pi-nan-agentic-workflow/test/docs-parity.test.mjs` exits 0 with 0 fail · `bun scripts/skill-context.mjs` (or the gate's `skill-context-budgets` step) exits 0 | §Log E-line | verified |
| OB14 | AGENTS.md verbatim request S2 (the method's own increment) | the `pi-host-delta` skill's step 2 states the per-release fleet verdict rule (route/hold per new catalog model; rung placement is a separate product decision) | P8 | P8 | session | read-back: `rg -n 'route/hold' skills/pi-host-delta/SKILL.md` exits 0 · `bun scripts/skill-lint.mjs` exits 0 with `verdict: PASS` | §Log E-line | verified |

## Triaged steps

> Pasted verbatim from `runner unit-route --triage 905-pi-host-delta-skill`; the
> machine's block is authoritative and the lane never re-derives or reorders it
> (owner: `skills/unit-lane/SKILL.md` §Turn contract).

```text
TRIAGE — 905-pi-host-delta-skill (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: release: small scope
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/905-pi-host-delta-skill
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/905-pi-host-delta-skill/ (charter → docs/features/905-pi-host-delta-skill/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 905-pi-host-delta-skill P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/905-pi-host-delta-skill/status.md then dispatch_relay(packet: ".agentic-workflow/relays/905-pi-host-delta-skill", leg: "1") as the final action · legs: 6 = 5 phases + 1 coherence review
routing-note: local-minimal via aw-local-apply (owner ordered inline delivery; tier passive; D2 — no relay is created, the owner is the external verifier)
```

## Findings

| id | target | axis | severity | suggested_tier | class | route | status |
|---|---|---|---|---|---|---|---|

## Log

Append-only. One line per event, kind from `log-kind@1`.

- **L1** — 2026-12-12, the request, verbatim (translated from Spanish):
  ```
  Issue #905 needs the same review and investigation of pi 1.10.0 which has just been released https://pi.dev/changelog/releases/1.10.1

  We need to review all the APIs we use and what changes to see whether anything changes or whether we can/should adopt something

  I think we need an internal skill that carries all the instructions for these package-update cases, especially with pi, which is our whole core, and every time there is an update at least pi-agentic-workflow and pi-nan-agentic-workflow must be updated
  ```
- **D1** — 2026-12-12, owner routing rule carried in #905's own body (precedents #694, #752/#800): provider-side host gains route to `pi-nan-provider` first; `pi-nan-agentic-workflow` bumps the provider dependency; `pi-agentic-workflow` re-scans. The internal skill encodes this order so both Pi packages update on every delta without re-derivation (authority: issue #905 body).
- **E1** — 2026-12-12, `pi --version && rg -n "^## " <installed>/CHANGELOG.md | head` · exit 0 · installed host 1.10.0; changelog heads 1.10.0 (2026-12-11), 1.9.1 (2026-12-10), 1.9.0 (2026-12-09).
- **E2** — 2026-12-12, `bun scripts/local-gate.mjs --only pi-compat-guard --jobs 1` · exit 0 · `pi leg 1.1.0: tsc --noEmit clean` + `pi leg latest: tsc --noEmit clean` (latest = 1.10.0).
- **E3** — 2026-12-12, stage-5 re-count on the installed typings (`rg -o 'on\(event: "([a-z_]+)"' … | sort -u | wc -l`) · exit 0 · **41** — unchanged from the 1.8.0 citation; no event published, removed or re-rowed in the range.
- **E4** — 2026-12-12, `bun run --cwd packages/pi-nan-agentic-workflow check:model-facts` · exit 0 · `identical — src/model-capabilities.generated.ts matches @gtrabanco/pi-nan-provider@1.8.3` (`immaterial`-class verdict: the range moved no catalog rate).
- **E5** — 2026-12-12, `rg -n "reachesTools|registerPendingNamespace|getSystemPrompt|systemPromptOptions" packages/ --glob '!node_modules'` · exit 1 (no src hit outside one test's `getSystemPrompt` stub) · the only breaking entry (codemode `reachesTools`) names no call site in either package.
- **E6** — 2026-12-12, pi-nan-provider side reviewed first-hand at `gtrabanco/pi-nan-provider` branch `feat/105-pi-sdk-1-10-0` (head 965e9d0, package 1.10.0, awaiting the owner's review): `bun test` → 1020 pass / 0 fail, `bun run typecheck` clean, `bun scripts/check-pi-sdk-versions.mjs --report` → both hosts already at 1.10.0. Its tarball diff (recorded in its CHANGELOG) found every pi-ai file the provider consumes byte-identical 1.9.1→1.10.0, so the #58 live-probe trigger did not fire; the breaking `reachesTools` change does not apply there (every tool registers synchronously inside the awaited factory). Its one src change is issue #105's own: `estimateRequestTokens` now measures UTF-8 bytes (`ESTIMATED_BYTES_PER_TOKEN`), the #52 measurement (3.867 bytes/token) reframed.
- **D3** — 2026-12-12, owner addendum: pi-nan-provider's 1.10.0 branch reviewed as #905 annotations — `label`/`rank` adoption stays open there with a named use (labelling/ranking the uncatalogued live placeholders), two observe-first candidates routed to its review (cache-miss notice, per-level sampling), and the `pi-sdk-reverify` skill recorded as the mirrored pattern, none owning the other (authority: this unit's post-script).
- **D2** — 2026-12-12, owner ordered the delivery inline this session (chat: skill + delta review both asked); route = `aw-local-apply` local-minimal with tier `passive` from `runner ceremony tier classify --paths skills/pi-host-delta/SKILL.md …` → `passive/no-executable-effect` (recorded in the pre-spec); one-shot disqualified (S3 multi-surface counts/budgets, not a single surface). The owner remains the external verifier.

### The delta verdict table (stage 2's adopt/dismiss/route, 1.8.0 → 1.10.0)

Read from the installed CHANGELOG.md (E1). One row per entry that can matter to
either Pi package; the full table is the plan's input and the review's evidence
(PI_DELTA.md).

| Entry (release) | Verdict | Reason / owner |
|---|---|---|
| GPT-6.3 Astra on `openai`/`openai-codex` (1.10.0) | dismiss | host-builtin provider we do not route; the NaN preset is the registered provider and registers no such model |
| Pending namespaces: `registerPendingNamespace`/`getPendingNamespaces` (1.10.0, added) | dismiss | neither package registers tools late from a `tool_call` handler — the only pattern the API addresses (`rg` E5: no call site); deferred tools here register at load |
| Breaking: codemode `reachesTools` returns no tools (1.10.0) | dismiss | no `reachesTools` call site in either package (E5); the deferred workflow tools are reachable by name from codemode exactly as before |
| MCP servers with `codemode`/`deferred` tools become pending namespaces (1.10.0, changed) | dismiss (note) | the `agentic-workflow` namespace's tools are registered at extension load, never pending; engram's `registerMcpServer` path unchanged. Observation for TIER_COST, not a code change |
| System-prompt `model` section fix — `before_agent_start`'s `systemPrompt`/`systemPromptOptions`/`ctx.getSystemPrompt()` no longer show the previous model after a switch (1.10.0, fixed) | adopt (no code — behaviour gain, verify only) | host fix aligning an API the extension already reads; `session-titles-wiring.ts`'s `before_agent_start` handler builds no system prompt, so nothing to change; record as verified-against-1.10.0 |
| llama.cpp thinking levels from chat templates (1.10.0, fixed) | dismiss | the NaN gateway sets `chat_template_caps` server-side; provider-side facts are pi-nan-provider's concern (route) and its catalog derives identical (E4) |
| Qwen Token Plan thinking-toggle fixes (1.10.0, fixed) | dismiss | host-builtin provider behavior; pi-nan-provider's `thinkingLevelMap` answers NaN's own ladder — no host defect involved |
| Cache-miss notice fix for ID-mismatching providers (1.10.0, fixed) | route → pi-nan-provider (candidate confirmed) | the NaN gateway serves model IDs that differ from the configured name (the provider's own compat history documents mismatch-shaped fixes); whether a warmed cache still blames a model switch there is a provider-package measurement — observe-first candidate for its own review (suggestion) |
| AGENTS.md double-inclusion fix (symlink/casing) + symlinked extension loaded once (1.10.0, fixed) | adopt (no code — verify) | the extension here is loaded through real paths; the fix removes a duplicate-system-prompt class this package never caused but offsets; note only |
| Faster transcript rendering, `Intl.Segmenter` skips (1.10.0, changed) | dismiss | TUI internals; no extension surface |
| Radius membership intro (1.10.0) + Radius memberships ship (1.9.1), `deepseek-v4.1-flash` default / `balanced` virtual model retired (1.9.1) | **adopt-no-code + verify** | pi-nan-agentic-workflow's config vocabulary carries `balanced` as a **profile** name (`presetProfile: quality, balanced, economy, …`) — an unrelated namespace from Radius's retired `balanced` **virtual model**; profile vocabulary untouched, session model defaults remain user config. Verify only |
| Codemode `api()` lookup + shared `codemode` prompt section, description ~1/3 shorter, `inlineBudget` default 0 (1.9.0) | adopt (no code — record) | prompt-cost baseline drops in every session (TIER_COST measurement note, as #905 already ordered for the 1.9.0 read) |
| `pi.getAllTools()` reports `outputSchema` (1.9.0, added) | dismiss | `getAllTools` has no call site; the workflow tools already declare `outputSchema` at registration (workflow-tools.ts) |
| Ranked and labelled models — `label` + `rank` on extension-provider model configs (1.9.0, #12926) | **route → pi-nan-provider — provider pass done (E6), adoption still open there** | the owner's structural ruling: the facts (billing tier, profile ladder) live in the provider package. First-hand: the provider's own 1.10.0 pass (`.pi/skills/pi-sdk-reverify` worked receipt) lists `rank`/`label` as **still unadopted** with a named use — labelling the uncatalogued live placeholders `mergeLiveWithGenerated` emits (today they surface with a bare id, `reasoning: false`, zero cost). That is the improvement candidate: annotate placeholders with a `label: "uncatalogued (live)"` and a tier-derived `rank`, so `/model` and fuzzy `--model` prefer catalogued NaN models and say what a placeholder is. Suggestion filed for the provider package's own review |
| The provider's own `pi-sdk-reverify` skill (pi-nan-provider 1.10.0, #105) | adopt (pattern mirrored here) | pi-nan-provider codified its per-release re-verification as a third repo-local skill (npm-first release resolution, tarball diff on the consumed surface, probe trigger by file identity, empirical gate with no `src/` edit). This repo's `pi-host-delta` skill is the same move on the agentic-workflow side; drop the two implementations a reflection row each (none owns the other), nothing to merge |
| `ProviderModelConfig` types completed: `samplingParamsByThinkingLevel`, classifier `compat` (1.9.0, fixed) | route → pi-nan-provider (superseded in practice) | same owner. First-hand (E6): the provider builds its own `Model<"openai-completions">` objects (`mergeLiveWithGenerated` placeholders, `toModel` conversions) rather than going through `ProviderModelConfig`, so the type completion is inert for it — but it re-opens a real question: whether per-thinking-level sampling (`samplingParamsByThinkingLevel`) helps the NaN gateway ride the same live row `deriveThinkingLevelMap` already reads (`reasoningEffortLevels`) — a provider-package measurement (suggestion for its review) |
| Codemode `searchTools` namespace-ranking fix (1.9.0, fixed) | adopt (no code — record) | routing precision for the runner door and sensor tools, free (as #905 ordered) |
| `$vectorSearch` MCP `direct`-exposure fix (1.9.0, fixed) | dismiss | no `direct`-exposure MCP tool in either package's registered servers |
| llama.cpp `LLAMA_BASE_URL`-only catalog fix (1.9.0, fixed) | dismiss | no llama.cpp footprint |
| Google AI Ultra sign-in (1.9.0) | dismiss | host auth surface, no footprint |
| `keybindings.json` warning (1.9.0), `pi update` autoload fix (1.9.0), stdio/MCP Windows process fixes (1.9.0/1.9.1), OAuth callback 400 fix (1.9.0), pi hanging on exit fix (1.9.1), `/export` usage-count fix (1.9.1), resize/redraw perf (1.9.1), `pi update` Bun shebang fix (1.9.1) | dismiss | host-only surfaces with no call site in either package |

### Stage 3–6 evidence

- Stage 3 — E2: both legs clean; the peer floor **stays** `>=1.1.0` (no live break in the range).
- Stage 4 — P4 lands the README baseline replace; `verified-baseline.test.mjs` runs in P5's gate.
- Stage 5 — E3: 41 (unchanged); the citation moves version + date only.
- Stage 6 — E4: `identical` (the immaterial-class verdict).

- **P1** — 2026-12-12, pre-spec cut + routing recorded · (this commit).
- **P2** — 2026-12-12, delta read + verdict table + E1–E5 · (this commit).
- **P3** — 2026-12-12, `skills/pi-host-delta/SKILL.md` written and the pi-nan-provider annotations recorded (D3 + post-script) · commits 3906f4bcf, 2ec194e6b.
- **P4** — 2026-12-12, baseline + citation re-pins · (this commit).
- **P5** — 2026-12-12, authoring-gate pass at the head: skill budgets re-based, counts and the two tables re-rendered, the full gate green · G1–G7.
- **D4** — 2026-12-12, two obligation validator cells carried a command that cannot execute as written (`bun scripts/docs-language.mjs` names no file, and `bun scripts/<x>.test.mjs` needs the `test` subcommand to reach the runner): OB2 and OB5 are re-pinned to the invocations actually run in G3 and G5. The obligation each row asserts is unchanged — only the command spelling is, so the evidence the row requires can be produced (authority: this unit's P5 run).
- **G1** — 2026-12-12, HEAD d0bd2303024b4b3764659fd61ea3cc15f1c333fd (clean tree), `bun scripts/local-gate.mjs --jobs 4` · exit 0 · `local-gate: PASS — 22 step(s) in 499s`; the steps this unit's surfaces ride all green (`version-parity-content`, `docs-generated-projection`, `unit-lineage`, `skill-context-budgets`, `secret-scan` 517 added lines / 0 findings, `root-suite` 208s, `crate-suite-bun` 98s, `crate-suite-node` 152s, `pi-compat-guard` 26s, `pi-node-compat` 33s).
- **G2** — 2026-12-12, HEAD d0bd2303024b4b3764659fd61ea3cc15f1c333fd, OB1 foreground · `bun test packages/pi-agentic-workflow/test/verified-baseline.test.mjs` · exit 0 · `3 pass / 0 fail` (exactly one dated baseline; at/above the floor; the floor sentence names the manifest's floor).
- **G3** — 2026-12-12, HEAD d0bd2303024b4b3764659fd61ea3cc15f1c333fd, OB2 foreground · `bun test scripts/normative-drift.test.mjs` · exit 0 · `24 pass / 0 fail` (the `pi-event-reliability@1` block parses and its `source` cell resolves).
- **G4** — 2026-12-12, HEAD d0bd2303024b4b3764659fd61ea3cc15f1c333fd, OB3 foreground · `bun scripts/skill-lint.mjs` · exit 0 · `skill-lint: 0 finding(s) in 0 file(s)` · `verdict: PASS` (1035 report-only warnings, none a finding).
- **G5** — 2026-12-12, HEAD d0bd2303024b4b3764659fd61ea3cc15f1c333fd, OB5 foreground · `ceremony docs check-docs-language` · exit 0 · `{"valid": true, "es-files": []}`; `bun test scripts/doc-discipline.test.mjs` (the gate-inventory `docs-language` carrier) · exit 0 · `21 pass / 0 fail`.
- **G6** — 2026-12-12, HEAD d0bd2303024b4b3764659fd61ea3cc15f1c333fd plus this phase's unit-doc edits in the working tree, P5 projection · `runner docs-generate --check` · exit 0 · `3 files checked · 0 missing · 0 stale · 0 orphaned`, `Roadmap: docs/ROADMAP.md — unchanged` · `verdict: PASS`.
- **G7** — 2026-12-12, HEAD d0bd2303024b4b3764659fd61ea3cc15f1c333fd plus this phase's unit-doc edits in the working tree, P5 chokepoint · `runner unit-doc validate 905-pi-host-delta-skill` · exit 0 · `{"ok": true, "violations": []}` — and `runner phase-lint docs/features/905-pi-host-delta-skill/SPEC.md` · exit 0 · `verdict PASS`, every phase `6/6` (the Tasks rewrite this phase landed).
- **G8** — 2026-12-12, HEAD 6aaac8ffbcdbfc20b2e5284fe87bf5d79efece11, P5's final run · `bun scripts/local-gate.mjs --jobs 4` · exit 0 · `local-gate: PASS — 22 step(s) in 499s` (`secret-scan` 0 findings, `version-parity-content`, `unit-lineage`, `docs-generated-projection`, `skill-context-budgets`, `root-suite` 207s, `crate-suite-bun` 97s, `crate-suite-node` 152s, `pi-compat-guard` 27s, `pi-node-compat` 33s).

- **E7** — 2026-12-12, HEAD 73e8e341d (`main` moved the in-tree provider pin to `1.9.2` through #875's merge after E4), `bun run --cwd packages/pi-nan-agentic-workflow check:model-facts` · exit 0 · `derive-model-facts: immaterial — src/model-capabilities.generated.ts matches @gtrabanco/pi-nan-provider@1.9.2` — E4's verdict holds against the newer pin: no catalog rate moved, so no row of the delta table changes.

- **E8** — 2026-12-12, PR #939 opened against `main` (9 commits, `MERGEABLE`, no remote checks — the remote gate is manual-only and the full gate ran locally; the pushes re-ran the gate's offline subset, the docs-only pushes answering the `empty` impact verdict with 15 steps in 4s — the PR link lives in §References: the settle check reads Log/Next/Evidence, and an in-progress doc may not carry its own PR URL there).
- **E9** — 2026-12-12, correction batch 1 on the external-verify receipt (NEEDS-DECISION, 1 blocker + 3 advisories), every validator foreground-run:
  `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261211.1 roadmap-settle` · exit with `verdict: PASS` · `violations: 0` (B1 folded: the PR link left Log/Next for §References — fixture-validated in scratch before the real bytes moved; PE-006)
  `rg -n "^- questions: none" docs/pre-spec/2026-12-12-905-pi-host-delta-skill.md` · exit 0 (A1 folded: the P1 validator cell re-pinned to the list form the file carries — D4's precedent)
  `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261211.1 test-impact --base origin/main` · `verdict: targeted`, `executable: 1` (A2 folded: the Applicable-tests sentence now records the machine's actual answer and the six named suites, all green)
  `gh pr view 939 --json commits --jq '.commits|length'` · `9` (A3 folded: E8's count corrected)
  `bun test scripts/roadmap-settle.test.mjs` · `13 pass / 0 fail` — the red live-tree case this batch opened is green again
  OB6–OB8 flipped `verified` on these runs; no new suite was invented (the batch changes prose only).
- **G9** — 2026-12-12, correction batch 1's close: `bun scripts/local-gate.mjs --jobs 4` · exit 0 · `local-gate: PASS — 22 step(s) in 538s` at the batch's first cut 3e60eb8dc, then the decisive validators re-run at the batch's final tree (the commit this line lands in; the first cut was amended in place — never pushed, identical tree content — to fold the log lines into the same commit): `roadmap-settle` PASS/0, the live-tree suite `13 pass / 0 fail`, `unit-doc validate` ok — the full gate G1/G8 claimed is green again, root-suite included (the blocker's own reproducer).
- **D5** — 2026-12-12, correction batch 2 opened on the owner's "Apply to this repository: issue #905" and the issue's own 2026-12-12 redefinition (In scope 2, 3, 7), which the delivered unit had excluded as non-goals. The batch splits the fleet work exactly as the owner's recorded decision 5 did (session 2026-12-12T04:59:12Z): **binary route/hold verdicts here, the benchmark-driven ladder redesign in #942** (`PROFILE_LADDERS` keeps its bytes). The recomputed risk tier for the batch's planned set is `standard`/`executable-content` (the earlier `passive` verdict covered the prose-only set).

### The fleet re-cut verdicts (correction batch 2)

One verdict per new catalog model (pi-nan-provider 1.9.3–1.10.0, facts and
rates read first-hand from the published tarball, PE-009). **Route** = the
model enters the preset's recorded fleet (`NAN_MODELS` + the tariff snapshot +
the capability record + the README tables) and so becomes available to a
ladder; **hold** = catalog-only, with the reason. No ladder byte moves: the
rung each routed model earns is #942's answer (PE-013), which is how
`qwen3.8-max` and `qwen4-max` already sit in the fleet.

| Model | Context | Tools (provider fact) | Cache | Credits per 1M in/cached/out | Verdict | Reason |
|---|---|---|---|---|---|---|
| `glm5.4` | 1,048,576 | OpenAI `tools` | automatic | 70 / 13 / 220 | **route** | GLM 5.3's successor with the executor harness and a 1M+ window, so it is a legitimate candidate for the coding rows; its cached read is 12.4× `glm5.3`'s (13 vs 1.05) at this workflow's ~96% hit rate, which is exactly the trade-off the ladder re-cut must weigh — fleet member now, rung at #942 |
| `claude-haiku-5-5` | 1,000,000 | OpenAI `tools` | opt-in | 5 / 0.5 / 25 (cache write 6.25) | **route** | the cheapest paid input in the fleet and a flash-class output rate with a 1M window; `opt-in` caching bills the input rate on the executor path (no cache key), so its record posture is `flat` — a measured fact the ladder decision reads, not a disqualifier |
| `claude-sonnet-5-5` | 1,000,000 | OpenAI `tools` | opt-in | 100 / 5 / 500 (cache write 125) | **route** | an agent/coding frontier model with the executor harness; `flat` posture on this path; fleet member, rung at #942 |
| `claude-opus-5-5` | 1,000,000 | OpenAI `tools` | opt-in | 200 / 10 / 1,000 (cache write 250) | **route** | the documented fleet's most capable (and most expensive) reasoning option; the harness fits, the cost is #942's to weigh |
| `gpt-6.1-sol` | 1,050,000 | `responses-only` | automatic | 100 / 5 / 500 | **hold** | pi speaks only `/v1/chat/completions`, where this model answers 400 to client function tools — no workflow row can run without tools, and the generator's protocol union has no harness value for it (PE-010) |
| `gpt-6.1-terra` | 1,050,000 | `openai-tools-reasoning-only` | automatic | 50 / 2.5 / 250 | **hold** | function tools on `/v1/chat/completions` require `reasoning_effort: none`, and the preset's rows set a thinking level per row; a protocol the generator cannot map (`openai-tools-reasoning-only`) would be a guessed harness, so it stays catalog-only |
| `gpt-6-astra` | 1,050,000 | `responses-only` | automatic | 500 / 50 / 2,500 | **hold** | same `/v1/responses`-only restriction as `gpt-6.1-sol`, at the fleet's highest rate — no tool path in pi, so no workflow row |

Result: the fleet grows 14 → 18 chat models, four of them new fleet members
without a rung, three held catalog-only. The capability record therefore
re-derives **materially** (four new rows) and its provenance pin moves `1.8.3`
→ `1.10.0` — the release that first asserted the new rows (PE-012), stated in
the changeset rather than assumed.

### The post-bump re-scan (correction batch 2)

One verdict per package, and the MCP-dependency check answered explicitly
(S4). No code changes outside the preset package's data.

| Package | Candidate (provider side, 1.9.3–1.10.0) | Verdict |
|---|---|---|
| `pi-nan-agentic-workflow` | the seven new catalog models + their rates | adopted into the fleet as above (four routed, three held) |
| `pi-nan-agentic-workflow` | the provider's native media tools (`nan_tts`/`nan_stt`/`nan_embed`/`nan_rerank`/`nan_voices`) | no change: they are conversation tools registered by the provider; the preset's `embed-profile` is the doc-index write path (a runner-process consumer with its own pacing/budget), and the preset registers no tools by design |
| `pi-nan-agentic-workflow` | the provider's typed media API (`nanEmbedRaw`/`nanRerankRaw`) | routed to issue #941 (the crate's write path), never a preset byte |
| `pi-agentic-workflow` | host-side gains in the range (`outputSchema` on `getAllTools`, `searchTools` ranking, codemode prompt shrink) | no code: already recorded as no-code wins in the unit's delta table; nothing new in 1.9.3–1.10.0 reaches this package |
| `pi-agentic-workflow` | MCP-dependency check (the provider retired its media MCP bridge in 1.9.2) | clean: `rg -n 'nan-mcp-server' packages/` answers no hit, so nothing was ever depended on here; the only MCP surfaces are Engram's session-scoped fallback registration and the optional Serena opt-in, neither removable by this delta |
| both | the provider's workarounds/transport fixes | unchanged ownership: they answer NaN-gateway behavior, not pi — re-verified, never deleted from here |

- **E10** — 2026-12-12, the provider pin (batch 2, P7): `rg -c '"@gtrabanco/pi-nan-provider": "1.10.0"' packages/pi-nan-agentic-workflow/package.json` → `1`; `rg -c '@gtrabanco/pi-nan-provider@1.10.0' bun.lock` → `1`; `bun install --frozen-lockfile` → exit 0, `Checked 177 installs across 193 packages (no changes)`; the installed manifest reads `"version": "1.10.0"`.
- **E11** — 2026-12-12, the re-derive verdict, stated twice (P7/P8): with the 14-model fleet at the new pin, `bun run --cwd packages/pi-nan-agentic-workflow check:model-facts` → exit 0, `immaterial — src/model-capabilities.generated.ts matches @gtrabanco/pi-nan-provider@1.10.0` (nothing recorded moved, so the pin stayed `1.8.3`); after the re-cut, `bun run derive:model-facts` → `wrote src/model-capabilities.generated.ts (18 rows, material, pin 1.10.0)` and `check:model-facts` → exit 0, `identical — … matches @gtrabanco/pi-nan-provider@1.10.0`. The materiality verdict precedes its cause, as the rule requires.
- **E12** — 2026-12-12, the re-scan (P7, S4): `rg -n 'nan-mcp-server' packages/ --glob '!node_modules'` → exit 1, 0 hits (nothing to retire here); `rg -n 'nan_embed|nan_rerank|nan-mcp-server' packages/pi-nan-agentic-workflow/src` → 0 hits (the preset registers no provider tools); the per-package verdicts are the table above.
- **E13** — 2026-12-12, the package's own gate at the head: `bun run --cwd packages/pi-nan-agentic-workflow test` → exit 0, `tsc` clean, `115 pass / 0 fail` across 9 suites, `derive-model-facts: identical — … matches @gtrabanco/pi-nan-provider@1.10.0`.
- **E14** — 2026-12-12, the machine's impact verdict over the branch range: `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261211.1 test-impact --base origin/main` → `targeted`, 17 executable paths / 1 symbol / 22 suites from path; the touched suites are the package's four data pins plus the root suites that read them.
- **P7** — 2026-12-12, the provider half landed (commit f2d6fc150): pin, lock, `check:model-facts` verdict, both re-scan verdicts · commits the batch.
- **P8** — 2026-12-12, the fleet re-cut landed (same commit): `NAN_MODELS` + the snapshot + the record + the README tables + the skill's verdict rule · the four data-pin suites green.
- **G10** — 2026-12-12, HEAD f2d6fc150 (clean tree), batch 2's full gate · `bun scripts/local-gate.mjs --jobs 4` → exit 0 · `local-gate: PASS — 22 step(s) in 675s`; the steps this batch's surfaces ride all green (`version-parity-content`, `docs-generated-projection`, `unit-lineage`, `skill-context-budgets`, `secret-scan`, `root-suite`, `crate-suite-bun`, `crate-suite-node`, `pi-compat-guard`, `pi-node-compat` 1,305 pass / 0 fail).
- **D6** — 2026-12-12, disclosed and repaired: the batch's first `docs-generate` run used the **published canary** (`5.1.0-canary.20261211.1`), whose emitter predates this branch's NN-ambiguity fix, so it rewrote row 905's summary with `905b`'s frontmatter text (the exact defect `c0a1db29a` repaired). The branch's own build discloses `NN 905 is ambiguous` and leaves the row verbatim — which also means `docs-generate --check` cannot detect that class, so it passed over the corrupted cell. Repaired through the writer the index owns (`ceremony roadmap row-upsert`, the branch build) with this unit's own summary, and the frontmatter `roadmap_summary` now carries the same words the row does. Recorded, never hidden: a stale pin wrote to a live tree, and the write was reverted through the surface that owns the row.
- **G11** — 2026-12-12, the decisive prose-reading validators re-run at the batch's final tree (this evidence commit): `docs-generate --check` → `3 files checked · 0 missing · 0 stale`, `Roadmap: docs/ROADMAP.md — unchanged`, `verdict: PASS`; `roadmap-settle` through the **branch's own build** (`bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle`) → `355 unit docs checked`, `verdict: PASS`, `violations: 0`, and `bun test scripts/roadmap-settle.test.mjs` → `14 pass / 0 fail`; `unit-doc 905-pi-host-delta-skill validate` → `{"ok": true, "violations": []}`; `phase-lint` → `verdict PASS` (P1–P8, 6/6 each). The **published canary** (5.1.0-canary.20261211.1) answers `slug-mismatch` on the annex dir `905b-…`: its `roadmap-settle` predates this branch's annex skip (9ca272ffe), so that verdict names a stale build, not this tree — the branch's build and the live-tree suite are the authoritative read (the same "a pin may not carry it yet" case the local arm states).


## Next

The owner's verdict on PR #939 as the external verifier (local-minimal arm §Process 8): the diff, the obligation ledger (`14 rows × verified`) and G1–G11. The roadmap row stays `in-progress` until the merge settles it, and the PR closes #905 on merge (the PR link lives in §References).

## References

- Issue [#905](https://github.com/gtrabanco/agentic-workflow/issues/905) — the delta this unit closes (the PR closes it via `Closes #905`).
- Precedents: [fix 694](../../docs/fix/694-pi-delta-migration/SPEC.md), [fix 800](../../docs/fix/800-pi-1.8.0-delta-method/SPEC.md).
- Method owner: [docs/workflow/PI_DELTA.md](../../docs/workflow/PI_DELTA.md).
- Handoff PR #939: [PR #939](https://github.com/gtrabanco/agentic-workflow/pull/939) — the delivery PR this unit's verdict reads; the link sits here (References prose), not in Log/Next, until the merge settles the row.

## Post-script — the pi-nan-provider 1.10.0 pass (owner addendum, 2026-12-12)

The owner applied pi-nan-provider's own 1.10.0 in parallel (branch
`feat/105-pi-sdk-1-10-0`, package `1.10.0`, awaiting his review) and asked this
unit to annotate anything there worth reporting to #905. Reviewed first-hand
(E6): the branch's own records are its `CHANGELOG.md` 1.10.0 entry, its
`AGENTS.md` dated compat bullet, its unit doc
(`docs/features/105-pi-sdk-1-10-0-reverify-skill/`) and the new repo-local
skill `.pi/skills/pi-sdk-reverify/` (with `references/CONSUMED_SURFACE.md`).
Gate re-run here: `bun test` 1020 pass / 0 fail, `bun run typecheck` clean.

What that pass feeds #905:

1. **`label`/`rank` adoption stays open in the provider, with a named use.** Its
   capability sweep calls pi 1.9.0's `rank`/`label` "still unadopted" and names
   the natural use: labelling the uncatalogued live placeholders
   `mergeLiveWithGenerated` emits (bare id, `reasoning: false`, zero cost) and
   ranking catalogued models above them. That is the improvement candidate this
   unit routes to the provider package's own issue list.
2. **Two observe-first candidates** for the provider's review: the 1.10.0
   cache-miss-notice fix (NaN serves mismatched IDs) and
   `samplingParamsByThinkingLevel` (per-level sampling could ride the live row
   `deriveThinkingLevelMap` already reads). Neither is implementable from this
   repository — the facts live there.
3. **No action here:** the provider's `pi-sdk-reverify` skill and this unit's
   `pi-host-delta` skill are the same pattern landed on each side of the
   dependency edge; neither owns the other, and the provider's tarball-diff
   receipt (all consumed pi-ai files byte-identical) is why its 1.10.0 needed
   no `src/` change beyond its own #105 byte-metric fix.
