---
type: fix
scope: standard
---
# local-site-deploy-single-deploy

> Fix specification — one single unit document. The unit reshapes the
> docs-site CI: the PR route (build + site gate, no deploy), one deploy on
> push to main publishing the full version tree, a paths filter over the
> site's real inputs, the `tags:` trigger and the broken preview step
> deleted.

```text
doc-provenance@1
written_by: agentic-workflow@5.1.0-canary.20261227.2
schema: @gtrabanco/agentic-workflow-schema@5.1.0-canary.20261227.2
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"GLM 5.3 Flash","version":"glm-5.3-flash"}}
```

```text
retention-declaration@1
path | disposition
SPEC.md | kept
decisions.md | kept
```

## Issue

No forge issue. Local unit, applied inline by the owner's local workflow.

## Specs

Requirements, each numbered `S#` quoting the requester's own words verbatim
between the quote markers:

**S1 — every-PR failure root-caused.**
> "Este CI está saltando en cada PR incluso cuando no hay cambios en la web y además siempre siempre falla https://github.com/gtrabanco/agentic-workflow/actions/runs/52666856502/job/162988413741"

**S2 — one deploy route on main, publishing both versions.**
> "Queremos un único deploy en main con las versiones, latest para la última estable y canary para la canary actual"

**S3 — deploy only when the web changes.**
> "Y solo debe haber deploy si hay cambios en la web, probablemente por los fixes no haya cambios"

**S4 — the PR route stays a build check; one workflow file with `if:` gates beats two files.**
> "no es más fácil con 2 github actions? También te digo si con un if y un ci podemos hacerlo, mejor que mantener 2 cis"

**S4 gloss** — the owner asked and answered: one file + `if` is the sanctioned
shape; the PR route keeps its build+gate only.

**S5 — apply with aw-apply, PR when done.**
> "Okey pero usa aw-apply para aplicarlo y crea la PR cuando acabes"

## Impact

The preview route is deleted: its `--branch` flag is one wrangler 4 has never
accepted on `deploy` (measured: `Unknown argument: branch`, exit 1,
deterministic on every site-inputs PR since 2026-12-28). Consumers touched:
- `tests/reading-coverage.test.ts` sweeps `.github/` — the workflow's ledger
  row keeps `full` depth with its text updated to the new shape, in the same
  PR.
- `scripts/release.ts` comments narrate the train's tag push — the tag push
  continues and the comments stay truthful; the workflow's `tags:` trigger is
  redundant through the train's rotate-into-release-commit design and is
  deleted here.
- `apps/site/README.md` documents the preview route and tag trigger — updated
  in the same PR.
- Unit 802's landed history (SPEC E22/E24/P7) stays untouched; the
  supersession records as a D-row in its decisions.md.

## Non-goals

- The site build/gate surface (versioner, Astro, `scripts/site-doctor.mjs`)
  untouched.
- The versioner's tag-based rendering (stable + archive from `git show <tag>`)
  unchanged — the fetch-tags step exists for it.
- The CLOUDFLARE secrets guard stays (the named no-credential skip, IR13).
- No user-facing narration in the changeset body — an internal changeset with
  the nil marker ships (docs/workflow/PACKAGES.md §Internal changesets).

## Risk tier

```text
risk-tier-verdict@1
tier | high
reason | 1 path(s) touch a named high-risk surface: ci (.github/workflows/site-deploy.yml)
reason_kind | named-high-risk
signals | ci (.github/workflows/site-deploy.yml)
task_size | understood: true · contained_risk: named · resumable_from_diff: true · ceremony: unit-doc+review-change · verification: review-change
```

- **Tier** — `high` · **Task Size** — `understood: true; contained_risk: named; resumable_from_diff: true`
- **Named high-risk item** — `ci (.github/workflows/site-deploy.yml)`, in Impact.

## Future

none — the owner fixed the final shape in chat (2026-12-30); nothing deferred.

## Future cost

none — no standing obligation beyond standing rules.

## Applicable tests

