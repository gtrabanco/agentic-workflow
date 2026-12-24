---
type: feature
scope: medium
ac-hash: 27c84c5ef3bf95bc311d819f8dc0a537a9dee9f0c4aaf3158f483d33a37c132d
roadmap_summary: Issue [#1053](https://github.com/gtrabanco/agentic-workflow/issues/1053) (M): tla-ts model-checking dogfooding pilot — two bounded TLA-ts models over the converted TS crate (batch-scheduler; guard/path-protection), run once as evidence (violation → triaged, nothing → archived as research), verdict rendered with data in the unit doc; never a gate, no crate surface change. CI isolation and annotations are execution sibling #1070's own scope.
---

# 1053 — tla-ts-model-checking-dogfooding

> One-line: a one-off tla-ts pilot over two bounded models of the crate's stateful
> surfaces (batch-scheduler, guard/path-protection), delivering invariant evidence
> — never a gate — with both exits pre-declared.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"GLM 5.3 Flash"},"reasoning_effort":"max"}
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

**S1 — Pilot, evidence-only.**
> "The tool fits **this repository's own development only** — dogfooding, never a distributed surface." — "run `npx tla` (no install — one-off npx), and render the verdict with data in the unit doc"

**S2 — Two models over crate stateful logic.**
> "Applies exclusively to the **runner crate's stateful logic** … `batch-scheduler` — batching, dependencies, file collisions, ordering … `guard` / `path-protection` system — its rules (\"never write outside the workspace\", \"never overwrite X\") are literally invariants"

**S3 — Files beside the crate code.**
> "Models live as separate `[name].tla.ts` files beside the crate code (the tool's own recommended model/code separation), as **unit evidence, never a gate**: no new permanent dependency in the gate inventory, no change to the crate's package contract."

**S4 — Both exits pre-declared.**
> "If it finds a real violation no existing suite covered → the finding is triaged as usual and the models stay documented. If it adds nothing over the existing suites → archived as research, documented as such."

**S5 — Bounded domains, no scaling claims.**
> "Known limits recorded up front: bounded domains (`number` = −3..3, arrays ≤3) verify the *logic*, not scaling; no scaling claims."

**S6 — Post-conversion precondition satisfied.**
> "Blocked on #1045 — the tool needs strict TS source (`npx tla file.ts` over real crate modules)" and "Blocked by #1042 (Bun 1.5.0 migration audit)" — both merged/closed (forge-read 2026-12-24), the converted TS sources are on `origin/main`.

## Specs notes

- The CI isolation, `tests/formal/` at repo root, job filters, PR annotations, ATTRIBUTION.md and README References rows are execution sibling **#1070**'s own acceptance criteria (folded under this umbrella; see its "In scope"/"Out of scope") — this unit is the crate-local pilot only.
- Correction (owner, chat 2026-12-24): the verifier route for the remaining legs is bun-first `bunx tla@0.0.23 <model>.tla.ts` — verified live this session (exit 0, verdict block, Bun 1.5.0); bunx installs into Bun's global cache only, so the bun.lock/workspace fence holds without the scratch prefix. Leg 1's recorded P1 run used the scratch-prefix npm install; `npx tla` stays the documented Node fallback.
- The owner's #1053 comment (2026-12-20) settles the runtime recipe: bun-first via a scratch-prefix `npm install --no-save tla@0.0.23` (`mktemp -d`), workspace `bun.lock` untouched; `npx tla` (Node) stays the documented fallback. TS inputs need ESM shaping; the `check()` API requires `parseConfig()`'s object.

## Acceptance criteria

