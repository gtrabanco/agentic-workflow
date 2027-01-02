# Skill system reference

The skills that make up the agentic workflow, grouped by role.

**17 user-facing skills** (one menu entry each) + the internal steps
composed for you: `pre-execution-review` (the planning-ledger shapes and
ownership, ledger-only after feature 61), the `review-change` findings engine
`review-implementation`, the `phase-contract` lint contract, the
`verification-contract` acceptance guard, and the workflow's own internal
review pack: `review-code`, `review-security`, `review-verify`,
`review-debt`, `review-design`, `review-a11y`, `review-brand`, `review-perf`,
`review-seo`. Additionally, **8 metadata-internal** contracts not discoverable
by the `skills` CLI (`skill-lint`, `performance-patterns`, `typescript-patterns`,
`aw-apply`, `aw-review`, `author-issues`, `pi-host-delta` and `unslop-ui`; each carries
`metadata.internal: true`, which the CLI respects to exclude from `npx skills
add` discovery). The 17 user-facing skills cover setup, repository-state discovery/resolution, the
adaptive unit lane, execution, review, audit, finding folds, docs generation,
issue triage, issue folding, session logging, workflow status, the batch scheduler and the
ceremony-failure doctor. The former fixed pipeline
(`design-feature` → `review-spec` → `plan-feature` → `review-plan`) and the
autopilot role (`ship-roadmap`) are retired (feature 61): their work lives in
`unit-lane`'s catalog steps and the companion pi package's deterministic
`advance` conductor. **skill-lint** and **typescript-patterns** is a repo-only maintenance tool (not a
workflow skill) and is excluded from the workflow skill index entirely;
**performance-patterns** is repo-only for the same reason — its catalogue names
one language and one runtime, so it is never offered to a target project.
**aw-apply** and **aw-review** are repo-only because they drive this
repository's own development — the local minimal mode (owner: [`LOCAL_MODE.md`](LOCAL_MODE.md));
their portable ceremony-free projections ship as the pi package's two `/aw-*`
prompt commands, which name the skills as their source of truth.
**author-issues** is repo-only the same way: the forge's
issue-authoring contract (reconcile before drafting, grounded claims,
emitter-shaped `## Surfaces`, owner-confirmed payloads before any `gh`
mutation).

## Which command drives what

