---
type: feature
scope: standard
ac-hash: 0071fa8ba36461cd5bfa09c98ff99b57b4f6cbdee19cab0e58587c79cabb607c
roadmap_summary: "Issue #1124 (M/high): add the @gtrabanco/pi-qdiv0-agentic-workflow companion preset (qdiv0:balanced + qdiv0:unlimited, Clef 2 decision donation) and namespace every companion profile by provider (nan:* / qdiv0:*) across both companions and the preset seam"
---

# 1124 — qdiv0-preset-package

> One-line: add the `@gtrabanco/pi-qdiv0-agentic-workflow` companion preset (profiles `qdiv0:balanced` + `qdiv0:unlimited`, Clef 2 decision donation) and namespace every companion profile by provider (`nan:*`, `qdiv0:*`) across both packages plus the preset seam.

<!-- The fenced block below is the document provenance stamp. Its optional line
     after `grammars:` is the thinking-provenance placeholder: the lane replaces
     it with the host's own stamp when the unit doc is drafted (omit any key the
     host did not report — an absent key degrades like an unset frontmatter
     key). The field set and its shape are owned by
     `packages/agentic-workflow-schema/src/doc-provenance.ts` (`doc-provenance@1`);
     cite that owner, never restate the shape here. -->

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"z.ai/glm-5.3-flash","version":"unlimited:z.ai/glm-5.3-flash"},"reasoning_effort":"max"}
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
estate.md | trimmable
migration-census.md | trimmable
census-recount.ts | trimmable
backfill-sweep.md | trimmable
planning-correction-913-verify-advisories.md | trimmable
planning-correction-873-dup-rows.md | trimmable
planning-correction-916-verify-advisories.md | trimmable
SPEC.md | kept
decisions.md | kept
known-issues.md | kept
planning-obligations.md | kept
planning-evidence.md | kept
architecture-notes.md | kept
sources.md | kept
research.md | kept
adjudications.md | kept
```

## Specs

**S1 — The qdiv0 companion package.**
> Add a second optional companion preset package — `@gtrabanco/pi-qdiv0-agentic-workflow` (mirror of `@gtrabanco/pi-nan-agentic-workflow` from #388, for the QDivZero provider) ... The qdiv0 preset ships **two** profiles: `qdiv0:balanced` (the default; DeepSeek + GLM + Qwen4-pi rungs, with a Clef 2 decision provider preconfigured — credits for clef-2 are reserved, the chat rungs stay cheap) and `qdiv0:no-credits-continue-working` (the zero-credit unlimited chain).

**S2 — Provider-namespaced profiles across both companions + the seam.**
> **namespace every companion profile by provider** (`nan:*`, `qdiv0:*`) in both packages plus the provider-preset seam, so both companions can be installed at once without profile-name collisions and each provider's posture is selectable independently.

**S3 — The seam accepts and resolves namespaced selection entries.**
> `presetProfile` validation ... shares `COMMAND_NAME` — **a colon is refused today**. The namespace therefore needs a dedicated profile-name grammar (dots are already legal; the colon form the owner asked for needs a one-regex schema change that must NOT loosen command-name validation). Either spelling additionally requires the seam to treat a provider-prefixed profile name as the chain id (else `presetChainName` would double-prefix, e.g. `nan.nan:balanced`) and `resolvePresetEntry` to resolve it — a small, test-checked seam change.

**S4 — The Clef 2 decision-provider donation.**
> Clef 2 preconfigured: the package donates the #444 decision-provider entry — `{ base_url: "https://api.qdiv0.com/v1", model: "public:clef-2", auth_env_var: "QDIV0_API_KEY" }` (an env-var NAME, never key material) — with consumer switches defaulting to `shadow` (never `on`), landing through the materialization path the package chooses in design.

**S5 — Breaking rename, no shims.**
> `packages/pi-nan-agentic-workflow`: `PROFILES` and every ladder key rename to `nan:max`, `nan:quality`, `nan:balanced`, `nan:economy`, `nan:no-credits-continue-working`; default stays `nan:balanced`; the bare `nan` chain entry still resolves the default profile. ... Breaking rename, no compatibility shims (IR6): superseded bare names are deleted in this change; `docs/workflow/MIGRATION.md` carries the note; existing user shadow-profile keys (`config.profiles`) follow the new spelling.

**S6 — Distribution mechanics for the 13th member.**
> a 13th workspace member (5th source package) — parity gate, release train and registry-half pick it up by existing in `packages/`; `publish.yml` gains the job chained `needs: [pi-publish]`; **the fifth npm Trusted-Publisher record must be registered once on npmjs.com before first publish** (owner action, flagged below); `.changeset/` intent; `docs/workflow/PACKAGES.md` and the rendered package counts (`README.md` "companion npm packages" facts) update in the same PR.

**S1a — The owner renames the free profile and gates the donation's consumer (2026-12-27 ask).**
> "El producto en si debe venir con los defaults de qdiv0 exclusivamente. pi-nan-agentic-workflow exclusivamente modelos de nan y pi-qdiv0-agentic-workflow los de qdiv0 exclusivamente. … En cuanto a mi configuración local, quiero mezclar ambos, pero es una petición posterior que haré después, ahora solo el producto pi-qdiv0-agentic-workflow. Si hay alguna funcionalidad que falte en pi-core, hay que abrir una issue para integrarla antes de seguir con este paquete." — plus the Q3 answer naming `qdiv0:unlimited` as the free-profile id. Effect: the free profile is `qdiv0:unlimited` (supersedes the issue's `qdiv0:no-credits-continue-working` spelling in every NEW surface); each preset contributes exclusively its own provider's models; the owner's both-presets local mix is explicitly post-unit work; and a missing pi-core capability is opened as its own issue BEFORE this package continues.

**S7 — The ladders obey the #942 rules on qdiv0's measured fleet.**
> The three ladder rules from feature #942 hold verbatim (chain ends no-counter, thinking declared never inherited, reviewer/planner family decorrelation), adapted to qdiv0's measured facts (Qwen rows reject `minimal`/`max`; OpenAI family rejects `minimal`).

**S8 — Capability record for phase batching, derived not transcribed.**
> Capability record for phase batching, generated from `pi-qdiv0-unlimited`'s measured catalog (the `derive-model-facts` pattern), never hand-transcribed.

**S9 — Fail-closed neutrality and the premium ban.**
> The main package stays provider-neutral (`test/vendor-neutral.test.mjs` stays green): all qdiv0 facts are data in the companion. ... Fail-closed: with no qdiv0 credential the preset contributes nothing but its data ... No premium (≥220 cr/Mtok input) model enters a shipped rung. Every rung is either a no-counter id or the measured flash class, with the tariff source and date in the catalog snapshot the package records.

## Impact

Named high-risk item (tier classify, `signal: ci`): `.github/workflows/publish.yml` — the new `qdiv0-publish` job chains after `pi-publish` exactly as `nan-publish` does; a malformed job blocks the whole train, so the workflow-diff half is reviewed against the existing three companion-shaped jobs and pinned by `tests/release-workflows.test.ts`.

What consumes this unit's deliverables:
- The preset seam in `packages/pi-core/src/config/presets.ts` — both companions register into it at load; the namespaced chain-id resolution is its new behavior, judged by `packages/pi-core/test/provider-presets.test.ts`.
- `packages/pi-core/src/config/schema.ts` — the `presetProfile` validator's grammar grows `:` without loosening `COMMAND_NAME` consumers (command names, skill names, model-route keys at lines 281/621/671 keep the strict slug).
- The settings console (`packages/pi-agentic-workflow/src/settings/console.ts`) — preset profile pickers and chain-name previews read `presetChainName`; user-facing strings move to the colon spelling.
- User shadow profiles (`config.profiles`) may key relay overrides by old chain names — the migration note names the rename; the merge layer reads keys verbatim, so an unrenamed key simply stops matching (documented in the note).

Owner decisions 2026-12-27 (recorded in decisions.md D1–D5): the free profile id is `qdiv0:unlimited` (the issue's `qdiv0:no-credits-continue-working` spelling maps to it in every new surface; AC1's example string keeps the issue's verbatim words — the suite pins `qdiv0:unlimited`); each preset contributes exclusively its own provider's models (the qdiv0 default posture is qdiv0-only); the owner's both-presets local mix is post-unit work; and the donation's pi-core consumer gap (D5: `getDecisionProfiles()` has no consumer — `signal run` reads operator config only) is opened as a tracked pi-core issue BEFORE this package continues.

What this unit consumes from others (all merged): #388's seam, #942's ladder rules, #444's decision substrate + unit 1109's `registerDecisionProfile` donation seam in `packages/pi-core/src/config/decision-profiles.ts`, and #1109's pi-core extraction (which moved the seams this issue edits into `packages/pi-core/config/` — the soft-order dependency is already satisfied).

What stops being true when the change lands: every bare `nan` profile spelling (`balanced`, `economy`, …) in the nan package's PUBLIC surface — its ladders, README, docs, command consoles — is superseded by `nan:<name>`; `docs/workflow/CONFIG.md`'s preset examples and MIGRATION's new note carry the only sanctioned spellings.

## Surfaces

- packages/pi-core
- packages/pi-nan-agentic-workflow
- packages/pi-qdiv0-agentic-workflow
- packages/pi-agentic-workflow
- .github/workflows
- docs/workflow
- template

## Integration surfaces

One row per surface, endpoint or data consumer this unit must deliver — what
the change has to make real, distinct from what `## Impact` names (the callers
and consumers it mixes with). The wiring verb varies per domain — linked,
routed, enabled, imported, registered — and the project names the verbs its
own surfaces use; no vocabulary is imposed here. Cut at plan time; every row
is resolved at review to a delivery or an explicit `n/a`, which is a
first-class answer: the unit owes nothing on that row. **Enforcement — human
review:** the unit's review pass reads each row's resolution — the same
census discipline the `## Surfaces` section applies to lane collision,
applied to wiring — so a row resolved to neither a delivery nor an `n/a` is
the review's finding; no sensor parses this section, and none is required.

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| Provider-preset seam (`packages/pi-core/src/config/presets.ts`) | accepts + resolves provider-namespaced selection entries; no double prefix | delivered (P1) |
| `presetProfile` schema grammar (`packages/pi-core/src/config/schema.ts`) | dedicated profile-name regex gains `:`; `COMMAND_NAME` consumers unchanged | delivered (P1) |
| Both-registered consumers (`packages/pi-core/test/provider-presets.test.ts`) | both-installed suite pins distinct chain entries per provider | delivered (P3 — qdiv0 `test/registration.test.ts`, the both-registered suite; the pi-core suite carries the seam-side rows) |
| Decision substrate (#444, `packages/pi-core/src/config/decision-profiles.ts`) | qdiv0 clef-2 donation registered via `registerDecisionProfile` | delivered (P3; the consumer that reads it is #1138 — AC5 partial) |
| Release train (`.github/workflows/publish.yml`) | `qdiv0-publish` job chained `needs: [pi-publish]` | delivered (P4 — the job, its suite rows in `tests/release-workflows.test.ts`, and the `\S[-a-z]+-publish` job-name matcher widened to `[-a-z0-9]` so a digit-bearing job name matches) |
| Workspace + parity + rendered counts (`package.json`, `CHANGELOG.md`, `README.md`, `docs/workflow/PACKAGES.md`) | 14th member registered; counts recomputed | delivered (P4 — CHANGELOG companion row + package CHANGELOG, the `.changeset/` intent, the 14 counts in README/docs/workflow/README, PACKAGES.md's member prose, CAPABILITIES.md, the regenerated `docs/generated/` projection) |
| Settings console (`packages/pi-agentic-workflow/src/settings/console.ts`) | namespaced spellings in picker labels and previews | n/a-surveyed (P3 census: `console.ts` carries no profile-name literals — it reads `presetChainName` generically; no change needed) |
| Docs (`docs/workflow/CONFIG.md`, `docs/workflow/MIGRATION.md`, both package READMEs) | new spelling documented; migration note for the breaking rename | delivered (P2 nan README + MIGRATION note; P3 qdiv0 README; P4 CONFIG.md phase-batching companion coverage + the MIGRATION "what is new" paragraph) |

A unit with nothing to wire is valid, and an empty table without the stated
reason is a gap, never the honest default: one `n/a` row with its reason in a
line answers the section the way an empty Retirements answer must state
why nothing can be removed.

## Non-functional requirements

The quality ladder this unit's surfaces must satisfy as they ship, inherited
from the project's standing requirements: the charter's `Standing
requirements` slot (the project guide's `## Project charter` section), cited
here by reference and never copied into the unit. The charter owns the list —
what applies to every unit without exception — and this section states how
the unit answers it per surface: a11y, security-by-default, error states,
observability and i18n-and-copy are the common shapes, a firmware- or
device-class project names its platform-native equivalents instead (watchdogs,
timing budgets, power states), and the project owns its list; no vocabulary is
imposed here. Every row is `n/a`-able — a requirement neither the charter nor
the project declared applies to nothing here, and `n/a` is a first-class
answer. **Enforcement — human review:** the unit's review pass reads each
row's answer — the same resolution discipline `## Integration surfaces`
applies to wiring, applied to quality — so a row resolved to neither a
delivery nor an `n/a` is the review's finding; no sensor parses this section,
and none is required.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| security-by-default | qdiv0 decision donation | `auth_env_var` is a NAME, never key material; switches default `shadow`, never `on`; nothing activates without the owner's credential — pinned by tests |
| fail-closed error states | preset registration + seam resolution | an unusable profile is refused loudly at registration (the seams' existing pattern); an unknown selection falls back to the preset's default entry (pinned legacy behavior) |
| observability | seam resolution | chain ids print as the namespaced spelling in the console and relay surfaces |
| i18n-and-copy | all package copy + docs | English-only committed artifacts (IR9); user-facing strings updated to the colon spelling |
| provider neutrality | `packages/pi-agentic-workflow`, `packages/pi-core` | every qdiv0 fact is data in the companion; `vendor-neutral.test.ts` stays green |

When the project's charter carries no `Standing requirements` list (the slot
answers `slot absent` or `none`), the section degrades to one recorded
`manual:` review obligation: a row records that the charter names no standing
list, and each remaining row is answered from the request alone or `n/a`.

## Retirements

Not strictly additive: the breaking rename (S5) retires every **bare** nan profile name from the nan package's public surface — `PROFILES`, `PROFILE_LADDERS` keys, README spellings, and the chain names built from them (`nan.balanced` → `nan:balanced`). Replacement: the `nan:<name>` spelling, one PR (IR6: superseded surfaces are deleted in the change that supersedes them; the migration note records the rename for user shadow-profile keys).

Negative-capability evidence at implementation: `rg -n '"balanced"|"economy"|"quality"|"max"|"no-credits-continue-working"' packages/pi-nan-agentic-workflow/src packages/pi-nan-agentic-workflow/test packages/pi-nan-agentic-workflow/README.md` must show only `nan:`-prefixed or non-profile matches after the rename.

The qdiv0 package side is strictly additive — its surface inventory is recorded at implementation via `runner residual-classify --inventory --base <rev>`.

## Non-goals

- No `quality` posture for qdiv0: the measured price table makes premium rungs pool-killers with no measured quality delta over the free GLM head.
- No embed/rerank donation: the plan's embedding rows stay unregistered in the provider package today; a later unit owns one if the provider registers them.
- No compatibility shims for the superseded bare names (IR6) — the rename breaks once, with the migration note.
- No premium (≥220 cr/Mtok input) model enters any shipped rung; no qdiv0 fact enters the main package or pi-core as anything but data (neutrality stays).
- No SystemOne registration work for nan (`#959` was discarded 2026-12-15) and no nan-side decision donation — qdiv0's decision data rides #444's generic machinery, which exists.
- Findings discovered during implementation never expand scope; the deepseek 0/0 promotion and −1214 expiry are recorded as dated tariff facts with a re-probe condition, not as work.

## Risk tier

The unit's ceremony is proportional to risk, and the tier is **computed, never
chosen**: `runner ceremony tier classify` reads the change's paths and
contents and emits `passive | standard | high` (owner:
`skills/execute-phase/references/risk-tiers.md`, block `risk-tier-verdict@1`).
Copy the verdict below verbatim; a tier written from memory is not a tier.

- **`passive`** — documentation, images, comments, prose with no executable
  effect. This unit doc is **not created at all**: the readback lives in
  `docs/passive/<id>.md` (block `passive-record@1`: id, tier, paths, readback,
  gate), and the project's deterministic gate is the whole verification.
- **`standard`** — the ceremony this document describes.
- **`high`** — this document **plus** the named high-risk item from the
  verdict's `signals[]`, quoted in `## Impact`, plus the full review pass.

**Task Size = Understood + Contained risk + Resumable-from-diff.** File counts
never decide.

- **Tier** — `high` · **Task Size** — `{"understood":true,"contained_risk":"named","resumable_from_diff":true,"ceremony":"unit-doc+review-change","verification":"review-change"}` (verdict run 2026-12-27 on the unit's declared scope)
- **Named high-risk item** — `{"path":".github/workflows/publish.yml","signal":"ci"}`

## Future

- open — 2026-12-27 — "No embed/rerank donation: the plan's embedding rows stay unregistered in the provider package today; a later unit owns one if the provider registers them." (issue #1124 § Design)
- open — 2026-12-27 — The deepseek flash-class re-pricing: the 0/0 promotion (since 2026-12-22) and the `-1214` temporary row (expires 2026-01-31) are dated tariff facts; when either lapses, an owner re-probe of the portal credits endpoint re-cuts the ladder (issue #1124 § Open questions). This unit records the snapshot with both dates and a re-probe condition and does not schedule the re-probe.

## Future cost

- A fifth npm Trusted-Publisher record must exist on npmjs.com before the first `qdiv0-publish` run — binds the owner (one-time portal action, outside the repo); until registered the publish job fails E403 OIDC.
- The provider registry is the tariff snapshot's re-probe owner: a tariff/plan change re-opens the package's catalog data (who it binds: whoever maintains the qdiv0 companion next).
- Every future companion preset must follow the provider-namespaced spelling and register a `defaultProfile` — binds every future preset author (the seam's contract after this unit).

## Applicable tests

- `packages/pi-core/test/provider-presets.test.ts` (extended) — namespaced chain ids, no double prefix, unknown-selection fallback pinned
- `packages/pi-core/test/config-schema-preset-profile.test.ts` (extended) — the colon grammar accepted, `COMMAND_NAME` consumers unchanged
- `packages/pi-nan-agentic-workflow/test/registration.test.ts`, `tier-routing.test.ts`, `docs-parity.test.ts`, `command-routes.test.ts`, `phase-batching.test.ts` (renamed spellings)
- `packages/pi-qdiv0-agentic-workflow/test/*.test.ts` (new — mirror of the nan suite's shape) — both-registered, ladder rules, decision donation, catalog parity, docs parity
- `packages/pi-core/test/vendor-neutral.test.ts` — stays green (neutrality pin)
- `packages/pi-agentic-workflow/test/settings-console.test.ts` + `tests/release-workflows.test.ts` — console spellings + the new publish job
- `tests/accounting/rendered-facts` surface — package count rows recomputed

## Known pre-existing issues

- Memory probe `session-ambiguity` degraded (`sync_target_closed_space`, 20 findings) — does-not-affect: Engram-side bookkeeping only; the lane's memory saves record the degradation as pending.
- `bun install --frozen-lockfile` was required in this worktree before any crate run (node_modules absent on fresh checkout) — does-not-affect: environment setup, not a tree defect.

## Objective

Add the qdiv0 companion preset package and namespace both companions' profiles by provider, so both can install together collision-free and each provider's posture is independently selectable — with the credit-surviving cut encoded as data and the Clef 2 decision donation shadow-first.

## Acceptance criteria

The issue's § Acceptance criteria, verbatim, as the unit's ACs (AC1–AC6):

- **AC1** — Both companions installed together resolve distinct chain entries per provider; `presetProfile: ["nan:balanced", "qdiv0:no-credits-continue-working"]` yields exactly those two postures; a both-registered suite pins it (mirror of `test/registration.test.ts`).
- **AC2** — Profile names are namespaced in both packages, the schema accepts (and only accepts) the declared grammar, and no test/doc/console surface still references the bare nan profile names.
- **AC3** — The seam resolves a provider-prefixed profile name to exactly its preset without double-prefixing; legacy behavior for an unknown selection (default fallback) is pinned by test.
- **AC4** — `qdiv0:balanced` costs ≤ 2,000 credits per feature-class unit on the conservative arithmetic (≥10 features per Pro pool period); every shipped rung cites its tariff row from the package's snapshot.
- **AC5** — The decision donation emits a valid entry against the #444 schema (`auth_env_var` is a NAME; switches default shadow/off) and activates nothing without credentials.
- **AC6** — Root suites + both companion suites + the crate's typecheck pass; version parity/changeset satisfied for every touched package; the rendered package counts match the tree (rendered-facts gate).

## Tasks

P1…Pn with stable IDs, one line each, smallest first. Final task is verification
when the unit has behavior. Each task carries its validator — a backticked
command plus its expected outcome — an `(Implements: S1, S2)` line naming the
requirements it delivers, and may carry a nested `Relevant files:` line naming
that task's read set (metadata, never a task). `phase-lint` accepts these
bullets and full `## P<n> —` blocks alike (owner: `skills/phase-contract/SKILL.md`).

- P1 — Seam namespacing tests first, then the seam: extend `provider-presets` + `config-schema-preset-profile` suites (colon grammar accepted, `COMMAND_NAME` untouched, namespaced chain ids without double prefix, unknown-selection default fallback pinned) → `packages/pi-core/src/config/presets.ts`, `packages/pi-core/src/config/schema.ts` (validator: `bun test packages/pi-core/test/provider-presets.test.ts packages/pi-core/test/config-schema-preset-profile.test.ts` exits 0)
  (Implements: S2, S3)
  - Relevant files: packages/pi-core/src/config/presets.ts, packages/pi-core/src/config/schema.ts, packages/pi-core/test/provider-presets.test.ts, packages/pi-core/test/config-schema-preset-profile.test.ts
- P2 — Nan rename: `PROFILES`, `PROFILE_LADDERS` keys, every consumer spelling (`nan:max`…`nan:no-credits-continue-working`), README + docs-parity surfaces updated; superseded bare names deleted (IR6) → the nan package (validator: `cd packages/pi-nan-agentic-workflow && bun run test` exits 0)
  (Implements: S2, S5)
  - Relevant files: packages/pi-nan-agentic-workflow/src/preset.ts, packages/pi-nan-agentic-workflow/test/, packages/pi-nan-agentic-workflow/README.md
- P3 — The qdiv0 package: catalog snapshot + `preset.ts` (two namespaced profiles + ladders per #942's three rules over the measured fleet), `derive-model-facts` capability record, embed of pi-core, decision donation via `registerDecisionProfile`, extension entry point, README, tests (both-registered mirror, ladder rules, donation, catalog parity, docs parity) → the new 13th member (validator: `cd packages/pi-qdiv0-agentic-workflow && bun run test` exits 0)
  (Implements: S1, S4, S7, S8, S9)
  - Relevant files: packages/pi-qdiv0-agentic-workflow/, packages/pi-core/src/config/decision-profiles.ts, packages/pi-nan-agentic-workflow/src/extension.ts
- P4 — Host-side surfaces: settings console spellings, `.changeset/` intent, `publish.yml` `qdiv0-publish` job chained `needs: [pi-publish]`, package-count rendered rows (CHANGELOG table + README + `docs/workflow/PACKAGES.md`), `docs/workflow/CONFIG.md` namespaced examples, `docs/workflow/MIGRATION.md` breaking-rename note (validator: `bun test tests/release-workflows.test.ts` exits 0 and `bun packages/agentic-workflow/bin/agentic-workflow.ts rendered-facts-sweep` passes; crate suites `bun test packages/pi-agentic-workflow/test/settings-console.test.ts` exits 0)
  (Implements: S2, S5, S6)
  - Relevant files: packages/pi-agentic-workflow/src/settings/console.ts, .github/workflows/publish.yml, .changeset/, README.md, CHANGELOG.md, docs/workflow/PACKAGES.md, docs/workflow/CONFIG.md, docs/workflow/MIGRATION.md, docs/generated/
- P5 — Full verification: pi-core neutrality green, both companion suites green, crate typecheck, root root-suite subset (`packages/pi-core/test/` + `tests/release-workflows.test.ts` + rendered-facts), diff-guard, provider-preset seam integration readback (validator: `bun run --cwd packages/pi-core test && bun run --cwd packages/pi-qdiv0-agentic-workflow test && bun run typecheck --cwd packages/pi-core` all exit 0)
  (Implements: S1, S2, S3, S4, S5, S6, S7, S8, S9)
  - Relevant files: packages/pi-core, packages/pi-nan-agentic-workflow, packages/pi-qdiv0-agentic-workflow, packages/pi-agentic-workflow

The link grammar (`task-spec-link@1`): every task bullet names the requirements
it delivers on its own `(Implements: …)` line, and `phase-lint` refuses a bullet
with no link, a link to an undeclared id, and a base requirement no bullet
implements.

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

The citation-closure grammar (`citation-closure@1`): the two cells the closed
citation set adds beside the link grammar. A scaffold task cites its planned
consumer on its own `(Planned consumer: <surface, surface…>)` line; every named
surface resolves against the unit folder's `decisions.md` `residual-promise@1`
rows, and an unresolved or quarantined one refuses the plan by name. A
criterion no task serves records its skip on the requirement line as
`(skip: <reason>)`; the reason must be present — a reasoned skip closes the
`spec-unlinked` refusal, an empty reason refuses (`spec-skip-unreasoned`).

```text
citation-closure@1
kind | shape | what it orders
planned-consumer-cell | (Planned consumer: <surface, surface…>) | a scaffold task's citation; the named surfaces resolve against the unit folder's decisions.md residual-promise@1 rows, and an unresolved or quarantined surface refuses by name
requirement-skip-marker | (skip: <reason>) | a criterion served by no task records its skip; the reason must be present — a reasoned skip closes the refusal, an empty reason refuses
```

### Planning evidence

Lives in the unit folder: [`planning-evidence.md`](planning-evidence.md) (M-size unit — the ledger is external, this section names it, never both).

### Obligations

Lives in the unit folder: [`planning-obligations.md`](planning-obligations.md) (M-size unit).

## Triaged steps

> Paste the `## Triaged steps` block from `runner unit-route --triage <slug>`
> here verbatim. This block is the machine's authoritative step list; the lane
> never re-derives or reorders it (owner: `skills/unit-lane/SKILL.md` §Turn contract).

```text
TRIAGE — 1124-qdiv0-preset-package (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: release: small scope
Budget: strong
relay: active (leg 4)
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

Append-only. `L1` is the request verbatim; every later line carries one kind
token from the closed set in `log-kind@1` below — a request or correction
(a verbatim quote), an evidence run, a gate run, a folded finding, an owner
decision, a phase's progress, a review run, a finding's verification. The
review mark and the finding signatures that used to be rows in
`review-findings.md` are `R` and `V` lines here (#308 §Scope 3), so a migrated
unit's whole receipt history is one section. A correction never edits an earlier line: it
appends. Evidence and gate lines carry the command and its exit code, so a
reviewer re-runs a line instead of trusting a table.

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

The record grammar below rides an `E` line whose run is cited as AC evidence.
Owner: `skills/verification-contract/SKILL.md` § discriminated-at.

```text
discriminated-at@1
kind | shape | what it orders
record | discriminated-at: <red-sha>, restored green at <green-sha> | the literal the lane types on the row it already writes — an `## Evidence` row, an `E` line, or an obligation row's validator column
red-evidence | · red: exit <n>, <x> pass / <y> fail | the mutated run's failure typed beside the record
```

The states those two shapes produce, and every malformed case the check
refuses, are `skills/verification-contract/SKILL.md` § discriminated-at's —
cited here so the lane types the record right, never restated.

- **L1** — 2026-12-27, the request, verbatim (`--from-issue #1124` — the issue body is the request):
  ```
  NEW FEATURE: qdiv0 preset package + provider-namespaced profiles (nan:* / qdiv0:*) across the companion presets

  Add a second optional companion preset package — `@gtrabanco/pi-qdiv0-agentic-workflow` (mirror of
  `@gtrabanco/pi-nan-agentic-workflow` from #388, for the QDivZero provider) — and namespace every companion
  profile by provider (`nan:*`, `qdiv0:*`) in both packages plus the provider-preset seam, so both companions can
  be installed at once without profile-name collisions and each provider's posture is selectable independently.
  The qdiv0 preset ships two profiles: `qdiv0:balanced` (the default; DeepSeek + GLM + Qwen4-pi rungs, with a
  Clef 2 decision provider preconfigured — credits for clef-2 are reserved, the chat rungs stay cheap) and
  `qdiv0:no-credits-continue-working` (the zero-credit unlimited chain). A `quality` posture is not shipped: the
  measured price table makes premium rungs pool-killers and offers no measured quality delta over the free GLM head.
  [full body: forge issue #1124, read verbatim 2026-12-27 — its § Design, § Non-negotiables, § Acceptance
  criteria, § Dependencies, § Open questions, § Verification on main and § Surfaces are this unit's inputs]
  ```
- **E1** — 2026-12-27, `agentic_workflow_run ceremony tier classify --paths <unit scope>` · exit 0 · tier `high`, reason `1 path(s) touch a named high-risk surface: ci (.github/workflows/publish.yml)`, signals `[{path: .github/workflows/publish.yml, signal: ci}]`.
- **E2** — 2026-12-27, `agentic_workflow_run memory probe` · exit 0 · `MEMORY PROBE — degraded`: session-ambiguity failed `sync_target_closed_space` (20 findings) — recorded per protocol, Engram saves marked pending where affected.
- **E3** — 2026-12-27, `agentic_workflow_run unit-route --triage 1124-qdiv0-preset-package` · exit 2 first run (unit not found — the unit doc is cut first, then triage re-runs; see E4).
- **E4** — 2026-12-27, elicitation check (`run elicitation check --bank …ELICITATION.md --spec docs/pre-spec/2026-12-27-1124-qdiv0-preset-package.md`) · exit 0 · `ELICITATION CHECK PASS — 5 row(s) · 0 question(s) · feature`.
- **D1** — 2026-12-27, owner decision context: #1109 (pi-core extraction) already landed, so the issue's soft-order dependency ("land #1109 first … so the seams are born in pi-core") is satisfied — the seam edits happen in `packages/pi-core/src/config/` directly. Basis: fast-forward merge of origin/main (53f8ba5f3) + PACKAGES.md lines 9–24. Evidence owner: planning-evidence E-4.
- **D2** — 2026-12-27, agent decision (design-owned item, resolved by issue text + tree evidence): the seam spelling is the **colon** (`nan:balanced`) — the owner's ask, with dots as the recorded fallback if the schema seam refuses; and the fallback semantics question (+ suppress-vs-default for the other preset) is the design step's first ask batch. Basis: issue § Open questions; evidence E-2 (schema census).
- **E5** — 2026-12-27, `agentic_workflow_run needs-input docs/features/1124-qdiv0-preset-package` (first run) · exit 0 · `Open questions: 4` (Q1–Q4) — the batched design ask was posted as the pi-web ask form 5200ec6f; `getDecisionProfiles()` consumer census: `rg -rn "getDecisionProfiles" packages --type ts` → seam file + its test only (no consumer) — the D5 gap.
- **E6** — 2026-12-27, ask form 5200ec6f answered 4/4 → decisions.md D1–D5 recorded (owner: free profile `qdiv0:unlimited`; package name confirmed; relay legs; provider purity + pi-core-gap-first rule). `needs-input` re-run · exit 0 · `Open questions: 0`.
- **D3** — 2026-12-27, owner (D5 in decisions.md): the donation's missing pi-core consumer (`getDecisionProfiles()` read by nothing; `signal run` uses operator config only) is opened as forge issue **#1138** before this package ships the donation; #1124 now carries the native blocked-by. The unit's AC5 delivery is partial until #1138 lands; P1/P2/P4 continue.
- **E7** — 2026-12-27 (leg 1), P1 red: `bun test packages/pi-core/test/provider-presets.test.ts packages/pi-core/test/config-schema-preset-profile.test.ts` · exit 1 · `5 failed, 38 pass` — the new namespace cases (colon grammar, `presetChainName` strip, `resolvePresetEntry` colon, no-double-prefix, default-fallback pin) failed against the old seam; red-first commit `463548bce`.
- **E8** — 2026-12-27 (leg 1), P1 green: `bun run --cwd packages/pi-core test` · exit 0 · `427 pass, 0 fail` (40 files); `bun test packages/pi-core/test/provider-presets.test.ts packages/pi-core/test/config-schema-preset-profile.test.ts` · exit 0 · `43 pass, 0 fail`. Implementation commit `51f8b9b3b`: `schema.ts` gains the scoped `PRESET_PROFILE_NAME` (`provider:profile`, `COMMAND_NAME` untouched), `presets.ts` strips a provider prefix in `presetChainName` and resolves the colon in `resolvePresetEntry`, `profiles.ts` matches a namespaced selection entry to its own preset's catalog and builds the one-dot chain entry. `bun check -p packages/pi-core/tsconfig.json` exit 0 · `bun scripts/red-first.ts` PASS (0 findings) · `bun --cwd packages/pi-agentic-workflow run test` exit 0 (1054 pass) · `bun run --cwd packages/pi-nan-agentic-workflow test` exit 0 (138 pass) — the seam change is additive; P2's rename is the next consumer.

- **E9** — 2026-12-27 (leg 2), P2 red: `bun run --cwd packages/pi-nan-agentic-workflow test` · exit 1 · `5 failed, 134 pass` — the renamed catalog cases (namespaced `PROFILES`, `nan:balanced` default, namespaced selection entries, README posture header) failed against the old bare data; red state after commits `4498423e6` (seam case alone), and `192ebdf2b` (descriptor grammar case alone) each observed failing before its implementation.
- **E10** — 2026-12-27 (leg 2), P2 green: `bun run --cwd packages/pi-nan-agentic-workflow test` · exit 0 · `139 pass, 0 fail` (11 files); `bun run --cwd packages/pi-core test` · exit 0 · `429 pass, 0 fail` (40 files); `bun test packages/pi-core/test/provider-presets.test.ts packages/pi-core/test/config-schema-preset-profile.test.ts` · exit 0 · `44 pass`; `bun test packages/pi-core/test/config-extension.test.ts` · exit 0 · `3 pass`; `bun check -p packages/pi-core/tsconfig.json` exit 0; `bun run --cwd packages/pi-agentic-workflow test` exit 0 (1054 pass); `bun scripts/red-first.ts` PASS (0 findings). Implementation commits `7769312f0` (nan rename: `PROFILES` = `nan:max`/`nan:quality`/`nan:balanced`/`nan:economy`/`nan:no-credits-continue-working`, `PROFILE_LADDERS` keys renamed, `profileName()` folds a bare or namespaced spelling, `ladderFor()` reads a compound chain segment too; README + docs-parity updated), `059fdddfe` (seam `resolvePresetEntry` matches a catalog member's namespaced id and hands the resolver the bare segment), `01aca55f8` (published descriptor `presetProfile` pattern gains the namespaced grammar — `agentic-workflow.config.json` re-pinned). Census `rg -n '"balanced"|"economy"|"quality"|"max"|"no-credits-continue-working"' packages/pi-nan-agentic-workflow/{src,test,README.md}` → no bare profile-name match (negative-capability evidence for `## Retirements`). Migration note added at `docs/workflow/MIGRATION.md` (2026-12-27 entry).
- **E11** — 2026-12-27 (leg 3), P3 red: `bun test --timeout=60000 test/*.test.ts` in the new `packages/pi-qdiv0-agentic-workflow` · exit 1 · `65 pass, 5 fail` on the first full run (mechanical rows, malformed model reference, unmeasured-cache phase count, held-verdict set, provenance header) — the suite was written before the implementation and observed failing against it; the contract's red-then-green shape held on the first suites (registration 6 pass / 3 fail, then 9 pass).
- **E12** — 2026-12-27 (leg 3), P3 green: `bun run --cwd packages/pi-qdiv0-agentic-workflow test` · exit 0 · `72 pass, 0 fail` (7 files, `derive-model-facts --check` identical); `bun check -p packages/pi-qdiv0-agentic-workflow/tsconfig.json` exit 0 (5 files); `bun run --cwd packages/pi-nan-agentic-workflow test` exit 0 (139 pass); `bun run --cwd packages/pi-core test` exit 0 (429 pass); `bun test packages/pi-core/test/vendor-neutral.test.ts` exit 0 (3 pass). Implementation commits: `packages/pi-qdiv0-agentic-workflow` — `src/preset.ts` (`PROFILES` = `qdiv0:balanced`/`qdiv0:unlimited`, `DEFAULT_PROFILE` = `qdiv0:balanced`, `QDIV0_MODELS` 15 runged members, `PROFILE_LADDERS` two postures, `freeChain()`, `profileName()` fold), `src/decision-profile.ts` (`QDIV0_DECISION_PROFILE` = `{ base_url: https://api.qdiv0.com/v1, model: public:clef-2, auth_env_var: QDIV0_API_KEY }`, `QDIV0_DECISION_SWITCH_DEFAULTS` shadow/disabled, `registerQdiv0DecisionProfile`), `src/phase-batching.ts` + `src/model-capabilities.generated.ts` (derived, 15 rows, pin `pi-qdiv0-unlimited@1.11.4`), `src/extension.ts`, `catalog/qdiv0-catalog-2026-12.jsonc`, `packages/pi-qdiv0-agentic-workflow/scripts/derive-model-facts.ts`, `README.md`, 7 suites; `bun.lock` + workspace workspace entries; the state of `src/preset.ts` is where the P3 design decisions landed (the `quality` posture is not shipped; the free chain is the four runged unlimited models; the two extra unlimited rows — `fusion`, `qwen4-35b` — stay catalog-only; the `qdiv0` provider's own `cacheMode` is `unmeasured`, so the phase-batching policy fails closed on every shipped row — honest, the provider publishes no cache mode).
- **E13** — 2026-12-27 (leg 4), P4 red: `bun test tests/release-workflows.test.ts` · exit 1 · `9 fail` after the new qdiv0 cases were added alone (the qdiv0 job absent; the job-name matcher `\S[-a-z]+-publish` could not see a digit-bearing job name); `bun test packages/agentic-workflow-schema/test/normative-drift.test.ts` · exit 1 · `count:packages recomputes to 14 but docs/workflow/README.md restates 13`; `bun scripts/version-parity-gate.ts --content --base origin/main` · FAIL · `companion-row-missing` for the new package + `shipped-content-version` for pi-core/pi-nan/pi-agentic. Red commits: `a73ebe9ce` (the release-workflows cases).
- **E14** — 2026-12-27 (leg 4), P4 green: `bun test tests/release-workflows.test.ts` · exit 0 · `38 pass, 0 fail`; `bun test packages/agentic-workflow-schema/test/normative-drift.test.ts` · exit 0 · `24 pass, 0 fail`; `bun test tests/typescript-patterns.test.ts` · exit 0 · `19 pass`; `bun test tests/local-gate.test.ts tests/version-parity-gate.test.ts` · exit 0 · `142 pass`; `bun test packages/pi-agentic-workflow/test/settings-console.test.ts` · exit 0 · `76 pass`; `bun run --cwd packages/pi-qdiv0-agentic-workflow test` · exit 0 · `72 pass, 0 fail` (`derive-model-facts: identical`); `bun run --cwd packages/pi-nan-agentic-workflow test` · exit 0 · `139 pass`; `bun run --cwd packages/pi-core test` · exit 0 · `429 pass`; `bun run --cwd packages/pi-agentic-workflow test` · exit 0 · `1054 pass`; `bun test tests/capability-inventory.test.ts` · exit 0 · `15 pass`; `bun scripts/lint-changeset.ts` · ok (`1124-qdiv0-preset-package.md`); `bun scripts/version-parity-gate.ts --content --base origin/main` · PASS (changeset route for pi-core/nan/pi-agentic + content-parity for qdiv0); `bun packages/agentic-workflow/bin/agentic-workflow.ts docs-generate --check` · PASS (docs/generated + ROADMAP regenerated from the unit's `roadmap_summary:` frontmatter); `bun scripts/red-first.ts` PASS (0 findings); `phase-lint` PASS (6/6 each of P3/P4/P5); `bun .github` workflow YAML parse green in the release-workflows suite. Implementation commits: `25ede3e69` (publish.yml `qdiv0-publish` job chained `needs: [pi-publish]`, mirroring nan-publish; `tests/release-workflows.test.ts` gains the qdiv0 chain assertion, a shape test, and the `[-a-z0-9]` matcher widening), `c3adbd91c` (the `.changeset/1124-qdiv0-preset-package.md` intent, the CHANGELOG.md companion row + the package CHANGELOG, the 14 counts in README.md + docs/workflow/README.md, PACKAGES.md's six-source-package prose + publish chain, CAPABILITIES.md, CONFIG.md phase-batching companion coverage, MIGRATION.md's "what is new" paragraph, the recut docs/generated projection + ROADMAP row, `scripts/local-gate.ts` TYPECHECK_PACKAGES + `pi-qdiv0-suite-bun` step + selection wiring, `tests/typescript-patterns.test.ts` PACKAGES list).
- **E15** — 2026-12-27 (leg 4), P5 full verification: `bun run --cwd packages/pi-core test` · exit 0 · `429 pass, 0 fail` (40 files); `bun run --cwd packages/pi-qdiv0-agentic-workflow test` · exit 0 · `72 pass, 0 fail` (7 files, `derive-model-facts: identical`); `bun run --cwd packages/pi-nan-agentic-workflow test` · exit 0 · `139 pass`; `bun run --cwd packages/pi-agentic-workflow test` · exit 0 · `1054 pass`; `bun test packages/pi-core/test/vendor-neutral.test.ts` · exit 0 · `3 pass` (neutrality pin); `bun check -p packages/pi-qdiv0-agentic-workflow/tsconfig.json` · exit 0 · `No type errors in 5 files`; `bun scripts/local-gate.ts --only typecheck,version-parity-content,docs-generated-projection,unit-lineage --skip-network` · PASS · 4 steps in 5s (typecheck covers pi-core 30 files + pi-agentic 47 + pi-nan 38 + pi-qdiv0 5); `bun scripts/local-gate.ts --only temp-hygiene,secret-scan,rigidity-review,corpus-delta-check --skip-network` · PASS · 3 steps (secret-scan 4555 added lines · 0 findings); AC2 census `rg … packages/pi-nan-agentic-workflow/{src,test,README.md}` → no bare profile-name match; `bun packages/agentic-workflow/bin/agentic-workflow.ts unit-doc 1124-qdiv0-preset-package validate` · `{ok:true, violations:[]}`; `unit-lineage --stage plan` LINEAGE OK. **Pre-existing environment observation (not this change):** `bun scripts/local-gate.ts --only root-suite` bails at `tests/bench-aot.test.ts` — `bench-aot: the compiled binary is absent at packages/agentic-workflow/dist-compile/agentic-workflow` (a gitignored build artifact absent on a fresh worktree; reproduced at the base tree with nothing uncommitted — environment, not a tree defect).
- **E16** — 2026-12-27 (leg 5), the external-verify receipt carrier's validator re-run: `agentic-workflow verify docs/features/1124-qdiv0-preset-package/SPEC.md` · exit 1 · 1 violation, `cited-path-missing`: the cited path (the generator, un-rooted) does not exist in the tree. V16: the P3 task bullet (SPEC.md line 276) cites the generator without its package root; the file exists at `packages/pi-qdiv0-agentic-workflow/scripts/derive-model-facts.ts`, the sibling citation at line 433 keeps the rooted path, and the validator that task anchors (`bun run --cwd packages/pi-qdiv0-agentic-workflow test`) exits 0 — a receipt-gate citation-path defect, not a change-caused behavior defect; recorded, none-blocking (repair: cite the rooted path in the P3 bullet).
- **R1** — 2026-12-27 (leg 5, fresh-context external verify — aw-review, read-only), base `53f8ba5f344f873295710c7869722be308722cfe` · head `04f970e89aca982d0813123f4351368549203f2c`, cycle 1, gate exit 0: **VERIFIED** — 0 blockers · 0 new advisories · 2 Known (SPEC.md:276 un-rooted citation + the pre-existing bench-aot environment gap) · sibling sweep clean · spot check `version-parity-gate --content --base origin/main` → match. All S1–S9 resolved, AC1–AC6 verified (AC5 partial per D3/#1138, carried), O-1–O-12 verified (O-8's validator re-run green). Receipt: `docs/features/1124-qdiv0-preset-package/external-verify.md`. Independent probes (writer-independent, derived from the request wording): colon-grammar refuse matrix, seam no-double-prefix run, ladder closed-map/premium-ban/no-counter-end, freeChain 4×no-counter, unknown→default, donation NAME-only/shadow/fail-closed/idempotent — all clean. Registry validators re-run green: qdiv0 72, nan 139, pi-core 429, pi-agentic 1054, release-workflows 38, vendor-neutral 3, seam suites 44, normative-drift 24, release 72, scaffold-guide 9, gate-producer-drift 13, typescript-patterns 19 + gates (version-parity --content, docs-generate --check, restatement-sweep 0, changeset lint ok, typecheck clean ×6 packages, ac-hash bound). Implementation is done; the PR ladder is next.

## Next

- **E17** — 2026-12-28 (leg 6), the delivery ladder: the verify@1 refusals Known-1 named were repaired in this leg's docs commit `a9c2f5b84` — E12's un-rooted generator citation gains its package root and R1's head/base shas extend to full 40-hex (`agentic-workflow verify docs/features/1124-qdiv0-preset-package/SPEC.md` · exit 0 · 0 violations, `ok:true`). The full offline gate passed at the pushed head `0dd90e57` (`bun scripts/local-gate.ts` through the pre-push hook): the whole root suite, crate suites, typecheck ×6, `version-parity-gate --content --base origin/main` PASS, `docs-generate --check` PASS, `roadmap-settle` PASS 0 violations (after `0dd90e57` settled the 1124 row's slug cell to the doc-folder slug `qdiv0-preset-package` through the crate's typed writer — the pre-existing hand row said `qdiv0-preset-provider-namespaced-profiles`, the folder slug owns the mismatch repair per the 3e65d789d precedent), `corpus-delta-check` PASS after leg 5's +1 reviewMarks delta was declared (`20261227-1124-qdiv0-preset-package-review-1.json`, commit `ce5697dde`), the 646 second-read ledger covers this unit's pre-spec (commit `1fb1c32b5`), secret-scan/temp-hygiene clean. Three gate-rounded defects were load artifacts on this host (load 10–14, concurrent agent sessions), each green solo and in the final gate run: `bench-aot` (built the gitignored crate binary), `receipt-staleness-attribution` 13/13 solo, `doc.docops` 37/37 solo (the doc-read spawn crossed the 250 ms feedback threshold under load), `corpus-delta-check` real-tree case timed out at its 180 s bound under load but passes standalone and inside the green gate. The branch is pushed to origin and **PR #1140 is open** against `main` with `Closes #1124`, the receipt pointer, the package/changeset notes and the AC5-partial (D3/#1138) note in the body.

Delivery done: P1–P5 + the fresh-context final review (R1, VERIFIED) + the push/PR ladder. The merge itself is the owner's — #1124 is blocked-by #1138 natively, which the merge gate reads. AC5 stays partial until #1138's pi-core consumer lands (D3). Optional owner portal action before the first `qdiv0-publish` run: the fifth npm Trusted-Publisher record on npmjs.com (flagged in publish.yml).
P4 + P5 landed and green (E13–E15). P4: `publish.yml` gained the `qdiv0-publish` job chained `needs: [pi-publish]` (mirror of nan-publish), the `.changeset/1124-qdiv0-preset-package.md` intent declares the four touched packages, the CHANGELOG.md companion row + the package CHANGELOG exist, the rendered package counts read 14 (README.md + docs/workflow/README.md) and the generated projection is refreshed, PACKAGES/CAPABILITIES/CONFIG/MIGRATION cover the new member, and `scripts/local-gate.ts` + `tests/typescript-patterns.test.ts` carry the qdiv0 member. P5: pi-core 429 pass, qdiv0 72 pass, nan 139 pass, pi-agentic 1054 pass, vendor-neutral 3 pass, the gate typecheck step covers all six packages, `version-parity-content` + `docs-generated-projection` + `unit-lineage` PASS, secret-scan/temp-hygiene/rigidity-review PASS. AC2 census clean. The relay's fresh-context final review ran at leg 5 (R1, receipt `external-verify.md`): **VERIFIED** — 0 blockers · 0 new advisories · 2 Known rows; implementation accepted. Remaining: the delivery ladder — push `feat/1124-qdiv0-preset-package`, open the PR with `Closes #1124` (the lint-verified changeset trains all four touched packages, nan as major), post the review receipt at the PR head. Optimization noted for the PR's docs commit: SPEC.md:276's `derive-model-facts` citation gains its package root (`packages/pi-qdiv0-agentic-workflow/scripts/…`) so `runner verify` reads clean (Known 1 in R1). AC5 remains partial until #1138's pi-core consumer lands (D3). Pre-existing environment gap (not this change): `root-suite` bails at `tests/bench-aot.test.ts` on the absent gitignored `packages/agentic-workflow/dist-compile/agentic-workflow` binary (reproduced at base).

## References

- Forge issue #1124 (this unit's tracked request; the PR closes it via `Closes #1124`)
- #388 — the nan companion + preset seam (the mirrored shape); #942 — the ladder rules; #444 — decision substrate (PR #1123); #1109 — pi-core extraction (PR merged 2026-12-27, satisfies the soft-order dependency)
- #1138 — the donation-consumer gap opened per D5 (blocked-by declared on #1124 natively): the Clef 2 donation's delivery (AC5) lands when #1138's consumer lands; P1/P2/P4 continue independently
- `docs/workflow/PACKAGES.md` (workspace + parity + publish channels), `docs/workflow/MIGRATION.md` (the breaking-rename note's home), `docs/workflow/CONFIG.md` (the `presetProfile` documentation)
- Pre-spec: `docs/pre-spec/2026-12-27-1124-qdiv0-preset-package.md` (ELICITATION CHECK PASS)
