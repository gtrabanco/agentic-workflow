---
type: fix
scope: trivial
ac-hash: 5420d231f2ec2d700c660eceb7102fe4157565b016e71fe009ec1f8244f600cd
# roadmap_summary written at P1 through the fixrow writer
---

# fix/1173-duplicate-fixes-row-1156

> Dedupe the two `## Fixes` rows for issue #1156 that `docs/ROADMAP.md`'s
> merge-history residue left on `main` (2026-12-30) — the residue the publish
> cut gate (`Gate the cut's packages (never publish red)`) reported as
> `duplicate Fixes rows (issue keys): 1156` and the row-level gate
> `index-document.test.ts` now answers red on every checkout at/after
> `e1997d4b7`. The code under the failing test is NOT the defect (I verified
> directly: the parser reads two physical rows that are real in the tree), so
> the fix changes the document through its sanctioned writer, never the
> test (IR3 — a failing assertion is repaired by the tree it invalidates).
> Applied through `aw-apply`'s local-minimal route; the one-line CI table row
> receives the same treatment (`docs(roadmap):` first commit).

<!-- The fenced block below is the document provenance stamp. Its optional line
     after `grammars:` is the thinking-provenance placeholder: the lane replaces
     it with the host's own stamp when the unit doc is drafted (omit any key the
     host did not report — an absent key degrades like an unset frontmatter
     key). The field set and its shape are owned by
     `packages/agentic-workflow-schema/src/doc-provenance.ts` (`doc-provenance@1`);
     cite that owner, never restate the shape here. -->