- `bun test tests/reading-coverage.test.ts` — exits 0.
- `bun test tests/site-doctor.test.ts` — exits 0 (stay-green).
- `bun test tests/release-workflows.test.ts` — exits 0 (train tag flow untouched).
- `bun scripts/site-doctor.mjs` — verdict PASS, 0 findings.

## Known pre-existing issues

- The canary cut never rotates `versions.json` — its release merge deploys a
  site whose stable tree names the *previous* stable. does-not-affect this
  unit (pre-existing train design, unchanged).

- **Pre-existing live-index red, unrelated to this unit** —
  `packages/agentic-workflow/test/index-document.test.ts` case "the Fixes
  table names each issue exactly once" fails on `origin/main` itself: two
  `#1156` rows under `## Fixes` (line 406 and 475 of `docs/ROADMAP.md`), the
  second duplicated by the merge commit 29b198c52-merge (bf73775d0 ×
  e1997d4b7) that combined both copies. Verified against a fresh clone of
  `origin/main` (2026-12-30): the duplicate exists upstream. affects: this
  unit's gate run only (the crate-suite step answers red on this pre-existing
  case — every other case of the 229 suite blocks passes); the owner triages
  the duplicate row's removal (a writer-owned roadmap edit, not a hand edit).

## Tasks

- P1 — freeze this unit doc (validator: `agentic-workflow unit-doc local-site-deploy-single-deploy validate` exits 0)
  (Implements: S1, S5)
  Relevant files: docs/fix/local-site-deploy-single-deploy/SPEC.md
- P2 — reshape the workflow: triggers push-main + PR + dispatch over one shared paths filter (site inputs), delete `tags:` + preview + PR-comment steps, add the post-checkout `git fetch origin --tags --force` step, re-gate deploy on `github.event_name != 'pull_request'`, stream wrangler output (validator: `rg -n "preview|--branch|refs/tags" .github/workflows/site-deploy.yml` matches 0)
  (Implements: S2, S3, S4)
  Relevant files: .github/workflows/site-deploy.yml
- P3 — documentation ship-with-unit: the second-read ledger row text, apps/site/README § Deploy, unit 802's decisions.md D-row, the internal changeset (validator: `bun scripts/lint-changeset.ts` exits 0)
  (Implements: S2, S3, S4)
  Relevant files: docs/fix/646-docs-skills-reconciliation/second-read.md apps/site/README.md docs/features/802-docs-website-apps-site/decisions.md
