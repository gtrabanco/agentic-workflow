# Forensic evidence-mining report — agentic-workflow consumers `montra-hr` and `webs`

Read-only mining pass, 2026-12-29. Scope: defects caused by the agentic-workflow methodology itself
(skills, runner/crate commands, templates, init-workspace substrate, ceremony) as observed in
`~/projects/montra-hr` (18 units, relay-era, crate 5.0.x) and `~/projects/webs` (≈150+ units, mixed
pre-relay and relay era, crate 5.1.0-canary). Every finding is pinned to a quoted log passage and,
where possible, a repo-reproduction command. Categories: **a** wrong tool/runner usage, **b**
skill/doc contradictions driving rework, **c** bad/incomplete skill instructions, **d**
init-workspace/substrate defects, **e** useless ceremony, **f** review defects. Confidence:
**H** reproduced, **M** quoted, **L** inference.

Reproduction commands assume `$M=~/projects/montra-hr`, `$W=~/projects/webs`.

---

## Project montra-hr (`$M`)

### Fmw-1 [d] (confidence: H) — Bootstrap substrate shipped broken: malformed `pi-agentic-workflow.json` aborted the first two sessions before any unit work

Evidence: `docs/LOGS.md:56–79` (entries of 2026-12-09):

- line 68: *"Session aborted early: pi-agentic-workflow.json configuration failure before any unit work began."*
- line 71: *"feat/01-foundation-auth session aborted mid-triage due to malformed pi-agentic-workflow.json in the installed workflow package. … the feature pre-spec and unit doc were not created."*
- line 73: *"Aborted the session: pi-agentic-workflow.json contained a malformed JSON (missing closing bracket in the review-extras block of the AGENTS.md charter), blocking unit-lane execution."*

Reproduce: `sed -n '56,80p' $M/docs/LOGS.md`.

Why it is a workflow defect (root cause): the bootstrap path — the substrate the workflow itself
writes/handles (project config + charter block) — was delivered in a state the toolchain could not
parse. The very first `/unit-lane` contact point failed twice; unit work started only after manual
repair.

Suggested upstream fix area: init-workspace/bootstrap — a parse-and-validate step over every byte
the bootstrap writes (project pi config, charter blocks) before handing off to the lane.

---

### Fmw-2 [d] (H) — Scaffold template defects surfaced at first use: roadmap at the wrong canonical path (`RoadmapMovedError`), repository-state columns the reader refuses, dead `MIGRATION.md` reference

Evidence: `docs/LOGS.md:64–65`:

- line 64: *"Se descubrió que el template de agentic-workflow tiene dos defectos de path: roadmap en docs/features/ROADMAP.md cuando el lector exige docs/ROADMAP.md (RoadmapMovedError), y columnas de repository-state template que el lector rechaza (missing-field)."*
- line 65: *"Scaffold template defectos conocidos: roadmap path legacy, columnas repository-state erróneas, referencia muerta a MIGRATION.md."*

Reproduce: `sed -n '64,66p' $M/docs/LOGS.md`. The template fix was forked in-project as PR #2
(`fix/roadmap-canonical-path`).

Why: init-workspace copied a template whose canonical paths/headers its own runtime readers reject,
plus a doc reference to a file the scaffold never ships. Each had to be hand-repaired before any
sensor ran clean.

Suggested upstream fix area: template + init-workspace consistency gate (template self-check: every
path a runtime reader demands exists at the emitted layout).

---

### Fmw-3 [d] (H) — Hand-written roadmap row edit injected two malformed `undefined` duplicate rows; the settle step that was supposed to remove them never ran

Evidence: `git show fae23d03 -- docs/ROADMAP.md` adds:

```
+| undefined | 02-days-off-request | defined |  |  |
+| undefined | 02-days-off-request | defined |  |  |
```

