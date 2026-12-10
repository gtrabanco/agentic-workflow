---
type: fix
scope: small
ac-hash: b1cffb1861efd7f97562283dc2c0dd970630d3bc2a9d0f3d7e68defcdf1351f9
roadmap_summary: Issue [#893](https://github.com/gtrabanco/agentic-workflow/issues/893) (S) — `dimension-regression` read its head-side dimension table from the **working tree** while the base side was read at the commit, so an uncommitted restore of a dropped row answered `verdict | clean` for a range whose commits publish the drop (and an uncommitted removal refused a range that publishes none); the head side and the carrier's presence are now both read at the committed head, with the two directions pinned in the sibling suite.
---

# fix/893-dimension-regression-working-tree-read

> One-line: the gate's verdict claimed to judge the committed range, and the
> evidence and decision legs already do — the dimension table never got that
> treatment. An uncommitted edit of the carrier therefore moved the measured
> head set, so the gate could answer `clean` over a published drop and
> `refused` over a range that publishes nothing. The head side now reads the
> same committed tree the base side does.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"claude-opus-4-5","version":"claude-opus-4-5"},"reasoning_effort":"high"}
```

```text
retention-declaration@1
path | disposition
TASKS.md | trimmable · legacy carrier
SPEC.md | kept
decisions.md | kept
known-issues.md | kept
planning-obligations.md | kept
planning-evidence.md | kept
external-verify.md | trimmable
```

## Issue

`#893` — tracked issue in the project's forge, label `bug`, severity recorded as
`medium (functional but degraded)`. The PR closes it via `Closes #893`. Applied
through the owner's local inline workflow: the planning ledgers are frozen in
this document at cut, no `review-change`/`audit-pr`/fold cycle runs on this
change, and the only machinery this unit runs is the repository's deterministic
gate (owner instruction, `## Log` L2).

## Specs

The issue's own text, verbatim. S1 is its "What's broken" finding, S2 the
contract that sentence rests on, S3–S5 its acceptance criteria and behaviour,
S6 the reproduction that is this unit's frozen failure corpus, and S8 its
rollback.

**S1 — the head-side table is read from the working tree, the base side at the commit.**
> The `dimension-regression` gate reads the head-side dimension table from the **working tree** (`readTree`) while the base side is read **at the commit** (`git show <base>:…`). An uncommitted edit of the carrier therefore moves the measured head set: a range whose committed head DROPS a dimension answers `verdict | clean` when the working tree restores the row, and a range with no published drop answers `dimension-dropped` when the working tree removes one. The verdict stops being a function of what the push publishes — the module's own contract (the verdict judges the **committed** tree; fix/886's decision D1 gave the evidence and D-decision legs the published side, the table never got it).

**S2 — where it was detected: a pre-existing asymmetry from unit 590.**
> External verify of `fix/886-dimension-regression-refusal` (2026-12-08), recorded there under *Known pre-existing issues* ("the head-side dimension table is read from the working tree while the base side is read at the commit — a pre-existing asymmetry from unit 590"); both directions reproduced at `09f1b0d14` in `mktemp -d` fixtures.

**S3 — the reproduction steps, which are the frozen failure corpus.**
> 1. Base commit: carrier with dimensions A,B plus a unit doc.
> 2. Range commit: drop B from the carrier and record a `runner dimension-regression` run in the unit doc (committed).
> 3. Working tree: restore B in the carrier **without committing**.
> 4. Run `bun packages/agentic-workflow/bin/agentic-workflow.mjs dimension-regression --root <fixture> --base <rev>`.
>
> Mirror direction: at step 3, remove B from the working tree instead, with the committed head keeping B — the gate then refuses `dimension-dropped` for a drop the push does not publish.

**S4 — the expected behaviour in both directions.**
> Committed drop + uncommitted restore: `head | 1 dimensions`, `finding — dimension-dropped · B is gone …`, `verdict | refused`. No published drop + uncommitted removal: no `dimension-dropped` finding. The verdict is a function of the committed range in both directions.

**S5 — the actual behaviour that makes both directions wrong.**
> Committed drop + uncommitted restore: `head | 2 dimensions`, no finding, `verdict | clean` — a published drop hidden by an uncommitted restore. Mirror: `head | 1 dimensions` + `dimension-dropped` + `verdict | refused` for a range that publishes no drop.