- P4 — verification: the full local gate reruns green at the head (validator: `bun scripts/local-gate.ts --skip-network --no-bail` exits 0)
  (Implements: S1, S2, S3, S4, S5)
  Relevant files: docs/fix/local-site-deploy-single-deploy/SPEC.md

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | measured | the preview step's `--branch` is not a wrangler-4 `deploy` flag — `Unknown argument: branch`, exit 1, reproduced locally on a dummy assets dir | local reproduction 2026-12-30; forge run 52666856502 step log | verified 2026-12-30 | O2 |
| PE-002 | file-read | the versioner already publishes all three trees per deploy and `/latest/` → the stable tree rides `_redirects` — one upload publishes both versions | apps/site/src/lib/versioner.mjs:222-243 | verified 2026-12-30 | O1 |
| PE-003 | file-read | `versions.json` rotation rides the release PR merge (`rotateSiteVersions` inside the release commit), so the `tags:` trigger is redundant | scripts/release.ts:395-420, 964-976 | verified 2026-12-30 | O1 |
| PE-004 | file-read | the site's true repo inputs are exactly .claude-plugin/plugin.json, skills/*/SKILL.md (35 plugin rows, all `./skills/<name>`), packages/*/package.json, .changeset/*.md, docs/workflow/TIER_COST.md, docs/workflow/MIGRATION.md, apps/site/** — not the whole docs/** tree | apps/site/src/lib/catalog.mjs:129-150, tier-cost.mjs:24, versioner.mjs:108-124 | verified 2026-12-30 | O3 |
| PE-005 | file-read | the workflow's ledger row keeps `full` depth; the sweep covers all of `.github/` | tests/reading-coverage.test.ts SCOPE_ROOTS; second-read.md:143 | verified 2026-12-30 | O4 |
| PE-006 | file-read | no test pins the workflow's yaml — only scripts/release.ts prose | `rg -l "site-deploy" tests/ scripts/` → scripts/release.ts only | verified 2026-12-30 | O2 |
| PE-007 | file-read | internal changesets ship the nil marker line | docs/workflow/PACKAGES.md:123-133 | verified 2026-12-30 | O6 |
| PE-008 | upstream-doc | a push deploy can start before the stable cut's tag push lands; the post-checkout fetch closes it | publish.yml merge-then-tag order; fetch semantics | verified 2026-12-30 | O1 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S2 | one deploy step publishes the three trees in one `wrangler deploy` without `--branch`; `tags:` deleted; the fetch closes the race | P2 | reshape | aw-apply local-minimal | `rg -n "preview|--branch|refs/tags" .github/workflows/site-deploy.yml` matches 0 | E-lines at HEAD | verified |
| O2 | S1 | preview + PR-comment steps deleted; the deploy never runs on PR events; `pull-requests: write` gone; wrangler output streams | P2 | reshape steps | aw-apply local-minimal | `rg -c "pull-requests|Preview" file` = 0 and `rg -c "event_name != 'pull_request'" file` ≥ 1 | rg counts in E-lines | verified |
| O3 | S3 | the paths filter covers the real inputs exactly | P2 | paths | aw-apply local-minimal | readback in E-lines; post-merge observe | PE-004's 7-path set; forge-side observe pending (PR #1176 check proves no-deploy on PR: run 52764599628) | verified (forge half post-merge) |
| O4 | S4 | the PR route stays build+gate; one file, no composite action | P2 | shape | aw-apply local-minimal | `rg -c "^  build-and-deploy:" file` = 1 | the count in E-lines | verified |
| O5 | S5 | aw-apply drove the apply; the owner receives the diff; the PR opens against main | P4 | close-out | aw-apply local-minimal | E-lines name each command + exit | E1–E7 + the PR URL after open | planned |
| O6 | S2, S3, S4 | docs ship in the same PR: ledger row, README, 802 D-row, changeset | P3 | docs | aw-apply local-minimal | `bun scripts/lint-changeset.ts` exits 0; reading-coverage suite exits 0 | E3 + E4 | verified |
| O7 | S1 | the pre-existing live-index red is proven differential-equal at the base, then repaired in this PR per the owner's decision (D5) through the table's own writers, fixture-first, never the test | P4 | gate + dedupe | aw-apply local-minimal | `bun test packages/agentic-workflow/test/index-document.test.ts` exits 0 · 11 pass | E8 (the refusal evidence) + E9 (the dedupe + suite green) | verified |

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only. `L1` is the request verbatim; later lines carry `log-kind@1`
tokens.

- **L1** — 2026-12-30, the owner's chat, verbatim:
  ```
  "Este CI está saltando en cada PR incluso cuando no hay cambios en la web y además siempre siempre falla <run 52666856502/job 162988413741>"
  "No queremos hacer un deploy por cada rama tampoco..."
  "Queremos un único deploy en main con las versiones, latest para la última estable y canary para la canary actual"
  "Y solo debe haber deploy si hay cambios en la web, probablemente por los fixes no haya cambios"
  "no es más fácil con 2 github actions? También te digo si con un if y un ci podemos hacerlo, mejor que mantener 2 cis"
  "Okey pero usa aw-apply para aplicarlo y crea la PR cuando acabes"
  ```
