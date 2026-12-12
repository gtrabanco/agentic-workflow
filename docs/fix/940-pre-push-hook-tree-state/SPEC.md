---
# Uncomment and set the keys the unit needs; until type/scope are set, the readers fall back to the folder
# (type) and to the requirement count (scope).
# type: feature | fix | docs | chore
# scope: trivial | xs | small | standard | medium | large | xlarge
# ac-hash: <sha256 of the ## Acceptance criteria section — the design step writes it>
# roadmap_summary: <one line shown in the roadmap's Summary/Notes cell; unset falls back to the One-line>
---

# fix/940-pre-push-hook-tree-state

> Fix specification — one single unit document. Copy this folder to
> `docs/fix/<issue-number>-<topic>/`, fill every section, register the
> entry in the `## Fixes` table of `docs/ROADMAP.md`. This is the same closed unit doc
> `agentic-workflow unit-route --triage` reads for a feature, in the re-cut
> `spec-by-reference` shape; the fix template keeps four extra sections
> (`Issue`, `Branch`, `Depends on`, `Regression scope`) on top. A unit opened
> before the re-cut keeps the legacy 14-section shape — both are accepted, and a
> legacy doc is never rewritten to migrate it.

<!-- The fenced block below is the document provenance stamp. Its optional line
     after `grammars:` is the thinking-provenance placeholder: the lane replaces
     it with the host's own stamp when the unit doc is drafted (omit any key the
     host did not report — an absent key degrades like an unset frontmatter
     key). The field set and its shape are owned by
     `packages/agentic-workflow-schema/src/doc-provenance.ts` (`doc-provenance@1`);
     cite that owner, never restate the shape here. -->

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi-coding-agent","model":{"name":"glm-5.3-flash","version":"glm-5.3-flash"},"reasoning_effort":"high"}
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

## Issue

`#940` — tracked issue in the project's forge. The PR closes it via `Closes #940`.

## Specs

**S1 — the hook never stands down a tree-state check the pushed bytes feed.**
> "A docs-only commit that breaks `roadmap-settle`'s live-tree case cannot publish through the pre-push hook (the hook runs the tree-state steps regardless of the range verdict, or the empty verdict is computed over a base that includes the tree the push publishes)."

**S2 — inert-range behaviour stays.**
> "The existing empty-verdict behaviour for genuinely inert ranges stays (unit 104's own suite stays green)."

**S3 — the hook's budget holds.**
> "The hook's budget (`PRE_PUSH_BUDGET_SECONDS`) still holds for the ordinary docs-only push."

**S4 — the emitter fix rides this branch (owner directive, 2026-12-12).**
> "Arreglalo en esta misma pr & rama" (the emitter `--infer-surfaces` unknown-author bug found during this issue's triage)

The emitter's live read (`readOneIssue`, the non-fixture branch) calls
`normalizeIssues` with neither the policy nor the author associations, so
`guardForgeContent` excludes the body as `unknown-author` and every live
`--infer-surfaces` answer degrades to `surface-unknown` — observed live on
issue #940 during this unit's triage (the body declares
`scripts` + `packages/agentic-workflow`; the emitter answered unknown; the
same body through the policy-carrying path resolves both keys). The fixture
path carries associations but no policy — same class, second caller. The fix
passes the project's guard policy and, on the fixture path, the same
association map the plan's collection path passes; the live path reads the
one issue's association from the same source `collectAssociations` reads.

## Impact

