# AGENTS.md

> **The repository's single agent guide** — one copy of these rules. There is no
> `CLAUDE.md` here: a host that reads only that name is pointed at this file by
> the `init-workspace` rule “one guide, one name”
> (`skills/init-workspace/SKILL.md`), which applies the same rule to target
> projects.

Guidance for AI coding agents working in **this** repository (`agentic-workflow`).

This repo is **not** an application. It ships two things: **`skills/`** —
the verification and audit layer for agent-written code, one
`skills/<name>/SKILL.md` each — and **`template/`** —
an exportable documentation scaffold (documentation map, SPEC/feature/fix
templates, GitHub templates, conventions) that a target project copies so the
skills have a substrate to operate on. The skills are **project-adaptive**: at
runtime they discover and obey the target project's own guide, documentation map,
architecture, roadmap and style docs, so nothing here is tied to a specific
stack, framework, or architecture pattern.

## Repository layout

```
skills/                  the workflow skills (one SKILL.md each) — the installable source
template/                the exportable documentation scaffold (generic, copyable)
packages/                twelve companion npm packages (bun-managed islands — docs/workflow/PACKAGES.md)
apps/site/               the docs website at agwo.party — an app (apps/site/README.md)
scripts/                 the deterministic gates and generators, each with its sibling *.test.mjs
docs/workflow/           the tutorial: feature flow, issue flow, skill reference, replication
docs/ROADMAP.md          the single Features+Fixes index — the worklist
docs/architecture/       ARCHITECTURE.md and ARCHITECTURAL_INVARIANTS.md
docs/design/             design notes (REDESIGN.md)
docs/research/           research notes and their evidence
docs/CAPABILITIES.md     the capability inventory (roles + cross-cutting subsystems)
docs/audits/             product-audit's carrier — one dated file per audit
.agentic-workflow/       this repo's own workflow state: journal carrier, index, hooks
docs/LOGS.md             the session journal (`log-session` writes it)
docs/features/_TEMPLATE  feature SPEC template
docs/fix/                fix SPEC template + one folder per fix unit
.changeset/              per-PR release intent files
.claude-plugin/          the plugin/marketplace manifests the skills CLI and the Pi package read
.github/                 issue + PR templates the workflow expects
skills.sh.json           the skills-CLI manifest
README.md                project overview
```