**S6 — the root cause as the issue states it.**
> `packages/agentic-workflow/src/dimension-regression/index.mjs` `inspectRange`: `headText = readTree(DIMENSIONS_REL)` (filesystem) versus `baseText = gitOut(["show", <commit>:…])` (commit). `readTree` has read the filesystem since `9016eaf23` (before #874's cut), so the asymmetry predates #886.

**S7 — the acceptance criteria as the issue writes them.**
> - [ ] The head-side table is read at the committed head: committed drop + uncommitted restore → `dimension-dropped` refused, with a suite case pinning it.
> - [ ] The mirror direction is covered: no published drop + uncommitted removal → no `dimension-dropped`.
> - [ ] The suite's existing dimension cases stay green.

**S8 — the rollback strategy, which is also the change's declared blast radius.**
> Revert the read change; local to the module and its suite.

**A1 — assumption, not a requirement.** S1 names the table; it does not name the
rest of `inspectRange`'s tree reads. Two of them stay deliberately tree-read
(the #886 three-state evidence leg: `doc.text` is the working side and
`doc.committedText` the published one) because naming an unpublished receipt is
that leg's whole point. The third — `carrierPresent: fs.existsSync(...)`, the
carrier's *existence* — is the same read as the table in the same function, and
left on the filesystem it would make the report claim the carrier present beside
a head count read from a head that carries no carrier: the incoherence this unit
removes, reintroduced by half a fix. It moves with the table (D1), and O4 pins
it.

```text
spec-requirement@1
kind | shape | what it orders
requirement | **S<n>[a-z]? — <title>.** | one requirement; the id is what a task links and a finding cites
quote | > <the requester's words, verbatim> | the requirement's own text, unedited apart from a marked elision
correction | **S<n><letter> — <title>.** | an appended amendment to requirement S<n>; never an edit of it
```

## Acceptance criteria

Frozen at the cut; the `ac-hash:` frontmatter line is this section's SHA-256.
One criterion per requirement, each naming the check that proves it.

1. **(S1, S3, S4, S7) A published drop is never hidden by an uncommitted
   restore.** `bun test scripts/dimension-regression.test.mjs` exits 0 with the
   `#893` CLI case: base carrier `A,B`, a range commit that drops `B` and
   records the run, then `B` restored in the working tree only — the run prints
   `head | 1 dimensions`, `finding — dimension-dropped · B is gone …` and
   `verdict | refused`, exit 1.
2. **(S4, S5, S7) No published drop, no finding.** The same suite exits 0 with
   the mirror case: a range that publishes no carrier change, `B` removed from
   the working tree only — the run prints `head | 2 dimensions` and no
   `dimension-dropped` finding, `verdict | clean`, exit 0.
3. **(S7) The existing dimension cases stay green.** The same suite exits 0
   unchanged, the live-tree frozen-set case included (this unit adds no
   dimension and retires none, so it owes no `D` line).
4. **(S1, A1) The carrier's presence is judged on the same tree as the table.**
   The same suite exits 0 with the case where the working tree deletes the
   carrier the head commit carries: the report prints the carrier present, the
   head's own dimension count, no `carrier-missing` finding and `verdict | clean`.
5. **(S1, S7) The no-carrier refusal keeps its published-tree meaning.** The
   same suite exits 0 with the existing `#717` case: a head commit that carries
   no carrier still prints the carrier absent and refuses `carrier-missing`.
6. **(S1) No unrequested behaviour delta.** The module's pure rule
   (`evaluateEvolution`) is unchanged, and the CLI's stdout and exit over a
   matrix of committed-tree fixtures equal the base commit's copy except for the
   two directions the issue names — the differential run of `## Log` E5.
7. **(docs) The prose names the tree it reads.** The module header and the crate
   README's `dimension-regression` row state the committed-head read, and no
   surviving sentence in them claims the table is read from the working tree.

## Impact

One function, `inspectRange`, plus the helper it grows: the head-side carrier
read and the carrier's presence probe. Its consumers are the CLI subcommand
(`runner dimension-regression`, dispatched by `scripts/local-gate.mjs`'s
`dimension-regression` push-range step), the pi package's generated runner
subcommand table (name and argv unchanged — nothing to regenerate), and the two
narratives that describe the gate's read (the module header and the crate
README's row). Not touched: `evaluateEvolution`'s rule and finding vocabulary,
`DIMENSION_SURFACES`, the `#886` three-state evidence leg, the `#717` scope
restriction's meaning, the report's block shape and the exit contract.

## Surfaces

- `packages/agentic-workflow`
- `scripts`
- `docs`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `scripts/local-gate.mjs`'s `dimension-regression` push-range step | inherits the read change through the CLI — no call-site change | n/a — same argv, same exit contract |
| `packages/pi-agentic-workflow/src/extension/runner-subcommands.generated.ts` | none — the subcommand's name and flags are unchanged | n/a |
| `docs/workflow/GATE_INVENTORY.md`'s `dimension-regression` row | none — its carrier and step columns are unchanged, and its sentence already says the gate judges the published range | n/a |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| security-by-default | the two git reads | covered — the reads pass a fixed path literal through `spawnSync` argv, never a shell string; no new input surface |
| error states | an unresolvable revision, a tree with no carrier | covered — `resolveCommit` still refuses exit 2, and a head commit that carries no carrier still answers `carrier-missing` (O5) |
| observability | the report block | covered — the carrier line and the head count now describe one tree; no line is added or removed |
| performance | the run | covered — one `git show` answers the carrier's bytes and its presence from the same exit status, replacing `fs.existsSync`, and the head table is one `git show` instead of one file read (the probe `PE-004` proposed, `git cat-file -e`, needs no second spawn: `git show`'s status already answers existence) |
| a11y, i18n-and-copy | n/a — no user-facing surface | n/a |

## Retirements

Strictly additive to the module's surfaces; two reads retire, each replaced in
the same change:

- `readTree(root, DIMENSIONS_REL)` for the head-side table — replaced by the
  committed-head read. Evidence: no call site on the table remains;
  `rg -c 'readTree\(' packages/agentic-workflow/src/dimension-regression/index.mjs`
  matches 2 — the helper's definition line and the single call left, the unit-doc
  read the `#886` leg keeps.
- `fs.existsSync(path.join(root, DIMENSIONS_REL))` for `carrierPresent` —
  replaced by the same probe that answers the head text. Evidence:
  `rg -c 'existsSync' packages/agentic-workflow/src/dimension-regression/index.mjs`
  matches 1, the `readTree` helper above.

## Non-goals

- The `#886` three-state evidence leg (`doc.text` vs `doc.committedText`) — it
  is the one place a working-tree read is the contract.
