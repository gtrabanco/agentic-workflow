---
type: fix
scope: small
roadmap_summary: Issue [#806](https://github.com/gtrabanco/agentic-workflow/issues/806) (fix-now 2026-12-04, unit 801's delta re-review F12) — the red-first gate reads a pair's file-add commits only, so a commit that grows its sibling suite with new cases beside the implementation proves no red run; the gate gains a commit-level case rule from its own introducing commit forward.
---

# fix/806-red-first-in-file-additions

> Fix specification — one single unit document. The request is issue #806, quoted
> verbatim in `## Specs`; the planning ledgers are embedded below for this
> `small` unit, frozen at cut except `status`.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi-coding-agent","model":{"name":"deepseek-v4-flash","version":"deepseek-v4-flash"},"reasoning_effort":"high"}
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

`#806` — tracked issue in the project's forge. The PR closes it via `Closes #806`
in the body.

## Specs

Requirements, each numbered `S#` and quoting the issue's own words verbatim.

**S1 — a commit that grows the suite beside the implementation is a finding.**
> A red-first finding naming the suite and the commit when a commit that touches a script's implementation on the timeline **also adds test cases** to that script's sibling suite — treating in-file additions with the same evidence obligation as a new file: the red run must be proven, or the addition refused to a separate commit.

**S2 — today's behaviour is case-blind.**
> `verdict: PASS` — the gate's model of "the pair lands in one commit" is file-level, not case-level.

**S3 — the reproducer.**
> 1. Check out `ef18cdd40` (or any descendant — the introducing commits only move by later file adds).
> 2. Run `bun scripts/red-first.mjs`.
> 3. Observe `verdict: PASS`, while `git show ef18cdd40 -- scripts/corpus-delta-check.test.mjs` shows pure in-file case additions inside the implementation commit.

**S4 — the shape, and the design is the lane's.**
> The likely fix shape is a commit-level variant of the existing pair logic: when a commit's diff touches the implementation and adds assert-carrying lines (`/^(test\(|\s*assert\.)/`) to the sibling suite, emit a finding. The cutoff/grouping conventions the gate already uses (`introduced()`, the cutoff at `GATE_PATH`) should carry over — the design is the lane's to decide, not this report's.

**S5 — the re-judgment this correction owes.**
> A future correction here re-runs `bun scripts/red-first.mjs` and should also re-judge whether unit 801's F12 row can then close.

**S6 — the ask is the gate's blindness, not the historical instance.**
> this issue intentionally reports the **gate blindness**, not the historical instance.

### Correction batch specs (2026-12-05)

The external verifier's delta receipt (head `7127ea9c`, `external-verify.md`)
returned 0 blockers and 3 advisories; the owner then ordered one
triage-and-fix pass. These specs continue the unit's own `S#` sequence — the
numbered request in the batch's chat was `S1..S4`, mapped here as `S7` (its
two process lines), `S11` and `S12`, with the three advisories cut as `S8`–`S10`
(unit 269 is the precedent: verify findings become specs, quoted verbatim).

**S7 — triage the receipt's findings in context and fix the ones that deserve it.**
> "triage and fix those that deserve to fix"
> "understand the context before fix"

**S8 — fold advisory 1: `docs/workflow/CLI.md:70` stops naming `scripts/red-first.mjs` as the enforcer of IR4 for `packages/` pairs.**
> (advisory 1) docs/workflow/CLI.md:70 claims a packages/ command-suite pair is enforced by scripts/red-first.mjs, but the gate enumerates only scripts/ (scripts/red-first.mjs:161-162): pre-existing at base (file unchanged since fb8680d), already disclosed by this unit's journal (b1698292d) as a raised-not-actioned follow-up — not change-caused.
> Reproducer (RED before the fix): `rg -n 'enforced by .scripts/red-first\.mjs' docs/workflow/CLI.md` exits 0 at `:70`; after the fix it exits 1.

**S9 — fold advisory 2: the `test-deletion-authority@1` boundary row scopes red-first to new pairs and case additions.**
> (advisory 2) skills/unit-lane/references/TESTS.md:114 (test-deletion-authority@1 boundary row) characterizes red-first as governing "new pairs" — complete at base, now under-describes the widened scope, but stays literally true (pairs are still governed), asserts no exclusivity, and the row's operative rule (deletion ≠ exception to red-first) is unaffected — smallest action: /aw-local-apply widen or drop the parenthetical.
> Reproducer (RED before the fix): `rg -n 'governs new pairs,' skills/unit-lane/references/TESTS.md` exits 0 at `:114`; after the fix it exits 1.

**S10 — fold advisory 3: IR4's statement keeps the qualifier `new` on its pair clause.**
> (advisory 3) AGENTS.md:220 IR4 row drops base's qualifier "new" from the pair clause ("a new script's suite" → "a script's suite") — examined: the qualifier survives unchanged at AGENTS.md:302 ("A new script ships its sibling suite") and docs/workflow/GATE_INVENTORY.md:121 ("a new script's suite"), the row's owner/materialization pointers carry scope, and the case half is purely additive — consistency advisory, no modality flip, not a blocker.
> Reproducer (RED before the fix): `rg -n "a new script's suite lands in its own commit" AGENTS.md` exits 1; after the fix it exits 0.

**S11 — no touched command changes output or exit that nobody asked to change.**
> "check you haven't broke another different thing"

**S12 — the related cluster ends fixed, not half-fixed; a regression starts the loop again.**
> "if you have done, start the loop again until you fixed full symbol/related stuff"

## Acceptance criteria

One observable, testable criterion per correction-batch `S#`, each naming the
check that proves it (the issue's `S1`–`S6` keep their task validators above;
this unit's re-cut shape carries `## Specs` as the request home, and this
section is the per-criterion anchor the reviews read).

- **AC-S7 (S7)** — every receipt advisory carries a triage verdict and each
  fix's context is a sampled PE row — proved by the `S8`–`S10` blocks each
  carrying its verdict-bearing heading, by PE-009–PE-013 each carrying a
  `source` cell, and by the handoff block.
