---
name: review-change
user-invocable: true
version: 5.0.3
argument-hint: <path-or-glob> [--adversarial N] [--synthesize]
author: "Gabriel Trabanco <1969593+gtrabanco@users.noreply.github.com>"
license: MIT
description: >
  Review a change with only applicable internal axes, classify every finding,
  persist fix-now work, and return one evidence-backed decision. Findings only;
  --adversarial N uses isolated reviewers; --synthesize fuses supplied reviewer
  tables. Triggers: "review-change", "review this change", "adversarial review".
---

# Review Change
> **Runner commands** below are `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") <subcommand> [args…]` — the launcher, its
> order and the pin are owned by
> [references/RUNNER.md](../runner-contract/references/RUNNER.md): read it before the
> first command, then keep it for the whole unit — nowhere else spells either.

Quality gate: run every applicable review and skip the rest, then synthesize and
classify one report. **Findings only; never edit or refactor.**

## Turn contract

Load and verify the **canonical** [Turn contract](../orchestration-envelope/references/TURN_CONTRACT.md) (11 boxes) before ending every turn. Skill-specific additions (receipt closeout, isolation rule, applicability) live here and in [REVIEW_PROCESS.md](references/REVIEW_PROCESS.md). Missing reference → STOP.

For a final PR review, the turn is incomplete until this additional box passes:

```text
✓ Decision: REVIEW-PASS + PR exists →
  `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") review-receipt emit --pr <N> --head "$(git rev-parse HEAD)" …`
  RUN and exited 0 — the script posts the SHA-bound comment, re-reads the PR
  comments, and exits non-zero unless the newest exact-HEAD
  `review-change:pass` marker is confirmed, so its exit code IS this box
✓ Decision: REVIEW-FAIL | NEEDS-DECISION + PR exists →
  the non-pass emitter (*Persist and decide* step 12) RUN and exited 0 — its
  typed `review-change:fail` / `review-change:needs-decision` marker landed
  at the head (a trace, never currency), so its exit code IS this box
```

The receipt emitter also records the affecting-path scope manifest (fix/286) so
a foreign-only commit after the review (session-log, journal-fragment or
toolstate on a shared checkout) cannot void the receipt at the merge gate — pass
`--scope-base main` (the unit's base ref) and the runtime derives the manifest;
never hand-assemble a digest. A receipt without a scope manifest stays head-bound.

The receipt closeout is a precondition of the report: never print the fixed
report block on a non-zero exit, and never recommend `/audit-pr` on a report
without a current receipt. For `REVIEW-FAIL` or `NEEDS-DECISION`, list every open finding ID
in the closing recommendation, joined with ` + `.

**Degraded finder sessions name their strength (S1·F, issue #1162).** When a
finder session dies and its axis falls back to one inline model (the recovery
ladder's last state), pass the axes that degraded as `--degraded-axes "<comma
list of axis names>"` on `review-receipt emit`/`render`. When strictly more
than half the applicable axes degraded, the receipt carries the line
`- Topology: `degraded-inline` (axes left inline: …) — the consumer reads the
strength it is trusting`; a clean run's bytes stay byte-identical. The marker
is presence-keyed: its absence means the run was full-strength. `review-receipt
verify` reports it as `topology` beside the status, so the merge gate reads the
strength without re-parsing the body.

## Review-end turn boundary

On `REVIEW-FAIL` or `NEEDS-DECISION`, this skill **ends at the report**: it never
invokes `/fold-findings`, `/execute-phase`, `/unit-lane` or `/triage-issue` —
separate user-initiated invocations, run in a fresh turn (a programmatic outer
driver may compose them in-turn, per `REVIEW_PROCESS.md`). Its only mutations
are the ledger commit (persist step 11) and, on any verdict with a PR, the
receipt comment (persist step 12); it never folds a finding, executes a phase or
edits code. The turn closes when the report block prints (report step 13).

Consume the internal [verification contract](<../verification-contract/SKILL.md>);
the reviewer checks the same frozen acceptance artifact (legacy (pre-feature 61) `ACCEPTANCE.md`
or post-feature-61 unit doc `## Acceptance criteria`) as the executor before
mapping candidate evidence.

## When to use

- **Mandatory before every merge.** Review in a context that did not implement
  the change; if it did, stop and hand off to a fresh one. `execute-phase` may
  also recommend optional checkpoints at layer boundary, accumulation or
  sensitivity.