- The `#717` scope restriction's meaning — a tree that carries no carrier is
  still refused by name.
- The finding vocabulary, the report block's line shape, the exit contract.
- A `--head <rev>` flag: the gate judges the branch head it is asked about, and
  a revision selector is a different unit.
- The rest of `inspectRange`'s reads: `git show <rev>:<path>` for the base and
  `git show HEAD:<path>` for unit docs already read commits.

## Risk tier

- **Tier** — `standard` · **Task Size** — `small`
- **Named high-risk item** — none — not a high-tier unit

## Future

none

## Future cost

- `inspectRange` now has exactly one file-content read left (`readTree` for the
  unit-doc working side) beside the evidence leg's untracked-directory
  enumeration (`unitDocsUnder`'s `readdirSync`) — both the evidence leg's, and
  one reason for them. It binds whoever adds the next read: state which tree the
  read describes, and the evidence leg stays the only leg whose answer is
  allowed to depend on the working tree.

## Applicable tests

- `bun test scripts/dimension-regression.test.mjs`
- `bun scripts/local-gate.mjs` — the gate, which dispatches this suite among the
  root suites

## Known pre-existing issues

1. **The gate is not its own subject.** `DIMENSION_SURFACES` does not name
   `packages/agentic-workflow/src/dimension-regression/`, so a range touching
   only this module answers `not-applicable` on itself. **does-not-affect:** the
   sibling suite is the declared carrier
   (`docs/workflow/GATE_INVENTORY.md`), and it is the one this unit extends.
2. **`scripts/local-gate.mjs` runs its range-bound steps only on a push.**
   **does-not-affect:** this unit's verification names the suite directly
   (O1–O5) and the gate for the rest (O9).
3. **`pi-node-compat` fails under an ambient embedding environment** — roadmap
   item [#885](https://github.com/gtrabanco/agentic-workflow/issues/885), open.
   With `NAN_API_KEY` and `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` exported, the
   package's node leg fails (`embed-profile-default-on` and its siblings answer
   as if a provider were configured); with those five variables unset the step's
   own command passes (`bun run test:node` → `fail 0`, E7). **does-not-affect:**
   this unit touches no file under `packages/pi-agentic-workflow/` or `skills/`.
4. **`packages/agentic-workflow/test/doc.structure.test.mjs` crosses its declared
   360 s suite wall under this box's ambient load.** Standalone on 2026-12-09 at
   load ~14 it measured 411 s with 19/19 passing (E8), and its own allowlist row
   records the same inflation at an earlier bound (240.2 s at its 240 s wall,
   19/19 inside, 120.2 s standalone at load 9). **does-not-affect:** this unit
   adds one tracked document to the ~1602 the suite's parity case scans (its own
   per-document cost is ~0.2 s) and touches no code the suite reads; the same
   step was `exit 0 in 376 s` at this head forty minutes earlier (G2).