and the unit doc records them three times: `docs/features/02-days-off-request/SPEC.md:551` (R1:
*"docs/ROADMAP.md carries two malformed duplicate rows (`| undefined | 02-days-off-request |
defined | |`) injected by `bb7c8648`, a docs commit that also made the real `idea → defined`
edit; they are junk with no unit behind them and are the roadmap-settle step's to remove"*), :627,
:647 (*"the settle also removes the two malformed duplicate rows at `docs/ROADMAP.md:12-13`"*).
The unit then closed **without** the settle: its `## Next` still says *"P6 the roadmap settle …
once the PR exists"* and no such settle ever fired; the junk rows were only removed later by an
unrelated docs batch (current `docs/ROADMAP.md` contains no `undefined` row — `rg -n "undefined" docs/ROADMAP.md` → no hits).

Reproduce: `git -C $M show fae23d03 -- docs/ROADMAP.md | sed -n '8,12p'`.

Why: two writers (hand row-edit via the writer receipt-less path, and the `rowUpsert` settle) plus a
close-out that can complete without the settle step — nothing machine-checked "no malformed rows at
head".

Suggested upstream fix area: roadmap writer/gate — refuse or auto-repair rows whose first cell is
not a known id; make the settle a closeout precondition, not a nit.

---

### Fmw-4 [d] (H) — `decisions.md` ledger corrupt fences survived `unit-doc validate` across two relay legs (review finding F3)

Evidence: `docs/features/02-days-off-request/SPEC.md:578–603` (R2):

- *"F3 — the ledger was corrupt and the validator was silent. `decisions.md`'s `residual-promise@1` block never closed: the assumptions prose and the following block's opener were nested inside it, and a second stray ` ```text ` opener sat after the P5 record. A strict fence parse of the inherited file yields 12 'blocks' of which two open without closing, and the corruption cascades so that the pairing is only arithmetically balanced by accident. `unit-doc validate` returned `violations: []` throughout, which is why it survived two legs."*

The defect is still visible in the shipped file: `docs/features/02-days-off-request/decisions.md:33–36`
and `:107–111` show a `justification …` row followed by a bare ` ```text ` opener and a *second*
`path-protection-records@1` header before any closing fence (duplicated headers back-to-back), e.g.
`awk '/^```/{n++} END{print n}' $M/docs/features/02-days-off-request/decisions.md` → 34 (only
globally balanced; locally unbalanced around :27–36). A later repair commit exists
(`9ddf49fa`/`fd29d975`), but the duplicated `path-protection-records@1` header pattern remains.

Reproduce: `sed -n '27,36p' $M/docs/features/02-days-off-request/decisions.md` and
`rg -c '^```' $M/docs/features/02-days-off-request/decisions.md`.

Why: the ledger-append path (path-protection justification rows) could open a new fenced block
without closing the previous one, and the validator's fence check only tested global balance —
a corrupt carrier passed `ok:true` on every subsequent leg, which is exactly what led review
attempt 2 to catch it by hand.

Suggested upstream fix area: ledger writer (`path-protection-records@1` appender) + `unit-doc
validate` — per-block open/close check, not a global count; refuse an appender that leaves an
unclosed fence.

---

### Fmw-5 [f] (H) — Review cycles 2 and 3 both stayed inside the fold they were reviewing; the product's own money path was broken (F4) and was only found at the last attempt, with the budget already spent

Evidence: `docs/features/02-days-off-request/SPEC.md:656–686` (R3):

- *"F4: the product cannot file a request at all. `installInitialBalance` creates the year's balance from the caller's `grantedDays` **default of 0** … nothing ever grants. Reproduced end to end (E36–E38) … every reservation path returns `insufficient_balance`. F4 … is a blocker on S1 that two review attempts missed because both stayed inside the correction they were reviewing."*
- *"Attempts used: 3 of 3. The budget is spent: no further review or correction leg is dispatched from this relay."*

Reproduce: `sed -n '656,690p' $M/docs/features/02-days-off-request/SPEC.md`; the reproducer is
recorded at E36–E37 (`installInitialBalance({grantedDays:12})` then `reserveRequestDays(5)` rejects).

Why: the relay review ladder narrows each attempt to "the fold's changed evidence" (a scope the
process itself mandates) — so a fresh whole-surface read only happens with the final attempt, and
when that read finds a real blocker there is no budget left to re-verify the repair.

Suggested upstream fix area: relay/review ladder (unit-lane/relay skills) — reserve one
whole-result pass unconditionally, or allow the budget to extend when the last whole-pass finds an
in-scope blocker.

---

### Fmw-6 [f/e] (H) — Feature 02 closed with no REVIEW-PASS receipt at all: R1–R3 all BLOCKED, budget exhausted, approval deferred to a "remaining gap" that was never closed; downstream units inherit the gap

Evidence:

- `docs/features/03-chain-approval/SPEC.md:258–264` (Known pre-existing issues): *"the review budget was exhausted (R1–R3, all BLOCKED on findings since folded; the last disposition in [02's Log]…) … the missing receipt is 02's own close-out gap, recorded here so the review pack does not count it against 03's review pass."*
- `docs/features/02-days-off-request/SPEC.md` "## Next (after the P9 fix — F4 folded, the review pass is the remaining gap)": *"the review pass — the relay's review budget was spent on R1–R3 (all BLOCKED on now-folded findings), so the approval of the full delivery (F4's fix included) is the next leg's slice"* — and no further review was ever recorded in the doc.

Why: the process allows a unit to be "done enough" (gate green, folds verified by their own
reproducers) while the review approval vanishes into the exhausted budget; the debt then has to be
manually annotated in sibling units.

Suggested upstream fix area: relay closeout/flow — a machine-checkable "review receipt present"
condition before `State: Complete` (montra later reinvented this by hand for PR #3/PR #6 verification).

---

### Fmw-7 [f] (H) — Feature 04: the fresh review's own fix instruction produced a regression that had to be re-fixed by the verifier; the unit then closed with the review receipt declared absent (`missing-review-receipt`)

Evidence: `docs/features/04-lft-balances/SPEC.md:550–556` (R3):

- *"Verdict `REVIEW-FAIL`: one BLOCKER the fold had introduced and one WARNING, both confirmed by replaying their probes. The BLOCKER: removing the `reached` short-circuit made `carriedInto` count a year's *own* unused days as carry into itself — reading the same year twice raised the grant by the carry cap (`12 → 18` for an `accrue`/6 policy)."*

and `:583–588` (E14/D6 close-out):

- *"E14 — … `review-receipt verify --pr 6` · exit 3 · `status: absent`, `code: missing-review-receipt` — PR #6's head … carries no `REVIEW-PASS` marker. The relay's coherence-review budget was spent (cycles 1–3, `R1`–`R3`); the post-`R3` folds (`F5`) were verified by reproducer (`V5`) but never fresh-reviewed. The owner decided 2026-12-14 to **accept the verified folds and close the unit without the review receipt**."

The journal corroborates the regression's origin and its by-hand repair:
`.agentic-workflow/journal/20261211T050535Z-feat-04-lft-balances-narrative-01a26267-8277-724b-bccc-0b147d0c55dd.md:4`
(*"the fix turned it green… Folded F4 but a fresh independent review on cycle 3 caught a regression I'd introduced: a year carried its own unused days into itself… Corrected the fold"*).

Reproduce: `sed -n '550,560p' $M/docs/features/04-lft-balances/SPEC.md` and
`rg -n "missing-review-receipt" $M/docs -S`.

Why: this is the review/verifier role bleed the method warns about — the reviewer's prescription
was wrong, the implementer fixed it, and by then the cycle budget (3) was gone, so the merge went
out with **no** review receipt at all (owner-waived). Three full review cycles also produced three
BLOCKERs found one at a time (migration data loss F1 in R1, mid-year grant F4 in R2, carry
regression F5-related in R3) rather than a batch.

Suggested upstream fix area: review ladder (review-change + relay tier budget) — batch verification
in cycle 1; make `missing-review-receipt` at close a hard blocker instead of an owner-waivable note.

---

### Fmw-8 [f] (H) — Relay 06: coherence-review attempt 2 found a NEW blocker that the previous fold itself had introduced (emulated actor approved out of order)

Evidence: `.agentic-workflow/journal/20261212T040434Z-feat-06-dev-toolbar-emulator-narrative-01a2684c-f2fd-7515-a9d3-b8e43be9b7dd.md:4–5`:

- *"…found F1 genuinely closed… It also found a new blocker I had introduced myself: the demo-hop device read every domain refusal as approval, so an emulated employee could approve out of order and an emulated reject reached the trail as `request.node_approved`. Corrected it in one predicate (`demoHopAllowed`, src/data/chain.ts)…"*
- *"Three guards I wrote were unreachable and got deleted rather than left as decoration."*

Reproduce: `sed -n '1,12p' $M/.agentic-workflow/journal/20261212T040434Z-feat-06-dev-toolbar-emulator-narrative-01a2684c-f2fd-7515-a9d3-b8e43be9b7dd.md`.

Why: the fold ladder had shipped unreachable guards and a semantics-breaking device; the review pass
both caught the new defect and had to dominate the repair. That three guards the author wrote were
unreachable suggests no dead-code check ran over the fold (the diff-budget gate measures size, not
reachability).

Suggested upstream fix area: fold-findings/review-lint — a "guards actually reachable via any
shipped path" check on fold commits.

---

### Fmw-9 [a+b] (H) — Runner/crate surface defects the project had to route around: gate-receipt mis-routes its own spawn (degraded receipts on green gates), the symlinked bin silently exits 0 (upstream #1015), and the released lint refuses bytes the documented writer produces (#1000)

Evidence:

- `docs/fix/22-half-day-requests/SPEC.md` G8 + E12 + the L2 paragraph: *"the receipt producer's degraded refusal the earlier legs recorded (G8, relay 21's leg 3) proved to be a provenance artifact… the pi-bundled ELF binary misroutes its own `process.execPath` as the gate interpreter (`gateArgv` in the crate's `src/gate-receipt/index.mjs`), so the gate script arrived as the binary's argv[1] and the binary refused it as a service; the same command through the bun-runnable crate … answers verdict **pass**"*.
- `docs/fix/26-audit-1-deps-detectors-walkthrough/SPEC.md` + journal `20261224T155221Z…:5`: *"pi-tool gotcha recorded — `agentic_workflow_run` mis-resolves gate-receipt's `--gate` spawn path, so the crate CLI ran via bun directly"*.
- `.agentic-workflow/journal/20261216T164633Z-docs-product-audit-1-narrative-01a27a31-346d-70f1-a30e-6068d2b56f7c.md:4–5`: *"agentic-workflow#1000 (writer/lint disagreement: a `--supersedes` correction of a shared-slug entry lands a chain the released 5.0.0 lint refuses; the fix exists only in an unreleased 5.1.0-canary, so the weekly journal CI blocks until a release) and #1015 (the bin's ESM entry-guard never fires under symlinked installs, so every subcommand including `--help` exits 0 printing nothing; reproduced deterministically: symlink 0 bytes vs direct path 403-B receipt)"*. The workaround, same file: *"the runner must be invoked via the module path (bun …/bin/agentic-workflow.mjs <sub>), never the ~/.bun/bin symlink."*

Reproduce: `rg -n "unrecognized-gate-output|misroutes|via bun directly" $M/docs $M/.agentic-workflow/journal -S`.

Why: the deterministic layer the whole ceremony leans on mis-fired in the consumer's default
invocation form; each unit had to discover the same workaround independently (relay 21 and 22 both
re-derived it), and the released toolchain contradicted its own docs on two surfaces (#1000, #1015)
with fixes only in an unreleased canary.

Suggested upstream fix area: crate `gate-receipt` (`gateArgv` resolution), bin entry-guard
(#1015), and release policy — a documented flag must not land behavior only in canary (#1000);
the setup-docs should name the correct invocation instead of leaving it to be re-derived per relay.

---

### Fmw-10 [a/e] (H) — Log/ledger bookkeeping churn: phase rows recorded under the wrong label (append-only forces in-place correction notes) and journal fragments correcting each other's mechanical headers

Evidence:

- `docs/features/02-days-off-request/SPEC.md` (P3 entry): *"this line corrects the label of the previous `P2` row, which recorded P1's work — the log is append-only, so it is noted rather than rewritten"*.
- `.agentic-workflow/journal/20261210T053507Z-feat-02-days-off-request-narrative-01a25d1e-b963-7432-b67d-ed9a1ee51f63.md:4`: *"CORRECTS 20261210T053451Z-feat-02-days-off-request-narrative-local.md, whose mechanical header (41 commits / 53 files over 010b3a55..ae2f9dba) spans the whole feature branch; this session's own slice is 2 commits …"*.
- `.agentic-workflow/journal/20261212T040621Z-…` *"Correction of the 04:05 fragment, whose Next line went stale mid-session"*; also `20261210T171852Z…` *"Correction of this session's earlier fragment: the session is closed."*

Reproduce: `rg -n "CORRECTS|Correction of" $M/.agentic-workflow/journal -S | head`.

Why: the append-only writer ships no machine-legible supersede/correction mechanism at the level
consumers actually need (per-fragment corrections), so correctness info accumulates only in prose
correction notes — and one of those corrections (`--supersedes` on a shared slug) is the exact case
the released lint refuses (Fmw-9/#1000).

Suggested upstream fix area: journal writer (`journal-fragment-grammar`/`--supersedes` path) +
released lint parity.

---

### Fmw-11 [e] (H) — The diff-budget gate normalized into paperwork: real, necessary feature increments repeatedly breach the 400-line default and become "declared exception" blocks

Evidence:

- `docs/features/03-chain-approval/SPEC.md:1112–1119`: *"DIFF-GUARD BREACH — 1928 lines / 18 files … X1 = P1 (928 lines / 6 files), X2 = P2 (762 lines / 11 files) — the remnant is the log-correction sliver … X1 and X2 are the unit's declared `diff-budget-exception@1` rows"*.
- `docs/fix/31-notifications/SPEC.md` E11: *"DIFF-GUARD BREACH — 1941 lines / 28 files against the 400-line / 8-file unit-route ceiling; recorded as the unit's declared exception block `diff-budget-exception@1` in `decisions.md` (X1 = P1's 777 lines / 14 files, X2 = P2's 397 lines / 8 files inside the ceiling) — a recorded exception, never a shrunk diff"*.
- `docs/features/02-days-off-request/SPEC.md` (P3): *"One `diff-budget-exception@1` row (X1) because `runner diff-guard --base 7447d19` measures the leg-1 base and so counts P1's landed work; the phase's own diff is 694 authored lines / 8 files."*

Reproduce: `rg -n "DIFF-GUARD BREACH|diff-budget-exception" $M/docs -S | head`.

Why: the ceiling is static while unit increments are not; three of three large units breached it,
wrote multi-row exception ledgers, and the gate provided no protection beyond making someone write
a justification. Ceremony output with no consumer.

Suggested upstream fix area: diff-guard — per-tier budgets sized off the triage'd surface, or an
explicit pre-declared budget at plan time instead of post-hoc exception blocks.

---

### Fmw-12 [f] (H) — Mechanical review-comment sensor false-blocked the unit's own record (phase-lint flagged the doc, not the delivery)

Evidence: `docs/features/03-chain-approval/SPEC.md` (E47): *"The first run of this sensor returned BLOCKED on one doc finding, `task-link-dangling: P8 implements S1a, which ## Specs does not declare`, and P8 now cites `S1, S2`: `S1a` is a correction sub-id of `S1` (the `spec-requirement@1` grammar's third shape), not a requirement of its own, and the finding was the record's error rather than the delivery's."*

Reproduce: `rg -n "task-link-dangling" $M/docs -S`.

Why: the fix leg had to be re-issued because the doc grammar's third shape was not recognized by the
sensor reading it — a carrier-vs-reader contract drift that cost a leg.

Suggested upstream fix area: phase-lint/spec-requirement grammar — the sensor must accept every
shape the grammar publishes.

---

### Fmw-13 [f] (H) — Review-comment lint missed a real security bug the owner later hit in production terms: sign-in had no origin check (feature 01 E36→P7)

Evidence: `docs/features/01-foundation-auth/SPEC.md` E36: *"**no origin check runs on the sign-in path**: with a session cookie present a foreign origin is refused (`403 INVALID_ORIGIN`), but a POST carrying no cookie — the sign-in itself — is accepted from any origin. Our own handlers (`src/endpoints/auth/login.ts`, `src/endpoints/auth/logout.ts`) never pass through better-auth's router, so nothing guarded them at all."* (The fix shipped as P7, `checkOrigin`, fold `a65934c4`.)

Reproduce: `rg -n "INVALID_ORIGIN|checkOrigin" $M/docs/features/01-foundation-auth/SPEC.md | head`.

Why: the login CSRF hole survived P1–P6 plus all obligations (their E-sweeps read handlers, never
probed originless posts); only a dedicated adversarial probe (E36) found it. The obligation sheets
never named origin as a covered axis for new endpoints.

Suggested upstream fix area: review-security axis — a standing "new unauthenticated boundary ⇒
origin/csrf check" candidate that obligations must either cover or disclaim.

---

### Fmw-14 [e/f] (H) — fix/13 burned five review cycles on one fix unit (R1 FAIL, R2 FAIL, R3 FAIL, R4 PASS, R5 report-notes), each cycle folding 6–10 findings

Evidence: `docs/fix/13-approval-document/SPEC.md:765` (R1), `:800` (R2), `:831` (R3), `:1010` (R4 PASS), `:1044` (R5) — e.g. R1 head: *"2026-12-26, `/review-change` at HEAD `02f39b` — verdict FAIL"*; fold commits `7a263e8e`/`77d510f2` fold F2–F13.

Reproduce: `rg -n "\*\*R[0-9]\*\*" $M/docs/fix/13-approval-document/SPEC.md`.

Why: a fix-sized unit entered review with a 13-finding backlog — the plan/implementation quality
gates (obligations, validator suites) did not shrink the review surface the way the ceremony
assumes, and the loop cost five full cycles to converge.

Suggested upstream fix area: findings-carrier pre-review dedup/verification step, or a budget rule
that requires findings to be verified in-loop before review-change instead of after.

---

### Fmw-15 [d] (H) — Post-merge documentation drift the ceremony never gates away: `docs/ROADMAP.md` rows for merged units still read `defined`/`in-progress`

Evidence (current tree):

- `$M/docs/ROADMAP.md:12` — row 10 `policy-config-ui` reads `defined` although its review pass passed (`docs/features/10-policy-config-ui/SPEC.md:250`: *"R2 (cycle 2 …) returns REVIEW-PASS"*) and PR #34 was the merge target.
- `$M/docs/ROADMAP.md:25–30` — Fixes rows #13 (`in-progress`), #22 (`in-progress · PR #36 open — awaiting the owner's merge`), #31 (`in-progress · coherence review passed — PR #38 open`): the PRs exist and are the recorded merge path, but the rows stay frozen mid-pipeline; feature 02's row also only reached `done` retroactively via D6's manual settle (`04 SPEC.md:600–606`).

Reproduce: `sed -n '12,13p' $M/docs/ROADMAP.md; sed -n '25,31p' $M/docs/ROADMAP.md`; cross-check
`rg -n "REVIEW-PASS" $M/docs/features/10-policy-config-ui/SPEC.md`.

Why: the settle command exists (`runner roadmap fixrow`/`rowUpsert`) but nothing closes the loop:
no sensor flags a row whose unit doc says REVIEW-PASS/merged while the row reads `defined`/`in-progress`. Even units with passing reviews accumulate stale rows.

Suggested upstream fix area: roadmap-settle/debt sweep — add "row status vs unit-doc review
receipt" to `runner roadmap check` (it currently only validates slugs/shapes).

---

### Fmw-16 [c] (M) — Recurring gate flake translated into per-unit gate debt: the 5000 ms bun-test default class failed whole runs under host load (units 03, 04, 21, 22)

Evidence:

- `docs/features/04-lft-balances/SPEC.md` G5: *"Two runs of the same command inside the review window were red on `tests/boundary/layer-boundary.test.ts` only, each time as `timed out after 5000ms` — the case's probes measured 2.5–7s per eslint spawn on this host (load average ~25 from other worktrees), so the red was the harness's own budget, not the change"*.
- `docs/fix/21-chain-skip/SPEC.md` E12: *"891 pass / 25 fail — every fail the pre-existing 5000ms bun-test timeout class … three loads (22, 14, 12) — environmental, not this unit's"*.
- `docs/features/10-policy-config-ui/SPEC.md:242` re-confirms: *"Known pre-existing 5000ms bun-test timeout class under heavy host load (observed and reproduced at `main`…) — not a unit-10 regression."

Reproduce: `rg -n "5000ms|timed out after" $M/docs -S | head`.

Why: the gate's default ceiling is host-load-sensitive in exactly the environment the workflow
installs (worktrees + local work); each affected unit pays gate-red noise and per-unit repair notes,
and the suite itself learned per-case budgeting only after a review flagged it (04 F3's 30 s fix).

Suggested upstream fix area: gate runner default (raise per-test budget or make it load-aware), or
an out-of-the-box per-suite timeout declaration.

---

### Fmw-17 [e] (H) — Ceremony fragment residue: a sensor-probe journal fragment with no session id and an empty commit-range was left in the carrier

Evidence: `$M/.agentic-workflow/journal/20261210T171900Z-feat-02-days-off-request-narrative-local.md`
exists as a pure probe of the close refusal; the correction entry says *".agentic-workflow/journal/
20261210T171900Z (shared local identity, empty commit-range cell) was a sensor diagnostic of the
close refusal; the aggregator may keep or fold it per its own rules."*
Reproduce: `ls $M/.agentic-workflow/journal/20261210T171900Z*`.

Why: the aggregator had no rule to fold probe fragments, so diagnostic junk persists as an entry.

Suggested upstream fix area: journal aggregator — drop/fold fragments that fail the mechanical
header invariants.

---

### Fmw-18 [f] (H) — Reviewer found its own ledger broken in both directions: 03's R2 caught the review heading's own P5 record claiming a fix that was never issued

Evidence: `docs/features/03-chain-approval/SPEC.md` R1 finding F2 + V2: *"P5's recorded correction (3) is false about the code… A record that claims a defect was fixed when the statement was never issued is the same class of untruth as leaving the defect: it makes the next reader stop looking."* — and the probe V2 shows nothing was wrong. Fix: the P5 note in place.

Reproduce: `rg -n "the same class of untruth" $M/docs/features/03-chain-approval/SPEC.md`.

Why: the review pass's honesty obligations (R-finding F2, docs-only) were reached only because a
reviewer re-read the log against the code; no lint checks P-line claims against commands actually
run in that leg. Same family as Fmw-4 (record corruption surviving validation).

Suggested upstream fix area: phase-lint/progress receipts — an "E/G line cited by a P line exists"
check.

---

### Fmw-19 [d] (M) — better-auth version/provenance debt: the scaffold's auth substrate pulled a library whose session-round-trip contract mismatched the D1 shim (feature 01 F1: `SCHEMA_MISMATCH`)

Evidence: `$M/docs/features/01-foundation-auth/SPEC.md` E23 + F1: *"better-auth 1.7.30's runtime schema validation reads this D1 binding as tables with no columns and refuses with `SCHEMA_MISMATCH`"; F1's fold `01c90f0` rewrote the test driver to the D1 face. The journal (`20261210T170625Z…`)
records the same cause for the earlier blocker: *"the fix was the test D1 driver, not better-auth"*.
Reproduce: `rg -n "SCHEMA_MISMATCH" $M/docs/features/01-foundation-auth/SPEC.md`.

Why: init-workspace's scaffold stacked three independent systems (better-auth + D1 + test shim) with
no glue contract; the agent had to write the driver shim itself — a substrate-completeness gap, not a project bug.

Suggested upstream fix area: init-workspace adapters — ship a validated D1 test-driving shim with
the scaffold when the auth stack is chosen.

---

### Fmw-20 [e] (H) — Elicitation/notify ceremony gaps surfaced only via relay reports: relay tier resolution requires an undocumented `--project` flag and refuses budget budgets with `SKILL_CONTEXT_BUDGETS` absent (observed on the sibling `webs` install of the same crate; montra's `runner relay tiers 31-notifications` refuses for the same configreach reason)

Evidence: `$M/docs/fix/31-notifications/SPEC.md` lane mechanics note: *"`runner relay tiers 31-notifications` refuses (`execute leg` route unconfigured) when the packet's project config is unreachable — a lane mechanics gap, not a code gap; *does-not-affect* this unit's code (the packet bootstrap records the runner answer)."* (Sibling evidence in `webs/.agentic-workflow/journal/20261227T022323Z-…:7`: *"Relay tier resolution requires `--project .pi/pi-agentic-workflow.json5` (bare call misreports the route as unresolved); relay budget is refused (no `SKILL_CONTEXT_BUDGETS.json` in this install)"*.)

Reproduce: `rg -n "relay tiers .*refuses|unreachable" $M/docs/fix/31-notifications/SPEC.md`.

Why: the relay ceremony degraded silently on two of its sub-steps simply because of config-file
innovation surface (json5 vs json naming, budgets manifest); nothing told the agent.

Suggested upstream fix area: relay runner — name the config contract in the tool's error output
instead of a plain refusal.

---

## Project webs (`$W`)

### Fmw-21 [f] (H) — Feature 46 "done" shipped an authoring system nobody could use: the TipTap editor component was never imported; the review pass never walked the admin page

Evidence: `docs/LOGS.md:249–255` (2026-07-17T20:16 entry) — *"found feature 46 (blog-platform) already merged (PR #220) and its own TASKS.md/progress.md P1 entries just stale (doc drift, not missing work). Pushed back on that assessment with evidence; the owner insisted P1 wasn't actually done and named the concrete gap: 'no way to write posts in the admin dashboard.' Investigation confirmed it — `BlockEditor.astro` (TipTap editor, built in P2) was never imported anywhere; the edit page used a raw textarea holding TipTap JSON as plain text."*
The record fossilized it: `docs/features/46-blog-platform/` was roadmap-`done` and its PRs merged
before issue #265 was even filed; review cycles on that feature never touched the admin page
(device-level verification was "local browser vitest mock" only).

Reproduce: `rg -n "never imported anywhere" $W/docs/LOGS.md`; `rg -n "46-blog-platform" $W/docs/features/46-blog-platform/decisions.md | head -3`.

Why: the review ladder and the mechanical gate were both green on a unit whose primary user-facing
surface had no user. Nothing obliged the reviewer (or the phase evidence) to exercise the changed
admin UI end-to-end; the "45 pass" test suite tested units, not the page.

Suggested upstream fix area: review-verify/audit-pr — for units that declare a user-facing surface,
walk that surface (an integration route) before MERGE-READY.

---

### Fmw-22 [f] (H) — `/audit-pr`'s merge gate blocked on a mis-parse of the PR body's negation ("does not close #250" registered as a `closingIssuesReferences` entry)

Evidence: `docs/LOGS.md:259–262` (2026-07-15T22:30 entry): *"Ran `/audit-pr` on PR #258 — verdict BLOCKED on 3 gates (CI red on `manual-action-guard`, `/review-change` never run, PR body's negated 'does not close #250' registered as a real `closingIssuesReferences` entry, violating PD-6)."* — and the fix session shows the same toolespace misread later corrected: *"confirmed via `gh pr view --json closingIssuesReferences` that GitHub stopped registering #250 as a closing reference"* after rewording to *"#250 is **not** closed by this PR"* (2026-07-15T23:15 entry).

Reproduce: `sed -n '255,270p' $W/docs/LOGS.md`.

Why: the merge gate derived a blocker from prose semantics rather than the machine attribute, and
the fix was a wording edit — the audit was right that the close-slip existed, wrong about why, and
the correction introduced no functional change.

Suggested upstream fix area: audit-pr — read `closingIssuesReferences` (the API field) as the
source of truth for PD-6, and phrase the finding as "GitHub currently links #250" instead of attributing it to the PR body wording.

---

### Fmw-23 [f] (H) — Review session destabilized by an external actor switching the checkout mid-review; evidence had to be re-pinned to a detached worktree; model concurrency 429 forced a sequential rerun

Evidence: `docs/LOGS.md:325–331` (2026-11-08T14:15 entry): *"During the run an external actor switched the workspace checkout from `fix/391-admin-dashboard-cleanup` to `feat/54-gruxon-blog-decision` mid-pass, causing multiple reviewer children to lose evidence — resolved by pinning all reads to a detached worktree (`/tmp/r391-fix` at commit `a01636c`). Also hit a deepseek-v4-flash concurrency limit (429, max 5 simultaneous) requiring a sequential re-run."*

Reproduce: `sed -n '320,335p' $W/docs/LOGS.md`.

Why: the review-change contract gave the reviewer a workspace-owned (mutable) working tree as its
evidence base instead of a pinned tree; with the same session serving both the PR branch check and
the unit review, the identity of "what was reviewed" broke.

Suggested upstream fix area: review-change — mandate a worktree/commit pin as the evidence anchor
for every pass (the fix invented by this project should be the shipped rule).

---

### Fmw-24 [d] (H) — Runtime scripts the lane depends on were not shipped by the pi package: the project vendored 10 scripts + ADR 0050 to unblock a review

Evidence: `docs/LOGS.md:339–341` (2026-11-08T14:28 entry): *"Workflow substrate upgraded: 10 new scripts vendored (review-receipt, diff-guard, unit-route, ledger-provenance, etc.) + ADR 0050 … Vendor of agentic-workflow runtime scripts (10 scripts, ADR 0050) was needed for review-receipt.mjs / unit-route.mjs which are expected by the lane."*

Reproduce: `sed -n '336,344p' $W/docs/LOGS.md`; `ls $W/scripts | rg "review-receipt|unit-route|ledger-provenance"` (they sit in `scripts/`).

Why: skill references named runner subcommands the installed pi package didn't ship, so the
consumer project forked the runner scripts — each fork now diverges silently from upstream releases.

Suggested upstream fix area: pi package — ship (or stub-and-refuse) every script a skill cites
(IR14-style "check availability once per session" is not enough when the skill cannot run without it).

---

### Fmw-25 [d] (H) — `roadmap-settle` always verdicts FAIL: 75 standing violations the ceremony delights in recording but never fixing

Evidence: `docs/features/437-emdash-ai-translation/SPEC.md:202` and `.agentic-workflow/relays/437-emdash-ai-translation/log.md:100`: *"roadmap-settle overall verdict remains FAIL on 75 pre-existing violations outside 437 (62 slug-mismatch, 7 row-short, 6 slug-placeholder) — no violation names 437; recorded as out of scope in earlier packets too"*. The same wording recurs in unit 415 (`415-…/SPEC.md:318`: *"`roadmap-settle` run: `ok:false` on 60 pre-existing `slug-mismatch` rows… none of them 415"*).

Reproduce: `rg -n "roadmap-settle" $W/docs/features -S | head`.

Why: the settle gate reports a permanently-red project-wide backlog on every unit and then waves
it through as "out of scope"; 74+ violations are structural debt the ceremony collects from no
one.

Suggested upstream fix area: roadmap-settle — a one-shot debt mode (scaffold a batch-fix unit) or
scope the gate to the unit's rows only, making the global verdict non-blocking.

---

### Fmw-26 [a] (H) — `rowUpsert` tool models the roadmap's fixes table wrong: settling a row silently dropped the Site cell (6-column table, 5-field model)

Evidence: `.agentic-workflow/relays/437-emdash-ai-translation/log.md:96`: *"the rowUpsert tool models the 6-column table with 5 fields and dropped the Site cell, so the row was rebuilt from HEAD with only the status cell changed (every other cell byte-identical; correct `rowUpsert` order is nn, slug, status, dependsOn=Depends-on, description=Summary)."*

Reproduce: `rg -n "6-column table with 5 fields" $W/.agentic-workflow/relays -S`.

Why: the runner's table model lagged the template's own table shape; the settle step that is
supposed to be byte-precise needed a manual HEAD-rebuild fallback each time.

Suggested upstream fix area: roadmap writer — read the header row to derive the column count, or
fail closed on a header/model mismatch.

---

### Fmw-27 [b] (H) — `unit-doc validate` refused a mid-pipeline shape change: unit 416's doc had to be migrated to "spec-by-reference" mid-unit because legacy sections became illegal

Evidence: `.agentic-workflow/journal/20261217T014653Z-feat-416-newsletter-deactivation-and-brevo-removal-narrative-01a28115-0e0d-7053-bbfb-8b7181563d57.md:5`: *"Unit doc migrated to the spec-by-reference shape after unit-doc validate refused the legacy sections (Evidence/Progress log/Why/User outcome are legacy-only carriers)."*

Reproduce: `rg -n "legacy-only carriers" $W/.agentic-workflow/journal -S`.

Why: the validator hard-failed on shapes it used to produce; the migration tool (init-workspace
upgrade) is the sanctioned path, but a relay leg doing the migration by hand is ceremony debt from
a format change shipped without a bridge.

Suggested upstream fix area: validation/migration — the validator should name the exact migration
command on refusal (and init-workspace should be required before the new validator lands).

---

### Fmw-28 [a/e] (H) — The manual-action guard accumulated its own false-positive/negative fix lineage — including failing on its own fix PR

Evidence:

- `docs/fix/32-manual-action-guard-prose-false-positive/SPEC.md:27–35`: three false positives in feature 18 alone, including `docs/features/18-api-documentation/progress.md`, *"Same file again after a partial reword"* — the guard scanned all added `.md` lines for secret phrases.
- `docs/fix/37-manual-action-guard-false-negative/SPEC.md:32–36`: the inverse miss — *"the guard reported 'No manual steps detected' when that PR genuinely required provisioning both a secret … and a rate-limiting binding… These gaps let the PR merge green while the deploy would be broken."*
- `docs/fix/426-manual-action-guard-devvars-removal-false-positive/SPEC.md` (Issue block + Journal `20261217T035935Z…:4`): *"the classifier's comments contain the trigger phrases — added a precise exclusion for scripts/manual-action-guard*"* i.e. the guard failed on its own fix PR #428; and the removal-only `.dev.vars.example` edit was flagged as requiring `wrangler secret put` — *"an actively wrong instruction for a removal"*.
- `docs/fix/431-bun-lockfile-version-drift/SPEC.md` + `20261226T205759Z-…`: a **new independent** guard had to be written at pre-push for a different class (bun.lock version drift), because the existing guards did not cover it and the deploy pipeline was red on `main` (`UnknownLockfileVersion`).

Reproduce: `rg -n "false positive|false negative|subject-case|UnknownLockfileVersion" $W/docs/fix/32-* $W/docs/fix/37-* $W/docs/fix/426-* -S | head -20`; `rg -n "manual-action-guard" $W/scripts/manual-action-guard.ts | head`.

Why: guard-style ceremony kept shipping adversarial behavior — each fix introduced a new narrow
exclusion, then the next feature tripped it again. The workflow's fail-safe instinct (keep the
signal on empty diff, `|| true` in shell) is good; nothing governed *which* authorities (prose,
comment, hook) were exempt, so every exemption was re-derived per incident.

Suggested upstream fix area: template — ship the guard with a declared allowlist surface (prose
paths, comment lines, its own source) and a self-test; or fold these clusters into the workflow's
`guard-reference` table so each new exemption is a registry row, not a new regex.

---

### Fmw-29 [d] (H) — Orphaned/duplicate fix folders: a "verification-only" SPEC was written for an issue already closed by a different fix, and the roadmap carries #306 twice

Evidence: `$W/docs/fix/306-blockeditor-already-done/` (created 2026-08-06 as part of the batch
`docs/fix/{#140,#142,#194,#198,#211,#306}-remediation-batch`, per `git log --format='%ad' -1 -- docs/fix/306-blockeditor-already-done/` → 2026-08-06) — its Goal says *"Verification SPEC for a previously closed issue. The fix was implemented in PR #327"* — while `$W/docs/fix/306-blockeditor-hardcoded-strings/` (created 2026-07-23) is the real fix SPEC. The roadmap mirrors the duplication: `docs/ROADMAP.md:170` folds #306 into the batch row, and `docs/ROADMAP.md:209` keeps a standalone `#306` row.

Reproduce: `ls -la $W/docs/fix | rg 306`; `rg -n "\| #306 \|" $W/docs/ROADMAP.md`.

Why: the audit/batch tooling that reconstructs fix folders for verification does not check whether
a folder already exists for the same issue — it produced a second SPEC for the same fix, and the
roadmap validator did not flag a double issue id across rows.

Suggested upstream fix area: fix-index/settle — refuse a Fixes row whose issue id already appears
in another row; the remediation batch skill should diff its generated fix folder against existing
ones.

---

### Fmw-30 [a] (H) — Post-merge index hygiene was left to session prose: a "Next" reminder recurred at least five times without ever being automated

Evidence: `docs/LOGS.md:97` (*"both fix-index rows (`docs/fix/README.md` #182 and #171) still list `done · [#pr]` even though both PRs are now merged — the post-merge close-out step … was never run"*), `:104` (*"#193 row still says `in-review · [#196]` even though PR #196 is merged…"*), `:114` (*"`docs/fix/README.md`'s #170 and #172 rows still say `done · [#pr]`…"*), `:118` (*"The `docs/fix/README.md` rows for #191 … should be pruned on the next housekeeping pass"*). Later `docs/LOGS.md:296` audit-docs FAIL: (1) *"remove both merged rows (#228/#244, #245/#246) from `docs/fix/README.md`; (2) backfill feature 46's stale P1 progress/TASKS entries…"*.

Reproduce: `rg -n "still list|should be pruned|next housekeeping|post-merge close-out" $W/docs/LOGS.md | head`.

Why: the same post-merge index step was re-derived by the agent (and re-flagged by audit-docs) a
dozen times across sessions; there is no command for "row is merged ⇒ flip/prune row" so everything
runs on human/agent memory.

Suggested upstream fix area: a merge-gate hook (or `runner roadmap settle` variant) keyed on
`gh pr view --json state=MERGED` for the branch's tracked rows.

---

### Fmw-31 [f] (H) — Multi-writer gate never fires: CI was green while deploys shipped from `main` at a commit with a failing gate (issue #289), and a queued-ingestion outage ran 15 days before `/product-audit` was asked

Evidence: `docs/LOGS.md:301` (2026-07-19T22:30 entry): *"Separately found `main` deployed to production at a commit (`c15b16c`) with a **failing CI gate** (deploys aren't gated on the CI check), and reproduced the gate failure locally: 4 stale-mock test failures in `publicWeeks.test.ts`, tiptap type-resolution errors in `gtrabanco-web`'s `BlockEditor.astro`, and undefined-label bugs in both apps' inline admin-login scripts (same bug class as fix #266). Filed 3 new issues (#288 ingestion stall, #289 deploy-not-CI-gated, #290 restore green gate)"*. The same entry roots the ingestion failure (`#288`) in a crin that had been stalled for 15 days (*"gruxon-web's telemetry ingestion had been failing since 2026-07-04 (15 days)"*).

Reproduce: `rg -n "deploy-not-CI-gated|#289|#288" $W/docs/LOGS.md | head -6`; `gh issue view 289 --repo gtrabanco/webs --json labels,state -q '.state'` (forge-side corroboration) — note the runbook, the deploy trigger, and the gate were three different files with no cross-link.

Why: the workflow's green-gate covenant binds PR merge paths, not deploy paths; `deploy.yml` lived
outside every map row, and the unit doc's "verification: gates" promise said nothing about deploys.
The result: two weeks of broken production that the process recorded as "main is done".

Suggested upstream fix area: init-workspace — the CI scaffolding should include a deploy gate
(required-check) wiring, or `runner setup-env --check` should flag deploy workflows whose required
checks lack the CI gate.

---

### Fmw-32 [f/b] (H) — Product-audit's own dimension-sweep sub-agents failed on a session API limit and the audit silently degraded to direct discovery

Evidence: `docs/LOGS.md:301`: *"Ran `/product-audit` (5 parallel dimension-sweep sub-agents: security/privacy, correctness/arch/debt, tests, frontend, perf/doc-mining — all failed early on a session API limit, so the audit fell back to direct discovery."*

Reproduce: `rg -n "all failed early on a session API limit" $W/docs/LOGS.md`.

Why: the skill promised a 5-axis sweep and got none of it; nothing recorded the degradation in a
finding-shaped way (no finding says "frontend/perf axes not audited"), so the audit's verdict looks
complete while 5 axes ran zero work.

Suggested upstream fix area: product-audit — emit an explicit `axis-unaudited` row whenever a
sub-axis dies; optionally retry-once on transient limits.

---

### Fmw-33 [a/f] (H) — `session-close close` refuses its own auto-generated commit subject (commitlint `subject-case`) — twice on unit 435, fixed by hand

Evidence: `$W/.agentic-workflow/journal/20261227T022243Z-feat-435-bun-builtins-toolchain-narrative-01a2b513-5643-7418-9480-a3e2b1523c5c.md:3` and `20261227T022323Z-…-01a2b4e9-70e7-7418-9480-a3ca94f85056.md:3`: *"> Close note: the runner's `session-close close` refused this entry's auto-generated commit subject (commitlint `subject-case`), so the session committed the pending journal fragments manually … and re-ran close afterwards."*

Reproduce: `sed -n '1,5p' $W/.agentic-workflow/journal/20261227T022243Z-feat-435-bun-builtins-toolchain-narrative-01a2b513-5643-7418-9480-a3e2b1523c5c.md`.

Why: the writer generated commit subjects that the repo's own commitlint (installed by the same
workflow family's scaffold) rejects — the two subsystems never agreed on subject-case, so the
"close cleanly" invariant degraded into a documented workaround repeated per leg.

Suggested upstream fix area: journal writer — commit subject generation should fail closed against
commitlint conventions (or the refusal should name the transform, not exit).

---

### Fmw-34 [e/b] (H) — Relay tier resolution and relay budget degrade silently on config-shape assumptions observed on the same crate in `webs`

Evidence: `$W/.agentic-workflow/journal/20261227T022323Z-…:7`: *"Relay tier resolution requires `--project .pi/pi-agentic-workflow.json5` (bare call misreports the route as unresolved); relay budget is refused (no `SKILL_CONTEXT_BUDGETS.json` in this install) — both recorded as degradations, not blockers."* Cross-project copy in `$M/docs/fix/31-notifications/SPEC.md` (relay tiers refuses; same root family).

Reproduce: `rg -n "SKILL_CONTEXT_BUDGETS|--project" $W/.agentic-workflow/journal -S | head -4`.

Why: the relay ceremony has two features whose failure mode is an API whose very necessity is
undocumented; each leg rediscovers the flag/error and re-records it as degradation.

Suggested upstream fix area: relay runner — when `--project`-carried config is required but
missing/unreachable, print the exact flag and the fallback document path in the refusal itself.

---

### Fmw-35 [b] (H) — The AI-translation relay shipped three separate toolrupts runner errors that had to be discovered per leg: `createPluginsModule` guard #1416, `bindings.ai()` zero-arg import, Paraglide/lix cache poisoning. Each was a relay-seam downfall found at the wiring leg (P6) instead of at P1

Evidence: `.agentic-workflow/relays/437-emdash-ai-translation/log.md:47–49` (*"emdash's `generatePluginsModule` hard-requires `entrypoint` and imports `createPlugin` from it for native format (in-process results passed directly are rejected, guard #1416). Root-relative `/src/...` specifier resolves fine under Vite from the virtual module"*), `:51–52` (*"Type gotcha … the drain's `WritableContentAccess` must be the one exported from translate.ts — a locally redeclared type is structurally incompatible with the emdash dist types… and typecheck fails even through `as unknown as`"*), `:118–123` (*"Root cause of every leg's 'stale paraglide' symptom: jsdelivr serves the floating `@inlang/plugin-message-format@4` URL a 403 challenge; `bun run i18n:compile` printed success while writing an EMPTY paraglide output (the SDK's lix cache had also cached the challenge HTML — cache keys are URL-derived, so no URL change survived)"*).

Reproduce: `rg -n "guard #1416|structurally incompatible|403 challenge" $W/.agentic-workflow/relays/437-emdash-ai-translation/log.md`.

Why: three external-tool seams broke inside a single unit and each was discovered at wiring time,
burning a leg in relay budget; the skill-layer contract (init-workspace doc, "Providers doc"
template for `docs/providers/workers-ai.md`) had no slot for "local plugin dev known-gotchas" so the
fixes (vendoring inlang plugins, the typecast export) surface only in a relay log.

Suggested upstream fix area: init-workspace + provider-doc template — reserve a "ci/local known
cached-URL" gotcha slot in the providers template; the lint should catch "floating-version URL in
an inlang serializer" as a defect (it's the same lesson as #431's lock drift).

---

### Fmw-36 [e] (H) — Review receipts went stale mid-merge repeatedly and had to be re-emitted/re-run by hand

Evidence: `.agentic-workflow/relays/437-emdash-ai-translation/log.md:130–131`: *"The review receipt binds e3d6cef — re-run `/review-change` before merge to refresh it at the final head (noted in the baton; relay remains Complete)."* `docs/features/437-emdash-ai-translation/SPEC.md:202` (E13): the same re-emit happened earlier for 18a3080 because bookkeeping-only commits re-sha'd the receipt head. Also `docs/LOGS.md:264` (`/audit-pr` on PR #249 found CI *red* at merge time: *"found CI red (a Bun cross-file `astro:i18n` mock-leakage race in gtrabanco's middleware tests, macOS-clean/Linux-CI-flaky) and a pending doc-sync commit; fixed both, pushed, re-audited MERGE-READY"*).

