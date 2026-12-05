---
type: fix
scope: small
roadmap_summary: Issue [#819](https://github.com/gtrabanco/agentic-workflow/issues/819) (fix-now 2026-12-04, three occurrences in unit 801's history: a false rationale, an unlanded repair, a citation to a docs-only commit) — extend the derive-don't-trust posture (repair-receipt + promise-coherence) to the fold/review ledger lines themselves: a claim that names a commit, a count or a validator output is recomputed by the same machine that stored it, with a refusal when it cannot be (#569: the summary cell is the unit doc's word, so it names its own issue).
---

# fix/819-fold-ledger-lines-recompute

> Fix specification — one single unit document. Fold/review ledger lines are broadcast
> claims today: the machine verifies the substance (suites, gates, the delta facts
> `repair-receipt emit` derives at emit time) but the prose the ledger writes about the
> fold passes as the author's word. This unit extends the derive-don't-trust posture
> (feature 30's `repair-receipt`, feature 77's `promise-coherence`) to those lines.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi-coding-agent","model":{"name":"glm-5.3-flash","version":"glm5.3-flash"},"reasoning_effort":"default"}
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

`#819` — tracked issue in the project's forge. The PR closes it via `Closes #819`
in the body.

## Specs

Requirements, each numbered `S#` and quoting the requester's own words verbatim
between the quote markers.

**S1 — A fold citation derives from the cited commit's diff.**
> a `· fold <commit>` citation is recomputed as *this commit's diff contains the cited target's change* (trivially checkable — and it failed three ways in one unit);

**S2 — A recited validator re-runs against the head and is compared with its recital.**
> a recited validator is re-run against the head and compared with its recital (the `promise-coherence` sweep pattern, extended from `swept:` lines to fold/obligation claims);

**S3 — A claim that cannot be recomputed refuses, it never passes on prose.**
> or a lightweight machine-claim row beside prose claims, with a refusal when it cannot be recomputed.

**S4 — The goal is derivability of the claims that name a commit, a count, or a validator output — not machine-readable prose.**
> The goal is not to make all prose machine-readable — it is that a claim that names a commit, a count, or a validator output should be derivable by the same machine that stored it.

The three occurrence classes this unit must never let pass unflagged again
(the field data, unit `801-delta-corpus-pins`, PR #805): a false rationale
(cycle 2's F13), a repair that never landed (F17: the broadcast claim ran ahead
of the edited bytes, and the `O5` row's recited validator still returned `4`
where the recital said `0`), and a citation to a commit with no fix (F18: the
fold lines cite a docs-only persist commit). One root: **the ledger layer
believes what its writers broadcast.**

## Impact

- The fold writers' contract changes: `skills/fold-findings/SKILL.md` and its
  `skills/fold-findings/references/FOLD_PROCESS.md` (the persist/fold line shape) and
  `skills/execute-phase/references/FOLDING.md` (the fold grammar carrier) gain
  the statement that a citable claim is recomputed after the write.
- The sweep surfaces change: `packages/agentic-workflow/src/promise-coherence/`
  (its sweep reads unit docs' `swept:` claims today; the fold/obligation-claim
  re-run extends it) and its fixtures `scripts/fixtures/promise-coherence/`.
- The merge gate's currency changes: `packages/agentic-workflow/src/repair-receipt/`
  emit/verify and whichever gate consumes its verdict (`repair-receipt verify`,
  the review-pack closing) must treat a false fold claim as refusing, not as a pass.
- The ledger ownership map and commit policy
  (`skills/pre-execution-review/references/LEDGERS.md`) are readers of these
  lines — names and shapes they own are cited, not redefined, here.
- Family: #806 is the same blind one level up (the red-first gate); it is
  _not_ touched by this unit.

## Surfaces

The batch scheduler's lane keys this unit occupies:

- packages/agentic-workflow
- skills/fold-findings
- skills/execute-phase
- skills/pre-execution-review
- scripts (fixtures + the checker's suite)

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `agentic-workflow promise-coherence` (sensor) | its sweep gains the fold/obligation-claim recompute (mechanism decided at design) | planned |
| the fold writer contract (`FOLD_PROCESS.md`, `FOLDING.md`) | the writers must emit only claims the machine can recompute, and refuse otherwise | planned |
| the merge gate that reads a fold's claims (`repair-receipt verify` / review-pack close) | a false irrecomputable claim is evidence-backed, not broadcast | planned |

## Non-functional requirements

The charter names no `Standing requirements` slot.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| standing-requirements | n/a — the charter (AGENTS.md `## Project charter`) carries no standing list; manual: review obligation | n/a — manual: the review pass reads this fix for error-state discipline as ordinary review applies |

## Retirements

Strictly additive: this unit removes no surface — it extends two existing
postures (`repair-receipt`'s derive and `promise-coherence`'s sweep) to lines
no current surface owns. Nothing can be removed: every existing fold line
writer keeps its carrier; the change is the recomputation after the write.
Receipt: `runner residual-classify --inventory --base origin/main` →
`residual-classify-inventory@1`, `rows: []` (2026-12-04, base `origin/main`).

## Non-goals

- Not the red-first gate's blind (#806) — that is its own unit.
- Not making all fold prose machine-readable (S4).
- No new ledger file or second ledger; the ownership map stays as-is.
- No change to the reduction/closure ladders of `fold-findings` beyond what
  the recompute demands.
- No `human-revision-needed` research: the field data is recorded in the issue
  and is enough to design from.

## Risk tier

- **Tier** — `standard` · **Task Size** — `{"understood": true, "contained_risk": "contained", "resumable_from_diff": true, "ceremony": "unit-doc", "verification": "gates"}`
- **Named high-risk item** — none — not a high-tier unit (verdict: empty-change, fail closed upward on 2026-12-04; signals empty)

Verbatim verdict (2026-12-04, working-runner `ceremony tier classify`):

```json
{"contract":"risk-tier-verdict@1","tier":"standard","reason":"the change names no path, so nothing proves it inert — fail closed upward","reason_kind":"empty-change","task_size":{"understood":true,"contained_risk":"contained","resumable_from_diff":true,"ceremony":"unit-doc","verification":"gates"},"signals":[],"paths":{"changed":[],"escalating":[]}}
```

## Future

none

## Future cost

Standing obligations this fix imposes on future work: none beyond the
checker's own upkeep (`none`).

## Applicable tests

The red-first fixture suite the fix introduces (fixtures seeding the three
occurrence classes and the clean cases) plus the touched packages' suites —
decided at triage; scope is not trivial so the tests step applies.

## Known pre-existing issues

- Memory substrate degraded this session — `session-ambiguity` failed with
  `sync_target_closed_space` (Engram doctor reports 20 findings). **Does not
  affect** this unit: the unit doc is authoritative; the mirror is recorded.
- Sibling units #806 / #817 / #818 are open on the same family. **Does not
  affect** this unit: file scopes are disjoint (this unit does not touch the
  red-first gate or the review-change persist path).

## Tasks

Dependency-topological, smallest within a ready set; one phase = one commit;
red-first ordering per the repository's test rule (the suite lands alone before
its implementation).

- P1 — RED-first fixtures + suite: extend `scripts/promise-coherence.test.mjs` with the three field-data folds as fixture unit docs (a false count claim in an F-line rationale, an F-line reciting a validator whose recited output is wrong and whose row's bytes are untouched, an F-line citing a commit whose diff does not touch the finding's target) plus the clean fold cases; the suite arrives alone and fails on the unimplemented recompute — the recorded red run (a parse error is not a red run)
  (validator: `bun test scripts/promise-coherence.test.mjs` exits 1 with assertion failures naming the new claim kinds)
  (Implements: S1, S2, S3)
  - Relevant files: scripts/promise-coherence.test.mjs, scripts/fixtures/promise-coherence/
- P2 — GREEN implementation: the fold/obligation claim kinds in `packages/agentic-workflow/src/promise-coherence/index.mjs` — the `· fold <sha>` citation recomputed as commit-diff containment against the surface the folded finding names (S1), the recited validator re-run at the head against its recital (S2, following the existing allowlisted-validator path), count claims in fold lines re-derived (S2), and a claim that cannot be recomputed failing closed with a named reason code (S3) — every red fixture green
  (validator: `bun test scripts/promise-coherence.test.mjs` exits 0)
  (Implements: S1, S2, S3)
  - Relevant files: packages/agentic-workflow/src/promise-coherence/index.mjs
- P3 — Grammar owners + writer contract: the new claim kinds declared once in their owning references and nowhere else — `skills/execute-phase/references/FOLDING.md` (the fold-claim recompute declaration beside `sweep-declaration@1`, and the fold checklist's promise-coherence box naming the extended recompute), `skills/fold-findings/references/FOLD_PROCESS.md` + `skills/fold-findings/SKILL.md` (a fold broadcasts only claims the machine can recompute; an irrecomputable claim is recorded as an evidenced skip, never prose), and the `AGENTS.md` `normative-surfaces@1` row for any grammar block the change coins
  (validator: `bun scripts/check-skill-context.mjs` exits 0)
  (Implements: S1, S4)
  - Relevant files: skills/execute-phase/references/FOLDING.md, skills/fold-findings/SKILL.md, skills/fold-findings/references/FOLD_PROCESS.md, AGENTS.md
- P4 — Unit verification: the whole behavior works together — the package suites, the fixture suite, the touched packages' gate
  (validator: `bun test packages/agentic-workflow` exits 0; `bun test scripts/promise-coherence.test.mjs` exits 0; `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S2, S3, S4)
  - Relevant files: packages/agentic-workflow/src/promise-coherence/index.mjs
- P5 — Release settle, after the PR exists
  (validator: `runner roadmap-settle` exits 0)
  (Implements: S1)
  - Relevant files: docs/ROADMAP.md

The higher S4 boundary rides every task by construction: the recompute reads
the claims that name a commit, a count or a validator output — no other prose
becomes machine-readable, and no second vocabulary copy exists (the new
`reason` ids live once in the engine, their grammar statements once in the
owning references of P3).

### Planning evidence

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| PE-001 | The three defect classes are mechanically recomputable: a `· fold <sha>` citation as commit-diff containment (S1), a recited validator through the engine's existing allowlisted-validator path (S2), a count by re-run of the existing sweep/fold counting (S2) | `packages/agentic-workflow/src/promise-coherence/index.mjs` (claim kinds + REASON_CODES + `validatorClaim` + `sweepClaims`), `skills/execute-phase/references/FOLDING.md` (the fold checklist already runs this pass) | repository | confirmed |
| PE-002 | Adding claim kinds is a scoped engine+owning-reference change; the schema package's `SWEEP_CLAIM_KINDS` is the sweep *declaration's* const (unit 84) and is not the claim-kind set, so no schema-package surface change is owed | `packages/agentic-workflow-schema/src/vocabularies.ts:53-61`, `packages/agentic-workflow/src/promise-coherence/index.mjs:113-116` ("adding one is a SPEC change in the owning reference") | repository | confirmed |
| PE-003 | The recompute needs no new gate: the fold checklist already runs `runner promise-coherence`, so the new kinds ride the existing gate invocation | `skills/execute-phase/references/FOLDING.md` checklist box "`runner promise-coherence` RUN → verdict PASS" | repository | confirmed |
| PE-004 | Execution route: relay legs (one phase per leg, close-out in the last leg) | owner answer Q0 (decisions.md, 2026-12-04) | owner answer | confirmed |
| PE-005 | Mechanism: the promise-coherence extension (option A), not the repair-receipt emit extension nor machine-claim rows | owner answer Q1 (decisions.md, 2026-12-04, after explanation) | owner answer | confirmed |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | `skills/execute-phase/references/FOLDING.md` fold checklist (promise-coherence box) | a fold's claims reproduce at the head: a false F-line count, a wrong validator recital and a citation whose commit does not touch the finding's surface are all flagged | P2 | P2 | executor (leg 2) | `bun test scripts/promise-coherence.test.mjs` exits 0 | the three red fixtures green | planned |
| O2 | S3 (issue 819 "refusal when it cannot be recomputed") | required failure state: a claim that cannot be recomputed fails closed with a named reason — never a silent pass | P2 | P2 | executor (leg 2) | the irrecomputable-claim fixture flagged with its reason code | fixture suite row + the printed reason in the observed output | planned |
| O3 | repo verification baseline | previously-working behavior holds: every existing claim kind, fixture and package suite stays green | P4 | P4 | executor (leg 4) | `bun test packages/agentic-workflow` exits 0 | suite output | planned |
| O4 | S4 + IR11 | no scope creep into general prose and no second copy of the new grammar: the recompute reads only commit/count/validator claims; the kinds are declared once (owning references) | P3 | P3 | executor (leg 3) | `bun scripts/check-skill-context.mjs` exits 0 | budget report + the single-declaration grep | planned |

## Triaged steps

Run of 2026-12-04 19:52, `runner unit-route --triage 819`, exit 0 — pasted
verbatim (the machine's authoritative step list):

```text
TRIAGE — 819 (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope
Budget: strong
relay: bootstrap-needed — no packet at .pi-web/relays/819-fold-ledger-lines-recompute
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .pi-web/relays/819-fold-ledger-lines-recompute/ (charter → docs/fix/819-fold-ledger-lines-recompute/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 819-fold-ledger-lines-recompute P1` · STOP for the answer · on "relay" set `State: Active` in .pi-web/relays/819-fold-ledger-lines-recompute/status.md then dispatch_relay(packet: ".pi-web/relays/819-fold-ledger-lines-recompute", leg: "1") as the final action · legs: 1 = 0 phases + 1 coherence review
```

Note: `type = fix` is why research/design are absent from `Steps` — they are
feature-only steps in the catalog (`research: type === "feature" && nonTrivial`,
`design: type === "feature" && nonTrivial`, `packages/agentic-workflow/src/runner/unit-route.mjs`);
the bundle's `Skipped:` reason strings are display-coarse ("trivial scope") and
not evidence the scope frontmatter was ignored — `scope: small` was read (the
`plan` step applies only on `nonTrivial` and it is present). The mechanism
choice the issue routes to the owner enters the plan step's ask.

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-04, the issue, verbatim:
  ```
  ## What's broken

  Folds and reviews write ledger lines that state facts: a findings table row leaving for a `## Log` fold line, the `· fold <commit>` citation on it, a delta's `rationale` with its counts, an obligation row's recited validator and expected output, a `swept: /…/ → expected <n>` declaration. The machine verifies the **substance** (suites, gates, `repair-receipt emit` derives delta class/scope/acceptance/gate at emit time) but the **ledger lines themselves are the author's word** — no surface recomputes them after the write.

  ## Field data (PR #805, unit `801-delta-corpus-pins` — three occurrences, one root)

  1. **False rationale** (cycle 2's F13, repaired `c2d3ec0ad`): a fold delta's own `rationale` misdescribed the event it declared — the machine checked the delta's arithmetic, not its prose claim.
  2. **A repair that never landed** (cycle 2's F17): cycle-1's fold commit `1e7f1948c` wrote *"the obligation now names the class boundary and a recited run whose output matches"* — the `O5` obligation row was never edited; its recited validator still returns `4` at the reviewed head (`rg -c 'assert.equal\(corpus.(findings.length|reviewMarks),' scripts/findings-corpus.test.mjs` → 4, recited `0`), and the row's bytes are untouched by the fold diff. The fold's behavioral probe (the repaired test logic) was green, so the unverified prose claim passed as a repair.
  3. **A citation to a commit with no fix** (cycle 2's F18): the F14/F15 fold lines cite `fold `1edc5fcc9`` — the persist commit, which is docs-only and touches no scripts; the actual repair landed in `1e7f1948c`.

  Three recurrences, one root: the ledger layer believes what its writers broadcast.

  ## Fix direction (owner decides)

  Extend `repair-receipt emit`'s derive-don't-trust posture to the fold's own lines, e.g.:

  - a `· fold <commit>` citation is recomputed as *this commit's diff contains the cited target's change* (trivially checkable — and it failed three ways in one unit);
  - a recited validator is re-run against the head and compared with its recital (the `promise-coherence` sweep pattern, extended from `swept:` lines to fold/obligation claims);
  - or a lightweight machine-claim row beside prose claims, with a refusal when it cannot be recomputed.

  The goal is not to make all prose machine-readable — it is that a claim that names a commit, a count, or a validator output should be derivable by the same machine that stored it.

  ## Links

  - Family: #806 (the same granularity blind in the red-first gate).
  - Authority chain: #698 S7 (typed receipts exist exactly because verdict lines must be machine-readable — this reports the same gap one level down, the lines beneath the verdict).
  - Found by: `review-change` cycle-2 delta re-review over PR #805.
  ```
- **E1** — 2026-12-04, `agentic-workflow setup-env --check` · exit 1 → provisioned (`pass 1/3`: serena-cache, schema-dist, pi-crate-modules, dogfooding vehicle) → second `--check` **exit 0, VERDICT: PASS**.
- **E2** — 2026-12-04, `agentic-workflow memory probe --json` · exit 0 · `memory-probe@1` verdict **`degraded`** — `session-ambiguity` failed (`sync_target_closed_space: 20 finding(s)`); the degraded path is recorded, unrelated work continues.
- **E3** — 2026-12-04, `agentic-workflow ceremony tier classify` · exit 0 · tier `standard`, reason `empty-change` (fail closed upward), signals empty — verdict pasted in `## Risk tier`.
- **E4** — 2026-12-04, `agentic-workflow elicitation check --bank …ELICITATION.md --spec docs/pre-spec/2026-12-04-819-fold-ledger-lines-recompute.md` · exit 0 · `ELICITATION CHECK PASS · 5 row(s) · 0 question(s) · fix`.
- **E5** — 2026-12-04, `agentic-workflow batch-scheduler` · exit 0 · #819 shares the `general` lane, **serializes after #818**; `packages/agentic-workflow` surface unoccupied.
- **E6** — 2026-12-04, `runner unit-route --triage 819` · exit 0 · block pasted verbatim above — steps `plan, implement, tests, evidence, review, docs`, budget `strong`; research/design skipped as feature-only steps for a fix unit (catalog rule, not scope downgrade).
- **E7** — 2026-12-04, owner asks `2db3276e…` + `2c489556…` · **Q0 → relay legs**; **Q1 → A (promise-coherence extension)** after an explanation round the owner requested — recorded in `decisions.md`.
- **E8** — 2026-12-04, `runner residual-classify --inventory --base origin/main` · exit 0 · `rows: []` — the strictly-additive receipt, pasted in `## Retirements`.
- **P1** — 2026-12-04 20:24, plan step cut: tasks P1–P5 with validators and links, planning evidence PE-001…005, obligations O1–O4, sources journaled — next: relay packet bootstrap, then leg 1 (P1).
- **D1** — 2026-12-04 (leg 1, red fixtures): the fixture shapes the recompute answers, pinned before the implementation so leg P2 has a red contract to satisfy:
  - A fold citation is recomputable only with a named target: the F-line citation carries the shape `fold `<sha>`` plus the target slot `in `<repo-relative path>`` — mirroring the sweep declaration's `→ expected <n> in <glob>` anchor. The commit-diff containment recompute (`git diff-tree --no-commit-id --name-only -r <sha>`) answers *this commit's diff contains the cited target's change* (S1). The writer contract change this implies is P3's, and it is exactly what the recompute demands (the field-data F lines cited commits whose target surface the machine could not otherwise derive).
  - A citation with no sha (`= no `· fold <commit>` citation on the line) produces no claim — the regression-scope boundary (`the claim kinds, not prose, decide`). A citation with no target slot cannot be recomputed: it fails closed (S3), never passes on prose.
  - Recitals and counts on a fold line ride the existing `validator` machinery (the existing allowlisted-validator/reader path, the first-recognized-expectation-after-the-command binding), extended to the fold family's `= <N>` / `→ <N>` spelling beside the existing `matches <N>` / `exits <N>` (S2). Their failure reason stays `validator-mismatch`; the claim carries no new kind.
  - The closed vocabularies grow by one citation kind (`fold`) and two fail-closed codes: `fold-mismatch` (the diff does not contain the target's change) and `fold-unrecomputable` (the cited commit cannot be recomputed — no history reads it). Declared once: `CLAIM_KINDS` / `REASON_CODES` in the engine are the machine home; the grammar statements land once with P3 in the owning references.
  - Fixtures commit real corpus bytes (`fold-claims-corpus.md`) and a scratch-committer harness, so the commit-diff containment is provable at any head without citing objects outside the fixture's own scratch history.
- **E9** — 2026-12-04 (leg 1), `bun test scripts/promise-coherence.test.mjs` · **exit 1 — the recorded red run** (the implementation branch: fixtures + suite alone, engine untouched, at `0a91667a1`) · 37 pass / 7 fail, the node fallback identical (`node --test` · 37 pass / 7 fail); every failure is an assertion failure naming the new contract (the `fold` citation kind missing from `CLAIM_KINDS`, `fold-mismatch` / `fold-unrecomputable` unset, the F-line claims absent — `BLOCKED: no-claims` on each fixture doc), no parse errors in the red run. Fixture docs: `scripts/fixtures/promise-coherence/fold-recital-unit-doc.md` (F17), `fold-count-unit-doc.md` (F13), `fold-citation-unit-doc.md` (F18, template + scratch), `fold-clean-unit-doc.md` (the clean fold baseline), `fold-claims-corpus.md` (the counted surface). Suite-side checks beside the phase: obligation tags PASS (151 suites / 0 findings), structural sibling pins PASS (8/8); `scripts/red-first.test.mjs` carries one pre-existing timeout under the 5 s bun default (also red on the stashed clean tree — not this suite's red).

- **D2** — 2026-12-04 (leg 2, P2 green): the implementation decisions the red run's contract implied, recorded beside the code:
  - The citation token is the fixture-pinned shape `fold `<sha>`` — the sha **bare** (the fixtures write `· fold @SHA_A@ in `src/guard.md``, no backticks around the sha); the engine's `FOLD_CITATION` reads either spelling (backticks tolerated), carried `[0-9a-f]{7,40}`. A citation with no `in `<path>`` target slot after it fails `unparseable-claim` (D1's fail-closed rule); a non-repository-relative target (`/…`, `..`) same.
  - The diff read is `git diff-tree --root --no-commit-id --name-only -r <sha>` — `--root` is part of the command: a checkout's first commit carries no parent diff to subtract, and without it a true citation on a root commit would false-fail (observed in the scratch, fixed before the green run).
  - The expectation binding the fold family recital uses is position-ordered (first recognized after the command, D1); the legacy two-form precedence (`matches` over `exits`) is untouched outside `fold` calls, so the existing validator behavior is byte-for-byte unchanged (verified: `unit-doc-count.md` cases all pass).
  - Machine home as planned: `CLAIM_KINDS` gains `fold`, `REASON_CODES` gains `fold-mismatch` / `fold-unrecomputable`, nothing else grows.
- **E10** — 2026-12-04 (leg 2), `bun test scripts/promise-coherence.test.mjs` · **exit 0 — the green run** · 44 pass / 0 fail, `node --test` identical (44 pass / 0 fail); every red fixture (E9) exercises the recompute (F13 count, F17 recital, F18 citation, clean-fold baseline, combination F4), `verdict BLOCKED` carries the named reasons (`fold-mismatch`, `validator-mismatch`, `fold-unrecomputable`, suite-runner skip). Beside the phase: `bun scripts/test-obligation-tags.mjs` · exit 0 · 151 suites / 0 findings; `bun scripts/structural-sibling-pins.mjs` · exit 0; `bun test packages/agentic-workflow` · 1680 pass / 18 fail — **all 18 pre-existing or load artifacts, none this unit's red**: the doc-search/embedding and sensor suites crossed the 5 s bun-default timeout under concurrent suite load (a second suite-bearing session was running on the sibling worktree), and `test/doc.query.test.mjs` (3 fail) fails identically on the stashed clean tree at this checkout, re-verified by stash-run-stash-pop. `scripts/promise-coherence` default-scan (in-flight docs) gains no new claims: no in-flight unit doc's `## Log` carries a `**F<n>**` line with a citation token or a runnable recital — grepped before wiring.
- **E11** — 2026-12-04 (leg 3), P3 — the grammar owners + writer contract, declared once:
  - `skills/execute-phase/references/FOLDING.md`: the `fold-citation@1` block lands beside `sweep-declaration@1` — fields `sha` (7–40 hex, one `git diff-tree --root` read, `fold-unrecomputable` on an unreadable commit), `target` (the `in `<repo-relative path>`` slot, S1's containment, `unparseable-claim` / `fold-mismatch`), `recital` (the fold family's `= <N>` / `→ <N>` spelling re-run as S2, `validator-mismatch`, otherwise a named skip) and `scope` (no token → no claim, S4, the reason ids stated once here and once in the engine, IR11) — plus the checklist's `promise-coherence` box naming the extended recompute, and the engine header comment now cites the landed grammar (`FOLDING.md`'s `fold-citation@1`) — leg 2's pointer resolved.
  - `skills/fold-findings/SKILL.md` + `references/FOLD_PROCESS.md`: the writer contract — a fold broadcasts only claims the machine can recompute; an irrecomputable claim is never a passing sentence (fail closed by name, or a named skip when its command this pass cannot execute); both cite `fold-citation@1` at the owner instead of restating the codes.
  - `AGENTS.md`: the `normative-surfaces@1` row `fold-citation-grammar | skills/execute-phase/references/FOLDING.md | block:fold-citation@1 | n/a | no` (the `sweep-declaration-grammar` row shape). The manifest's AGENTS.md budget is exact-pinned, so it is re-pinned at the boundary the row spends — `linesMax` 798 → 799, `machineLines` 246 → 247, `estimateMax` 17669 → 17695 (the #746 precedent), `proseLinesMax` untouched — and the eight `execute-phase:*` route ceilings re-basis to ceil(measured × 1.10) with fix 819's growth source declared per route.
- **E12** — 2026-12-04 (leg 3), the P3 gates at the working head: `bun scripts/check-skill-context.mjs` · exit 0 · `PASS context budgets: 33 skills`; `--routes` · exit 0 · `PASS route budgets: 14 routes`; `--documents` · exit 0 · `PASS context documents: 8 budgeted documents`; `bun test scripts/promise-coherence.test.mjs` · exit 0 · 44/44 (the engine comment edit touches no behavior); `bun test scripts/normative-drift.test.mjs` · exit 0 · 24/24 (the inventory row's `grammar` cell resolves, no drift); `bun scripts/test-obligation-tags.mjs` · exit 0; `bun scripts/structural-sibling-pins.mjs` · exit 0; `bun scripts/skill-lint.mjs` · verdict PASS · 0 findings. O4's single-declaration grep: `fold-citation@1` appears as the FOLDING.md declaration (+ its box's citation of it), the `AGENTS.md` inventory row and the manifest's source note — no second grammar statement; the fail-closed codes (`fold-mismatch`, `fold-unrecomputable`) appear only in the engine and the owning reference.

- **E13** — 2026-12-04/05 (leg 4), P4 — the unit verification, O3's baseline receipt:
  - `bun test scripts/promise-coherence.test.mjs` · **exit 0 · 44/44**; `bun test packages/agentic-workflow --timeout=20000` · 2659 pass / 12 fail — the 12 resolve as 3 stale-`dist` artifacts of a direct `bun test` (the package's own `tsc`-first invocation reruns 973/0) plus 9 pre-existing environment reds verified **identical at the branch base** under the same conditions (`doc.query` 19/3, `doc.hybrid` 25/6 — both green with the box's ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` unset); no stall attributable to this unit. `bun test packages/agentic-workflow-schema` (tsc-first) · **973/0**, projections drift-free both halves.
  - `bun scripts/local-gate.mjs` — the path to green, each red classified before the next run: the version-parity gate demanded release intent (`.changeset/819-fold-ledger-lines-recompute.md`, `9f048f04a`); the projection drift the branch never synced (`docs-generate` → the 819 `roadmap_summary` row, `4f24d0fc5`); the `## Fixes` one-row-per-issue live-index red **identical at base** — the Fixes-key extractor cannot key the fixes-writer's `| N |` bare cells (F2) — repaired with the extractor, `8dcc04465`; `fold-citation-grammar` unclaimed in `GATE_INVENTORY.md` (leg 3's AGENTS.md row predates the claim) — `promise-coherence-claims` row claims it, `a17a93fc4`; the pre-spec unrowed — the 646 second-read ledger gains the unit's own row, `80e1b86fc`; `SKILL_CONTEXT_BUDGETS.json` lost its trailing newline (leg 3 byte edit) — restored, `9f048f04a`.
  - Under the box's concurrent family-gate load (12-17) the wall-clock allowance records the measured kills: `ceremony-findings-ledger` 120.1s/121.3s suite-bound entry + `suiteTimeoutMs` (92f2949e3), `ceremony-workspace` 10.1s one kill (da820fc75), `single-repo-leaks` 10.0s one kill (327456e3a), and `doc.structure`'s own 240s bound exceeded twice under this box's doubled spawn cost — 360s with `run-root-suite` S15's pinned value aligned (1e1f49a47, 4ac8556e4); all with zero assertion failures inside the timed-out runs and each case green at the declared bound.
  - **The receipt run: `bun scripts/local-gate.mjs` — exit 0 — `PASS` — 21 step(s) in 474s** under `env -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_{API_KEY,BASE_URL,MODEL,MAX_REQUEST_CHARS}`: this box's ambient embedding config breaks the crate's offline-AC tests (no-key premise) and the pi embed-profile apply (already-applied abstention) in opposite directions, so no single ambient env can hold both; the crate reds are identical at base, and the scrubbed run is the clean-environment shape CI reproduces. `packages/pi-agentic-workflow` node-compat green inside the gate run at the same scrub.
  - The relay's fresh-context final review rode this leg (review pending since leg 3): whole-diff inspection against the charter, the base comparison, the engine/grammar/contract reading — one in-scope docs-only finding folded (F1) plus the gate-discovered family blockers (F2, E13's allowance records); no in-scope blocker remains.
- **D3** — 2026-12-04 (leg 4): the gate-discovered findings F1/F2 and the allowance records are **folded into this unit's PR** rather than routed as separate units: each is a mechanical, evidence-backed repair the merge gate itself named (green-gate requirement, house precedent for all three classes), and the relay's single-delivery lane keeps them with the only PR that can carry them. Disclosed cross-surface collision risk: `scripts/index-document.test.mjs`, `scripts/test-timeout-allowlist.json` and `scripts/run-root-suite.test.mjs` are shared machine surfaces other open family PRs may touch (#808's session already runs `--suite-timeout 300`) — the owner resolves the rebase; the repairs are root-cause, never a gate relaxation, and each records its own justification line.
- **E14** — 2026-12-04 (leg 4),  `runner dimension-regression --base 07a80234e` — the push range touches one review surface (`skills/execute-phase/references/FOLDING.md`, the fold-citation grammar's carrier, leg 3): the run refuses with `missing-reverification-evidence` naming exactly this unit doc as the record's evidence carrier, and the same run goes clean once this line is committed — 22 dimensions at both ends, none dropped, the carrier present.

- **F1** — 2026-12-05, folded - the P4 gate's docs finding: the projection resync of the `## Fixes` row 819 dropped the row's own `[#819]` ref because the unit doc's `roadmap_summary:` opened with none (the #569 clobber class on this unit's own row). fold `8dcc04465` in `docs/ROADMAP.md` and the `Issue [#819]` ref rides the unit doc's own frontmatter, so every regeneration keeps it - `bun scripts/docs-generate.mjs --check` exits 0 (verdict PASS). Folded during the leg that carried the gate, not after review.
- **F2** — 2026-12-05, folded - the P4 gate's blocker: the Fixes-key extractor of `scripts/index-document.test.mjs` cannot key the fixes-writer's bare-integer first cell (`| N |`, issue #514 P12's `rowUpsert` shape), so every bare cell pushed undefined and the live-index duplicate detector reds any state carrying more than one open fix - verified identical at the branch base, a blocker for the relay family's open PRs. fold `8dcc04465` in `scripts/index-document.test.mjs` with the extractor answering both published shapes and the assertion unchanged - the suite 10/0 at the repaired head. Folded during the same leg as an owner-decision-adjacent mechanical repair `D3` records.

- **E15** — 2026-12-05 (leg 4 close-out), the delivery records: the branch pushed (`origin/fix/819-fold-ledger-claim-recompute` at `9358c073d`, pre-push hook's offline subset PASS under the box-clean env) and **the PR opened: [#848](https://github.com/gtrabanco/agentic-workflow/pull/848)** (`Closes #819` in the body, the changeset, the verification notes). `runner roadmap-settle` · exit 0 · **verdict PASS, 0 violations** (313 unit docs checked) — the row settles with the merge, then the doc carries the PR URL per the merged-unit convention.

- **E16** — 2026-12-05 (merge-integration turn), `runner dimension-regression --base 1ef7da7ec` — integrating `origin/main` into the branch (merge `54941ee2a` plus the budgets re-pin and the roadmap settle) touches two review surfaces the gate re-verifies: `docs/workflow/GATE_INVENTORY.md` and `skills/review-change/references/PERSIST_AND_DECIDE.md`, both carried by main's merged units (#817's persist-guard carve-out and the inventory's gate rows), not by this unit's own change. The run refuses with `missing-reverification-evidence` at the pre-record head and the same run goes clean once this line is committed — 22 dimensions at both ends, none dropped, the carrier (`skills/product-audit/references/AUDIT_DIMENSIONS.md`) present and unchanged in count.

## Next

Nothing remains for the relay: S1–S4, O1–O4 and the receipt stage are done and
evidenced here (E9–E15), the gate is green over the push range, the review's
findings are folded, **PR #848 is open** (`Closes #819`), P5 is PASS and the
roadmap row settles with the owner's merge (then the doc carries the PR URL).
For the next session on this tree: post-merge — the row's `done` settle and the
PR-URL convention ride the merge itself; P3–P5 of this doc are closed.

## References

- Issue: https://github.com/gtrabanco/agentic-workflow/issues/819 (roadmap row
  `fold-ledger-lines-recompute`, triaged fix-now 2026-12-04).
- Family: #806 (`red-first-in-file-additions`), own unit.
- Authority: #698 S7; features 30 (`repair-receipt`) and 77 (`promise-coherence`);
  field data PR #805 / unit `801-delta-corpus-pins`.
- Pre-spec: `docs/pre-spec/2026-12-04-819-fold-ledger-lines-recompute.md`.

## Branch

`fix/819-fold-ledger-claim-recompute` (owner-created worktree
`.worktrees/fix-819-fold-ledger-claim-recompute`)

## Depends on

none — independent (soft lane order after #818 on the `general` lane is a
scheduler serialization, not a merge dependency).

## Regression scope

What previously-working behaviour must NOT break:

- Every green fold path today stays green: a fold whose claims are true and
  recomputable passes the new checker unchanged (fixture: clean fold unit doc).
- `repair-receipt emit`'s delta derivation and `repair-receipt verify`'s
  current verdicts (packages/agentic-workflow suites) still pass.
- `promise-coherence`'s existing `swept:` sweep behavior and its fixture set
  (`scripts/fixtures/promise-coherence/`) still pass.
- The merge gate does not gain false positives on docs-only folds whose
  citations are absent — a fold line with no `· fold <commit>` citation stays
  out of the recompute's scope (the claim kinds, not prose, decide).