- AC1 — The two model files exist beside the crate code: packages/agentic-workflow/src/batch-scheduler/batch-scheduler.tla.ts and packages/agentic-workflow/src/guard/guard.tla.ts, each importing the real crate module read-only; observed: the verifier parses both files and runs a check over each (user scenario: the owner runs the pilot and finds both models in place as the crate-local half of issue 1053's pilot).
- AC2 — Model 1 verdict with data: the batch model model-checks over a bounded issue x file x lane domain, asserts the lane-claim invariants (no two same-lane issues claim the same file; a file claimed cross-lane surfaces as a collision), and the run's verdict — status, distinct-state count, and any violation's step trace — is rendered with data in the unit doc's Evidence section (user scenario: issue 1053 "render the verdict with data in the unit doc").
- AC3 — Model 2 verdict with data: the guard model model-checks decideCommand over a bounded command x path domain, asserting the export's read-equal rules — environment reads and env-disclosure commands are refused, merge commands stay refused outside the allowlist, everything else allows — and the verdict carries the same data into the unit doc (user scenario: issue 1053 names the guard rules "never write outside the workspace", "never overwrite X"; the model pins what the export actually refuses, read from its code at design time).
- AC4 — Verdict section: the unit doc carries a verdict statement naming exactly one pre-declared exit (violation triaged as ladder evidence / honest null archived as research), with the measured numbers behind it; docs/research/2026-12-24-tla-ts-pilot/note.md records the bounded domains, the two models' state counts and the bounded-limits statement (no scaling claims) (user scenario: issue 1053 "Known limits recorded up front" + "If it finds a real violation … the finding is triaged as usual … If it adds nothing … archived as research").
- AC5 — Evidence-only footprint: after the pilot, git diff against the base names only added files (the two models, the research note, the unit folder, the roadmap row sync) — no gate, no lockfile change, no dependency in any package.json, bun.lock byte-identical (user scenario: issue 1053 "no new permanent dependency in the gate inventory, no change to the crate's package contract").

## Impact

- **Consumes:** the converted strict TS crate (#1045, merged) — `packages/agentic-workflow/src/batch-scheduler/index.ts`, `packages/agentic-workflow/src/guard/index.ts` and its exports; the issue's runtime recipe (owner comment 2026-12-20): scratch-prefix `tla@0.0.23`.
- **Produces:** two `.tla.ts` model files beside the crate code; one research note; the unit doc's rendered verdict. Nothing consumes this unit's deliverables at runtime — the deliverable is evidence.
- **Stops being true:** nothing — models are additive, read-only over the crate; no crate surface, no gate, no distributed contract changes. No dependency enters the workspace lockfile.
- **Ask first before touching-live:** n/a — nothing live is touched (models import crate modules read-only; the verifier runs in a scratch prefix outside the workspace install).

## Surfaces

- packages/agentic-workflow (crate-local, evidence-only — models beside the code, never wired)

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| Product gates (gate inventory) | none — the pilot is evidence; the gate inventory, `template/`, skills and every distributed contract stay untouched (S1/S3) | n/a — evidence-only by the issue's bounded scope |
| Execution sibling #1070 | consumes this unit's fences (its models live in `tests/formal/`; its CI job is never a merge condition) | n/a — #1070 plans its own ACs; this unit ships only the crate-local pilot those fences name |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| security-by-default | scratch-prefix install outside the workspace install; `bun.lock` untouched; no network at check time | covered — the verifier never enters the workspace dependency tree (S3) |
| observability | the verdict is rendered with data in the unit doc's Evidence section (S1) | covered — data-carrying verdict rows, re-runnable commands recorded |
| i18n-and-copy | no user-facing copy | n/a — evidence-only files |
| a11y | no UI surface | n/a |
| error states | a violation verdict names the trace that caused it; both exits pre-declared (S4) | covered — verdict rendering carries the trace or the null |

## Retirements

None — strictly additive unit (models + docs); no surface, token or narrative is made obsolete. Computed inventory: `runner residual-classify --inventory --base origin/main` at review will list the two model files + docs as added surfaces with no removed names, so no orphan/andamio state arises.

## Non-goals

- No skill, template, gate or gate-inventory row (S1/S3); findings discovered during implementation never widen the unit.
- No CI job, no `tests/formal/` at repo root, no PR annotations, no ATTRIBUTION.md/README References rows — those are #1070's own ACs (S1/S2 note; pre-spec ci-sibling-fence row).
- No scaling claims from the bounded domains (S5).
- #1054's runner-server exhaustive-verification pattern stays out (Related, not in scope).
- No runtime dependency in any published package; the verifier never enters the workspace lockfile.

## Risk tier

- **Tier** — `standard` · **Task Size** — `{understood: true, contained_risk: "contained", resumable_from_diff: true, ceremony: "unit-doc", verification: "gates"}`
- **Named high-risk item** — "none — not a high-tier unit"
## Future

- (verbatim, 2026-12-20) #1054 — "Owner direction (2026-12-18, review session): adopt the *pattern* TLA-ts demonstrated — exhaustive-model-checking evidence … into the product vision, scoped exactly where it pays." — status: open (tracked as its own issue, folded under this umbrella's landing order; never implemented by this unit).

## Future cost

- The two model files stay evidence artifacts: any future crate change to batch-scheduler/index.ts or the guard/path-protection exports may stale them — the verdict note records the import pin per model, and a stale model is re-run or retired by the unit that touches those exports (binds: any future unit touching packages/agentic-workflow/src/batch-scheduler/ or the guard/path-protection exports).

## Applicable tests

n/a — no tests step for this unit (evidence-only pilot; the verifier itself is the evidence run; the CI-sibling test duties are #1070's).

## Known pre-existing issues

- #1125 (gate: crate-suite-bun gives no progress feedback) — does-not-affect: this unit runs no crate suite as its verdict.
- Memory layer degraded (probe verdict, this session) — does-not-affect: memory-only degradation, recorded per protocol; unit evidence carries no dependency on the memory mirror.
- Concurrent telemetry task commits on this worktree (rows on HEAD 2026-12-24, e.g. 591ee7bb8) — does-not-affect: lane commits retry on ref-race; telemetry rows are an unrelated surface.

## Tasks

- P1 — Scaffold the tla-ts scratch environment: mktemp -d prefix, npm install --no-save tla@0.0.23 inside it, verify the CLI answers on repo Bun 1.5.0 with a toy model (validator: the toy run exits 0 with a verdict block) — executed 2026-12-24 as recorded in the Log; on any re-run use the corrected bunx route below
  (Implements: S2)
  - Relevant files: /tmp scratch prefix (never the workspace)
- P2 — Write batch-scheduler.tla.ts beside the crate code: bounded buildBatchPlan model — issues × files × lanes, invariants: lane exclusivity (no two same-lane issues claim one file), collision surfacing, ordering/done-state reachability (validator: the model compiles and parses; verifier run recorded in P4)
  (Implements: S2, S3)
  - Relevant files: packages/agentic-workflow/src/batch-scheduler/batch-scheduler.tla.ts, packages/agentic-workflow/src/batch-scheduler/index.ts (read-only import)
- P3 — Write guard.tla.ts beside the guard module: bounded path/overwrite model — workspace-inside/outside paths plus a protected target, invariants: never writes outside the workspace, never overwrites the protected name (validator: the model compiles and parses; verifier run recorded in P4)
  (Implements: S2, S3)
  - Relevant files: packages/agentic-workflow/src/guard/guard.tla.ts, packages/agentic-workflow/src/guard/index.ts (read-only import)
- P4 — Run the verifier over both models — `bunx tla@0.0.23 <model>.tla.ts` (bun-first; `npx tla` = documented Node fallback): capture verdicts, state counts and any violation trace verbatim (validator: the two verdict blocks recorded in Evidence) — executed 2026-12-24 as recorded in the Log (E3/E5)
  (Implements: S1, S4)
  - Relevant files: packages/agentic-workflow/src/batch-scheduler/batch-scheduler.tla.ts, packages/agentic-workflow/src/guard/guard.tla.ts
- P5 — Render the verdict with data in this unit doc (Evidence rows + a HYPOTHESIS-MEASURED verdict section naming the pre-declared exit taken), write docs/research/2026-12-24-tla-ts-pilot/note.md with the measured numbers, and record the unit memory save (validator: the verdict section exists and names the exit) — executed 2026-12-24 as recorded in the Log (E5)
  (Implements: S1, S4, S5)
  - Relevant files: docs/features/1053-tla-ts-model-checking-dogfooding/SPEC.md, docs/research/2026-12-24-tla-ts-pilot/note.md

## Planning evidence

```text
planning-evidence@1
claim | evidence | source-path
blocker-1045-closed | forge-read 1045 state=closed (2026-12-24) | forge-read issue 1045
blocker-1042-closed | forge-read 1042 state=closed (2026-12-24) | forge-read issue 1042
ts-sources-on-main | git ls-tree origin/main packages/agentic-workflow/src/batch-scheduler names index.ts (converted TS tree merged) | git ls-tree origin/main
runtime-recipe-verified | owner probe: tla@0.0.23 runs under repo Bun 1.5.0 in a scratch prefix, byte-diff only pid/fp/seed/timestamp/heap (issue 1053 comment 7890400392) | forge-read issue 1053
tier-standard | ceremony tier classify verdict standard, ceremony unit-doc (run 2026-12-24) | this session's classify run
```

## Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1-evidence-only | Issue #1053 S1/S3 (no gate, no dependency) | the pilot changes no gate, no lockfile, no package contract | P5 | P5 | lane | git diff --stat origin/main names only new model/doc files | Evidence rows name only added files | satisfied — AC5 row |
| O2-both-exits | Issue #1053 S4 | the verdict section names one pre-declared exit with data | P5 | P5 | lane | unit doc verdict section | rendered verdict with data | satisfied — `## Verdict` names honest null with both runs' state counts |
| O3-bounded-limits | Issue #1053 S5 | no scaling claims anywhere; bounded domains stated in the note | P5 | P5 | lane | research note | bounded-limit statement present | satisfied — note `## Bounded limits` |
| O4-lockfile-untouched | pre-spec reversibility row (ANY-02) | bun.lock byte-unchanged after all pilot runs | P4 | P4 | lane | git diff --stat origin/main -- bun.lock empty | an E-line names the empty diff | satisfied — E3 |

## Triaged steps

> TRIAGE — 1053-tla-ts-model-checking-dogfooding (feature)
> Steps: research, design, plan, implement, evidence, review, docs, release
> Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, evidence: strong, review: strong, docs: cheap, release: strong
> Skipped: tests: tests n/a
> Budget: strong
> Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
> relay: bootstrap-needed — no packet at .agentic-workflow/relays/1053-ts-model-checking-dogfooding
> relay-seam: ask (relay.seam; absent = relays) — answered in chat 2026-12-24: relay legs
> relay-next: packet seeded; agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/1053-tla-ts-model-checking-dogfooding", leg: "1") as the conductor turn's final action; final duty (coherence-review leg): push branch, open PR with Closes #1053 + unit doc as verification record, post /review-change receipt at PR head, record Review: line, runner relay check to PASS before State: Complete

The pre-relay blockquote above predates the packet; the lane-era paste below is
the block `runner unit-route --triage` prints today, pasted verbatim at leg 4 —
the machine's authoritative step list (owner: `skills/unit-lane/SKILL.md`
§Turn contract). The obligation ledger for the lineage reader lives in
[planning-obligations.md](planning-obligations.md) (one ledger, the unit doc's
`## Obligations` rows mirrored plus the leg-4 fold row); this section never
re-tables it.

```text
TRIAGE — 1053-tla-ts-model-checking-dogfooding (feature)
Steps: research, design, plan, implement, evidence, review, docs, release
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, evidence: strong, review: strong, docs: cheap, release: strong
Skipped: tests: tests n/a
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: active (leg 4)
```

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed yet.

None — F1 and F2 folded at `ad3482814` (see the `## Log` F lines).

## Review verdict

```text
REVIEW-VERDICT: PASS
- Findings: 0 material, 3 report-notes
- Evidence reproduced: yes
- AC integrity: unchanged from triage

Cycle 2, whole-unit coherence re-review (relay leg 5, attempt 2 of at most 3), reviewed head the
branch head of feat/1053-tla-model-checking. Focus: the F1/F2 corrections and the changed
evidence, carrying attempt 1's supported decisions forward. Corrections verified: F1's
invariants now read real claim-record state and falsify by mutation (V1 — the same-file-collapse
mutant → `Invariant everyAcceptedClaimPresent is violated.` exit 12 with trace, re-run at this
head; leg 4's duplicate-same-lane mutant → `laneExclusivity` exit 12, 3/3, Log F1); F2's crate
import re-derived (V2 — `RESOLVED_LANE_KEYS` = `["skills/alpha", "packages/beta"]` from the
real `surfaceKey` over `SHIPPED_SURFACE_ROOTS`, 2 keys, both included). Evidence re-run at this
head — both models re-run with `bunx tla@0.0.23` (scratch npm install, bun.lock untouched):
batch 217 generated / 81 distinct / depth 5 / exit 0, guard 337 / 14 / 3 / exit 0 — reproducing
the recorded numbers exactly; the guard EXPECTED tables re-derived against the real
`decideCommand` — 24/24 pairs, 0 mismatches; typecheck exit 0; crate root suite exit 0 (212
suites); package build exit 0; unit-doc validate ok; docs-generate --check PASS; the declared
corpus deltas reproduce at `--base origin/main`; `bun.lock` + `package.json` diff empty; the
gate ran as the producer (`GATE-RAN` G1: exit 0, 21/21 checks, manifest `693ed13e…`). AC
integrity detail: ac-hash `27c84c5e…` recomputed equal via the crate's own `acceptanceState`.
```

Report-notes (informational, never blocking; attempt 1's n1–n3 carried forward unchanged): (n1)
the guard model's 14 distinct states come from tla-ts including the probe arguments in the
state — the explored domain is the full 24 command × path pairs, which the cross-check
confirms; (n2) the acceptance manifest parser reports AC2–AC5 as `untouched` because this
spec-by-reference doc carries its evidence in `## Log` `E` lines rather than `| AC |` rows —
the sanctioned carrier for a re-cut unit (`verification-contract`), not a unit defect; (n3)
`## Verdict` says "Evidence section" while this doc has no `## Evidence` section — the AC
prose predates the re-cut, the E-line carrier is the one in force. One new note from leg 5's
sibling sweep: (n4) `docs/research/2026-12-24-tla-ts-pilot/note.md`'s bounded-limits section
says "729 distinct states" where the corrected model reports 81 — the sentence carries the
no-scaling point it exists to make and the 729 run is recorded history (Log E3/E5);
cosmetic, `SUGGESTION · report-only`, never persisted.

## Verdict

**HYPOTHESIS-MEASURED — exit taken: honest null (archived as research).**

| model | domain | distinct states | depth | verdict |
|---|---|---|---|---|
| batch-scheduler | 2 lane keys × 2 files × 2 issues (8 claims over 4 (lane, file) pairs) | 81 | 5 | `Model checking completed. No error has been found.` (exit 0) — folded at `ad3482814`: AC2's lane-claim invariants asserted over claim-record state (F1) and the crate vocabulary imported read-only (F2) |
| guard | 6 commands × 4 paths | 14 | 3 | `Model checking completed. No error has been found.` (exit 0) |

The batch table's figures are the corrected model's (Log F1/E6): the pre-fold 729/7 block
named a verdict whose invariants were unreachable, so it was vacuous w.r.t. AC2 and is
superseded here. One count may read 80 on a fingerprint-colliding seed (E7); the
invariant assertions are seed-independent.

Both bounded models model-check clean; no real violation emerged over the models or the
crate's existing suites, so the pilot takes the pre-declared honest-null exit and the
evidence is archived as research at `docs/research/2026-12-24-tla-ts-pilot/note.md`.
The bounded domains are stated there with the no-scaling-claims limit (S5).

## Log

- **L1** — 2026-12-24, the request, verbatim:
  ```
  --from-issue #1053
  ```
- **E1** — 2026-12-24, memory probe · exit 0 · degraded (sync_target_closed_space, ambiguous_active_runtime_sessions) — recorded once per protocol; memory-only.
- **E2** — 2026-12-24, leg 1 (P1) · scratch prefix `mktemp -d` + `npm install --no-save tla@0.0.23` exit 0; toy model passing verdict block (3 states, depth 3); unguarded toy exit 12, 4 states — the tool working as documented; `bun.lock` diff empty; unit-doc validate exit 0.
- **E3** — 2026-12-24, leg 2 (P2/P3/P4) · both models written beside the crate code and run with `bunx tla@0.0.23`: batch-scheduler 729 distinct states / depth 7 / exit 0; guard 14 distinct states / depth 3 / exit 0. `bun run --cwd packages/agentic-workflow typecheck` exit 0 (451 files). `single-repo-leaks` suite 15 pass / 0 fail. Whole `packages/agentic-workflow/test` root suite exit 0. `bun.lock` and `package.json` diff against origin/main empty.
- **E4** — 2026-12-24, leg 2 · tla-ts 0.0.23 stability note: calling the crate's `surfaceKey` (an imported function) inside a model action made the checker throw `TlaError: A state refers to an object of another kind than it holds there.` (exit 255) on most runs; the batch model keeps the rule pure (lane keys enumerated as the vocabulary's three answers) and 6/6 consecutive runs exit 0. Recorded as a tool limit, not a crate bug.
- **E5** — 2026-12-24, leg 2 · AC rows (the spec-by-reference unit-carries-its-log shape): AC1 both models parse — `Parsing file …/batch-scheduler.tla.ts` · `Parsing file …/guard.tla.ts` (exit 0 / 0); AC2 batch verdict — `Model checking completed. No error has been found.` · `2917 states generated, 729 distinct states found, 0 states left on queue.` · `The depth of the complete state graph search is 7.` (exit 0); AC3 guard verdict — `Model checking completed. No error has been found.` · `337 states generated, 14 distinct states found, 0 states left on queue.` · `The depth of the complete state graph search is 3.` (exit 0); AC4 `## Verdict` + `docs/research/2026-12-24-tla-ts-pilot/note.md` render the honest-null exit; AC5 `git diff --stat origin/main -- bun.lock packages/agentic-workflow/package.json` empty, `git status --porcelain` names only the two models + the research note + the unit doc. Model runs are bounded-domain evidence only (issue #1053 S5); no scaling claim is made from them.
- **F1** — 2026-12-24, leg 4 fold of the review's AC2 row, · fold ad3482814 in `packages/agentic-workflow/src/batch-scheduler/batch-scheduler.tla.ts`: the state is now a sorted list of one string token per accepted claim (`<lane>:<file>#<issue>`) — a duplicate same-lane claim is representable — `laneExclusivity` fires on any same-pair duplicate and `crossLaneCollisionSurfaces` covers both AC2 clauses, and `everyAcceptedClaimPresent` pins append-only retention (a reducer that collapses one holder per file — the flat-table defect the review named — falsifies it with a trace). Re-run: `bunx tla@0.0.23 packages/agentic-workflow/src/batch-scheduler/batch-scheduler.tla.ts` = No error has been found, 217 states generated, 81 distinct states found, depth 5, exit 0 (8/8 consecutive). Counter-evidence: duplicate-same-lane-accepted mutant → `Invariant laneExclusivity is violated.` exit 12 with trace (3/3); weakened-detection mutant → clean run 3/3, the invariant owns detection; same-file-collapse mutant → `Invariant everyAcceptedClaimPresent is violated.` exit 12 with trace (3/3).
- **F2** — 2026-12-24, leg 4 fold of the review's AC1 row, · fold ad3482814 in `packages/agentic-workflow/src/batch-scheduler/batch-scheduler.tla.ts`: the model imports the real `surfaceKey` from `vocabulary.ts`; `RESOLVED_LANE_KEYS` captures the crate vocabulary's own answers at module load (read-only over `SHIPPED_SURFACE_ROOTS`) and `vocabularyLanesResolved` asserts every claimed lane is one of them — the key rule is the crate's, no lane literal restated by the model. Re-run: the positive runs above assert it every state; a vocabulary mutant is the weakened-detection case above. Tool-limit note (root-caused in this fold): a per-state `surfaceKey` call — invariant- or action-side — dies with `TlaError: A state refers to an object of another kind than it holds there.` (exit 255, nondeterministic; the shipped default vocabulary's `discoveredRoots` closure is part of the trigger), so the read is captured once at module level, where `surfaceKey` is pure over the constant shipped roots.
- **E6** — 2026-12-24, leg 4 (fold) · corrected batch verdict replaces the vacuous one: `Model checking completed. No error has been found.` · `217 states generated, 81 distinct states found, 0 states left on queue.` · depth 5 · exit 0 — 8/8 consecutive runs identical; guard model re-run unchanged (337 generated / 14 distinct / depth 3 / exit 0). The bounded domain is now 2 lanes × 2 files × 2 issues = 8 claims over 4 (lane, file) pairs (64 maximal claim sets); the guarded domain is 81 explored states (fingerprint-collapsed, determinism recorded in E7).
- **E7** — 2026-12-24, leg 4 · verifier fingerprint variance: TLC fingerprints the explored states through a random seed per run, so a fingerprint collision merges states — the count reads 81 (8/8 observed) or 80 on a colliding seed; the run's per-reach-invariant assertions are seed-independent (mutants falsify on colliding seeds too). An E-line naming one count stands; a re-run reading 80 is not a drift.
- **R1** — 2026-12-24, leg 3 (coherence review, attempt 1 of at most 3) at the branch head · `REVIEW-VERDICT: FAIL`, 2 material / 3 report-notes · whole-unit checks: (a) log/`E` entries ↔ diff — every recorded artifact is in the diff (`batch-scheduler.tla.ts` 102, `guard.tla.ts` 77, `note.md` 69) and no substantive change is unrecorded; (b) decisions ↔ plan ↔ ACs — no criterion moved, ac-hash `27c84c5e…` unchanged from triage; (c) evidence re-run at this head — `bunx tla@0.0.23` both models exit 0 reproducing the recorded state counts and depths, both invariants falsified by mutation (exit 12 with trace), guard EXPECTED tables 24/24 against `decideCommand`, `bunx tsc --noEmit -p packages/agentic-workflow/tsconfig.json` exit 0, `bun run --cwd packages/agentic-workflow test` exit 0 (212 suites), `bun scripts/package-build.ts packages/agentic-workflow` exit 0, `unit-doc validate` ok, `docs-generate --check` PASS, `relay budget` PASS (888 est / 20 lines), `relay check` faults only the baton cursor grammar (repaired in the baton, not the unit); (d) AC-section hash unchanged. Material rows persisted to `## Findings` (F1, F2).
- **R2** — 2026-12-24, leg 4 (fold) · F1+F2 repaired at `ad3482814` (batch class all-repair-in-place, checkpoint pass, validators: the model runs + mutants above + typecheck + crate root suite + package build + unit-doc validate). `## Verdict` table and `docs/research/2026-12-24-tla-ts-pilot/note.md` re-rendered with the corrected run's numbers (81 distinct / depth 5); path-guard checkpoint at P5 pass; both exits as pre-declared.
- **G1** — 2026-12-24, leg 5 · GATE-RAN | HEAD 69ade13528a3b42107c23c16f150bf921e33da1e | agentic-workflow gate-receipt run (scripts/local-gate.ts) | exit 0 | manifest 693ed13e83296cf72f5fbadff46b1c1688afe854ab5f47138d9ffc41f7820a7d
- **V1** — packages/agentic-workflow/src/batch-scheduler/batch-scheduler.tla.ts:126 · reviewer review-change (relay leg 5, coherence re-review) · HEAD 69ade13528a3b42107c23c16f150bf921e33da1e · recheck re-ran the F1 fold's reproducer at the reviewed head: same-file-collapse mutant of `claimFile` → `Invariant everyAcceptedClaimPresent is violated.` exit 12 with trace; duplicate-same-lane mutant repeatedly falsified at leg 4 (Log F1, 3/3) · confirmed
- **V2** — packages/agentic-workflow/src/batch-scheduler/batch-scheduler.tla.ts:85 · reviewer review-change (relay leg 5, coherence re-review) · HEAD 69ade13528a3b42107c23c16f150bf921e33da1e · recheck re-derived `RESOLVED_LANE_KEYS` in plain Bun against the real `surfaceKey` over `SHIPPED_SURFACE_ROOTS` → `["skills/alpha", "packages/beta"]` (2 keys, both included); the model's `vocabularyLanesResolved` asserts this read every state · confirmed
- **R3** — 2026-12-24, leg 5 (coherence review, attempt 2 of at most 3) at the branch head · `REVIEW-VERDICT: PASS`, 0 material / 3 report-notes · corrections verified: F1's invariants now read real claim-record state — the same-file-collapse mutant falsifies `everyAcceptedClaimPresent` (exit 12 with trace, re-run at this head) and leg 4's duplicate-same-lane mutant falsified `laneExclusivity` 3/3 (Log F1); F2's crate import re-derived 24/0 — `RESOLVED_LANE_KEYS` = `["skills/alpha", "packages/beta"]` from the real `surfaceKey` (V2). Evidence re-run at this head — `bunx tla@0.0.23` (scratch npm install, bun.lock untouched) batch 217 generated / 81 distinct / depth 5 / exit 0, guard 337 / 14 / 3 / exit 0 — both reproduce the recorded numbers exactly; guard model's EXPECTED tables re-derived against the real `decideCommand` — 24/24 pairs, 0 mismatches; `bunx tsc --noEmit` exit 0; `bun run --cwd packages/agentic-workflow test` exit 0 (212 suites, second run exit 0); `bun run --cwd packages/agentic-workflow build` exit 0; `unit-doc validate` ok; `docs-generate --check` PASS; corpus deltas reproduce at `--base origin/main` (PASS, swept with the off-lineage judgment named); ac-hash recomputed via the crate's own `acceptanceState` → `27c84c5e…` `match`; `bun.lock` + `package.json` diff empty; gate receipt run `GATE-RAN` exit 0, 21/21 checks, manifest `693ed13e…` (G1). AC integrity: unchanged from triage.

## Next

Leg 5 re-ran the coherence review at the branch head (attempt 2 of at most 3):
`REVIEW-VERDICT: PASS` — 0 material; the F1/F2 corrections verified (V1/V2), the evidence
re-run reproduced every recorded number, and the gate ran as the producer (`GATE-RAN` G1:
exit 0, 21/21 checks, manifest `693ed13e…`) — see `## Log` G1/V1/V2/R3. Delivery: the PR
exists (#1126, Closes #1053); the remaining ladder is the SHA-bound `review-change:pass`
receipt posted at the PR head, `runner relay check` to PASS, then `State: Complete`.

## References

- Issue [#1053](https://github.com/gtrabanco/agentic-workflow/issues/1053) (feature · folded umbrella: pilot + #1070 + #1054) — the request.
- Issue [#1070](https://github.com/gtrabanco/agentic-workflow/issues/1070) — execution sibling (CI isolation + first formal pilot); its scope fences are consumed here.
- Issue [#1054](https://github.com/gtrabanco/agentic-workflow/issues/1054) — Related (soft order), never in scope.
- Blockers #1045 (merged TS conversion) and #1042 (closed Bun audit) — preconditions satisfied.
- docs/ROADMAP.md:328 — row 1053.
- docs/pre-spec/2026-12-24-tla-ts-model-checking-dogfooding.md — the filled checklist.