Reproduce: `rg -n "re-run .review-change|re-audited|re-emitted" $W/.agentic-workflow/relays $W/docs/LOGS.md -S | head`.

Why: a SHA-bound receipt is stale the moment any byte lands after it; the relay ladder's own
bookkeeping commits (evidence rows, path-protection rows) can never be the last commit, so the
re-emit loop is structural. The workflow has no documented consumer for "receipt current at X"
besides hand-verification at merge.

Suggested upstream fix area: review-receipt — bind to a canonical "last substantive commit" or a
marker range instead of a raw head SHA, and offer a --refresh subcommand the baton closeout runs.

---

### Fmw-37 [f] (M) — `/audit-pr` PD-6 false BLOCKER family: PR body semantics misread as machine facts (a negation read as a closing reference)

Evidence: `docs/LOGS.md:259–262` (see Fmw-22 for the same incident). Category **f** because the
audit's own verdict (BLOCKED) prescribed action on a prose-only precondition.

Reproduce: as Fmw-22; confidence **M** because the session does not quote the exact `gh pr view`
output that produced the original false read.

Why: audit-pr derives a blocker from human prose where a machine field exists; the read of *what
GitHub actually registered* came only later, in a separate session, as a corroborating greps.

Suggested upstream fix area: audit-pr — always re-derive the PD gate by reading the API field;
treat the PR body as a hint only.

