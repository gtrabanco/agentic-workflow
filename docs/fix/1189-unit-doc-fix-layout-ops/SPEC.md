---
type: fix
scope: small
ac-hash: c3ee7a38c39f0ca02bd683210f41abffffff332300ad626fc50fccc440349d91
---

# fix/1189-unit-doc-fix-layout-ops

> `unit-doc`'s write arms address features-layout docs only: the op arm computes
> the target as `join(rootDir, "docs", "features", slug, "SPEC.md")`
> unconditionally, so a fix unit's SPEC (`docs/fix/<slug>/SPEC.md`) refuses
> every write with ENOENT while the reader half (`validate`, `section-hash`,
> `provenance`) resolves both layouts through `resolveUnitDoc`. This unit
> routes the write arms through one resolver that carries both homes, and the
> write refusal carries the #1187 exit contract, per the issue's Expected
> section. The reader half and the ceremony family's own `resolveUnit` are
> untouched.

<!-- The fenced block below is the document provenance stamp. Its optional line
     after `grammars:` is the thinking-provenance placeholder: the lane replaces
     it with the host's own stamp when the unit doc is drafted (omit any key the
     host did not report — an absent key degrades like an unset frontmatter
     key). The field set and its shape are owned by
     `packages/agentic-workflow-schema/src/doc-provenance.ts` (`doc-provenance@1`);
     cite that owner, never restate the shape here. -->

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"z.ai/glm-5.3-flash","version":"unlimited:z.ai/glm-5.3-flash"},"reasoning_effort":"maximum"}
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
adjudications.md | kept
```

## Issue

`#1189` — tracked issue in the project's forge (`bug`, label `bug`, opened by
the owner 2026-12-31 against
`@gtrabanco/agentic-workflow@5.1.0-canary.20261230.1`; reproduced this session
on that pin and on 5.0.3 working-copy sources — same class, E1/E2). The PR
must close it via `Closes #1189` in the body.

## Specs

Requirements, each numbered `S#` and quoting the requester's own words verbatim
between the quote markers. Cut one requirement per distinct ask, in the order
the issue states them.

**S1 — one resolver, both layouts: the write ops resolve through the reader's
candidate list.**
> "The write ops resolve the unit doc through the same `resolveUnitDoc`
> candidate list the reader uses (features first, fix as fallback), or unit-doc
> grows an explicit layout flag. One resolver, both layouts."