- **AC-S8 (S8)** — `docs/workflow/CLI.md` no longer claims
  `scripts/red-first.mjs` enforces IR4 for `packages/` pairs — proved by
  `rg -n 'enforced by .scripts/red-first\.mjs' docs/workflow/CLI.md` exiting 1
  and `rg -n 'enforces it for .scripts/. pairs only' docs/workflow/CLI.md`
  exiting 0 (R1 RED → E9 GREEN).
- **AC-S9 (S9)** — the `test-deletion-authority@1` boundary row scopes
  red-first to new pairs and case additions, keeping the block's row shape —
  proved by `rg -n 'governs new pairs,' skills/unit-lane/references/TESTS.md`
  exiting 1 and
  `rg -n 'governs new pairs and case additions' skills/unit-lane/references/TESTS.md`
  exiting 0 (R2 RED → E9 GREEN).
- **AC-S10 (S10)** — IR4's statement carries `new` again and the guide stays
  inside its budget — proved by
  `rg -n "a new script's suite lands in its own commit" AGENTS.md` exiting 0
  and `bun scripts/check-skill-context.mjs --documents` exiting 0 at the
  re-pinned estimate (R3 RED → E9/E10 GREEN).
- **AC-S11 (S11)** — no touched command changed output or exit except the
  declared AGENTS.md estimate re-pin — proved by the Log's before/after
  differential pair (E11) and `bun scripts/local-gate.mjs` exiting 0 with the
  embeddings env scrubbed (G2).
- **AC-S12 (S12)** — the red-first scope-claim cluster re-sweeps clean on live
  surfaces, with dated history dispositioned — proved by O15's validator
  exiting 1 and the sweep/disposition line in the Log (E12).

## Impact

- `scripts/red-first.mjs` — gains the commit-level case rule beside the existing
  pair rule. Its stdout block gains one header field naming the case cutoff: a
  report that hid which half of the timeline is enforced would be the same
  blindness one level up, so the field is a declared output change (S4)
  pinned by the suite, not a silent diff.
- `scripts/red-first.test.mjs` — the fixture corpus gains the case-level
  scenarios; the suite's head tag keeps its declared obligations.
- `AGENTS.md` — `IR4`'s statement and the working-rules bullet that owns the
  sibling rule now state the case-level obligation (`IR11`'s one owner: the
  mechanism lives in the gate, the statement here). The guide sits at its exact
  budget boundary, so this re-pins it with its recorded `sources` row.
- `docs/workflow/GATE_INVENTORY.md` — the `red-first-ordering` row's statement
  and token currently describe the file-level rule only; both are updated, or
  the inventory keeps publishing a false claim about a gate it owns.
- `skills/unit-lane/references/TESTS.md` — the tests-step checklist cell that
  asks about a new pair gains the in-file addition it must also ask about; the
  rule itself stays cited, never restated.
- `.changeset/` — `skills/` is `version-parity-gate.mjs`'s content trigger, so
  the touched skill surface ships an intent file.
- `docs/generated/units.md` — regenerated by `scripts/docs-generate.mjs`, never
  hand-written.

## Surfaces

- `scripts/`
- `docs/workflow/`
- `skills/unit-lane/`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `scripts/red-first.mjs` stdout | one extra header field (`case rule from <sha>`) consumed by nobody but the suite and a human reader | pinned by `scripts/red-first.test.mjs` |
| root gate (`scripts/local-gate.mjs` → `run-root-suite.mjs`) | the existing suite keeps discovering the new cases with no registration step | `scripts/run-root-suite.mjs` (unchanged, discovered by existing) |
| `docs/workflow/GATE_INVENTORY.md` row `red-first-ordering` | statement + token re-pointed at the case rule | same file |

## Non-functional requirements

The charter declares no `Standing requirements` list; each row is answered from
the request and the repository's own rules, or `n/a`.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| `n/a` — a11y, i18n-and-copy | nothing user-facing | `n/a` — a repo script and repo docs; no rendered surface |
| observability | the gate's report | covered — the header names both cutoffs, so a grandfathered half is visible |
| security-by-default | the gate | `n/a` — read-only git plumbing; no network, no input but argv |
| error states | the gate | covered — the pair cutoff stays fail-closed (`usage`, exit 2); an unreachable case cutoff degrades to an inactive rule and says so |

## Retirements

Nothing is retired. The pair rule keeps owning file-level ordering and this unit
adds case-level ordering beside it, so no line of `scripts/red-first.mjs` is
subsumed: the `introduced()`/`after()` pair path and its five #382 fixtures stay
byte-identical in behaviour, and `scripts/structural-sibling-pins.test.mjs` keeps
owning pair *existence*. `docs/fix/382-red-first-commits/SPEC.md`'s `S5` ("no
per-hunk ordering enforcement") is superseded in scope by S1 of this unit — a
merged unit doc is history, never rewritten (`IR6` applies to surfaces, not to
records), so the supersession is recorded here and in `decisions.md`.

## Non-goals

- No retroactive enforcement over published history (`S6`, `IR2`): the rule runs
  from its own introducing commit forward. Measured reason: 99 (commit, script)
  pairs in the 4076 commits after the pair cutoff already carry in-file case
  additions, and no one may rewrite those hashes to repair them.
- No syntax-level test analysis: the rule counts *added case lines*, never
  whether an assertion is meaningful.
- No enforcement outside `scripts/`: the block in
  `skills/execute-phase/references/TEST_IMPACT.md` keeps `scripts/`'s scope as
  unit 382's `## Future` left it.
- No new flag, no new verdict, no warning tier: the gate keeps `PASS`/`FAIL` and
  its exit codes.

## Risk tier

- **Tier** — `standard` · **Task Size** — understood + contained + resumable from the diff
- **Named high-risk item** — none — not a high-tier unit

The tier is not copied from `runner ceremony tier classify` because that command
reads a *diff base*, and this unit's diff did not exist when the ledgers were
cut; the classification is left to the executor's own `runner` run rather than
invented here. Paths touched are a repo script, its suite and documentation.