---

### Fmw-38 [e] (H) — Review-change produced a 13-finding table on a single PR, then folded all 13 in one loop with a conditional "path-protection granted" for the exif test

Evidence: `docs/LOGS.md:344–350` (2026-11-08T14:15 entry): *"Executed `/fold-findings` for all 13 Cycle 3 review findings (F41–F53) on PR #404 in two atomic, gate-green batches… F44 (EXIF memory leak) — replaced per-byte `number[]` sink with `Uint8Array`… F44/F45 required a justified edit to the protected path `packages/blog/tests/exif.test.ts` — justification row already present in `decisions.md` under P21; write succeeded on second attempt."*

Reproduce: `rg -n "F41|F53|write succeeded on second attempt" $W/docs/LOGS.md | head`.

Why: the review/fold loop is heavy by design but its per-iteration cost is invisible: 13 changes
passed through one finding row each, one of which (per the log) hit the path-protection guard and
needed the justification row to exist *before* the write — a sequencing constraint the skill does
not state up front, so the write fails once as a matter of course (recorded as "second attempt"
twice in this project).

Suggested upstream fix area: fold-findings — the skill should require the decisions.md row before
issuing the guarded write (idempotency + clearer refusal).

---

### Fmw-39 [f] (H) — git bridge had a review whose verdict (APPROVED) arrived at the same second an unrelated PR merged, closing issue #265 wrongly mid-review