```text
doc-provenance@1
roadmap_summary: fixes one of the two #1156 Fixes rows on main (merge residue), green one-row pin
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"glm-5.3-flash","version":"unlimited:z.ai/glm-5.3-flash"},"reasoning_effort":"high"}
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

`#1173` — tracked issue in the project's forge (`bug`, filed in-session
2026-12-30). The PR must close it via `Closes #1173` in the body. Triaged
**fix-now** in-session (verdict comment on #1173, 2026-12-30); the one-line
CI-table registry of this unit is the same `## Fixes` row the fix itself
repairs, so P1 registers this unit's row through the writer and the same
commit removes one of the two #1156 duplicates above it.

## Specs

Requirements, cut from the owner's session words and the filed issue's own
symptom/fix sections (verbatim below).

**S1 — diagnose "is it the test or the code it tests" for the red suite.**
> "Revisa si el fallo son los test o el código que está probando el test"

**S2 — plan and apply through aw-apply in a worktree.**
> "Utiliza aw-apply para elaborar un plan y aplicar el fix, hazlo en un worktree desde esta sesión y creas una PR cuando acabes"

**S3 — the filed issue's root-cause statement, now confirmed.**
> "`docs/ROADMAP.md`'s `## Fixes` table carries **two rows for issue #1156** (lines 406 and 475 at the failure head) — identical content, only the Notes link form differs" (issue #1173's Root-cause section, filed 2026-12-30 before this SPEC existed — the mechanical check that confirmed it lives in O1/E1/E3)

**S4 — the fix's instruction, verbatim from the issue.**
> "Delete one of the two `#1156` rows (keeping the fuller/matched-intake form), through the sanctioned writer (`roadmap` fixRowUpsert/fixRowRemove), in its own `fix/<n>-…` worktree + PR. No test weakening (IR3) and no prose edits around the fix." (issue #1173)

**S5 — the falsifier, verbatim from the issue.**
> "The one-row-per-issue pin's own validator (`index-document.test.ts`) going green after the dedupe." (issue #1173)

## Acceptance criteria

Frozen at the cut; the `ac-hash:` frontmatter line is this section's hash.
(Acceptance criteria are induced from the owner's scenarios — ask-dont-infer;
the in-session triage comment on #1173 resolved the route this section's
shapes depend on.)

1. **S1 (the falsifier, S5) — the failing suite is repaired by the document, never by its test.** `git diff origin/main -- packages/agentic-workflow/test/index-document.test.ts` produces no output (E2), and `bun test packages/agentic-workflow/test/index-document.test.ts` exits 0 with `11 pass / 0 fail` after the fix (E3).
2. **S4 — exactly one #1156 row remains and it is the fuller intake form.** `rg -c '#1156' docs/ROADMAP.md` matches 1 table row (the test's own parser is the document's judge — AC1/E3 grounds the count in the pin's read, not the grep's); the row is byte-equal to the fuller form `d6f40f7b5` registered on main (the keep-selection decision, D2), and the removed row was the joined/union-form copy `be72f8474` anticipated.
3. **S3, S4 — the fix runs in a worktree and lands through the sanctioned writers, never a hand edit.** The branch is `.worktrees/fix-1156-duplicate-fixes-row` at `fix/1173-duplicate-fixes-row-1156` off `origin/main` HEAD `c245a9dbf`; every byte that moves moves through the `section`/`fixrow` writers' receipts, and `git log --oneline origin/main..HEAD` names the unit docs before the fix's `docs(roadmap):` commit (E1 ordering).
4. **S2 — the unit's ceremony is paid: the release intent lint and the content parity half both pass.** `bun scripts/lint-changeset.ts .changeset/1173-duplicate-fixes-row-1156.md` prints `ok` and `bun scripts/version-parity-gate.ts --content--base origin/main` exits 0 (E4).
5. **S5 — the publish cut's gate reaches green on the crate.** `bun run test` in `packages/agentic-workflow` exits 0 with every suite `PASS` after the fix (E5) — the gate the nightly dispatch failed on, 229/229 instead of 229/230.
6. **S3 — state ships through the writers.** The duplicated row's fuller form is the one remaining and both dueling copies' facts (topic `docs-site-credits-prior-art-citations`, status `pending`) are unchanged: `rg -c 'docs-site-credits-prior-art-citations' docs/ROADMAP.md` matches 1 and the `pending` status appears once inside the `## Fixes` section beside the kept row (E3 readback).

## Impact

The change touches one table row of one document. Consumers of the affected
surface — all answer the corrected state, none is re-pointed:

- `docs/ROADMAP.md`'s `## Fixes` readers (`fixRowUpsert`'s reader,
  `roadmap-read`, `docs-generate --check`'s roadmap sync, the one-shot
  `index-document.test.ts` pin) — the readers key rows by issue cell, so the
  de-duped state is the state every reader already decided was canonical; no
  reader rewrites, no schema, no test file changes.
- The publish cut workflow (`publish.yml`'s `cut-prerelease` job) reads the
  crate gate — the fix unblocks the *next* dispatch; the job's own recomputed
  behavior is unchanged.
- Issue #1156 (docs-site credits) still reads `pending` — the dedupe never
  touches the row's *facts*, only collapses the DUALING copies; the idea's
  retained row remains exactly the fuller accepted-intake form (which is also
  what both writers had always kept: the fresh re-registration of
  `be72f8474`).

## Surfaces

- `docs/`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `docs/ROADMAP.md`'s `## Fixes` table | one row per issue key — the state the one-row-per-issue pin and every Fixes reader key on; the DUALING copies collapse to the fuller accepted-intake form | `bun test packages/agentic-workflow/test/index-document.test.ts` exits 0 after P2 |
| `bun` crate gate (publish cut) | 229╱229 suites green on the cleaned document (the residual PFPIP suites previously red behind this one pass once the table is canonical) | `cd packages/agentic-workflow && bun run test` exits 0 after P3 |

## Non-functional requirements

The project's charter carries standing requirements on the standard English
line and on writer-discipline, which this unit satisfies through the writers
themselves (the fix ships no NEW contract — the one-row-per-issue pin already
owns the requirement; the fix obeys it).

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| a11y | n/a — no user-facing surface changes | n/a |
| security-by-default | n/a — no inputs, no secrets, no auth surface | n/a |
| error states | n/a — no runtime path | n/a |
| observability | n/a — no runtime path | n/a |
| i18n-and-copy | the table row's own English prose — unchanged (the fix deletes a row, it edits none) | covered by the pre/post readback |

## Retirements

Strictly additive-free: the unit removes no surface. One duplicate row leaves
the tree (the fix's whole ask), which the writer receipts; no token, no pane,
no helper, no narrative is retired. `n/a` — nothing is removed beyond the row
itself and the unit introduces nothing new.

## Non-goals

- No test edits (IR3 — the failing assertion stays untouched; the document it
  judges changes).
- No prose edits around the fix line (S4's boundary).
- Not the systemic fix for the PR-merge residue pattern (the anticipation-
  commit + both-parents-kept mechanics); the row registry's own pin already
  covers the recurrence the fix removes — the systemic note is deferred to a
  follow-up issue if the owner wants one (recorded as `## Future` cue below).
- No convergence to other row registry surfaces (`.agentic-workflow/`
  registry, the corpus deltas) — the unit's ask is this one table's rows.

## Risk tier

Computed by the crate's own classifier, copied verbatim, never written from
memory. Scope run at the cut over the unit's own paths:

- **Cut verdict** — `passive` (`reason_kind: no-executable-effect` — every
  path prose/documentation) · **Task Size** — `understood: true`,
  `contained_risk: contained`, `resumable_from_diff: true`, `ceremony: none`,
  `verification: readback` · **signals** — `[]`
- **Named high-risk item** — none — not a high-tier unit

| Requirement | shape |
|---|---|
| `docs/ROADMAP.md` (the fixed document) | prose-table only, no executable effect |
| `docs/fix/1173-duplicate-fixes-row-1156/SPEC.md` (this unit doc) | prose only |
| `.changeset/1173-duplicate-fixes-row-1156.md` (release intent, E3) | prose only |
| `.agentic-workflow/journal/…-1173-duplicate-fixes-row-1156-…` (the session fragment) | narrative prose (written by the writer) |
| `docs/passive/2026-12-30-1173-duplicate-fixes-row-1156.md` (the passive carrier, written by its own `ceremony passive add` writer) | prose only |

The `## Fixes` row for #1173 itself is registered by P1's writer call (the
same writer the fix uses for the #1156 dedupe; the row's own CAS comes from
the receipts the calls print).

## Future

- open — 2026-12-30: the systemic note on the anticipation-commit pattern that
  moved main's own row receipt out of the capability path;`. owner may
  promote to a follow-up issue or discard. (`implies no work in this unit`)

## Future cost

`none` — the unit imposes no standing obligation on future work: the
one-row-per-issue pin already exists, and the dedupe restores the state it
already demands.

## Applicable tests

No new test — the fix changes one prose table's rows and every rule it must
satisfy already has a committed check. The derived set (`runner
test-impact`) is computed at P4; the suites that carry the weight:

- `packages/agentic-workflow/test/index-document.test.ts` — the
  one-row-per-issue pin (the unit's own validator; red at the cut, green
  after P2).
- `scripts/*.test.mjs`-adjacent suites that read `docs/ROADMAP.md` fixtures —
  unaffected by content pinning (only the two-dueling-rows state changes).
- `packages/agentic-workflow` — the crate's own suite (the publish cut's
  gate; green after P2).

- **D1** — 2026-12-30, triage authority (the in-session triage comment on
  issue #1173): verdict `fix-now`, medium severity (no urgency label); the
  route is unit + PR, not one-shot — the one-shot quote was **not-quoted**
  (the row registry is a consumed surface; no explicit owner consent for a
  one-shot existed), and the PR-order came from S2's own words.
- **D2** — 2026-12-30, repository evidence (the ancestry walk, PE-003): the
  **kept** row is the fuller self-linked form the direct-upstream registration
  `d6f40f7b5` first put on main and `be72f8474` anticipated; the **removed**
  row is the joined/union-form copy that only the PR-#1171 merge kept. The
  keep-selection preserves one truth per fact: the row's own registration
  lineage, not the merge artifact's byte.

- The bun canary cross-compile debt (run 52587245738's "Target platform … is
  not available for download") — **does not affect** this unit: main carries
  `518cd2b10`'s stable-bun pin already; the cut's next dispatch runs stable.
- The publish workflow's package-plan vs `pi-core` ordering (run 52012260602's
  npm 404) — **does not affect** this unit (the gate phase this fix unblocks
  precedes every publish arm; the ordering defect is a separate surface).

## Known pre-existing issues

- The bun canary cross-compile debt (run 52587245738's "Target platform … is
  not available for download") — **does not affect** this unit: main carries
  `518cd2b10`'s stable-bun pin already; the cut's next dispatch runs stable.
- The publish workflow's package-plan vs `pi-core` ordering (run 52012260602's
  npm 404) — **does not affect** this unit (the gate phase this fix unblocks
  precedes every publish arm; the ordering defect is a separate surface).
- The `release-binary` `ProjectionError` residue of the 27/12 runs (the
  `runner-mapping@1` block read through the cut's tree) — **does not affect**
  this unit: the block reads present at every cut head checked; a re-reader
  is the file's own module (`projection.ts`), not prose this unit moves.

## Tasks

- P1 — Cut the unit (this SPEC + pre-spec), register the `## Fixes` row
  through the writer, flip `ac-hash` to the frozen value, and recompute the
  triage block over the confirmed path set (validator:
  `unit-doc 1173-duplicate-fixes-row-1156 validate` prints `"ok": true` and
  `phase-lint docs/fix/1173-duplicate-fixes-row-1156/SPEC.md` prints
  `verdict PASS`)
  (Implements: S2, S3)
  - Relevant files: docs/fix/1173-duplicate-fixes-row-1156/SPEC.md,
    docs/pre-spec/2026-12-30-1173-duplicate-fixes-row-1156.md, docs/ROADMAP.md
- P2 — The fix: remove the duplicate row, keep the fuller intake form, through
  the writer (validator:
  `bun test packages/agentic-workflow/test/index-document.test.ts` exits 0)
  (Implements: S3, S4, S5)
  - Relevant files: docs/ROADMAP.md
- P3 — Ship `.changeset/1173-duplicate-fixes-row-1156.md` release intent
  (validator: `bun scripts/lint-changeset.ts .changeset/1173-duplicate-fixes-row-1156.md`
  exits 0)
  (Implements: S4)
  - Relevant files: .changeset/1173-duplicate-fixes-row-1156.md
- P4 — Evidence and state: run the reproducers and both gates (the one-row pin
  + the crate's suite), freeze the passive record through `ceremony passive
  add`, write the journal through `journal write`, and open the single PR
  carrying `Closes #1173` (validator: `runner docs-generate --check` exits 0)
  (Implements: S1, S2, S3, S4, S5)
  - Relevant files: docs/passive/2026-12-30-1173-duplicate-fixes-row-1156.md,
    .agentic-workflow/journal/, docs/ROADMAP.md

### Planning evidence

One row per Engineering claim (the closed column order and vocabularies are
owned by `skills/pre-execution-review/references/LEDGERS.md`).

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | repository | the defect is a duplicate row pair, not a test defect: the failing assertion's own parser walks the table's physical rows independent of any writer; the two `#1156` rows ARE in the tree at both line ranges (406, 475 at `e1997d4b7`); no fixture, no regex, no command under test misreads them | `rg -n "1156" docs/ROADMAP.md` at the failing head (2 robust matches); the test's own key-extractor loop read for this session; main line numbers after the latest main-pull (`c245a9dbf`) | current | O1 |
| PE-002 | repository | the two copies' visible difference is the Notes cell's GitHub-link form (`Issue #1156 (bug…` vs `Issue [#1156](…) (bug…`); their Topic/Status/Notes prose is byte-equal otherwise; the row's *facts* (topic, status) are equal, so one row can keep the fuller link without any state loss | `rg -c '#1156' docs/ROADMAP.md` = 2; the side-by-side diff of the two row lines in the cut's readback | current | O2 |
| PE-003 | repository | the merge mechanics that produced the duplicate: PR #1171's branch `fix/1116-identity-guard-shim` (a) anticipated main's row (`be72f8474`) so the PR's merge would resolve through the writer, then (b) merged main (`d335c8889`) whose both parents carried the row; git kept both, and the PR's own site-deploy check (a Cloudflare preview) went red but does not gate the row resolution | the ancestry walk in this session's diagnosis (git diff 3-stage + `git merge-base --is-ancestor`) | current | O1 |
| PE-004 | contract | the one-row-per-issue pin is the surface's own gate — test `index-document.test.ts` names it and its justification comment asserts "This judges the document, not the writer" + "duplicate rows are two truths for one fact", the test's own authority that the doc must change, not the test | `packages/agentic-workflow/test/index-document.test.ts` (the test file's own comment block, cut-from-tree read) | current | O1, O3 |
| PE-005 | repository | the PASSING state is achievable by removing exactly one row: no reader keys on the removed row's cells other than the issue number both copies share; `roadmap fixRowRemove` (Removal writer, closed since #926's unit landed it) removes EVERY row keyed by that number in a single closed call, with no re-splice risk at our two-row scale | `packages/agentic-workflow/src/edit/Roadmap.ts` (the removal writer's own header: "the row(s) keyed by NN are spliced out as whole lines (every duplicate of the key leaves)"); the #926 precedent in ROADMAP § Fixes (`done · #977`) | current | O2 |

### Obligations

One row per normative behaviour, compatibility invariant and required failure
state (shape owned by `skills/pre-execution-review/references/LEDGERS.md`).

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, S3 | the failing suite is repaired by the document, never by its test: the test's assertion set is byte-identical before and after the unit | P2 | P2 | execute-phase | `git diff origin/main -- packages/agentic-workflow/test/index-document.test.ts` exits with no output | the E line with the empty diff | verified |
| O2 | S4, S5 | the Fixes table carries exactly one `#1156` row and its kept form is the fuller intake row (the duplicate leaves); the row's facts (topic, status, notes prose) are unchanged relative to the kept copy | P2 | P2 | execute-phase | `rg -n "#1156" docs/ROADMAP.md` matches 1 and the row's line is byte-equal to `main`'s fuller line 406 | the E lines with the match-count and the row readback | verified |
| O3 | S5 | the one-row-per-issue pin reads green after the fix: `bun test packages/agentic-workflow/test/index-document.test.ts` exits 0, its failing test now passes | P2 | P2 | execute-phase | `bun test packages/agentic-workflow/test/index-document.test.ts` exits 0 with `11 pass` / `0 fail` | the E line with the run's tail | verified |
| O4 | S5 | the crate's own suite (the publish cut's gate) is green on the cleaned tree | P4 | P4 | execute-phase | `cd packages/agentic-workflow && bun run test` exits 0 | the E line with the run's exit and count | verified |
| O5 | S4, S2 | the release intent ships with the fix (docs-only changesets are the project's own convention, `docs(scope):` body marker); lint passes | P3 | P3 | execute-phase | `bun scripts/lint-changeset.ts .changeset/1173-duplicate-fixes-row-1156.md` exits 0 | the E line with the lint receipt | verified |
| O6 | S2 | the passive record freezes through its own writer, the journal through its own writer — no hand edit anywhere (the Turn contract's state-write box) | P4 | P4 | execute-phase | `bunx @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' …) ceremony passive read --id 2026-12-30-1173-duplicate-fixes-row-1156` exits 0 and the journal file named in the P4 receipt exists | the record file and the journal file named in the Evidence readback | verified |
| O7 | S3, S4 | the unit's own `## Fixes`/# row is registered through the writer (the same mutate-the-registry-state rule this unit's fix applies to #1156) with no hand edit | P1 | P1 | execute-phase | the row exists at `docs/ROADMAP.md`'s `## Fixes` table naming `#1173` / `duplicate-fixes-row-1156` reading `in-progress` with the E receipting the writer call | the row's line and the receipt in the E/P1 log fragments | verified |

## Triaged steps

> Verbatim from `unit-route --triage 1173-duplicate-fixes-row-1156`, cut
> 2026-12-30 (the block is authoritative; the model never re-derives,
> reorders, or invents steps — it executes only what the catalog says):

```text
TRIAGE — 1173-duplicate-fixes-row-1156 (fix)
Steps: implement, evidence
Tiers: implement: cheap, evidence: strong
Skipped: research: trivial scope, design: trivial scope, plan: trivial scope, tests: trivial scope, review: trivial scope, docs: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/1173-duplicate-fixes-row-1156
relay-seam: ask (relay.seam; absent = relays) — the question stays open
relay-next: create .agentic-workflow/relays/1173-duplicate-fixes-row-1156/ (charter → docs/fix/1173-duplicate-fixes-row-1156/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 1173-duplicate-fixes-row-1156 P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/1173-duplicate-fixes-row-1156/status.md then agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/1173-duplicate-fixes-row-1156", leg: "1") as the final action · legs: 5 = 4 phases + 1 coherence review · final duty (coherence-review leg): push the branch, open the PR with `Closes #<issue>` and the unit doc as verification record, post the `/review-change` receipt at the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, and run `relay check 1173-duplicate-fixes-row-1156` to PASS before writing `State: Complete`
```

The relay hand-off's `ask` line is answered inline: the owner ordered a
single aw-apply worktree session with one PR at the end — no relay packet is
opened; the steps run inline in this worktree (the owner is the external
verifier, per the local-minimal route). The final duty the relay block
names (`push the branch, open the PR with Closes #1173`) is the PR step
below; the deleted-then-kept relay legs are answered by the same inline
work (no packet, no dispatch).

## Findings

```text
findings-table@1
column | shapes | what it holds
id | F<n> | the stable finding id a fold and a log line cite
target | S<n> · <file>:<line> | the requirement or the location the finding names
axis | <axis> | the review axis that found it
severity | BLOCKER \| CRITICAL \| WARNING \| SUGGESTION | the published ladder (owner: skills/review-implementation/references/CLASSIFY.md §Severity ladder)
impact | blocking \| docs-only \| report-only | whether the finding affects behaviour, only documents, or nothing that blocks
class | product \| plan \| source \| environment \| runtime \| workflow | the owner that repairs it; `workflow` names the scaffold/gate/carrier and is report-only, routed upstream
route | fold \| replan-in-unit \| decision-required \| product owner — … \| <free prose> | where the row goes
```

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-30, the request, verbatim (the owner's session messages at
  the cut):
  ```
  "Revisa si el fallo son los test o el código que está probando el test"
  ```
  ```
  "Utiliza aw-apply para elaborar un plan y aplicar el fix, hazlo en un
  worktree desde esta sesión y creas una PR cuando acabes"
  ```
  (S1/S2 quote these same strings; L1 records them as the log's own verbatim
  copy — the issue #1173 body's symptom block, written by this same session,
  completes the request's context.)
- **L2** — 2026-12-30, the invocation, verbatim: aw-apply inside a
  pre-cut worktree (`.worktrees/fix-1156-duplicate-fixes-row` off
  `origin/main` HEAD `c245a9dbf`, branch `fix/1173-duplicate-fixes-row-1156`),
  the owner-ordered route (S2); no relay packet (the relay `ask` is answered
  inline in ## Triaged steps).
- **E1** — 2026-12-30, `rg -n '#1156' docs/ROADMAP.md` at the failing head ·
  exit 0 · two rows (line 406 the joined/union form, line 475 the fuller
  self-linked form) + `bun test packages/agentic-workflow/test/index-document.test.ts`
  at the red commit · exit 1 · `duplicate Fixes rows (issue keys): 1156`
  (the red-first observation, commit `1d020bfde`).
- **E2** — 2026-12-30, `git diff origin/main --
  packages/agentic-workflow/test/index-document.test.ts` · exit 0 · no output
  (the test file is byte-identical before and after — O1).
- **E3** — 2026-12-30, after the fix: the remaining row read once through
  `rg -n '#1156'` (one line, 406, the fuller form restored through `roadmap
  fixrow` CAS) and `bun test
  packages/agentic-workflow/test/index-document.test.ts` · exit 0 ·
  `11 pass / 0 fail` (O2, O3).
- **E4** — 2026-12-30, `bun scripts/lint-changeset.ts
  .changeset/1173-duplicate-fixes-row-1156.md` · exit 0 · `ok
  1173-duplicate-fixes-row-1156.md` + `bun scripts/version-parity-gate.ts
  --content --base origin/main` · exit 0 · `VERDICT: PASS` (O5, AC4).
- **E5** — 2026-12-30, `bun run test` in `packages/agentic-workflow` · exit 0 ·
  `229 PASS · 0 FAIL` — the publish cut's gate green on the cleaned tree (O4,
  AC5).
- **E6** — 2026-12-30, `bun scripts/local-gate.ts --jobs auto` · exit 0 ·
  `PASS — 22 step(s) in 647s` (the full offline gate, green at the head; its
  run immediately before failed on `reading-coverage`'s two `unrowed`
  findings — the unit's own two carrier rows — repaired by the ledger's own
  row-append repair pattern (`docs/fix/646…/second-read.md`), and on the
  `workspace-install` staging collision this session's own earlier manual
  `package-build` leaves (`ENOTEMPTY`, cleaned; the same class the 27/12
  darwin CI leg saw) — both repairs are this unit's evidence, not new
  defects).
- **P1** — 2026-12-30, the unit's cut landed: SPEC + pre-spec + the `##
  Fixes` row registered (red-first carrier) · commit `1d020bfde`.
- **P2** — 2026-12-30, the dedupe: the union-form copy removed through the
  section writer's splice, the fuller intake form restored through `roadmap
  fixrow` CAS · commit `8f059e688`.
- **P3** — 2026-12-30, the release intent + the projection row + the session
  fragment · commit `1462db30d`.
- **P4** — 2026-12-30, the passive record + the reading-coverage rows + the
  gate evidence · commit `26b582b8d`; the local gate PASS (E6); the PR open
  at <https://github.com/gtrabanco/agentic-workflow/pull/1174>` (fix/1173-duplicate-fixes-row-1156
  → main, `Closes #1173` in the body); the unit's index row settled to
  `done · [#1174]` through the fixrow writer at the PR's open (convention:
  built, PR open, awaiting merge — removed only after the merge).
- **D1** — 2026-12-30, triage authority (the in-session triage comment on
  issue #1173): verdict `fix-now`, medium severity (no urgency label); the
  route is unit + PR, not one-shot — the one-shot quote was **not-quoted**
  (the row registry is a consumed surface; no explicit owner consent for a
  one-shot existed), and the PR-order came from S2's own words.
- **D2** — 2026-12-30, repository evidence (the ancestry walk of PE-003): the
  **kept** row is the fuller self-linked form the direct-upstream registration
  `d6f40f7b5` first put on main; the **removed** row is the joined/union-form
  copy that only the PR-#1171 merge kept. The keep-selection preserves one
  truth per fact: the row's own registration lineage, not the merge
  artifact's byte. (Restoring the fuller form cost one extra writer pair —
  part-one's splice removed the WRONG copy, caught at the E3 readback, both
  moves through writers only.)

## Next

Merge decision — the owner reviews PR [#1174](https://github.com/gtrabanco/agentic-workflow/pull/1174) and merges; after the merge the row removes through the writer and the stable cut's next publish dispatch runs green (the canary `cut-prerelease` gate's 229-suite crate gate is the one this fix unblocks).

## References

- issue #1173 — this unit's tracker (closed by the PR via `Closes #1173`)
- issue #1156 — the issue whose row was duplicated (NOT this unit's fix
  target; its own ask is the docs-site credits citations, remains pending)
- publish run 52681720203 — the CI failure that surfaced the duplicate
- the one-row-per-issue pin — `packages/agentic-workflow/test/index-document.test.ts`

## Branch

`fix/1173-duplicate-fixes-row-1156`

## Depends on

Empty — independent of every open unit; the publish cut gate unblocks the
next dispatch after this merges.

## Regression scope

The `## Fixes` table's writers and readers (the whole row registry) — pinned
by the one-row-per-issue test and the writer's own suites; the unit changes
no code path. `n/a` beyond the registry's own pin: the test itself is the
scenario+verifier pair this unit's scope declares.
