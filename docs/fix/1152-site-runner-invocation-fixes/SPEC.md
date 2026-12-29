---
type: fix
scope: standard
---

# fix/1152-site-runner-invocation-fixes

> Fix specification — one single unit document. The documentation site teaches
> three defects a reader hits on his first visit: the site's pages print the
> symbolic `runner <subcommand>` form a shell cannot run, the Spanish locale
> the config declares ships zero translated pages, and four `flowchart LR`
> diagrams scale below readability. Owner-reported at
> [#1152](https://github.com/gtrabanco/agentic-workflow/issues/1152).

<!-- Provenance stamp — field set owned by
     `packages/agentic-workflow-schema/src/doc-provenance.ts` (`doc-provenance@1`). -->

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"GLM 5.3 Flash","version":"unlimited:z.ai/glm-5.3-flash"},"reasoning_effort":"max"}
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
adjudications.md | kept
```

## Issue

[#1152](https://github.com/gtrabanco/agentic-workflow/issues/1152) — the PR
closes it via `Closes #1152` in the body.

## Specs

**S1 — the site must teach a runnable command, never the symbolic `runner` form.**
> En la web hay un fallo en la página principal para comprobar el "setup-env"
> pone "runner setup-env --check". "runner" no existe, tiene que ser algo como
> "bunx -y @gtrabanco/agentic-workflow@canary setup-env --check" siempre si es
> canary donde está disponible y "latest" si está disponible en la versión
> estable. Debería haber docs para canary y para la versión estable de modo que
> la gente pueda consultar las novedades según la versión que tenga. Pero
> "runner" no existe, alguien no puede correr ese comando literalmente.

**S2 — the wide diagrams must be readable at the page's content width.**
> El esquema que se ve en
> https://agwo.party/docs/next/guides/first-feature/#the-lane-flow-at-a-glance,
> es demasiado pequeño

**S3 — the site's Spanish locale must actually read as Spanish.**
> El sitio en español está solo muy parcialmente traducido, usa gemma4 para
> textos

## Impact

- **Callers of what changes:** every visitor of agwo.party's landing, install,
  guide, receipt and who-is-this-for pages (S1); the six diagram-carrying pages
  (S2); the site's two consultable trees for the Spanish locale (S3).
  `InstallWizard.astro` is the landing page's first command surface.
- **Consumers:** the `site-doctor` gate gains one check (`runner-commands`), so
  a future page that re-teaches the symbolic form fails the gate by name; the
  gate's sibling suite pins it.
- **Mentions that stop being true:** the pages' own prose that said
  `runner …` (replaced in the same edit). No doc outside `apps/site` teaches
  these commands to shell readers (the containment check's scope); README/
  CONTRIBUTING keep the symbolic form as the authoring-checkout citation — out
  of scope, named in Non-goals.
- **Version-channel truth (checked, not assumed):** `@gtrabanco/agentic-workflow`
  dist-tags — `latest: 5.0.0`, `canary: 5.1.0-canary.20261227.2`. Live probes:
  `bunx -y @gtrabanco/agentic-workflow@latest setup-env --help` exits 0;
  `@latest elicitation/unit-doc/unit-route/review-receipt/gate-receipt/flow/
  workflow-status --help` all exit 0; `@latest version-parity-gate` is refused
  (`EDIT REFUSAL — Unknown service: version-parity-gate — this install is …@5.0.0
  … Check the pin in the runner-contract skill's references/RUNNER.md, or set
  AGENTIC_WORKFLOW_RUNNER to a crate that carries the service.`); `@canary
  version-parity-gate --help` exits 0.

## Surfaces

- apps/site
- scripts/site-doctor.mjs
- tests/site-doctor.test.ts

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `site-doctor` gate inventory | one new check id `runner-commands` in the fixed check set, wired in `audit()` and the report block | `scripts/site-doctor.mjs` |
| the gate's sibling suite | red-first cases pinning the new refusal and its clean pass | `tests/site-doctor.test.ts` |
| the local gate | no wiring change — the `site-doctor` step already runs every check | n/a |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| i18n-and-copy | every site page in the `es/` tree | seven committed Spanish pages written and built (not machine stubs); English stays the root locale, `es` the first translation |
| a11y | the six diagrams | `TB` orientation keeps every label inside the content column at native size; `role="img"` labels unchanged |
| error states | the stable tree's release page | the canary-only service is taught with its real refusal text so the reader self-repairs |
| observability | the gate | the new check reports through the fixed text block, one line per check, FINDING lines in path order |

## Retirements

`rg -n "\brunner (setup-env\|elicitation\|unit-route\|unit-doc\|review-receipt\|gate-receipt\|version-parity-gate)" apps/site/src/content apps/site/src/components` resolves to **only the one named in-pi mapping mention** (guides/install.md, citing `RUNNER.md` §runner-mapping@1) after the change — the symbolic command-as-shell-command form leaves the site pages entirely. Nothing else retires; no surface loses its consumer.

## Non-goals

Not in scope: README/CONTRIBUTING wording (they cite the symbolic form inside
the authoring checkout where `AGENTIC_WORKFLOW_RUNNER` resolves it — a
different audience with a different invocation); the pi package's bundled skill
prose; launchers other than bunx in the site's code fences (npx/pnpm stay
documented at their owner, `RUNNER.md` — the site links, never duplicates);
machine-translating derived pages (`reference/skills.md`, `whats-new.md`,
`reference/packages.md`, `reference/tier-cost.md`, `reference/migration-notes.md`
are emitted at build from catalogs — their Spanish rendering stays the fallback
notice; a future unit decides the mechanism, recorded under Future).