The skills below are the steps; the user entries are the pi doors:
`/flow <unit|issue>` (drive the unit to done from machine state) and
`/draft <unit|issue>` (plan a unit, then always stop for approval — a tracked
issue with no unit folder bootstraps to the router's lane command, issue
[#757](https://github.com/gtrabanco/agentic-workflow/issues/757)).
`/unit-lane` is the internal conductor they hand their steps to — the portable
step-by-step way to run the same lane outside pi, never the first thing a pi
user reaches for. The split, the review ladder to a `MERGE-READY` receipt and
the command decision tree are [LIFECYCLE.md](LIFECYCLE.md)'s — read it before
choosing a door.

## Context budget and progressive loading

Skill metadata is always advertised by the agent, but a `SKILL.md` body enters
context only after activation. The context checker discovers every
`skills/*/SKILL.md` entrypoint and applies one default entrypoint budget;
overrides are limited to description metadata. Segmented entrypoints keep universal gates and an
explicit route in `SKILL.md`, then load detailed `references/` only when that
route needs them. References are one hop deep and must not link to more
references, so small models do not have to discover a hidden instruction chain.

The committed budget uses `ceil(UTF-8 bytes / 4)` as a deterministic estimate,
not as provider billing tokens. Every main entrypoint is capped at 2,800
estimated tokens and 240 lines, with no size exception. The nine entrypoints
refactored in the second progressive-loading pass fell from a combined 30,868
to 16,046 estimated tokens while preserving their contracts behind explicit
routes. Validate the catalog with:

```sh
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") skill-context   # the context-budget sweep (launcher and fallback forms: the runner contract)
```

Prompt caching may reduce repeated latency or billed input on a supporting
provider, but it does not shrink the active context. Correctness and context
capacity therefore rely on segmentation, not cache behavior. See
[`SKILL_CONTEXT_BUDGETS.json`](SKILL_CONTEXT_BUDGETS.json) for the enforced
limits.

## Setup

| Skill | Role | Hands off to |
|---|---|---|
| `init-workspace` | Fetch and adapt the scaffold; seed repository contracts; explicitly offer the detected Claude/Cursor/Copilot/OpenCode safety adapter without clobbering hooks; offer **Engram provisioning** for non-pi hosts the same ask-first way and report exactly what was written (`references/ENGRAM.md`) | `discover-repository-state` |
| `discover-repository-state` | Creates a frozen, evidence-backed repository-state ledger; separates facts, decisions, planned work, documentation, and inference | `unit-lane` / `resolve-repository-state` |
| `resolve-repository-state` | Sole writer that resolves an explicit fact contradiction and publishes the next frozen snapshot | the interrupted workflow step |

## The internal conductor (`unit-lane`)

One document, adaptive steps. `unit-lane` is the single conductor for a
feature or a fix — the door entries run it for you in pi, and outside pi it
is the direct way to run the lane: `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") unit-route --triage <unit>` — the symbolic form, whose
launcher and pin are the [runner contract](../../skills/runner-contract/references/RUNNER.md)'s
— reads the unit doc
against the closed catalog (`packages/agentic-workflow/src/runner/catalog.json` — `research, design, plan,
implement, tests, evidence, review, docs, release`) and returns the ordered
subset the unit needs; the model executes only that subset. At `standard` risk
tier the `design` and `plan` steps run as one investigate→orient→ask→decide
pass in one conductor session with carriers separated (issue #434; owner block
`activity-fusion@1` in `references/PLAN.md`). `unit-lane` absorbs
the retired fixed pipeline (`design-feature` → `review-spec` → `plan-feature`
→ `review-plan`) into catalog steps, and it creates the unit doc:
`docs/features/<NN>-<slug>/` for a feature (`/unit-lane <slug>`,
`/unit-lane "<idea>"`, `/unit-lane --from-issue <n>` — from pi, `/flow <n>` /
`/draft <n>` hand that same lane command over on a tracked issue with no
folder) or `docs/fix/<issue>-<topic>/` for a fix (`/unit-lane --fix <n>`).

`execute-phase` executes a unit that is already triaged (`implement`/`tests`/
`evidence` steps); docs-only units run entirely inside `unit-lane`. When a
pi-web session is present the hand-off first asks the owner — relay legs or
inline, the ask-and-stop `references/RELAY.md` §Bootstrap owns — and on
`relay` runs as Relay legs — one fresh-context leg per phase plus a
fresh-context coherence reviewer as the pre-PR gate; `references/RELAY.md`
owns that packet and leg contract, and without pi-web the per-phase hand-off
is unchanged. Every step
boundary is also a memory boundary: `unit-lane`'s `references/MEMORY.md` is the
single home of the Engram protocol — the bounded probe
(`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") memory probe`) before a session's first read, the saves at
unit start / each phase transition / close under `unit/<NN-slug>/doc`, the fixed
recall order, and the rule that a degraded layer is recorded and never blocks.
The `execute-phase` and `log-session` texts carry a pointer, never a restatement.
The
`pre-execution-review` internal pack survives only as the owner of the
planning-ledger shapes and ownership that `execute-phase` and `review-change`
consume — the standalone `SPEC-REVIEW-PASS` / `PLAN-REVIEW-PASS` gates are
retired.

## Plan (absorbed into the lane)

`plan-feature` and `plan-fix` are retired: the engineering half, sizing, and
roadmap registration are the lane's `plan` catalog step, reached from
`/unit-lane <slug>` (feature) or `/unit-lane --fix <n>` (fix).

### Internal steps (hidden from the menu; composed for you)

| Skill | Role |
|---|---|
| `pre-execution-review` | Single owner of the **planning-ledger table shapes, homes and writers**, including the durable review mark's row, that `execute-phase` and `review-change` consume. The retired `review-spec`/`review-plan` review-cycle semantics are legacy-only. `user-invocable: false` — it emits no verdict |
| `review-implementation` | Classification engine over synthesized table (fix-now / replan-in-unit / decision-required / proposal); findings only, no refactor. `user-invocable: false` — the engine `review-change` composes (and `audit-pr` / `product-audit` reuse) |
| `orchestration-envelope` | Package-owned machine-result contracts (strict Envelope v2, compact SkillOutcome v1, compatibility parsing, and deterministic snapshots) for driven worker/sensor skills. `user-invocable: false` — the conductor is the companion pi package's `advance` command (feature 62); its deterministic routing lives in `workflow-status` / `unit-lane` |
| `verification-contract` | Freezes acceptance before implementation, defines validation levels, and binds evidence to the current acceptance blob and code receipt — the two rules it owns (surface-first validators and the `discriminated-at:` record that makes a validator row AC evidence) are stated there and nowhere else. `user-invocable: false` — planners, executors, and reviewers compose it |
| `phase-contract` | The single owner of the eight phase-lint rules, the fixed PASS/BLOCKED result, and the normalized phase fingerprint. `user-invocable: false` — consumed by `execute-phase` and the lane's `plan` step |
| `review-code` | Correctness + reuse/simplification/efficiency checklist over the diff. `user-invocable: false` — one axis of `review-change`'s internal review pack |
| `review-security` | OWASP-shaped security checklist over the diff. `user-invocable: false` — internal review pack |
| `review-verify` | Runtime-behavior verification checklist (does the change actually do what it claims). `user-invocable: false` — internal review pack |
| `review-debt` | Tech-debt transform over classified table (does not rescan diff). `user-invocable: false` — internal review pack |
| `review-design` | Architecture/layering-consistency checklist over the diff. `user-invocable: false` — internal review pack |
| `review-a11y` | Accessibility checklist over UI changes. `user-invocable: false` — internal review pack |
| `review-brand` | Brand/voice-consistency checklist over user-facing copy. `user-invocable: false` — internal review pack |
| `review-perf` | Performance-regression checklist over the diff. `user-invocable: false` — internal review pack |
| `review-seo` | SEO checklist over public-facing pages/routes. `user-invocable: false` — internal review pack |

## Execute

| Skill | Role |
|---|---|
| `execute-phase` | With only a feature/fix target, executes **all remaining phases** through a bounded unit loop; an explicit `P<k>` remains atomic. Each phase gets a fresh worker context and compact receipt, tests-first implementation over the change's derived test impact set, a three-attempt default repair budget, no-progress detection, and no intermediate review ceremony. Acceptance is frozen before code. Findings inside the current unit are fixed there; unrelated findings remain proposals and never create issues automatically. A completed unit opens its PR and flips to `done` |

## Review & audit — *change → PR → product*

| Skill | Scope | Role | Hands off to |
|---|---|---|---|
| `review-change` | the **change** | Run the applicable reviews — one fused inline session for a `standard` tier, one session per pass for `high`, isolated always for `--adversarial N` (`review-topology@1`) — verify the frozen acceptance blob against the current code receipt, map criteria to diff evidence, classify once, and persist one SHA-bound verdict. **Mandatory before merge** | manual `fold-findings` → re-run `review-change` (recommended on failure) |
| `fold-findings` | the **findings ledger** | Repair the selected queue in compatible atomic batches. Every finding retains an individual ledger verdict and evidence; batching is allowed only when members share a correction rule, validator, and rollback boundary | re-run `review-change` / surface a real dispute for user decision |
| `audit-pr` | the **PR** | Read-first merge gate that **consumes the current `review-change` `REVIEW-PASS` receipt** (absent/stale with no current repair receipt → blocker routed to `/review-change`, never re-reviewed) → SHA-bound verdict receipt (`merge-ready`/`blocked`) or evidenced blockers; never edits or merges | `execute-phase` / `unit-lane` / `triage-issue` |
| `product-audit` | the **product** | Measured-trigger full-spectrum health check (`audit-trigger@1`: drift signal, threshold debt, or explicit owner request — under-threshold invocation returns `insufficient-corpus`); every dimension starts at its deterministic producer's receipt, only the non-mechanizable remainder is model-swept; dimensions the project's ceremony profile does not declare are `n/a` (#436, consumption-side); mines feature docs → proposes issues + roadmap add/remove (never auto-fixes); findings typed 1:1 with review's vocabulary, route cells are resolver hand-offs (`finding-route@1`); scope-export recurrence (≥ 2 consecutive units exporting scope → planning-quality finding routed to #64) | `triage-issue` / `unit-lane` |
| `audit-docs` | the **docs** | Audit docs ↔ READMEs ↔ roadmap ↔ code ↔ fix index for drift | report (+ optional low-risk fixes) |
| `agentic-workflow-doctor` | the **workflow's own failures** | User-initiated batch triage over the project's own record: mine the journal and the unit docs for ceremony failures, apply the fixed `doctor-triage-rubric@1` lookup, render one anonymized bundle, and route it upstream to the issue that already covers the family or a new one — with consent. Read-only about the code; the alias `aw-doctor` is a pointer to the same skill | the proposed issue numbers (filed only after an explicit yes) |

> `review-change`'s findings engine is the internal `review-implementation`
> (`user-invocable: false`) — the synthesized-table classifier it composes, and
> that `audit-pr` / `product-audit` reuse. It's not a menu entry; see
> [Internal steps](#internal-steps-hidden-from-the-menu-composed-for-you).

## Decide

| Skill | Role | Hands off to |
|---|---|---|
| `triage-issue` | Classify one-shot / fix-now / fix-in-unit / promote / postpone / wontfix / remove; a scope-membership check (before classification) routes an issue that already belongs to an open unit onto that unit's own branch; verify triggers vs. real code; every verdict records its criteria provenance and reads the project's ceremony profile before naming a surface; accepts several issues in one batch; `--prioritize-now` triages unresolved review findings and routes oversized work to a plan with new phases; `one-shot` runs inline on the owner's consent, `remove` is a measured deletion decision | `/unit-lane --fix <n>`, `execute-phase`/`fold-findings` (fix-in-unit), `/unit-lane --from-issue <n>`, or a dated comment |
| `issue-fold` | Forge-agnostic issue-reduction pass (GitHub `gh`, GitLab `glab`, Gitea/Forgejo `tea`/`gt`, local Markdown fallback): detects the provider, normalizes open issues (`id · title · body · labels · surfaces · inFlight · state`), classifies each into in-progress/excluded · blocked · fixed-on-tree · foldable, folds only surface-cohesive families into one bounded umbrella (oversized groups promote to a phased `SPEC.md` Feature), protects `inFlight` issues, and previews the consolidation table + exact commands under `--dry-run` with an `open-questions@1` consent block before any `--apply` mutation; closures carry reproduction evidence and bidirectional links/labels | `/triage-issue <n…>` or `/batch-scheduler`; `/unit-lane --from-issue <NNN>` for a promoted group |

## Session

| Skill | Role | Hands off to |
|---|---|---|
| `log-session` | Write a structured entry — summary, files, decisions + *why*, next step — appended to `docs/LOGS.md`, or written as one fragment under `.agentic-workflow/journal/` when the project opted in to the fragment carrier (#405) — so a cold reader (or the next session) resumes without re-reading git. This is the **git-traveling team journal** half of the recorded split (feature 66 D2): Engram's `mem_session_summary` and the lane's `unit/<NN-slug>/doc` topic are local decision/gotcha recall keyed by unit id, and neither mirrors the other. Manual + rich; `model: sonnet` (cheap). Complemented by free, opt-in `template/.claude/` hooks that auto-append a mechanical entry on `/clear`/exit and can re-inject the last entry on start | `/clear` (session captured) or the resume command in the entry's **Next** line |
| `workflow-status` | **Read-only sensor for programmatic orchestration.** Computes the full project state — every feature/fix with its transitive dependency closure (met/unmet), the roadmap's five-state machine, what is startable now and in which build order, open PRs + audit state, pending fixes and findings awaiting triage, the mandatory review proven from its durable `REVIEW-RAN` mark and never from a ledger that merely exists — and emits it as one fixed JSON machine envelope. The piece an external driver calls between steps. Never edits anything | the driver's next invocation (it never hands off to another skill itself) |
| `batch-scheduler` | **Read-only planner for parallel orchestration** (issues #449, #460, #509): reads the live work graph — native `blocked-by` (authoritative) + the prose `## Dependencies` soft rows (with their forge resolution state), each issue's touched surfaces (its `## Surfaces` declaration first, then `Where`/`In scope`, then the unit doc's `## Surfaces` and `Relevant files:`), the roadmap + unit docs — and emits the fixed `batch-plan@4` machine envelope: batch 1 is the runnable-now set, batch N+1 the next, one lane per surface (same-surface issues serialize, disjoint surfaces run disjoint), per-issue lane/worktree/`/unit-lane --from-issue <N>` command/reason, measured size hints (facts for the lane-count decision, never a policy), untriaged rows (`triaged: false`, never plain `satisfied-inputs`) and soft deps not delivered first (`soft-deps-open` caveats naming the dep and its batch, `state unknown` when the forge open set is unreadable), the lifecycle delta vs the previous plan, and unresolvable spots as findings — never silent omissions. **In flight is evidence**: one `gh pr list` (OPEN = running, MERGED/CLOSED = landed) plus the local branches/worktrees decide `launched[]`; a merged or parked unit doc never does. **Claims are per `(issue, lane)` and expire** on terminal evidence, a deleted worktree, a closed issue or the 48-hour TTL, reported once as `stale-claim` and pruned. **Parallel means no shared file**: a batched issue whose file claims intersect an earlier lane's waits one batch with a `file-overlap` reason, and the pair no planner can serialize — a unit already in flight beside another — stays a `file-overlap` finding; a lane whose batched issues' file tokens are provably disjoint splits into collision-free sub-groups instead of serializing whole, each split member carrying a `cohesion-split` reason naming its sub-group (a hub token claimed by three or more lane-mates keeps its claimants serialized with the hub named in the detail) — issue #865. **A claimed surface is a live risk**: a declared surface the issue's live branch leaves uncovered is reported per issue as `claimed_surface` (`batch-plan@4`), while a no-branch or merged-branch issue reports none and a diff that could not be computed is a declared `unavailable-launch-evidence-diff-issue-<n>-<cause>` degradation. **A lane nothing declares is never silent**: the issue is `surface-unknown-issue-<n>` in `degraded[]` (its lane is a guess), and a batch with two or more is a `blind-spot` finding. `postponed`/`backlog`/`human-revision-needed` issues are a `label_blocked` category, and a body triage verdict outranks a stale roadmap row. **Co-live lanes are rehearsed, never silently skipped**: every pair of live lane branches is merged headlessly with `git merge-tree`, and a conflicting pair is one `lane-probe` finding naming both partners, the paths and the recommended merge order (the lower-numbered issue first) — findings only, read-only, no model, with an `unavailable-git-rehearsal-<cause>` degradation when a path cannot be rehearsed (issue #866). A wait behind an in-flight unit — directly or transitively — is a state, never a `cycle`; a genuine loop and its downstream stay one. The dependency parser fails closed and recovers only rows that name their kind, reporting parsed-of-total. Persists claimed lanes and the last-seen issue set to `.agentic-workflow/batches.json` (untracked); `--no-state` reads pure. Plans and reports — it never spawns sessions, creates worktrees, or launches units. Works with no decision model configured (#444's optional signal layer rides on top) | its per-issue `command` values — the user or the #295 panel picks how many lanes to launch |

## Repo maintenance (specific to the agentic-workflow repo)

| Skill | Role |
|---|---|
| `typescript-patterns` | The repo-internal advanced-TypeScript reference for this repository's own `.ts` sources: 24 patterns across type-level programming, the modern compiler features with their version floors and measured behaviour, and the anti-pattern table enforced by the pinned compiler's `erasableSyntaxOnly`/`verbatimModuleSyntax` or pinned by `tests/typescript-patterns.test.ts`. Repo-only — advises this tree, never a target project |
| `skill-lint` | After editing a SKILL.md or a reference beside one: runs the content checks (`bun scripts/skill-lint.ts` — hidden comments, frontmatter tags, invisible codepoints, unpinned URLs, credential/exfiltration shapes, backslash paths, time-sensitive claims, frontmatter flow scalars; rules in `references/CHECKS.md`) and lints the authoring + machine-surface registration rules. Repo-only — reports, never repairs; the train version is stamped by `scripts/release.mjs apply` (D-40-14) |
| `performance-patterns` | Before "optimising" a hot path, or when `review-perf` needs a measured number: the sixteen-pattern catalogue with the ratios this repository measured per runtime (`references/PATTERNS.md`), the six mechanical detectors (`references/RULES.md`), the `scripts/perf-benchmarks.mjs` measurer and its `--check` parity gate. Repo-only — it names one language and one runtime, which the stack-agnostic rule forbids a shipped skill from doing (issue #870 D1) |
| `aw-apply` | The local minimal mode's apply arm for work on this repository itself (owner: `LOCAL_MODE.md`): routes through the computed tier and triage-issue's `one-shot` verdict first, otherwise applies inline — verbatim `S1..Sn`, ledgers frozen at cut, red-first tests, state through the writers — owner as external verifier. Repo-only; portable projection = the pi package's `/aw-apply` prompt |
| `aw-review` | The local minimal mode's external verification arm: read-only by mechanics, the anti-self-verify check, blockers proved against the base commit, the already-recorded filter (`Known:` line), the ceremony scope, sibling sweep, spot check and the SHA-bound `EXTERNAL VERIFY` receipt. Repo-only; portable projection = the pi package's `/aw-review` prompt |
| `author-issues` | The forge's issue-authoring contract: reconciles the open backlog first (extend an open issue's scope, merge duplicates, mark obsolete, or draft new — each outcome with its evidence), grounds every claim, keeps citations at `docs/research/ATTRIBUTION.md` + the README's `## References`, declares `## Surfaces` through the emitter and dependencies twice (prose + native `blocked-by`), and prints ready-to-run `gh` payloads — no mutation before the owner confirms the plan. Repo-only — authors this forge's issues, never a target project's |

## Invocation & arguments reference

Every user-invocable skill's invocation forms and what each argument/flag does
— the human-readable mirror of each skill's `argument-hint` frontmatter.
Brackets `[…]` = optional; `|` separates alternative forms. A skill invoked
with no arguments uses the default stated here.

| Skill | Invocation | Arguments & flags |
|---|---|---|
| `agentic-workflow-doctor` | `/agentic-workflow-doctor [--unit <slug>] [--search "<words>"] [--candidate <n>]` | No args: one project-wide pass. `--unit <slug>`: the unit whose recorded tier the battery reads. `--search "<words>"`: a search phrase for the upstream tracker. `--candidate <n>` (repeatable): an issue number to check first — the known corpus is #170, #301, #260, #698, #701, #702. The alias `/aw-doctor` takes the same arguments. |
| `audit-docs` | `/audit-docs [--fix]` | No args: report-only, findings ranked by severity. `--fix`: additionally applies the **low-risk** fixes — docs are never rewritten without it (or an explicit user go-ahead). |
| `batch-scheduler` | `/batch-scheduler [--json-only] [--issues-file <json>] [--no-state] [--remote <url>]` | Default: human summary + the machine envelope, and the claimed-lane state persisted to `.agentic-workflow/batches.json`. `--json-only` → envelope only (driver/panel mode). `--issues-file` → run from a cached issue export instead of the forge (a cache without native relations fetches them, or degrades declared). `--no-state` → pure read. `--remote <url>` → name the forge when `origin` is not a GitHub URL (a scratch clone) — it names it for the issue list, the relations and the PR read. `--mark-launched <n>` → record an out-of-band launch under its lane. |
| `audit-pr` | `/audit-pr [pr-number]` | Defaults to the current branch's PR. A number targets another PR. |
| `discover-repository-state` | `/discover-repository-state` | Reads repository evidence and writes a frozen Normalized Repository State; contradictions route to `/resolve-repository-state`. |
| `execute-phase` | `/execute-phase <NN> [P<k>] \| --fix <n> [P<k>] [--max-attempts N] \| [--force]` | Target only → execute every remaining phase and close the unit. Explicit `P<k>` → execute exactly that phase. `--max-attempts N` bounds phase repair attempts (default 3). `--force` is the recorded user-only dependency/status override. |
| `fold-findings` | `/fold-findings [finding-id …]` | No args: repairs the complete pending fix-now queue, grouping only compatible corrections. IDs restrict the queue. Every member still receives its own `FOLDED \| DISPUTED \| BLOCKED` result. |
| `init-workspace` | `/init-workspace [target-dir]` | Defaults to the current directory. On a repo that already has the scaffold it auto-switches to **upgrade mode** (additive: proposes only the new/missing template blocks), which also reconciles and retires a legacy `CLAUDE.md` into `AGENTS.md` — with consent only. |
| `issue-fold` | `/issue-fold [--dry-run] \| [--apply]` | Defaults to `--dry-run`: reads the forge (or local Markdown backlog), normalizes open issues, prints the consolidation table and exact mutation commands, and stops with an `open-questions@1` consent block. `--apply` runs the confirmed closes/folds and keeps roadmap rows plus `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") docs-generate --check` in sync. |
| `log-session` | `/log-session [note]` | The optional note is prepended to the entry's Summary. |
| `product-audit` | `/product-audit [path-or-area]` | Explicit invocation only: the audit runs when a measured trigger is met (`audit-trigger@1`) or the owner asks; an under-threshold invocation returns `insufficient-corpus`. Defaults to the whole product; a path/area narrows the sweep. Proposes only — never fixes. |
| `resolve-repository-state` | `/resolve-repository-state <contradiction-id>` | Verifies both evidence sources and publishes the next frozen snapshot, or stops with explicit missing input. |
| `review-change` | `/review-change [path-or-glob] [--adversarial N]` | Defaults to the current change (branch diff vs the default branch); a path widens/narrows. `--adversarial N` → N independent, context-clean adversarial reviewers in parallel; the pass **verifies instead of enumerating**: every candidate is arbitrated `kill \| confirm` with evidence, a diff-only reflector drops what the diff does not ground, and a misattributed reproducer is re-scoped — then the survivors are merged and deduped (opt-in; auto-recommended for `L`/sensitive changes). |
| `triage-issue` | `/triage-issue <n> [n…] \| --prioritize-now <unit> F<k> [F<j>…]` | Issue batches produce independent verdicts plus one summary table; review-finding mode attempts every unresolved finding now and routes oversized work to `/unit-lane` plus new manual phases; a typed receipt is a legal input beside a markdown findings file. |
| `unit-lane` | `/unit-lane <NN-slug \| "<idea>"> [--retriage] \| --fix <n> \| --from-issue <n>` | The adaptive lane: creates/triages the unit doc, runs the catalog steps the router returns, records evidence, and commits per step. The design step opens with the **gap interview** — one batched form-turn over the unit's open decisions (recommended option + why, `Decide for me` recorded in `decisions.md`, cheap defaults recorded as assumptions) — and deferred user ideas land in the unit doc's `## Future` (never implemented; reviewed at close, on session resume, and when work returns to the area). A raw idea creates the unit; `--fix`/`--from-issue` create it from a tracked issue. `--retriage` re-runs the catalog. A gap is never inferred — the three-tier dispatch (provenance with a recorded search receipt → research into 2–3 options → `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") needs-input` prints `open-questions@1` and the run stops, routed to the owning stage) replaces the former re-ask loop. |
| `workflow-status` | `/workflow-status [--json-only] [--last-envelope <json\|path>]` | Default: human summary + the machine envelope. `--json-only` → envelope only (driver mode). `--last-envelope` → the driver's persisted envelope as a crash-recovery **hint** (diffed against recomputed state; never authoritative). No argument passing on your agent? Paste the JSON in the message — the last fenced json block of the *request* is read as the hint. |

## Built-in companions (Claude Code)

`/code-review` (correctness + simplification), `/security-review` (security pass),
`/verify` (run the app, confirm behavior) — composed by `review-change` when they
apply to the change.

## Domain guardrails (per project — not bundled)

Stack/domain guardrail skills auto-load during execution but are
**project-specific**, so they live in each target repo rather than here — e.g.
an architecture-pattern skill, a domain-rules skill, and stack skills
(framework, ORM, runtime, platform). See `RECOMMENDED_SKILLS.md`.

## How they compose

```
IDEA / undesigned SPEC ─▶ /unit-lane "<idea>" (creates the unit doc + triage;
                            the doors take only units and tracked issues)
DESIGNED slug/SPEC ─────▶ /flow <NN-slug>   (re-triage; runs only the steps the catalog returns)
ISSUE(feature) ─────────▶ /flow <n>         (bootstrap: prints the router's /unit-lane --from-issue <n>)
ISSUE(fix) ─────────────▶ /flow <n>         (bootstrap: prints the router's /unit-lane --fix <n>)
ROADMAP --next ─────────▶ /flow <slug>      (of the next startable unit — no plan yet, so the lane is handed)
                          │
                          └─ catalog: research → design → plan → implement → tests → evidence → review → docs → release
                             (implement/tests/evidence steps hand off to /execute-phase for an already-triaged unit)
                             → open PR (`done`) ─▶ fold-findings → re-run review-change ─▶ audit-pr ─▶ merge

ISSUE(any) ─▶ triage-issue ─┬─ one-shot ─▶ run inline with the gate only (owner consent, no unit doc)
                            ├─ fix-now ─▶ /unit-lane --fix <n>
                            ├─ fix-in-unit ─▶ execute-phase <NN> P<k> / fold-findings (ledger row) / replan on the open unit
                            ├─ promote ─▶ /unit-lane --from-issue <n>
                            ├─ postpone ─▶ dated comment, leave open
                            ├─ remove ─▶ /unit-lane --fix <n> with the measured receipts
                            └─ wontfix ─▶ propose close

review→fold (manual) ── fold-findings → re-run review-change on a changed HEAD;
                 unresolved findings → triage-issue → replan + manual phases;
review-change ── runs the applicable read-only reviews + classifies a change;
                 composes review-implementation + the platform's companion skills;
                 fix-now ─▶ folds into the open phase · replan-in-unit ─▶ new user-confirmed phases
                 decision-required ─▶ surface, block · proposals ─▶ user routes to triage-issue
audit-pr ─────── PR-level merge gate (merge-ready or blockers)
product-audit ── measured-trigger product-wide sweep (deterministic-producer pre-pass) → proposes issues + roadmap changes
audit-docs ───── audits docs ↔ READMEs ↔ roadmap ↔ code ↔ fix index, anytime

# The conductor is the companion pi package's `advance` command (feature 62):
# sensor (`workflow-status`) → deterministic decide → invoke the printed
# `/skill:<verb> <args>` verbatim. It never merges.
```

## Design rules every skill follows

One home, cited here. The rules are [`AGENTS.md`](../../AGENTS.md) § Working rules
and § Inviolable rules; [`README.md`](README.md) § Core principles is the
tutorial's reading summary, and a skill that needs a rule reads its owner rather
than a copy that can drift from it. This page words none of them a second time —
including the one `inline-batch` exception the branch rule carries.

## Skill anatomy

Each skill is a folder under `.claude/skills/<name>/` with a `SKILL.md`:

```
---
name: <kebab-case-name>
description: >
  One paragraph with concrete trigger phrases so the model knows when to load it.
---

# Title
## When to use
## Step 0 — Discover the project (always first)
## Process
## Guardrails
## Relationship to other skills
## Done when
```
