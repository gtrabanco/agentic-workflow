---
type: feature
scope: medium
ac-hash: 247e40631d23a56df6692147f4cdede89f915bf02fc241a796c15724f57dabe2
roadmap_summary: Issue [#823](https://github.com/gtrabanco/agentic-workflow/issues/823) (M): a `standard`-tier change's review runs its applicable axis finders as one fused inline session instead of one isolated session per axis — the emitted synthesized findings table is shape-identical, `high` keeps the isolated passes, `--adversarial N` stays isolated at every tier, and the verify axis keeps its own clean session — with the tier→topology mapping in machine config (`catalog.json` `reviewTopology`), one reader (`runner ceremony review topology <unit>`) and the `review-topology@1` block as its contract.
---

# 823 — fused-inline-review

> One-line: the review's session topology becomes a function of the unit's
> recorded risk tier — one fused inline pass for `standard`, the isolated
> per-axis passes for `high`, isolated always for `--adversarial N` — with the
> verify axis keeping its own clean session and the machine declaration in
> `catalog.json`.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"deepseek-v4-flash"},"reasoning_effort":"high"}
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

**S1 — Apply issue #823 to this repository.**
> Apply to this repository: issue #823

**S2 — The fused inline default for `standard`.**
> For `standard`-tier changes, run all applicable review axes **in one session** (inline, sequential passes, one synthesized table) instead of one isolated subagent per axis. Isolation stays default only for `high`-tier units and for the explicit `--adversarial N` mode.

**S3 — The fused mode is a topology change, and the table shape does not move.**
> Review-change gains a fused inline mode as the **default for `standard`** (and below): one session runs the applicable axis checklists sequentially and emits the same synthesized findings table the isolated mode emits — the table shape is unchanged, only the session topology changes.

**S4 — `high` and `--adversarial N` keep today's isolated passes.**
> Isolated-per-axis sessions remain for `high` tier and `--adversarial N` (unchanged behavior).

**S5 — The cost delta is recorded, per the measured-acceptance rule.**
> The cost delta (one vs six instruction reloads) is recorded in the unit's evidence table, per the measured-acceptance rule of #360.

**S6 — Non-goals: no checklist and no classifier change.**
> No axis checklist changes; no classifier (`review-implementation`) changes. … Does not turn review into a single model opinion: the axes' checklists keep their distinct lenses inside the fused run.

**S7 — Verified before designing: `size_tier` is still published, and `standard` owes no full review pass today.**
> `risk-tiers.mjs` still publishes `size_tier` and `standard` excludes the full review pass today (`risk-tiers.md` tier table).

**S8 — Verified before designing: the isolation contract's reason survives.**
> The isolation rule in `review-change/SKILL.md` still allows a fresh-conversation fallback ("without those, use a fresh conversation") — the fused default must not contradict the isolation contract's reason (independence), only its default for non-high tiers.

**S9 — Verified before designing: the tier→topology mapping is machine config, never prose.**
> `catalog.json` still publishes `budget_tier` per step, so the tier→session-topology mapping lands in machine config, not prose.

**S10 — The owner decision the issue reserves: the verify pass keeps its own session.**
> Owner decision: whether `standard` fused review keeps the verify pass isolated (run-it evidence is the one axis with side effects worth keeping isolated).

**S10a — The owner's answer, recorded 2026-12-08.**
> selected verify-isolated — Under the fused standard-tier review, does the verify pass (review-verify — runs the gate and the changed behaviour for real) keep its own isolated session? → **verify-isolated**: one fused session for the read-only finder axes + one clean-context verify session.