5. **`pi-compat-guard` fails on a full `/tmp`** — its `npm install` packs into
   `os.tmpdir()`, and the shared `/tmp` was at 99 % (231 dead
   `corpus-delta-archive-*` trees from other sessions' sweeps). With a temp root
   that has space the step is green (E7). **does-not-affect:** nothing this unit
   ships is on that path; the sweep `bun scripts/tmp-gc.mjs --max-age 120`
   reclaimed it (1227 entries).

## Tasks

P1…P5, dependency-topological, smallest within a ready set.

- P1 — Cut the unit doc with both planning ledgers embedded, the frozen acceptance criteria and the issue quote (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/893-dimension-regression-working-tree-read/SPEC.md` prints `verdict PASS`)
  (Implements: S1, S2, S3, S4, S5, S6, S7, S8)
  - Relevant files: docs/fix/893-dimension-regression-working-tree-read/SPEC.md
- P2 — RED: land the three reproducer cases alone and observe each fail on the unchanged module (validator: `bun test scripts/dimension-regression.test.mjs` exits 1 with the `#893` cases failing)
  (Implements: S3, S4, S7)
  - Relevant files: scripts/dimension-regression.test.mjs
- P3 — The committed-head read: head-side carrier text and carrier presence both come from the head commit (validator: `bun test scripts/dimension-regression.test.mjs` exits 0)
  (Implements: S1, S4, S7)
  - Relevant files: packages/agentic-workflow/src/dimension-regression/index.mjs
- P4 — Docs and state: the module header, the crate README row, the changeset and the emitted projection (validator: `bun scripts/lint-changeset.mjs .changeset/893-dimension-regression-committed-head-read.md` exits 0 AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0)
  (Implements: S1, S8)
  - Relevant files: packages/agentic-workflow/src/dimension-regression/index.mjs, packages/agentic-workflow/README.md, .changeset/893-dimension-regression-committed-head-read.md, docs/generated/units.md
- P5 — Verification: the differential against the base copy and the whole gate in the foreground (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S3, S4, S7)
  - Relevant files: scripts/local-gate.mjs

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

### Planning evidence

Column order and vocabularies are owned by
`skills/pre-execution-review/references/LEDGERS.md` §1; this is the S carrier,
so the embedded table below **is** the ledger.

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | known (read this session) | `inspectRange` reads the head-side table with `readTree(root, DIMENSIONS_REL)` (filesystem) and the base side with `gitOut(["show", "<rev>:<path>"])` (commit) — the asymmetry the issue names, in one function | `packages/agentic-workflow/src/dimension-regression/index.mjs:245-252`; read 2026-12-09 | current | S1, S6, O1, O2 |
| PE-002 | known (git history this session) | the filesystem read arrived with unit 553's crate migration (`9016eaf23`), before fix #874's cut — so the asymmetry is pre-existing, not a #886 regression | `git log --oneline -S 'readTree' -- packages/agentic-workflow/src/dimension-regression/index.mjs` → `9016eaf23`; read 2026-12-09 | current | S2, S6 |
| PE-003 | known (read this session) | the unit-doc leg deliberately carries both sides (`text` working, `committedText` at `HEAD`) and reports the difference as `uncommitted`; it is the only working-tree read whose answer is the contract (#886) | `packages/agentic-workflow/src/dimension-regression/index.mjs:262-268,283-300`; `docs/fix/886-dimension-regression-refusal/SPEC.md` S1; read 2026-12-09 | current | A1, O6 |
| PE-004 | known (read this session) | `carrierPresent` is the function's other tree read (`fs.existsSync`), so it describes the same measured tree the head table does; one `git cat-file -e HEAD:<path>` probe answers existence and, with `git show`, the text too, at the cost of one process | `packages/agentic-workflow/src/dimension-regression/index.mjs:255-259`; read 2026-12-09 | current | A1, O4, O5 |
| PE-005 | known (measured this session) | the frozen failure reproduces at the branch base `c8dac7aa5` exactly as the issue states, in `mktemp -d`: a committed drop `A,B → A` with the run recorded answers `head` 1 dimension plus `dimension-dropped` plus refused, and the same head with `B` restored in the working tree answers `head` 2 dimensions, no finding, `verdict` clean, exit 0 | the reproduction run of `## Log` E1; read 2026-12-09 | current | S3, S5, O1 |
| PE-006 | known (read this session) | `DIMENSION_SURFACES` names neither this module directory nor `scripts/dimension-regression.test.mjs`, so this unit's own push range answers `not-applicable`; the sibling suite is the declared carrier in the gate inventory | `packages/agentic-workflow/src/dimension-regression/index.mjs:56-68`; `docs/workflow/GATE_INVENTORY.md:66`; read 2026-12-09 | current | O9 |
| PE-007 | known (read this session) | the version-parity gate's content half demands a changeset for a touched package: `@gtrabanco/agentic-workflow` at `patch` for a change under `packages/agentic-workflow/` | `bun scripts/version-parity-gate.mjs --content --base main` (trigger set derived from `packages/`); `docs/workflow/PACKAGES.md`; read 2026-12-09 | current | O8 |
| PE-008 | known (read this session) | a new unit doc enters the generated projection, and the gate runs `docs-generate --check` on every push; the roadmap table gains the row through the same emitter, never by hand | `AGENTS.md` § Docs site; `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check`; read 2026-12-09 | current | O7, O8 |
| PE-009 | known (read this session) | the crate README's `dimension-regression` row states the evidence leg's three states and never the table's read, so the row needs one clause — it is the prose a reader of the surface consults first | `packages/agentic-workflow/README.md:134`; read 2026-12-09 | current | O7 |
| PE-010 | known (read this session) | `scripts/red-first.mjs` refuses a commit that grows a suite's case lines while touching that script's implementation, so the `#893` cases land alone before the module edit | `AGENTS.md` § Working rules (`IR4`); `scripts/red-first.mjs`; read 2026-12-09 | current | O1, O2, O4 |

### Obligations

One row per normative behaviour, invariant, use case and required failure state.
Every row is `planned` at the cut and flips only on a foreground validator run
whose receipt lands where `required-evidence` says.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 · S3 · S4 · S7 · PE-001 · PE-005 | **The frozen failure (issue #893's step 3):** a range whose head commit drops a dimension is refused even when the working tree restores the row — the verdict is a function of the committed range | P3 | P3 | direct application (this session) | `bun test scripts/dimension-regression.test.mjs` exits 0 with the `#893` committed-drop case | the `E` line naming the case, the head count and the verdict | verified |
| O2 | S4 · S5 · S7 · PE-001 · PE-005 | **The mirror direction:** a range that publishes no drop reports no `dimension-dropped` finding, verdict clean, exit 0, with the row removed in the working tree only | P3 | P3 | direct application (this session) | `bun test scripts/dimension-regression.test.mjs` exits 0 with the mirror case | the `E` line naming the case and the absent finding | verified |
| O3 | S7 · PE-005 | **No regression in the existing dimension cases:** every case the suite carried before this unit still passes, the live-tree frozen set included (this unit adds no dimension and retires none) | P3 | P3 | direct application (this session) | `bun test scripts/dimension-regression.test.mjs` exits 0 with its pre-existing cases, the `live tree` case among them | the `E` line with the suite tally | verified |
| O4 | S1 · A1 · PE-004 | **One tree, one answer:** the carrier's presence is judged on the same tree as the table, so the working tree deleting the carrier the head commit carries changes no finding and no verdict | P3 | P3 | direct application (this session) | `bun test scripts/dimension-regression.test.mjs` exits 0 with the working-tree-deletion case | the `E` line naming the case and the carrier line it prints | verified |
| O5 | S1 · S4 · PE-004 | **The scope restriction keeps its meaning:** a head commit that carries no carrier still prints the carrier absent and refuses `carrier-missing`, so no tree is compared against zero dimensions | P3 | P3 | direct application (this session) | `bun test scripts/dimension-regression.test.mjs` exits 0 with the `#717` case and its `carrier-missing` finding | the `E` line naming the case and the absent-carrier line | verified |
| O6 | S1 · A1 · PE-003 | **No unrequested delta:** `evaluateEvolution` is untouched, and the CLI's stdout and exit over the committed-tree fixture matrix equal the base copy's except for the two directions the issue names and the carrier-presence read (D1) | P5 | P5 | direct application (this session) | the `mktemp -d` differential: base copy at `c8dac7aa5` vs head, one run per fixture, comparing stdout and exit | the `E` line with the per-fixture comparison and the named difference set | verified |
| O7 | S1 · PE-008 · PE-009 | **The prose names the tree it reads:** the module header and the crate README's row state the committed-head read, and no surviving sentence in them claims the table comes from the working tree | P4 | P4 | direct application (this session) | `rg -n 'committed head' packages/agentic-workflow/src/dimension-regression/index.mjs packages/agentic-workflow/README.md` matches twice or more, and `rg -n 'head-side' packages/agentic-workflow/src/dimension-regression/index.mjs` matches only the clause that says it is read at the commit | the `E` line with both reads | verified |
| O8 | S8 · PE-007 · PE-008 | **Release intent and projection are emitted, never hand-written:** a changeset names the touched package at `patch`, and the roadmap row and generated projection come from the emitter | P4 | P4 | direct application (this session) | `bun scripts/lint-changeset.mjs .changeset/893-dimension-regression-committed-head-read.md` exits 0 AND `bun scripts/version-parity-gate.mjs --content --base main` exits 0 AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0 | the `E` lines with the three verdicts | verified |
| O9 | S3 · S4 · S7 · PE-006 | **No hidden red:** the whole gate runs in the foreground and every failure it reports is named as this change's or a recorded pre-existing issue | P5 | P5 | direct application (this session) | `bun scripts/local-gate.mjs` exits 0 | the `G` line with the gate verdict and the step tally | verified |

## Triaged steps

> Pasted verbatim from `runner unit-route --triage
> 893-dimension-regression-working-tree-read` after the unit doc existed; the
> machine's block is authoritative and the lane never re-derives it. The
> `relay-seam` question the block leaves open is answered by the owner's own
> instruction for this change (L2): local, inline, no relay packet — the lane
> runs the phases directly and hands the diff back.

```text
TRIAGE — 893-dimension-regression-working-tree-read (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/893-dimension-regression-working-tree-read
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/893-dimension-regression-working-tree-read/ (charter → docs/fix/893-dimension-regression-working-tree-read/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 893-dimension-regression-working-tree-read P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/893-dimension-regression-working-tree-read/status.md then dispatch_relay(packet: ".agentic-workflow/relays/893-dimension-regression-working-tree-read", leg: "1") as the final action · legs: 6 = 5 phases + 1 coherence review
```

## Findings

No OPEN row: this unit runs no `review-change`/`audit-pr` cycle (owner
instruction, `## Log` L2); the owner is the external verifier and every finding
it reports comes back as one correction batch.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only. `L1` is the issue text verbatim; every later line carries one kind
token from the closed set in `log-kind@1` below — a request or correction,
an evidence run, a gate run, a folded finding, a phase's progress, a review run,
a finding's verification. A correction never edits an earlier line: it appends.
Evidence and gate lines carry the command and its exit code, so a reviewer
re-runs a line instead of trusting a table.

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

- **L1** — 2026-12-09, the issue, verbatim (title, then body):
  ```
  dimension-regression reads the head-side dimension table from the working tree — an uncommitted restore hides a published drop

  **Checked:** backlog sweep 2026-12-08 — `gh issue list --state all --limit 300` filtered on `dimension table|head-side|working tree|dimensionsOf` → no open or closed issue owns this defect; `rg -n 'readTree|dimensionsOf'` over the tree → only this repository's `docs/fix/886-dimension-regression-refusal/SPEC.md` known-issue record and the module itself; `runner doc --query` degraded (`unavailable-embeddings-not-indexed`), so grep was the exhaustive fallback (AC21).

  ## What's broken

  The `dimension-regression` gate reads the head-side dimension table from the **working tree** (`readTree`) while the base side is read **at the commit** (`git show <base>:…`). An uncommitted edit of the carrier therefore moves the measured head set: a range whose committed head DROPS a dimension answers `verdict | clean` when the working tree restores the row, and a range with no published drop answers `dimension-dropped` when the working tree removes one. The verdict stops being a function of what the push publishes — the module's own contract (the verdict judges the **committed** tree; fix/886's decision D1 gave the evidence and D-decision legs the published side, the table never got it).

  ## Detected in

  External verify of `fix/886-dimension-regression-refusal` (2026-12-08), recorded there under *Known pre-existing issues* ("the head-side dimension table is read from the working tree while the base side is read at the commit — a pre-existing asymmetry from unit 590"); both directions reproduced at `09f1b0d14` in `mktemp -d` fixtures.

  ## Reproduction steps

  1. Base commit: carrier with dimensions A,B plus a unit doc.
  2. Range commit: drop B from the carrier and record a `runner dimension-regression` run in the unit doc (committed).
  3. Working tree: restore B in the carrier **without committing**.
  4. Run `bun packages/agentic-workflow/bin/agentic-workflow.mjs dimension-regression --root <fixture> --base <rev>`.

  Mirror direction: at step 3, remove B from the working tree instead, with the committed head keeping B — the gate then refuses `dimension-dropped` for a drop the push does not publish.

  ## Expected behaviour

  Committed drop + uncommitted restore: `head | 1 dimensions`, `finding — dimension-dropped · B is gone …`, `verdict | refused`. No published drop + uncommitted removal: no `dimension-dropped` finding. The verdict is a function of the committed range in both directions.

  ## Actual behaviour

  Committed drop + uncommitted restore: `head | 2 dimensions`, no finding, `verdict | clean` — a published drop hidden by an uncommitted restore. Mirror: `head | 1 dimensions` + `dimension-dropped` + `verdict | refused` for a range that publishes no drop.

  ## Root cause (if known)

  `packages/agentic-workflow/src/dimension-regression/index.mjs` `inspectRange`: `headText = readTree(DIMENSIONS_REL)` (filesystem) versus `baseText = gitOut(["show", <commit>:…])` (commit). `readTree` has read the filesystem since `9016eaf23` (before #874's cut), so the asymmetry predates #886.

  ## Acceptance criteria

  - [ ] The head-side table is read at the committed head: committed drop + uncommitted restore → `dimension-dropped` refused, with a suite case pinning it.
  - [ ] The mirror direction is covered: no published drop + uncommitted removal → no `dimension-dropped`.
  - [ ] The suite's existing dimension cases stay green.

  ## Rollback strategy (if known)

  Revert the read change; local to the module and its suite.

  ## Severity

  medium (functional but degraded) — the gate can answer `clean` for a range whose commits publish a dimension drop (and `refused` for one that does not) whenever the carrier carries an uncommitted edit at gate time.

  ## Depends on

  none

  ## Surfaces

  - `surface-unknown`
  ```
- **L2** — 2026-12-09, the owner's instruction, verbatim (the order this change runs under):
  ```
  This is a **local, unpublished** workflow for changing agentic-workflow itself. ... Work inline — never run this repo's own machinery on its own surgery. No `review-change`, no `audit-pr`, no fold cycle, no self-granted gate exceptions on this change. Direct application: the §5 ledger freeze **is** the plan; implement against it, hand the diff to me. The one exception is the repo's deterministic gates (tests, lints) — run those always.
  ```
- **D1** — 2026-12-09, the carrier's existence read moves with the table (A1): the head-side dimension table and `carrierPresent` are answered by one committed-head read, because a filesystem `existsSync` beside a committed head count is the same incoherence this unit removes, half-fixed. Behaviour delta it carries, and the only one: a working tree that deletes the carrier its head commit carries no longer answers `carrier-missing`, it answers present and reports the head's own dimension count.
- **D2** — 2026-12-09, the fix index row's topic cell follows the unit folder (`dimension-regression-head-side-table` → `dimension-regression-working-tree-read`): the row was written by the 2026-12-08 triage before this unit's branch and folder existed, `roadmap-settle` refuses the disagreement, and the established direction is the row following the folder (the `batch-scheduler-plan-fix` → `batch-scheduler-verification` precedent in `docs/LOGS.md`). The cell is hand-owned — `docs-generate` passed it through untouched while rewriting only the summary cell — so it is edited directly, and the summary cell stays the emitter's.
- **E1** — 2026-12-09, the frozen failure at the branch base `c8dac7aa5` (scratch repo, removed after) · `bun packages/agentic-workflow/bin/agentic-workflow.mjs dimension-regression --root <fixture> --base <base>` · committed drop `A,B → A` with the run recorded → head 1 dimension, `finding — dimension-dropped · B is gone …`, `verdict | refused`, exit 1; the same head with `B` restored in the working tree only → head 2 dimensions, no finding, `verdict | clean`, exit 0.
- **P1** — 2026-12-09, the unit doc cut with both planning ledgers embedded, the frozen acceptance criteria and the issue quote · `8f4086b29`.
- **E2** — 2026-12-09, RED at `6553fbd01` (the three `#893` case lines alone, module unchanged) · `bun test scripts/dimension-regression.test.mjs` · exit 1 · `20 pass · 3 fail`: the committed-drop case answered exit 0 where 1 is the contract (the published drop was hidden), the mirror and carrier-presence cases answered exit 1 where 0 is — justifies: a range's verdict is the push's, so a published drop must refuse and an unpublished edit must not (O1, O2, O4).
- **P2** — 2026-12-09, the three reproducer cases landed alone, observed failing · `6553fbd01`.
- **E3** — 2026-12-09, GREEN at `1d80e4070` after the committed-head read · `bun test scripts/dimension-regression.test.mjs` · exit 0 · `23 pass · 0 fail`, the three `#893` cases and every pre-existing dimension, evidence and scope case in one run — justifies: both directions answer from the committed head while the `#886` three-state leg and the `#717` refusal keep their published-tree meaning (O1, O2, O3, O4, O5).
- **P3** — 2026-12-09, the head-side table and the carrier's presence read at the committed head · `1d80e4070`.
- **E4** — 2026-12-09, the prose reads · `rg -c 'committed head' packages/agentic-workflow/src/dimension-regression/index.mjs packages/agentic-workflow/README.md` → module 2, README 1, exit 0; `rg -n 'head-side' packages/agentic-workflow/src/dimension-regression/index.mjs` → no match, exit 1 (stronger than O7's cell predicted: the module carries no `head-side` phrase at all, so no sentence can attribute the table to the working tree); `rg -n 'working tree' packages/agentic-workflow/src/dimension-regression/index.mjs` → 9 matches, every one the `#886` evidence leg, its `readTree`/`workingUnitDocs` helpers or the published-side rule the `D` leg now shares — justifies: the prose a reader of the surface consults names the tree the gate reads (O7).
- **P4** — 2026-12-09, the crate README row, the changeset, the emitter's roadmap row and projection, and the header prose · `26e9257e3`.
- **E5** — 2026-12-09, the differential over ten committed-tree fixtures (base module copied from `c8dac7aa5` into `mktemp -d`, removed after; one run per fixture against the fixture's base revision, stdout+stderr+exit compared) · 7 `SAME` — committed drop + evidence (exit 1), committed drop + `D` line (0), dimension added + evidence (0), no review surface (0), head commits no carrier (1), `#886` uncommitted evidence line (1), `#886` untracked unit dir receipt (1) · 3 `DIFF`, all named: committed drop with the row restored in the working tree (base 0 → head 1, `head | 2 → 1 dimensions`, finding appears), no published drop with the row removed in the working tree (base 1 → head 0, `head | 1 → 2 dimensions`, finding gone), working tree deleting the committed carrier (base 1 with `carrier | … absent` + `carrier-missing` → head 0 with `carrier | … present`, D1) — justifies: nothing the issue did not name moved, and the three that moved are the two directions plus the presence read it owes (O6).
- **E6** — 2026-12-09, the release intent and the projection · `bun scripts/lint-changeset.mjs .changeset/893-dimension-regression-committed-head-read.md` · exit 0 · `ok 893-dimension-regression-committed-head-read.md`; `bun scripts/version-parity-gate.mjs --content --base main` · exit 0 · `VERDICT: PASS` (`@gtrabanco/agentic-workflow` declared `patch`, the other three `no-triggered-change`); `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` · exit 0 · `3 checked · 0 missing · 0 stale · 0 orphaned`, roadmap `unchanged` — justifies: the emitter, never a hand edit, owns the roadmap row and the projection (O8).
- **E7** — 2026-12-09, the two pi steps isolated · `TMPDIR=<a temp root with space> bun scripts/local-gate.mjs --only pi-compat-guard` · exit 0 · `tsc --noEmit clean` on both the peer-floor and `latest` legs; `env -u NAN_API_KEY -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_{API_KEY,BASE_URL,MODEL,MAX_REQUEST_CHARS} bun run test:node` in `packages/pi-agentic-workflow` · exit 0 · `fail 0` (1279 pass), and the same file fails 5/27 with those variables exported — justifies: both pi reds are the environment's and #885's, not this change's (O9).
- **E8** — 2026-12-09, the one wall that stayed red · `bun test --test-timeout 30 test/doc.structure.test.mjs` in `packages/agentic-workflow` at load ~14 · 19 pass · 0 fail in 411s of wall against the suite's declared 360s bound; the parity case that scans every tracked document costs ~0.2s per document and this unit adds one of the 1602 — justifies: the remaining gate red is this box's ambient load, documented in the suite's own allowlist row, not the change (O9).
- **G1** — 2026-12-09, gate run 1 at `900b31114` (before the machine's triage block and the roadmap topic were aligned) · `bun scripts/local-gate.mjs` · exit 1 · three red steps: `worktree-guard` (another session's merged-and-dirty `fix-882-…` worktree, later `0 finding(s) · verdict PASS`), `unit-lineage` (the hand-written triage block did not re-derive), `root-suite` → `scripts/roadmap-settle.test.mjs` (the roadmap topic disagreed with the unit folder, D2). The two that were this unit's are repaired by `ec4b7a30c`.
- **G2** — 2026-12-09, gate run 2 at `ec4b7a30c` · `bun scripts/local-gate.mjs --no-bail` · exit 1 · 21 of 23 steps green, `root-suite`, `unit-lineage`, `crate-suite-bun` (`exit 0 in 376s`), `crate-suite-node`, `schema-node-compat` among them; the two reds are environmental: `pi-compat-guard` (`npm warn tar TAR_ENTRY_ERROR ENOSPC`, known issue 5) and `pi-node-compat` (`#885`'s ambient env, known issue 3).
- **G3** — 2026-12-09, gate run 3 at the same head, `--no-bail`, with `TMPDIR` pointed at a temp root on this box's large filesystem · `bun scripts/local-gate.mjs --no-bail` · exit 1 · `root-suite` red on `scripts/needs-input.test.mjs`'s `#644 a substrate claim with no discoverable workspace fails closed`, because a temp root inside `/home` *is* a discoverable workspace — the same suite is `47 pass · 0 fail` with the default `TMPDIR` (re-run in the foreground). Recorded because a red caused by the harness is still a red.
- **G4** — 2026-12-09, gate run 4 at the same head, `/tmp` reclaimed and the five ambient embedding variables unset (the CI condition) · `bun scripts/local-gate.mjs` · exit 1 · 18 steps green through `crate-suite-bun`, which is the one red: `packages/agentic-workflow/test/doc.structure.test.mjs` SUITE TIMEOUT at its declared 360s wall with 19/19 passing inside (E8, known issue 4). No step is red for this change; O9 stayed open until a single run of the whole gate was green.
- **G5** — 2026-12-09 08:54, the whole gate at the pushed head `10eaba317`, load ~10, the five ambient embedding variables unset (known issue 3's condition, disclosed in the PR body) · `bun scripts/local-gate.mjs` · exit 0 · `PASS — 22 step(s) in 1022s`, the four network steps included (`workspace-install`, `dependency-pin-gate`, `dependency-advisories`, `pi-compat-guard`) beside `root-suite`, `crate-suite-bun`, `crate-suite-node`, `schema-node-compat`, `pi-node-compat`, `unit-lineage` and `dimension-regression`. The literals O9's validator names, reproduced in the foreground — O9 closes here.
- **G6** — 2026-12-09, the push gate that published this branch, at `10eaba317` · the installed pre-push hook → the same script with `--push-base`/`--jobs 1`, the four network steps skipped as its own contract allows · `PASS — 22 step(s) in 1542s`, and its `dimension-regression` range step answered green on this branch's own range.
- **P5** — 2026-12-09, the differential re-run at the final head and the four gate runs recorded above; the ledger closed with O1–O8 `verified` and O9 named open · `ec4b7a30c`.
- **L3** — 2026-12-09, the owner's correction request, verbatim (the batch this unit runs under):
  ```
  Apply to this repository: triage and fix those that deserve to fix but understand the context before fix and check you haven't broke another different thing, if you have done, start the loop again until you fixed full symbol/related stuff
  ```
- **F1** — 2026-12-09, the first correction batch on the `external-verify.md` receipt (NEEDS-DECISION: B1, B2; advisories A1–A3) folded at `a5bba0ff0`: **B1** this section's Retirements receipt now records what its own command returns — `rg -c 'readTree\(' …` matches 2 (the helper's definition line and the single unit-doc call), not 1; **B2** unit 886's known-issue bullet carries a dated supersession note naming #893 instead of asserting the retired read as current; **A3** the Non-functional requirements performance row names the shipped `git show` probe (existence from its exit status) instead of the `git cat-file -e` probe PE-004 proposed; **A2** the module header and this section's Future cost now say the filesystem reads left are the evidence leg's and name `unitDocsUnder`'s `readdirSync`, instead of "exactly one tree read". **A1 wontfix, dated:** `verify`'s three `receipt-malformed-head` violations are ambient — 179 of the 201 fix SPECs fail the same way and no gate step runs `verify` — so they earn no edit here. Scope: receipts and prose only; the read logic, the report block and the exit contract are untouched.
- **E9** — 2026-12-09, the blockers-only recheck after `F1` · `bun test scripts/dimension-regression.test.mjs` · exit 0 · `23 pass · 0 fail`; `phase-lint` on this doc · exit 0 · `verdict PASS`, fingerprint `e1146a788937625723967f5627c2d1a0a27a4e57dc7f0082e4b5a116efd1a2d6` unchanged; `phase-lint docs/fix/886-dimension-regression-refusal/SPEC.md` · exit 0 · `verdict PASS`; `docs-generate --check` · exit 0 · `3 checked · 0 missing · 0 stale · 0 orphaned`, roadmap `unchanged`; `verify` · exit 2 with exactly the three pre-existing `receipt-malformed-head` violations and no ac-hash violation (A1's ambient class, unchanged); `rg -c 'committed head' …` → module 2 / README 1 and `rg -n 'head-side' …` → exit 1 (O7 intact); `rg -c 'existsSync' …` → 1 (the second Retirements receipt intact); the four-fixture differential (committed drop, mirror, carrier deletion, clean tree) byte-identical to the pre-batch run — justifies: no obligation status moved and no behaviour changed, so O1–O9 stay `verified`.
- **G7** — 2026-12-09, the whole gate after the correction batch, at `c198b0b31`, the five ambient embedding variables unset · `bun scripts/local-gate.mjs` · exit 0 · `PASS — 22 step(s) in 1240s`, every step `exit 0` — `root-suite`, `crate-suite-bun`, `crate-suite-node`, `schema-node-compat`, `pi-node-compat`, `pi-compat-guard`, `unit-lineage`, `dimension-regression` among them; O9's validator re-runs green here. Disclosed, not hidden: one earlier attempt at the same head reded **only** on `crate-suite-bun` → `doc.structure.test.mjs` `SUITE TIMEOUT` at its declared 360 s wall with 19/19 passing inside (known issue 4, three concurrent gates on this box), and the same suite re-run standalone in the foreground on the same bytes was `19 pass · 0 fail` in 242 s — environmental, not a regression of this batch.

## Next

The PR is open (#901) and
the ledger is closed: every obligation row is `verified`. The next action is the
owner's external verify and merge; the merge settles this row to `done · [#901]`
through the roadmap writer, and the `## Log` gains the `R` line the review pass
produces.

## References

- Issue [#893](https://github.com/gtrabanco/agentic-workflow/issues/893) —
  `Closes #893`.
- PR #901.
- `docs/fix/886-dimension-regression-refusal/SPEC.md` — the unit that gave the
  evidence and decision legs the published side and recorded this asymmetry as a
  known pre-existing issue.
- `docs/workflow/GATE_INVENTORY.md` — the gate's carrier and step.

## Branch

`fix/893-dimension-regression-working-tree-read`

## Depends on

none

## Regression scope

| Scenario | Proven by |
|---|---|
| A range whose head commit drops a dimension still refuses `dimension-dropped` with no `D` line | `bun test scripts/dimension-regression.test.mjs` (the drop cases, unchanged) |
| The `#886` three-state evidence leg still answers committed, uncommitted or none | `bun test scripts/dimension-regression.test.mjs` (the `#874` and uncommitted-evidence cases, unchanged) |
| A tree with no committed carrier still refuses `carrier-missing` (`#717`) | `bun test scripts/dimension-regression.test.mjs` (the `S7` absent-carrier case) |
| A range touching no review surface is still `not-applicable` | `bun test scripts/dimension-regression.test.mjs` (the CLI no-base case) |
| The step still runs inside the gate with the same argv and exit contract | `bun scripts/local-gate.mjs` |