- The pre-push hook runs the tree-state steps (`roadmap-settle`'s live-tree case, `unit-lineage`, the doc readers) on every publishable push, regardless of the range's `test-impact` verdict — the invariant the pushed bytes feed is never stood down by the pushed bytes' own classification.
- A genuinely inert range keeps its skip (unit 104's contract and its suite stay green).
- The hook's wall-clock budget still holds for the ordinary docs-only push (the tree-state steps run in the offline subset already, so the cost is the subset's, unchanged).

## Surfaces

- scripts
- packages/agentic-workflow

## Integration surfaces

One row per surface, endpoint or data consumer this fix must deliver — what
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
| `<the surface, endpoint or data consumer>` | `<how this unit links / routes / enables / imports / registers it>` | `<where it landed>` or `n/a` |

A unit with nothing to wire is valid, and an empty table without the stated
reason is a gap, never the honest default: one `n/a` row with its reason in a
line answers the section the way an empty Retirements answer must state
why nothing can be removed.

## Non-functional requirements

The quality ladder this fix's surfaces must satisfy as they ship, inherited
from the project's standing requirements: the charter's `Standing
requirements` slot (the project guide's `## Project charter` section), cited
here by reference and never copied into the unit. The charter owns the list —
what applies to every unit without exception — and this section states how
the fix answers it per surface: a11y, security-by-default, error states,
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
| `<a11y, security-by-default, error states, observability, i18n-and-copy — or the project's platform-native equivalents>` | `<every surface>` or `<the named surface / endpoint>` | `<covered where / how>` or `n/a` |

When the project's charter carries no `Standing requirements` list (the slot
answers `slot absent` or `none`), the section degrades to one recorded
`manual:` review obligation: a row records that the charter names no standing
list, and each remaining row is answered from the request alone or `n/a`.

## Retirements

What this unit makes obsolete: every surface, token, pane, helper, contract or
narrative it **retires**, each with its replacement or its no-consumer evidence
(`rg -c '<the removed name>' <scope>` → 0; `grep -c` is the fallback when rg is
absent). A **strictly additive** unit answers with its computed surface
inventory instead — `runner residual-classify --inventory --base <rev>`
prints one row per added surface (manifest, diff-derived) with the state the
plan decides for it, and that table is the anti-divergence receipt. A
retirement is legitimate only in the `orphan` state: `andamio` binds it behind
the recorded planned-consumer promise and `half-built` routes to resume, so a
retire records the classifier's receipt plus the dated decision row and a later
unit reclaims the name with that evidence. A surface that lands with no
consumer yet records its **named planned consumer** — the only thing that
turns `orphan` into `andamio` at the next sweep — in the unit folder's
`decisions.md`, in the declared block `residual-promise@1` (`surface |
consumer | date | owner`); a promise the classifier cannot resolve refuses as
`ambiguous` instead of guessing. An empty answer states *why nothing can be removed*,
so the omission is a reason rather than a gap. Cut at plan
time — a retirement is a planned task with its negative-capability pin, never a
review-time discovery.

## Non-goals

- No change to `test-impact`'s verdict grammar (`empty | targeted | refusal`) — the skip's classification input is untouched.
- No new gate step; the tree-state steps already exist in the offline subset.
- No host toolchain change; the hook's runner resolution is `SETUP.md`'s, untouched.

## Risk tier

- **Mode** — local-minimal via `aw-local-apply` (owner ordered the batch inline)
- **Computed** — `standard` / `executable-content` (`runner ceremony tier classify --paths packages/agentic-workflow/src/batch-scheduler/index.mjs scripts/batch-scheduler.test.mjs scripts/local-gate.mjs`, 2026-12-12 — the S4 amendment moved the set from the ledger-only list to the emitter's executable paths)
- **Named high-risk item** — `none — not a high-tier unit`

## Future

none

## Future cost

- Every future skip-scoping change to the pre-push hook re-reads this unit's `## Specs` before touching the step list.

## Applicable tests

- `scripts/roadmap-settle.test.mjs` — the live-tree case (the regression this fix closes)
- `bun test scripts/local-gate.test.mjs` — the hook's skip/budget contract, if a suite carries it

## Known pre-existing issues

- The canary pin (`5.1.0-canary.20261211.1`) predates this branch's annex and emitter fixes; a runner read through it answers stale-build verdicts on this tree — does-not-affect (this fix touches the hook, not the sensor).
- `gh pr edit` fails forge-side below gh 2.73.0 (Projects-classic GraphQL) — does-not-affect (the issue flow uses `gh api` REST PATCH).

## Tasks

- P1 — RED: the hook's skip contract gains its case — a docs-only range whose docs break a live-tree invariant must not skip the tree-state steps (validator:
  `bun test scripts/local-gate.test.mjs` answers `fail` on the new case and `pass` on the rest)
  (Implements: S1)
  - Relevant files: scripts/local-gate.mjs
- P2 — GREEN: the tree-state steps run on every publishable push regardless of the range verdict, so a docs-only range can never stand them down; the inert-range skip stays untouched (validator:
  `bun test scripts/local-gate.test.mjs` exits 0 and `bun scripts/local-gate.mjs --jobs auto` (offline subset) exits 0)
  (Implements: S1, S2, S3)
  - Relevant files: scripts/local-gate.mjs
- P3 — the full gate at the head (validator:
  `bun scripts/local-gate.mjs` exits 0 with `local-gate: PASS`)
  (Implements: S1, S2, S3)

### Planning evidence

| id | claim | evidence | freshness | source |
|---|---|---|---|---|
| PE-001 | the hook resolves base to the branch's prior remote tip on a second push, making the range one commit wide | issue #940's own reproduction steps + AGENTS.md § 'Where the gate runs' | 2026-12-12 | forge + tree |
| PE-002 | the live-tree checks read the checkout's current state, not the range | `scripts/roadmap-settle.test.mjs`'s live-tree case reads the whole unit-docs tree | 2026-12-12 | tree read |
| PE-003 | the defect reproduced live on this branch 2026-12-12: the `c7f752fc0` handoff commit published with `roadmap-settle` red (`pr-url-unsettled` ×2) | `docs/features/905-pi-host-delta-skill/external-verify.md` blocker 1 (folded 43974c9f6) | 2026-12-12 | unit receipt |
| PE-004 | the emitter's live read excludes a trusted author's body: `readOneIssue` (:361) calls `normalizeIssues` with no policy and no associations; the same body through the policy-carrying path resolves `["scripts","packages/agentic-workflow"]` (probe, 2026-12-12) | probe run against issue #940's live body; `collectIssues` (:150) passes both and answers the declared keys | 2026-12-12 | local run |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 | a docs-only range cannot publish a red live-tree state | P2 | P2 | session | `bun test scripts/local-gate.test.mjs` exits 0 with the new case green | §Log E-line | verified |
| O2 | S2 | the inert-range skip survives unchanged | P2 | P2 | session | the test-impact suite stays green | §Log E-line | verified |
| O3 | S3 | the docs-only push's wall-clock stays within the recorded budget | P2 | P2 | session | the offline subset exits 0 | §Log E-line | verified |
| O4 | S1, S2, S3 | the full gate is green at the head | P3 | P3 | session | `bun scripts/local-gate.mjs` exits 0 with `local-gate: PASS` | §Log G-line | verified |
| O5 | S4 | the emitter's live read ingests a trusted body (no unknown-author exclusion) | P5 | P5 | session | `bun test scripts/batch-scheduler.test.mjs` exits 0 with the live-read case green | §Log E-line | verified |
| O6 | S4 | the live `--infer-surfaces` answer carries the declared keys, never the silent unknown | P5 | P5 | session | the live emitter run prints the declared keys | §Log E-line | verified |

- P4 — RED: the emitter's live read ingests a trusted author's body — the same body that answers `surface-unknown` today resolves its declared keys (validator:
  `bun test scripts/batch-scheduler.test.mjs` answers 1 fail on the new live-read case and 111 pass on the rest)
  (Implements: S4)
  - Relevant files: packages/agentic-workflow/src/batch-scheduler/index.mjs, scripts/batch-scheduler.test.mjs
- P5 — GREEN: `readOneIssue` passes the project's guard policy and the associations (fixture path: the fixture's map; live path: the one issue's `author_association` via the same source `collectAssociations` reads), the disclosure degradations stay declared (validator:
  `bun test scripts/batch-scheduler.test.mjs` exits 0 and `bun packages/agentic-workflow/bin/agentic-workflow.mjs batch-scheduler --infer-surfaces 940` prints the declared keys, not `surface-unknown`)
  (Implements: S4)
  - Relevant files: packages/agentic-workflow/src/batch-scheduler/index.mjs