**Dogfooding model (authoring):** repo sessions consume the workflow from the
installed release (Pi package / installed plugin), not from the working copy; the
committed layout carries no working-copy activation surface for the **lane**
skills themselves (they install through the pi package, not this tree).
Authoring sessions opt in by creating a local, gitignored mount
(`ln -sfn ../skills .claude/skills`) or by exercising a single working-copy
skill via per-session flags (e.g. `pi --no-skills --skill
skills/<name>/SKILL.md`). Changes that do not need the lane are sanctioned by
the minimal mode — `/aw-apply` and `/aw-review`, two **repo-internal skills**
(`metadata.internal: true`, never distributed by the skills CLI) that load in
every clone through the committed `.pi/settings.json` project settings — whose
contract is [`docs/workflow/LOCAL_MODE.md`](docs/workflow/LOCAL_MODE.md) and
whose on-ramp is [`CONTRIBUTING.md`](CONTRIBUTING.md). The pi package's
`prompts/aw-apply.md` / `aw-review.md` stay the portable, ceremony-free
projection for repositories without this workflow. **One home:** the rationale and
the export path are [`README.md`](README.md#whats-inside).

## Documentation map

Which doc owns what — read the right context before acting, and add a row when a
new doc takes ownership of a task:

| Task | Required docs |
|---|---|
| Any change to these skills, gates or templates — or authoring a skill | [`docs/workflow/SKILL_AUTHORING.md`](docs/workflow/SKILL_AUTHORING.md), then this guide; [`docs/workflow/GATE_INVENTORY.md`](docs/workflow/GATE_INVENTORY.md) owns which carrier each gate has |
| Anything under `packages/` — including a new Pi host release | [`docs/workflow/PACKAGES.md`](docs/workflow/PACKAGES.md); a host-version delta runs the method in [`docs/workflow/PI_DELTA.md`](docs/workflow/PI_DELTA.md) — its single owner, with fix 694 and feature 752 cited there as precedents; a host composes from [`docs/workflow/HOSTS.md`](docs/workflow/HOSTS.md) — the host matrix's owner |
| Picking up work, sequencing a unit | [`docs/ROADMAP.md`](docs/ROADMAP.md), [`docs/workflow/LANE_FLOW.md`](docs/workflow/LANE_FLOW.md) |
| Writing a unit doc | [`docs/features/_TEMPLATE/SPEC.md`](docs/features/_TEMPLATE/SPEC.md), [`docs/fix/_TEMPLATE/SPEC.md`](docs/fix/_TEMPLATE/SPEC.md) |
| An architecture change or a cross-cutting rule | [`docs/architecture/ARCHITECTURE.md`](docs/architecture/ARCHITECTURE.md), [`docs/architecture/ARCHITECTURAL_INVARIANTS.md`](docs/architecture/ARCHITECTURAL_INVARIANTS.md) — the charter's **Architectural boundaries** slot (below) routes each boundary; `docs/workflow/BOUNDARY_ENFORCEMENT.md` is the projection `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") materialize apply` writes when an outcome is declared, never hand-written |
| A new capability or integration surface | [`docs/CAPABILITIES.md`](docs/CAPABILITIES.md) |
| Resuming a session, or what happened last | [`docs/LOGS.md`](docs/LOGS.md), [`docs/workflow/REPOSITORY_STATE.md`](docs/workflow/REPOSITORY_STATE.md) — the domain-separation safeguard's detail is [`docs/workflow/DOMAIN_SEPARATION.md`](docs/workflow/DOMAIN_SEPARATION.md) |
| The tutorial as a whole | [`docs/workflow/README.md`](docs/workflow/README.md) — it owns the pages index |
| The project's own contract — identity, policies, acceptance criteria, the flows each surface carries | the **Project charter** (below), [`docs/workflow/VERIFICATION_CRITERIA.md`](docs/workflow/VERIFICATION_CRITERIA.md), [`docs/workflow/FEATURE_MAP.md`](docs/workflow/FEATURE_MAP.md) — the charter is written by `/init-workspace` and read before any design or plan; the criteria catalogue extends only with a recorded decision; the feature map ships at bootstrap and is maintained by the lane's docs step |

## Deep references

This file is the **core**: identity, layout, the rules that bound every change,
the verification gate and the machine contracts. Everything that only matters
while doing one kind of work is one hop away and read on demand:

| Reference | Read it when you are… |
|---|---|
| [`docs/workflow/SKILL_AUTHORING.md`](docs/workflow/SKILL_AUTHORING.md) | authoring or editing a skill (frontmatter, sections, `→ Next:`, hand-off) or the target-project guide shape |
| [`docs/workflow/WORKTREES.md`](docs/workflow/WORKTREES.md) | creating, naming, recovering or removing a worktree |
| [`docs/workflow/LOCAL_MODE.md`](docs/workflow/LOCAL_MODE.md) | applying a change directly with `/aw-apply` / `/aw-review` |
| [`packages/pi-agentic-workflow/README.md`](packages/pi-agentic-workflow/README.md) | installing/configuring the package, its commands and config keys |
| [`docs/workflow/PACKAGES.md`](docs/workflow/PACKAGES.md) | touching `packages/`: workspace, pins, parity gate, changesets, publish |
| [`docs/workflow/GOLDEN_FIXTURE.md`](docs/workflow/GOLDEN_FIXTURE.md) | smoke-testing a wording change to an executor-path skill |
| [`docs/workflow/GATE_INVENTORY.md`](docs/workflow/GATE_INVENTORY.md) | whether a gate survives compaction and where its carrier lives |
| [`docs/workflow/LOADING.md`](docs/workflow/LOADING.md) | document tiers, host byte ceilings, ordering and the split point |
| [`docs/workflow/SKILLS.md`](docs/workflow/SKILLS.md) | what a skill does and where it runs in the flow |
| [`docs/workflow/LIFECYCLE.md`](docs/workflow/LIFECYCLE.md) | choosing an entry (`/draft`, `/flow`, `/unit-lane`), review ladder, command tree |
| [`docs/workflow/REPLICATE.md`](docs/workflow/REPLICATE.md) | replicating the workflow into another project |
| [`docs/workflow/MIGRATION.md`](docs/workflow/MIGRATION.md) | landing a breaking surface and its migration note |
| [`docs/workflow/SETUP.md`](docs/workflow/SETUP.md) | provisioning the authoring toolchain |
| [`docs/workflow/DOMAIN_SEPARATION.md`](docs/workflow/DOMAIN_SEPARATION.md) | running product-audit here, or which domain a decision belongs to |
| [`docs/workflow/FEEDBACK.md`](docs/workflow/FEEDBACK.md) | writing a CLI command: feedback flags, stderr-only invariant, receipt |
| [`docs/workflow/RETENTION.md`](docs/workflow/RETENTION.md) | trimming/settling/restoring a merged unit, or the trim matrix |
| [`docs/workflow/TELEMETRY.md`](docs/workflow/TELEMETRY.md) | telemetry unit attribution (D1) and receipt/query surfaces |

## Instruction precedence

When two sources disagree, the **nearest one wins**:

1. An explicit instruction in the prompt.
2. The nearest `AGENTS.md` — this file is the repository's root one.
3. A personal `~/AGENTS.md`.
4. The documents: `docs/ROADMAP.md`, this directory's `docs/workflow/` tutorial,
   and the unit docs.

A lower rung never overrides a higher one. Where the same rule lives below this
file, this guide **links** it instead of restating it (see the ownership rule
under [Working rules](#working-rules)).

## Inviolable rules

The laws no session may violate — always loaded, never behind a pointer, and
pinned by their own line count (`blockLines` in the budgets manifest) so a law
enters by manifest edit with its reason. `owner` names the surface that owns the
law's mechanism, never a restatement of it; `state` says how the law is enforced,
and `bun scripts/inviolable-rules.ts` refuses a row whose owner or state does not
resolve:

- `materialized: <gate-id|path>` — a gate of the [gate inventory](docs/workflow/GATE_INVENTORY.md), or the suite that pins it.
- `soft-by-design: <reason>` — prose because no offline check can decide it.
- `materializable: #<issue>` — the carrier is a filed unit, and the row names it.

A new law is its own unit; this section structures the laws that exist.

```text
inviolable-rules@1
rule | statement | owner | state
IR1-vocabulary-residency | a closed vocabulary has one owner and every consumer imports it | docs/architecture/ARCHITECTURAL_INVARIANTS.md#block:vocabulary-residency@1 | materialized: published-vocabulary-parity
IR2-force-push-ban | an agent never rewrites published history; the owner does, and the PR records why the hashes moved | AGENTS.md#Working rules | soft-by-design: the mechanical enforcement was tried and deliberately removed (issue #346), so the owner's merge is the check
IR3-test-immutability | a failing test is repaired by the code it judges, never by weakening, deleting or skipping the assertion | skills/unit-lane/references/TESTS.md#Obligation tags | soft-by-design: a weakened assertion is indistinguishable from a legitimate test edit without reading intent, so a reviewer decides it
IR4-red-first | a new script's suite lands in its own commit before its implementation, and so does every case line added to an existing suite | skills/unit-lane/references/TESTS.md#Red-first commits | materialized: red-first-ordering
IR5-human-revision-hold | nothing is planned, implemented or merged for an item carrying `human-revision-needed`, and an agent may apply that label but never remove it | skills/triage-issue/references/LABELS.md#Review-gate label vocabulary (human-owned) | soft-by-design: host-owned — the label lives on the forge, so no offline suite can read it
IR6-no-backward-compat | **No backward-compatibility support**: a superseded surface is deleted in the change that supersedes it, and a copy of a published artifact is never a compatibility shim | AGENTS.md#Working rules | soft-by-design: an owner decision the review pack reads as its compatibility policy, and no gate can separate a kept surface from a deleted one
IR7-domain-separation | a project decision never enters a product surface unrequested, and a product rule never enters a project surface | docs/workflow/DOMAIN_SEPARATION.md#The product-audit dimension (this repo only) | soft-by-design: carried by product-audit's project-only domain-drift sweep, which a person runs rather than a gate
IR8-worktree-namespace | a worktree never lives under git's `.git/worktrees/` namespace, where `git worktree prune` destroys it silently | docs/workflow/WORKTREES.md#Where they live | materialized: worktree-audit
IR9-english-only | every committed artifact is English, permanently, and no translated sibling is created | AGENTS.md#Working rules | materialized: docs-language
IR10-no-assumption | a fact the tree, the docs and a prior owner decision do not evidence is asked, never guessed | skills/unit-lane/references/DESIGN.md#block:ask-dont-infer@1 | materializable: #644
IR11-one-owner-per-rule | a rule, contract or vocabulary names the surface that owns it before it enters a doc, and a second copy cites that owner | AGENTS.md#Working rules | materializable: #646
IR12-stderr-only | a command's progress goes to stderr while stdout and the envelope stay the machine receipt | docs/workflow/FEEDBACK.md#The invariants (never trade one away) | materialized: packages/agentic-workflow/test/feedback.test.ts
IR13-no-secrets | no secret-shaped value enters the tree, and a benign shape is answered by a narrow allowlist entry rather than by silence | template/AGENTS.md#Inviolable rules | materialized: secret-scan
IR14-tool-choice | the preferred tool is re-checked every turn and the documented fallback is never assumed absent | docs/workflow/SETUP.md#The toolchain, per tool | materialized: invocation-drift
IR15-judge-immunity | the rules, vocabularies and scripts that judge a change are read from a revision the change cannot modify: a diff touching a declared supervisory surface emits a named, mandatory typed finding itself | skills/review-change/references/REVIEW_PROCESS.md#Judge immunity — the self-supervising diff (`self-supervising-diff@1`) | materialized: self-supervising-diff
```

## Working rules

- **Docs language is English-only (permanent).** Every committed artifact is in
  English; reply to the user in the user's language. Owner decision 2026-10-27
  (issue [#232](https://github.com/gtrabanco/agentic-workflow/issues/232)):
  bilingualism is a rendering concern of the project's web layer (#295), never a
  committed artifact — do **not** create a `.es.md` sibling, add a
  language-switcher link, or translate a package surface.
- **Vendored third-party code carries its provenance.** Code copied from a third
  party — into a package's `src/`, a script, or a skill reference — keeps a header
  naming the **source URL, the author, the version copied, and the license name**.
  A copy without those four is a provenance defect: an upstream relicensing or an
  attribution obligation cannot be audited later. Vendoring is weighed against
  adding the dependency on measured cost, and it never waives the header.
- **Stack/architecture agnostic.** Do not introduce references to any specific
  product, stack, framework, ORM, runtime, or architecture pattern into the
  skills or the shared docs. Generic phrasing ("the project's architecture")
  is the rule. The rule scopes to the **target project's** stack: a host-agent
  name (Claude Code, Cursor, Copilot, OpenCode, Pi) is sanctioned where a
  portability or adapter feature requires it — a skill's `## Portability`
  section, the safety-adapter offer, a host-specific hook — and never as a
  technology recommendation for the project the workflow runs in.
- **Documentation currency ships with the unit**: the README describing a
  changed surface is updated and its superseded prose deleted in the same PR.
  Step owner: [`skills/unit-lane/references/DOCS.md`](skills/unit-lane/references/DOCS.md);
  `audit-docs` check 15 audits it.
- **One PR per unit of work, always against `main`.** Never work on `main`
  directly; never stack PRs. **Owner-applied inline batches are the one
  exception**: the owner may direct a correction batch to land straight on
  `main` without a branch or PR (a docs/a11y/wording repair he orders
  mid-session, applied where he asked for it). Such a batch keeps the
  conventional-commit format, is recorded in the unit doc or session log that
  owns it, and is not a general licence — an agent never pushes to `main` on its
  own initiative, and every unit of work that is not one of those batches still
  arrives through a PR.
- **Forge issue dependencies are declared twice and must agree.** An issue that
  depends on others carries a `## Dependencies` section (prose, for triage) AND
  the native GitHub `blocked-by` relationship (machine; GraphQL mutation
  `addBlockedBy`) — the relationship is authoritative: update it, not just the
  prose, when a blocker is re-scoped, superseded or resolved early. A PR that
  resolves an issue never merges while any of that issue's `blocked-by`
  relationships is still open — merging out of order ships a unit whose
  prerequisites are absent; `review-change`/`audit-pr` treat an open blocker of
  the closed issue as a delivery blocker. Soft order relations (`Related` — no
  blocker, but a better order: resource optimization, schema/grammar definition,
  or any recorded reason) live in the `## Dependencies` prose section only, are
  completed at issue creation and revisited at triage — owner:
  [docs/workflow/ISSUE_WORKFLOW.md §Relationships](docs/workflow/ISSUE_WORKFLOW.md).
- **Integrating `main` into a branch.** The agent resolves the conflicted files on
  the branch and hands it back; the owner runs the integration and, when it is
  genuinely needed, the rewrite — with the PR noting why the hashes changed. An
  agent must never run `git push --force` (or a rebase/amend of pushed commits
  followed by a push, a ref delete plus re-push — any force spelling) unless the
  owner explicitly authorizes it in the same turn and no non-rewriting alternative
  exists (`IR2`).
- **Commit format:** conventional commits, e.g. `feat(skills): add execute-phase`,
  `docs(workflow): clarify replicate steps`, `chore(template): add brand stub`.
- **Tests first for a non-empty test impact set.** A change derives the tests
  it can affect instead of guessing them — `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") test-impact --base
  <rev>` answers the set from the touched symbols, the paths its tests name, the
  suite beside each change and any LSP-resolved references — and runs that set
  plus the project gate. A prose-only change answers `empty`: the verdict is
  recorded in the phase's evidence, the ceremony is skipped, and no test is
  invented. The mechanism and the block belong to
  [`skills/execute-phase/references/TEST_IMPACT.md`](skills/execute-phase/references/TEST_IMPACT.md).
  A test the unit adds also carries its **justification line** — the independent
  obligation it covers, never the implementation under test (owner: same file
  § The justification line); a test without one is a finding, not a silent pass.
- **A new script ships its sibling suite — red commit before green — and a
  test is never edited to pass.** Every `scripts/x.mjs` arrives with `tests/x.test.mjs`
  as two commits: the suite lands alone, observed failing on the missing
  module or the failing assertion (the red commit), then the implementation
  lands observed green — the unit doc's `## Log` records both runs as `E`
  lines naming both SHAs, and `scripts/red-first.ts` enforces the ordering
  (`IR4`). The same gate refuses a commit that grows a suite's case lines while
  touching that script's implementation, so a new case lands in its own commit
  too; that half runs from its own introducing commit forward, and published
  history is grandfathered (`IR2`). `tests/structural-sibling-pins.test.ts`
  reads the tree, so an unpaired file fails the gate. A failing test is repaired by changing the code it judges —
  never by relaxing, deleting or skipping the assertion, and never by narrowing
  its input until it passes (`IR3`). A case that genuinely cannot hold is `n/a` with
  its reason recorded. A suite also declares its **obligation tag** at its head —
  the surface it protects and the obligations it asserts there (owner:
  [`skills/unit-lane/references/TESTS.md`](skills/unit-lane/references/TESTS.md)
  § Obligation tags; gate: `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") test-obligation-tags`). A test is
  deleted only through the authority that same file states (§ Deletion
  authority): a scheduled task or a `fix-now (delete)` row, each citing its
  ground — never as a repair to a red suite (`IR3`).
- **`human-revision-needed` blocks development.** An issue or PR carrying that
  label is on hold: nothing is planned, implemented, committed or merged for it
  until a human removes the label. It means "a plan is waiting for human review",
  so an agent may apply it — and must then stop — but may never remove it (`IR5`).
  Vocabulary and semantics are owned by `skills/triage-issue/references/LABELS.md`.
- **No backward-compatibility support (owner decision).** This repository ships
  one version at a time and never keeps an old surface alive for an older
  consumer: every dependency is pinned, the skills and the twelve packages carry
  one train version (D-40-14), and the version-parity gate plus the pin-watch job
  keep the pair aligned. A project that needs an older line keeps an older
  **pin**, not a fork. If a real external consumer ever needs a surface kept, that
  is a new unit with a recorded decision — never a default (`IR6`).
- **Domain separation — product vs dogfooding (owner decision 2026-11-07).**
  The product ships only what it can build deterministically with its own code
  and prose; the classification test lives on issue 435. The exceptions are an
  owner-requested dual landing and this safeguard itself (project-domain, here
  only); the sweep that reads the rule is the product-audit dimension `IR7` names.
- **A cross-unit decision is promoted, not buried (issue #650).** A decision
  recorded in a unit's `decisions.md` (or a `## Log` `D` line) declares its scope:
  `unit-only` stays in the unit, `cross-unit` lands in exactly ONE permanent owner
  doc — this guide's `## Inviolable rules` row when it is a law, `ARCHITECTURE.md`
  when it is structure, `ARCHITECTURAL_INVARIANTS.md` when it is a checkable
  property — and the unit row cites that doc, never a copy. The procedure is
  `template/docs/architecture/ARCHITECTURE.md` § Promoting a decision (product
  surface) applied to this repository's own docs; `product-audit`'s `Decision
  promotion` dimension reports a cross-unit decision that names no owner doc
  (`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") decision-promotion .`).
- **Every repetition names its owner.** Before a rule, contract or vocabulary
  enters this guide — or any doc — find the surface that owns it and link it.
  A second copy is allowed only where a consumer cannot reach the owner, and it
  must say whose it is (`IR11`). The detector that exists today covers one rule:
  `tests/residue-dimensions.test.ts` refuses a restatement of the no-assumption
  rule outside its owner; the general sweep is #646's.
- **The runner is the only invocation route — `scripts/` is gate-only.** A
  product command is reached as `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") <subcommand>` (owner:
  [`skills/runner-contract/references/RUNNER.md`](skills/runner-contract/references/RUNNER.md));
  a `scripts/<name>.mjs` file is this repository's own tooling — a gate step, an
  emitter, a suite — and never a skill's invocation route. The forwarder class
  that used to sit between the two was retired (issue [#858](https://github.com/gtrabanco/agentic-workflow/issues/858)):
  `tests/cli-coverage.test.ts` fails on a `// cli-command:` marker, so the
  ambiguity cannot come back one file at a time.

## Verification

**Where tests live:** tests live where the code lives — product code tests in
`packages/*/test/`, gate/tooling tests in `scripts/` (issue #840, 2026-12-15). A
suite that protects or imports `packages/*/src` code lives beside the module it
judges; `scripts/*.test.mjs` keeps the gate machinery and the documented
CLI-integration suites (the dated structural/gate-scripts exception: gate scripts
keep their sibling-suite rule there, neither law amended). `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") test-budget`
measures the per-unit test-LOC ceiling.

This repo has no application build. "Green" means:

- The `skills` CLI discovers every skill: `npx skills add . --list` lists them all.
- Markdown is well-formed; cross-references between docs resolve.
- Context budgets pass: `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") skill-context` (every skill's
  `SKILL.md`) and its `--documents` mode (this guide plus the `docs/workflow/`
  references it indexes) are within the ceilings the same manifest declares.
- No stack/real-project references leaked into the skills or shared docs.
- Root suites pass: `node scripts/run-root-suite.ts` (the same
  `scripts/*.test.mjs`, git signing and a stable fixture identity neutralized
  for throwaway fixtures so an operator's `commit.gpgsign=true` — or a runner
  with no ambient identity — cannot fail a suite that commits nothing
  real, and the schema package's gitignored `dist/` rebuilt first when it is
  stale — no contract suite reads another source set's build); per file,
  `bun test scripts/<file>.test.mjs` runs the identical suite bun-first
  (`node --test scripts/<file>.test.mjs` is the fallback), the
  `tests/golden-fixture.test.ts` deterministic half included.
- The root gate is a bounded worker pool, one worker per CPU by default
  (`--jobs <n>` caps it, `--jobs 1` runs one suite at a time): each worker runs
  the identical per-file invocation, so a suite is isolated in its own process
  exactly as the per-file rule runs it, `--bail` stops the dispatch at the
  first red and kills the suites still in flight, and the first failing status
  is forwarded verbatim (unit 100). CI needs no edit — `root-suite.yml` delegates to this script, so the node leg
  parallelizes the same way.
- If `packages/agentic-workflow/` was touched: `bun run test` passes there and the
  crate's `typecheck` script exits 0.
- If `packages/agentic-workflow-schema/` was touched: `bun run test` passes
  there, and any change to the envelope schema in
  `skills/orchestration-envelope/SKILL.md` is mirrored in the package (types +
  `envelope.schema.json` + version bump) — same PR, always.
- If `packages/pi-agentic-workflow/` was touched: `bun run test` passes there.
  Nothing to re-bundle by hand: `skills/` at the repo root is the only skills
  tree in git, and the package stages its filtered copy at test and pack time
  (that copy is gitignored and deleted again by `postpack`).
  `test/alias-coverage.test.ts` and `test/skill-parity.test.ts` read both
  trees; the staged one is always rebuilt first, so it is never stale.

<!-- host-byte-split: a truncating host keeps the transfer-relevant prefix above this line; everything below is read on demand by path (`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") guide-bytes` checks the prefix against 32,768 B) -->

### Where the gate runs

The gate is local-first (owner decision 2026-11-04): `bun scripts/local-gate.ts`
runs every check the remote gate runs, in the same order. Independent steps run
concurrently in a bounded worker pool (`--jobs`, one worker per CPU capped at 6
by default) under a dependency graph that holds apart the steps that would race
on the same bytes (`schema-build`'s dist and every step that reads or rebuilds
it); with bail — the default — the first red stops the dispatch, in-flight
steps finish, and dependents of the red never run (`--no-bail` keeps going and
skips a failed step's transitive dependents instead). `--install-hook` writes a
`pre-push` hook that runs the offline subset and spends the push range first
(`--push-base`; a `test-impact` verdict of `empty` — prose and assets only —
skips the code-side test steps, issue #940; no ref update or deletions only
publish nothing and exit 0 before any range step; an unprovable base leaves the
range-bound steps dropped). A checkout carrying the old hook reinstalls it with
`bun scripts/local-gate.ts --install-hook` (works from a worktree); the installed
hook passes `--jobs auto` (load-sized, `AGENTIC_WORKFLOW_GATE_JOBS` overrides).
The shared-document classes (issue #498, plus #630's telemetry class) arm the
same way: `.gitattributes` names each class's paths, `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") shared-merge
--install` writes the driver config a clone never inherits, and arming is optional —
an unarmed clone degrades to git's textual merge. The write-path contract is
[`writer-driver-contract@1`](packages/agentic-workflow/README.md); the generated
projection carries no per-regeneration line, so two regenerations merge as plain
text, and the residual case (two branches inserting a row in one sorted table)
is `docs/generated/**`'s driver, armed by `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") docs-generated-merge
--install`. Either way the gate's `docs-generated-projection` step runs
`docs-generate --check` on every push — offline and not test-gated, because a
prose-only push is exactly the push that stales the projection.
The remote gate is manual only — `gh workflow run root-suite.yml --ref <branch>` —
for a branch you cannot run locally.

**Runtime convention — bun runs scripts and tests; the runner's native surface
is a compiled bun-only binary with a Node-compatible JS launcher fallback.**
`AGENTIC_WORKFLOW_RUNTIME=bun|node` wins everywhere it is set.
Outside that override: (a) **manual invocation** of repo scripts is bun-first
(`bun scripts/x.mjs`, `bun run <pkg-script>`), with the same command under node
as the guaranteed fallback — skill prose and usage strings show the bun form, and
skills running in user projects resolve bun-else-node at invocation
(`npm_config_user_agent` starting with `bun/` pins bun); (b) **the runner** is a
`bun compile --trim` compiled binary and bun-only (unit 1011, IR6), published as
platform `optionalDependencies` behind the npm launcher (`dist/bin/agentic-workflow.js`)
from `bin/launcher.ts`, which executes the host binary and falls back to the bundled
Node-compatible JS CLI (`dist/bin/agentic-workflow-cli.js`) when that platform package
is absent. The runner build keeps no node runtime leg — no `test:node` script, no
node-compat gate step, no bun→node spawn resolution; `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") runner resolve` answers the installed binary first,
then the package-installer fallback set (owner: `runner-contract/references/RUNNER.md`).
**The crate is typed**: strict TS, type-checked by the gate's `typecheck` step and
built to `dist/` by `bun run --cwd packages/agentic-workflow build` (unit 1045, D2).
The launcher and script shebangs stay `#!/usr/bin/env node` — the portable
fallback, since a shebang cannot express "bun else node". **The suite's bun-first
rule extends to the gate.** Per file, tests are bun-first —
`bun test scripts/<file>.test.mjs`, with `node --test scripts/<file>.test.mjs` as the
guaranteed fallback — and the whole gate runs under either runtime:
`scripts/run-root-suite.ts` adapts the invocation per runtime (`bun test`
subcommand vs `node --test` flag), wraps every suite process in two external bounds
— a 120s suite wall-clock killer (a suite declares its own higher bound in
  `scripts/test-timeout-allowlist.json` when load alone pushes it past the
  shared one) and a sampled 1.5 GB memory cap, both
signal-based because a microtask-starved loop never fires a runner's own timer
(issue #493) — and the per-test budget defaults to 10s per test; a suite that
measured above it is named, with its reason and cost, in
`scripts/test-timeout-allowlist.json`. CI still runs `node scripts/run-root-suite.ts`; the node-only
carve-out issue #329 pinned is gone (`bun scripts/run-root-suite.ts` died with
`Cannot use test outside of the test runner`), and `scripts/invocation-drift.ts`
pins this paragraph's facts.

**Tool choice is re-decided every turn.**
Manual invocation runs `bun` before `node` and search runs `rg` before `grep`;
both stay legitimate as the documented fallback when the preferred tool is
absent — check availability once per session with
`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") setup-env --check` (`docs/workflow/SETUP.md`), never assume it.
The `rg`-first *search feature* stays #269's; this rule owns tool choice only.
Retrieval routes by content type (issue #816): prose questions — paraphrases,
"what do the docs say" — go to the doc index (`doc --query`, hybrid-resolved;
the keyword-only paths stay keyword-searchable inside it), exact strings and
regex to `rg`, symbols to the LSP; the index answers relevance, never truth.

**Every CLI reports through the feedback channel.** A long run says so through
`src/feedback/index.ts` (`--debug`/`--profile`), every line on **stderr**; contract
owner: [`docs/workflow/FEEDBACK.md`](docs/workflow/FEEDBACK.md).


## Project charter

> **Written by `/init-workspace` — never guessed by an agent.** The charter is
> this project's own answer to *what this project is and how it wants to be
> worked on*, captured at bootstrap in two layers. It exists because a workflow
> that consents to every byte it writes but never asks *what the project is*
> leaves every agent to assume product identity, platform, deployment, and
> policy — the exact failure `ask-dont-infer` exists to prevent.

**Content rule (evidence-bound).** The charter records **decisions, policies
and commands — never derivable-from-code description** (arXiv 2602.11988:
repository-overview context files cost tokens with no success gain while
instructions work). A sentence the reader
could reconstruct by listing the directories does not belong here. Each answer is positioned and sized per the documentation map above —
the charter stays this section plus the registered docs, never one monolithic
document.

**Identity layer — filled at bootstrap, blocking.** `/init-workspace` asks
these before writing any substrate byte; the workflow may not guess them, and
an unanswered one halts the run through the fail-closed open-question flow
(cheap-to-undo answers may be recorded as dated assumptions instead — but
these five are expensive to undo, so they are answered or the run stops):

- **Project kind:** library-first monorepo — the deterministic CLI crate and the pi package are the strongest artifacts; the skills tree is the standard's specification. Declared horizon: a custom pi runner that applies the flow in order, then a server that executes it (CLI, web, remote); MQTT is the working transport candidate (owner decision 2026-11-28)
- **Who uses it and why:** Owner-first: the repositories and agents that install the workflow. The owner resolves conflicts, and some parts stay opinionated (mainly the shipped defaults, which may become mandatory)
- **Deployment & serving:** not deployed — distribution is npm (the packages) plus the GitHub forge; the runner-server vision is roadmap, not state (owner decision 2026-11-28)
- **License:** MIT
- **Ceremony profile seed:** assumed 2026-11-28 (owner chose decide-for-me) — docs-step: paid; captures: discarded (no UI to capture); review-passes: packages, skills, docs (code, docs, security, perf; the web-only passes are out); publish-gate: paid; test-policy: paid — re-confirm at the first review-pack run

**Domain layer — open-with-defaults.** Asked once at bootstrap; an unanswered
item is recorded as a **dated assumption** (`assumed <YYYY-MM-DD> — <value>;
surfaced and re-confirmed by the first unit that needs it`), never re-asked at
every bootstrap, never a silent default:

- **Tests & gate policy:** a green `bun scripts/local-gate.ts` before every merge; a push runs the offline subset (the pre-push hook); suites run bun-first with the node fallback; skill and docs budgets via `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") skill-context`
- **Dependency policy:** exact pins in one bun-workspace lockfile; vendored code keeps a provenance header (source, author, version, license); no backward-compat support — a superseded surface is deleted in the change that supersedes it
- **Documentation policy:** docs drive the work; generated surfaces (`docs/generated/`, the roadmap tables) are written only by `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") docs-generate`; committed docs are English-only (permanent); documentation currency ships with the unit
- **Required tooling:** bun-first with the node fallback (`AGENTIC_WORKFLOW_RUNTIME` override), `rg` over `grep`, the `gh` CLI — availability is checked every session via `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") setup-env --check`, never assumed
- **Data / PII:** none — the repo processes no personal or production data; the doctor bundles ship anonymized
- **Config posture:** every declared option is materialized explicitly; a new tunable answers the four config-policy questions before it enters the unified config
- **i18n:** none — committed artifacts are English-only; bilingualism is a web-layer rendering concern, never a committed artifact (owner decision 2026-10-27, #232)

**Objectives layer — filled at bootstrap, open-with-defaults.** Layer 3 asks
what the repository is *for* and how this team engineers, then records each
answer here with the workflow behaviour it toggles. An unanswered slot is
recorded as a dated assumption (`assumed <YYYY-MM-DD> — <value>`), never a
silent default; a value this project already declares is kept as written and
never overwritten by a recommendation:

- **Repo purpose:** evolve the workflow from a skills standard into a custom pi runner that applies everything in the correct order and keeps the docs in order via /flow and the deterministic commands — without removing the human. Long-term: a server that runs it, launchable from a CLI, the web or a remote server; MQTT is the working transport candidate (owner decision 2026-11-28)
- **Users:** the repositories and agents that install the workflow. Owners win on conflict, but some parts are and must stay opinionated (mainly the shipped defaults, which can become mandatory). It must stay easy for a user to add their own hooks/plugins that write the docs elsewhere — e.g. an adapter fully replacing the roadmap file with GitHub or a kanban
- **Team shape:** solo owner; external contributions arrive as PRs the owner integrates — the commit log is one human author plus journal bots (git shortlog evidence)
- **Optimization target:** assumed 2026-11-28 — stability
- **Automation appetite:** assumed 2026-11-28 — automations only after the gate is stable

**Engineering posture — filled at bootstrap, open-with-defaults.** The
*why-grade* decisions a later unit reads instead of re-deriving: each slot
records the team's rule, never a recommendation the team did not confirm. The
dependency questions (pinning, vendoring, deprecation) refine the domain
layer's **Dependency policy** slot above — one home, never a second slot.

- **Testing strategy:** suites beside each change, bun-first, plus the root gate whose worker runs the same per-file invocation
- **Architectural boundaries:** product vs project domain separation → machine: bun test tests/domain-separation.test.ts (the scaffold-purity core; the two-way sweep stays person-run per IR7) · runner grammar residency → machine: tests/cli-coverage.test.ts + scripts/runner-launcher-drift.ts · closed-vocabulary residency → machine: published-vocabulary-parity · English-only committed artifacts → machine: docs-language · host-neutral core → machine: packages/pi-core/test/core-boundary.test.ts

  One entry per declared boundary, in the machine-checked shape:
  `<boundary> → machine: <mechanism>` or `<boundary> → prose-only`. Prose-only
  is an honest answer, never an accident: it marks a boundary to materialize.
- **Production verification:** n/a for a repo with no running service — CI (`root-suite.yml`) runs the same root suite manually for branches that cannot run locally (assumed 2026-11-28; re-touched when the server vision ships)
- **Evidence driver:** n/a — no UI captures; the runner's receipts (charter, gate, review) and the suite outputs are the evidence (assumed 2026-11-28, aligned with captures: discarded)

  The one command a capture criterion invokes. The workflow records and invokes
  it; it never ships a driver. With no driver declared, a criterion naming
  `artifact: screenshot|video|state-snapshot` fails closed with a `manual:` label
  instead of passing on prose (`skills/verification-contract/SKILL.md`).

  The same slot declares the project's **intent command** beside the capture
  driver: the one product-surface command that exercises the user-facing
  behaviour (`"n/a — no product surface"` when the project declares none). It is
  project-declared, never inferred: a project may declare zero intent commands,
  and the full verification stage then records the explicit limitation and
  derives `fail` rather than an invented pass. Adding one over time is a normal
  unit, not a config migration. The reader is the same slot (`readDriver`), and
  the runner's `staged-verification` family consumes it; no runtime infers the
  command.
- **Decision records:** unit-level decisions live in the unit's decisions.md; a cross-unit decision is promoted into exactly ONE permanent owner doc (the Inviolable rules for a law, ARCHITECTURE.md for structure, ARCHITECTURAL_INVARIANTS.md for a checkable property) and the unit cites it, never copies it — a record lands before the irreversible work it governs; `docs/workflow/TELEMETRY.md` is the decision home for the telemetry attribution rule (#947 D1)

  A `cross-unit` decision is promoted by the procedure in
  `docs/architecture/ARCHITECTURE.md` § Promoting a decision; the value above
  names this project's own home, in addition to the three owner docs that
  procedure maps.
- **API posture:** fail-closed at every machine boundary: typed envelopes, closed vocabularies, refusal receipts (EDIT REFUSAL, GATE REJECTION, SCAFFOLD REFUSAL); the CLI never invents an acceptance token

**Verification-criteria catalogue.** What "done" means *at this project*,
beyond the workflow's generic baseline — per-surface acceptance criteria,
which review passes apply per surface type, framework-specific gate commands,
docs coverage, captures, manual-check rows — lives in
[`docs/workflow/VERIFICATION_CRITERIA.md`](docs/workflow/VERIFICATION_CRITERIA.md)
with its provenance per criterion. Triage and execution consume the catalogue
and never invent acceptance criteria silently.

## Docs site

The generated documentation projection (`docs/generated/**` — the reverse edge of
"docs drive the work", issue #396) is plain markdown, rendered only by the
repository's own emitter (`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") docs-generate`), never hand-written.
The same emitter syncs the two roadmap tables (fix #507): a feature folder without
a row gains one, every hand-owned cell passes through untouched, and a unit doc's
`roadmap_summary:` overrides its row's summary cell — edit the unit doc, never the
table. The declaration the emitter reads (omitting the other keys keeps its
defaults: `docs/generated`, no build step, no map script):

```
- format: md
```

## Config policy for new features

The unified config (issue #427) is the only place a user-tunable setting lives,
and a new key answers four questions in order before it enters it — owner:
[`docs/workflow/CONFIG.md`](docs/workflow/CONFIG.md) §"Adding a config key to a
feature". A key that no runtime reads is not shipped: publish the consumer or keep
the key out, with the section's defaults read from the section owner so the CLI and
the extension cannot disagree about "absent".

## Conventions

| Type | Convention |
|---|---|
| Skill directories | kebab-case (`execute-phase`) |
| Markdown docs | kebab-case or SCREAMING_CASE per existing siblings |
| Skill `name:` | matches the directory name exactly |
| Machine/config surfaces (`.claude-plugin/plugin.json` `skills` array) | alphabetical |
| Narrative surfaces (README "The skills" `###` sections, `docs/workflow/SKILLS.md`) | flow order (the stage a skill runs at: Setup, Design, Plan, Execute, Review & audit, Decide, Document, Session, Repo maintenance, Autopilot) — never alphabetized |

## Worktree creation

Worktrees live under `.worktrees/<flat-name>` at the repository root — one flat
leaf, the branch name with `/` replaced by `-` — and **never** under
`.git/worktrees/`, git's private worktree-administration namespace: a container
there collides with git's admin directories, and `git worktree prune` deletes
entries there that are not registrations — recursively, with the working tree
and its uncommitted work inside it (`IR8`; the guard
`scripts/worktree-guard.mjs` reports `ADMIN_NAMESPACE`). The branch naming table,
the ordered steps, the Serena configuration copy, the failure modes, the removal
order and the prune policy (gated by `aw.worktreePrunePolicy`, `deny` by default)
are one hop away in [`docs/workflow/WORKTREES.md`](docs/workflow/WORKTREES.md) —
read it before creating, moving or recovering a worktree, and follow its steps in
order.

## Skills available in this repo

The authoring contract is
[`docs/workflow/SKILL_AUTHORING.md`](docs/workflow/SKILL_AUTHORING.md), which also
carries the repo-maintenance skill's rules (`skill-lint`: run it after editing any
`SKILL.md`, it reports and repairs nothing, and it is `user-invocable: false` with
`metadata.internal: true` so the `skills` CLI never offers it to a target project).
When repeated searches or documentation lookups happen here, prefer creating or
refining a skill over re-deriving the knowledge.

## Distribution

The skills install with the [`skills`](https://github.com/vercel-labs/skills) CLI:
`npx skills add gtrabanco/agentic-workflow`. There is no build step — adding a
skill is adding a `skills/<name>/SKILL.md`; replication guidance is
[`docs/workflow/REPLICATE.md`](docs/workflow/REPLICATE.md).

## Machine regions (volatile, last)

The three versioned blocks below are the parts of this guide a unit re-pins most
often. They sit **last** on purpose: a prompt cache keeps a prefix, so a unit that
adds one `normative-surfaces@1` row invalidates only the bytes after its own change
instead of everything below it (owner: `docs/workflow/LOADING.md`).

### Normalizer inventory (this repository)

The rule that orders these steps — and the fact that a post-freeze byte change voids
the receipts that bound those bytes — is owned by
`skills/execute-phase/references/PRE_EXECUTION_GATE.md` §"Normalizer order"; this list
only says which of **our** steps rewrite bytes and where they sit relative to a
snapshot or acceptance freeze. `tests/pre-execution-quality.test.ts` parses this
block and refuses the schedule if a mutating step is ever re-marked as a tail step.

```text
normalizer-inventory@1
step | kind | side
skill-lint | the authoring lint — reports, never repairs (the train stamps versions; there is no bump writer) | n/a
bun run bundle:skills | generator (stages the pack-time skill bundle at `packages/pi-agentic-workflow/skills/`; gitignored and removed by `postpack`, so it is build output, never a committed mirror) | before
bun run build (packages/agentic-workflow-schema) | generator (bun, `scripts/package-build.ts`, emits `dist/`) | before
bun run build (packages/agentic-workflow) | generator (bun, `scripts/package-build.ts`, emits `dist/`) | before
generate-pre-execution-schemas.ts | generator (writes the two `pre-execution-*.schema.json` projections) | before
generate-verification-schemas.ts | generator (writes the verification schema projections) | before
generate-pre-execution-schemas.ts --check | check-only (drift report, `bun run check:pre-execution-schemas`) | after
generate-verification-schemas.ts --check | check-only (drift report, `bun run check:verification-schemas`) | after
pre-execution-snapshot.mjs verify | check-only (re-derives a bound digest, writes nothing) | after
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") skill-context (--routes) | check-only (budget report, writes nothing) | after
probe-sha256-paths.ts (packages/agentic-workflow-schema) | check-only (SHA-256 path and cost probe, `bun run probe:sha256-paths`, prints digests/timings, writes nothing) | after
formatter | none declared — this repository has no Prettier, Biome or EditorConfig configuration, so the formatter category is empty here | n/a
```

### Normative surfaces (the drift gate's scope)

A *normative surface* is a place that orders what an agent may do next: a flag it
may pass, a gate trace it may print, a verdict it may emit, a field it may write,
a route it may hand off to. Feature 28's AC15 binds each of those to the machine
surface that accepts it — the schema package's published vocabularies
(`packages/agentic-workflow-schema/src/`), the `argument-hint:` frontmatter of each
skill, and the skill directory itself. **Which** package owns a vocabulary is not
this table's question: `vocabulary-residency@1`
([`docs/architecture/ARCHITECTURAL_INVARIANTS.md`](docs/architecture/ARCHITECTURAL_INVARIANTS.md))
owns that rule, and reading this inventory as a residency policy is the misreading
that produced issue #643. The gate reads **versioned grammar only**:
a `block:` id, a `fenced:` fixed-output contract, a `table:` section, a
`schema-export:` published const read from committed source, or frontmatter.
It never parses a sentence, so a surface with no fixed grammar in the `grammar` cell
is the defect this table exists to prevent, and `tests/normative-drift.test.mjs`
fails closed on it. `machine` names the vocabulary the surface's tokens resolve
against (`+` joins several); `must-name` is `yes` only where the machine's every
value must be ordered by some surface, which is the direction that catches a value
published and never declared anywhere else. The `#` lines are directives: host
commands a hand-off may print that are not skills.

```text
normative-surfaces@1
# hand-off-host-commands: clear
surface | file | grammar | machine | must-name
skill-declared-arguments | skills/*/SKILL.md | frontmatter:argument-hint | n/a | no
vocabulary-residency | docs/architecture/ARCHITECTURAL_INVARIANTS.md | block:vocabulary-residency@1 | n/a | no
inviolable-rules | AGENTS.md | block:inviolable-rules@1 | n/a | no
closing-hand-offs | skills/*/SKILL.md | fenced:→ Next: | skill | no
gate-rejection-types | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:GATE_REJECTION_TYPES | gate-rejection-type | yes
gate-rejection-vocabulary | skills/pre-execution-review/references/POLICY.md | block:gate-rejection-vocabulary@1 | gate-rejection-type | yes
coverage-exemption-ground | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:COVERAGE_EXEMPTION_GROUNDS | coverage-exemption-ground | no
coverage-diet-grammar | skills/unit-lane/references/TESTS.md | fenced:coverage-diet@1 | coverage-exemption-ground+gate-rejection-type | no
preflight-gate-traces | skills/execute-phase/references/PREFLIGHT.md | fenced:GATE REJECTION — | gate-rejection-type | no
pre-execution-gate-trace | skills/execute-phase/references/PRE_EXECUTION_GATE.md | fenced:GATE REJECTION — | gate-rejection-type | no
sensor-labels | skills/workflow-status/references/PRE_EXECUTION.md | table:One label per stage | n/a | no
product-audit-trigger | skills/product-audit/SKILL.md | block:audit-trigger@1 | n/a | no
product-audit-finding-route | skills/product-audit/SKILL.md | block:finding-route@1 | n/a | no
coverage-gap-grammar | skills/product-audit/references/AUDIT_DIMENSIONS.md | block:coverage-gap@1 | n/a | no
journal-corpus-grammar | skills/product-audit/references/AUDIT_DIMENSIONS.md | block:journal-corpus@1 | n/a | no
test-surplus-grammar | skills/product-audit/references/AUDIT_DIMENSIONS.md | block:test-surplus@1 | n/a | no
sweep-declaration-grammar | skills/execute-phase/references/FOLDING.md | block:sweep-declaration@1 | n/a | no
fold-citation-grammar | skills/execute-phase/references/FOLDING.md | block:fold-citation@1 | n/a | no
snapshot-commands | skills/pre-execution-review/references/SNAPSHOT.md | fenced:--stage | pre-execution-stage+pre-execution-unit-kind | no
ledger-ownership-map | skills/pre-execution-review/references/LEDGERS.md | block:ledger-ownership@1 | n/a | no
ledger-review-mark-shape | skills/pre-execution-review/references/LEDGERS.md | block:review-mark@1 | n/a | no
ledger-finding-mark-shape | skills/pre-execution-review/references/LEDGERS.md | block:finding-mark@1 | n/a | no
ledger-gate-ran-mark | skills/pre-execution-review/references/LEDGERS.md | block:gate-ran@1 | n/a | no
gate-producer-grammar | skills/pre-execution-review/references/LEDGERS.md | block:gate-producer@1 | n/a | no
machine-ledger-commit-policy | skills/pre-execution-review/references/LEDGERS.md | block:machine-ledger-commit@1 | n/a | no
tier-cost-ledger | docs/workflow/TIER_COST.md | block:tier-cost@2 | n/a | no
tier-cost-comparison | docs/workflow/TIER_COST.md | block:tier-cost-compare@1 | n/a | no
tier-cost-grammar-v3 | packages/agentic-workflow/README.md | block:tier-cost@3 | n/a | no
sensor-envelope-fields | skills/workflow-status/references/SENSOR_CORE.md | block:sensor-fields@1 | envelope-field | no
batch-plan-fields | skills/batch-scheduler/references/PLAN.md | table:batch-fields@1 | n/a | no
batch-reason-kind-vocabulary | packages/agentic-workflow-schema/src/batch-plan.ts | schema-export:BATCH_REASON_KINDS | batch-reason-kind | no
batch-finding-code-vocabulary | packages/agentic-workflow-schema/src/batch-plan.ts | schema-export:BATCH_FINDING_CODES | batch-finding-code | no
batch-size-hint-vocabulary | packages/agentic-workflow-schema/src/batch-plan.ts | schema-export:BATCH_SIZE_HINTS | batch-size-hint | no
phase-batching-decision-vocabulary | packages/agentic-workflow-schema/src/phase-batching.ts | schema-export:PHASE_BATCHING_DECISIONS | phase-batching-decision | no
phase-batching-reason-vocabulary | packages/agentic-workflow-schema/src/phase-batching.ts | schema-export:PHASE_BATCHING_REASON_KINDS | phase-batching-reason | no
phase-batching-tool-harness-vocabulary | packages/agentic-workflow-schema/src/phase-batching.ts | schema-export:PHASE_BATCHING_TOOL_HARNESSES | phase-batching-tool-harness | no
phase-batching-cache-posture-vocabulary | packages/agentic-workflow-schema/src/phase-batching.ts | schema-export:PHASE_BATCHING_CACHE_POSTURES | phase-batching-cache-posture | no
guard-modes | packages/agentic-workflow-schema/src/config.ts | schema-export:GUARD_MODES | guard-mode | no
guard-names | packages/agentic-workflow-schema/src/config.ts | schema-export:GUARD_NAMES | guard-name | no
guard-reference-table | docs/workflow/CONFIG.md | table:guard-reference@1 | n/a | no
doc-degradation-vocabulary | packages/agentic-workflow-schema/src/doc-envelope.ts | schema-export:DOC_DEGRADATIONS | doc-degradation | no
doc-provenance-format-vocabulary | packages/agentic-workflow-schema/src/doc-provenance.ts | schema-export:DOC_PROVENANCE_FORMATS | doc-provenance-format | no
ceremony-profile-piece-vocabulary | packages/agentic-workflow-schema/src/ceremony-profile.ts | schema-export:CEREMONY_PROFILE_PIECES | ceremony-profile-piece | no
ceremony-profile-adoption-vocabulary | packages/agentic-workflow-schema/src/ceremony-profile.ts | schema-export:CEREMONY_PROFILE_ADOPTIONS | ceremony-profile-adoption | no
ceremony-profile-refusal-vocabulary | packages/agentic-workflow-schema/src/ceremony-profile.ts | schema-export:CEREMONY_PROFILE_REFUSALS | ceremony-profile-refusal | no
ceremony-profile-block | packages/agentic-workflow-schema/README.md | block:ceremony-profile@1 | n/a | no
interview-bank | skills/init-workspace/references/ENGINEERING_INTERVIEW.md | block:interview-bank@1 | n/a | no
charter-state | packages/agentic-workflow/README.md | block:charter-state@1 | n/a | no
elicitation-checklist | skills/unit-lane/references/ELICITATION.md | block:elicitation-checklist@1 | n/a | no
pre-spec | skills/unit-lane/references/ELICITATION.md | block:pre-spec@1 | n/a | no
materialization-outcome-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:MATERIALIZATION_OUTCOMES | materialization-outcome | no
materialization-finding-code-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:MATERIALIZATION_FINDING_CODES | materialization-finding-code | no
materialization-candidate-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:MATERIALIZATION_CANDIDATE_KINDS | materialization-candidate-kind | no
materialization-rung-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:MATERIALIZATION_RUNGS | materialization-rung | no
artifact-evidence-kind-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:ARTIFACT_EVIDENCE_KINDS | artifact-evidence-kind | no
materialization-grammar | packages/agentic-workflow/README.md | block:materialization@1 | materialization-outcome+materialization-finding-code+artifact-evidence-kind+materialization-rung | no
delivery-condition-kind-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:DELIVERY_CONDITION_KINDS | delivery-condition-kind | no
delivery-condition-verdict-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:DELIVERY_CONDITION_VERDICTS | delivery-condition-verdict | no
delivery-condition-finding-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:DELIVERY_CONDITION_FINDINGS | delivery-condition-finding | no
delivery-condition-refusal-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:DELIVERY_CONDITION_REFUSALS | delivery-condition-refusal | no
delivery-condition-grammar | skills/triage-issue/references/ISSUE_PROCESS.md | block:delivery-condition@1 | delivery-condition-kind | no
delivery-condition-report | packages/agentic-workflow/README.md | block:delivery-conditions@1 | n/a | no
exit-semantics | packages/agentic-workflow/README.md | block:exit-semantics@1 | n/a | no
doc-provenance-grammar-family-vocabulary | packages/agentic-workflow-schema/src/doc-provenance.ts | schema-export:DOC_GRAMMAR_FAMILIES | doc-grammar-family | no
doc-provenance-stamp | packages/agentic-workflow-schema/README.md | block:doc-provenance@1 | doc-provenance-format+doc-grammar-family | no
continuation-refusal-vocabulary | packages/agentic-workflow-schema/src/continuation.ts | schema-export:CONTINUATION_REFUSALS | continuation-refusal-type | yes
gate-receipt-verdicts | packages/agentic-workflow-schema/src/gate-receipt.ts | schema-export:GATE_RECEIPT_VERDICTS | gate-receipt-verdict | yes
gate-receipt-check-statuses | packages/agentic-workflow-schema/src/gate-receipt.ts | schema-export:GATE_CHECK_STATUSES | gate-check-status | yes
gate-receipt-freshness | packages/agentic-workflow-schema/src/gate-receipt.ts | schema-export:GATE_RECEIPT_FRESHNESS_CODES | gate-receipt-freshness | no
gate-receipt-grammar | packages/agentic-workflow-schema/README.md | block:gate-receipt@1 | n/a | no
claim-staleness-grammar | packages/agentic-workflow/README.md | block:claim-staleness@1 | n/a | no
ask-dont-infer-rule | skills/unit-lane/references/DESIGN.md | block:ask-dont-infer@1 | n/a | no
evidence-staleness-rule | skills/unit-lane/references/DESIGN.md | block:evidence-staleness@1 | n/a | no
activity-fusion | skills/unit-lane/references/PLAN.md | block:activity-fusion@1 | n/a | no
review-topology | skills/review-change/SKILL.md | block:review-topology@1 | n/a | no
residual-promise-grammar | skills/unit-lane/references/DESIGN.md | block:residual-promise@1 | n/a | no
relay-status-grammar | skills/unit-lane/references/RELAY.md | block:relay-status@1 | n/a | no
relay-closeout-grammar | skills/unit-lane/references/RELAY.md | block:relay-closeout@1 | n/a | no
relay-dispatch-grammar | skills/unit-lane/references/RELAY.md | block:relay-dispatch@1 | n/a | no
journal-fragment-grammar | packages/agentic-workflow/README.md | block:journal-fragment-grammar@1 | n/a | no
journal-write-grammar | packages/agentic-workflow/README.md | block:journal-write-grammar@1 | n/a | no
journal-headless-grammar | packages/agentic-workflow/README.md | block:journal-headless-grammar@1 | n/a | no
runner-mapping | skills/runner-contract/references/RUNNER.md | block:runner-mapping@1 | n/a | no
runner-set | skills/runner-contract/references/RUNNER.md | block:runner-set@1 | n/a | no
journal-entry-contract | packages/agentic-workflow-schema/src/journal.ts | schema-export:JOURNAL_ENTRY_KINDS | journal-entry | no
journal-errata-marker | packages/agentic-workflow-schema/src/journal.ts | schema-export:JOURNAL_ERRATA_MARKERS | journal-errata-marker | no
journal-driver-contract | packages/agentic-workflow/README.md | block:journal-driver-contract@1 | n/a | no
turn-contract-fields | skills/orchestration-envelope/references/TURN_CONTRACT.md | block:hand-off-fields@1 | envelope-field:next | yes
turn-contract-transitions | skills/orchestration-envelope/references/TURN_CONTRACT.md | block:hand-off-transitions@1 | workflow-intent | no
turn-contract-receipt | skills/orchestration-envelope/references/TURN_CONTRACT.md | block:turn-contract-receipt@1 | n/a | no
machine-region-verdict-vocabulary | packages/agentic-workflow-schema/src/machine-region-retirement.ts | schema-export:MACHINE_REGION_VERDICTS | machine-region-verdict | no
machine-region-reason-vocabulary | packages/agentic-workflow-schema/src/machine-region-retirement.ts | schema-export:MACHINE_REGION_REASONS | machine-region-reason | no
machine-region-consumer-class-vocabulary | packages/agentic-workflow-schema/src/machine-region-retirement.ts | schema-export:MACHINE_REGION_CONSUMER_CLASSES | machine-region-consumer-class | no
open-questions-block | skills/orchestration-envelope/references/TURN_CONTRACT.md | block:open-questions@1 | continuation-refusal-type | no
needs-input-route-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:NEEDS_INPUT_ROUTES | needs-input-route | no
substrate-class-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:SUBSTRATE_CLASSES | substrate-class | no
substrate-coverage-block | packages/agentic-workflow/README.md | block:substrate-coverage@1 | substrate-class | no
path-protection-contract | skills/orchestration-envelope/references/TURN_CONTRACT.md | block:path-protection@1 | path-protection-reason | no
fold-path-checkpoint | skills/fold-findings/references/FOLD_PROCESS.md | block:fold-path-checkpoint@1 | path-protection-reason | no
spec-requirement-ids | docs/features/_TEMPLATE/SPEC.md + docs/fix/_TEMPLATE/SPEC.md + template/docs/features/_TEMPLATE/SPEC.md + template/docs/fix/_TEMPLATE/SPEC.md | block:spec-requirement@1 | n/a | no
task-spec-links | docs/features/_TEMPLATE/SPEC.md + docs/fix/_TEMPLATE/SPEC.md + template/docs/features/_TEMPLATE/SPEC.md + template/docs/fix/_TEMPLATE/SPEC.md | block:task-spec-link@1 | n/a | no
citation-closure | docs/features/_TEMPLATE/SPEC.md + docs/fix/_TEMPLATE/SPEC.md + template/docs/features/_TEMPLATE/SPEC.md + template/docs/fix/_TEMPLATE/SPEC.md | block:citation-closure@1 | n/a | no
log-kind-vocabulary | docs/features/_TEMPLATE/SPEC.md + docs/fix/_TEMPLATE/SPEC.md + template/docs/features/_TEMPLATE/SPEC.md + template/docs/fix/_TEMPLATE/SPEC.md | block:log-kind@1 | n/a | no
findings-carrier | docs/features/_TEMPLATE/SPEC.md + docs/fix/_TEMPLATE/SPEC.md + template/docs/features/_TEMPLATE/SPEC.md + template/docs/fix/_TEMPLATE/SPEC.md | block:findings-table@1 | n/a | no
evidence-excerpt-grammar | docs/features/_TEMPLATE/SPEC.md + docs/fix/_TEMPLATE/SPEC.md + template/docs/features/_TEMPLATE/SPEC.md + template/docs/fix/_TEMPLATE/SPEC.md | block:evidence-excerpt@1 | evidence-excerpt-shape | no
findings-severity-ladder | skills/review-implementation/references/CLASSIFY.md | block:finding-severity-ladder@1 | finding-severity-ladder | no
findings-impact | skills/review-implementation/references/CLASSIFY.md | block:finding-impact@1 | finding-impact | no
pass-name-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:PASS_NAMES | pass-name | no
triage-verdict-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:TRIAGE_VERDICTS | triage-verdict | no
triage-criteria-provenance-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:TRIAGE_CRITERIA_PROVENANCE | triage-criteria-provenance | no
setup-defect-route | skills/triage-issue/references/ISSUE_PROCESS.md | block:setup-defect-route@1 | n/a | no
path-protection-reasons | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:PATH_GUARD_REASONS | path-protection-reason | no
content-guard-reasons | packages/agentic-workflow-schema/src/content-guard.ts | schema-export:CONTENT_GUARD_REASONS | content-guard-reason | yes
feedback-tiers | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:FEEDBACK_TIERS | feedback-tier | no
shell-tool-choice-grammar | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:NODE_SANCTIONED_SCRIPTS | node-sanctioned-script | no
risk-tier-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:RISK_TIER_KINDS | risk-tier | yes
risk-tier-signals | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:RISK_TIER_SIGNAL_KINDS | risk-tier-signal | yes
risk-tier-reasons | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:RISK_TIER_REASONS | risk-tier-reason | yes
size-tier-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:SIZE_TIER_KINDS | size-tier | yes
review-due-kind-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:REVIEW_DUE_KINDS | review-due-kind | yes
review-due-reason-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:REVIEW_DUE_REASONS | review-due-reason | yes
review-topology-marker-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:REVIEW_TOPOLOGY_MARKERS | review-topology-marker | no
fix-debt-class-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:FIX_DEBT_FINDING_CLASSES | fix-debt-class | no
risk-tier-verdict | skills/execute-phase/references/risk-tiers.md | block:risk-tier-verdict@1 | n/a | no
passive-record | skills/execute-phase/references/risk-tiers.md | block:passive-record@1 | n/a | no
compressed-lane-grammar | docs/features/_TEMPLATE/SPEC.md + template/docs/features/_TEMPLATE/SPEC.md | block:compressed-lane@1 | n/a | no
one-shot-quote-grammar | skills/triage-issue/references/ISSUE_PROCESS.md | block:one-shot-quote@1 | n/a | no
prose-gate-retriage-grammar | docs/workflow/GATE_INVENTORY.md | block:prose-gate-retriage@1 | n/a | no
adversarial-verdict-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:ADVERSARIAL_VERDICTS | adversarial-verdict | no
adversarial-reflector-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:ADVERSARIAL_REFLECTOR_VERDICTS | adversarial-reflector-verdict | no
adversarial-stability-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:ADVERSARIAL_STABILITY_VERDICTS | adversarial-stability | no
adversarial-verdict-grammar | skills/review-change/references/ADVERSARIAL_SETUP.md | block:adversarial-verdict@1 | adversarial-verdict+adversarial-reflector-verdict+adversarial-stability | no
projection-seam-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:PROJECTION_SEAMS | projection-seam | yes
projection-op-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:PROJECTION_OPS | projection-op | yes
projection-selector-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:PROJECTION_SELECTOR_KINDS | projection-selector-kind | yes
projection-hash-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:PROJECTION_HASH_ALGORITHMS | projection-hash-algorithm | yes
guard-verdict-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:GUARD_VERDICTS | guard-verdict | yes
guard-rejection-reason-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:GUARD_REJECTION_REASONS | guard-rejection-reason | yes
projection-manifest-grammar | packages/agentic-workflow-schema/README.md | block:projection-manifest@1 | n/a | no
guard-verdict-grammar | packages/agentic-workflow-schema/README.md | block:guard-verdict@1 | n/a | no
test-impact-verdict | skills/execute-phase/references/TEST_IMPACT.md | fenced:TEST IMPACT — | n/a | no
writer-driver-contract | packages/agentic-workflow/README.md | block:writer-driver-contract@1 | n/a | no
writer-refusal-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:WRITER_REFUSAL_REASONS | writer-refusal-reason | no
shared-merge-class-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:SHARED_MERGE_CLASSES | shared-merge-class | no
shared-merge-refusal-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:SHARED_MERGE_REFUSAL_REASONS | shared-merge-refusal-reason | no
tool-inventory | packages/agentic-workflow/README.md | block:tool-inventory@1 | n/a | no
tool-doctor-envelope | packages/agentic-workflow/README.md | block:doctor-envelope@1 | n/a | no
doctor-check-status-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:DOCTOR_CHECK_STATUSES | doctor-check-status | no
doctor-install-route-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:INSTALL_ROUTES | install-route | no
doctor-wizard-move-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:WIZARD_MOVES | wizard-move | no
capability-id-vocabulary | packages/agentic-workflow-schema/src/capability-manifest.ts | schema-export:CAPABILITY_IDS | capability-id | no
host-requirement-vocabulary | packages/agentic-workflow-schema/src/capability-manifest.ts | schema-export:HOST_REQUIREMENTS | host-requirement | no
capabilities-grammar | packages/pi-core/README.md | block:capabilities-grammar@1 | capability-id+host-requirement | no
quality-metric-name-vocabulary | packages/agentic-workflow-schema/src/quality-metrics.ts | schema-export:QUALITY_METRIC_NAMES | quality-metric-name | no
quality-confidence-vocabulary | packages/agentic-workflow-schema/src/quality-metrics.ts | schema-export:QUALITY_CONFIDENCES | quality-confidence | no
quality-metrics-fields | packages/agentic-workflow/README.md | block:quality-metrics@1 | n/a | no
skill-screen-verdict-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:SKILL_SCREEN_VERDICTS | skill-screen-verdict | no
skill-consent-answer-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:SKILL_CONSENT_ANSWERS | skill-consent-answer | no
skill-extra-state-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:SKILL_EXTRA_STATES | skill-extra-state | no
skill-discovery-envelope | packages/agentic-workflow/README.md | block:skill-discovery@1 | n/a | no
review-extras-grammar | packages/agentic-workflow/README.md | block:review-extras@1 | n/a | no
test-obligation-kind-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:TEST_OBLIGATION_KINDS | test-obligation-kind | no
test-obligation-tag-grammar | skills/unit-lane/references/TESTS.md | block:test-obligation-tag@1 | test-obligation-kind | no
test-justification-grammar | skills/unit-lane/references/TESTS.md | block:test-justification@1 | n/a | no
test-deletion-authority-grammar | skills/unit-lane/references/TESTS.md | block:test-deletion-authority@1 | n/a | no
settled-carrier-grammar | docs/workflow/RETENTION.md | block:settled-carrier@1 | n/a | no
retention-declaration-grammar | docs/workflow/RETENTION.md | block:retention-declaration@1 | n/a | no
retention-archive-contract | docs/workflow/RETENTION.md | block:retention-archive@1 | n/a | no
retention-debt-receipt | docs/workflow/RETENTION.md | block:retention-debt@1 | n/a | no
decision-scope-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:DECISION_SCOPES | decision-scope | no
decision-scope-grammar | skills/unit-lane/references/DESIGN.md | block:decision-scope@1 | n/a | no
decision-promotion-grammar | skills/product-audit/references/AUDIT_DIMENSIONS.md | fenced:decision-promotion@1 | n/a | no
single-repo-leak-receipt | skills/product-audit/references/AUDIT_DIMENSIONS.md | block:single-repo-leaks@1 | n/a | no
repository-state | skills/resolve-repository-state/references/STATE_CONTRACT.md | block:repository-state@1 | n/a | no
restatement-corpus | skills/audit-docs/references/RESTATEMENT.md | block:restatement-corpus@1 | n/a | no
workflow-doctor-mine-grammar | packages/agentic-workflow/README.md | block:workflow-doctor-mine@1 | n/a | no
workflow-doctor-bundle-grammar | packages/agentic-workflow/README.md | block:workflow-doctor-bundle@1 | n/a | no
workflow-doctor-route-grammar | packages/agentic-workflow/README.md | block:workflow-doctor-route@1 | n/a | no
doctor-triage-rubric | skills/agentic-workflow-doctor/references/RUBRIC.md | block:doctor-triage-rubric@1 | n/a | no
flow-step-references | docs/workflow/LIFECYCLE.md | block:flow-step-references@1 | n/a | no
flow-stop-rules | docs/workflow/LIFECYCLE.md | block:flow-stop-rules@1 | n/a | no
flow-approval | docs/workflow/LIFECYCLE.md | block:flow-approval@1 | n/a | no
flow-session-modes | docs/workflow/LIFECYCLE.md | block:flow-session-modes@1 | n/a | no
extension-contract-states | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:EXTENSION_STATES | extension-state | no
extension-contract | packages/agentic-workflow/README.md | block:extension-contract@1 | n/a | no
site-doctor-vocabulary | apps/site/README.md | block:site-doctor@1 | n/a | no
```

### Rendered facts (prose that restates a machine value)

Where prose repeats a version, a count, or a contract id, the machine is
authoritative and the prose is the defect (AC15). Each restatement is declared
once here and the test **recomputes** the value: `claim` is a fixed form
(`literal:<exact text>`, `package-versions`), `machine` names the publisher, `+`
joins surfaces carrying the same fact; `literal:` compares the number or id inside
the quoted text, the table kinds compare every row the same way. A restatement
found in review but not pinned here is a known-issue with its re-trigger
condition, never a silent gap. The skill-surface counters this block cites are
derived by `bun scripts/skill-surface-counts.ts`, the one owner of the
derivation the drift gate imports; `count:skill-references` is derived and
printed there with no committed rendering today, so the first surface that
renders it earns a row here.

```text
rendered-facts@1
surface | claim | machine | rule
README.md | pattern:(\d+) source skills | count:skill-files | equals
README.md | pattern:source skills \((\d+) user-facing | count:user-facing | equals
README.md | pattern:(\d+) workflow internals | count:workflow-internals | equals
README.md+docs/workflow/SKILLS.md | pattern:(\d+) metadata-internal | count:metadata-internal | equals
README.md | pattern:(\d+) discoverable | count:discoverable | equals
README.md+docs/workflow/SKILLS.md | pattern:\*\*(\d+) user-facing skills\*\* | count:user-facing | equals
docs/workflow/SKILLS.md | pattern:The (\d+)\s+user-facing skills cover | count:user-facing | equals
docs/workflow/REPLICATE.md | pattern:The (\d+) installable skills | count:discoverable | equals
docs/workflow/REPLICATE.md | pattern:The \d+ installable skills \((\d+) user-facing | count:user-facing | equals
docs/workflow/REPLICATE.md | pattern:\+ (\d+) internal, including | count:workflow-internals | equals
docs/workflow/REPLICATE.md | pattern:installable set is \*\*(\d+) user-facing | count:user-facing | equals
docs/workflow/PORTABLE_PROMPT.md | pattern:user-facing skills \+ (\d+) internal steps | count:workflow-internals | equals
docs/workflow/REPLICATE.md | pattern:user-facing \+ (\d+) internal\*\* | count:workflow-internals | equals
docs/workflow/REPLICATE.md | pattern:internal\*\* \((\d+) total\) | count:discoverable | equals
docs/workflow/REPLICATE.md | pattern:\*\*User-facing \((\d+)\) | count:user-facing | equals
docs/workflow/REPLICATE.md | pattern:\*\*Internal \((\d+)\) | count:workflow-internals | equals
skills/runner-contract/references/RUNNER.md | literal:bunx @gtrabanco/agentic-workflow@5.0.3 | package:version | equals
CHANGELOG.md | package-versions | package:version | equals-each
skills/pre-execution-review/references/POLICY.md | restates:gate-rejection-vocabulary@1:gate-rejection-type | const:GATE_REJECTION_TYPES | equals-set
docs/workflow/README.md | pattern:The (\d+) companion npm packages | count:packages | equals
README.md | pattern:(\d+) companion npm packages | count:packages | equals

```

The two schema generators show the split: one script rewrites a projection or
reports on it, and only the reporting mode may run after a freeze. No script or
skill may keep a second copy of this list.
