---
type: fix
scope: xs
ac-hash: 2b0d94c8e9afc8a2c1ff5a7a2c7cb0450a09a0a0f26b6e34fe3f9547caa0c2f4
roadmap_summary: Re-pins the findings-corpus frozen count to the measured corpus (1188) with provenance; the assertion stays an exact-equal pin.
---

# fix/769-findings-corpus-repin

> Fix specification — one single unit document.

doc-provenance@1
written_by: agentic-workflow@4.10.1
schema: @gtrabanco/agentic-workflow-schema@4.10.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}

retention-declaration@1
path | disposition
SPEC.md | kept
decisions.md | kept (none cut)
known-issues.md | kept (carried in this SPEC)

## Issue

`#769` — tracked issue in the project's forge. The PR closes it via `Closes #769` in the body.

## Specs

**S1 — the frozen findings-corpus count matches the measured corpus at this tree.**
> A small workflow-class fix unit on `main`: re-pin \`findings\` 1180 → 1188 with the provenance appended to the file's own count narration. The assertion stays an exact-equal pin (the corpus grew by genuinely recorded findings — the re-pin is the pin's designed maintenance, not a relaxation). \`reviewMarks\` (188), \`legacyLedgers\` (56) and \`foldAnnotated\` (229) are re-measured and stay frozen as-is.
> (verbatim from issue #769; the authority it records is the owner decision delivered through unit 744's relay ask, 2026-11-29: "Dispatch a small workflow-class fix unit on main (re-pinning the frozen count), then re-audit.")

**S1a — re-scope (2026-11-29 owner answer, verbatim): the residual-classify
base red is repaired inside this unit.**
> residual_route — answered: "selected repair-in-unit" (the option labeled
> "Repair in this unit"); 2026-11-29.

The owner picked the option labeled "Repair in this unit": the base red is
repaired inside this unit as P5, with nothing weakened (S1a).

The push blocker on `main` — `scripts/residual-classify.test.mjs` T1/T3 red
(23 pass / 2 fail, the template slice misses the real `## Retirements`
heading because the "Integration surfaces" prose `36d6a07f1` added mentions it
inline before the section) — is repaired as P5 below. The assertions are not
touched: nothing weakened, nothing skipped (`IR3`).

## Impact

The pin lives in `scripts/findings-corpus.test.mjs` (`harvest` test) and is consumed by every downstream `coverage-gap` / `dimension-regression` join through the same `ln` reader — none reads the frozen literals directly, so no consumer surface changes. The literal values the change touches are the pin's own frozen counts, whose last freeze predates PR #764's ledger push. The gate's `findings-corpus` step at this unit's head turns from the known red to green; sibling PR #768 (`feat/744-definition-templates`) still carries its own delta (2 audit rows) and keeps its expected red — the recorded top-up (1188 → 1190) rides unit 744's ledger after the merge, not this unit.

The S1a rescope also repairs the
`## Retirements` template slice in `scripts/residual-classify.test.mjs` (the
value the tests compare never changes — see S1a).

## Surfaces

- scripts (the root-suite worker that runs `scripts/*.test.mjs`)

## Retirements

Nothing is removed or superseded: the unit replaces one frozen literal with the re-measured one and appends provenance to the file's own count narration. No surface, helper or narrative is retired; no surface lands without a consumer.

## Non-goals

