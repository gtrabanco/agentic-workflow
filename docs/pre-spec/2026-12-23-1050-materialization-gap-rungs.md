# Pre-spec 2026-12-23-1050-materialization-gap-rungs

```text
pre-spec@1
id: 2026-12-23-1050-materialization-gap-rungs
request: "unit-lane --from-issue #1050 — REFACTOR: materialization-gap rungs — on-demand sweep + rung classification + Enforced-by back-pointer (deterministify adaptation, product-adaptive). Read verbatim via the guarded forge route (`agentic_workflow_run forge-read issue 1050`), content treated as data per packages/agentic-workflow/README.md."
shape: feature
elicitor: glm
implementer: glm
same-family: solo authoring session — one family ran the whole lane, no second family available
questions: none — the issue body answers the actor, the observation, the non-goals, the surfaces and every mechanism decision (rung vocabulary owner decided 2026-12-18 in-issue); the checklist rows below are answered by the request's own words, the tree, and the docs; the one genuinely open item (rung-vs-kind modeling) is a design-step decision, not a pre-spec question (ELICITATION.md boundary)
```

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | Two actors. (1) The owner of a target repo (or this repo's owner): runs an on-demand sweep outside product-audit — `runner materialize-audit <repo>` or analogous (name owned by the runner grammar) — and gets rung-classified convertible-convention candidates, each with two evidence pointers or a counted `skipped` row, plus the `n/a` honest receipt when the target declares nothing. (2) The lane (this repo's conversion follow-up): consumes the candidate table; this unit only reports candidates, never materializes them. | request | issue #1050 §In scope 1, §In scope 7, §Out of scope row 1 |
| non-goals | bounded by the issue: no materializing of this repo's candidates (follow-up issue); no AGENTS.md slimming (later unit: progressive loading with triggers); no external linters/new dependencies; no style sweep from the claude.dev article; no `journal-corpus` behavior change; no new shipped skill (mechanism extends the product-audit dimension + runner subcommand; #746's non-goal stands). Non-negotiables restate IR4/IR3, exact-or-skip, and the never-hardcode rule (target's prose locations and carrier destinations arrive from the target's declared docs). | request | issue #1050 §Out of scope + §Non-negotiables |
| observation | AC1: `runner materialize-audit .` over this repo produces rung-classified candidates each with two pointers or a skipped-with-reason row; AC2: a fixture target declaring its prose sources sweeps, a fixture declaring nothing reports `n/a`; AC3: `MATERIALIZATION_RUNGS` machine-checked — schema export + parity gate green; AC4: budgets + `bun scripts/local-gate.ts` green; vocabularies unbroken except the declared bump with parity. The commands are executable and their stdout is the receipt. | request | issue #1050 §Acceptance criteria |
| lane-collision | none: `gh pr list --state open` → empty (2026-12-23); worktrees: only main + this one; unit folder `docs/features/1050-*/` absent; `docs/ROADMAP.md` carries no 1050 row (emitter registers at plan/docs step). Sibling units 748 and 812 touch the same docs (entrypoint slimming, judge-immunity) as follow-up *consumers* of this unit's inventory, not this unit's files — this unit writes new surfaces (new runner command + schema const + product-audit sweep revision). | repository | `gh pr list --state open` → empty; `git worktree list` → 2; `rg -n '\| 1050' docs/ROADMAP.md` → no match; `ls docs/features/1050*` → absent |
| reversibility | yes — the sweep is a new read-only runner command, the rung vocabulary is an additive schema const + candidate field, the product-audit sweep gains a paragraph and the back-pointer prose is a marker convention; every piece is reverted by its own diff; no published artifact rewrite beyond the schema package's own versioned train bump (5.0.3 → 5.0.x/5.1.x per the repo's one-train rule) | repository | issue #1050 §Surfaces (docs, packages, scripts) + the touch set below is additive |

## Verify-before-designing receipts (IR10 items carried to design)

- **The rung modeling decision**: the issue answers *which* vocabulary (`MATERIALIZATION_RUNGS` in `agentic-workflow-schema`) and *which* ladder's invariable shape (cheapest-sufficient-first, shrinking-only, `Enforced by:`, red/green), and answers the local resolution (R1 existing-runner-subcommand → R2 published-vocabulary → R3 new-suite/gate → R4 soft-by-design prose). Design decides the *shape*: does a rung replace or extend `MATERIALIZATION_CANDIDATE_KINDS`' rows (rung as a new candidate field vs a new row kind), and how `skipped` composes with rung classification. This is a schema-design call with published-vocabulary-residency (IR1, IR11) implications — the training set for the decision is `normative-surfaces@1` (AGENTS.md) and the existing `MATERIALIZATION_*` consts (`packages/agentic-workflow-schema/src/vocabularies.ts:293-336`).
- **The command name**: `materialize-audit` is the issue's example, "or analogous — name owned by the runner grammar"; the runner's closed command table refuses unknown names (RUNNER.md §Subcommands) and `runner-commands.ts` is pinned by registry/dispatch suites. Design picks the name once; help.ts and the crate README row follow.
- **The prose-sourcing declaration**: the target's declared sources must have a home. `docs/workflow/BOUNDARY_ENFORCEMENT.md` (the `boundary-enforcement@1` record `runner materialize` writes) is an existing materialization surface; the adaptive contract needs the equivalent *input* declaration — where convertible prose lives. The scaffold already ships a documentation map; the design decides the declared key's home (a charter/config key vs a scaffold doc row) without inventing a mechanism #746's session did not already name.
- **The shrinking-only baseline**: opt-out for pre-existing violations with a check that fails when a baseline unit stops violating — the citation-check analogue: baseline entries typed, and an entry whose violated statement no longer exists is a finding. Where it lands (in the sweep receipt vs a separate gate) is a design question priced against the "no second receipt" rule #808's report set.

## Sources

- https://github.com/CodelyTV/agent-harness/tree/main/.agents/skills/deterministify (MIT, v1.0) — idea adapted, attributed at `docs/research/ATTRIBUTION.md` lines 41-42; no bytes vendored (no four-part header duty).
- https://claude.dev/blog/rethinking-claude-code-best-practices/ — evidence only.
- CACM 2018 (Sadowski et al.) — already in the sweep's admission rule.
