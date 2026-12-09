# External verify — issue #893 / PR #901

First receipt (no prior `EXTERNAL VERIFY` block for this unit) — full verdict.

```text
EXTERNAL VERIFY — base: c8dac7aa5 · head: 67fae9752
Blockers: 2 — each: file:line, reproducer, base-vs-head evidence
  B1 · docs/fix/893-dimension-regression-working-tree-read/SPEC.md:179-181 (## Retirements, first bullet): the receipt claims `rg -c 'readTree\(' packages/agentic-workflow/src/dimension-regression/index.mjs` "matches 1, the unit-doc read the #886 leg keeps". Reproducer: run that exact command at head → `2` (index.mjs:219 the helper definition, :276 the `text: readTree(root, rel)` call site). Base-vs-head: the whole Retirements section is new in this change — base c8dac7aa5 carries no such receipt — so the false claim cannot exist at base, and the section exists only here; the prose claim itself ("no call site remains") is true, only the stated count is wrong. Smallest action: correct the count to 2, or state the call-site-only claim and name a command that yields it — route to /aw-local-apply.
  B2 · docs/fix/886-dimension-regression-refusal/SPEC.md:278-280 (## Known pre-existing issues): "The head-side dimension table is read from the working tree while the base side is read at the commit (`dimensionsOf(headText)` over `readTree`) — a pre-existing asymmetry from unit 590" still asserts, present tense, the exact truth this change removed. Reproducer: `rg -n 'head-side dimension table|dimensionsOf\(headText\) over readTree' -g '!docs/fix/893-*' .` → this bullet is the only surviving assertion; at head the module reads `headCarrier = readAtCommit(root, "HEAD", DIMENSIONS_REL)` and `carrierPresent = headCarrier !== null`, so the bullet is false. Base-vs-head: at base the bullet was true and this unit's edit is what falsifies it — change-caused, and no other surface lies (the roadmap row, the README row, the module header and the suite comments all carry the new truth). Smallest action: append a dated note to that bullet that issue #893 retired the asymmetry (the unit-880 repair-note precedent) — route to /aw-local-apply.
Advisories: 3 — each: file:line, why advisory
  A1 · docs/fix/893-dimension-regression-working-tree-read/SPEC.md (## Log G1/G2/G6): `bun packages/agentic-workflow/bin/agentic-workflow.mjs verify <SPEC>` → exit 2, 3 × `receipt-malformed-head` (no `HEAD <40-hex>` on the gate-run lines). Advisory, not change-attributable: the same verifier refuses 179 of the 201 fix SPECs in the tree (886 → 5 violations, 895 → 11), so the reproducer fires on untouched neighbours — the ambient steady state — and no local-gate step runs `verify`.
  A2 · packages/agentic-workflow/src/dimension-regression/index.mjs:35 and SPEC.md (## Future cost): "The one tree read left is the evidence leg's" / "exactly one tree read left (`readTree` for the unit-doc working side)" overlooks `fs.readdirSync` at index.mjs:243 (`unitDocsUnder`, the untracked-directory enumeration). Prose count only: the substantive claim — no dimension table and no carrier presence read from the filesystem — reproduces.
  A3 · docs/fix/893-dimension-regression-working-tree-read/SPEC.md (## Non-functional requirements, performance row): "one `git cat-file` probe replaces one `fs.existsSync`" misnames the shipped mechanism — `rg -c 'cat-file'` on the module exits 1 (0 matches); `readAtCommit` derives existence from `git show`'s exit status, one spawn for bytes + presence. Cheaper than the planned probe, no behaviour delta.
Sibling sweep: list — docs/fix/886-dimension-regression-refusal/SPEC.md:278 (that is B2). Every other mention of what the change removed or rewrote carries the new truth: docs/ROADMAP.md:286 (past tense + "are now both read at the committed head"), packages/agentic-workflow/README.md:134, the module header (packages/agentic-workflow/src/dimension-regression/index.mjs:35-41), scripts/dimension-regression.test.mjs:459, docs/generated/units.md:341, docs/workflow/GATE_INVENTORY.md:66, skills/runner-contract/references/RUNNER.md:245 — none claims the table is read from the working tree.
Completeness: S1–S8 resolved — every S# is carried by a task with `(Implements: S#)` (P1 S1–S8, P2 S3/S4/S7, P3 S1/S4/S7, P4 S1/S8, P5 S1/S3/S4/S7) and a validator that re-runs green here: phase-lint `verdict PASS` (fingerprint e1146a788937625723967f5627c2d1a0a27a4e57dc7f0082e4b5a116efd1a2d6), `bun test scripts/dimension-regression.test.mjs` 23 pass / 0 fail, lint-changeset `ok`, version-parity-content `VERDICT: PASS`, docs-generate --check `PASS`. Obligations O1–O9 all `verified` and re-run green: O1–O5 the suite (23/0), O6 the base-vs-head differential (below), O7 `rg -c 'committed head'` → module 2 / README 1 and `rg -n 'head-side'` → exit 1, O8 the three release/projection commands, O9 `bun scripts/local-gate.mjs` → `local-gate: PASS — 22 step(s) in 766s` with the five ambient embedding variables unset (G5's condition), every step exit 0.
Spot check: bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check → match (E6 reported `3 checked · 0 missing · 0 stale · 0 orphaned`, roadmap `unchanged`, exit 0 — reproduced exactly here)
Verdict: NEEDS-DECISION (B1, B2)
```

## Supporting evidence (2026-12-09)

- **Base side of both directions** — `mktemp -d` scratch fixtures, base module
  `git show c8dac7aa5:packages/agentic-workflow/src/dimension-regression/index.mjs`
  beside the head module, one `main(["--root",…,"--base",…])` run per fixture,
  scratch removed after:
  - committed drop + uncommitted restore → **base exit 0 `verdict | clean`,
    `head | 2 dimensions`** (the defect) vs **head exit 1 `verdict | refused`,
    `head | 1 dimensions`, `dimension-dropped · B is gone …`** (S4's wording,
    reproduced verbatim);
  - no published drop + uncommitted removal → **base exit 1 `refused` +
    `dimension-dropped`** vs **head exit 0 `clean`, `head | 2 dimensions`, no
    `dimension-dropped`**;
  - working tree deletes the carrier the head carries → **base exit 1
    `carrier | … absent` + `carrier-missing`** vs **head exit 0
    `carrier | … present`, `head | 2 dimensions`** — the D1-disclosed delta,
    matching D1's sentence exactly.
- **Stability** — three fixtures with no uncommitted carrier edit are
  byte-identical base vs head: committed drop + committed `D` line (both exit 0
  `clean`, `head | 1`), no carrier ever committed (both exit 1
  `carrier-missing`), clean committed drop with an untouched working tree (both
  exit 0 `clean`, `head | 2`). The reproducer stays quiet off the changed read.
- **Red-first (IR4/E2)** — `git archive 6553fbd01` into `mktemp -d` (scratch
  removed after): `bun test scripts/dimension-regression.test.mjs` → **exit 1 ·
  20 pass · 3 fail**, the three `#893` cases named; green at head (23/0). The
  test commit precedes the implementation commit (`6553fbd01` → `1d80e4070`).
- **Concurrency disclosure** — head moved during the run: `243bfcc6a` (head at
  bind time) → `67fae9752`, an auto journal-fragment commit (session 01a25984,
  one 6-line file under `.agentic-workflow/journal/`, no executable surface,
  not yet on `origin/fix/893-dimension-regression-working-tree-read`). Every
  result above holds for both heads; the receipt names the head it closed on.
  A second session's `local-gate --only …` ran concurrently on this box; my run
  reported no interference.

## Addendum — 2026-12-09, first correction batch (owner-ordered, §9)

Request verbatim (`## Log` L3): "Apply to this repository: triage and fix those
that deserve to fix but understand the context before fix and check you haven't
broke another different thing, if you have done, start the loop again until you
fixed full symbol/related stuff".

| id | triage | disposition |
|---|---|---|
| B1 | fixed at `a5bba0ff0` | the Retirements receipt now records what its own command returns — `rg -c 'readTree\(' …` matches **2** (the helper's definition line and the single unit-doc call); command and claim agree |
| B2 | fixed at `a5bba0ff0` | `docs/fix/886-dimension-regression-refusal/SPEC.md:278` carries a dated "Superseded 2026-12-09 by issue #893" note; the sweep finds no unqualified assertion of the retired read any more |
| A1 | wontfix, dated, ambient | `verify`'s three `receipt-malformed-head` violations reproduce unchanged — 179 of the 201 fix SPECs fail the same way and no local-gate step runs `verify`; folding it is a repo-wide campaign, not this batch |
| A2 | folded at `a5bba0ff0` | module header and `## Future cost` now name the evidence leg's reads (`readTree` plus `unitDocsUnder`'s `readdirSync`) instead of "exactly one tree read" |
| A3 | folded at `a5bba0ff0` | the performance row names the shipped `git show` probe; `git cat-file -e` is attributed to PE-004 as the probe it proposed |

**Recheck limited to the blockers (§9), foreground, 2026-12-09** — every line is
`command: observed result`:

- `bun test scripts/dimension-regression.test.mjs` → exit 0 · `23 pass · 0 fail`
- `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/893-dimension-regression-working-tree-read/SPEC.md` → exit 0 · `verdict PASS`, fingerprint `e1146a788937625723967f5627c2d1a0a27a4e57dc7f0082e4b5a116efd1a2d6` unchanged
- `phase-lint docs/fix/886-dimension-regression-refusal/SPEC.md` → exit 0 · `verdict PASS`
- `docs-generate --check` → exit 0 · `3 checked · 0 missing · 0 stale · 0 orphaned`, roadmap `unchanged`
- `verify docs/fix/893-dimension-regression-working-tree-read/SPEC.md` → exit 2 with exactly the three pre-existing `receipt-malformed-head` violations and **no** ac-hash violation (A1's ambient class, no new one)
- `rg -c 'committed head' …` → module 2 / README 1; `rg -n 'head-side' …` → exit 1; `rg -c 'existsSync' …` → 1 (O7 and the second Retirements receipt intact)
- four-fixture differential (committed drop, mirror, carrier deletion, clean tree) against the pre-batch run → byte-identical: `refused`/exit 1, `clean`/0, `clean`/0, `clean`/0 — the `index.mjs` delta is comment-only (`git diff -U0` shows two comment lines)

Obligation ledger: untouched — O1–O9 stay `verified`, no validator's outcome
moved. The verdict line above stays as issued: this batch does not
self-approve, the owner re-verdicts.

**Full gate after the batch (§8, S7)** — `bun scripts/local-gate.mjs` at
`c198b0b31`, five ambient embedding variables unset → **exit 0 ·
`local-gate: PASS — 22 step(s) in 1240s`**, all 22 steps `exit 0`. Disclosed,
not hidden: one earlier attempt at the same head reded only on
`crate-suite-bun` → `doc.structure.test.mjs` `SUITE TIMEOUT` at its declared
360 s wall with 19/19 passing inside (the unit's known pre-existing issue 4,
with three other sessions' gates running on this box); the identical suite
re-run standalone in the foreground on the same bytes was `19 pass · 0 fail`
in 242.5 s, and the full run passed at load ~8.

## Search receipt — 2026-12-09, second `fix findings` request (outcome: `empty`)

Verbatim (S1): "Apply to this repository: triage and fix those that deserve to
fix but understand the context before fix and check you haven't broke another
different thing, if you have done, start the loop again until you fixed full
symbol/related stuff".

**State read before acting.** The `EXTERNAL VERIFY` block above (base
`c8dac7aa5` · head `67fae9752`) is the latest verdict this unit has: its
blockers B1 and B2 are recorded `fixed at a5bba0ff0` in the correction
addendum, A1–A3 are dispositioned there, no newer `EXTERNAL VERIFY` block
exists in the unit dir, and PR #901 carries no comment and no review since
that batch (checked with `gh pr view 901` → `comments: []`, `reviews: []`).

**Search — foreground, read-only:**

- B1 · `rg -c 'readTree\(' packages/agentic-workflow/src/dimension-regression/index.mjs` → `2`; the receipt at `SPEC.md:181` claims `2` — command and claim agree.
- B2 · `rg -n 'head-side dimension table is read from the working tree|dimensionsOf\(headText\) over readTree' -g '!docs/fix/893-*' -g '!docs/fix/886-*' .` → exit 1 (no unqualified assertion left anywhere), and `docs/fix/886-dimension-regression-refusal/SPEC.md:281` carries the dated `Superseded` note.
- Ledger · 9 rows `verified`; `rg -n '\| planned \||\| in-progress \||\| deferred \|'` on the unit doc → no match.

**Outcome: `empty`** — zero matching rows, so no correction batch ran and no
file other than this receipt changed. The verdict line above stays as issued;
the owner's re-verdict on this receipt remains the next step.