**S2 — a write refusal exits nonzero (#1187's exit contract carries over).**
> "A write refusal exits nonzero (per #1187's exit contract)."

## Acceptance criteria

Frozen at plan; the `ac-hash:` frontmatter line is this section's hash. Each
AC is induced from the issue's own Expected/Reproduction sections
(ask-don't-infer).

1. **S1 — a fix-layout unit is writable (the issue's face).** In a workspace
   whose fix unit lives at `docs/fix/<slug>/SPEC.md`, `unit-doc <slug>
   setSection "Next" <body>` writes the section, prints
   `Schema: unit-doc-section@1 · Receipt: pass` with exit 0, and the file's
   bytes change; the same holds for `evidence` and `progress` — the doc the
   writer addressed is the one `unit-doc <slug> validate` already resolved
   (`{"ok": true}` before the write, unchanged after).
2. **S1 — no features-home ambush.** The same invocation in a workspace whose
   unit doc lives in both homes does not address the one the slug number is
   not: the chosen target is deterministic (features first), and the receipt's
   `path` field names the resolved file — a caller can see which home was
   addressed without re-deriving it.
3. **S1 — `create` refuses a fix-tree-only slug no more.** In a workspace with
   `docs/fix/<slug>/` but no `docs/features/<slug>/`, `unit-doc <slug>
   setSection/evidence/progress` no longer answers
   `Directory does not exist: …/docs/features/<slug>` from the features-home
   computation; the resolution goes through the same candidate list the
   reader carries, features first, fix as fallback.
4. **S2 — the refusal is never green.** Every write-refusal exit of the
   resolution class is nonzero in text and `--json` modes (the #1187 family's
   exit contract): a `setSection` over a slug that resolves to no unit doc
   anywhere refuses with exit 2 (`EDIT REFUSAL —` naming the homes checked),
   and a `--json` caller sees the same exit — no write op prints
   `Receipt: fail`/a refusal and exits 0.
5. **The readers keep their shapes (regression boundary).** `validate`,
   `section-hash` and `provenance` answer byte-stably after the seam: the
   committed suites (`unit-doc.section-hash.test.ts`, `edit.test.ts`,
   `unit-doc.setsection.test.ts`, `provenance.test.ts`) stay green without
   assertion edits, and a `docs/fix` unit's `validate` before/after a write
   keeps answering the same doc.

## Impact

The change touches the four write arms' target computation in the `unit-doc`
case of `packages/agentic-workflow/bin/agentic-workflow.ts`:

- `create` — computes `unitDir` from the features tree and refuses
  `Directory does not exist` before any candidate check (E3);
- `setSection` / `evidence` / `progress` — join `unitDir/SPEC.md`
  unconditionally (E1/E2), so a fix-tree doc is unreachable: `readFileSync`
  throws ENOENT, and the refusal carries the features-path open error.

Consumers — none re-pointed: the reader half already resolves both homes
(`resolveUnitDoc`, `bin/agentic-workflow.ts:1970-1979`); the ceremony writers
resolve their own target through `resolveUnit`
(`src/runner/lib.ts:221-233`); the `--json` receipt shapes stay byte-stable.

What stops being true: "fix-layout units have no typed section writer — their
`## Next`, `## Findings` and `## Log` appends are done by hand edits" — the
consequence the issue names. After the seam, a `docs/fix` unit's appends go
through the typed writer like a features unit's do.

## Surfaces

- `packages/agentic-workflow` — the bin's `unit-doc` write arms (`create`,
  `setSection`, `evidence`, `progress`) resolve through one candidate list;
  the sibling suite beside them.

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|---------------------------|--------|
| `unit-doc`'s write ops (`create`/`setSection`/`evidence`/`progress`) | target resolution through the reader's dual-home candidate list (S1); refusal exit-door wired (S2) | P2 validators (E2/E3) |
| the reader half (`validate`/`section-hash`/`provenance`) | unchanged — already dual-home (`resolveUnitDoc`); nothing re-pointed | `n/a — the reader is the owner of the candidate list this unit reuses` |
| consumers of the write receipts (`--json` shapes, exit codes) | shapes byte-stable; only the fix-layout paths gain writability | P3's readback (E5) |
| fix-layout unit writers (`## Next`/`## Findings`/`## Log` appends) | the typed writer now addresses `docs/fix` docs — no hand-edit detour | P2/E3's field probe |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| a11y | the unit-doc CLI receipts (plain-text + `--json`), no visual surface | `n/a — no user-facing visual surface` |
| security-by-default | the writers' inputs: a slug that resolves a file | covered — the two-home resolution is explicit and the refusal names what it checked (E3) |
| error states | a write refusal exits nonzero (S2) | covered — E4's exit pins |
| observability | receipts keep their stdout shapes; the refusal names the homes it checked | covered — E5's byte-stability readback |
| i18n-and-copy | English-only, receipts byte-stable | covered — the docs-language gate at P4 |

## Retirements

`n/a` — nothing is removed: the fix points the four write arms' target
computation at the resolver the reader already carries; no helper, no token,
no surface goes away. (A strictly-additive unit with no removal.)

## Non-goals

- **No cross-service escalation**: the ceremony family resolves its own
  targets (`resolveUnit`, `src/runner/lib.ts:221-233`) and is untouched; the
  `manifest`/`changelog` fail-receipt arms of the #1187 family stay as they
  are (recorded pre-existing, not re-pointed this unit).
- **No vocabulary change**: no new refusal-code vocabulary is coined — the
  resolution refusal rides the existing `EDIT REFUSAL —` grammar, and the
  resolver's refusal names the homes it checked (the reader's own wording,
  reused, not re-derived).
- **No SDK change**: `setSection(doc, name, body)` and the other SDK writers
  keep absolute-path signatures; the seam is the CLI arms' target computation
  (the issue's own Surfaces row), never a second resolver in `edit/UnitDoc.ts`.
- **No reader re-pointing**: `validate`/`section-hash`/`provenance` keep
  their dual-home resolution byte-stable.

## Risk tier

Computed by the crate's own classifier at the cut over the confirmed path set
(never memory). The verdict recorded at cut:

- **Tier**: `standard` · **Task Size**: `understood:true · contained_risk:
  contained · resumable_from_diff:true · ceremony:unit-doc · verification:gates`
- **Reason**: `2 path(s) carry executable content:
  packages/agentic-workflow/bin/agentic-workflow.ts,
  packages/agentic-workflow/test/unit-doc.setsection.test.ts` · **signals**: `[]`
- **Named high-risk item**: `none — not a high-tier unit`

## Future

`none` — nothing was deferred by the user, and the review pass reads an empty
section as answered (the lane's `## Future` protocol: every row is offered at
close).

## Future cost

`none` — no standing obligation: the suite pins the two-home contract, and the
writer contract's resolution is thereafter owned by the confirmed reviewer at
every future edit to the `unit-doc` op arms.

## Applicable tests

- `packages/agentic-workflow/test/unit-doc.setsection.test.ts` — the sibling
  suite this unit extends (P1 lands the red commit, observed failing on
  today's features-only write arms; P2 turns the new cases green).
- `packages/agentic-workflow/test/unit-doc.section-hash.test.ts` — the reader
  half's suite: its committed cases stay green (the regression boundary).
- `packages/agentic-workflow/test/edit.test.ts` — the creators' suite: every
  committed case stays green (create keeps its own signature; no assertion is
  weakened, skipped or deleted (IR3)).
- `packages/agentic-workflow/test/provenance.test.ts` — the stamp-survival
  contract over a doc the new resolution reaches; untouched faces stay green.

## Known pre-existing issues

- The `manifest` skillAdd/skillRemove and `changelog rowAdd` arms print fail
  receipts with no exit wiring — **does-not-affect**: the #1187 family's
  narrow scope kept them out (that unit's `decisions.md` D1); this unit
  neither re-points nor tests them.
- The relayed write-refusal exit measured `0` at the issue's filed pin for the
  `setSection` arm while the same class measured `2` at the working crate and
  `2` re-measured at the same pin this session — **does-not-affect**: the exit
  digits vary by arm and launcher leg; the unit pins the contract
  (nonzero for a refusal), never a digit (the #1188 unit's own D-note models
  the digit-forget rule).
- Pre-existing crate failures (8 cases across `cli.surface.test.ts`,
  `runner.extensions.test.ts`, `runner-dispatch-inprocess.test.ts` — the
  RUNNER_COMMANDS vs `resolveRunnerRegistry` registry mismatch) were recorded
  report-only by both sibling units — **does-not-affect**: visible at the base
  without this diff, pass in isolation, not caused or worsened by it.

## Tasks

- P0 — cut the unit: this SPEC + the pre-spec + `decisions.md` + the `## Fixes`
  row (pending) + the stamp + frontmatter + `planning-obligations.md` + the
  triage pasted verbatim, observed green (validator: `unit-doc
  1189-unit-doc-fix-layout-ops validate` prints `{"ok": true, "violations":
  []}` and `phase-lint docs/fix/1189-unit-doc-fix-layout-ops/SPEC.md` prints
  `verdict PASS`) — commit `docs(fix): cut fix 1189 …`
  (Implements: S1, S2)
  - Relevant files: docs/fix/1189-unit-doc-fix-layout-ops/SPEC.md,
    docs/pre-spec/2027-01-02-1189-unit-doc-fix-layout-ops.md,
    docs/fix/1189-unit-doc-fix-layout-ops/decisions.md, docs/ROADMAP.md
- P1 — the red commit: the sibling suite gains the two-home cases — a
  fix-tree-only doc is writable through `setSection` (today it refuses
  ENOENT at the features path), the resolved receipt's `path` names the fixed
  home, and `create` against a fix-tree-only slug no longer refuses from the
  features-home computation — today's arms fail them RED, the committed
  green-path cases stay green (validator: `bun test
  packages/agentic-workflow/test/unit-doc.setsection.test.ts` exits 1 = RED
  on the two-home cases) — commit `test(unit-doc): the two-home contract red …`
  (Implements: S1)
  - Relevant files: packages/agentic-workflow/test/unit-doc.setsection.test.ts
- P2 — implement: the `unit-doc` op arms resolve the write target through one
  candidate list (`resolveUnitDoc`'s, features first, fix as fallback), every
  write refusal of the resolution class rides the existing refuse path, and
  the resolved receipt's `path` field names the addressed home (validator:
  `bun test packages/agentic-workflow/test/unit-doc.setsection.test.ts` exits
  0 — the two-home cases pass and the committed green rows hold; the field
  probe at pi-roam-nan-provider's delivered `docs/fix` units answers exit 0
  writes) — commit `fix(unit-doc): resolve the write arms through one
  two-home candidate list …`
  (Implements: S1)
  - Relevant files: packages/agentic-workflow/bin/agentic-workflow.ts
- P3 — the exit-door pins + the byte-stability readback: the sibling suite
  gains the S2 rows (a refusal that resolves to no doc anywhere exits 2 in
  text and `--json`), and the committed readers' suites stay green byte-stable
  (validator: `bun test packages/agentic-workflow/test/unit-doc.setsection.test.ts
  packages/agentic-workflow/test/unit-doc.section-hash.test.ts
  packages/agentic-workflow/test/provenance.test.ts
  packages/agentic-workflow/test/edit.test.ts` exits 0) — commit `test(unit-doc):
  the two-home refusal exits nonzero; the reader shapes byte-stable …`
  (Implements: S2, S1)
  - Relevant files: packages/agentic-workflow/test/unit-doc.setsection.test.ts
- P4 — the docs step: the crate README's `unit-doc` row names the two-home
  write resolution; `docs/workflow/LANE_FLOW.md`'s `unit-doc` rows stay true;
  the projection readback (validator: `docs-generate --check --root .` exits
  0) — commit `docs(unit-doc): README + LANE_FLOW rows name the two-home
  write seam …`
  (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow/README.md,
    docs/workflow/LANE_FLOW.md
- P5 — close-out ladder: review verdict (in-doc), decisions.md resolved, the
  release intent (changeset) and the content-parity half of the parity gate
  (validator: `bun scripts/lint-changeset.ts
  .changeset/1189-unit-doc-fix-layout-ops.md` prints `ok`; `bun
  scripts/version-parity-gate.ts --content --base origin/main` exits 0) —
  commit `docs(fix): close fix 1189 …`
  (Implements: S1, S2)

## Triaged steps

> Paste of `unit-route --triage 1189-unit-doc-fix-layout-ops` (2027-01-02),
> verbatim. This block is the machine's authoritative step list; the lane never
> re-derives, reorders or invents steps (owner: `skills/unit-lane/SKILL.md`
> §Turn contract).

```text
TRIAGE — 1189-unit-doc-fix-layout-ops (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed (2027-01-02 read; the seam answer is recorded in the packet once the owner answers)
```

### Obligations

Ledger: `docs/fix/1189-unit-doc-fix-layout-ops/planning-obligations.md`
(created at P0). Before the unit ships, every row is `verified` (or an
evidenced `n/a`).

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has
closed yet. A folded row leaves this table and becomes a `## Log` line. Rows
are appended by `review-change` and `triage-issue` — the writers the
`review-findings` truth class of the ownership map declares; this section is
that ledger's collapsed carrier, never a second ledger, and no other writer
touches it.

```text
findings-table@1
column | shape | what it holds
id | F<n> | the stable finding id a fold and a log line cite
target | S<n> · <file>:<line> | the requirement or the location the finding names
axis | <axis> | the review axis that found it
severity | BLOCKER \| CRITICAL \| WARNING \| SUGGESTION | the published ladder
impact | blocking \| docs-only \| report-only | whether the finding affects behaviour
class | product \| plan \| source \| environment \| runtime \| workflow | the owner that repairs it
route | fold \| replan-in-unit \| decision-required \| product owner — … \| <free prose> | where the row goes
```

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only. `L1` is the issue text verbatim; every later line carries one
kind token from the closed set in `log-kind@1`.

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

- **L1** — 2027-01-02, the issue, verbatim:
  ```
  BUG: unit-doc write ops can only address features-layout unit docs — setSection/evidence/progress refuse a docs/fix/<slug>/SPEC.md that validate resolves fine
  ```
  The issue's Expected section (S1/S2 above quote it in cut order); the
  reproduction steps (probes E1–E3) and the field corroboration come from the
  probes run this session at the issue's own pin and at the working crate.
- **P0** — 2027-01-02 01:52, cut the unit: SPEC + pre-spec + decisions + planning
  obligations + the Fixes row (pending; CAS 77de9f83..fd7779d3 through the
  roadmap row-upsert writer) + the triage block pasted verbatim + the stamp —
  gates: `unit-doc validate` ok, `phase-lint` PASS 6/6 (fingerprint
  0549bb4360…), `docs-generate --check` PASS, `test-obligation-tags` PASS, the
  elicitation check PASS (5 rows · 0 questions) → commit 037caa2bb, evidence
  commit 92b3947e0 — next: the relay seam answer, then P1's red suite.
- **P1** — 2027-01-02 03:05, the red commit: the sibling suite gains the
  two-home contract — a fix-tree-only doc writable through `setSection`,
  `evidence` and `progress`, the receipt's `path` naming the addressed home,
  the both-homes resolution deterministic (features first), and `create`
  against a fix-tree-only slug no longer refusing from the features-home
  computation — observed RED (`bun test
  packages/agentic-workflow/test/unit-doc.setsection.test.ts`: 11 pass / 4
  fail — the five committed green rows stay green; the both-homes row passes
  because features-first is today's only home) — next: P2's seam.
- **P2** — 2027-01-02 03:25, the write-arms seam: `setSection`, `evidence` and
  `progress` resolve their target through the reader's own `resolveUnitDoc`
  candidate list (features first, `docs/fix` as fallback), and `create`
  resolves a fix-tree-only slug into its own home instead of refusing from the
  features-home computation — the receipt's `path` names the addressed home
  (text and `--json`). `bun test
  packages/agentic-workflow/test/unit-doc.setsection.test.ts` 15/15 (the two-home
  rows green, the committed green boundary intact); `edit.test.ts` 56/56,
  `provenance.test.ts`, `unit-doc-section-hash.test.ts` and
  `obligations-invocation.test.ts` green; `typecheck` clean (493 files); the
  crate gate exit 0; `docs-generate --check` PASS — next: P3.
- **P3** — 2027-01-02 03:50, the exit-door pins + the byte-stability readback:
  the sibling suite gains the S2 rows (a `setSection`/`evidence`/`progress`
  refusal over a slug that resolves to no unit doc anywhere refuses with exit
  2 — the `EDIT REFUSAL —` naming the homes checked — in text and `--json`
  modes), and the AC5 readback over a fix-layout unit (validate,
  section-hash and provenance answer the same doc before and after a write; a
  re-stamp is byte-identical). The P0 cut's omitted `ac-hash:` frontmatter
  line lands in the same slice (`section-hash "Acceptance criteria"` =
  `c3ee7a38…`, `scaffold-contract authoring` state `match`) — `bun test
  packages/agentic-workflow/test/unit-doc.setsection.test.ts
  packages/agentic-workflow/test/unit-doc-section-hash.test.ts
  packages/agentic-workflow/test/provenance.test.ts
  packages/agentic-workflow/test/edit.test.ts` 94/94; `test-obligation-tags`
  PASS (89 suites); `red-first` PASS — next: P4.
- **P4** — 2027-01-02 04:10, the docs step: `packages/agentic-workflow/README.md`'s
  `unit-doc` row names the two-home write resolution (the four write arms
  resolve through one `resolveUnitDoc` candidate list — features first,
  `docs/fix` fallback — the receipt's `path` names the addressed home, and
  `create` resolves a fix-tree-only slug into its own home; issue #1189);
  `docs/workflow/LANE_FLOW.md`'s `setSection` SDK row carries the same fact;
  `docs-generate --check` PASS, `doc-discipline` 21/21, `invocation-drift`
  PASS, `cli-coverage`/`single-repo-leaks` 26/26. Pre-existing at origin/main
  (reported, not caused): the schema package's `normative-drift` suite reads
  `README.md`'s 40-skill count against the 41-skill tree — unrelated to this
  diff — next: P5.
- **E2** — 2027-01-02 03:25, the two-home writability and receipt-path probe
  (`bun test packages/agentic-workflow/test/unit-doc.setsection.test.ts`,
  15/15): a fix-tree-only unit written through `setSection`/`evidence`/`progress`
  exits 0 with `Receipt: pass` and the receipt's `path` names `docs/fix`; the
  both-homes row resolves features first. Evidences OB1, OB2, OB3.
- **E4** — 2027-01-02 03:50, the refusal-exit probe (same suite, 18/18): a
  `setSection`/`evidence`/`progress` over a slug resolving to no unit doc
  exits 2 with `EDIT REFUSAL —` naming both homes, in text and `--json` modes.
  Evidences OB4.
- **E5** — 2027-01-02 03:50, the byte-stability readback (four suites, 94/94):
  `validate`, `section-hash` and `provenance` answer the same fix-layout doc
  before and after a write and a re-stamp is byte-identical. Evidences OB5.
- **R1** — 2027-01-02, the coherence review (the relay's final-review gate,
  fresh leg-2 context per `skills/unit-lane/references/RELAY.md` §Coherence
  review) at HEAD `110b35ffc1962a6e3649562b8a653f7f67e4bed4`, cycle 1 of the
  3-attempt budget · verdict PASS · item (a) log↔diff: every `P`/`E` line names
  work the branch diff carries (`origin/main..HEAD`, 12 content paths plus the
  relay packet) and no substantive change is unrecorded; item (b)
  decisions↔plan↔ACs: D1 (the reader's own candidate list, no layout flag) and
  D2 (the diff-size exception) are consistent with the frozen plan and move no
  acceptance criterion; item (c) evidence reproduced at the head:
  `unit-doc.setsection.test.ts` 18/18, `unit-doc.section-hash.test.ts` +
  `provenance.test.ts` + `edit.test.ts` 71/71, `typecheck` clean (493 files),
  `relay obligations` PASS (rows 6 · verified 5 · n/a 1 · open 0),
  `docs-generate --check` PASS, `red-first` PASS (50 pairs), `test-obligation-tags`
  PASS (89 suites), `version-parity-gate --content --base origin/main` PASS,
  `lint-changeset` ok, `unit-doc validate` `{"ok":true,"violations":[]}`,
  `phase-lint` PASS 6/6 (fingerprint `0549bb4360…`), `scaffold-contract
  authoring` SCAFFOLD OK; item (d) `unit-doc … section-hash "Acceptance
  criteria"` = `c3ee7a38c39f0ca02bd683210f41abffffff332300ad626fc50fccc440349d91` —
  equals the `ac-hash:` frontmatter line, unchanged from triage. 3 report-notes,
  none material: (i) the `create` AC3 row asserts `doesNotMatch /Directory does
  not exist/` and `notEqual code 2`, so a silent no-op would satisfy it — the
  contract row is present and the probe confirms the arm writes
  `docs/fix/<slug>/SPEC.md` exit 0 (wrapper itself unchanged by this unit);
  (ii) the untracked leg-1 session-narrative fragment
  `.agentic-workflow/journal/20270102T014448Z-fix-1189-unit-doc-fix-layout-ops-narrative-local.md`
  — session-log territory, not this unit's diff, left untouched; (iii) the
  pre-existing `normative-drift` suite's 40-vs-41-skill count and the
  `cli.seam`+`cli.surface` ordering failure are visible at `origin/main`, not
  caused or worsened by this diff.
- **G1** — 2027-01-02, the close-out gate runs at the leg-2 head: `corpus-delta-check`
  red on the newly landed R1 review mark (undeclared +1 `reviewMarks`, 285 vs 286)
  → the delta carrier `.agentic-workflow/corpus-deltas/deltas/20270102-1189-unit-doc-fix-layout-ops-review-1.json`
  declares it (before `110b35ffc`, after `1c0b173e4`); `reading-coverage` dulled
  an unrowed in-scope file → the pre-spec row lands in
  `docs/fix/646-docs-skills-reconciliation/second-read.md` (same repair the 1187
  sibling recorded). Both re-run green: `corpus-delta-check` PASS (swept 14
  commits `d0423cd..65d92df`), `reading-coverage.test.ts` + `corpus-delta-check.test.ts`
  49/49. Two hot states cleared by the documented commands, not diffs:
  `site-doctor` (the absent `apps/site/dist` → `bun run --cwd apps/site build`,
  then 20/20) and `bench-aot` (the absent compiled binary → `bun run --cwd
  packages/agentic-workflow build:compile`, then 14/14). Pre-existing at
  `origin/main` and unchanged by this diff: the `normative-drift` suite's
  40-vs-41-skill count and the `cli.seam`+`cli.surface` ordering failure.

## Next

`R1` verified. The coherence review is done — **P5's close-out ladder**
completes the relay: push the branch, open the PR with `Closes #1189` and this
unit doc as the verification record, post the `/review-change` receipt at the
PR head (`review-receipt emit --scope-base main`), record `Review: receipt
current at <40-hex>[ · pr <url>]` in the baton, grey the `## Fixes` row to
`done · [#<PR>]`, run `relay check 1189-unit-doc-fix-layout-ops` to PASS, then
`State: Complete`.

## REVIEW-VERDICT (2027-01-02)

Cycle 1, the coherence review per `RELAY.md` §Coherence review (the relay's
pre-PR gate), fresh legs 1→2 boundary, full-branch diff against origin/main at
`110b35ffc`. Checklist: (a) log/Progress ↔ diff consistent; (b) decisions ↔
plan ↔ ACs consistent; (c) every Evidence row reproduced at the head (R1
above); (d) AC-section hash = the `ac-hash:` frontmatter line exactly.
Skipped axes: design / a11y / SEO / brand — no UI, no public web surface, no
product copy; `review-debt` n/a (the Findings table is empty — no rows to
transform). The verdict is evidence, not the receipt (§Receipt boundary): the
close-out ladder still owes the `/review-change` receipt at the PR head.

```
REVIEW-VERDICT: PASS
- Findings: 0 material, 3 report-notes
- Evidence reproduced: yes
- AC integrity: unchanged from triage
```

## References

- `#1189` (the tracked issue; `Closes #1189` in the PR body).
- `packages/agentic-workflow/bin/agentic-workflow.ts:1970-1979` — the reader's
  `resolveUnitDoc` dual-home candidate list this unit routes the write arms
  through.
- `docs/fix/1187-unit-doc-setsection-fail-open/SPEC.md` — the sibling unit's
  verdict-and-splice contract (PR #1190, merged); the #1187 exit contract S2
  carries over.
- `docs/fix/1188-gate-receipt-zero-check-degraded/SPEC.md` — the sibling
  unit's exit-determinism modelling (PR #1191, merged); the
  digit-forget rule S2's packet cites.

## Branch

`fix/1189-unit-doc-fix-layout-ops`

## Depends on

`none` — the #1187 seam and exit contract is merged (PR #1190); this unit
builds beside it, never on top of an open blocker.

## Regression scope

What previously-working behaviour must NOT break:

| Scenario | Test/command that verifies it |
|---|---|
| A features-home unit's writes stay byte-for-byte as today | the committed
  `edit.test.ts` creator cases + `unit-doc.setsection.test.ts`'s committed
  green rows (P3's readback) |
| The reader half's dual-home resolution answers byte-stably | the committed
  `unit-doc.section-hash.test.ts` + `provenance.test.ts` cases (P3's readback) |
| The receipts' stdout shapes stay stable (text + `--json`) | P3's committed
  cases (the `Schema: … · Receipt: …` spine) |
| `create` keeps its signature and behaviour in both homes | the committed
  `edit.test.ts` `create` cases (P3's readback) |
| The stamp block survives every edit through the new resolution | the
  committed `provenance.test.ts` cases (P3's readback) |