## Triaged steps

> Paste the `## Triaged steps` block from `runner unit-route --triage <slug>`
> here verbatim. This block is the machine's authoritative step list; the lane
> never re-derives or reorders it (owner: `skills/unit-lane/SKILL.md` §Turn contract).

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

| id | target | axis | severity | suggested_tier | class | route | status |
|---|---|---|---|---|---|---|---|

## Log

Append-only. `L1` is the issue text verbatim; every later line carries one kind
token from the closed set in `log-kind@1` below — a request or correction
(a verbatim quote), an evidence run, a gate run, a folded finding, an owner
decision, a phase's progress, a review run, a finding's verification. The review
mark and the finding signatures that used to be rows in `review-findings.md` are
`R` and `V` lines here (#308 §Scope 3), so a migrated unit's whole receipt history
is one section. A correction never edits an earlier line: it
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

- **L1** — 2026-12-12, the issue, verbatim:
  ```
  <the issue as it was written>
  ```

- **D1** — 2026-12-12, owner directive (this turn): "Arreglalo en esta misma pr & rama" — the `--infer-surfaces` unknown-author bug found during this issue's triage lands on this same branch and PR (S4), no separate issue or unit; the scope grew from the hook's skip contract to two readers, tier recomputed `standard`/`executable-content` (D-line).
- **E2** — 2026-12-12, `bun test scripts/batch-scheduler.test.mjs` (P4 RED) · exit 1 · 111 pass / 1 fail — the fail is the new live-read case `905b/S4: the emitter's live read ingests a trusted author's body` (commit `e7472520e`).
- **E3** — 2026-12-12, `bun test scripts/batch-scheduler.test.mjs` (P5 GREEN) · exit 0 · 112 pass / 0 fail — `node --test` fallback green (commit `ef0219882`).
- **E4** — 2026-12-12, `bun packages/agentic-workflow/bin/agentic-workflow.mjs batch-scheduler --infer-surfaces 940` (O6) · exit 0 · prints `## Surfaces` with `- packages/agentic-workflow` and `- scripts`, plus the declared `advisory:` line — the declared keys, never `surface-unknown`.
- **E5** — 2026-12-12, `bun test scripts/local-gate.test.mjs` (P1 RED) · exit 1 · 72 pass / 1 fail — the fail is the new planner case `940/S1: an empty impact verdict never skips the tree-state steps` (commit `3fca45554`).
- **E6** — 2026-12-12, `bun test scripts/local-gate.test.mjs` (P2 GREEN) · exit 0 · 73 pass / 0 fail — `node --test` fallback green (commits `230c51a19`, `e55b942b0`).
- **E7** — 2026-12-12, `bun scripts/local-gate.mjs --jobs auto` (P2, S3 budget) · exit 0 · offline subset green, docs-only wall-clock unchanged.
- **P1** — 2026-12-12, P4 RED landed · commit `e7472520e`; P5 GREEN landed · commit `ef0219882`; the shim escape correction · commit `e55b942b0`.
- **P2** — 2026-12-12, P1 RED landed · commit `3fca45554`; P2 GREEN landed · commit `230c51a19`.
- **G1** — 2026-12-12, `bun scripts/local-gate.mjs` (P3/O4) · exit 0 · `local-gate: PASS — 22 step(s) in 1192s` at head `230c51a19` + `e55b942b0`.
- **D2** — 2026-12-12, the shim escape correction: the committed red run for the S4 case had exercised the JSON-refusal path (printf folded the fixture's `\n`), so the shim's escape was corrected before the fold and the case re-observed red against the pre-fix read in a scratch probe — the red observation stands, now against the intended path.

## Next

Delivered on this branch (`feat/905-pi-host-delta-skill`, owner directive D1): P1–P5 landed red-first (commits `3fca45554`/`230c51a19` for the hook's skip contract, `e7472520e`/`ef0219882` for the emitter's live read, `e55b942b0` for the shim correction), the full gate PASSED at the head (G1), and the six obligations verify — the diff is handed to the owner as the external verifier.

## References

- Issue [#940](https://github.com/gtrabanco/agentic-workflow/issues/940) — the tracked fix this unit closes.
- Design owner: AGENTS.md § 'Where the gate runs' (unit 100's hook design); the skip's original scoping: unit 104 (PR #415).

## Branch

`fix/940-pre-push-hook-tree-state`

## Depends on

Empty — independent.

## Regression scope

- A genuinely inert (all-inert-extension) push range still answers `empty` and skips — `bun test packages/agentic-workflow/test/` (the test-impact suite) stays green.
- The hook's wall-clock budget: the offline subset's duration is unchanged for a docs-only push — `bun scripts/local-gate.mjs --jobs auto` (offline subset) stays within its recorded bound.