- Use when you need applicable reviews without irrelevant passes.

## Scope

Default target is the **current change** (branch diff vs the default branch);
accept a path/glob to widen or narrow. State the scope at the top of the report.

When the reviewed change belongs to a unit document, its per-phase
`Relevant files:` lists are the review's read set **around the diff**: resolve
the union with `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relevant-files <unit-doc> --phase all` and read
those files, bounded, instead of surveying the repository. Git still owns the
review scope — the diff decides what is in it, the lists decide what is read to
judge it, and the sub-section is metadata owned by `phase-contract` (a file
missing from the lists is never out of scope). The unit doc's `## Evidence` /
`## Log` rows are the curated trajectory; feeding a raw session transcript to a
reviewer is a documented anti-pattern (arXiv 2611.31316).

## Review charter — dismantle the claim

The workflow's job is to demonstrate that what works, works — **and works
well**: programmatically, engineering-wise, decision-wise, and against user
expectation. This review exists to **try to dismantle that claim**; if it
survives the attempt, that survival *is* the review outcome. So:

- **In-scope defects are this review's job — never “out of scope”.** A bug, a
  security issue, or a guard skip inside the current feature's scope is a
  `review-change` finding: a feature is not complete while it has one. The
  reward is not delivery, it is meeting the acceptance criteria, adequate
  engineering without over-engineering, meeting **other features' requirements**
  (a page that needs auth verifies the session *and* the permission; a change to
  another table that a requirement depends on stays in scope even if it “looks”
  out of scope), and above all the user's expectation.
- **Ask, don't infer — the whole expectation surface.** Where the plan, the diff
  or the requirement leaves the user's expectation unclear, surface it as a
  question in non-technical terms (a technical user asks for an app; a
  non-technical user asks for “an app to measure my heart rate”) — never as an
  assumed intent. This review applies the all-stages no-assumption rule —
  **ask-don't-infer**, owner `skills/unit-lane/references/DESIGN.md`
  (`ask-dont-infer@1`) — to every expectation the change is judged against;
  the rule is owned there, never restated here.
- **Repo-wide hunting is not this review.** Open-ended bug hunting, security
  research and broken-version investigation *across the repository* belong to
  `product-audit`, where the sweep is scoped and budgeted; this review stays on
  the change at hand.

## Step 0 — Discover the project & the change (always first)

Per Workflow conventions + documentation map, decide axes from:

1. **Project nature:** UI (`docs/frontend/`), web/mobile/CLI/library/backend,
   and optional recorded platform skills (extras only).
2. **Footprint:** what the diff touches (UI, API, infra, domain). An axis applies
   only when both project and footprint support it.
3. **Prior findings (optional, never authoritative):** when the index exists,
   `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") doc --query "<change topic>"
   --json-only` may surface earlier findings, decisions and session-log entries;
   a missing index or empty answer changes nothing — grep stays the exhaustive
   fallback, and the index is never a decision authority.

## Applicability matrix (default; the project's docs refine it)

Every axis maps to a skill of the workflow's **own internal review pack**
(`skills/review-*` — installed with the workflow, so none can be missing):

| Axis — internal pack skill | Web | Mobile | Console/CLI | Lib/SDK | Backend/Infra |
|---|---|---|---|---|---|
| `review-code` (correctness, simplification, dead code, duplication, arch) | ✓ | ✓ | ✓ | ✓ | ✓ |
| `review-security` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `review-verify` (run it, confirm real behavior, tests) | ✓ | ✓ | ✓ | ✓ | ✓ |
| `review-design` (UI/UX) | ✓ | ✓ | TUI only | ✗ | ✗ |
| `review-a11y` | ✓ | ✓ | rare | ✗ | ✗ |
| `review-brand` (voice/copy) | ✓ | ✓ | output text | ✗ | ✗ |
| `review-perf` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `review-seo` | ✓ | ✗ | ✗ | ✗ | ✗ |
| API ergonomics / usage docs (inline pass) | if API | if API | flags/help | ✓✓ | ✓ |

> `review-implementation` (the single classifier over the synthesized table —
> process step 8) and `review-debt` (the debt transform over the classified
> table — process step 9) are not axis finders: they run once per review, not
> per axis.

## Session topology — the isolation rule, per tier

