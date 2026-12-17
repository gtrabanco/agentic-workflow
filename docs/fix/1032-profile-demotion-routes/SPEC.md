---
type: fix
scope: small
ac-hash: 22b05832964f7cb1df402492104b8c6c4116570cecb510c6101313d4e830656e
roadmap_summary: explicit per-command/profile routes always stay probed and win over a profile demotion; demotion is visible, clearable and optionally memory-only, and persists only when enabled.
---

# fix/1032-profile-demotion-routes

> One-line: an explicit user route (`commands.<name>.model` or a user profile route)
> is always probed and wins over an active flow demotion, while inherited/preset
> routes keep the demotion order; the demotion is visible and clearable in the
> settings console and can stay in memory with `profileFallback.persist: false`.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"deepseek-v4-flash"},"reasoning_effort":"medium"}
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

`#1032` — tracked issue in the project's forge (bug, train 5.1.0, sub-issue of
`#1024`). The PR closes it via `Closes #1032`. Applied through the owner's local
inline workflow (`/aw-apply`): the planning ledgers are frozen in this folder at
cut, no `review-change`/`audit-pr`/fold cycle runs on this change, and the
deterministic gates are the verification (`## Log` L1).

## Specs

**S1 — explicit user routes always probe and beat a profile demotion.**
> Una ruta **declarada explícitamente** (`commands.<name>.model` presente en cualquier scope, o la ruta de un perfil en el que el usuario declaró la clave) se probea **siempre** y gana sobre la democión. La democión solo debe reordenar rutas *heredadas* (el `default` de un perfil, perfiles preset-contribuidos).

**S2 — an explicit per-command route resolves when the rest of the chain is demoted.**
> - AC: con una ruta explícita por comando y una democión activa del resto de la cadena, el comando resolvia sobre la ruta explícitaprobeada y usable; la democión solo degrada candidatos sin ruta explícita.

**S3 — a failed explicit route falls back and demotes as today, without thrashing.**
> - AC: si la ruta explícita del usuario es la que falló su probe, la democión se comporta como hoy (sin thrashing) — la regla nueva solo protege rutas no-fallidas.

**S4 — the recorded demotion is visible and manageable in the settings console, with an in-memory persistence opt-out.**
> - La democión registrada debe ser **visible** en la consola de settings (QUÉ perfil, CUÁNDO expira) y **gestionable** (limpiarla; desactivar su persistencia, p. ej. `"profileFallback": { "persist": false }` → democión solo en memoria).

## Acceptance criteria

1. **S1 — explicit per-command user routes always probe and win over an active demotion, while inherited routes stay demoted.** `bun test packages/pi-agentic-workflow/test/profile-fallback.test.mjs` exits 0 with cases proving a `default` profile `commands.<name>.model` route and a user-defined named profile's `commands.<name>.model` route both win over an active demotion of the rest of the chain, while the existing profile-`default` demotion case stays green and preset-contributed profiles stay demotable.
2. **S2 — an explicit per-command route resolves under an active demotion of the rest of the chain.** `bun test packages/pi-agentic-workflow/test/profile-fallback.test.mjs` exits 0 with the reported `commands["log-session"].model` scenario: an active demotion skips the inherited profiles but the explicit route is probed, chosen, applied, and reported with no `profileSwitched`.
3. **S3 — a failed explicit route falls back without thrashing.** `bun test packages/pi-agentic-workflow/test/profile-fallback.test.mjs` exits 0 with the failed-explicit-route case: the first failure records the fallback demotion and defers once under `restart`; the next dispatch skips the failed explicit route's switch and dispatches on the fallback without looping.
4. **S4 — demotion visibility, management and memory-only persistence.** `bun test packages/pi-agentic-workflow/test/settings-console.test.mjs` exits 0 with the merged-view line naming the demoted profile and its expiry, the clear-demotion menu action offered only when a demotion is active and calling `clearProfileDemotion` with its receipt, and the persistence toggle saving `profileFallback.persist: false`; `bun test packages/pi-agentic-workflow/test/profile-fallback.test.mjs` exits 0 with `persist: false` keeping the demotion in memory only (state store untouched) while still governing the next dispatch and remaining visible; `bun test packages/pi-agentic-workflow/test/model-profiles.test.mjs packages/pi-agentic-workflow/test/config-extension.test.mjs packages/pi-agentic-workflow/test/default-inherit.test.mjs` exits 0 with `persist` accepted and non-boolean rejected, the shipped default `true`, and the committed descriptor byte-equal.

## Impact