## Risk tier

- **Tier** — `standard` · **Task Size** — understood=true, contained_risk=contained, resumable_from_diff=true, ceremony=unit-doc, verification=gates
- **Named high-risk item** — none — not a high-tier unit

## Future

- 2026-12-28 — the derived pages' Spanish rendering (machine translation at
  build, or translated catalogs) — status `open`. This unit ships the seven
  committed pages in Spanish and leaves the derived builds on the fallback
  notice; a later unit decides the mechanism.

## Future cost

- The `es/` tree adds seven pages a future guide edit should keep coherent —
  `site-coverage`'s sidebar-owner scan already reads the whole docs tree, so a
  new page there is refused until its sidebar row exists (wired, no new gate).

## Applicable tests

`bun test tests/site-doctor.test.ts` (two new cases pin the `runner-commands`
check, red-first), `bun scripts/site-doctor.mjs` over the built dist (the
shipped tree), `bun run --cwd apps/site build` (the six diagrams + the es tree
compile clean), and the suite's shipped-tree case asserting the whole gate
stays green.

## Known pre-existing issues

- The built site's mermaid figures render at HEAD (six `<figure class="beoe mermaid">`
  in dist/docs/next/) — the S2 defect is layout (a 1820px-wide `flowchart LR`
  scaled into the content column), not a missing render. affects: this unit's
  S2 scope only.
- The Spanish locale currently serves English fallback for every page (only
  sidebar labels were translated in astro.config.mjs). affects: this unit's S3
  is exactly its repair.
- `runner` also appears in `docs/workflow/SETUP.md`, `AGENTS.md` and skill
  prose — inside the authoring checkout, where the vehicle arms it. Does-not-affect: this unit (different audience, different invocation surface; the issue's
  scope is the public site).