Evidence: `docs/LOGS.md:293` (2026-07-17T21:00 entry): *"Owner asked whether fix #265 was merged. Investigation found it was **not**: issue #265 was closed on GitHub at the exact same second PR #267 (fix #266, an unrelated script-import-paths fix) merged, but #265's own P1/P2 code sat only on a local branch that was never pushed or PR'd — the close was a mistake (probably read from #267's body mentioning 'fix #265' in passing). Confirmed via `gh issue view 265 --json closedByPullRequestsReferences,comments` and the timeline API (`closed` event, actor `gtrabanco`, no closing-keyword commit)."*

Reproduce: `rg -n "issue #265 was closed on GitHub at the exact same second" $W/docs/LOGS.md`; `gh issue view 265 --repo gtrabanco/webs --json closedByPullRequestsReferences`.

Why: an issue close landed without the merge gate's PR/SHA binding. The workflow's issue-close path
compile-errors its own invariant ("a closed issue with pending code understates real state and
would mislead any future doc/issue audit (`/audit-docs`)") — the close was retracted same-session
by hand.

Suggested upstream fix area: a close-through-the-gate invariant: an issue may only be closed by a
merge event (or by `/triage-issue` with a SHA-bound receipt), never as a side effect of prose.

---

### Fmw-40 [d] (H) — Two independent lockfile/jar guards had to be built in-project because the scaffold shipped none (bun.lock drift broke CI; a scratch-clone probe guard was authored as husky hook)

Evidence: `docs/fix/431-bun-lockfile-version-drift/SPEC.md:24–33` (*"Regenerate `bun.lock` with the pinned bun 1.3.14 so CI's frozen install parses again, and guard the lockfile format at pre-push so the next local-bun drift never reaches CI"*), and the journal `20261226T205759Z-…:5` (*"Hook verified in a scratch clone: v2 staged refused rc=1 with the fix command; v1 allowed, gate green, lock bytes unchanged. Relay seam left as ask: executed inline, no relay legs."*) — a security-shaped bug (main was red on CI, all workflows failing to install) required its own unit because the workflow substrate had no bun/pin drift guard.

Reproduce: `rg -n "UnknownLockfileVersion|pre-push" $W/docs/fix/431-bun-lockfile-version-drift/SPEC.md | head`.

Why: init-workspace ships a secret-scan hook and a manual-action guard, but no runner-version/lock
drift guard even though the workflow guarantees "every dependency is pinned… the version-parity
gate…" (upstream AGENTS.md). The gap played out in-project as bespoke shell.

Suggested upstream fix area: template/init-workspace hooks — ship a canonical pinned-tool drift
guard (lockfile format + packageManageer pin coherence) with the scaffold.

---

### Fmw-41 [f] (H) — Sonnet-vs-Opus rerun of the same fix planning pass materially changed the SPEC (250's fix went "materially deeper" and rewrote the remedy branchs)

Evidence: `docs/LOGS.md:151–157` (2026-07-13T18:50 entry): *"Ran `/plan-fix 250` (first on Sonnet, then re-ran on Opus per the prior session's hand-off)… The Opus pass then went materially deeper and **proved the failure mechanism from the code and network**, not just hypothesized it… Rewrote the SPEC to drop the 'Branch B — app code' remedy option, re-rank the credential hypothesis below the transport-failure evidence."*

Reproduce: `rg -n "re-ran on Opus|materially deeper" $W/docs/LOGS.md | head`.

Why: the same skill run twice under two models produced different plans for the same unit; the
workflow has no model-pinned tier names in planning (unit 437's tier pivot to `qdiv0/…deepseek-v4.1` was owner-configured later via `.pi/pi-agentic-workflow.json5`, showing teams patch this by hand). The workflow did not catch the in-coherence; only a human hand-off ("fresh session, do not carry hypotheses") did.

Suggested upstream fix area: unit-lane — tier vocabulary should map tier→model-class (already true
for relay legs) and planning passes should be pinned on first run, or the lane should warn on a
second re-run under a different model.

---

### Fmw-42 [b] (M) — Skill text and runner behavior disagreed on the origin of the row body (webs 432 versus montra pi-agentic config); family-level issue — the project's unit doc says the unit "walks the product's own money path instead of its layers," a phrase the docs never taught the reviewer to use

Evidence: `docs/features/02-days-off-request/SPEC.md:655–657` (montra, same installer family): *"adds what a fresh reader of the whole result finds when it runs the product's own money path instead of its layers"* — a verification standard the skill docs (review-verify/execute-phase) do not name; the relay contrived it on its own and used it as the standard for a real blocker. Confidence **M** (not quoted elsewhere in the docs; a policy-level gap, not a mechanical bug).

Reproduce: `rg -n "money path" $M/docs -S` (single hit, contrived by the review leg).

Why: a good practice — walk the product path, not the layers — exists only because an individual
relay invented it; the next relay elsewhere may not.

Suggested upstream fix area: review-verify skill — codify "run one real user path end-to-end" as a
named check (ties into Fmw-21's finding).

---

### Fmw-43 [e] (H) — Generator input is machine copy that gets re-typed by hand per skill (the "budget" manifest and box limits force artificial phase splits)

Evidence: `$W/.agentic-workflow/journal/20261227T022323Z-…:7` (*"box-4 file-count limits forcing P5/P6 splits"*), and montra Fmw-11's exception receipts: both projects show ceremony gates producing paperwork rather than protection; `docs/fix/22-half-day-requests/SPEC.md` (P4 note): *"P4 slice alone measured 733 lines / 16 files — the recorded X2 exception in `decisions.md` (the surfaces are one indivisible slice: the one period reading wired into four consumers)."*

Reproduce: `rg -n "box-4|forcing P5/P6 splits" $W/.agentic-workflow/journal -S | head`.

Why: mechanical ceilings (file counts, line counts) applied to indivisible slices convert directly
into ledger exceptions and artificial phase splits — the cost lands on the lane with no
benefit the lane can spend.

Suggested upstream fix area: budget/plan formats — allow a plan-time declaration ("X is indivisible;
budget = size") instead of post-hoc exception rows.

---

### Fmw-44 [c] (H) — The relay "tier" system requires per-model-family pinning by hand; this environment never inherits the charter tier (a montra and webs fact stated identically in both projects)

Evidence: `$W/.agentic-workflow/journal/20261217T014653Z-…:5`: *"Tier routing config (.pi/pi-agentic-workflow.json5) pins nan/glm5.3-flash for both tiers — this environment offers one model family, explicit never inherited."* — and montra repeats the same contract: `.pi/pi-agentic-workflow.json` (`{"commands":{"execute-phase":{"model":"nan/deepseek-v4-flash","thinking":"off"}}}`).

Reproduce: `cat $W/.pi/pi-agentic-workflow.json5; cat $M/.pi/pi-agentic-workflow.json`.

Why: the package supports per-command model tiers (good) but has no "explicit-never-inherited" rule
documented at init so the pin had to be requested and recorded per project; the default silently
inherits whatever the host runs.

Suggested upstream fix area: init-workspace — write the commands tier block with the current host's
model as a dated assumption so the next session sees an explicit, reviewable pin.

---

### Fmw-45 [f] (M) — `roadmap-settle` FAIL verdict (Fmw-25) coexisted with a **passing** review receipt on the same unit; the wrapper contract ("PASS before close") was satisfied while the contained settle was FAIL

Evidence: `$W/docs/features/437-emdash-ai-translation/SPEC.md:202` (roadmap-settle FAIL) and the
same doc's relay record (`log.md:104`): *"`relay check` → PASS, state Complete"* — the invariant
"`relay check` PASS before `State: Complete`" held while a sub-verdict was FAIL; confidence **M**
because the skill text does not state in one place which sub-verdicts may be FAIL at close.

Reproduce: `rg -n "relay check.*PASS|roadmap-settle.*FAIL" $W/.agentic-workflow/relays/437-emdash-ai-translation/log.md`.

Why: composite gates whose sub-checks can independently FAIL create "green-by-wrapper" states — the
close looked sound for the unit while sitting on 75 standing violations.

Suggested upstream fix area: relay check — enumerate sub-verdicts whose FAIL is close-compatible
and print them at close.

---

## Stats

### montra-hr

| Metric | Value |
|---|---|
| Units of work (features + fixes) | 18 (10 features `docs/features/01..10`, 8 fixes `docs/fix/{13,14,16,19,21,22,26,31}`) |
| Relay/journal fragments in carrier | 132 files under `.agentic-workflow/journal/` |
| Relay packets (`status.md` files) | 10+ (02, 03, 06, 07, 08, 09, 10, 13, 21, 22, 26, 31 among them) |
| Review cycles (units with >2 recorded cycles) | 5 units: feat 02 (R1–R3 all BLOCKED), feat 03 (R1,R2 BLOCKED → R3 APPROVED), feat 04 (R1–R3 all REVIEW-FAIL, receipt never issued), feat 06 (attempt 2 found a self-introduced BLOCKER), fix 13 (R1–R3 FAIL, R4 PASS, R5 report-notes = 5 cycles) |
| Findings persisted through review (approx.) | ≥ 45 (`02`: F1–F4, `03`: F1–F6, `04`: F1–F5, `06`: F1–F3, `10`: F1, `13`: F1–F13 incl. fold re-use, `21`: F1–F3, `22`: F1–F10; the owner-waived `missing-review-receipt` on feat 04 adds a D6 decision) |
| Gate-rejection / refusal incidents visible in the tree | RoadmapMovedError, `missing-field` template columns, malformed `pi-agentic-workflow.json` (2 aborted sessions), diff-guard breaches on feat 03 and fix 31, phase-lint doc finding on 03, path-protection justification rows on ≥6 units, journal `--supersedes` lint refusal (#1000), symlinked-bin silent exit (#1015), gate-receipt spawn mis-route |
| Production-side defects found **only** via adversarial review (not the gate/features) | sign-in CSRF hole (feat 01 E36), UTC/day-of-year clock bug (02 F1), zero-balance money path (02 F4), mid-year zero grant (04 F4), `.first()`-vs-`.all()` D1 prod breaker (03 E38), `listChainNodes` prod-only refusal (03), approval-integrity violation in decoded demo (03 F6), `hrShortcutSettles` integrity bug (21 F1) |

### webs

| Metric | Value |
|---|---|
| Units of work (relay era) | 4 packages with packets (`415`, `416`, `435`, `437`) + `docs/fix/426`, `docs/fix/431`, `442` follow-ups; plus `44` journal fragments under `.agentic-workflow/journal/` |
| Units of work (pre-relay era) | `docs/features/` ≈ 45 folders, `docs/fix/` ≈ 130 folders (the July–November 2026 lane), plus the legacy LOGS.md layer |
| Review cycles (relay era) | 415: 1 attempt (PASS, 0 material findings); 416: 1 (APPROVED, no blockers); 435: 1 (5 passes, 0 blocker/major); 437: 2 attempts (BLOCKED on F1, then APPROVED) — the era is much lighter than montra's |
| Findings totals relay era | 415: 0 material + 1 report-note; 416: 0 blockers; 435: 0 blocker/major + 2 folded (RF-1, RF-2); 437: 1 blocker + 2 nits |
| Pre-relay finding volume (sampled) | feature 54 alone reached **Cycle 3 F41–F53** (13 findings on PR #404) after a P14→P21 fold ladder; PR #399's review (fix 391) hit REVIEW-FAIL with F3/F4/F5 |
| Ceremony failures / degraded runs | product-audit 5 sub-agents **all failed** on session API limit; `roadmap-settle` always FAIL (75 standing violations — 62 slug-mismatch, 7 row-short, 6 slug-placeholder); `rowUpsert` silently drops the Site cell; `session-close close` refused twice (commitlint `subject-case`); relay tier resolution needs `--project`; relay budget refused (`SKILL_CONTEXT_BUDGETS` absent); provenance stamp first-attempt fail (unit 415); paraglide empty-cache output poisoning runs (4 legs); review receipt re-emitted/sha-stale (437, twice) |
| Guards that mis-fired or required their own patches | manual-action guard: prose false positives (fix 32), false negatives (fix 37), dev-vars removal false positive (fix 426), and a **self-inflicted** failure on its own fix PR #428; missing bun-lock drift guard shipped as bespoke fix 431 |
| Production incidents caught outside the gate | 15-day telemetry ingestion stall (#288), deploys not CI-gated — `main` shipped `c15b16c` failing gate (#289), gruxon D1 migration FK rejection surfaced only in remote CI (feat 49/50 sessions 2026-07-15T22:30), gruxon.com OAuth 525 chain (fix 250) |

---

## Top 5 highest-impact findings

1. **Fmw-21 (webs, [f], H)** — A feature marked `done`/merged shipped no usable primary surface at all (feature 46 blog admin: TipTap editor never imported; owner caught it); every gate and review was green. Review-verify must walk a declared user-facing surface end-to-end before merge.
2. **Fmw-5 (montra, [f], H)** — The review ladder scoped cycles 2–3 to "the fold's changed evidence", so the product's own money path (any employee filing a request) stayed broken until the final attempt — with the budget exhausted (R3 BLOCKED, feature 02), leaving merge unreviewable in-time.
3. **Fmw-31 (webs, [d], H)** — Flip side of the gate covenant: deploys were never CI-gated, so `main` shipped to production at a failing-gate commit (issue #289) while a 15-day ingestion outage (#288) ran under the same blind spot. The workflow must include deploy-path gating in its substrate checks.
4. **Fmw-9 (montra, [a,b], H)** — Two relay legs independently hit the same runner defect (gate-receipt spawned via the pi-bundled ELF mis-routes `--gate`); with the released lint refusing the writer's own `--supersedes` bytes (#1000) and the symlinked bin silently exiting 0 (#1015), the deterministic layer—the part the whole ceremony trusts—was the least reliable layer.
5. **Fmw-4 / Fmw-18 (montra, [d,f], H)** — Ledger corruption survived `unit-doc validate` across two legs (F3: stray fences, duplicated `path-protection-records@1` headers), and a P-note claimed a fix that never shipped — records carriers are the review's input, so a corrupt carrier means every downstream confirmation inherits the lie.

---

*Report compiled read-only; no file outside `/tmp/aw-report/` was created or modified.*