- `packages/pi-agentic-workflow/src/routing/dispatch.ts` and `src/config/profiles.ts` — `resolveProfileChain` marks a candidate whose route came from a user-declared `commands.<name>` entry (`explicitModel`); the demotion filter preserves explicitly declared candidates before the demotion boundary, probes them first, and keeps the demotion-order preference baseline when an explicit route fails so no repeated profile switch/restart loop occurs; `persist:false` keeps the demotion in router memory instead of the state store; the router exposes `profileDemotion()` and `clearProfileDemotion()`.
- `packages/pi-agentic-workflow/src/routing/state.ts` — the profile demotion record stays the single persistent key; no schema migration and no other state key is touched.
- `packages/pi-agentic-workflow/src/settings/console.ts` and `src/settings/view.ts` — the merged view reports the active demotion's profile and expiry and the persistence posture; the menu offers clearing an active demotion and toggling persistence in the edited scope.
- `packages/pi-agentic-workflow/src/routing/types.ts`, `src/extension/factory.ts` — `RoutingControls` gains `profileDemotion()` and the factory binds both demotion controls to the router.
- `packages/pi-agentic-workflow/src/config/{types,schema,defaults,merge,extension}.ts` and `agentic-workflow.config.json` — `profileFallback.persist` boolean joins the closed schema, default `true`, per-key merge and published descriptor.
- `packages/pi-agentic-workflow/README.md` — the `profileFallback` documentation gains `persist`, the explicit-route specificity rule and the console visibility/clear action.
- `.changeset/fix-1032-profile-demotion-routes.md` — patch release intent for `@gtrabanco/pi-agentic-workflow`.
- `docs/fix/1032-profile-demotion-routes/SPEC.md` and `docs/ROADMAP.md` — the unit record and its Fixes row through the roadmap writer.
- Consumers: `@gtrabanco/pi-agentic-workflow` router dispatch, the settings console, the conductor loop (`onProfileSwitch: restart`), and every config reader/materializer of the `pi` section.

## Surfaces

- packages/pi-agentic-workflow
- docs
- .changeset

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| router dispatch (`src/routing/dispatch.ts`) | explicit candidates are preserved across the demotion filter and probed first; failed explicit routes keep the demotion baseline; memory-only demotion when `profileFallback.persist` is false | P3 |
| settings console (`/agentic-workflow-settings`) | merged view shows demotion profile + expiry; menu clears the active demotion and toggles persistence into the edited config scope | P3 |
| conductor loop (`advance`) | the one-defer restart contract keeps working when an explicit route fails: the recorded demotion makes the next dispatch proceed instead of looping | P2, P3 |
| unified config (`pi` extension section) | `profileFallback.persist` boolean is validated, defaulted, merged and published in `agentic-workflow.config.json` | P3 |
| package README | documents the explicit-route rule, `persist` and the console controls | P4 |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| `manual:` the charter names no standing quality list; the review answers each row from the request | every surface | recorded |
| error states (`API posture`: fail closed at every machine boundary) | config schema and console actions | unknown `profileFallback` keys and non-boolean `persist` refused with path-addressed issues; a failed state clear/write reports its false receipt and never throws |
| observability (visibility of state decisions) | settings console | the active demotion names its profile and expiry; the persistence posture is rendered in the merged view |
| performance | router hot path | no extra probe on the demotion-free path; an active demotion probes only preserved explicit candidates before the demotion chain |
| i18n-and-copy | all | `n/a` — every committed artifact is English (`IR9`) |

## Retirements

Strictly additive — no profile, config key, console action or state key is
retired. The former behavior of dropping a whole profile (including explicit
per-command routes) during a demotion window is replaced by candidate-level
filtering, and the state file still carries the same `profileDemotion` key.

## Non-goals

- **Not the issue's stated 5.1.0 alternative** (`Alternativa válida para 5.1.0: reduce la persistencia sin eliminarla — expiración por defecto mucho más corta (p. ej. retryAfterSeconds ≥ 300) cuando exista alguna ruta explícita del usuario sobre la que caer, ya cubierta por el defecto 1.`): the primary governance bullet ships instead — the demotion is visible, clearable, and can be made memory-only with `profileFallback.persist: false`, so the default `retryAfterSeconds: 86400` stays unchanged for existing users.
- **Not the `#388` surface-complement default flip** (`Complemento de superficie (#388): un preset de terceros no debería engancharse a la cadena de routing por defecto sin opt-in explícito (recommendedModels por defecto a false o equivalente por preset). Hoy es opt-out silencioso y el usuario descubre el efecto por el modelo que se le cambia.`): changing `recommendedModels`' published default would invert feature 63's acceptance criterion and is outside this issue's declared scope; the explicit-route specificity fix and the persistence governance remove the silent override this issue reports.
- Not a change to Relay transport or the conductor's tier resolution (declared out of scope by the issue).
- Not a migration or cleanup of demotion state written by earlier versions beyond the existing expiry/clear rules.
- Not a self-review: no `review-change`/`audit-pr`/fold cycle runs on this change.