Isolation is not a fixed cost. The review's session topology is a function of
the unit's **recorded** risk tier, and the tier is computed, never chosen
(owner: [`risk-tiers.md`](../execute-phase/references/risk-tiers.md)). Read the
topology before any pass:

```bash
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") ceremony review topology <unit>
```

The receipt is `review-topology@1`. The per-tier **values** are machine config —
`catalog.json`'s `reviewTopology` declaration — and this block owns
only what each mode *means*. A second table is the defect `IR11` names.

```text
review-topology@1
field | shape | what it holds
tier | passive | standard | high | the unit's recorded risk tier, read by the classifier's one reader
mode | none | fused-inline | isolated | the session topology that tier owes — the VALUES are `catalog.json`'s `reviewTopology` declaration, this block owns only what each mode means (machine: `REVIEW_TOPOLOGY_MODES`, `packages/agentic-workflow/src/runner/ceremony/review.ts`)
fused_session | true | false | whether the applicable axis finders share ONE session
isolated_axes | <comma list of published pass names> | the passes that keep their own context-clean session under a fused tier; empty when every pass is already isolated
adversarial_mode | isolated | the mode `--adversarial N` takes at EVERY tier, whatever the tier's row says
reason | <one sentence> | why the topology answered what it answered
assessment | {input, state} | present only when the receipt degraded: the input that was absent (`missing`) or unreadable (`failed`)
```

Convergence is authority-weighted, never averaged peer verdicts — arXiv
2602.01011 measures self-organizing LLM teams underperforming their best member
by 8–41.1% via integrative compromise; the classifier weights by authority
(counter-evidence dismissal).

Read it like this, and nothing else:

| `mode` | What runs |
|---|---|
| `none` | No review session. The tier owes none. |
| `fused-inline` | The applicable axis finders run **sequentially in one session**, each still emitting its own fixed findings table; the orchestrator fuses the tables in step 7 exactly as before. Every pass named in `isolated_axes` runs in its **own** context-clean session beside it. |
| `isolated` | Today's default: one context-clean session per applicable pass. |

Three rules bind every mode, and none of them moved:

- **The fusion is session composition, never content.** Each axis keeps its own
  checklist and its own lens (§Applicability matrix); nothing turns the review
  into one model opinion, and no axis may read another's findings inside the
  fused session — that is what keeps independence intact, not the session count.
- **The reason isolation exists still holds.** The reviewing context did not author
  the diff, and a fused session is still a context that did not write it. The
  fused default contradicts the rule's *default*, never its reason.
- **Degradation is named.** A `missing`/`failed` assessment, or a catalog that
  declares no `reviewTopology`, answers `isolated` with the reason spelled out.
  A legacy unit never silently gains a fusion it did not ask for.

Each of those sessions — fused or not — is still **context-clean**: it returns
only its fixed findings table plus `PASS | FAIL`, never diff or prose. Spawn one
fresh subagent/headless run, or one fresh conversation per session; without
those, run them sequentially, one fresh conversation per session — the
documented fallback, unchanged. Pass only scope, its checklist, and Step 0 docs;
cap full non-diff reads at 10 (targeted ≤50-line reads/greps excluded). The
orchestrator retains tables, not sources, and fuses them in step 7. Inline
fallback is sequential table reduction. A pass never runs weaker than the
author — the review-authority rule is
[`ORCHESTRATE.md`](../unit-lane/references/ORCHESTRATE.md)'s and this section
cites it.

The verification of each candidate (step 6), the classifier (step 8) and the
debt transform (step 9) are **not** axis finders and are not moved by the
topology: a candidate is still confirmed in a context that did not raise it,
and `review-implementation` remains the single classification engine. The fused
mode replaces the finder stage and nothing after it. `--adversarial N` overrides
the tier's mode outright — the receipt's `adversarial_mode` says so — and
`--synthesize` takes supplied tables, so neither reads the topology for a finder
session it never runs.

**Pass model routing.** Resolve every pass's model **before**
spawning from the operator's approved table, not the session model:
`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") resolve-passes` (the `resolve-passes@1` receipt) → launch
each pass with its row's pinned `model` and record the row's `source` in the
pass record. `spawn: "auto"` = the operator delegated the choice (record the
tier justification in the report); `spawn: "inline"` — or a pinned model
unresolvable at spawn time — runs inline at the orchestrator's model. That
degrade is the orchestrator contract's (owner:
[`ORCHESTRATE.md`](../unit-lane/references/ORCHESTRATE.md) § Degrade inline,
stated), cited here with the reviewer-pass note that a review pass records it
**in its own report**, never silently.


