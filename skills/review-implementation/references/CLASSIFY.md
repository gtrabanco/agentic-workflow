## Classify and route (no refactor)

The single classification engine is `review-implementation`, run **once** over
the **synthesized** findings table (D5). Classify each finding into exactly one
class, in this order. Never reopen source files to classify; the table's
evidence is authoritative.

### Severity ladder and impact (the one published vocabulary)

Two closed sets grade a finding, published here once and cited by every finder
and consumer: `skills/review-*` assigns them, `review-change` fuses them, this
engine classifies over them, and the unit doc's `findings-table@1` row stores
them. A new token is a schema-const + grammar-block + parity-pin change in one
PR (`@gtrabanco/agentic-workflow-schema`'s published vocabularies plus its
parity pin) — never a prose-only edit.

```text
finding-severity-ladder@1
token | meaning | what assigning it requires
BLOCKER | caused by the change and reproducible with realistic input — the merge stops until it is repaired | a reproducer that fails at the head (the differential baseline run, `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") differential-baseline`)
CRITICAL | a severe defect the current unit must repair: correctness, security or data loss | the single-owner citation that fails
WARNING | degraded behaviour, a real untested path, or notable debt | the citation that fails
SUGGESTION | taste, cosmetics, or a micro-optimisation without a measured need | never persisted and never blocking
```

```text
finding-impact@1
token | meaning | how it gates
blocking | the finding changes behaviour | the row blocks when its route is `fix-now`
docs-only | the defect is in documentation; no behaviour changes | the row blocks when its route is `fix-now`
report-only | recorded, never blocks: the pre-existing advisory, a proposal, or taste | nothing — it is never persisted to the fold ledger
```

**The baseline-advisory rule (the citable definition).** A blocker is **caused
by the change and reproducible with realistic input**. A failure already present
at the base commit is a **pre-existing advisory**: its impact is `report-only`
and it **never requires a correction round** — it is reported with its evidence
and routed to the user, never folded. The run that proves cause is
`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") differential-baseline --base <rev> --head <rev> --validators
<file>`: a base failure is the advisory above, and a base-pass/head-fail is a
`regression` — the only verdict that exits non-zero — so an advisory never
spends a round. The vocabulary parity gate refuses the one contradiction a
static gate can see — a `BLOCKER` row whose impact is `report-only`.

**Escalation stays `decision-required`.** When a reviewer believes the ladder
under-certified a failure — a false negative it could not reproduce, or a real
defect whose cause it cannot attribute — it does not inflate the token: the row
routes `decision-required` and the user alone resolves it. The ladder is added
on top of the disposition table below, never in place of it.

### Severity conversion (canonical table)

The single-owner table below maps every severity scale the review pack has ever
emitted onto the ladder. Only this section may convert — a consumer facing an
unknown scale **fails closed** (no ad-hoc conversion). **`BLOCKER` is never a
conversion target**: it is assigned by evidence (a reproducer), so no row of this
table reaches it. The table replaces the ad-hoc mapping that lived at
`PERSIST_AND_DECIDE.md`.

The sensor's own `SEVERITY_VOCABULARY` map (`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") workflow-status`, pinned by the vocabulary-parity gate)
is a direct projection of this table onto the envelope schema's `high|med|low`
enum, not a competing converter; it always produces a value listed here.

| Producer scale | → BLOCKER | → CRITICAL | → WARNING | → SUGGESTION |
|---|---|---|---|---|
| Retired ledger (`review-findings.md`, closed units): `high` | — | ✓ | — | — |
| Retired ledger: `med` | — | — | ✓ | — |
| Retired ledger: `low` | — | — | — | ✓ |
| Finder (pre-ladder scale): `critical` | — | ✓ | — | — |
| Finder: `major` | — | — | ✓ | — |
| Finder: `minor` | — | — | — | ✓ |
| Planning receipt: `critical` | — | ✓ | — | — |
| Planning receipt: `high` | — | ✓ | — | — |
| Planning receipt: `medium` | — | — | ✓ | — |
| Planning receipt: `low` | — | — | — | ✓ |
| Planning receipt: `info` | — | — | — | ✓ |
| `audit-docs`: `high` | — | ✓ | — | — |
| `audit-docs`: `low` | — | — | — | ✓ |

**Unknown scale → fail closed.** A scale not listed above is an error; the
consuming skill must not guess.

### Derived blocking gate

A finding **blocks** only when the reviewer cites which single-owner source
fails — blocking is a table lookup over cited sources, never a severity
opinion. The four citation categories are:

1. **ACCEPTANCE criterion** (legacy `ACCEPTANCE.md` or post-feature 61 unit doc `## Acceptance criteria`) unverified or failed.
2. **Obligation row** in the unit's ledger is not `verified` or `n-a`.
3. **Gate is red** at the reviewed head (the project gate exited non-zero at
   the exact head under review).
4. **Open confirmed `fix-now` row** on the fold ledger (a finding already
   persisted as `fix-now` with `folded: no`).

No citation among these four categories → the finding is a **report-note** or
**proposal**, never blocking. A row whose impact is `report-only` never blocks
and is never persisted, whatever its severity — that is the baseline-advisory
rule above, applied. D10's verdict rule (the three-way `REVIEW-PASS |
REVIEW-FAIL | NEEDS-DECISION` verdict) remains **unchanged** — the derived gate
operates inside the `REVIEW-FAIL` branch as the evidence that determines whether
a finding truly blocks.

**`report-note` definition owner.** The `report-note` classification is owned by
`LEDGERS.md` §3 (the planning-receipt severity block): material is `medium`+ on the receipt scale, which is
`WARNING` or above on the ladder, and a `SUGGESTION` row is a persisted
report-note. Classifying surfaces cite this owner instead of restating the
materiality bar.

### Step 1 — `ignore` first (the claim, not a class choice)

`ignore` claims **"this is not a real defect"** — a false positive or a
negligible taste/overengineering note. It is decided first, on the claim alone:
a false positive has no fix and no scope to check, so it never runs through the
current-unit gate. If the finding IS a real defect, it is not `ignore` — drop it
only with a rationale.

### Step 2 — Is it current-unit work? (only blocking outcomes)

**Severity floor first.** A `SUGGESTION` finding (taste, cosmetics,
micro-optimization without a measured need) is **never persisted and never
blocks**: it is carried as a report note with its evidence, and the fold ledger
never sees it. The same holds for any `report-only` row. But a real defect
mislabeled `SUGGESTION` stays real: when the evidence shows a correctness,
security, behavioral, or data-integrity defect, classify it at `WARNING` minimum
— deflating a real defect to unblock a review is itself a review defect. Only
`BLOCKER`, `CRITICAL` and `WARNING` rows run through the current-unit gate
below.

A finding belongs to the **current unit** when it maps to the governing SPEC, a
phase, a documented invariant, correctness, security, accessibility, a required
UX/error state, or an expectation necessary for a competent user to consider an
in-scope capability complete (D2: complete capabilities, not short unit
duration). Current-unit work has **only blocking outcomes**:

- **fix-now** — it can fold directly. It is NEVER a tracked issue and NEVER
  routes to a standalone replan: it folds into the current unit's open phase (AC 12).
- **replan-in-unit** — it needs additional user-confirmed phases (see *Large
  in-scope fix-now → replan, never downgrade* below).
- **decision-required** — a new product/architecture decision is unavoidable.
  Stop and surface it; the unit blocks until the user decides.

For current-unit work, `postpone`, `tradeoff`, `wontfix`, `disputed`, and
reviewer-created issue creation are **forbidden** (AC 10). A previously approved
trade-off is **cited as existing evidence**, never reinvented by review.
`disputed` remains a later fold/user outcome, not a reviewer shortcut.

### Scope is evidence, not impression (F33)

Every classified row carries a `scope: in-unit | new-unit` cell, contrasted
with what the unit declared:

| Answer | Test |
|---|---|
| **in-unit** | path in the unit's `## Impact` set, in files its commits touch, or a surface it created/moved/claimed unchanged |
| **new-unit** | path outside that set **and** the defect already exists at the base commit |
| **undecidable** | the set is missing or the path is ambiguous — state the gap; never guess `new-unit` to escape |

**Scope decides disposition, never size:** an in-unit defect is `fix-now`
whatever its axis (`security`/`package` included); size only chooses fold vs
`replan-in-unit`. "The unit did it" outranks "the path looks foreign".
`triage-issue` consumes the cell, never re-derives it.

### Step 3 — Independent future capabilities → proposals, never issues

Only a **truly independent future capability** — work the current unit does not
promise and no competent user expects from it (D3) — may become a
**non-blocking proposal**: batched in the report with a trigger, and NEVER sent
to `triage-issue` automatically. `review-change` creates no backlog work; only
the user routes a proposal to `triage-issue`.

### Large in-scope fix-now → replan, never downgrade

An in-scope fix-now too large to fold as-is (multi-file redesign, or evidence
the unit should have been split) keeps its **fix-now** class — size is never a
reason to downgrade. Set its `Route` to **`replan-in-unit`**: run
`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") unit-route <unit>` — its `route: replan` line prints the
planner command (`/unit-lane <unit>` for a feature, `/unit-lane --fix <n>` for a
fix) — and the unit's SPEC `## Phases`
ledger gets one or more new phases covering the work, on the SAME branch, the
lane's own `review` step passing before `execute-phase` runs them. It never routes to
a standalone planner for a new unit or a new issue (AC 12). Placement
depends on whether the final `Hardening & PR` phase has already run:

- **Hardening not yet executed** → insert the new phase(s) BEFORE it; the
  ledger's existing close-out stays last.
- **Hardening already executed** → append the new phase(s) AFTER it, plus one
  fresh final `Hardening & PR` phase closing them out — the ledger must always
  end with an unexecuted hardening close-out covering every phase before it; a
  completed hardening never vouches for work added after it ran.

The finding is not folded directly; it is folded by the new phase(s).

### Unused code routes two ways, never conflated

An unused-code finding — code, or skill prose under the same rule, that nothing
consumes — classifies exactly one way, and the two classes never merge.
*Consumes* means a call site, an import, or the doc that orders the surface to
exist: a path mention does not consume, and a surface the runtime invokes as the
tree's entry point is not unconsumed — flagging it would make the sweep find the
thing it runs on, not the residue it hunts:

- **Delivered feature, no consumer** — the code was written as part of a
delivered feature and **no functionality invokes it**: the feature was not
implemented completely → **bug finding**. Class `fix-now`; the missing half
(the consumer or the delivery) is folded — **deletion is not the fix** for
this class.
- **Orphaned by a requested change** — the code lost its consumer because a
requested change **replaced or removed** that feature or part: **marked for
deletion** → `fix-now (delete)`, not a bug. The deletion is a planned task
with its negative-capability pin, sweep grep and surviving-reference count
(the plan step's retirement shape).

The row cites what requested the original feature and what replaced it; an
unused-code row without both citations is not classifiable.

### Integration contract left as prose

A design step that exposes an integration contract **other future units must
follow** (a registry entry, an internal API, a consumption example) and leaves
it as a **prose promise in the unit doc** — instead of writing it as a
target-authored skill draft — is a finding. No new class, severity token or
vocabulary is created: the row classifies through the existing ladder above
like every finding. Typing guidance only: with the prose as the only artifact
it is typically a WARNING (the promise no later session loads is the observed
leak), graded and routed by its evidence like every row — the emission (writing
the draft at the decide stage) is the fix, folded into the unit's open phase
under the `source` owner. The rule's single owner is
`skills/unit-lane/references/DESIGN.md` § decide stage (`## Integration
contracts are emitted, not promised`); this note cites it, never
restates it (IR11). A draft the owner deferred per that rule — recorded in the
unit doc's `## Future` with the named `internal` APIs the draft must contain —
is a recorded deferral, not a miss.

### Decision table

For every finding, give the reasoning columns. Example (generic — your findings,
your domains):

| Finding | Axis | Sev | Impact | Class | WHY | Implementation risk | Long-term impact | Premature-opt? | Route |
|---|---|---|---|---|---|---|---|---|---|
| API token committed in a config file | security | BLOCKER | blocking | fix-now | Credential exposure | Low (move to secret store) | Incident risk | no | fold into phase |
| New export endpoint has no failure-mode test | tests | WARNING | blocking | fix-now | Untested error path | Low | Regression risk | no | fold into phase |
| Fixing this backend bug pulls in an auth redesign | correctness | CRITICAL | blocking | decision-required | Unavoidable product/architecture decision | — | Blocking | no | surface decision, block |
| A failing test the base commit already failed | tests | CRITICAL | report-only | ignore | Pre-existing at base — an advisory, never a correction round | — | — | no | report with the counter-evidence; no fold |
| Exported helper of a delivered feature that nothing invokes | residue | WARNING | blocking | fix-now | The unit shipped half of what was asked — the consumer was never delivered (bug, not cleanup) | Low | Feature stays incomplete | no | `replan-in-unit` when the missing half is planned work — the plan cut the unit short, and a fold repairs what exists, never what was never planned; `fold into phase` when the missing piece is a one-line consumer |
| Module orphaned by the unit's own replacement of its feature | residue | WARNING | blocking | fix-now (delete) | Superseded part left behind by a requested change | Low (delete + sweep declaration) | Dead weight grows | no | fold deletion task |
| Rate limiter reusable across the fleet | architecture | SUGGESTION | report-only | proposal | Independent of this unit (D3) | — | — | yes | batch proposal + trigger |
| Single-caller wrapper around a stdlib call | overengineering | SUGGESTION | report-only | ignore | Indirection with no payoff | — | Negligible | no | note rationale |
| Design step coins an integration contract as a prose promise in the unit doc | design | WARNING | docs-only | fix-now | Target-authored draft owed per the decide-stage rule — a promise no later session loads (see the section above) | Low (write the draft at the design stage) | The next unit loads nothing and re-derives the contract | no | fold the emission into phase |

- **Sev** — the ladder: **BLOCKER** (caused by the change, reproducible — the
  merge stops), **CRITICAL** (correctness, security, or data-loss risk),
  **WARNING** (degraded behavior, a real untested path, notable debt),
  **SUGGESTION** (taste, cosmetics, or micro-optimization without a measured
  need).
- **Impact** — **blocking** (changes behaviour), **docs-only** (documents only),
  **report-only** (recorded, never blocks; the pre-existing advisory).
- **WHY** — one-sentence justification for the class.
- **Implementation risk** — risk of *fixing* it now (blast radius, churn).
- **Long-term impact** — cost of *not* fixing it (debt, drift, incident odds).
- **Premature-opt?** — yes/no: optimizing without a measured need?
- **Route** — where it goes next (below).

## Routing (what each class feeds)

- **fix-now** → fold directly into the current unit's open phase; never a
  tracked issue, never a standalone planner (AC 12).
- **fix-now / `replan-in-unit`** → `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") unit-route <unit>` prints
  `route: replan`; the planner command it prints re-cuts the SPEC `## Phases`
  ledger
  (user confirms), the lane's `review` step gates, then `execute-phase`
  runs the new phases — never a downgrade, never a tracked issue (AC 12).
- **fix-now / `decision-required`** → stop and surface the decision; the unit
  blocks until the user decides. No issue is created.
- **proposal** (independent future capability) → batched in the report with a
  trigger; the **user** decides whether to route it to `triage-issue` (D3).
- **ignore** → note the rationale in the report; no further action.

## Owning stage: which artifact is actually wrong

Class says what to do with the finding; the **owning stage** says which artifact
must change, and it is the owning stage that picks the hand-off. Use the six values
published by `pre-execution-review` (`product | plan | source | environment |
runtime | workflow`) — this skill classifies, it does not redefine them — and
state one per finding in its `Route` cell.

| Owning stage | Hand-off | Never |
|---|---|---|
| `source` | fold locally: `/fold-findings`, then re-run `/review-change` on the changed HEAD | — |
| `plan` | run `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") unit-route <unit>` → `route: replan`; the planning author re-cuts the artifact (SPEC `## Phases`, an obligation row, an acceptance mapping, a ledger) on the same branch with the user's confirmation, then the lane's **`review` step** precedes `execute-phase` | fold it in code and leave the plan describing the old build |
| `product` | run `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") unit-route <unit>` → `route: product` → `/unit-lane <slug>` (feature) or `/unit-lane --fix <n>` (fix): the lane repairs the half through its `design` step, its `review` step re-judges it | patch the product claim into agreement in code |
| `environment` / `runtime` | the existing retry/`BLOCKED` paths | translate into a PASS, or an issue |
| `workflow` | surface the advisory: the defect is agentic-workflow's, so search the upstream tracker and, if unreported, offer to file it as a new upstream issue (the documented report vehicle); the row persists `report-only` and grants no repair round | fold it inside the project, mark it `fix-now`, or force a re-review |

- `fix-now` with a `plan` or `product` owner keeps its severity but is **not**
  foldable: it appears in the report as replan/re-review work, because the loop that
  folds source cannot repair authority (see the no-progress/convergence rule in
  `pre-execution-review`).
- `workflow` is never persisted as a blocking row: the findings writer refuses any
  class/impact other than `workflow · report-only`, so a ceremony
  defect cannot become the project's blocker. It is an advisory, not a class choice.

**The workflow advisory.** When a review, fold or audit cycle
classifies a finding as `workflow`, surface the advisory to the owner in the
report: this finding looks like an agentic-workflow defect, not a defect of the
project under development; search the upstream tracker first (the documented
prior art is the ceremony-failure corpus) and, if unreported, offer to file it. The advisory
carries the minimal anonymized bundle (runner pin + installed skill versions,
unit slug + PR number, the markers in play with their SHAs and scopes, the exact
runner commands with exit codes and the failing check names — nothing else), and
it is never a blocker and never a repair round. The report vehicle is
`/agentic-workflow-doctor`, deterministic and read-only, and it runs only
on the user's explicit initiative.
- Cite the artifact beside the owner — `SPEC.md ## Phases`, the obligation id, the
  acceptance id — an owning stage without a citation is a guess.
- When both `source` and `plan` look culpable, name the one check that distinguishes
  them, run it, and record which it refutes; do not silently pick the cheaper route.