## Risk tier

Computed, never chosen —
`bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony tier classify --paths packages/pi-agentic-workflow/src/routing/dispatch.ts,packages/pi-agentic-workflow/src/routing/state.ts,packages/pi-agentic-workflow/src/routing/types.ts,packages/pi-agentic-workflow/src/settings/console.ts,packages/pi-agentic-workflow/src/settings/view.ts,packages/pi-agentic-workflow/src/config/types.ts,packages/pi-agentic-workflow/src/config/schema.ts,packages/pi-agentic-workflow/src/config/defaults.ts,packages/pi-agentic-workflow/src/config/merge.ts,packages/pi-agentic-workflow/src/config/extension.ts,packages/pi-agentic-workflow/agentic-workflow.config.json,packages/pi-agentic-workflow/src/extension/factory.ts,packages/pi-agentic-workflow/test/profile-fallback.test.mjs,packages/pi-agentic-workflow/test/settings-console.test.mjs,packages/pi-agentic-workflow/test/model-profiles.test.mjs,packages/pi-agentic-workflow/test/default-inherit.test.mjs,packages/pi-agentic-workflow/README.md,.changeset/fix-1032-profile-demotion-routes.md,docs/fix/1032-profile-demotion-routes/SPEC.md,docs/ROADMAP.md`
returned, verbatim:

```text
{
  "contract": "risk-tier-verdict@1",
  "tier": "standard",
  "reason": "16 path(s) carry executable content: packages/pi-agentic-workflow/agentic-workflow.config.json, packages/pi-agentic-workflow/src/config/defaults.ts, packages/pi-agentic-workflow/src/config/extension.ts, …",
  "reason_kind": "executable-content",
  "task_size": {
    "understood": true,
    "contained_risk": "contained",
    "resumable_from_diff": true,
    "ceremony": "unit-doc",
    "verification": "gates"
  },
  "signals": []
}
```

- **Tier** — `standard` · **Task Size** — `{understood: true, contained_risk: "contained", resumable_from_diff: true, ceremony: "unit-doc", verification: "gates"}`
- **Named high-risk item** — none — not a high-tier unit.

## Future

none

## Future cost

- A future profile-chain route source must mark whether a candidate's route was
  explicitly declared by the user; `resolveProfileChain`'s `builtIn` + `declared`
  pair is the current discriminator the router reads.
- The state-governance surface stays one key (`profileDemotion`): a later
  durable-routing decision that needs more state must update the settings
  visibility/clear contract with it, never add an opaque silent key.

## Applicable tests

- `bun test packages/pi-agentic-workflow/test/profile-fallback.test.mjs` — explicit-route specificity under demotion, failed-explicit no-thrash restart behavior, `persist: false` memory-only demotion, and `persist` schema cases.
- `bun test packages/pi-agentic-workflow/test/settings-console.test.mjs` — merged-view demotion line (profile + expiry), clear-demotion menu action, persistence toggle save.
- `bun test packages/pi-agentic-workflow/test/model-profiles.test.mjs packages/pi-agentic-workflow/test/config-extension.test.mjs packages/pi-agentic-workflow/test/default-inherit.test.mjs` — `persist` default/merge/schema/descriptor parity.
- `bun run test` in `packages/pi-agentic-workflow` — whole package suite.
- `bun scripts/local-gate.mjs --skip-network --jobs auto` — repository gate.

## Known pre-existing issues

- `profileFallback.retryAfterSeconds` keeps its shipped `86400` default; the
  shorter-expiry alternative named by the issue is **not** applied (recorded in
  `## Non-goals`).
- `recommendedModels` keeps its shipped `true` default; the `#388`
  surface-complement is **not** applied (recorded in `## Non-goals`).

## Tasks

- P1 — Cut this unit doc with embedded planning evidence and obligations, the frozen acceptance criteria and the computed risk tier, and register the `## Fixes` row through the roadmap writer (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/1032-profile-demotion-routes/SPEC.md` prints `verdict PASS` AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 1032-profile-demotion-routes validate` exits 0)
  (Implements: S1, S2, S3, S4)
  - Relevant files: docs/fix/1032-profile-demotion-routes/SPEC.md, docs/ROADMAP.md
- P2 — RED: add the explicit-route, failed-explicit no-thrash, `persist: false`, schema, console-visibility/clear/persistence-toggle cases and the `persist` default expectations; observe them fail on the unchanged implementation (validator: `bun test packages/pi-agentic-workflow/test/profile-fallback.test.mjs packages/pi-agentic-workflow/test/settings-console.test.mjs packages/pi-agentic-workflow/test/model-profiles.test.mjs packages/pi-agentic-workflow/test/default-inherit.test.mjs` exits 1 naming the new behaviors)
  (Implements: S1, S2, S3, S4)
  - Relevant files: packages/pi-agentic-workflow/test/profile-fallback.test.mjs, packages/pi-agentic-workflow/test/settings-console.test.mjs, packages/pi-agentic-workflow/test/model-profiles.test.mjs, packages/pi-agentic-workflow/test/default-inherit.test.mjs