## Future

none — the issue defers nothing.

## Future cost

- Every commit that adds a case line to a `scripts/*.test.mjs` must land that
  case **alone**, before the implementation commit that satisfies it. Binds
  every author of a repo script from this unit's implementation commit forward.
- The case cutoff is a pickaxe over `scripts/red-first.mjs`: deleting the marker
  literal, or squashing the commit that introduced it, moves the cutoff and
  re-grandfathers what the rule covered. Binds whoever edits that file's history.

## Applicable tests

`bun test scripts/red-first.test.mjs` (the fixture corpus, bun-first with the
`node --test` fallback), `bun scripts/red-first.mjs` on the shipped tree,
`bun scripts/local-gate.mjs` (the root gate), plus the differential run of the
base commit's gate against the change's on the same history.

## Known pre-existing issues

- `#382` / `docs/fix/382-red-first-commits/SPEC.md` S5 declared that in-file
  additions to an existing pair get no deterministic enforcement. `affects` this
  unit directly: that declaration is the scope S1 corrects, and the correction is
  recorded here rather than by editing a merged record.
- Same class, unrepaired by design: the 99 pre-existing in-file additions
  measured at cut (`PE-002`). `affects` this unit's cutoff decision (`D1`),
  `does-not-affect` the forward rule.
- Unit `801-delta-corpus-pins` F12 — the instance this issue was filed from.
  `affects` S5's re-judgment only; the row is already closed by its persisted
  upstream routing and M is not reopened here.

## Tasks

Dependency-topological, smallest within a ready set; one phase = one commit;
red-first ordering per the repository's own rule (the suite lands alone, observed
red, before its implementation).

- P1 — RED: extend `scripts/red-first.test.mjs` with the case-level corpus — a commit after the case cutoff that grows the suite beside the implementation fails; a suite-only commit passes; an implementation-only commit passes; the rule's own introducing commit is never a finding; a brand-new pair yields one pair finding and no duplicate case finding; a structural suite stays out of scope — the suite lands alone and fails against the pair-only gate
  (validator: `bun test scripts/red-first.test.mjs` exits 1, the new cases failing on the missing case rule)
  (Implements: S1, S2, S3, S4)
  - Relevant files: scripts/red-first.test.mjs
- P2 — GREEN: implement the case rule in `scripts/red-first.mjs` — the pickaxe-derived case cutoff, the added-case-line detection over the implementation commit's own diff, the pair-finding de-duplication, the header field, and the degraded inactive state when the cutoff is unreachable
  (validator: `bun test scripts/red-first.test.mjs` exits 0; `bun scripts/red-first.mjs` prints `verdict: PASS` and its header names the case cutoff)
  (Implements: S1, S2, S4)
  - Relevant files: scripts/red-first.mjs
- P3 — Docs currency: `AGENTS.md` (`IR4` statement + the working-rules bullet), `docs/workflow/GATE_INVENTORY.md` (`red-first-ordering` statement + token), `skills/unit-lane/references/TESTS.md` (the tests-step checklist cell), the guide's budget re-pin, and the `.changeset/` intent
  (validator: `bun scripts/check-skill-context.mjs --documents` exits 0; `bun scripts/prose-gate-inventory.test.mjs` exits 0; `bun scripts/lint-changeset.mjs` exits 0)
  (Implements: S1)
  - Relevant files: AGENTS.md, docs/workflow/GATE_INVENTORY.md, skills/unit-lane/references/TESTS.md, docs/workflow/SKILL_CONTEXT_BUDGETS.json, .changeset/
- P4 — Regression: the base commit's gate and this change's gate over the same history, the touched-route suite, and the generated projection
  (validator: `bun scripts/test-route.test.mjs` exits 0; `bun scripts/docs-generate.mjs --check` exits 0; the differential run reports the header field as the only difference)
  (Implements: S1, S2)
  - Relevant files: scripts/red-first.mjs, docs/generated/
- P5 — Verification: the whole behaviour plus S5's re-judgment recorded
  (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S2, S3, S4, S5, S6)
  - Relevant files: docs/fix/806-red-first-in-file-additions/
- P6 — Fold the three triaged advisories: `docs/workflow/CLI.md:70` names the
  gate's true scope for `packages/` pairs; the `test-deletion-authority@1`
  boundary row in `skills/unit-lane/references/TESTS.md` widens to case
  additions; IR4 restores the qualifier `new` with the guide's `estimateMax`
  re-pinned to the measured boundary.
  (validator: `rg -n 'enforced by .scripts/red-first\.mjs' docs/workflow/CLI.md` exits 1; `rg -n 'governs new pairs,' skills/unit-lane/references/TESTS.md` exits 1; `rg -n "a new script's suite lands in its own commit" AGENTS.md` exits 0; `bun scripts/check-skill-context.mjs --documents` exits 0)
  (Implements: S7, S8, S9, S10)
  - Relevant files: docs/workflow/CLI.md, skills/unit-lane/references/TESTS.md, AGENTS.md, docs/workflow/SKILL_CONTEXT_BUDGETS.json
- P7 — Verify differentially and close the batch: before/after command
  snapshots compared, the deterministic gates re-run, the obligations flipped
  on their foreground runs, the receipt and journal fragment landed.
  (validator: `bun scripts/local-gate.mjs` exits 0 with the embeddings env scrubbed, and the Log carries the differential pair plus each `command: observed result`)
  (Implements: S11, S12)
  - Relevant files: docs/fix/806-red-first-in-file-additions/