- No change to the `ln` reader, the corpus semantics or their schemas (`ln@1`, `findings-corpus.test.mjs`'s other assertions).
- No re-pin of PR #768's branch-side delta (top-up rides unit 744 after its merge — declared there).
- No changeset: the unit touches no package source (precedent: fix 165's unchanged release surface).
- No changes to `docs/features/743-*` (the rows the delta comes from land via PR #764, already merged).

## Risk tier

- **Tier** — `standard` · **Task Size** — `understood + contained + resumable-from-diff; ceremony: unit-doc` (`runner ceremony tier classify`, reason: "1 path(s) carry executable content: scripts/findings-corpus.test.mjs")
- **Named high-risk item** — none — not a high-tier unit

## Future

none

## Future cost

none

## Applicable tests

- `bun test scripts/findings-corpus.test.mjs` — the suite the change repairs (S1's own validator; the pin turns green at this head).
- `bun test scripts/red-first-ordering.test.mjs` — unchanged ordering evidence (n/a for a pin update: not a new script).

## Known pre-existing issues

- `journal-carrier-check` is red at this unit's base: the malformed fragment `20261128T234521Z-main-narrative-01a22483-bad0-7109-a4d3-d7f45db532f8.md` was committed to `main` without its trailing newline (`eb9ba3f6f`) and the repair (`0139d174c`) lives only on PR #768's branch. **affects** this unit's full local-gate runs and its audit-pr verdict (the gate receipt stays `fail` on exactly that check) — **does-not-affect** the re-pin itself or the suite green this unit delivers; the red vacates when PR #768 merges and this PR's gate is re-run.

## Tasks

- P1 — re-pin the frozen counts and append the provenance to the file's own count narration (validator: `bun test scripts/findings-corpus.test.mjs` exits 0 — `findings` reads 1188, every other count unchanged)
  (Implements: S1)
  - Relevant files: scripts/findings-corpus.test.mjs
- P2 — verification: the pin's green is re-derived at the unit head and the recorded pre-existing `journal-carrier-check` red is disclosed in the gate receipt (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs gate-receipt run` exits 0 writing a receipt whose only failed check is the recorded `journal-carrier-check` base red)
  (Implements: S1)
  - Relevant files: scripts/findings-corpus.test.mjs
- P5 — repair the `residual-classify.test.mjs` template slice so it anchors on the real `## Retirements` heading line, unblocking the offline gate for this push (S1a; owner-authorized replan-in-unit) (validator: `bun test scripts/residual-classify.test.mjs` exits 0 — 25 pass / 0 fail, every assertion unchanged)
  (Implements: S1a)
  - Relevant files: scripts/residual-classify.test.mjs

### Planning evidence

| claim | authority | phase | status |
|---|---|---|---|
| the corpus at this head measures findings 1188 · legacyLedgers 56 · foldAnnotated 229 · reviewMarks 188 · units 301 · unparsable empty | `bun packages/agentic-workflow/bin/agentic-workflow.mjs findings-corpus --json` at `a1f076c64` (S1's measurement run) | P1 | verified |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | issue #769 (S1, owner decision 2026-11-29) | the frozen-count pin matches the measured corpus; every other frozen count unchanged; the assertion stays exact-equal with its provenance appended | P1 | P1 | this unit | `bun test scripts/findings-corpus.test.mjs` exits 0 | suite green at the unit head (17 pass / 0 fail) | verified |

## Triaged steps

Recorded verbatim from `runner unit-route --triage 769-findings-corpus-repin`
(the folder had to exist first; the route decision is `D1` in `## Log`):

```text
TRIAGE — 769-findings-corpus-repin (fix)
Steps: plan, implement, evidence, review, docs
Tiers: plan: cheap, implement: cheap, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, tests: tests n/a, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .pi-web/relays/769-findings-corpus-repin
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .pi-web/relays/769-findings-corpus-repin/ (charter → docs/fix/769-findings-corpus-repin/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 769-findings-corpus-repin P1` · STOP for the answer · on "relay" set `State: Active` in .pi-web/relays/769-findings-corpus-repin/status.md then dispatch_relay(packet: ".pi-web/relays/769-findings-corpus-repin", leg: "1") as the final action · legs: 3 = 2 phases + 1 coherence review
```

## Findings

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

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

F1 (the residual-classify T1/T3 slice red) left this table at its delivery
commit `f9f6c9931` — a `replan-in-unit` row never folds; the row leaves the
`## Findings` table and the delivery commit and confirmation is cited in the
`## Log` line (the migrated precedent: fix-319 F4/F5 via fix-729). The corpus
harvest returns to 1191 — the value the pin froze (D4) — exactly because the
row's own carrier share is gone with the repair.

## Log

Append-only. `L1` is the issue text verbatim; every later line carries one kind token from the closed set in `log-kind@1` below.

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

- **L1** — 2026-11-29, the issue, verbatim:
  ```
  FIX: re-pin the findings-corpus frozen count — unit 743's ledger push (PR #764) appended 8 open rows after the pin was frozen
  ```
- **L2** — 2026-11-29, the owner decision delivered through unit 744's relay ask (leg 9), verbatim: "re-pin-first — Dispatch a small workflow-class fix unit on main (re-pinning the frozen count), then re-audit."
- **E1** — 2026-11-29, `bun packages/agentic-workflow/bin/agentic-workflow.mjs findings-corpus --json` at `a1f076c64` · exit 0 · `findings: 1188, legacyLedgers: 56, foldAnnotated: 229, reviewMarks: 188, units: 301, unparsable: []`.
- **E2** — 2026-11-29, `bun test scripts/findings-corpus.test.mjs` at the re-pinned head · exit 0 · 17 pass / 0 fail.
- **D1** — 2026-11-29, route decision (owner-directed work, umbrella relay unit 744's continuation): the unit runs **inline** in the same session rather than as a fresh relay packet — the owner's instruction ("Dispatch a small workflow-class fix unit on main") already fixes what is built; a 2-commit unit needs no packet, and the unit-route's relay-seam ask is answered here rather than re-asked.
- **D2** — 2026-11-29, sequencing finding (recorded, pending the owner's choice): the unit's branch is cut from the pre-repair `main`, so the armed pre-push hook refuses any publish on the `journal-carrier-check` base red (the fragment repair `0139d174c` lives only in PR #768's tree). The unit is complete and green locally (`60079a198` + `be6a2f5f5`); the publish is **held unpublished** — no hatch use — pending the owner's choice between a one-push hatch renewal and completing this unit after PR #768 merges (rebase onto the repaired `main`, add the recorded 1188 → 1190 top-up, then a fully green push). The re-pin PR cannot honestly converge before the carrier repair lands in `main`: even a pushed PR A would audit BLOCKED on the same tree red, and the merged tree reads 1190 against a 1188 pin until unit 744's top-up lands.
- **D3** — 2026-11-29, owner route decision delivered through unit 744's relay ask (leg 9 continuation): **merge PR #768 first**, then this unit completes **hatch-free** — the branch is rebased onto the repaired `main`, the recorded 1188 → 1190 top-up is added (provenance: unit 744's two audit rows, per this file's own precedent), the push runs through the fully green offline gate with no hatch use, then the PR opens (`Closes #769`), the review cycles run and `/audit-pr` takes the merge gate. Route 1 strictly dominates the hatch alternative; the owner picked it after the convergence mechanics were laid out.
- **E3** — 2026-11-29, `bun packages/agentic-workflow/bin/agentic-workflow.mjs findings-corpus --json` at the post-merge `main` `caa208277` · exit 0 · `findings: 1191, reviewMarks: 194, legacyLedgers: 56, foldAnnotated: 229, units: 303, unparsable: []`; `journal aggregate --check` · `ok: true, 30 checked, 0 refusals` (the carrier repair is on `main`).
- **D4** — 2026-11-29, the top-up correction (recorded deviation from the predicted 1190): the merged `main` carries PR #767's merge **ahead of** #768, so the merged tree adds unit 758's own open review row and six review marks beyond unit 744's two — the top-up re-pins **1191 / 194** (not 1190), provenance in the pin's own narration. The prediction error is honest bookkeeping, never a muted delta: both values are re-measured, not derived.
- **D5** — 2026-11-29, the owner route answer for the base-red blocker (`scripts/residual-classify.test.mjs` T1/T3, pre-existing on `main` — commit `36d6a07f1`'s template prose mentions `## Retirements` inline before the heading, so the test's first-occurrence slice misses the section): **repair-in-unit** — the fix lands here as P5 (S1a), route `replan-in-unit`, never as a silent gate exception and never as a test weakening (`IR3` retained). The assertion bodies are untouched; only the slice's anchor (line-anchored heading regex) and a justification comment change.
- **E5** — 2026-11-29, `bun test scripts/residual-classify.test.mjs` at `f9f6c9931` · exit 0 · 25 pass / 0 fail (T1 and T3 green with every assertion unchanged); `runner test-impact --base caa208277 --paths scripts/residual-classify.test.mjs` · verdict `targeted`, suites: that one only.
- **F5** — 2026-11-29, delivery commit `f9f6c9931` — F1's repair: the T1/T3 template slice anchors `^## Retirements$/m` (heading line) instead of the first inline-text occurrence, per S1a. Verified by E5's green and by the harvest reading 1191 again once the row left `## Findings` (the corpus reader counts this table's open rows, so the row was its own +1 delta).
- **P3** — 2026-11-29, the finish slice executed: rebase onto `caa208277` (the `docs-generated-merge` driver took the incoming projection, `runner docs-generate` re-ran clean), the top-up commit lands, `bun test scripts/findings-corpus.test.mjs` · exit 0 · 17 pass / 0 fail at the finished head.
- **P4** — 2026-11-29, the masked-defect repair: the rebase onto `main` exposed `scripts/reading-coverage.test.mjs` red — unit 744's pre-spec record (`docs/pre-spec/2026-11-29-744-definition-templates.md`) landed **unrowed** in the reading-coverage ledger (`docs/fix/646-docs-skills-reconciliation/second-read.md`), a defect the base's `findings-corpus` red masked (the root suite bails on the first failure, so no head since #764 ever reached this step). Row added at the scanned depth (the file was actually read this session — headings, the `pre-spec@1` block and the checklist tables). Commit `3a43e5776`.
- **E4** — 2026-11-29, `bun test scripts/reading-coverage.test.mjs` · exit 0 · 6 pass / 0 fail after the row.

## Next

```text
REVIEW-VERDICT: PASS
- Findings: 0 material, 1 report-note (S1a's quote block reflows the owner's answer wording — cosmetic, no effect on the machine readers)
- Evidence reproduced: yes (E1–E5 re-ran: harvest 1191, findings-corpus 17/0, residual-classify 25/0, reading-coverage 6/0, verify --no-git ok:true violations [])
- AC integrity: unchanged from triage (ac-hash intact, verify --no-git ok)
```

```text
→ Next: /review-change 769-findings-corpus-repin — the receipt stage; /audit-pr <PR-url> only once the SHA-bound review-change:pass receipt verifies current
```

## References

- Issue [#769](https://github.com/gtrabanco/agentic-workflow/issues/769) — this fix.
- Issue [#744](https://github.com/gtrabanco/agentic-workflow/issues/744) / PR [#768](https://github.com/gtrabanco/agentic-workflow/pull/768) — the unit whose audit recorded the follow-up (its `F3`; the branch-side top-up after its merge is unit 744's, not this unit's).
- Issue [#743](https://github.com/gtrabanco/agentic-workflow/issues/743) / PR [#764](https://github.com/gtrabanco/agentic-workflow/pull/764) — the ledger push whose 8 rows the freeze predates.

## Branch

`fix/769-findings-corpus-repin`

## Depends on

none

## Regression scope

| scenario | verified by |
|---|---|
| the corpus reader's other counts (review marks, legacy ledgers, fold-annotated rows) hold at the frozen values | `bun test scripts/findings-corpus.test.mjs` — frozen literals 188 / 56 / 229 unchanged and passing |
| the corpus row provenance shape (`provenance:` present, 12-hex digests) | same suite — the shape assertions stay untouched and passing |
| the root suite's other steps are unaffected (the change is one file) | the root gate at this head names exactly the recorded `journal-carrier-check` base red |
| the residual-classify template-teaching tests keep their assertions exactly as written (only the slice anchor moved) | `bun test scripts/residual-classify.test.mjs` exits 0 — 25 pass / 0 fail; assertion strings diff clean against `caa208277` |