**S11 — The surfaces the issue names.**
> skills/review-change (SKILL.md + references/REVIEW_PROCESS.md, ADVERSARIAL_SETUP.md) · skills/unit-lane/references/STEPS.md (review step's session topology) · packages/agentic-workflow/src/runner/catalog.json (`budget_tier` / session mode)

**S12 — The acceptance criteria, verbatim.**
> 1. A `standard`-tier unit's review runs in exactly one review session; the emitted findings table is shape-identical to today's. 2. `high` tier keeps isolated passes; `--adversarial N` unchanged. 3. The measured token delta (fused vs the historical per-axis sessions) is recorded in the unit doc evidence.

**S13 — The delivery strategy the owner chose, recorded 2026-12-08.**
> selected single-pr — One PR, phased commits: one branch, one PR against main, work-unit commits of ~400 authored lines in dependency order.

## Acceptance criteria

Frozen at the cut. The frontmatter's `ac-hash:` is this section's SHA-256,
computed by the owner the contracts name (`sectionText` → `sha256`, the reader
`scaffold-contract` `authoring` re-derives).

| # | Criterion | Proved by |
|---|---|---|
| AC-S2/3 | A `standard`-tier unit's review runs as **one** fused session for its applicable finder axes, plus one clean-context session for the `verify` axis (S10a); each axis still emits its own fixed findings table and the synthesized table's `# \| Finding \| Axis \| Sev \| Evidence \| Suggested fix` shape is unchanged (S2, S3, S12/AC1) | `bun test packages/agentic-workflow/test/review.topology.test.mjs` exits 0 (the `standard` cases) and `bun test scripts/review-topology.test.mjs` exits 0 (the block + skill pins) |
| AC-S4 | A `high`-tier unit answers `mode: isolated`, and `--adversarial N` is isolated at every tier (S4, S12/AC2) | both suites' `high` and adversarial cases exit 0 |
| AC-S5 | The measured token delta is **recorded**, not claimed: the before-corpus is cited from the instrument the repo owns and the after-sample carries its trigger (S5, S12/AC3) | `rg -n "TIER_COST-CORPUS" docs/features/823-fused-inline-review/SPEC.md` exits 0 with ≥1 match |
| AC-S6 | No axis checklist and no classifier byte changes: the eight finders' `SKILL.md` and `review-implementation`'s engine are absent from the diff (S6) | `git diff --name-only origin/main...HEAD -- 'skills/review-*'` names only the four `review-change` paths the delivered set carries (`SKILL.md`, `references/REVIEW_PROCESS.md`, `references/ADVERSARIAL_SETUP.md`, `references/PORTABILITY.md`) |
| AC-S7 | `size_tier` is still published and `standard` still owes no full review pass (S7) | the same `rg` reads cited in `## Log` `E1`, re-run in `E2` after the change, answer identically |
| AC-S8 | The fused default contradicts the isolation rule's *default* only: the reason (independence) survives, the fresh-conversation fallback stands, and the fused session is still a context that did not author the diff (S8) | `bun test scripts/review-topology.test.mjs` exits 0 (the independence pins) |
| AC-S9 | The tier→topology mapping is machine config with exactly one reader, and a malformed declaration fails closed with a named receipt (S9) | `bun test packages/agentic-workflow/test/review.topology.test.mjs` exits 0 (the declaration and malformed cases) |
| AC-S10 | The `verify` axis keeps its own clean session under the fused mode, and the receipt says so (S10, S10a) | both suites' verify-isolation cases exit 0 |
| AC-S11 | The change lands only on the surfaces S11 names plus this unit's own doc, its suites and the declared docs/state files (S11) | `git diff --name-only origin/main...HEAD` names no path outside that set: S11's surfaces plus `references/PORTABILITY.md` (the portability bullet the new block replaces — the addition the 2026-12-09 external verify named), this unit's four doc/ledger files, the two suites, and the declared docs/state carriers the `## Log` records (AGENTS.md's `normative-surfaces` row, docs/workflow/SKILLS.md, docs/workflow/GATE_INVENTORY.md, docs/workflow/GOLDEN_FIXTURE.md, docs/workflow/SKILL_CONTEXT_BUDGETS.json, docs/ROADMAP.md, docs/generated/units.md, .changeset/823-fused-inline-review.md, packages/agentic-workflow/README.md's `review` op row, the journal fragments) |
| AC-S13 | The change arrives as one PR with dependency-ordered work-unit commits (S13) | `git log --oneline origin/main..HEAD` reads docs → red suites → machine → prose → docs/state → verification |

## Impact

Beyond its own lines the change touches:

- **Every `standard`-tier unit's review session count.** A unit whose recorded
  tier is `standard` now pays one finder session instead of one per applicable
  axis (issue #823's measurement: 53 isolated review-pack sessions ≈ 12.2M
  tokens in the window 2026-11-30 → 12-04, ~230k each net of cache; unit 799 paid
  14 review sessions for one diff, 3.05M, 41% of that unit's total). A `high`
  tier and `--adversarial N` are untouched.
- **`catalog.json` consumers.** `unit-route.mjs` (`steps`, `catalog.*.budget_tier`,
  `relay`, `activityFusion`, `ceremonyProfile`), `relay/dispatch.mjs` and
  `relay/Packet.mjs` (`catalog.legs`), `test/catalog.test.mjs` (the closed-9
  assertion), `test/relay-packet.test.mjs`, `test/ceremony-profile.test.mjs`,
  `scripts/catalog.test.mjs` and `scripts/activity-fusion.test.mjs`. The change is
  one **appended top-level key**; no existing key moves and no consumer validates
  unknown top-level keys (PE-005, re-verified for this cut).
- **`ceremony review`'s closed object.** The `review` object gains one op
  (`topology`) beside `create`, `read`, `due`, `read-summary`, `delete` and the
  append/set families. `help.mjs` reads `CEREMONY_OBJECTS` (object names), not the
  op set, so the help index needs no edit; `review.mjs`'s `unknown-op` receipt
  names the new op (the `ceremony-review-due.test.mjs` op-set case asserts
  membership by `includes`, never an exact list — additive-safe, PE-006).
- **Doc surfaces stating the changed behaviour:** `skills/review-change/SKILL.md`
  (the isolation rule + the new contract block), `references/REVIEW_PROCESS.md`
  (route selection and the finder step), `references/ADVERSARIAL_SETUP.md` (the
  adversarial invariant), `skills/unit-lane/references/STEPS.md` (the review row's
  topology pointer), `docs/workflow/SKILLS.md` (`review-change`'s row says
  "isolated reviews" today), the root `AGENTS.md` `normative-surfaces@1` table (the
  new block's row), `docs/ROADMAP.md` row 823, and the regenerated projection.
- **`risk-tiers.md` is deliberately untouched.** Its rule "Depth does not move.
  The verdict schedules *when* review happens, never *how deep* it goes" stays
  true: the fusion changes session composition, not which axes apply. No owner
  doc moved, so no cross-unit decision promotion is owed.

**Marked assumption (owner words → delivered semantics).** S2 says the fused
session runs "all applicable review axes **in one session**", and S10a (the
owner's answer to the issue's own reserved question) says the verify pass keeps
its own clean session. Delivered reading: "one review session" counts the
**finder** stage, which the review pack already treats as its own stage
(`ADVERSARIAL_SETUP.md`: "This mode only replaces the findings-gathering stage
(… step 4)"); `review-verify` is moved out of that stage into its own session,
so a `standard` review is 1 fused finder session + 1 verify session. The
candidate verification (process step 6), the classifier (step 8) and the debt
transform (step 9) are **not** moved by this unit: they are not axis finders and
S6 forbids touching the classifier. If the owner reads S12/AC1's "exactly one
review session" as counting the verify pass too, that is a correction under the
governing request's §9 — one `reviewTopology.tiers.standard.isolated_axes` edit
to `[]` plus one prose row, never an invention made here.

## Surfaces

- `packages/agentic-workflow`
- `skills`
- `docs`
- `scripts`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `catalog.json`'s `reviewTopology` key | the machine declaration `ceremony review topology` reads; appended beside `activityFusion` and `ceremonyProfile`, no existing key moved | P3 |
| `runner ceremony review topology <unit>` | the op joins the `review` object's closed registry and its `unknown-op` receipt | P3 |
| `review-change`'s route selection | reads the receipt before any pass and branches the finder stage on it | P4 |
| `AGENTS.md` `normative-surfaces@1` | the `review-topology` row that registers the new versioned block for the drift gate | P4 |
| `docs/ROADMAP.md` `## Features` table | the row the emitter appends for a new feature folder | P5 |

## Non-functional requirements

The charter names no `Standing requirements` list for this repository beyond its
inviolable rules, so each row is answered from the request alone or `n/a`.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| `n/a` — a11y | nothing here renders a user surface | `n/a` |
| security-by-default | the new op reads two files (the unit doc, the catalog) and writes none | covered: read-only, no network, no shell; the op is `out()`-only |
| error states | a malformed declaration, a missing unit, an unknown slug, an unknown flag | covered: one typed receipt per state, exit 1 for usage, exit 2 for the fail-closed declaration |
| observability | the receipt `review-topology@1` is the observable | covered: JSON on stdout, byte-stable across runs |
| i18n-and-copy | committed artifacts are English-only (charter) | covered: no prose is translated |

## Retirements

Strictly additive: one catalog key, one ceremony op, one contract block, four
prose edits, two new suites. Nothing is superseded — the isolated topology is not
deleted, it becomes the `high` row and the `--adversarial N` route, and
`review-change/SKILL.md`'s isolation paragraph is **rewritten in place** rather
than retired (its subject changes from "every pass" to "every pass, per the
tier's topology"), so no negative-capability pin is owed.

The anti-divergence receipt is `## Log` `E3`
(`runner residual-classify --inventory --base <rev>`) naming every added surface
and the state the plan decided for it.

## Non-goals

- **No axis checklist change and no classifier change** (S6): the eight finder
  `SKILL.md` files, `review-implementation/references/*` and `review-debt` are
  untouched. The diff assertion in AC-S6 is the pin.
- **No depth change** (S7): `standard` still owes no full review pass and `high`
  still owes it; `risk-tiers.md`'s tier table and its "Depth does not move" rule
  are not edited.
- **No `size_tier` consumer** (S7): `size_tier` stays published and unused by this
  decision — #827 owns the size-tier lane, not this unit.
- **No measured number claimed** (S5): the after-sample cannot exist before the
  fusion ships, so the unit records the before-corpus from the ledger and the
  after as a standing obligation with its trigger — never an invented delta.
- **No config key** (S9): the mapping is a catalog declaration read by a shipped
  command, not a user-tunable unified-config key; the four config-policy
  questions are therefore not opened.
- Findings discovered during implementation never widen scope past these
  boundaries; they go to the owner per the governing request's §9.

## Risk tier

- **Tier** — `standard` · **Task Size** — `{understood: true, contained_risk: "contained", resumable_from_diff: true, ceremony: "unit-doc", verification: "gates"}`
- **Named high-risk item** — `none — not a high-tier unit`

(Copy of `runner ceremony tier classify --paths
"packages/agentic-workflow/src/runner/catalog.json,packages/agentic-workflow/src/runner/ceremony/review.mjs,packages/agentic-workflow/test/review.topology.test.mjs,scripts/review-topology.test.mjs,skills/review-change/SKILL.md,skills/review-change/references/REVIEW_PROCESS.md,skills/review-change/references/ADVERSARIAL_SETUP.md,skills/unit-lane/references/STEPS.md,docs/workflow/SKILLS.md,AGENTS.md,docs/features/823-fused-inline-review/SPEC.md,.changeset/823-fused-inline-review.md"`
at the cut head — `tier: "standard"`, `reason: "path(s) carry executable content"`, no
signals. The verdict can only rise; a rise appends a `## Log` line, never a quiet
edit.)

## Future

- `open` — 2026-12-08, the fused review's measured acceptance beyond the
  before-corpus (S5/AC3): the first three `standard`-tier units reviewed after
  this lands give the after-sample, and `runner tier-cost compare` needs ≥3 units
  per tier before it answers. Aggregated on #812's ceremony re-measure when the
  sample exists; never claimed before.

## Future cost

- **The topology read binds every review run.** A `standard`-tier review that
  spends one isolated session per axis is now a defect this unit's block owns, and
  every review that reads a run judges it by `review-topology@1`; a `high`-tier
  review that fuses is the same defect in the other direction.
- **The declaration binds `catalog.json`'s shape.** A future key that moves
  `reviewTopology`'s fields is a versioned grammar change (`contract` +
  `schemaVersion` are read, and the malformed case fails closed), never an extra
  field.
- **`AGENTS.md`'s machine region is re-pinned.** The new `normative-surfaces@1`
  row spends lines from the `blockLines` budget the manifest declares; a later
  `AGENTS.md` edit re-pins that ceiling in the same change.

## Applicable tests

- `packages/agentic-workflow/test/review.topology.test.mjs` — this unit's machine
  half (red-first): the `topology` op against throwaway repositories, the
  `standard`/`high`/`passive`/unrecorded cases, the verify-isolation row, the
  absent-declaration fallback, the malformed-declaration fail-closed, and the
  `unknown-op` membership.
- `scripts/review-topology.test.mjs` — this unit's prose half: the
  `review-topology@1` block's shape and its three tier rows, the independence
  pins, the four prose pointers, the `AGENTS.md` registration row, and the
  declaration's shape read from the tracked `catalog.json`.
- The regression boundary: `packages/agentic-workflow/test/ceremony-review-due.test.mjs`
  (the `review` object's other ops), `scripts/catalog.test.mjs` and
  `scripts/activity-fusion.test.mjs` (the catalog's other keys), and the root
  suite (`node scripts/run-root-suite.mjs`).

## Known pre-existing issues

- **`scripts/lane-era-lineage.test.mjs` and the root suite's node leg
  (does-not-affect).** Under this container's node the spawned-CLI suites are
  measured at the gate, not assumed; whatever red the base already carries is
  named in the verification block with its base-identical proof, never excused.
- **`pi-node-compat` is red on the `#719` embed-profile provider tests (does-not-affect, base-identical).** The node leg of `packages/pi-agentic-workflow` answers 1,273 pass / 6 fail in `test/embed-profile-default-on.test.mjs` and its sibling `#719 AC6` case — a red already recorded by unit 746 on 2026-12-03 as "byte-identical to main's tip", and the same one this branch measures. This unit's diff touches **zero** paths under `packages/pi-agentic-workflow/`, `packages/agentic-workflow/src/doc/` or `src/config/`, so the node-leg answer for those suites is a function of bytes it did not modify (`git diff --name-only origin/main...HEAD` over those three roots → empty). The container exports the `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` trio, which is what the `withhold`/`default-on` cases read; upstream repair, not cycled here.
- **`PORTABILITY.md`'s duplicated sentence (fixed 2026-12-09, was pre-existing).** The `No slash-command menu` bullet repeated its own "Compose in-turn means the opposite…" pair (product-audit 1's F3 consolidation, `dde937a32`, replaced the preamble and left the orphaned pair behind). Repaired by the owner-routed one-shot docs fix after this unit's external verify: the duplicate pair is deleted and the single statement re-wrapped, no qualifier lost — `skill-lint` PASS, all three `skill-context` modes PASS (the file shrank, so no ceiling re-base was spent).
- **`node -e` is refused by the node-compat gate (does-not-affect, but shapes
  every command in this doc).** `node` is the fallback runtime here; every
  command this unit runs uses `bun` first, and `scripts/` invocations keep their
  documented form.
- **`docs/ROADMAP.md` has no deterministic writer for a feature row's *status*
  cell (does-not-affect).** `runner docs-generate` appends the missing row; the
  status cell stays owner-written, so this unit's row is left at the emitter's
  default and the PR-bound `done · [#N](…)` settle is a post-PR step.

## Tasks

- P1 — Cut the machine half's red suite as its own commit and observe it fail (validator: `bun test packages/agentic-workflow/test/review.topology.test.mjs` exits non-zero, naming the missing `topology` op)
  (Implements: S12, S2, S3, S7, S9, S10)
  - Relevant files: packages/agentic-workflow/test/review.topology.test.mjs
- P2 — Cut the prose half's red suite as its own commit and observe it fail (validator: `bun test scripts/review-topology.test.mjs` exits non-zero, naming the missing `review-topology@1` block)
  (Implements: S12, S6, S8, S11)
  - Relevant files: scripts/review-topology.test.mjs
- P3 — Declare the tier map in the catalog and read it through one ceremony op (validator: `bun test packages/agentic-workflow/test/review.topology.test.mjs` exits 0)
  (Implements: S3, S4, S7, S9, S10, S10a, S11, S12)
  - Relevant files: packages/agentic-workflow/src/runner/catalog.json, packages/agentic-workflow/src/runner/ceremony/review.mjs
- P4 — Rewrite the isolation rule onto the topology contract and register the block (validator: `bun test scripts/review-topology.test.mjs` exits 0)
  (Implements: S2, S3, S4, S6, S8, S9, S10a, S11)
  - Relevant files: skills/review-change/SKILL.md, skills/review-change/references/REVIEW_PROCESS.md, skills/review-change/references/ADVERSARIAL_SETUP.md, skills/unit-lane/references/STEPS.md, AGENTS.md, docs/workflow/SKILLS.md
- P5 — Ship the declared docs and repository state through their emitters (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0 and `bun scripts/lint-changeset.mjs` exits 0)
  (Implements: S5, S13, S11)
  - Relevant files: .changeset/823-fused-inline-review.md, docs/ROADMAP.md, docs/workflow/GOLDEN_FIXTURE.md, docs/generated/, docs/features/823-fused-inline-review/SPEC.md
- P6 — Verify every obligation in the foreground and close the ledger (validator: `bun test scripts/review-topology.test.mjs packages/agentic-workflow/test/review.topology.test.mjs` exits 0 and `node scripts/run-root-suite.mjs` reds no suite outside `## Known pre-existing issues`)
  (Implements: S1, S5, S12, S13)
  - Relevant files: docs/features/823-fused-inline-review/SPEC.md, docs/features/823-fused-inline-review/planning-obligations.md

Task order note: the tokens are dependency-topological — P1 and P2 (the pins
that define the rules) precede P3 and P4 (the rules' carriers); P3 precedes P4
because P4's prose pins read the contract id the catalog declares; P5's emitters
validate landed bytes; P6 closes the ledger. Within the ready set {P1, P2} the
smaller token ran first.

### Planning evidence

Owned by `planning-evidence.md` in this folder — never both.

### Obligations

Owned by `planning-obligations.md` in this folder — never both.

## Triaged steps

Pasted verbatim from `runner unit-route --triage 823-fused-inline-review` at the
cut, excluding the `relay:`/`relay-seam:`/`relay-next:` addendum lines — those are
the session's runtime suggestion, not part of the step list, and the governing
request's §4 runs the change inline with no relay (the #433/#434 precedent note).

```text
TRIAGE — 823-fused-inline-review (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs, release
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap, release: strong
Skipped: none
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
```

The applied request substitutes for this step list: it runs the plan step's
ledgers (§5) and the implementation inline (§4), and its §4 forbids the repo's
own review machinery on this change.

## Findings

OPEN rows only; empty at cut.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-08, the request, verbatim:
  ```
  Apply to this repository: issue #823
  ```
  with the issue's own body quoted into `## Specs` S2–S12, and the owner's two
  answers to the reserved questions recorded as S10a and S13.
- **D1** — 2026-12-08, the owner answered the issue's reserved decision: **`verify-isolated`** — the `review-verify` pass keeps its own clean session under the fused `standard` mode. Authority: the owner's answer to the question this session asked under `ask-dont-infer` (`IR10`) and the recorded triage verdict's own words ("the lane's design surfaces it; it is not assumed here"). Recorded as S10a.
- **D2** — 2026-12-08, the owner chose the delivery strategy: **`single-pr`** — one branch, one PR against `main`, dependency-ordered work-unit commits. Recorded as S13.
- **D3** — 2026-12-08, the marked assumption in `## Impact` ("one review session" counts the finder stage; the `verify` axis takes its own) is **delivered, not assumed-silently**: it is the direct reading of the owner's S10a answer, and the alternative reading is named there as a §9 correction, cheap to apply (one catalog value + one prose row).
- **E1** — 2026-12-08, the three checklist re-reads the issue asked for **before** designing (S7, S8, S9) · `rg -n "size_tier|SIZE_TIER_KINDS" packages/agentic-workflow/src/runner/risk-tiers.mjs packages/agentic-workflow-schema/src/vocabularies.ts` · exit 0 · `sizeTierOf` at `risk-tiers.mjs:224`, `SIZE_TIER_KINDS = ["prose","small","large"]` · `rg -n '^\| `standard` \|' skills/execute-phase/references/risk-tiers.md` · exit 0 · `standard` owes "the project's gates" (line 76) while `high` owes "the full review pass" (line 77) · `rg -n 'fresh conversation|context-clean|Isolation rule' skills/review-change/SKILL.md` · exit 0 · the fallback stands at `:166` · the per-step `budget_tier` read over `catalog.json` · exit 0 · nine steps, `review: strong`.
- **E2** — 2026-12-08, frozen-failure corpus search (the governing request's §2) · `rg -n 'review.topology|review-topology|session topology|fused' docs/fix/*/review-findings.md docs/features/*/review-findings.md` · exit 1 with 0 matches · no open findings row and no history reproducer for a defect this change repairs (it removes a cost structure, not a failure), so the red-first rule arrives through the acceptance-criteria-isomorphic pins and nothing is padded in (PE-014).
- **P1** — 2026-12-08, P1 executed — the machine half's suite landed alone and was observed failing before any implementation existed: `bun test packages/agentic-workflow/test/review.topology.test.mjs` · exit 1 · 0 pass / 11 fail (the catalog declaration missing, the op unknown, every per-tier case red) · commit `83a09c95b`.
- **P2** — 2026-12-08, P2 executed — the prose half's suite landed alone and was observed failing: `bun test scripts/review-topology.test.mjs` · exit 1 · 2 pass / 12 fail (the two that pass are the negative pins, which assert no leakage at a tree nothing has changed yet) · commit `a5235b092`.
- **D4** — 2026-12-08, one pin corrected before its implementation landed, recorded in `decisions.md` `path-protection-records@1`: the machine suite's `isolated_axes` expectation moved from the shorthand `verify` to the published pass name `review-verify`, because `verify` is ALSO a published pass name (the process step 6 candidate-verification pass) and the shorthand would have made the receipt ambiguous to its own reader. The pin is strengthened, not relaxed.
- **P3** — 2026-12-08, P3 executed — `catalog.json` gains the appended `reviewTopology` declaration and `ceremony review topology <unit>` becomes its only reader (the recorded tier through the shared reader, a named degrade for a missing/unparseable tier and an absent declaration, a typed block for a malformed one) · commit `8fdad48e2`.
- **E4** — 2026-12-08, the machine half green · `bun test packages/agentic-workflow/test/review.topology.test.mjs` · exit 0 · 11 pass / 0 fail · the `review` object's own suite beside it: `bun test packages/agentic-workflow/test/ceremony-review-due.test.mjs` · exit 0 · 8 pass / 0 fail (the pre-existing ops untouched).
- **E5** — 2026-12-08, the catalog and fusion regression boundary · `bun test scripts/catalog.test.mjs scripts/activity-fusion.test.mjs` · exit 0 · 38 pass / 0 fail — the appended key moved no existing key and the design/plan fusion still declares its own steps.
- **E6** — 2026-12-08, the differential (the governing request's §6): a full copy of the tree with only `ceremony/review.mjs` and `catalog.json` reverted to `origin/main` ran beside the changed tree on the same inputs. `unit-route --triage` over ten units × `[text, --json]` · 20 runs · **0 differences** (stdout, stderr and exit identical) · `ceremony review` `read`, `read-summary`, `due`, `due --ask`, `create --head`, `delete`, `set-verdict` on a scratch unit, each mutating op on its own copy · 7 runs · **0 differences** · the one requested delta: `ceremony review teleport`'s `unknown-op` receipt gains the `"topology"` member (the closed-world receipt naming its new op) and nothing else changes. Scratch removed.
- **P4** — 2026-12-08, P4 executed — the `review-topology@1` block, the tier-conditional session-topology rule, the process's topology read, the adversarial invariant, the lane and portability pointers, the `SKILLS.md` row and the `AGENTS.md` registration · commit recorded in `## Log` `E9`.
- **E3** — 2026-12-08, the planning ledgers are cut and frozen at this head · `bun packages/agentic-workflow/bin/agentic-workflow.mjs scaffold-contract authoring docs/features/823-fused-inline-review/SPEC.md` · exit 0 · `SCAFFOLD OK` · `ACCEPTANCE MATCH` — the frontmatter's `ac-hash` re-derives from the frozen `## Acceptance criteria` section · `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/features/823-fused-inline-review/SPEC.md` · exit 0 · `PASS`, 6/6 on every phase · `bun packages/agentic-workflow/bin/agentic-workflow.mjs verify docs/features/823-fused-inline-review/SPEC.md` · exit 1 · the expected RED baseline: eleven `obligations-open` rows (every row `planned`, per the freeze) and two `cited-path-missing` rows for the suites P1/P2 have not created yet — recorded, never worked around.

- **D5** — 2026-12-08, correction disclosed, not hidden: every date this session wrote was `2026-12-31`; the container clock reads `2026-12-08`. Every date in this unit's files moved to the real one — the unit doc, `decisions.md`, `planning-evidence.md`, the suite's two message strings and the golden-fixture row. The suite correction was applied with `sed` before the `path-protection-records@1` row for it existed, so the bypass is recorded rather than smoothed over (`decisions.md`, the P5 row); no assertion, expectation or rule pin changed.
- **P5** — 2026-12-08, P5 executed — the changeset intent, the golden-fixture run-log row, the crate README's `review` op table, the regenerated projection and roadmap row, and the journal fragment (written through `journal write`, never hand-appended).
- **E7** — 2026-12-08, the docs surfaces through their own writers · `bun scripts/lint-changeset.mjs` · exit 0 · `ok 823-fused-inline-review.md` · `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` · exit 0 · `PASS` — 3 files checked, 0 missing, 0 stale, 0 orphaned; the roadmap answered `stale` before the renderer ran and `unchanged` after, so the row is the emitter's, never a hand edit.
- **E8** — 2026-12-08, the golden-fixture ritual's receipt for a `review-*` wording change · `rg -n "823" docs/workflow/GOLDEN_FIXTURE.md` · exit 0 · one run-log row dated 2026-12-08 naming `review-change` 5.0.1, `NOT RUN` with the weakest-model leg owed and a manual read-through of the four behaviours the block orders (the receipt, the fused branch, the adversarial override, the degrade paths). No weaker-than-session model is configured in this container, so no PASS is claimed (PE-012).
- **E9** — 2026-12-08, the prose half green and its gates · `bun test scripts/review-topology.test.mjs` · exit 0 · 14 pass / 0 fail · `bun scripts/skill-lint.mjs` · exit 0 · `verdict: PASS` · `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --routes` · exit 0 · `PASS route budgets: 14 routes` · `--documents` · exit 0 · `PASS context documents: 8 budgeted documents` · `--skill review-change` · exit 0 · `PASS context budgets: 1 skills` · `bun test scripts/normative-drift.test.mjs` · exit 0 · 24 pass / 0 fail (the `AGENTS.md` row the drift gate requires).
- **E10** — 2026-12-08, the measured-acceptance corpus (S5, AC3), recorded rather than claimed · **TIER_COST-CORPUS: before** = the issue's own measured baseline, 53 isolated review-pack sessions ≈ 12.2M tokens in the window 2026-11-30 → 12-04 (≈230k each net of cache) and unit 799's 14 review sessions for one diff (3.05M, 41% of that unit's total), cited from issue #823's body and the 2026-12-04 triage comment · **TIER_COST-CORPUS: the repo's own ledger cannot reproduce it today** — `bun scripts/tier-cost.mjs aggregate --ledger docs/workflow/TIER_COST.md` · exit 0 · `rows: 0` and `bun scripts/tier-cost.mjs compare --ledger docs/workflow/TIER_COST.md` · exit 0 · `verdict: insufficient-corpus`, every tier `units: 0`, because all ten table rows are `unit: null` reconstruction rows the reader skips by design (PE-013) · **TIER_COST-CORPUS: after** = owed, with its trigger and its exact command: the first three `standard`-tier units reviewed after this lands make `compare` answer a per-tier sample, and `## Future` carries the row. No fused-vs-isolated delta is asserted anywhere in this doc — the instrument exists, the sample cannot exist before the fusion ships.

- **E11** — 2026-12-08, the root suite in the foreground · `bun scripts/run-root-suite.mjs` · exit 0 · 156 suites PASS, 0 FAIL (the new `scripts/review-topology.test.mjs` among them).
- **E12** — 2026-12-08, the crate's own suite (the changed package) · `bun run test` in `packages/agentic-workflow` · exit 0 · 100 suites PASS, 0 FAIL.
- **E13** — 2026-12-08, the repository gate, no-bail · `bun scripts/local-gate.mjs --no-bail --jobs 2` · exit 1 · 23 steps, **22 green** (`root-suite` 205s, `crate-suite-bun` 115s, `crate-suite-node` 181s, `schema-node-compat`, `pi-compat-guard`, `docs-generated-projection`, `unit-lineage`, `skill-context-budgets`, `journal-carrier-check`, `secret-scan`, `temp-hygiene`, `worktree-guard`, `rigidity-review`, `version-parity-content`, `dependency-pin-gate`, `dependency-advisories`, `log-immutability`, `workspace-install`, `schema-build`, `machine-ledger-commit`, `identity-resolved`, `tmp-gc`) and **the one red `pi-node-compat`** (1,273 pass / 6 fail) — the `#719` embed-profile class `## Known pre-existing issues` names, base-identical and not introduced here.
- **E14** — 2026-12-08, the obligation validators, one batch · `bun test scripts/review-topology.test.mjs packages/agentic-workflow/test/review.topology.test.mjs` · exit 0 · 25 pass / 0 fail · `bun test packages/agentic-workflow/test/ceremony-review-due.test.mjs scripts/catalog.test.mjs scripts/activity-fusion.test.mjs` · exit 0 · 38 pass / 0 fail · `git diff --name-only origin/main...HEAD -- 'skills/review-*'` · exit 0 · four `review-change` paths and no other `review-*` skill · `rg -n "TIER_COST-CORPUS" docs/features/823-fused-inline-review/SPEC.md` · exit 0 · 2 matches · `rg -n "size_tier\|SIZE_TIER_KINDS" packages/agentic-workflow/src/runner/risk-tiers.mjs packages/agentic-workflow-schema/src/vocabularies.ts` · exit 0 and `rg -n '^\| `standard` \|' skills/execute-phase/references/risk-tiers.md` · exit 0 · the two S7 re-reads answer identically to `E1` after the change.
- **E15** — 2026-12-08, the ledger-close receipts · `bun packages/agentic-workflow/bin/agentic-workflow.mjs scaffold-contract authoring docs/features/823-fused-inline-review/SPEC.md` · exit 0 · `SCAFFOLD OK` / `ACCEPTANCE MATCH` · `bun packages/agentic-workflow/bin/agentic-workflow.mjs verify docs/features/823-fused-inline-review/SPEC.md` · exit 0 · `VERIFY PASS` — `ok: true`, no violations (obligations closed, provenance stamp, receipt marks, log kinds, cited paths, cited gates) · `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` · exit 0 · `PASS` (3 files, 0 stale) · `bun scripts/lint-changeset.mjs` · exit 0 · `ok 823-fused-inline-review.md` · `bun scripts/normative-drift.test.mjs` · exit 0 · 24 pass · `bun scripts/red-first.mjs` · exit 0 · `PASS` (0 findings) · `bun packages/agentic-workflow/bin/agentic-workflow.mjs test-obligation-tags` · exit 0 · 156 suites, 0 findings · `bun packages/agentic-workflow/bin/agentic-workflow.mjs prose-gate-inventory` · exit 0 · `verdict: PASS` (the inventory claims `review-topology`).
- **E16** — 2026-12-08, the gate re-run at the handoff head (the ledger-close commit moved only docs, the budget manifest and two test message strings) · `bun scripts/local-gate.mjs --no-bail --jobs 2` · exit 1 · identical to `E13`: 23 steps, 22 green, `pi-node-compat` the only red (1,273 pass / 6 fail, the `#719` embed-profile class named in `## Known pre-existing issues` and recorded base-identical by unit 746).
- **E17** — 2026-12-08, the review-dimension evolution gate over the push range · `runner dimension-regression --base origin/main` · the range touches 5 review surfaces (`skills/review-change/SKILL.md`, `references/REVIEW_PROCESS.md`, `references/ADVERSARIAL_SETUP.md`, `skills/unit-lane/references/STEPS.md`, `packages/agentic-workflow/src/runner/catalog.json`) · base 22 dimensions / head 22 dimensions · verdict `clean`: no dimension dropped, and this row is the re-verification evidence the gate requires of a range that touches a review surface.
- **P6** — 2026-12-08, P6 executed — every obligation flipped on its own foreground run; the eight checks above plus `E11`–`E14` are the receipts.
- **E18** — 2026-12-09, the correction batch the 2026-12-09 `EXTERNAL VERIFY` (external-verify.md, verdict NEEDS-DECISION) asked for, applied as one batch per §9 of the governing apply request. Blockers: B1 — `REVIEW_PROCESS.md` step 8's rewrite restored the base qualifier the fusion must not drop ("isolated — the classifier is not an axis finder: the *Session topology* rule composes the finder stage only and never moves it"), replacing the garbled sentence; B2 — `README.md`'s small-fleet paragraph now defers the review session count to the recorded tier (`review-topology@1`) instead of asserting "reviews isolated per axis"; B3 — `docs/workflow/REVIEW_AND_CLASSIFY.md`'s `/review-change` bullet now states the tier-composed topology instead of "each pass isolated by default"; B4 — `AC-S6`'s validator cell now cites the `'skills/review-*'` glob (the form O7 ran all along; the frozen cell's `'skills/review-*/references'` pathspec matched no file inside `references/`), and `AC-S11`'s cell now names the closed delivered set — the diff's `references/PORTABILITY.md` and the docs/state carriers — ending the S11 three-paths contradiction. Advisories folded into the same batch (same sibling class, cheap and safe): `SKILL.md` §Portability's "Keep reviewer contexts isolated." now names the receipt as the composition owner, and `PORTABILITY.md`'s "Default-pass topology" bullet covers the held-out axes and the non-finder stages the topology never moves. Both frozen cells amended here are acceptance-text amendments: the frontmatter `ac-hash` re-stamped from the re-frozen section (receipt below), disclosed rather than quiet. Advisory A4 (origin/main three commits past the merge-base) is untouched — integration is the owner's call, not this batch's. O7's validator cell corrected to the same glob (status stays `verified`, re-run below).

## Next

Hand the diff to the owner for the external verdict (the governing request's §8):
the diff summary, the obligations ledger state, the verification block, the §7
documentation state, and every failed/skipped/pending check. No self-approval,
no claim of done before the owner's verdict.

## References

- [#823](https://github.com/gtrabanco/agentic-workflow/issues/823) — this unit's
  issue (closed by the PR's `Closes #823`).
- [#360](https://github.com/gtrabanco/agentic-workflow/issues/360) — the
  measured-acceptance rule S5 cites; `docs/workflow/TIER_COST.md` is its ledger.
- [#201](https://github.com/gtrabanco/agentic-workflow/issues/201) — the
  operator's pass→model table; the topology decides **sessions**, that table
  decides **models**, and neither restates the other.
- [#434](https://github.com/gtrabanco/agentic-workflow/issues/434) — the
  `activity-fusion@1` precedent this unit mirrors: one declarative catalog key, one
  additive receipt line, one versioned block, one red-first suite.
- [#825](https://github.com/gtrabanco/agentic-workflow/issues/825),
  [#828](https://github.com/gtrabanco/agentic-workflow/issues/828) — the family
  consumers of this topology; #823 is sequenced first.
- `skills/execute-phase/references/risk-tiers.md` — the tier table and the
  "Depth does not move" rule; cited, never restated.
- `skills/review-implementation/references/FINDER_CONTRACT.md` — the pass
  identity and the findings-table contract the fused run keeps.

## Branch

`feat/823-fused-inline-review`
