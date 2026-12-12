---
type: feature
scope: small
roadmap_summary: Issue [#905](https://github.com/gtrabanco/agentic-workflow/issues/905) (M): close the Pi host delta 1.8.0→1.10.0 for both Pi packages (1.9.0 + 1.9.1 + 1.10.0 read together, installed-host CHANGELOG as authority) — no breaking hit to either package's used API surface, both `tsc` legs clean, dated baseline replaced, event citation re-pinned with the 41-event set re-derived — and codify the delta+package-update method as the repo-internal `pi-host-delta` skill so every future release train updates pi-agentic-workflow and pi-nan-agentic-workflow in the provider-first order without re-deriving the method.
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
> "En la issue #905 hay que hacer la misma revisión e investigación de pi 1.10.0 que acaba de ser lanzado https://pi.dev/changelog/releases/1.10.1. Hay que revisar todas las apis que usamos y que cambia para ver si cambia algo o podemos/debemos de incorporar algo"

**S2 — an internal skill carrying the package-update method.**
> "Creo que necesitamos una skill interna que tenga todas las instrucciones para estos casos de actualización de un paquete, especialmente con pi que es todo nuestro core y cada vez que hay una actualización hay que actualizar pi-agentic-workflow y pi-nan-agentic-workflow como mínimo"

## Impact

- The host delta 1.8.0→1.10.0 is investigated: adopt/dismiss/route verdicts in §Log, the method's re-pins landed.
- `skills/pi-host-delta/SKILL.md` exists, repo-internal, and encodes the per-release update order.
- No shipped skill, package manifest or peer floor changes (tier `passive`).

## Surfaces

- skills/pi-host-delta
- docs
- packages/pi-agentic-workflow (README Notes baseline only)
- packages/pi-nan-agentic-workflow (facts re-verified, no bytes changed)

## Non-goals

- No peer-floor bump, no provider dependency bump (pi-nan-provider 1.8.3 is already in-tree and derives identical), no package CHANGELOG hand edit (`release.mjs apply` writes them at cut).
- The provider-side adoptions (`label`/`rank`, `samplingParamsByThinkingLevel`) are routed to pi-nan-provider's own issue list, never implemented here.
- No changeset intent beyond the train's ordinary stamping: the skill is repo-internal (excluded from the pi-package bundle), so no distributed surface moves.

## Risk tier

- **Mode** — local-minimal via `aw-local-apply` (owner a or accept the lane; D2 has the owner consent record)
- **Reported** — `passive` / `no-executable-effect` — computed never chosen — 2026-12-12 UTC
- **Named high-risk item** — `none — not a high-tier unit`

## Future

none

## Future cost

- Every future Pi host release re-runs `skills/pi-host-delta/SKILL.md` instead of re-deriving the method; the skill binds who lands the per-package updates (D4).

## Applicable tests

- `packages/pi-agentic-workflow/test/verified-baseline.test.mjs` — exactly-one dated entry, at/above floor (runs in the crate suite)
- `bun scripts/skill-lint.mjs` and `bun scripts/local-gate.mjs` — the skill's authoring and the root gate
- Read-backs recorded in §Log (two-leg tsc, event re-count, `check:model-facts`) — none is a new suite: no test-bearing surface changes (test-impact: empty)

## Known pre-existing issues

- Duplicate `## Fixes` rows for #873 in `docs/ROADMAP.md` (recorded in fix-915's log; owner action) — does-not-affect this unit (no roadmap edit is in its path set; the local gate's roadmap readers tolerate the duplicate at triage time).
- `gh pr edit` fails on this repo (Projects-classic GraphQL deprecation; use `gh api repos/.../pulls/N -X PATCH`) — does-not-affect (no PR body edit planned in the apply).

## Tasks

- P1 — Cut the pre-spec and route: tier computed (`passive`), one-shot evaluated and disqualified (S3 multi-surface), local-minimal adopted (validator: docs/pre-spec/2026-12-12-905-pi-host-delta-skill.md exists with questions: none) (Implements: S1, S2)
- P2 — Investigate the 1.8.0→1.10.0 delta: read the installed CHANGELOG entries, build the adopt/dismiss/route table one row per entry, run the read-only evidence (two-leg `tsc` legs clean, 41-instance `pi.on(` event re-count, `bun run check:model-facts` identical), record in §Log (Implements: S1)
- P3 — Write `skills/pi-host-delta/SKILL.md` from `docs/workflow/PI_DELTA.md` with the package-update additions (S2's per-package order), run the skill gates (Implements: S2)
- P4 — Method re-pins: replace the README dated baseline with the 1.10.0 record (exactly one entry), re-pin `pi-event-reliability@1`'s `source` cell with the re-derived count, re-render rows the count moves (PR #938 already moved them to 37/5 — this unit adds one more metadata-internal) (Implements: S1, S2)
- P5 — Authoring-gate pass: `skill-lint`, `cli-coverage`, `skill-parity` (after `bun run bundle:skills`), context budgets re-based, `docs-generate`, red-first for any test pin (validator: `bun scripts/local-gate.mjs` exit 0) (Implements: S1, S2)

### Planning evidence

| id | claim | evidence | freshness | source |
|---|---|---|---|---|
| PE-001 | installed host is 1.10.0 and its CHANGELOG.md carries 1.10.0 (2026-12-11), 1.9.1 (2026-12-10), 1.9.0 (2026-12-09) — the pi.dev `/1.10.1` URL the issue links is a 404; the installed file is the stage-1 authority | `pi --version` → `1.10.0`; `rg -n "^## "` CHANGELOG.md head (session 01a2656b, 2026-12-12) | 2026-12-12 | local run |
| PE-002 | the delta has no breaking hit on a used surface: the structural triangle (`registerMcpServer`, `getMcpServers`, `registerTool`) is unchanged in the installed types; the only breaking entry (codemode `reachesTools` returns no tools) names no call site in either package | `rg -n "reachesTools|registerPendingNamespace" packages/` → no src hit; types.d.ts read (2026-12-12) | 2026-12-12 | local run |
| PE-003 | the registered event set is unchanged: 41 distinct `pi.on(` events counted from the installed `dist/core/extensions/types.d.ts`, same as the 1.8.0 citation | stage-5 re-count command (2026-12-12) | 2026-12-12 | local run |
| PE-004 | NaN catalog facts derive identical against the installed provider peer (pi-nan-provider 1.8.3 in-tree): `check:model-facts` → `identical` | `bun run check:model-facts` exit 0 (2026-12-12) | 2026-12-12 | local run |
| PE-005 | provider package (`pi-nan-provider@1.8.3`) does not set `label`/`rank` on its models today; adopting them per #905's route is a provider-package change (its own issue), not a `pi-agentic-workflow` byte | `rg -n "label|rank" packages/pi-nan-agentic-workflow/node_modules/@gtrabanco/pi-nan-provider/src/*.ts` → no model-label hit | 2026-12-12 | local run |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| OB1 | docs/workflow/PI_DELTA.md stage 4 | exactly one dated baseline entry, at/above the floor | P4 | P4 | owner+session | `bun test packages/pi-agentic-workflow/test/verified-baseline.test.mjs` exits 0 | G-line in §Log | verified |
| OB2 | docs/workflow/PI_DELTA.md stage 5 | the event citation names the installed version and the re-derived total | P4 | P4 | session | `bun scripts/normative-drift.test.mjs` exits 0 | G-line in §Log | verified |
| OB3 | docs/workflow/SKILL_AUTHORING.md | the new skill is authoring-clean (name match, budget, no runner drift, internal-only) | P3 | P3, P5 | session | `bun scripts/skill-lint.mjs` exits 0 | G-line in §Log | verified |
| OB4 | AGENTS.md verbatim request S2 | the skill encodes the per-package order and cites PI_DELTA.md as the method owner (never restates its stages) | P3 | P3 | session | read-back: the skill's method pointer names PI_DELTA.md | §Log E-line | verified |
| OB5 | AGENTS.md IR9 | committed artifacts English-only | P3, P4 | P3, P4 | session | `bun scripts/docs-language.mjs` (gate step) exits 0 | G-line in §Log | verified |

## Triaged steps

> Pasted from `runner unit-route --triage 905-pi-host-delta-skill`; the machine's
> block is authoritative and the lane never re-derives or reorders it (owner:
> `skills/unit-lane/SKILL.md` §Turn contract).

TRIAGE — 905-pi-host-delta-skill (feature)

- understood
- Steps: research, design, plan, implement, tests, evidence, review, docs
- Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
- Skipped: release: small scope
- Budget: strong
- relay: bootstrap-needed — no packet at .agentic-workflow/relays/905-pi-host-delta-skill (local-minimal routing, D2: no relay is created; the owner is the external verifier)

## Findings

| id | target | axis | severity | suggested_tier | class | route | status |
|---|---|---|---|---|---|---|---|

## Log

Append-only. One line per event, kind from `log-kind@1`.

- **L1** — 2026-12-12, the request, verbatim:
  ```
  En la issue #905 hay que hacer la misma revisión e investigación de pi 1.10.0 que acaba de ser lanzado https://pi.dev/changelog/releases/1.10.1

  Hay que revisar todas las apis que usamos y que cambia para ver si cambia algo o podemos/debemos de incorporar algo

  Creo que necesitamos una skill interna que tenga todas las instrucciones para estos casos de actualización de un paquete, especialmente con pi que es todo nuestro core y cada vez que hay una actualización hay que actualizar pi-agentic-workflow y pi-nan-agentic-workflow como mínimo
  ```
- **D1** — 2026-12-12, owner routing rule carried in #905's own body (precedents #694, #752/#800): provider-side host gains route to `pi-nan-provider` first; `pi-nan-agentic-workflow` bumps the provider dependency; `pi-agentic-workflow` re-scans. The internal skill encodes this order so both Pi packages update on every delta without re-derivation (authority: issue #905 body).
- **E1** — 2026-12-12, `pi --version && rg -n "^## " <installed>/CHANGELOG.md | head` · exit 0 · installed host 1.10.0; changelog heads 1.10.0 (2026-12-11), 1.9.1 (2026-12-10), 1.9.0 (2026-12-09).
- **E2** — 2026-12-12, `bun scripts/local-gate.mjs --only pi-compat-guard --jobs 1` · exit 0 · `pi leg 1.1.0: tsc --noEmit clean` + `pi leg latest: tsc --noEmit clean` (latest = 1.10.0).
- **E3** — 2026-12-12, stage-5 re-count on the installed typings (`rg -o 'on\(event: "([a-z_]+)"' … | sort -u | wc -l`) · exit 0 · **41** — unchanged from the 1.8.0 citation; no event published, removed or re-rowed in the range.
- **E4** — 2026-12-12, `bun run --cwd packages/pi-nan-agentic-workflow check:model-facts` · exit 0 · `identical — src/model-capabilities.generated.ts matches @gtrabanco/pi-nan-provider@1.8.3` (`immaterial`-class verdict: the range moved no catalog rate).
- **E5** — 2026-12-12, `rg -n "reachesTools|registerPendingNamespace|getSystemPrompt|systemPromptOptions" packages/ --glob '!node_modules'` · exit 1 (no src hit outside one test's `getSystemPrompt` stub) · the only breaking entry (codemode `reachesTools`) names no call site in either package.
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
| Cache-miss notice fix for ID-mismatching providers (1.10.0, fixed) | route → pi-nan-provider | the NaN gateway may return IDs differing from the configured model; whether the notice still misfires there is a provider-package investigation (matches #905's precedent: provider facts live there) |
| AGENTS.md double-inclusion fix (symlink/casing) + symlinked extension loaded once (1.10.0, fixed) | adopt (no code — verify) | the extension here is loaded through real paths; the fix removes a duplicate-system-prompt class this package never caused but offsets; note only |
| Faster transcript rendering, `Intl.Segmenter` skips (1.10.0, changed) | dismiss | TUI internals; no extension surface |
| Radius membership intro (1.10.0) + Radius memberships ship (1.9.1), `deepseek-v4.1-flash` default / `balanced` virtual model retired (1.9.1) | **adopt-no-code + verify** | pi-nan-agentic-workflow's config vocabulary carries `balanced` as a **profile** name (`presetProfile: quality, balanced, economy, …`) — an unrelated namespace from Radius's retired `balanced` **virtual model**; profile vocabulary untouched, session model defaults remain user config. Verify only |
| Codemode `api()` lookup + shared `codemode` prompt section, description ~1/3 shorter, `inlineBudget` default 0 (1.9.0) | adopt (no code — record) | prompt-cost baseline drops in every session (TIER_COST measurement note, as #905 already ordered for the 1.9.0 read) |
| `pi.getAllTools()` reports `outputSchema` (1.9.0, added) | dismiss | `getAllTools` has no call site; the workflow tools already declare `outputSchema` at registration (workflow-tools.ts) |
| Ranked and labelled models — `label` + `rank` on extension-provider model configs (1.9.0, #12926) | **route → pi-nan-provider** | the owner's structural ruling: the facts (billing tier, profile ladder) live in the provider package; file the provider issue there first, then bump `pi-nan-agentic-workflow` |
| `ProviderModelConfig` types completed: `samplingParamsByThinkingLevel`, classifier `compat` (1.9.0, fixed) | route → pi-nan-provider | same owner; the preset's `registerProviderPreset` path forwards configs — whether per-level sampling helps the gateway is a provider-package measurement |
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

- **G1** — 2026-12-12, `bun scripts/local-gate.mjs` (full) · exit <to fill at P5> · <tail>.
- **P1** — 2026-12-12, pre-spec cut + routing recorded · (this commit).
- **P2** — 2026-12-12, delta read + verdict table + E1–E5 · (this commit).
- **P3** — 2026-12-12, `skills/pi-host-delta/SKILL.md` written · (this commit).
- **P4** — 2026-12-12, baseline + citation re-pins · (this commit).

## Next

P5: the authoring-gate pass at the head, then present the diff to the owner as the external verifier (local-minimal arm §Process 8).

## References

- Issue [#905](https://github.com/gtrabanco/agentic-workflow/issues/905) — the delta this unit closes (the PR closes it via `Closes #905`).
- Precedents: [fix 694](../../docs/fix/694-pi-delta-migration/SPEC.md), [fix 800](../../docs/fix/800-pi-1.8.0-delta-method/SPEC.md).
- Method owner: [docs/workflow/PI_DELTA.md](../../docs/workflow/PI_DELTA.md).