- P8 — Fold the main-line exposure the first merge surfaced: the case rule
  grandfathers commits already published on `origin/main` (the working-rules
  bullet's own `IR2` clause, read against a live ref), keeping branch-side
  violations findings and the corpus untouched.
  (validator: `bun test scripts/red-first.test.mjs` exits 0 with the origin/main-exemption case passing; `bun scripts/red-first.mjs` exits 0 with `verdict: PASS` on the merged shipped tree)
  (Implements: S11)
  - Relevant files: scripts/red-first.mjs, scripts/red-first.test.mjs

### Planning evidence

Column order and vocabularies are owned by
`skills/pre-execution-review/references/LEDGERS.md` §2 (Planning evidence).

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | known | The gate derives each pair's evidence from the two files' `--diff-filter=A` add commits and reads no per-commit content, so an in-file case addition is invisible to it | `scripts/red-first.mjs:70-72` (`introduced()`), `:87-95` (the pair loop) | current | O1, O4 |
| PE-002 | known | Retroactive enforcement would redden the shipped tree: replaying the case rule over all 4076 commits after the pair cutoff `839c2f1` yields 99 (commit, script) hits | the cut-time measurement over `git log` (command and tally recorded in `decisions.md` D1) | current | D1, O4 |
| PE-003 | known | `git log -S<literal> --format=%H -- <path>` lists exactly the commits whose diff changed that literal's occurrence count, so a literal carried only by the case rule yields that rule's introducing commit with no stored SHA; the pair path's `git merge-base --is-ancestor` stays the ordering probe | `git log -S'…' --format=%H -- scripts/red-first.mjs` in a throwaway repo (the fixture corpus pins the shape); `scripts/red-first.mjs:104-107` | current | O4 |
| PE-004 | known | The fixture harness plants the gate's own source as a commit, so each fixture's gate commit is the case cutoff by construction and the "rule's own commit is never a finding" case is testable | `scripts/red-first.test.mjs:56-86` (`withRepo`, `gateCommit`) | current | O2, O3, O4 |
| PE-005 | known | The repository's suites assert through more than the issue's two shapes — `assert.equal`/`match`/`ok`/`deepEqual`/`doesNotMatch`/`notEqual`/`throws`, `it(`, `describe(`, bare `assert(` — so the case-line pattern must cover them or the rule stays blind to most additions | `rg -o '^\s*(it\|describe\|t\.test\|assert\.[a-zA-Z]+\|assert)\(' scripts/*.test.mjs \| sort \| uniq -c` → 4520 `assert.equal(`, 2948 `assert.match(`, 1375 `assert.ok(`, 1046 `assert.deepEqual(`, 294 `assert.doesNotMatch(`, 133 `assert.notEqual(`, 121 `it(`, 41 `assert.throws(`, 36 `describe(`, 5 `assert(` | current | O1, O2 |
| PE-006 | known | `AGENTS.md` sits at its exact budget boundary, so any added clause is a recorded re-pin, never a silent overrun | `bun scripts/check-skill-context.mjs --documents` → `AGENTS.md 806 lines / 250 machine / 556 prose / 17907 est`; `docs/workflow/SKILL_CONTEXT_BUDGETS.json` (`linesMax` 806, `proseLinesMax` 556, `estimateMax` 17907) | current | O9 |
| PE-007 | known | Touching `skills/` triggers the version-parity content gate, which accepts a valid `.changeset/*.md` intent instead of a package bump | `scripts/version-parity-gate.mjs:183-233` (the changeset route, `triggerPrefixes` containing `skills/`) | current | O9 |
| PE-008 | known | The historical instance is main's history, not a stale branch: `ef18cdd40` is reachable from this branch's HEAD | `git cat-file -e ef18cdd40` → present; `git merge-base --is-ancestor ef18cdd40 HEAD` → 0 | current | O4, O8 |
| PE-009 | known | `scripts/red-first.mjs` enumerates `scripts/` only (`git ls-files -- scripts` at :161, `startsWith("scripts/")` at :162) and it is the only ordering gate — the other `diff-filter` users (`residual-classify`, `path-guard`) are unrelated — so `docs/workflow/CLI.md:70`'s "enforced by `scripts/red-first.mjs`" is false for a `packages/` pair | `sed -n '161,162p' scripts/red-first.mjs`; `rg -ln 'diff-filter' scripts/ packages/` | current | O11 |
| PE-010 | known | `TESTS.md:114` sits inside the normative `test-deletion-authority@1` block declared by `normative-surfaces@1`, so the fix keeps the block's three-column row shape and changes cell prose only | `AGENTS.md` `normative-surfaces@1` row; `sed -n '107,115p' skills/unit-lane/references/TESTS.md` | current | O12 |
| PE-011 | known | `AGENTS.md` sits at its exact budget boundary (809 lines / 250 machine / 559 prose / 17,985 est), and an in-line statement edit moves no line — only `estimateMax` re-pins, to the measured value | `bun scripts/check-skill-context.mjs --documents` before/after; `docs/workflow/SKILL_CONTEXT_BUDGETS.json` | current | O13 |
| PE-012 | known | commit `60aa565fd` dropped IR4's qualifier `new` while adding the case clause, with no rationale in its message and none in `decisions.md` D1–D4 — the drop is incidental, not a recorded decision | `git show 60aa565fd -- AGENTS.md`; `docs/fix/806-red-first-in-file-additions/decisions.md` | current | O13 |
| PE-013 | known | the batch's changed paths (AGENTS.md, docs/workflow/CLI.md, skills/unit-lane/references/TESTS.md, the unit doc, the budgets manifest) intersect `DIMENSION_SURFACES` in no entry, so `dimension-regression` answers `not-applicable` for the batch range | `packages/agentic-workflow/src/dimension-regression/index.mjs:56-70`; `bun scripts/dimension-regression.mjs --base 7127ea9c` → `changed review surfaces 0` · `not-applicable` | current | O14 |
| PE-014 | known | main's `051b657` (13:31) and `f38564013` (13:28) each touch a script's implementation and add 8 case lines to its sibling suite in one commit, committed before the case cutoff's timestamp (15:48) on main's line — so they enter `4a147b492..HEAD` only when merged, main never ran the case rule, and `IR2` forbids rewriting them: the push refusal is the merge's semantic conflict, not a branch-side defect | `bun scripts/red-first.mjs` after the merge (the two FINDINGs); `git merge-base --is-ancestor <sha> origin/main`; `git log -1 --format='%ci'` both vs `4a147b492` | current | O16 |

### Obligations

Column order and vocabularies are owned by
`skills/pre-execution-review/references/LEDGERS.md` §2 (Obligations).

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 | a commit after the case cutoff that adds case lines to a script's sibling suite **and** touches that implementation is a finding naming the suite and the commit | P2 | P1, P2 | `scripts/red-first.mjs` | `bun test scripts/red-first.test.mjs` exits 0 with the case-addition fixture failing the gate | the case name and its FAIL verdict, in the Log | verified |
| O2 | S1 | a commit that adds case lines to a suite without touching its implementation passes — the red commit is the sanctioned shape | P2 | P1, P2 | `scripts/red-first.mjs` | `bun test scripts/red-first.test.mjs` exits 0 with the suite-only case passing | the case name, in the Log | verified |
| O3 | S1, S2 | a commit that touches an implementation and adds no case line passes — an implementation change alone carries no unproven case | P2 | P1, P2 | `scripts/red-first.mjs` | `bun test scripts/red-first.test.mjs` exits 0 with the implementation-only and comment-only cases passing | the case names, in the Log | verified |
| O4 | S4, S6 | the case cutoff is the rule's own introducing commit: that commit is never a finding and every earlier case addition is grandfathered; an unreachable cutoff leaves the rule inactive and says so in the header | P2 | P1, P2 | `scripts/red-first.mjs` | `bun test scripts/red-first.test.mjs` exits 0 with the grandfathering, own-commit and inactive-cutoff cases passing | the case names, in the Log | verified |
| O5 | S1 | a pair introduced in one commit after both cutoffs yields one pair finding and never a duplicate case finding for the same commit | P2 | P1, P2 | `scripts/red-first.mjs` | `bun test scripts/red-first.test.mjs` exits 0 with the pair-plus-cases fixture reporting exactly one finding | the case name and the one-finding assertion, in the Log | verified |
| O6 | S1, S4 | scope holds: a suite with no implementation sibling stays out of the rule, and so does any path outside `scripts/` | P2 | P1, P2 | `scripts/red-first.mjs` | `bun test scripts/red-first.test.mjs` exits 0 with the no-pair and out-of-`scripts/` cases passing | the case names, in the Log | verified |
| O7 | S1 | the gate stays read-only and byte-stable: two runs over the same history print the same block and write nothing | P2 | P1, P2 | `scripts/red-first.mjs` | `bun test scripts/red-first.test.mjs` exits 0 with the determinism case asserting identical stdout and an unchanged `git status --porcelain` | the case name, in the Log | verified |
| O8 | S3, S5 | the shipped tree's history still passes, and S5's re-judgment of unit 801's F12 is recorded with its outcome | P5 | P2, P5 | `scripts/red-first.mjs` + this unit's Log | `bun scripts/red-first.mjs` exits 0 with `verdict: PASS`, and the Log carries the F12 re-judgment line | the command's exit, its header and the judgment line, in the Log | verified |
| O9 | S1 | the rule and its carrier are stated once, and the budget, inventory and release-intent gates pass: `AGENTS.md`, `docs/workflow/GATE_INVENTORY.md`, `TESTS.md`'s checklist cell, the guide re-pin, the changeset | P3 | P3 | `AGENTS.md` + `docs/workflow/GATE_INVENTORY.md` + `skills/unit-lane/references/TESTS.md` | `bun scripts/check-skill-context.mjs --documents` exits 0; `bun scripts/prose-gate-inventory.test.mjs` exits 0; `bun scripts/lint-changeset.mjs` exits 0 | the three exits and the re-measured guide figures, in the Log | verified |
| O10 | S1 | nothing that passed before regresses: the five #382 pair fixtures, the touched route, the generated projection and the root gate stay green | P4 | P4, P5 | repo | `bun scripts/local-gate.mjs` exits 0 | the gate tally, in the Log | verified |
| O11 | S8 | `docs/workflow/CLI.md` no longer claims `scripts/red-first.mjs` enforces IR4 for `packages/` pairs; the sentence names the gate's true scope | P6 | P6 | docs/workflow/CLI.md | `rg -n 'enforced by .scripts/red-first\.mjs' docs/workflow/CLI.md` exits 1 and `rg -n 'enforces it for .scripts/. pairs only' docs/workflow/CLI.md` exits 0 | both exits and the corrected line, in the Log (E9) | verified |
| O12 | S9 | the `test-deletion-authority@1` boundary row scopes red-first to new pairs **and** case additions, keeping the block's row shape | P6 | P6 | skills/unit-lane/references/TESTS.md | `rg -n 'governs new pairs,' skills/unit-lane/references/TESTS.md` exits 1 and `rg -n 'governs new pairs and case additions' skills/unit-lane/references/TESTS.md` exits 0 | both exits and the corrected cell, in the Log (E9) | verified |
| O13 | S10 | IR4's statement carries the qualifier `new` on the pair half, aligned with `GATE_INVENTORY.md` and the working-rules bullet, and the guide's budget re-pins to the measured boundary | P6 | P6 | AGENTS.md | `rg -n "a new script's suite lands in its own commit" AGENTS.md` exits 0 and `bun scripts/check-skill-context.mjs --documents` exits 0 | the matching line and the measurement, in the Log (E9, E10) | verified |
| O14 | S11 | no regression: every touched deterministic command keeps its base exit and output except the declared AGENTS.md estimate re-pin, and the full gate stays green | P7 | P7 | repo | `bun scripts/local-gate.mjs` exits 0 with the embeddings env scrubbed and `bun scripts/dimension-regression.mjs --base 7127ea9c` exits 0 with `not-applicable` | the before/after differential pair, the gate tally and the dimension verdict, in the Log (E11, E13, G2) | verified |
| O15 | S12 | the red-first scope-claim cluster re-sweeps clean on live surfaces: no surface carries the stale pair-only/file-level forms the batch fixed, and dated history stays dispositioned | P7 | P7 | repo | `rg -n -e 'governs new pairs,' -e 'enforced by .scripts/red-first\.mjs' -e "a script's suite lands in its own commit" AGENTS.md docs/workflow/ skills/` exits 1 (no match) | the sweep's exit and empty output plus the disposition list, in the Log (E12) | verified |
| O16 | S11 | the merged tree passes its own gate: a commit already published on `origin/main` is grandfathered by the bullet's `IR2` clause, while a branch-side violation stays a finding | P8 | P8 | scripts/red-first.mjs | `bun test scripts/red-first.test.mjs` exits 0 with the origin/main-exemption case passing and `bun scripts/red-first.mjs` exits 0 with `verdict: PASS` | the case name, both exits and the shipped header, in the Log (E14, E15) | verified |

## Triaged steps

> The machine's authoritative step list; the lane never re-derives or reorders it.
> `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-route --triage 806`,
> run against this cut, printed the block below verbatim. This unit is applied
> inline (the owner's local, unpublished workflow), so the relay offer in the
> addendum is not taken.

```text
TRIAGE — 806 (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/806-red-first-in-file-additions
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/806-red-first-in-file-additions/ (charter → docs/fix/806-red-first-in-file-additions/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 806-red-first-in-file-additions P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/806-red-first-in-file-additions/status.md then dispatch_relay(packet: ".agentic-workflow/relays/806-red-first-in-file-additions", leg: "1") as the final action · legs: 6 = 5 phases + 1 coherence review
```

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-05, issue #806, verbatim:
  ```
  ### What's broken

  `scripts/red-first.mjs` derives each `scripts/<script>.mjs` / `scripts/<script>.test.mjs` pair's red-first evidence from the commits that **added** the two files (`git log --diff-filter=A`) and compares those introducing commits: it refuses one-commit pairs, implementation-before-suite pairs and diverged pairs. It never reads **test cases added to an already-introduced suite** in a later commit, so when an implementation commit also grows its sibling suite with new assertions, the gate reports `verdict: PASS` while the new cases never ran red before their code existed. IR4's evidence obligation — the suite lands alone, observed failing, before the implementation — is then unprovable for exactly the additions most likely to be shipped together with the fix they test, and for the additions least distinguishable from a case written to pass (the IR3 adjacency).

  ### Detected in

  Unit 801-delta-corpus-pins (issue #799, PR #805), the relay's delta re-review on 2026-12-04, finding F12: commit `ef18cdd40` added two range-rule cases to `scripts/corpus-delta-check.test.mjs` **in the same commit** that implemented their rule in `scripts/corpus-delta-check.mjs`. `bun scripts/red-first.mjs` → `verdict: PASS` at that head. The re-review caught it by reading the diff's intent — the person-run review layer, not the machine gate that owns the ordering property. The in-place repair (a re-cut of `ef18cdd40` into a test-only + implementation pair) was declined because the branch was already published (IR2), so this issue is the disposition.

  ### Reproduction steps

  1. Check out `ef18cdd40` (or any descendant — the introducing commits only move by later file adds).
  2. Run `bun scripts/red-first.mjs`.
  3. Observe `verdict: PASS`, while `git show ef18cdd40 -- scripts/corpus-delta-check.test.mjs` shows pure in-file case additions inside the implementation commit.

  ### Expected behaviour

  A red-first finding naming the suite and the commit when a commit that touches a script's implementation on the timeline **also adds test cases** to that script's sibling suite — treating in-file additions with the same evidence obligation as a new file: the red run must be proven, or the addition refused to a separate commit.

  ### Actual behaviour

  `verdict: PASS` — the gate's model of "the pair lands in one commit" is file-level, not case-level.

  ### Notes for triage

  - The likely fix shape is a commit-level variant of the existing pair logic: when a commit's diff touches the implementation and adds assert-carrying lines (`/^(test\(|\s*assert\.)/`) to the sibling suite, emit a finding. The cutoff/grouping conventions the gate already uses (`introduced()`, the cutoff at `GATE_PATH`) should carry over — the design is the lane's to decide, not this report's.
  - Related instance, same class: the same commit family (`8841b5b94`/`ef18cdd40`, unit 801) is what the review actually flagged; this issue intentionally reports the **gate blindness**, not the historical instance.
  - A future correction here re-runs `bun scripts/red-first.mjs` and should also re-judge whether unit 801's F12 row can then close.
  ```
- **P1** — 2026-12-05, the unit cut and the ledgers frozen (S1–S6, O1–O10,
  PE-001–PE-008, D1–D4, the triage block) · `18d543366`.
- **D1** — 2026-12-05, the case rule runs from its own introducing commit forward;
  owner doc `AGENTS.md` (`decisions.md` D1, `PE-002`, `IR2`).
- **P2** — 2026-12-05, the RED corpus: nine cases added to
  `scripts/red-first.test.mjs` alone · `1f93f59b0`.
- **E1** — 2026-12-05, `bun scripts/run-root-suite.mjs --jobs 1 scripts/red-first.test.mjs`
  at `1f93f59b0` · exit 1 · `FAIL scripts/red-first.test.mjs (20.1s)`, 14 pass / 4 fail,
  every failure an assertion: the two case-addition cases and the determinism case
  expect a `FAIL` verdict the pair-only gate never prints, and the shipped-history
  case expects a header field the gate does not emit.
- **P3** — 2026-12-05, the case rule in `scripts/red-first.mjs`: the pickaxe cutoff,
  the added-case-line count, the pair de-duplication, the header field and the
  inactive fail-safe · `4a147b492`.
- **E2** — 2026-12-05, `bun scripts/run-root-suite.mjs --jobs 1 scripts/red-first.test.mjs`
  · exit 0 · `PASS scripts/red-first.test.mjs (31.6s)`.
- **E3** — 2026-12-05, `bun scripts/red-first.mjs` · exit 0 ·
  `red-first — 78 pair(s) · 53 after the cutoff · cutoff 839c2f1 · case rule from 4a147b4` /
  `red-first: 0 finding(s)` / `verdict: PASS`.
- **E4** — 2026-12-05, the S3 reproducer replayed in a throwaway repository
  (`mktemp -d`, the gate planted as its own cutoff commit, a test-first pair, then
  `ef18cdd40`'s shape — implementation and two new cases in one commit) · exit 1 ·
  `FINDING scripts/corpus-delta-check.mjs — scripts/corpus-delta-check.test.mjs adds 4 case line(s) in the implementation's commit (9ee20af): no red run proven`;
  the same head with that commit removed · exit 0 · `verdict: PASS`.
- **E5** — 2026-12-05, differential: the base commit's gate and the change's gate
  over the shipped history (`bun <base scripts/red-first.mjs> --repo .` vs
  `bun scripts/red-first.mjs`) · both exit 0 · the only difference is the declared
  header field `· case rule from 4a147b4` (D4); every other byte identical.
- **P4** — 2026-12-05, the inactive-cutoff case pins the fail-safe; it asserts a
  header field the pre-change gate never prints, so its red run is observable
  against that gate: `git archive 360e897cc` + this suite → `✖ a tree whose history
  cannot answer the case cutoff says the rule is inactive (O4)`, 14 pass / 5 fail ·
  `7dc183fb7`.
- **D2** — 2026-12-05, the case-line pattern covers `test(`, `it(`, `describe(`,
  `assert.` and bare `assert(` (`decisions.md` D2, `PE-005`) — the issue's two
  shapes are a subset of the repository's measured corpus.
- **P5** — 2026-12-05, the docs surface: `AGENTS.md` `IR4` + the working-rules
  bullet, `GATE_INVENTORY.md`'s `red-first-ordering` row, `TESTS.md`'s checklist
  cell, the guide re-pin (809 lines / 559 prose / 17,985 est) and the changeset ·
  `60aa565fd` + `300486d23`.
- **E6** — 2026-12-05, docs gates: `bun scripts/check-skill-context.mjs --documents`
  · exit 0 · `PASS context documents: 8 budgeted documents` (AGENTS.md 809/250/559/17985);
  `bun scripts/check-skill-context.mjs --routes` · exit 0 · `PASS route budgets: 14 routes`;
  `bun scripts/prose-gate-inventory.test.mjs` · exit 0 · PASS (0.5s);
  `bun scripts/lint-changeset.mjs` · exit 0 · `ok 806-red-first-in-file-additions.md`;
  `bun scripts/version-parity-gate.mjs --content` · exit 0 · `VERDICT: PASS`.
- **D3** — 2026-12-05, the S5 re-judgment: unit 801's F12 cannot close on this gate —
  `ef18cdd40` sits before the case cutoff by D1, and the gate keeps answering
  `verdict: PASS` for it (E3). The row stays closed by its persisted upstream routing
  (`workflow` · `report-only`, routed to #806), which is the disposition D7 of unit 801
  recorded; no row is reopened, and the blindness it reported is closed forward (E4).
- **E7** — 2026-12-05, `bun scripts/local-gate.mjs` in this session's ambient
  environment · exit 1 · `crate-suite-bun` red on `test/doc.query.test.mjs` and
  `test/doc.hybrid.test.mjs` — both assert `unavailable-embeddings-not-configured`
  for a fixture that "configures no provider", and this host exports
  `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` + `NAN_API_KEY`, so the answer was
  `unavailable-embeddings-not-indexed`. Unrelated to this change (no path under
  `packages/` is touched, and both suites pass 53/53 with those variables unset);
  reported rather than excused.
- **G1** — 2026-12-05, HEAD bbbad2f7b6858f87d53b8ce0fd576c1eac2766ad, `bun scripts/local-gate.mjs`
  with that ambient embeddings environment unset · exit 0 ·
  `local-gate: PASS — 21 step(s) in 503s`
  (root-suite exit 0 in 175s, crate-suite-bun exit 0 in 113s, crate-suite-node exit 0
  in 158s, runner-subcommands 80 names).
- **E8** — 2026-12-05, `bun scripts/dimension-regression.mjs --base 360e897cc` (the
  push range's own gate — this unit touches one review surface,
  `skills/unit-lane/references/TESTS.md`, so the range owes a recorded
  re-verification run) · first run `verdict refused` with
  `missing-reverification-evidence` (no `## Log` line citing the run existed yet);
  after this line, `verdict clean`, `base 22 dimensions` / `head 22 dimensions`,
  `evidence docs/fix/806-red-first-in-file-additions/SPEC.md`, no dimension
  dropped.
- **E9** — 2026-12-05, the correction batch's frozen-failure corpus, RED→GREEN
  in the foreground. RED at `7127ea9c` + the receipt edit (before C1):
  `rg -n 'enforced by .scripts/red-first\.mjs' docs/workflow/CLI.md` → exit 0
  (`:70`); `rg -n 'governs new pairs,' skills/unit-lane/references/TESTS.md` →
  exit 0 (`:114`); `rg -n "a new script's suite lands in its own commit" AGENTS.md`
  → exit 1 (qualifier absent). GREEN at `dc56c02b7`: the same three → exits 1,
  1, 0, plus the positive forms `rg -n 'enforces it for .scripts/. pairs only'
  docs/workflow/CLI.md` → exit 0 and
  `rg -n 'governs new pairs and case additions' skills/unit-lane/references/TESTS.md`
  → exit 0.
- **E10** — 2026-12-05, the budget re-pin: `bun scripts/check-skill-context.mjs
  --documents` immediately after the IR4 edit → exit 0 line reading
  `FAIL context documents: AGENTS.md: estimate 17986 > 17985` (the manifest was
  still the old ceiling); after `estimateMax` re-pinned 17,985 → 17,986 with its
  own sources row → exit 0, `PASS context documents: 8 budgeted documents`,
  AGENTS.md `809 / 250 / 559 / 17986`; `--routes` → exit 0,
  `PASS route budgets: 14 routes`.
- **E11** — 2026-12-05, the S11 differential: the same command set
  (`check-skill-context --documents/--routes`, `red-first`,
  `docs-generate --check`, `lint-changeset`, `version-parity-gate --content`,
  `dimension-regression --base 7127ea9c`, and the prose-gate-inventory,
  restatement-sweep, normative-drift, inviolable-rules and unit-doc-contract
  suites) run at `7127ea9c` + the receipt edit (before) and at `dc56c02b7`
  (after): every exit identical, output differs only in (a) the declared
  AGENTS.md estimate `17985 → 17986`, (b) version-parity's range echo (`head`
  sha and `changed files: 15 → 16` — `docs/workflow/CLI.md` joins the range;
  its verdict stays `PASS`), (c) per-test millisecond timings. Nothing else
  moved.
- **E12** — 2026-12-05, the S12 re-sweep:
  `rg -n -e 'governs new pairs,' -e 'enforced by .scripts/red-first\.mjs' -e "a script's suite lands in its own commit" AGENTS.md docs/workflow/ skills/`
  → exit 1 (no match). Dated-history carriers dispositioned, never rewritten:
  `docs/pre-spec/2026-12-04-819-fold-ledger-lines-recompute.md:20` (a 2026-12-04
  planning record whose blast radius routes the blindness to this issue),
  `docs/fix/382-red-first-commits/planning-obligations.md:12` (the pair-era
  ledger of the gate this unit extends), `docs/features/801-delta-corpus-pins/SPEC.md`
  D7 (superseded by F20's routing; unit history). Examined, not defective:
  `skills/execute-phase/SKILL.md:163`, `docs/workflow/FEATURE_WORKFLOW.md:67`,
  `skills/unit-lane/references/IMPLEMENT.md:65` (citation-style, still-true pair
  statements deferring to the guide; execute-phase's wording is the recorded
  decision `300486d23`), `docs/ROADMAP.md` #806 row (the issue's bug statement
  against main, status `pending`).
- **E13** — 2026-12-05, `bun scripts/dimension-regression.mjs --base 7127ea9c`
  · exit 0 · `changed review surfaces 0` · `verdict | not-applicable` (PE-013:
  no batch path intersects `DIMENSION_SURFACES`), identical before and after
  the fixes (E11).
- **G2** — GATE-RAN | HEAD `dc56c02b7` | `env -u NAN_API_KEY -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_* bun scripts/local-gate.mjs` | exit 0 | `local-gate: PASS — 21 step(s) in 501s`. The evidence commit that follows is docs-only (Log lines and status cells) and was re-checked by the unit-shaping suites (`spec-by-reference`, `unit-doc-contract`, `relevant-files`) after the edit; no manifest digest is quoted on purpose — this line lives inside the bytes the gate signs.
- **E14** — 2026-12-05, the push refusal and its diagnosis: `git push origin fix/806-red-first-in-file-test-additions` → exit 1, the pre-push hook's `local-gate: FAILED at root-suite` carrying `red-first: 2 finding(s)` — `FINDING scripts/corpus-delta-check.mjs — … (051b657)` and `FINDING scripts/pin-watch.mjs — … (f385640)`. Both are `git merge-base --is-ancestor <sha> origin/main` → ancestors, committed 13:31 / 13:28 — before the case cutoff's own 15:48 timestamp on main's line — so they enter `4a147b492..HEAD` only through the merge, and main never ran the case rule. The refusal is the merge's semantic conflict (D5, PE-014), not a branch-side defect. The same gate run's root-suite red at 120s did not reproduce: three subsequent full runs (`run-root-suite`, the scrubbed `--bail` step, and the full gate) passed — the load-kill class `test-timeout-allowlist.json` documents for this pool.
- **E15** — 2026-12-05, the exemption RED→GREEN in the foreground: RED at `53853444e` — `bun scripts/run-root-suite.mjs --jobs 1 scripts/red-first.test.mjs` → exit 1, `18 pass / 2 fail` (`a violating commit already published on origin/main is grandfathered (IR2)`; `the shipped repository's history passes the gate (O4)`). GREEN at `fcb70f257` — the same command → exit 0, `PASS scripts/red-first.test.mjs (25.4s)` (20 tests), and `bun scripts/red-first.mjs` → exit 0, `red-first — 78 pair(s) · 53 after the cutoff · cutoff 839c2f1 · case rule from 4a147b4` / `0 finding(s)` / `verdict: PASS` — the cutoff is unchanged (the marker's oldest `-S` hit is still `4a147b492`) and the corpus stays green because no fixture carries `refs/remotes/origin/main`.
- **G3** — GATE-RAN | HEAD `fcb70f257` | `env -u NAN_API_KEY -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_* bun scripts/local-gate.mjs` | exit 0 | `local-gate: PASS — 21 step(s) in 492s`. The evidence commit that follows is docs-only and was re-checked by the unit-shaping suites after the edit.

## Next

Hand the branch to the owner as the external verifier: the diff is complete, every
obligation row is `verified`, and the next move is the owner's verdict (then the PR
that carries `Closes #806`).

## References

- Issue `#806`; unit `docs/fix/382-red-first-commits/` (the gate this unit extends);
  unit 801's F12 row (`docs/features/801-delta-corpus-pins/SPEC.md`); the roadmap
  `## Fixes` row `#806`.
- `scripts/red-first.mjs`, `scripts/red-first.test.mjs`,
  `docs/workflow/GATE_INVENTORY.md` row `red-first-ordering`, `AGENTS.md` `IR4`.

## Branch

`fix/806-red-first-in-file-test-additions`

## Depends on

none.

## Regression scope

| Scenario | Verified by |
|---|---|
| the pair rule still refuses a same-commit pair, an implementation-first pair and a diverged pair | `bun test scripts/red-first.test.mjs` (the five #382 cases) |
| the pair rule still grandfathers a pair introduced at or before its own commit | `bun test scripts/red-first.test.mjs` ("a pair introduced before the gate is grandfathered (O4)") |
| the usage contract still exits 2 on an unknown flag and on a non-repository target | `bun test scripts/red-first.test.mjs` (the usage case) |
| the shipped tree still reports `verdict: PASS` | `bun scripts/red-first.mjs` exits 0 |
| pair existence is still enforced beside ordering | `bun test scripts/structural-sibling-pins.test.mjs` exits 0 |
