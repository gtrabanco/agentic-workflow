# 801-delta-corpus-pins — decisions.md

Append-only. Provenance for every design/plan claim: `sources.md`. Open
questions below follow the `open-questions@1` grammar; owner decisions carry
their authority.

## Provenance-stage answers (tier 0, settled before the ask)

- **D1 — (decision 2026-12-03, unit identity)** — unit is `801-delta-corpus-pins`, bound to roadmap row 801; the branch name `feat/799-…` is cut from the issue number, not the row number. Basis in the unit doc's Known pre-existing issues; scope `unit-only`.
- **D2 — (decision 2026-12-03, pre-spec)** — `questions: none` at the pre-spec layer; the issue's open questions are design-stage. Pre-spec: `docs/pre-spec/2026-12-03-799-declared-delta-corpus-pins.md`. Owner-answered claims read from the issue (INV-008..INV-012 in `sources.md`). Scope `unit-only`.

## Design-stage deltas (settled at tier 0 during the fused pass, before Q-rows)

- **D3 — (decide-for-record 2026-12-03, EVT grammar basis)** — the delta grammar carries the two pinned counters the scanner measures (`findings`, `reviewMarks`) and refuses unknown counter keys (closed vocabulary). Basis: the pin test asserts only these two (`scripts/findings-corpus.test.mjs:476-479`, INV-001); adding unpinned counters to the grammar would re-open the generalization this unit's non-goals refuse. Scope `unit-only`.
- **D4 — (decide-for-record 2026-12-03, verification basis)** — each delta declares its own shas (`before`, `after`); the check verifies it branch-locally by measuring the scanner at both shas (`git archive <sha> docs → buildCorpus`) and refusing when the declared counters cannot be reproduced. The global invariant `base + Σ deltas == measured_now` is checked against the merged tree, which is what catches measured-but-undeclared events on any lineage (concurrency-safe; preserves the exact-equal property as a computed one). Basis: receipts INV-003/INV-005/INV-006. Scope `unit-only`.
- **D6 — (owner decision 2026-12-03, ask-form follow-up closing Q4)** — Execution = **relay legs**; the packet lives in **product state** `.agentic-workflow/relays/801-delta-corpus-pins/` and **the crate is re-scoped to name that product path** (S7): no product surface cites `.pi-web/` (vendor-locking removal, owner's words in S7's quote). pi-web keeps viewing the packet through a local symlink only. Leg models resolve at dispatch time per the unit 798 contract (tier→configured model in the pi-agentic-workflow json). Scope `cross-unit` — the packet-home convention binds every future relay-delivered unit; promoted by this unit to its owner doc `packages/agentic-workflow/README.md` (P4 task carries the promotion, the row cites that doc's path).

## Residual promise

```text
residual-promise@1
surface | consumer | date | owner
.agentic-workflow/corpus-deltas/ | unit:801-delta-corpus-pins | 2026-12-03 | execute-phase P4/P5
```

## Open questions

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
Q1 | 2026-12-03 | open-question | Carrier path and file-naming convention for the per-event delta files (the issue routes this decision to design) | every delta declare/check, the pin-test rewrite and the first data point need the path and name before any file exists | `rg -n "corpus-delta|corpus_deltas" scripts/ docs/` (no prior surface); issue #799 names only `.agentic-workflow/`; the gate registry's sibling conventions read at `scripts/local-gate.mjs:239-260` | A — flat `.agentic-workflow/corpus-deltas/` with `base.json` + `deltas/<YYYYMMDD>-<unit-slug>-<event>-<n>.json`: one sort order, no per-unit dir drift (recommended) · B — `.agentic-workflow/corpus-deltas/<unit-slug>/…`: per-unit isolation, two-level glob, per-unit pruning | A · B · Decide for me · Explain the options | design
Q2 | 2026-12-03 | open-question | Base-compaction cadence: which threshold makes the accumulated chain a deliberate single-unit compaction | the archive-per-delta cost and the delta-dir readability both bind on it; the issue declares only "one ordinary unit, never maintenance" | issue #799 (owner suggestion); the gate's per-push budget read at `scripts/local-gate.mjs` (doc-generated steps are seconds-cheap); INV-013 marks the cost unmeasured until real deltas accumulate | A — absorb when `deltas/` exceeds 24 files or the added gate step exceeds its seconds budget locally (recommended: bounded, mechanical count) · B — absorb per release train (calendar-coupled, drifts) | A · B · Decide for me · Explain the options | design
Q3 | 2026-12-03 | open-question | Does the review mark (`R<n>`) join the same delta event grammar or a sibling class (the issue routes this to design against the scanner's output shape) | the delta grammar's `event` enum and the counter set depend on it; wrong class = every review event misfiled | the scanner emits `reviewMarks` as a plain counter of `R` lines in unit docs' migrated Logs (`packages/agentic-workflow/src/findings-corpus/index.mjs`, parse carriers); no sibling-class precedent exists (`rg reviewMarks scripts/`) | A — same grammar, `event: review`, the counters' `reviewMarks` key carries the marks (recommended: one carrier, one check, the scanner's shape is a count) · B — sibling class/dir (doubles the carrier surface, no counter benefit) | A · B · Decide for me · Explain the options | design
Q4 | 2026-12-03 | open-question | Execution phases: relay legs or inline `/execute-phase` hand-off (the triage addendum preselects `ask` — `relay: bootstrap-needed`, no packet yet) | the executor topology for the implement phases (per the lane's hand-off contract, the ask stops the run) | `runner unit-route --triage` addendum (relay-next: pending no packet); `relay.seam` = `ask` in `.pi/agentic-workflow.jsonc` | A — Relay legs (owner's proposed home: packet stored in `.agentic-workflow/relays/<unit-slug>/` as product state, viewed in pi-web through a symlink; dispatch during pi-web sessions) · B — inline `/execute-phase 801-delta-corpus-pins P<k>` hand-offs in this session | relay legs · inline hand-off · Decide for me · Explain the options | unit-lane
D3 | 2026-12-03 | decision | Q1 | human-owner | ask-form answer 2026-12-03 (this conversation) | Option A — carrier is `.agentic-workflow/corpus-deltas/` with `base.json` + `deltas/<YYYYMMDD>-<unit-slug>-<event>-<n>.json` (flat, one sort order) | Option B (per-unit dirs) discarded — two-level glob and per-unit pruning buy isolation at the cost of a walker the check must keep correct | unit-only
D4 | 2026-12-03 | decision | Q2 | human-owner | ask-form answer 2026-12-03 | Option A — absorb when `deltas/` exceeds 24 files or the gate step exceeds its local seconds budget; compaction always as a deliberate ordinary unit | Option B (per release train) discarded — calendar coupling drifts and does not bound the per-push verification cost | unit-only
D5 | 2026-12-03 | decision | Q3 | human-owner | ask-form answer 2026-12-03 | Option A — review marks join the same delta event grammar (`event: review`, the `reviewMarks` counter key); one carrier, one check | Option B (sibling class/dir) discarded — the scanner's shape is a count; a second surface has no measured benefit | unit-only
```

## Review dispositions (leg 2, owner-confirmed 2026-12-03)

- **F3 — the frozen packet-home assertion (owner decision: restate).** The frozen
  regex carried two alternatives; the second (`\.pi-web["'`]`) matched a bare
  directory *name* as well as a path *use*, so it flagged
  `SKIP_DIRS = new Set([..., ".pi-web", ...])` in `gate-receipt/index.mjs` — a
  directory the walker must skip, never a packet home. The implementation commit
  `8e9353605` dropped that alternative, which is IR3's forbidden repair shape.
  The owner's answer is **not** an approval of a weaker test: the assertion is
  restated against a product predicate — the crate's own `RELAY_ROOT` and
  `packetPathOf` default decide "this is the packet path", and a behaviour
  fixture (a tree holding both directories, walked) decides "the sweep skips
  both" — so nothing depends on how a string is spelled. Scope `unit-only`.
- **Rejected: approving the narrowing.** The detector would stay unable to tell a
  path use from a directory name, and the next legitimate mention would need a
  second exception.
- **Rejected: bending the product to satisfy the old regex.** Coupling
  `gate-receipt/index.mjs` to the spelling in `pi-web.mjs` buys nothing a
  behaviour test does not.
- **Worktree decision (owner, 2026-12-03).** The legs keep running in
  `feat/799-declared-delta-corpus-pins` even though this session's `spawnSync`
  disagrees with the shell about `git merge-base --is-ancestor`. Consequence
  recorded in the baton: a suite result here is a hint, and the shell is the
  authority for any ancestry question.

## Path-protection records

Post-freeze records for the paths `## Path protection` froze (the shape unit 798 established). A row lands beside the change it authorizes; an edit to a frozen assertion is `approval`, never `justification`.

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
approval | packages/agentic-workflow/test/relay-packet-home.test.mjs | P7 | 2026-12-03 | human-owner | Owner decision 2026-12-03 (§ Review dispositions, F3): the frozen cite assertion matched a bare directory name as well as a path use, so it flagged `SKIP_DIRS = new Set([..., ".pi-web", ...])` — a directory the walker must skip, never a packet home. The narrowing in `8e9353605` is undone and the assertion is restated, stronger: the skip set is proven by walking a two-tree fixture through `buildManifest` (neither `.pi-web/**` nor `.agentic-workflow/**` is signed, a real carrier is), and the cite sweep reads only string literals that are host packet paths. Reintroducing the defect (`.pi-web/relays` back in `Packet.mjs`) fails two assertions, verified.
justification | scripts/corpus-delta-check.test.mjs | P2 | 2026-12-03 | execute-phase | F11 self-correction: the assertion read `/declared 3/` and `/measured 1/`, but its own verbatim expected message — line 226, `the counter "findings" declares 3 … the scanner measures 1 …` — uses the verbs `declares`/`measures`. The code was not bent to the test: the prose expectation stands and the regex is corrected to the words it already quotes (6 characters of the pattern, 0 cases touched)
justification | scripts/corpus-delta-check.test.mjs | P2 | 2026-12-04 | fold-findings | the fold event's signed counts: three new cases added (`a fold's signed counts sum into the expectation`, `the fold event's counters are signed`, `the base's own counts stay non-negative`); red observed at `47a69d95d` for the right reason (`the field "counts".findings is not a non-negative integer`), green at `c75f4afd5`. No existing assertion touched; the base's non-negative rule keeps its own case and message.
justification | packages/agentic-workflow/test/relay-packet-home.test.mjs | P7 | 2026-12-04 | fold-findings | F10's repair: the sweep predicate extracted as `hostPathOffenders` and one new case naming the three citation shapes; red observed at `f64319f9b` (1 fail — the shapes case), the predicate fixed green at `38b8ab11b` (per-line host-root + relays-segment rule). No existing assertion weakened; the shipped tree still cites none.