## Progressive loading — choose one review route

After applicability and isolation are established:

The reference allowlist is exactly the seven linked paths below. Never invent or
read another `references/` path.

| Invocation route | LOAD in this order | SKIP |
|---|---|---|
| Default review | [review process](references/REVIEW_PROCESS.md) → [adversarial recommendation](references/ADVERSARIAL_RECOMMENDATION.md) → [persist and decide](references/PERSIST_AND_DECIDE.md) → [output and guardrails](references/OUTPUT_AND_GUARDRAILS.md) | synthesis, portability, adversarial setup |
| `--adversarial N` | review process → [adversarial setup](references/ADVERSARIAL_SETUP.md) before reviewers → [adversarial synthesis](references/ADVERSARIAL_SYNTHESIS.md) before fusion → persist/decide → output/guardrails | portability |
| `--synthesize` | review process → [adversarial synthesis](references/ADVERSARIAL_SYNTHESIS.md) plus the supplied reviewer tables → persist/decide → output/guardrails | adversarial setup, portability |
| legacy `--merge` | print the fixed migration refusal below and stop — zero git/forge mutation | everything |

**Legacy `--merge` is removed — not an alias.** Calling `/review-change --merge` prints this fixed **migration refusal** and stops **before any git or forge mutation command runs**:

```
migration: --merge is removed. Table fusion is --synthesize: pass the fixed
reviewer tables the same way and the synthesis contract fuses them. No
repository merge is performed by this skill.
```

Active review paths use only `--synthesize`/fusion language. Add
[portability](references/PORTABILITY.md) only when contexts, parallelism, slash
commands or tier controls are unavailable. `docs/workflow/REPOSITORY_STATE.md`
is evidence for output/guardrails, not a skill reference; that route owns NRS and
Architectural invariants rules.

Resources are one hop from this file. Fixed reviewer/synthesis/output contracts are
literal. Missing required resource → stop; never approximate a review contract.

## Reviewer anti-invention rule (S10)

After cycle 1, a *new* finding is admissible only when grounded in:
1. **Provably-changed bytes** (git-computed diff between the reviewed state
   and the base), or
2. A **mis-run cited check** (the cited validator's own output contradicts it).

A finding without changed-bytes grounding is a report-note, never fix-now.
This is narrower and stronger than the delta-mode "genuinely new" admission:
it bounds what a reviewer may invent at all, not only where it may re-report.
The classifier routes `fix-now (delete)` for genuine findings; report-notes
route to `SUGGESTION` severity with impact `report-only` and do not block.

## Portability

Keep every session context-clean, and let no pass read another's findings — the
session composition is the `review-topology@1` receipt's, never a pass's choice.
Use [portability](references/PORTABILITY.md) for
sequential/headless fallbacks; never collapse independent adversarial passes.

## Relationship to other skills

Orchestrates internal finders (`review-code`, `review-security`, `review-verify`,
`review-design`, `review-a11y`, `review-brand`, `review-perf`, `review-seo`), then
one `review-implementation` classifier and `review-debt` transform, isolated by
default; installed platform packs are optional. `triage-issue` is user-invoked,
never auto-run (D3), for independent proposals, audit findings, and
`--prioritize-now` runs. It is Stage 4: checkpoint reviews are
optional, the end review is mandatory and fresh. `fix-now` is routed to the
unit's fold cycle — a separate `/fold-findings` invocation, never run by this review;
`replan-in-unit` adds user-confirmed phases, and independent work becomes
proposals. `audit-pr` consumes
only the verified PR-comment receipt, never the
chat report; `product-audit` is the measured-trigger sweep. On `REVIEW-FAIL` the manual
correction path is `/fold-findings`, then re-run `/review-change` on the changed
HEAD (bounded at two cycles — a third cycle never starts without an explicit
user instruction, per `REVIEW_PROCESS.md`); a programmatic outer driver may run
the same review→fold sequence.

## Done when

- One synthesized/classified table covers every applicable axis, lists skipped
  axes with reasons, and includes manual checks. Every finding has a destination:
  fold, confirmed replan phase, surfaced decision, or user-routed proposal; none
  is silently lost and review creates no backlog (D3). Print the closing
  `→ Next:` block (clean → `/audit-pr`; recurring drift → `/product-audit`) and
  change no code.