- P3 — Implement explicit-route preservation across the demotion filter, failed-explicit no-thrash preference baseline, memory-only `persist: false` demotion, router demotion visibility/clear methods, console view/menu controls, and the `profileFallback.persist` config key + descriptor (validator: `bun test packages/pi-agentic-workflow/test/profile-fallback.test.mjs packages/pi-agentic-workflow/test/settings-console.test.mjs packages/pi-agentic-workflow/test/model-profiles.test.mjs packages/pi-agentic-workflow/test/config-extension.test.mjs packages/pi-agentic-workflow/test/default-inherit.test.mjs` exits 0)
  (Implements: S1, S2, S3, S4)
  - Relevant files: packages/pi-agentic-workflow/src/routing/dispatch.ts, packages/pi-agentic-workflow/src/config/profiles.ts, packages/pi-agentic-workflow/src/routing/state.ts, packages/pi-agentic-workflow/src/routing/types.ts, packages/pi-agentic-workflow/src/settings/console.ts, packages/pi-agentic-workflow/src/settings/view.ts, packages/pi-agentic-workflow/src/extension/factory.ts, packages/pi-agentic-workflow/src/config/types.ts, packages/pi-agentic-workflow/src/config/schema.ts, packages/pi-agentic-workflow/src/config/defaults.ts, packages/pi-agentic-workflow/src/config/merge.ts, packages/pi-agentic-workflow/src/config/extension.ts, packages/pi-agentic-workflow/agentic-workflow.config.json