- The full (network) gate's `pi-compat-guard` step E404s installing
  `@gtrabanco/pi-core@5.0.3` — the embedded internal package is `private: true`
  and registry-unpublished since the embed train (PR #1137), and the guard's
  scratch copy of the pi manifest carries it in `devDependencies`. Affects: does-not-affect this unit's diff — reproduced at `origin/main` in a scratch
  (identical manifest and guard, 2026-12-29), so it is a pre-existing setup
  defect riding the embed train, disclosed here and filed separately.

## Tasks

```text
path-protection-plan@1
freeze-after: none
kind | path | justification
created | tests/site-doctor.test.ts rows (two added cases) | The new check's red-first corpus: the two cases land observed RED (the gate script does not answer the `runner-commands` check id yet) before the implementation commit; no existing case is edited — the shipped-tree case's "gate exits 0" expectation is unchanged and satisfied again by the green build.
```

- P1 — RED first: append the two `runner-commands` cases to the gate's sibling suite and observe them fail (validator: `bun test tests/site-doctor.test.ts` exits 1 naming `runner-commands`)
  (Implements: S1)
  - Relevant files: tests/site-doctor.test.ts
- P2 — Implement the check: `runner-commands` in `scripts/site-doctor.mjs` — scan the committed site prose (markdown + the wizard island) for the literal `runner <service>` command form inside fenced blocks and inline code, refuse naming file, line and the offending text; the in-pi mapping mention and the `bunx …` launcher form pass (validator: `bun test tests/site-doctor.test.ts` exits 0 with the two new cases green and the shipped-tree case green)
  (Implements: S1)
  - Relevant files: scripts/site-doctor.mjs, tests/site-doctor.test.ts
- P3 — Rewrite the pages' command surfaces per version: InstallWizard's verify step becomes a channel step (Pi inside Pi / launcher outside) so no tag is named on the landing; install.md, who-is-this-for.md, receipts-and-gates.md, gate-lifecycle.md, first-feature.md, lane-flow.md re-taught at the `…@latest` form; release.md and release-train.md teach `version-parity-gate` with `@canary` and quote the real `@latest` refusal text — the two surfaces the owner's canary-or-latest rule cuts on (validator: `rg -n "\brunner (setup-env\|elicitation\|unit-route\|unit-doc\|review-receipt\|gate-receipt\|version-parity-gate)" apps/site/src/content apps/site/src/components` finds only the one in-pi mention; `bun run --cwd apps/site build` exits 0)
  (Implements: S1)
  - Relevant files: apps/site/src/components/InstallWizard.astro, apps/site/src/content/docs/guides/install.md, apps/site/src/content/docs/guides/first-feature.md, apps/site/src/content/docs/guides/release.md, apps/site/src/content/docs/guides/receipts-and-gates.md, apps/site/src/content/docs/reference/gate-lifecycle.md, apps/site/src/content/docs/reference/release-train.md, apps/site/src/content/docs/reference/lane-flow.md, apps/site/src/content/docs/start/who-is-this-for.md
- P4 — Re-shape the wide diagrams: the four `flowchart LR` fences that measure 1067–1820px wide move to `TB` (first-feature, gate-lifecycle, release, release-train); `architecture.md` (TB, 1023×680) and `lane-flow.md` (TB, 183×798) already fit and stay (validator: the built figures' viewBox widths sit inside the content column for the four changed pages)
  (Implements: S2)
  - Relevant files: apps/site/src/content/docs/guides/first-feature.md, apps/site/src/content/docs/guides/release.md, apps/site/src/content/docs/reference/gate-lifecycle.md, apps/site/src/content/docs/reference/release-train.md
- P5 — Write the Spanish pages: the `es/` siblings for start/introduction, start/who-is-this-for, guides/install, guides/first-feature, guides/receipts-and-gates, guides/recover-stuck-lane, guides/release — the seven committed pages a Spanish reader reaches first — with the runnable commands carried byte-identical and each page resolving its sidebar row (validator: the built `/es/` tree serves Spanish text on all seven (spot-check a heading and a body phrase per page); `bun scripts/site-doctor.mjs` site-coverage exits clean)
  (Implements: S3)
  - Relevant files: apps/site/src/content/docs/es/
- P6 — Verification: rebuild, run the whole gate suite, run site-doctor over dist, spot-check the stable release page's refusal text and the four diagrams' viewBox widths (validator: `bun run --cwd apps/site build` exits 0; `bun test tests/site-doctor.test.ts` exits 0; `bun scripts/site-doctor.mjs` verdict PASS)
  (Implements: S1, S2, S3)
  - Relevant files: apps/site

### Planning evidence

The ledger lives in the unit folder's `planning-evidence.md` (M unit).

### Obligations

The ledger lives in the unit folder's `planning-obligations.md` (M unit).

## Triaged steps

> Pasted from `runner unit-route --triage 1152` (the lineage parser reads the fenced block below; the relay addendum is packet state, never pasted).

```text
TRIAGE — 1152-site-runner-invocation-fixes (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
```

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed yet. Rows are appended by `review-change` and `triage-issue`.

```text
findings-table@1
column | shape | what it holds
id | F<n> | the stable finding id a fold and a log line cite
target | S<n> · <file>:<line> | the requirement or the location the finding names
axis | <axis> | the review axis that found it
severity | BLOCKER \| CRITICAL \| WARNING \| SUGGESTION | the published ladder
impact | blocking \| docs-only \| report-only | whether the finding affects behaviour, only documents, or nothing that blocks
class | product \| plan \| source \| environment \| runtime \| workflow | the owner that repairs it
route | fold \| replan-in-unit \| decision-required \| product owner — … \| <free prose> | where the row goes
```

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only. `L1` is the issue text verbatim; later lines carry one `log-kind@1` token.

```text
log-kind@1
kind | token | what the line records
L | L<n> | the request or a correction, quoting the requester verbatim
E | E<n> | an evidence run — the command, its exit code and its output
G | G<n> | a gate run — the command and its exit code
F | F<n> | a folded finding — the fold commit and what was verified
D | D<n> | an owner decision — the authority and what was decided
P | P<n> | a phase's progress — what was done and the commit
R | R<n> | a review run — HEAD, verdict, cycle, gate exit
V | V<n> | a finding's verification
```

- **L1** — 2026-12-28, the issue, verbatim:
  ```
  En la web hay un fallo en la página principal para comprobar el "setup-env" pone "runner setup-env --check". "runner" no existe, tiene que ser algo como "bunx -y @gtrabanco/agentic-workflow@canary setup-env --check" siempre si es canary donde está disponible y "latest" si está disponible en la versión estable. Debería haber docs para canary y para la versión estable de modo que la gente pueda consultar las novedades según la versión que tenga. Pero "runner" no existe, alguien no puede correr ese comando literalmente.

  Más bugs que he encontrado:
  - El esquema que se ve en https://agwo.party/docs/next/guides/first-feature/#the-lane-flow-at-a-glance, es demasiado pequeño
  - El sitio en español está solo muy parcialmente traducido, usa gemma4 para textos
  ```
- **D1** — 2026-12-28, routing decision (`aw-apply` §Routing): `ceremony tier classify` → `standard` (executable-content) disqualifies `one-shot` (fail closed upward); no pending design decision (the per-version tag mapping is S1's own text), change contained (site pages + one gate check + suite cases) → `local-minimal`, the owner is the external verifier.
- **E1** — 2026-12-28, `bun test tests/site-doctor.test.ts` (suite alone at `fd6aaa783`) · exit 1 · 2 fail — the two `runner-commands` cases red against the base gate (unknown check id), 15 pre-existing cases pass. RED observed.
- **E2** — 2026-12-28, `bun test tests/site-doctor.test.ts` (implementation at `d7b4f1ebf`) · exit 0 · 17 pass / 0 fail. GREEN observed; `bun scripts/site-doctor.mjs` · exit 0 · verdict PASS, 0 findings.
- **E3** — 2026-12-28, `bun scripts/red-first.ts` · exit 0 · PASS, 0 findings — the IR4 split (suite-alone red commit, implementation green commit) is exactly what the case rule orders.
- **E4** — 2026-12-28, `bun run --cwd apps/site build` · exit 0 · 37 pages/tree · pagefind 74 pages; assembled `docs/ (stable v5.0.0)`, `docs/next/ (canary main)`.
- **E5** — 2026-12-28, `bun scripts/local-gate.ts --skip-network` · exit 0 · `local-gate: PASS — 18 step(s) in 371s`; the root gate inside it: 88/88 suites PASS.
- **E6** — 2026-12-28, `bunx -y @gtrabanco/agentic-workflow@latest <service> --help` per service (setup-env, elicitation, unit-doc, unit-route, review-receipt, gate-receipt, flow, workflow-status) · exit 0 each; `@latest version-parity-gate` · exit 1 `EDIT REFUSAL — Unknown service` (the exact refusal the stable release page quotes); `@canary version-parity-gate --help` · exit 0. PE-001 verified.
- **E7** — 2026-12-28, viewBox post-build (figures in dist/docs/next/): first-feature 201×902 · release 228×486 · gate-lifecycle 540×614 · release-train 276×614 (was 1819/1067/1358/1396 wide); Starlight content column 45rem=720px → all inside at native font size. OB-4 verified.
- **E8** — 2026-12-28, `rg -n 'runner (setup-env|elicitation|unit-route|unit-doc|review-receipt|gate-receipt|version-parity-gate)' apps/site/src/content apps/site/src/components` · exit 1 (no match) — the only survivor is install.md's named in-pi mention (line 54, mapping citation). OB-1 verified; the built /es/ H1 spot-checks (Introducción, Instalar y primera ejecución, Primera feature o fix) and the built release page's `Unknown service:` quote verify OB-3/OB-5.
- **R1** — 2026-12-28, HEAD `8b1e1aaea6fdbafe9490dcb5a78fa43f0696e97c` · REVIEW-PASS · cycle 1 · `review-receipt emit --pr 1155` posted at the PR head (contract v1, scope apps/site + gate + suite + es, axes coverage recorded on the receipt, 0 open findings).
- **R2** — 2026-12-29, `HEAD dab57d9bae7cdc2b31d5a94afb683cee8e64f619` · REVIEW-PASS · cycle 1 (post-settle re-post with the settle + delta + disclosure in scope) · `review-receipt emit --pr 1155` current at the head (contract v1) — the receipt comment at the PR names this SHA.
- **R3** — 2026-12-29, `HEAD 4bf25a3919df5372946a94b37644d6795774a6c2` · REVIEW-PASS · cycle 1 (refresh at the pushed head; scope adds the rehype vfile fix, the settle and both corpus deltas) · `review-receipt emit --pr 1155` current at the PR head (contract v1).
- **R4** — 2026-12-29, `HEAD 96b72360e36534c31e57c74f5a5cd18ce45c4452` · REVIEW-PASS · cycle 1 (final refresh; scope adds delta 3 and this row) · `review-receipt emit --pr 1155` current at the PR head (contract v1). The push that carries this row used the offline-gate PASS (18 steps) with the full-gate E404 disclosed (Known); the local-gates own escape hatch was not needed — the hook verified the same PASS offline gate.
- **P1** — P1 — RED observed: the two new runner-commands cases refuse (the gate answers unknown check id) before the script change; every pre-existing case's assertion untouched
- **P2** — P3+P4+P5 — pages rewritten per version (wizard channel step, install/who-for/first-feature/receipts/gate-lifecycle/release/release-train/lane-flow), four LR fences to TB, seven es pages written; site-doctor runner-commands 0 findings; suite 17/17 green
- **P3** — P6 evidence — rebuild exit 0 (37p/tree, pagefind 74); stable tree serves bunx @latest and no symbolic runner (rg dist empty); release page carries the real Unknown-service refusal; canary tree carries @canary version-parity-gate; es pages serve Spanish H1s; site-doctor PASS 0 findings; suite 17/17
- **P4** — viewBox post-build: first-feature 201x902 (was 1819x70) · release 228x486 (was 1067x70) · gate-lifecycle 540x614 (was 1358x209) · release-train 276x614 (was 1396x94) — all inside the 720px column at native font size (OB-4)
- **P5** — release half — changeset intent .changeset/bitter-donkeys-teach.md (@gtrabanco/agentic-workflow patch); lint-changeset ok
- **P6** — IR4 split landed — fd6aaa783 suite alone (red observed over the base), d7b4f1ebf implementation observed green (17/17, site-doctor PASS); red-first verdict PASS 0 findings
- **P7** — close-out — triage block pasted verbatim (print-drift clean), 5 obligations flipped verified on foreground-run validators (rg sweep empty of symbolic commands, suite 17/17, es H1 spot-checks, viewBox table, refusal quote in built release page), LINEAGE OK obligations closed (5); local gate PASS 18 steps in 371s (skip-network), root gate 88/88
- **P8** — review — REVIEW-PASS receipt current at 8b1e1aae posted on PR #1155 (review-receipt emit/post; spot check: rg sweep over src clean of symbolic commands)
- **P9** — corpus delta — the R1 review-mark line moved reviewMarks 266→267; declared 20261228-1152-site-runner-invocation-fixes-review-1.json (before 89fe161f4, after 706fecdd; findings 0)
- **P10** — post-settle gate — roadmap row settled done · [#1155] via the writer (key cell preserved; receipt pass), docs-generate wrote the projection row, corpus delta declared for R1; local gate PASS 18 steps in 348s (skip-network)
- **P11** — environment disclosed — full gate's pi-compat-guard leg E404s on @gtrabanco/pi-core@5.0.3 (registry-unpublished embedded internal): reproduced AT ORIGIN/MAIN in scratch (identical manifest + guard) → pre-existing setup defect riding PR #1137's embed train, NOT change-caused; offline gate PASS 18 steps; every non-network step green
- **P12** — corpus deltas settled — reviewMarks 266→268 realized across R1 (706fecdd) + R2 (b03a4cd); both delta files declared, corpus-delta-check PASS swept 2323 commits
- **P13** — load disclosure — box load 14-21 (three concurrent agent sessions): corpus-delta-check real-tree case (own 180s bound, 110s at load 3, >180s at load 21) times out at the worker pool on this box; the shipped check itself PASSES in 2.9s idle and PASSes via scripts/corpus-delta-check.ts at every head (sweep 2324 commits); zero assertion failures inside every timeout — the exact SUITE-TIMEOUT-under-load class the corpus-delta allowlist row (timeoutMs 180000, suiteTimeoutMs 300000) records, not a change-caused defect
- **P14** — plugin vfile fix (87deff4dd) — a fresh build from the committed tree crashed before any page rendered (`Cannot read properties of undefined (reading 'fail')` in @beoe/rehype-code-hook's promise catch, three diagram-carrying pages refused): the site's own rehype wrapper invoked the @beoe/rehype-mermaid transformer without the vfile. `bun run --cwd apps/site build` exit 0 (37 pages/tree, pagefind 74, both trees assembled) and `bun test tests/site-doctor.test.ts` 17/17, `site-doctor` verdict PASS, 0 findings after the fix — build-blocking, change-caused, repaired in-unit
- **P15** — push complete — full offline gate PASS (18 steps); the full-gate pi-compat-guard leg stays disclosed (E404, base-reproduced); PR #1155 head 4bf25a391
- **P16** — R3 receipt current at pushed head 4bf25a391 (posted); PR #1155 ready for the owner's verdict / audit-pr
- **P17** — pushed to 96b72360 with delta 3 + receipt refreshed at head; PR #1155 current; awaiting the owner's verdict
- **P18** — CLOSED at 73696348 — oracle 5/5 verified, all the evidence attached (path vs invocation vs transport); the receipt is current at the PR head; awaiting the owner's verdict which decides publish or discard

## Next

P6 closed: all evidence rows recorded (E1–E8), the REVIEW-PASS receipt is current at the PR head (`dab57d9b`, posted as the SHA-bound comment on [#1155](https://github.com/gtrabanco/agentic-workflow/pull/1155)), and the merge gate's next step is `audit-pr` on the open PR. The owner's verdict closes the unit.

## References

- Issue [#1152](https://github.com/gtrabanco/agentic-workflow/issues/1152)
- Roadmap row 1152 (`docs/ROADMAP.md` `## Fixes`) — registered through the crate writer at unit open
- Owner's vehicle report (`AGENTIC_WORKFLOW_RUNNER` unset, installed 5.1.0-canary.20261227.2) — the session's own dogfooding evidence for the version-channel split
- `skills/runner-contract/references/RUNNER.md` — the launcher the pages teach, cited not restated

## Branch

`fix/1152-site-runner-invocation-fixes`

## Depends on

none.

## Regression scope

| Scenario | Verified by |
|---|---|
| The four existing site-gate checks keep their verdicts over an unchanged tree | `bun test tests/site-doctor.test.ts` (the shipped-tree case, unchanged expectation) |
| The site build and Pagefind index complete | `bun run --cwd apps/site build` exits 0 |
| The English pages keep their content meaning (commands rewritten, prose untouched) | the rg sweep + the build diff review |
| IR9's machine check and the containment check stay clean | `runner ceremony docs check-docs-language .` valid; `site-doctor` containment green |
