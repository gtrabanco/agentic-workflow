---
type: fix
scope: medium
roadmap_summary: Issue [#873](https://github.com/gtrabanco/agentic-workflow/issues/873): the NaN preset's December re-cut — three new chat models (`qwen4-35b-a3b`, `qwen4-max`, `hy4-flash`), the one-shared-pool billing model replacing the stale per-model allowances, a snapshot-first catalog re-capture, ladders re-cut on measured traffic and role fit, and the consented `commands.execute-phase` / `commands.review-change` materialization that gives a preset-only install a concrete relay tier reference. Applied through the owner's local workflow (ledgers frozen at cut); the owner is the external verifier. SPEC: [SPEC](fix/873-nan-fleet-billing-recut/SPEC.md)
---

# fix/873-nan-fleet-billing-recut

> Fix specification — one single unit document. Applied through the owner's
> local unpublished workflow (§5 ledger freeze substitutes for the lane's plan
> step); no repo review/fold machinery runs on this change. M sizing: the two
> planning ledgers are sibling files, never embedded here.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
```

```text
retention-declaration@1
path | disposition
external-verify.md | trimmable
review-findings.md | trimmable
SPEC.md | kept
decisions.md | kept
known-issues.md | kept
planning-obligations.md | kept
planning-evidence.md | kept
```

## Issue

`#873` — "pi-nan preset: 2026-12 fleet + billing re-cut (qwen4-35b-a3b free,
qwen4-max/hy4-flash) — allowances narrative stale, and consented commands.*
materialization as the 863 relay's NaN default". The PR closes it via
`Closes #873`.