- P4 — Documentation and state currency: update the package README, add the changeset and write the session journal fragment through the runner writer (validator: `bun test packages/pi-agentic-workflow/test/config-extension.test.mjs` exits 0 AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs journal aggregate --check` exits 0)
  (Implements: S1, S2, S3, S4)
  - Relevant files: packages/pi-agentic-workflow/README.md, .changeset/fix-1032-profile-demotion-routes.md, .agentic-workflow/journal/
- P5 — Verification: foreground differential probe against the base dispatch behavior, the whole package suite, and the repository gate (validator: `bun run test` in `packages/pi-agentic-workflow` exits 0 AND `bun scripts/local-gate.mjs --skip-network --jobs auto` exits 0)
  (Implements: S1, S2, S3, S4)
  - Relevant files: packages/pi-agentic-workflow/src/routing/dispatch.ts, packages/pi-agentic-workflow/test/profile-fallback.test.mjs, packages/pi-agentic-workflow/test/settings-console.test.mjs

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | repository | `dispatch.ts` filters the whole candidate chain by `order.indexOf(c.profile) >= demotionStart`, so an active demotion drops the `default` profile and its explicit `commands.<name>.model` routes before probing | `packages/pi-agentic-workflow/src/routing/dispatch.ts:281-296` read 2026-12-17 | current | O1, O2 |
| PE-002 | repository | `resolveProfileChain` marks preset-contributed profiles `builtIn: true` and keeps user declarative presence in `declared.model`; an explicit per-command route (`commands.<name>.model`, in `default` or a user profile) is distinguishable from an inherited profile `default` route, while existing feature 63 AC8 demotes profile-default routes | `packages/pi-agentic-workflow/src/config/profiles.ts:111-157`; `packages/pi-agentic-workflow/test/profile-fallback.test.mjs` AC8 case | current | O1, O2 |
| PE-003 | repository | the conductor's `restart` path defers once and stops with `stop-profile-switch-loop` after two consecutive deferrals, so a repeated `profileSwitched` from a failed explicit route would thrash | `packages/pi-agentic-workflow/src/conductor/loop.ts:285-315` | current | O2 |
| PE-004 | repository | `createProfileStateStore` reads/writes only the `profileDemotion` key in the package state file and `RoutingControls` currently exposes only `clearProfileDemotion` with no demotion reader; the merged view renders no demotion line | `packages/pi-agentic-workflow/src/routing/state.ts:131-181`; `packages/pi-agentic-workflow/src/routing/types.ts:166-171`; `packages/pi-agentic-workflow/src/settings/view.ts:1-75` | current | O3, O4 |
| PE-005 | repository | `profileFallback` is a closed schema object (`applyTo`, `resume`, `retryAfterSeconds`, `onCreditLimit`) validated in `schema.ts`, defaulted in `defaults.ts`/`types.ts`, merged per key in `merge.ts`, and published byte-equal in `agentic-workflow.config.json` via `extension.ts` | `packages/pi-agentic-workflow/src/config/schema.ts:208-250`; `src/config/types.ts:246-258`; `src/config/merge.ts:111-123`; `src/config/extension.ts:94-130,256-260`; `test/config-extension.test.mjs` | current | O4 |
| PE-006 | repository | the baseline focused suites are green before the change (profile-fallback + settings-console 80 pass / 0 fail) | `bun test packages/pi-agentic-workflow/test/profile-fallback.test.mjs packages/pi-agentic-workflow/test/settings-console.test.mjs` observed 2026-12-17 | current | O1, O3, O4 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 · S2 · PE-001 · PE-002 | an explicit per-command user route (`commands.<name>.model` in `default` or a user-defined named profile) is always probed even when its profile precedes the demotion boundary and wins when usable; demotion still reorders profile-`default` and preset-contributed routes | P3 | P3 | direct application (this session) | `bun test packages/pi-agentic-workflow/test/profile-fallback.test.mjs` exits 0 with the explicit-default, explicit-profile-command and inherited-demotion cases | the E line naming the GREEN suite and the explicit cases | verified |
| O2 | S3 · PE-003 | when the explicit route's probe fails, the first dispatch records the fallback demotion and defers once under restart, and the next dispatch proceeds on the fallback without a repeated `profileSwitched`/deferral loop | P3 | P3 | direct application (this session) | `bun test packages/pi-agentic-workflow/test/profile-fallback.test.mjs` exits 0 with the failed-explicit restart case | the E line naming the failed-explicit case | verified |
| O3 | S4 · PE-004 | the settings console merged view names the active demotion's profile and expiry, offers clearing it only while active and reports the receipt, and toggles persistence into the edited config scope | P3 | P3 | direct application (this session) | `bun test packages/pi-agentic-workflow/test/settings-console.test.mjs` exits 0 with the demotion-view, clear-offer/clear-call and persistence-toggle cases | the E line naming the console cases | verified |
| O4 | S4 · PE-004 · PE-005 | `profileFallback.persist` is a boolean closed-schema key defaulting to true and merged per key; `persist: false` keeps the demotion in router memory only (state store untouched) while still governing the next dispatch and remaining visible; the committed descriptor stays byte-equal | P3 | P3 | direct application (this session) | `bun test packages/pi-agentic-workflow/test/profile-fallback.test.mjs packages/pi-agentic-workflow/test/model-profiles.test.mjs packages/pi-agentic-workflow/test/config-extension.test.mjs packages/pi-agentic-workflow/test/default-inherit.test.mjs` exits 0 | the E line naming the schema/memory-only/descriptor runs | verified |
| O5 | S1 · S2 · S3 · S4 | the unit record validates, the Fixes row resolves through the roadmap writer, the package README and changeset describe the landed surface, and the journal fragment is written through the runner | P4 | P4 | direct application (this session) | `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 1032-profile-demotion-routes validate` exits 0 AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/1032-profile-demotion-routes/SPEC.md` prints `verdict PASS` AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs journal aggregate --check` exits 0 | the E line naming the validation, phase-lint and journal results | verified |
| O6 | S1 · S2 · S3 · S4 · PE-006 | no existing routing/config/console behavior regresses: the whole `@gtrabanco/pi-agentic-workflow` suite stays green | P5 | P5 | direct application (this session) | `bun run test` in `packages/pi-agentic-workflow` exits 0 | the G line naming the package suite | verified |
| O7 | S1 · S2 · S3 · S4 | the repository's deterministic gate passes with the change applied | P5 | P5 | direct application (this session) | `bun scripts/local-gate.mjs --skip-network --jobs auto` exits 0 | the G line naming the gate command and exit code | verified |

## Triaged steps

> `runner unit-route --triage 1032-profile-demotion-routes` at cut (local inline apply; the relay line is the sensor's standing answer, not this session's route):

```text
TRIAGE — 1032-profile-demotion-routes (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/1032-profile-demotion-routes
relay-seam: ask (relay.seam; absent = relays) — the question stays open
```

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only; kinds are the closed set in `log-kind@1`.

- **L1** — 2026-12-17, the issue, verbatim:
  ~~~~
## Motivo

Un usuario con `qdiv0/unlimited:z.ai/glm-5.3-flash` enrutado **explícitamente** por comando (`pi-agentic-workflow.json` global, clave `commands["log-session"].model`) ve cómo `/log-session` pasa en su lugar a `nan/qwen4-35b-a3b`. La causa combinada son dos defectos de la capa de routing (features 63 y #388) que juntos **anulan la especificidad declarada** durante una ventana de hasta 24 h, en un fichero que el usuario ni ve ni controla.

Comportamiento esperado (regla de especificidad, la previa a feature 63):

> ruta explícita por comando **>** ruta del perfil **>** fallback de cadena; y proyecto (local) **>** global (usuario).

Comportamiento observado (5.1.0-canary, `packages/pi-agentic-workflow/src/routing/dispatch.ts`):

> una democión de perfil grabada en estado **descarta el perfil `default` entero**, incluidas sus rutas por comando explícitas.

## Defecto 1 — La democión de perfil se salta las rutas explícitas por comando

`dispatch.ts` (filtro por `demotionStart`, línea ~286):

```ts
const considered = demotionStart > 0
  ? candidates.filter((c) => order.indexOf(c.profile) >= demotionStart)
  : candidates;
```

Con `profileFallback.applyTo: "flow"` (el **default** de fábrica), un único fallo transitorio del probe (`ctx.find` en el registry o `hasConfiguredAuth`) sobre el modelo preferido graba una democión de 24 h (`profileFallback.retryAfterSeconds: 86400`). Durante esa ventana, desde el *siguiente comando en cualquier sesión*, la cadena arranca en el perfil demotado y **el perfil `default` no se considera en absoluto** — así que las claves `commands.<name>.model` déclaradas ahí no se probean nunca. El router cae al primer candidato del preset (NaN) y cambia el modelo de sesión.

Agravantes:

- La democión **sobrevive a reinicios** (fichero de estado global, no de sesión): un fallo de un momento envenena 24 h.
- No hay recuperación manual visible: la limpieza solo ocurre por expiración o por la consola de settings. El código admite lo contrario en comentario: *"A failed select must not clear the demotion"*, *"demotion is cleared only by expiry"*.
- La notificación de perfil conmutado aparece una vez y es fácil de perder; el usuario no percibe por qué su ruta explícita dejó de mandar.

### Comportamiento propuesto

- Una ruta **declarada explícitamente** (`commands.<name>.model` presente en cualquier scope, o la ruta de un perfil en el que el usuario declaró la clave) se probea **siempre** y gana sobre la democión. La democión solo debe reordenar rutas *heredadas* (el `default` de un perfil, perfiles preset-contribuidos).
- AC: con una ruta explícita por comando y una democión activa del resto de la cadena, el comando resolvia sobre la ruta explícitaprobeada y usable; la democión solo degrada candidatos sin ruta explícita.
- AC: si la ruta explícita del usuario es la que falló su probe, la democión se comporta como hoy (sin thrashing) — la regla nueva solo protege rutas no-fallidas.

## Defecto 2 — Gobernanza del fichero de estado: `profileDemotion` es opaco y persistente

`~/.pi/agent/pi-agentic-workflow-state.json` mezcla estado cosmético volátil (`firstRunHintShownAt`, `serenaReadiness`) con una **decisión de comportamiento persistente** (`profileDemotion`). La separación config/estado en sí es correcta y está bien fundada (*"writing state must not rewrite configuration"*), pero la democión no es cosmética: cambia el routing durante 24 h cruzando sesiones, silenciosamente.

Propuesta:

- La democión registrada debe ser **visible** en la consola de settings (QUÉ perfil, CUÁNDO expira) y **gestionable** (limpiarla; desactivar su persistencia, p. ej. `"profileFallback": { "persist": false }` → democión solo en memoria).
- Alternativa válida para 5.1.0: reduce la persistencia sin eliminarla — expiración por defecto mucho más corta (p. ej. `retryAfterSeconds` ≥ 300) **cuando** exista alguna ruta explícita del usuario sobre la que caer, ya cubierta por el defecto 1.
- Complemento de superficie (#388): un preset de terceros no debería engancharse a la cadena de routing por defecto sin opt-in explícito (`recommendedModels` por defecto a `false` o equivalente por preset). Hoy es opt-out silencioso y el usuario descubre el efecto por el modelo que se le cambia.

## Reproducción

1. Config global (`~/.pi/agent/pi-agentic-workflow.json`): `commands["log-session"].model = "qdiv0/unlimited:z.ai/glm-5.3-flash"`, `onUnavailableRoute: "inherit"` (defaults).
2. Prestable companion NaN instalado, `recommendedModels` ausente (→ true), qdiv0 disponible.
3. Provocar (o restaurar) un `profileDemotion` de `nan.balanced` en `~/.pi/agent/pi-agentic-workflow-state.json` (fecha < 24 h).
4. Ejecutar `/log-session`: el modelo de sesión pasa a `nan/qwen4-35b-a3b` (el rung "mechanical" del recut del preset #1004), la ruta explícita qdiv0 no se probea y no se notifica ningún cambio de config.

Evidencia en la máquina del reporter: state con `"profileDemotion": {"profile": "nan.balanced", "at": "2026-12-17T05:58:40.647Z"}` y la ruta explicíta arriba citada ignorada en varios comandos consecutivos.

## Alcance

- `packages/pi-agentic-workflow/src/routing/dispatch.ts` (filtro de democión + grabación), `src/routing/state.ts` (gobernanza de la clave), `src/settings/console.ts` (visibilidad/gestión).
- Tests en `profile-fallback.test.mjs` y `settings-console.test.mjs` para los AC nuevos; el resto de la suite de routing no cambia.
- No se toca el transport de Relay ni la resolución de tiers del conductor, que ya resuelven referencia concreta fuera de esta ruta.

Parte del tren 5.1.0 — sub-issue de #1024.

<!-- Automated writed using a AI -->
  ~~~~
- **D1** — 2026-12-17, owner routing (`/aw-apply` local inline): one-shot disqualified by the computed `standard` tier and the package/config surface; `local-minimal` applies directly with ledgers frozen and the owner as external verifier.
- **P1** — 2026-12-17, unit doc cut with embedded planning evidence PE-001..PE-006, obligations O1–O7, frozen acceptance criteria and the computed `standard` risk tier; `## Fixes` row registered through the roadmap writer.

- **P2** — 2026-12-17, RED: the explicit-route, failed-explicit restart, memory-only persist, schema/descriptor-default and console-visibility/clear/persistence-toggle cases landed alone · `acad53760`.
- **E1** — 2026-12-17, RED foreground run: `bun test packages/pi-agentic-workflow/test/profile-fallback.test.mjs packages/pi-agentic-workflow/test/settings-console.test.mjs packages/pi-agentic-workflow/test/model-profiles.test.mjs packages/pi-agentic-workflow/test/default-inherit.test.mjs` · exit 1 · 128 pass / 10 fail — the explicit-route, persist/schema, console demotion and default-key cases red while existing routing cases stayed green.
- **P3** — 2026-12-17, implementation landed: `resolveProfileChain` marks user per-command routes `explicitModel`; dispatch preserves explicit routes across the demotion boundary with the demotion baseline preferred on a failed explicit route; `profileFallback.persist` (default `true`) enters schema/default/merge/descriptor; `persist:false` keeps the demotion in router memory; the router exposes demotion visibility/clear; the console view shows profile+expiry and the menu clears/toggles persistence · `c48273bf9`.
- **E2** — 2026-12-17, GREEN foreground run: `bun test packages/pi-agentic-workflow/test/profile-fallback.test.mjs packages/pi-agentic-workflow/test/settings-console.test.mjs packages/pi-agentic-workflow/test/model-profiles.test.mjs packages/pi-agentic-workflow/test/config-extension.test.mjs packages/pi-agentic-workflow/test/default-inherit.test.mjs` · exit 0 · 140 pass / 0 fail (O1–O4).
- **E3** — 2026-12-17, whole-package foreground run: `bun run test` in `packages/pi-agentic-workflow` · exit 0 · 1401 pass / 0 fail across 114 files; `RUNNER-SUBCOMMANDS — pass: 85 names` (O6).
- **E4** — 2026-12-17, base-vs-change differential probe (base `origin/main` extracted under `/tmp/aw1032-base.Rr17jw` and built; probe scripts removed afterwards): inherited-demotion, expired-demotion and command-fallback scenarios were byte-identical between base and change; only `explicitUnderDemotion` changed as requested (`fb/1` → `q/1`); failed-explicit restart was identical (first deferred once, second sent once on `fb/1`, state `fb`).
- **P4** — 2026-12-17, documentation and state currency: `packages/pi-agentic-workflow/README.md` documents explicit-route specificity, `profileFallback.persist`, and the console demotion view/clear/toggle; `.changeset/fix-1032-profile-demotion-routes.md` carries the patch intent; the narrative journal fragment wrote through `runner journal write` · `1d9724d38`.
- **E5** — 2026-12-17, documentation/unit foreground validators: `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 1032-profile-demotion-routes validate` · exit 0 · `ok: true`, `violations: []`; `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/1032-profile-demotion-routes/SPEC.md` · exit 0 · `verdict PASS`; `bun packages/agentic-workflow/bin/agentic-workflow.mjs scaffold-contract authoring docs/fix/1032-profile-demotion-routes/SPEC.md` · exit 0 · `SCAFFOLD OK`; `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` · exit 0 · `PASS`; `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap check docs/fix/1032-profile-demotion-routes/SPEC.md` · exit 0 · `verdict: PASS`; `bun packages/agentic-workflow/bin/agentic-workflow.mjs journal aggregate --check` · exit 0 (O5).
- **G1** — 2026-12-17, repository deterministic gate in the foreground: `bun scripts/local-gate.mjs --skip-network --jobs auto` · exit 0 · `local-gate: PASS — 19 step(s) in 375s` with the 180 s wall advisory report-only (`local-gate: over the 180s wall this run (375s)`) (O7).
- **V1** — 2026-12-17, handoff: obligations O1–O7 `verified` on E1–E5/G1; base-vs-change differential shows only the requested explicit-route behavior change; the owner is the external verifier.
- **R1** — 2026-12-17, external verification run by the assistant session per `/aw-review`: VERIFIED — 0 blockers, 1 advisory (SPEC S2/L1 wording), `Known: 1` (the report-only 180 s gate-wall advisory), sibling sweep clean, completeness closed (S1–S4, O1–O7 re-validated green), spot check matched (focused suites 140 pass / 0 fail); receipt persisted at `external-verify.md`.
- **D2** — 2026-12-17, owner correction direction ("triage and fix those that deserve to fix, check you haven't broke another thing"): the receipt's advisory does **not** deserve a tree fix — triage re-read the cited lines and checked them against the live forge body (`gh issue view 1032`): every flagged spelling (`resolvia`, `explicitaprobeada`, `déclaradas`, `probean`, `explicíta`) occurs **inside verbatim quotes of the forge issue's own body** — L62 is the `spec-requirement@1` quote cell ("the requirement's own text, unedited") and L279/290/310 sit inside the `## Log` L1 verbatim block — so correcting them would falsify a faithful quotation and diverge the unit doc from the issue it quotes. The typo lives upstream in issue #1032's body, not in the tree; no tree byte changes for it. The correction shipped instead is this receipt-erratum line and the superseding journal fragment, plus the advisory's retraction in `external-verify.md`'s erratum note.
- **E6** — 2026-12-17, quote-fidelity check: `gh issue view 1032 --repo gtrabanco/agentic-workflow --json body -q .body | rg 'resolvia|explicitaprobeada|déclaradas|probean|explicíta'` · matches at the issue's lines 23/34/54 — the unit-doc quotes reproduce the source bytes exactly, so the L1 quote block and the S2 quote are verified faithful (this line is the advisory's counter-evidence).
- **E7** — 2026-12-17, no-regression re-run after the correction batch (unit-owned prose typo scan outside both quote blocks: zero matches; the only tree write of this batch is this `## Log` append): `bun test packages/pi-agentic-workflow/test/profile-fallback.test.mjs packages/pi-agentic-workflow/test/settings-console.test.mjs packages/pi-agentic-workflow/test/model-profiles.test.mjs packages/pi-agentic-workflow/test/config-extension.test.mjs packages/pi-agentic-workflow/test/default-inherit.test.mjs` · exit 0 · 140 pass / 0 fail.

## Next

Correction batch closed: the receipt's sole actionable finding was triaged to no-fix with evidence (D2/E6); nothing is deferred and no blocker remains. The unit awaits the owner's merge of PR #1041.

## References

- Issue [#1032](https://github.com/gtrabanco/agentic-workflow/issues/1032) — profile demotion overrides explicit per-command routes + state-file governance.
- Issue [#1024](https://github.com/gtrabanco/agentic-workflow/issues/1024) — release 5.1.0 tracker (parent).
- Feature [#63](https://github.com/gtrabanco/agentic-workflow/tree/main/docs/features/63-model-profiles/SPEC.md) — the original profile-chain/demotion contract.
- Issue [#388](https://github.com/gtrabanco/agentic-workflow/issues/388) — the preset-companion extraction named in the issue's complement note.

## Branch

`fix/1032-profile-demotion-routes`

## Depends on

none — independent fix.

## Regression scope

| Scenario | What must not break | Verifying check |
|---|---|---|
| inherited profile demotion (`profileFallback.applyTo: flow`) | a demotion still skips inherited profiles and persists until expiry/clear | `bun test packages/pi-agentic-workflow/test/profile-fallback.test.mjs` AC8 cases exit 0 |
| demotion expiry | a record older than `retryAfterSeconds` is cleared and the top profile is probed again | `bun test packages/pi-agentic-workflow/test/profile-fallback.test.mjs` AC9 case exits 0 |
| `onProfileSwitch: restart` | a normal fallback still defers once and sends on the next dispatch; a 402 credit-limit fallback keeps working | `bun test packages/pi-agentic-workflow/test/profile-fallback.test.mjs packages/pi-agentic-workflow/test/profile-credit-limit.test.mjs` exits 0 |
| settings console existing menu | rotate/toggle/materialize/stateFlow/undo/materialize flows stay reachable when no demotion is active | `bun test packages/pi-agentic-workflow/test/settings-console.test.mjs` exits 0 |
| unified config defaults | the `pi` section descriptor, merge and materialization contracts stay byte-consistent | `bun test packages/pi-agentic-workflow/test/model-profiles.test.mjs packages/pi-agentic-workflow/test/config-extension.test.mjs packages/pi-agentic-workflow/test/default-inherit.test.mjs` exits 0 |