- **E1** — 2026-12-30, `bunx wrangler@4 deploy --config wrangler.jsonc --assets <tmpdir> --branch test-branch --dry-run` · exit 1 · `Unknown argument: branch` (local reproduction, PE-001).
- **E2** — 2026-12-30, YAML shape validation (parsed with the yaml module the tree already carries): events `[push, pull_request, workflow_dispatch]`, 1 job `build-and-deploy`, 11 steps, push.paths = pr.paths (7 entries, identical arrays) · verified.
- **E3** — 2026-12-30, `bun scripts/lint-changeset.ts` · exit 0 · `ok local-site-deploy-single-deploy.md` (+ one pre-existing warn class shared by landed changesets).
- **E4** — 2026-12-30, `bun test tests/reading-coverage.test.ts` · exit 0 · 6 pass 0 fail (the row update kept the file rowed full).
- **E5** — 2026-12-30, `bun test tests/site-doctor.test.ts` · exit 0 · 19 pass; `bun test tests/release-workflows.test.ts` · exit 0 · 43 pass; `bun scripts/site-doctor.mjs` · exit 0 · verdict PASS (5 checks, 0 findings).
- **E6** — 2026-12-30, `bun run --cwd apps/site build` · exit 0 · 37 page(s)/tree, pagefind 74, assembled docs/ (stable v5.0.0) + docs/next/ (canary main).
- **E7** — 2026-12-30, `bun scripts/local-gate.ts --skip-network --no-bail` · exit 1 — 18 steps run, 17 green (secret-scan, temp-hygiene, tmp-gc, worktree-guard, schema-build, rigidity-review, version-parity-content, site-doctor, unit-lineage, crate-build, typecheck, docs-generated-projection, skill-context-budgets, identity-resolved, journal-carrier-check, log-immutability, root-suite 113s all exit 0); the single red case is the pre-existing live-index duplicate documented in Known pre-existing issues (D5) and proven differential-equal at origin/main with a fresh clone (same 10 pass / 1 fail on the same case).
- **E8** — 2026-12-30, the pre-push gate attempts (two full runs, 557s + 551s) refused the push on that same pre-existing case · exit 1 — evidence the gate scope is the full crate suite, not this unit's surface.
- **E9** — 2026-12-30, the owner-directed dedupe: fixture-proven in /tmp (writer sequence remove-then-re-add, then scrubbed), then applied through `fixRowRemove` + `fixRowUpsert` with CAS `expected` both refused-and-retried correctly; diff = 1 line re-spelled + 1 line deleted; `bun test packages/agentic-workflow/test/index-document.test.ts` · exit 0 · 11 pass. Also green: roadmap-settle suite 19/19, risk-tier-ceremony 45/45, `docs-generate --check` PASS (roadmap unchanged for the projection).
- **P2** — 2026-12-30, the workflow reshaped (triggers/paths/gate/steps) and committed · 43c4c33ac.
- **P3** — 2026-12-30, docs shipped with the change (ledger row, README § Deploy, 802 D-row, internal changeset) · e0146d05e.
- **P4** — 2026-12-30, the push unblocked: the roadmap dedupe (owner decision, D5) rides this PR · 1c2cc92dd.

## Next

P2 — reshape the workflow file.

## References

- Observed failure: run
  [52666856502](https://github.com/gtrabanco/agentic-workflow/actions/runs/52666856502/job/162988413741)
- Owner direction verbatim in S1–S5; unit 802 history:
  docs/features/802-docs-website-apps-site/SPEC.md (E22/E24/P7, untouched)

## Branch

`fix/site-deploy-single-deploy`

## Depends on

none

## Regression scope

| Scenario | Verified by |
|---|---|
| PR build+gate check still runs on site-inputs PRs | post-merge site run on the next web PR |
| The site gate still refuses a red gate | `bun scripts/site-doctor.mjs` verdict PASS |
| The three-tree assemble + pagefind + sitemap still builds | `bun run --cwd apps/site build` exits 0 |
| The deploy guards absent credentials with the named skip | readback E-lines |
| The train's tag flow unchanged | `bun test tests/release-workflows.test.ts` exits 0 |
| The catalog reads every plugin row's SKILL.md | post-merge pages count stays 37/tree |
| The PR route loses only its deploy/comment | `rg -c "pull-requests" .github/workflows/site-deploy.yml` = 0 |