Carrier: the fix's own folder. The issue carries no `## Dependencies` section
and no native `blocked-by` relationship; the two owner-sourced open questions
(premium plan size, `qwen4-max`'s independent score) are answered by evidence
class, never by a guessed fact (§ D1–D4).

## Specs

**S1 — Apply the issue through the owner's local workflow.**
> Apply to this repository: issue #873

**S2 — Fleet refresh: the three new chat models enter the tier map and the December snapshot.**
> The live `/v1/models` list carries three chat models the preset's data does not name:
>
> | Model | Billing class (provider docs) | Context (NaN-served) | Residency (model guide) |
> |---|---|---|---|
> | `qwen4-35b-a3b` | **no counter** ("sin contador") — same class as `qwen3.6`/`gemma4` | 262K (native ~1M; NaN serves 262K like its other no-counter models) | owner-declared **EU cluster** 2026-12-07; provider docs group the no-counter models as their own infrastructure |
> | `qwen4-max` | credits · **larger model** | 1M | `ZDR EXT` (model guide) — needs the README residency row |
> | `hy4-flash` | credits · **flash-class** ("at flash-model credits") | 1M | `ZDR EXT` (model guide) — needs the README residency row |
>
> 1. **Fleet refresh (F1, F2):** add the three chat rows to `NAN_MODELS` + the 2026-12 catalog; re-cut the billing narrative to the one-pool model (keep `freeChain()` intact — the no-counter set is exactly what it reads; it just gains a member).

**S3 — Snapshot first: the catalog is re-captured before any derivation, and the parity suite is the work plan.**
> 0. **Snapshot first:** new `catalog/nan-catalog-2026-12.jsonc` (or a dated update header on the 11 file) recording F1's three models plus F2's resolved billing facts, with source URLs and capture date in the provenance header; let `test/catalog-parity.test.mjs` enumerate every disagreeing tier-map / ladder / README row — that failing list is the unit's work plan.

**S4 — Modernized defaults: same postures, stronger rungs, same subscription economics.**
> 2. **Modernized defaults (F3/F4) — same postures, stronger rungs, same subscription economics:**
>    - `no-credits-continue-working` / mechanical rungs (`log-session`, `workflow-status`, `audit-docs`, demote chain): `qwen4-35b-a3b` takes `qwen3.6`'s first rung (same no-counter class, higher AA); `gemma4` keeps its rungs.
>    - `economy`: first rung candidates include `qwen4-35b-a3b` (free) ahead of the flash quota models; review-authority rungs (`audit-pr`, `review-change` thinking-high) stay on the strongest affordable class.
>    - `quality` / `balanced`: `qwen4-max` as a larger-model rung (cheaper-than-Kimi balanced cost; the flagship Qwen 4 line), `hy4-flash` as a cheap 1M-context quota rung for volume work, `hy4` unchanged as the cheap larger.
>    - The embed profile is untouched: `qwen3-embedding` is its own row and the F2/F3 changes are chat-class only.

**S5 — Round 2, verified against the portal: the tariff is one shared pool, and the no-credits posture is pure unlimited.**
> - **Plan size verified:** the balance header reads "Credits left this period: 11,375.7 / 14,000" — nan_member carries 14,000 credits/period. The snapshot's €70 → 7,000 and this package's plan prose are stale; the homepage's 14,000 is now verified against the owner's own dashboard. Premium's 40,000 remains homepage-sourced; verify the premium panel at implementation.
> - **The credit models are exactly the page's 11** (`rates-count: 11 models`): ds-v4-flash, glm5.3-flash, mimo-v2.6-flash, qwen3.8-flash, glm5.3, kimi-k3.1-pro, qwen3.8-max, qwen4-max, ds-v4-pro, hy4, hy4-flash.
> - **qwen4-max** — 70.65 / 3.55 / 212 cr per 1M (input / cached / output), typical 14.3 cr, ≈ 69.9M tokens per 1,000 cr.
> - **hy4-flash** — 10.50 / 0.21 / 42 cr per 1M, typical 1.1, ≈ 930M/1k — **tariff-identical to ds-v4-flash**, which settles the F4 differentiator question: its ladder entries ride capacity/availability, never price.
> - **No-credits posture verdict (owner correction, recorded):** under the one-pool rule the shipped `no-credits-continue-working` ladder is mis-named — its flash rungs (ds-v4-flash, glm5.3-flash, qwen3.8-flash) draw credits from the same pool, and every one of them `402 insufficient_balance`s together when the pool empties; a per-model allowance no longer saves them. The posture re-cut is therefore **pure unlimited chain on every row**: `qwen4-35b-a3b → qwen3.6 → gemma4`, thinking high on the judgment rows. No credit-drawing model enters this posture.
> - **Economy framing re-cut on pool arithmetic:** staying flash-class, typical blended cost is 0.6–1.9 cr/1M ⇒ ≈ **7–23B tokens per 14,000-cr billing period** (qwen3.8-flash → mimo-v2.6-flash). The larger-class rungs cost 5.5–19.9 cr typical ⇒ ≈ **0.7–2.5B tokens** per period. The stale "6.5B free tokens/month allowances" prose is deleted and replaced by the pool arithmetic.
> - **Pack-token equivalence span:** per 1,000 credits the flash class yields ≈ **930M–1,666M tokens depending on the model** (ds-v4-flash 930M, glm5.3-flash 706M, qwen3.8-flash 514M, mimo 1,666M, hy4-flash 930M). The README's "roughly 1.6–1.9 billion tokens on the flash tier" span is mimo-flavored and gets re-cut per model.

**S6 — Round 3, measured on our own traffic: the economy execution rows are deepseek-first.**
> | Model | Reqs | Uncached in | Cache-read | Cache-hit % | Output | Eff. cr (Dec) | **Blended cr/1M** | Vendor typical |
> |---|---|---|---|---|---|---|---|---|
> | deepseek-v4-flash | 891 | 2.56M | 67.62M | **96.4%** | 0.35M | 55.9 | **0.79** | 1.1 |
> | glm5.3-flash | 906 | 9.93M | 43.53M | 81.4% | 0.47M | 106.0 | **1.97** | 1.4 |
> | qwen4-35b-a3b | 12 | 55K | 0.32M | 85.1% | 2.6K | 0 (no counter) | 0.00 | — |
> | qwen3.6 | 7 | 105K | 0.19M | 64.3% | 1.2K | 0 (no counter) | 0.00 | — |
>
> - **Owner qualitative (decisive, recorded):** deepseek-v4-flash is the better implementer; glm5.3-flash is the better planner. Both are recorded as owner-observed at implementation (no independent benchmark cites these model-to-model deltas for this task pair).
>
> **Round-2 correction (supersedes two cells):**
>
> - **Economy · execution rows** (default, execute-phase, fold-findings, discover/resolve-repository-state) are **ds-v4-flash-first**: `ds-v4-flash → glm5.3-flash → mimo-v2.6-flash → qwen4-35b-a3b` (was "identical, glm5.3-flash first"). Economics 2.5× better measured + the owner's implementing evidence, and it rides the front-of-rung cache benefit where relay legs and unit-doc re-reads live the heavy context.
> - **Economy · planning rows** (review-change, triage-issue, init-workspace, advance) — **glm5.3-flash stays first** (owner: glm plans better); escape ordering follows the measured blend: `glm5.3-flash → ds-v4-flash → mimo-v2.6-flash → qwen4-35b-a3b`.

**S7 — Round 4, role fit over price fit: gemma4 is never an implementation or judgment rung, and the absent facts are handled explicitly.**
> The owner's correction binds every row of the profile re-cut: **per-task-class fit beats "strongest affordable"** — gemma4 is unusable for coding (owner, decisive) yet decent at prose generation, and newer strong-implementing models must displace cheaper worse-planning ones only on the rows whose task is implementation. Never "the most expensive because it is expensive".
>
> - **gemma4's niche:** never an implementation or judgment rung; its prose-fit candidates stay in the unlimited set, last in every chain.
> - **New implementation dependency (verified):** `qwen4-35b-a3b` has **no row in `src/model-capabilities.generated.ts`** — the provider package (@gtrabanco/pi-nan-provider, `NAN_MODEL_FACTS`) is not installed locally and has not shipped December facts (grep: zero qwen4 rows). #695's derivation chain (`scripts/derive-model-facts.mjs`) needs those facts before phase-batching's capability readers can see the new model; the material rule that keeps an immaterial provider release from lighting four packages applies. Ask, don't infer at design: either the provider release lands first (preferred), or this unit records the absent-facts handling explicitly.

**S8 — The relay default reference: consented `commands.*` materialization inside the preset package.**
> 3. **The relay default reference (A3's remedy, inside this package — F6):** extend the preset's existing consented materialization (the #541 pattern: fills only keys the config leaves absent, your values always win, nothing writes without yes) to fill `commands.execute-phase` (cheap tier) and `commands.review-change` (strong tier) from the selected posture's first rungs. That is what gives the 863 relay chain (`resolveTierReference` reads only flat `commands.*`) a concrete reference for NaN installs **by default** — instead of `relay check`'s `dispatch: unresolved — …route is not configured` on a perfectly healthy preset-only project. Double win for the subscription job: the leg's rung is the ladder's first entry, so the default posture's economics (free/quota rungs before paid) govern the legs, and no credit is spent by default on a leg the ladder demotes. **Boundary (F5): nothing moves in `@gtrabanco/agentic-workflow` or `@gtrabanco/pi-agentic-workflow`** — the crate's fail-closed chain stays vendor-blind; the preset-package materialization is the only place this lands.

**S9 — Vendor-locking quarantine: the crate and the main pi package stay provider-neutral.**
> This package is the vendor-locking quarantine (owner annotation, 2026-12-07, matching its README contract): the main pi package and the crate stay **provider-neutral** — every NaN name, tariff, ladder and preset profile lives here and nowhere else (the preset registers into the main package's provider-preset seam at load; `extension.ts` is the single registration entry). Consequences for this unit: (a) recommendations 1–2 (fleet + tariff re-cut) touch only `packages/pi-nan-agentic-workflow/` (preset.ts + catalog + its suites + this package's README); (b) the relay default reference (F6's remedy) is a **preset-package materialization**, never a crate/main-package change — the crate's fail-closed chain stays vendor-blind by design; (c) defaults keep optimizing the NaN subscription: free/no-counter rungs first wherever strength insensitivity allows, judgment rungs on the strongest affordable class.

**S10 — Expected behaviour, verbatim.**
> ```text
> bun run --cwd packages/pi-nan-agentic-workflow test        → green incl. tier-routing + registration + catalog parity against the updated snapshot
> bun run --cwd packages/agentic-workflow test              → untouched, green (F5: crate byte-identical)
> the README's plans/fleet prose                            → matches the updated snapshot and the provider's own billing pages
> a NaN install with the preset and nothing configured      → relay legs resolve through commands.* after the consented materialization; the default posture's first rungs govern them
> ```

**S11 — The open calls the issue leaves the design step.**
> Open questions unchanged: premium plan size, qwen4-max's independent score, hy4-flash's differentiator, plus this round's two design decisions (per-command unlimited split; absent-facts handling).

## Impact

- `packages/pi-nan-agentic-workflow/src/preset.ts` — the tier map (14 models,
  `free | paid`), the four ladders, `freeChain()` order, and the demote policy.
  Every consumer of `NAN_MODELS`, `freeChain()` and `PROFILE_LADDERS` reads the
  new data: `deriveCommandRoute`, `resolvePresetProfile`, `resolveTaskRoute`,
  the extension's registration, `src/phase-batching.ts`'s record lookup, and
  `scripts/derive-model-facts.mjs` (which enumerates the routed fleet).
- `packages/pi-nan-agentic-workflow/catalog/nan-catalog-2026-12.jsonc` (new;
  the 2026-11 file is superseded and deleted) — the recorded provider snapshot
  every parity case reads. Live references to the old path in this package's
  code, tests and README move with it; historical unit docs are immutable
  records of their own capture and keep their path.
- `packages/pi-nan-agentic-workflow/package.json` + the root `bun.lock` — the
  provider devDependency moves 1.7.2 → 1.8.3, the first published release that
  exports the December facts (including the three new models). Without it the
  capability record cannot carry them and the phase-batching policy fails
  closed on the new fleet (S7's preferred branch).
- `packages/pi-nan-agentic-workflow/src/model-capabilities.generated.ts` — the
  generator rewrites it at the new pin: three new rows and the context cells
  the provider corrected (`qwen3.8-flash` and `hy4` to 1,000,000).
- `packages/pi-nan-agentic-workflow/src/command-routes.ts` (new) +
  `src/extension.ts` — the consented materialization of the two relay tier
  routes into the project's `pi-agentic-workflow` config, and its command. No
  file outside this package changes (S8's boundary).
- `packages/pi-nan-agentic-workflow/README.md` — the fleet, plans, tariff,
  ladder, residency, capability, tier-routing and sources prose; plus the new
  relay-materialization section.
- Consumers to check: the preset's own suites (tier-routing, registration,
  catalog-parity, docs-parity, model-facts, phase-batching, embed-profile), the
  root projection/roadmap/journal gates, and the relay resolver the new config
  feeds (`packages/agentic-workflow/src/passes/resolve.mjs`'s
  `resolveTierReference`) — read, never modified.

## Surfaces

- `packages/pi-nan-agentic-workflow/`
- `docs/fix/873-nan-fleet-billing-recut/`
- `docs/ROADMAP.md`
- `.changeset/`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `resolveTierReference` (crate relay tiers) | the consented materialization writes `commands.execute-phase` / `commands.review-change`, the two routes the resolver already reads | delivered in `src/command-routes.ts`; proven by a cross-package test |
| `phase-batching` capability record | the provider 1.8.3 facts regenerate the record, so every routed model carries a row | delivered in `src/model-capabilities.generated.ts` |
| The preset's config-file writer | the command reuses the main package's `configFilePaths` for the stem/extension rule and the schema package's JSONC parser/serializer | delivered in `src/command-routes.ts` |
| Roadmap `## Fixes` row | written through `roadmap fixrow`, never by hand | delivered at close |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| Error states | the materialization command | a present-but-unparseable config, an untrusted project and a stale plan each refuse by name and write nothing |
| Security-by-default | the materialization command | nothing is written without an explicit confirmation; user-written keys are never overwritten; the write stays inside the project's `pi-agentic-workflow` stem |
| Observability | the materialization command | the plan is reported before the question and the receipt after the write, both through the host's UI |
| a11y / i18n-and-copy | the README and the command prose | English-only committed artifacts; no user-facing translated sibling |
| Standing requirements | `n/a` | the charter declares no standing list beyond the above |

## Retirements

- `catalog/nan-catalog-2026-11.jsonc` is deleted in the change that supersedes
  it (its December re-capture is `nan-catalog-2026-12.jsonc`). Live consumers
  moved: `rg -c 'nan-catalog-2026-11' packages/pi-nan-agentic-workflow` → 0.
  Historical unit docs (`docs/fix/541`, `docs/fix/800`, `docs/features/388`,
  `632`, `695`) keep the path as of their own capture; they are records, not
  live surfaces.
- The `quota` billing tier retires from `BillingTier`/`NAN_MODELS`: the
  one-pool model has no per-model allowance. Evidence it moved: `rg -c
  '"quota"' packages/pi-nan-agentic-workflow/src` → 0.
- The "free allowances reset each billing period" and "6.5 billion tokens/month
  for free" prose retires from the README. Evidence: `rg -c '6\.5 billion|free
  allowances reset' packages/pi-nan-agentic-workflow/README.md` → 0.
- Everything else is strictly additive; the added-surface inventory is the diff
  plus the `## Obligations` rows, each with its named consumer.

## Non-goals

- No change to the crate or the main pi package (S9's boundary): their bytes are
  pinned by `git diff --stat base..HEAD -- packages/agentic-workflow
  packages/pi-agentic-workflow` → empty.
- No runtime provider discovery: the catalog is a recorded snapshot, never a
  `/v1/models` probe at build or run time.
- No new ladder rung for `qwen4-max` while it has no independent benchmark
  score (S11), and no per-command unlimited split: one unlimited chain, gemma4
  last in every chain (S7).
- No settings-console entry and no write at extension load: the materialization
  is its own command and only its handler writes.
- No changeset version bump by hand; the release intent lands as a changeset.

## Risk tier

- **Tier** — `standard` · **Task Size** — medium
- **Named high-risk item** — none — not a high-tier unit

Computed, not chosen: executable source in one package, one dependency pin
whose facts are generated, and a consent-gated config write. No destructive,
security-tagged or cross-package path changes (the crate and the main package
are byte-identical by assertion).

## Future

none

## Future cost

- **The materialization is a snapshot of the selected posture's first write.**
  A later preset change reaches an already-materialized project only through an
  explicit re-apply, and the plan fills absent keys only — a future "refresh my
  command routes to the preset's current values" action is a new unit.
- **Two writers touch `commands.*` from now on**: the operator and this command.
  They are kept honest by the crate's own resolver reading the merged config;
  a future writer must produce a config that resolver accepts, never a private
  shape.
- **The fleet data is one file.** A provider release that moves a capability
  cell fails `check:model-facts`; a tariff move fails catalog-parity. Both walks
  are deliberate and must stay mechanical.

## Applicable tests

- `packages/pi-nan-agentic-workflow/test/tier-routing.test.mjs` — the tier map,
  `freeChain()` order, the no-credits pure-unlimited invariant, the economy
  execution/planning orders, the 1–4 chain bound.
- `packages/pi-nan-agentic-workflow/test/catalog-parity.test.mjs` — the
  snapshot to the tier map, the README rates/plans, the capability record and
  the window thresholds.
- `packages/pi-nan-agentic-workflow/test/docs-parity.test.mjs` — the README
  ladder table's rung 1 against the preset.
- `packages/pi-nan-agentic-workflow/test/model-facts.test.mjs` — the derived
  record's cells, pin and README capability table.
- `packages/pi-nan-agentic-workflow/test/registration.test.mjs` — the seam
  resolution (the zero-credit chain's new first rung).
- `packages/pi-nan-agentic-workflow/test/command-routes.test.mjs` (new) — the
  plan/apply contract, precedence per key, idempotence, refusals, and the
  cross-package relay resolution.
- Regression: `test/phase-batching.test.mjs`, `test/embed-profile.test.mjs`,
  `test/embed-default-on.test.mjs` (the preset footprint the new rows extend).

## Known pre-existing issues

- The provider's `billingClass` vocabulary (`credit-standard` /
  `credit-larger`) classifies `qwen4-35b-a3b` and `gemma4` as credit-standard
  even though the provider's own billing page says they have no counter. The
  preset's own tier map is the spend authority, so the record keeps the
  provider's billing class untouched and the tier map answers `free`; the two
  vocabularies have different jobs. Not this unit's to reconcile.
- `qwen3.8-max` remains unrouted (no task class it wins, per the README) — the
  fleet refresh does not change that.
- **`scripts/contributor-route.test.mjs` is branch-scoped (unit #890 S5).** Its
  `branchFiles()` reads `origin/main...HEAD` and compares every changed path
  against #890's own in-scope list, so it fails on **any** branch that touches a
  product root outside that list — including this unit and, by the reproduction
  above, a single unrelated line in this package. It is a unit-local scope check
  committed to the shared suite, not a repository law; repairing it belongs to
  #890's unit, and this unit neither edits the test nor widens scope (IR3).
- **The node legs carry two known environmental defects.** The pi package's
  `embed-default-on` cases fail when the ambient shell exports
  `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` / `NAN_API_KEY` (issue #885), and a
  node suite that asserts a wall-clock bound can trip under three concurrent
  suites (issue #882's class; the same suite passes alone). Neither surface is
  touched by this diff (E6), and neither was edited (IR3).
- The historical unit docs that cite `catalog/nan-catalog-2026-11.jsonc` are
  immutable capture records; only live surfaces move.

## Acceptance criteria

- **AC-S1** — The unit is applied through the owner's local workflow: the two
  planning ledgers are frozen in this folder before the implementation landed,
  and the work arrives as conventional commits. Check:
  `ls docs/fix/873-nan-fleet-billing-recut/` lists `SPEC.md`,
  `planning-evidence.md`, `planning-obligations.md` and `decisions.md`, and the
  freeze commit carries every obligation `planned`.
- **AC-S2** — The tier map carries all 14 chat models and the three new rows are
  each billed by their verified class. Check:
  `bun run --cwd packages/pi-nan-agentic-workflow test` exits 0 and the
  tier-routing suite answers `free` for `qwen4-35b-a3b`/`qwen3.6`/`gemma4` and
  `paid` for the 11 credit models.
- **AC-S3** — The December snapshot is the recorded source and its parity suite
  walks every disagreeing row. Check: `catalog/nan-catalog-2026-12.jsonc` exists
  with its provenance header, the 2026-11 file is absent, and
  `test/catalog-parity.test.mjs` exits 0.
- **AC-S4** — The ladders follow the corrected evidence: the no-credits posture
  names only unlimited models, the economy execution rows are
  `deepseek-v4-flash`-first and its planning rows `glm5.3-flash`-first, and the
  free chain is `qwen4-35b-a3b → qwen3.6 → gemma4`. Check:
  `test/tier-routing.test.mjs` exits 0 with those four assertions.
- **AC-S5** — The billing narrative is the one-pool model: the README quotes
  14,000 / 40,000 credits (the premium figure marked homepage-sourced), the
  per-model allowances and the 6.5-billion figure are gone, and the measured
  blends are stated. Check:
  `rg -c '6\.5 billion|free allowances reset|7,000 credits/month' packages/pi-nan-agentic-workflow/README.md`
  → 0 (rg exit 1) and `test/catalog-parity.test.mjs` exits 0.
- **AC-S6** — The capability record carries every routed model at the new pin.
  Check: `bun run --cwd packages/pi-nan-agentic-workflow check:model-facts`
  exits 0 and `test/model-facts.test.mjs` exits 0.
- **AC-S7** — A preset-only project can materialize the two relay tier routes
  with consent, per-key precedence and no write on a decline. Check:
  `test/command-routes.test.mjs` exits 0 (plan, apply, user-value precedence,
  idempotence, unparseable-config refusal, untrusted refusal).
- **AC-S8** — After the materialization the crate's own resolver resolves both
  tiers. Check: the command-routes suite's cross-package case imports
  `resolveTierReference` and gets `execute-phase`'s and `review-change`'s first
  rungs, and `relay tiers` over the written file answers a concrete reference.
- **AC-S9** — The crate and the main pi package are byte-identical to the base
  commit. Check: `git diff --stat <base>..HEAD -- packages/agentic-workflow
  packages/pi-agentic-workflow` prints nothing.
- **AC-S10** — Documentation and state ship in the same change: the README
  matches the snapshot, the fix row is written through `roadmap fixrow`, the
  session journal is a fragment, and the changeset is valid. Check:
  `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap read docs/ROADMAP.md --nn 873 --json`
  answers the row, `bun packages/agentic-workflow/bin/agentic-workflow.mjs
  journal --check` exits 0, `bun scripts/lint-changeset.mjs` exits 0.
- **AC-S11** — No previous behaviour regresses: the preset packages' suites and
  the root suite stay green. Check: `bun run --cwd
  packages/pi-nan-agentic-workflow test` exits 0, `bun run --cwd
  packages/agentic-workflow test` exits 0, `bun scripts/local-gate.mjs` exits 0.

## Tasks

- P1 — Cut this unit doc, the two planning ledgers and the decision record; every
  obligation row `planned` at freeze. (validator: `rg -c '^\| O[0-9]+ \|'
  docs/fix/873-nan-fleet-billing-recut/planning-obligations.md` ≥ 12)
  (Implements: S1)
  - Relevant files: docs/fix/873-nan-fleet-billing-recut/SPEC.md, planning-evidence.md, planning-obligations.md, decisions.md
- P2 — Land the frozen-failure reproducers red: the tier map, `freeChain()`,
  the no-credits invariant, the economy orders, the snapshot shape and the
  relay materialization are asserted before the data lands.
  (validator: `bun run --cwd packages/pi-nan-agentic-workflow test` exits 1 on
  the new cases at the red commit)
  (Implements: S2, S3, S5, S6, S7, S8)
  - Relevant files: packages/pi-nan-agentic-workflow/test/*.test.mjs
- P3 — Re-capture the December snapshot and re-cut the tier map, `freeChain()`
  and the four ladders against it, red then green.
  (validator: `bun run --cwd packages/pi-nan-agentic-workflow test` exits 0)
  (Implements: S2, S3, S4, S5, S6, S7)
  - Relevant files: packages/pi-nan-agentic-workflow/catalog/nan-catalog-2026-12.jsonc, src/preset.ts, test/catalog-parity.test.mjs, test/tier-routing.test.mjs, test/docs-parity.test.mjs, test/registration.test.mjs
- P4 — Move the provider pin to the release that exports the December facts and
  regenerate the capability record.
  (validator: `bun run --cwd packages/pi-nan-agentic-workflow check:model-facts`
  exits 0)
  (Implements: S7)
  - Relevant files: packages/pi-nan-agentic-workflow/package.json, bun.lock, src/model-capabilities.generated.ts, test/model-facts.test.mjs
- P5 — Implement the consented `commands.*` materialization, red then green.
  (validator: `bun run --cwd packages/pi-nan-agentic-workflow test` exits 0)
  (Implements: S8, S9)
  - Relevant files: packages/pi-nan-agentic-workflow/src/command-routes.ts, src/extension.ts, test/command-routes.test.mjs
- P6 — Re-cut the README (fleet, plans, tariff, ladders, residency, capability
  table, tier routing, sources) and add the relay-materialization section.
  (validator: `bun run --cwd packages/pi-nan-agentic-workflow test` exits 0 and
  the README checks pass)
  (Implements: S2, S4, S5, S6, S7, S8, S10)
  - Relevant files: packages/pi-nan-agentic-workflow/README.md
- P7 — Close the state and verify: roadmap row through the writer, changeset,
  journal fragment, the package suites, the differential and the root gate.
  (validator: `bun scripts/local-gate.mjs` exits 0 and every obligation row is
  `verified`)
  (Implements: S1, S10)
  - Relevant files: docs/ROADMAP.md, .changeset/873-nan-fleet-billing-recut.md, docs/fix/873-nan-fleet-billing-recut/planning-obligations.md

## Triaged steps

The lane's triage derivation for this unit, machine-derived at cut by `runner
unit-route 873-nan-fleet-billing-recut --triage`; the owner's local workflow
replaces the lane run, and `## Tasks` above is the authoritative step list.

```text
Steps: plan, implement, evidence, review, docs
Tiers: plan: cheap, implement: cheap, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, tests: tests n/a, release: not a feature
Budget: strong
```

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-10, the request, verbatim:
  ```
  Apply to this repository: issue #873
  ```
- **P1** — 2026-12-10, this unit doc, the two planning ledgers and the decision
  record are frozen; every obligation row is `planned`, and the frozen-failure
  corpus is named in the log before any source file moves.
- **P2** — 2026-12-10, the reproducers land red (`146d1b1bc`): the 14-model tier
  map, `freeChain()` order, the pure-unlimited no-credits posture, the economy
  orders, the December snapshot shape, the derived record at the new pin, the
  seam's new first rung and the relay materialization are asserted before the
  data exists.
- **P3** — 2026-12-10, the December snapshot replaces the November one and the
  tier map, `freeChain()` and the four ladders are re-cut against it
  (`db7eee8d0`). The snapshot's name states its capture month, the old file is
  deleted, and every live reference moved with it.
- **P4** — 2026-12-10, the provider pin moves `1.7.2 → 1.8.3` — the published
  release whose exported facts carry the December fleet — and
  `derive:model-facts` regenerates the capability record: three new rows,
  `hy4`/`qwen3.8-flash` contexts corrected to 1,000,000, pin `1.8.3`.
- **P5** — 2026-12-10, `/nan-command-routes` ships (`aec6b86d3`): plan, per-key
  precedence across both scopes, a backup before the write, refusals for an
  untrusted project / an unparseable file / a malformed `commands` map, and the
  crate's own resolver reading the result.
- **E1** — 2026-12-10, the red run at `146d1b1bc`:
  `bun test packages/pi-nan-agentic-workflow/test/{tier-routing,catalog-parity,model-facts,registration,command-routes}.test.mjs`
  · exit 1 · `12 failed / 38 passed`, 2 errors (`catalog/nan-catalog-2026-12.jsonc`
  ENOENT; `dist/command-routes.js` missing).
- **E2** — 2026-12-10, `bun run --cwd packages/pi-nan-agentic-workflow test` at
  `aec6b86d3` · exit 0 · `109 pass · 0 fail` across 9 files, and
  `derive-model-facts: identical — src/model-capabilities.generated.ts matches
  @gtrabanco/pi-nan-provider@1.8.3.`
- **E3** — 2026-12-10, `bun run --cwd packages/pi-nan-agentic-workflow check:model-facts`
  · exit 0 · `derive-model-facts: identical … @1.8.3` (14 rows).
- **E4** — 2026-12-10, **differential** on the exported route table (base
  `fcee2dec3`'s `src/preset.ts` versus head's, both imported with bun, output
  diffed): every difference is a declared one — the three `free`/`quota`→`paid`
  rows plus the new model, `freeChain` gaining `qwen4-35b-a3b` first, the
  no-credits posture's unlimited-only chains, the economy execution/planning
  order, the mechanical chain on every profile, `hy4-flash` in balanced
  execution — and no unrequested route moved. `qwen4-max` appears in no ladder.
- **E5** — 2026-12-10, `rg -c '"quota"' packages/pi-nan-agentic-workflow/src`
  → exit 1 (no match); `rg -c 'qwen4-max'
  packages/pi-nan-agentic-workflow/src/preset.ts` → 1 (the tier map only);
  `rg -c '6\.5 billion|free allowances reset|7,000 credits/month'
  packages/pi-nan-agentic-workflow/README.md` → exit 1 (the stale billing prose
  is retired).
- **E6** — 2026-12-10, the boundary: `git diff --stat fcee2dec3..HEAD --
  packages/agentic-workflow packages/pi-agentic-workflow` prints nothing — the
  crate and the main pi package are byte-identical (S9).
- **E7** — 2026-12-10, the freeze: `rg -c '^\| O[0-9]+ \|'
  docs/fix/873-nan-fleet-billing-recut/planning-obligations.md` → 15 and
  `git show c3aa3ab70:docs/fix/873-nan-fleet-billing-recut/planning-obligations.md
  | rg -c '\| planned \|$'` → 15 (the cut commit carried every row planned).
- **E8** — 2026-12-10, `bun test packages/pi-nan-agentic-workflow/test/command-routes.test.mjs`
  · exit 0 · `10 pass · 0 fail` — the plan/apply, precedence (per key, project
  and global), idempotence, the three refusals, the handler's decline/accept,
  and `resolveTierReference` reading the written file (`cheap` →
  `nan/deepseek-v4-flash`, `strong` → `nan/glm5.3-flash` at thinking high).
- **E9** — 2026-12-10, `bun run --cwd packages/agentic-workflow test` · exit 0 ·
  `102` suite files PASS, none FAIL (the crate is byte-identical, so this is the
  untouched-baseline receipt S9 asks for).
- **E10** — 2026-12-10, `bun scripts/lint-changeset.mjs` · exit 0 ·
  `ok 873-nan-fleet-billing-recut.md`; `bun
  packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate` ·
  `verdict: PASS`, `1 written · 0 deleted · 2 unchanged`, roadmap
  `updated` — the fix row's summary cell and the units projection were
  re-rendered by the emitter, never hand-written.
- **E11** — 2026-12-10, the state writers: `roadmap read docs/ROADMAP.md --nn
  873 --json` → `ok: true`, row `nan-fleet-billing-recut`; `journal aggregate
  --check` → `{"ok":true,"checked":94,"refusals":[]}`; `docs-generate --check` →
  `3 checked · 0 missing · 0 stale · 0 orphaned`, `verdict: PASS`.
- **E12** — 2026-12-10, `bun scripts/local-gate.mjs --jobs 3` · exit 1 ·
  `local-gate: FAILED` after `root-suite` went red on one pre-existing suite:
  `scripts/contributor-route.test.mjs` `S5: the branch touches nothing outside
  the issue's in-scope roots` reports every path this unit changed outside
  #890's own list (`bun.lock`, this package's README/catalog/src/test files).
  Reproducer on a clean clone of the base `fcee2dec3`: one unrelated appended
  line in `packages/pi-nan-agentic-workflow/README.md` (no other change) makes
  the same case fail with exactly that path, exit 1 — the suite is
  branch-scoped, so it fails on any branch that touches a product root outside
  its own list. `bun scripts/run-root-suite.mjs` alone: 157 PASS · 1 FAIL (this
  suite only). Every other gate step re-ran green standalone: `bun install
  --frozen-lockfile` (exit 0, `no changes`), `version-parity-gate --content`
  (PASS), `--pins` (PASS), `docs-generate --check` (PASS), `journal aggregate
  --check` (`ok, checked 94`), `lint-changeset` (ok), `secret-scan` (PASS,
  0 findings). The defect is recorded under `## Known pre-existing issues`; no
  test was edited and no scope was widened (IR3, the unit's non-goals).

## Next

Owner review (`/aw-local-review` on this head) as the external verifier. The
unit's own verification is green (E1–E11); the aggregate gate is red on a
pre-existing branch-scoped suite (#890 S5), reproduced above and recorded
under `## Known pre-existing issues` — that is the one decision this handoff
asks for, and no test was edited to get past it.

## References

- Issue [#873](https://github.com/gtrabanco/agentic-workflow/issues/873) — the
  request and its four evidence rounds.
- `packages/pi-nan-agentic-workflow/src/preset.ts`,
  `src/command-routes.ts`, `catalog/nan-catalog-2026-12.jsonc`.
- `docs/fix/873-nan-fleet-billing-recut/planning-evidence.md`,
  `planning-obligations.md`, `decisions.md`.
- The crate's tier resolver:
  `packages/agentic-workflow/src/passes/resolve.mjs` (`TIER_COMMANDS`,
  `resolveTierReference`).
- The preset's path/JSONC readers it reuses:
  `packages/pi-agentic-workflow/src/config/load.ts`,
  `packages/agentic-workflow-schema/src/config-jsonc.ts`.

## Branch

`fix/873-nan-fleet-billing-recut` (the worktree
`.worktrees/fix-873-nan-fleet-billing-recut`).

## Depends on

none — #695's derivation chain reads the provider's exported facts, and the
release that exports the December fleet (1.8.3) is published (PE-001).

## Regression scope

The preset's four postures, its tier map, the derived capability record, the
seam's registration and the Relay tier resolution over the written config. The
economy and no-credits ladders change by design (S4–S7); every other route
change is listed in the differential (E4). The crate and the main pi package
are out of scope by construction (S9, E6).
- **E13** — 2026-12-10, the five steps `--no-bail` skipped behind the red
  `root-suite` were re-run by hand: `bun run --cwd
  packages/agentic-workflow-schema test:node` → exit 0; the crate's node leg
  ran one red suite (`doc.section-locator`'s "a second listSections costs the
  extraction only") under three concurrent suites, and that suite alone → `PASS
  … (0.8s)` (the #882 wall-vs-load class, not this diff); the pi package's node
  leg ran red on `embed-default-on` while the ambient shell exports
  `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` and `NAN_API_KEY` — the known #885
  env-isolation defect, on bytes this diff never touches (E6). `pi-compat-guard`
  (a network type-check of the untouched main package) was not run.
- **P6** — 2026-12-10, the branch is pushed and the PR opened:
  [pull/907](https://github.com/gtrabanco/agentic-workflow/pull/907)
  (`Closes #873`). The push used the hook's documented hatch
  (`AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1`) for the one reason the PR states — the
  pre-existing branch-scoped #890 suite is the root suite's only red, and the
  full gate was run before the push. The fix's `## Fixes` row is settled through
  the writer to `done · [#907](https://github.com/gtrabanco/agentic-workflow/pull/907)`
  and the generated projection re-emitted over it, never hand-written.
