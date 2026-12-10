# External verify — fix/892-dimension-regression-wrapped-log

2026-12-09 (UTC) — full verdict, no prior receipt for this unit. Read-only run:
no commit, no push, no branch, no forge mutation; every command below was
re-run by the verifier at the stated head, all mutating-path reproducers ran
only over `mktemp -d` fixtures (removed after), and the gate runs strip the
ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*`/`NAN_API_KEY` exports (issue #885's
recorded env defect, no gate exception taken). Head note: `bb819ecd` (the
journal-narrative commit) landed on the local branch during the run; it is
docs-only, and the module under test is byte-identical to `bf05e8ba5`, which is
the PR #904 head pushed to the forge.

```
EXTERNAL VERIFY — base: c8dac7aa5 · head: bb819ecdcc5c8e4e93db37eabf1c4a117b18f7ff
Blockers: 1 —
  B1: docs/fix/886-dimension-regression-refusal/SPEC.md:171 (Non-goals) and :271 (Known pre-existing issues) · reproducer: `rg -n 'recordsRun reads one physical' docs/fix/886-dimension-regression-refusal/SPEC.md` → 2 hits asserting, in present tense, that `recordsRun` reads one physical line, that a wrapped receipt "is invisible to the predicate", and that "an operator who wraps the line keeps seeing `evidence | none` even after committing"; then run the issue's own wrapped-receipt fixture through the real CLI — head answers `evidence | docs/fix/z-evidence/SPEC.md` / `verdict | clean` / exit 0, so both assertions are now false · base-vs-head: at `c8dac7aa5` the claim was true (`git show origin/main:packages/agentic-workflow/src/dimension-regression/index.mjs` → `logLines` maps one physical line per entry), and it became false only with this branch's entry reader (`logEntries`); quiet at base, fires only on this change — F51/F53 class, precedent 777 B2 / 560 B3 (a surviving sibling mention that kept the pre-fix truth) · smallest action: append a dated resolution note to both spots ("repaired by #892 / PR #904"), mirroring the pattern at docs/fix/161-finding-verification-loop-removal/SPEC.md:244 ("resolved by #160's …") → /aw-local-apply
Advisories: 3 —
  A1: packages/agentic-workflow-schema/test/verification-preflight.test.mjs:215 · F99's `REFUSAL_BOUND_MS = 50` wall-clock bound flakes under the box's ambient load (other sessions at load 12–18): observed `200,000 args refused in 61.03 ms` in gate3's full run, `71.76 ms` isolated at head, and `53.41 ms` at the base clone — `dist/` is byte-identical across both trees (`diff -r` → 0), the schema package is untouched by this diff, base full suite ran 985 pass / 0 fail, and both trees pass and fail it depending on the moment · why advisory: pre-existing, environmental, not change-caused.
  A2: packages/agentic-workflow/src/dimension-regression/index.mjs:139 (`unfenced`) · a unit doc with an *unclosed* fenced block above a real committed receipt loses that receipt at head (`none`/`refused`) where base found it (`committed`/`clean`) · why advisory: out-of-domain input (unbalanced markdown); the corpus differential over all 341 unit docs answers lost=0, so no live instance exists; and the repository's own `parseLog` drops the same tail identically (parity probe: only `L1` read), so the behavior is the house rule the change claims, not a divergence.
  A3: .agentic-workflow/journal/20261209T144408Z-fix-892-dimension-regression-wrapped-log-narrative-01a25984-4431-7686-9bcd-181b1c07176e.md:4 (commit bb819ecd) · the Summary asserts "Issue #892 closed" while `gh issue view 892` → state OPEN (PR #904 OPEN, mergeable, mergeStateStatus CLEAN) — premature forge-state claim, internally contradicted by the same fragment's Next, which treats the merge as pending · why advisory: dated narrative prose, not a contract surface; the claim becomes true on merge (the PR carries `Closes #892`), or an errata marker corrects it if the owner wants it fixed pre-merge.
Sibling sweep: docs/fix/886-dimension-regression-refusal/SPEC.md:171, :271 (the B1 list) — every other mention checked clean: the module header, the crate README row, the runner-contract row and the GATE_INVENTORY row carry the new entry-truth; the journal narratives use past tense for the old behavior; PE-001 / L1 in this unit's doc are dated planning and verbatim-issue records; 892's own Known pre-existing issues (parseLog, Verify.mjs, head-side table) still hold true; no validator, manifest or template anywhere asserts the one-physical-line read (`rg logLines` → only a local variable in this unit's suite).
Completeness: S1, S2 resolved (P1 `phase-lint` verdict PASS 6/6; P2's red re-derived in history at f242de7fe; P3 `bun test scripts/dimension-regression.test.mjs` → exit 0 · 27 pass / 0 fail, plus the verifier's own end-to-end CLI reproducer base `evidence | none`/`refused`/exit 1 → head `evidence | docs/fix/z-evidence/SPEC.md`/`clean`/exit 0; P4 `lint-changeset` → ok and `docs-generate --check` → PASS; P5 `local-gate` → PASS — 22 steps in 1311s; obligations O1–O9 all `verified` with their validators re-run green here: suite, `roadmap-settle` PASS 339 docs, `docs-generate --check` PASS, `lint-changeset` ok, `rg wrap` ×3, `skill-context` PASS 35 skills, `prose-gate-inventory` PASS, `unit-lineage` LINEAGE OK (9), `unit-doc validate` ok, `test-impact --base origin/main` → targeted with the same 2 suites, both green) · open ids: none
Spot check: bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check → match (3 checked · 0 missing · 0 stale · 0 orphaned · verdict: PASS — E7 verbatim)
Verdict: NEEDS-DECISION (B1 sibling old-truth record in 886's SPEC)
```

**Corpus differential (verifier's own probe, not the unit's tests):** both
readers imported side by side over every `docs/{features,fix}/*/SPEC.md`
(341 docs): evidence leg gained=0 / lost=0 (no corpus doc changes answer in
either direction), decision leg with the 22 real dimension ids gained=1
(`Journal signals` @ 616 — a wrapped `D` mention, the fix working) / lost=0
(no decision base cleared that head refuses). Controls (unwrapped receipt,
missing receipt, no base → `not-applicable`) byte-identical base vs head
through the real CLI; lazy (unindented) continuations are newly readable
(head `committed/clean`, base `none/refused`); the fence-only receipt flips
base `clean` → head `refused`, the asked-for AC9 delta recorded in the
changeset.

**Gate history this run:** gate1 (ambient env present) → steps 1–21 green,
failed `pi-node-compat` on issue #885's 6 embed-profile tests (base-present);
gate3 (env stripped) → steps 1–19 green, failed `schema-node-compat` on A1's
timing bound under load 18; gate4 (env stripped) → **PASS, 22 steps in
1311s** at `bb819ecd`. `scripts/single-repo-leaks.test.mjs` showed 3/15 at
load 9.7 and 15/0 twice afterwards on both trees — load flakes, not
change-caused.

**Routing:** B1 is a text-only correction owned by `/aw-local-apply`
(one batch → one blockers-only recheck). No code defect was found in the
change itself: the reader, both predicates, the fence rule and the entry
boundary all verified green against the issue's wording and against probes
the unit's own suite does not carry.

---

**2026-12-09 — correction-batch recheck (append-only addendum).** One batch
per §9 over the receipt above, applied by the local apply workflow:

- **B1 fixed** — both sites in `docs/fix/886-dimension-regression-refusal/SPEC.md`
  now carry their dated resolution: the Non-goals clause reads "since repaired
  by #892 — PR #904, 2026-12-09 …", and the Known pre-existing issues bullet
  closes with "This defect was repaired by #892 — PR #904, 2026-12-09 …".
  Red-first: `rg -n 'reads one physical' docs/fix/886-dimension-regression-refusal/SPEC.md`
  → 2 hits with no resolution (the receipt's original reproducer pattern
  `recordsRun reads one physical` matched nothing — the file has backticks
  around `` `recordsRun` ``; the working pattern is recorded here);
  green: `rg -c 'repaired by #892' docs/fix/886-dimension-regression-refusal/SPEC.md`
  → **2**.
- **A3 fixed** — the sanctioned errata path (issue #676): `journal write
  --kind narrative --session 01a25984-4431-7686-9bcd-181b1c07176e
  --supersedes 20261209T144408Z-…`, first proven on a `mktemp -d` copy of the
  carrier (`journal aggregate --check` → `ok · checked 79 · refusals 0` there),
  landed for real as `20261209T164040Z-fix-892-dimension-regression-wrapped-log-narrative-01a25984-….md`;
  `gh issue view 892` → `OPEN` and `gh pr view 904` → `OPEN` confirmed at write
  time, so the correction's own claims are true; real carrier
  `journal aggregate --check` → `ok · checked 79 · refusals 0`.
- **A1 stays no-fix** — widening `REFUSAL_BOUND_MS` (50 ms) would weaken the
  anti-DoS refusal bound (IR3) and the flake is pre-existing/environmental
  (the same test-policy call E11 recorded); owner decision if ever touched.
- **A2 stays no-fix** — by-design parity with the repository's own fence-aware
  `parseLog` (the unclosed-fence tail is dropped by both readers), zero corpus
  instances (the verifier's differential answered lost=0 over 341 unit docs).

Recheck limited to the reported findings: `phase-lint` 886 · **PASS (6/6)**,
`phase-lint` 892 · **verdict PASS** (fingerprint unchanged),
`unit-doc 886 validate` and `unit-doc 892 validate` · `{"ok": true,
"violations": []}`, `docs-generate --check` · **PASS** (3 checked · 0 stale),
`roadmap-settle` · **PASS** (339 docs), `bun test
scripts/dimension-regression.test.mjs` · **27 pass / 0 fail**,
`bun test scripts/single-repo-leaks.test.mjs` · **15 pass / 0 fail**,
`prose-gate-inventory` · **PASS**, `unit-lineage --stage plan` · **LINEAGE OK
(9)**, `skill-context` · **PASS 35 skills**, `journal aggregate --check` ·
**ok**. O1–O9 stay `verified` — no row reopened, no new finding in the batch.
Next: the owner's verdict on this batch.

**2026-12-10 — delta verdict (append-only addendum).** Corrections (B1, A3)
and commits `0c578e920` (P6), `8c62b9d51` (P7) landed since the last receipt,
plus the uncommitted P8 work (`packages/agentic-workflow/src/verify/Verify.mjs`,
`packages/agentic-workflow/test/verify.test.mjs` in the working tree). Re-verified:
those findings and the delta diff only. Read-only run: no commit, no push, no
branch, no forge mutation, no file edits; all reproducers ran in-process against
`verifyUnitDoc` and the suites (no mutation path exists in the delta); temp
probe files removed after.

```
EXTERNAL VERIFY — base: c8dac7aa5 · head: 8c62b9d51 (delta diff: 8c62b9d51 + uncommitted P8 Verify.mjs/verify.test.mjs)
Blockers: 0
Advisories: 2 —
  A4: docs/fix/892-dimension-regression-wrapped-log/SPEC.md:332–335 (Obligations O10–O13) — all four rows still read `status=planned`, but their validators re-run green here (`node --test test/verification-preflight.test.mjs` 8/0; `bun test scripts/unit-route.test.mjs` 65/0 with the new F6 threshold case; `bun test packages/agentic-workflow/test/verify.test.mjs` 24/0 with the wrapped/truncated/boundary cases) — the implementation outran the ledger; a status flip to `verified` with the E14/E15 receipts is the smallest action (implementer owns it). Advisory only: the validators themselves are green, so the obligations hold in substance.
  A5: packages/agentic-workflow/src/verify/Verify.mjs — the new quoted-citation path (40-hex in backticks beside prose "head", no `HEAD` token) accepts `HEAD`-less receipts it previously refused; probed `head ⁠`<40-hex>`` → collected and resolved, not refused. Matches the code's own documented intent and the gate-ran@1 grammar's sha requirement, and the quoted sha is still verified against the repo (`receipt-unknown-head` when it does not exist) — recorded as an owner-visible semantics note, not a defect.
Sibling sweep: clean — the P8 rationale itself expected `Verify.mjs` to keep a one-line read (Known pre-existing issue at SPEC.md:138/257), so those two sentences are now the stale ones; they sit beside PE-013/PE-014 (which describe the old shape in the past-finding tense) and the reader contract row names the whole-entry rule; no validator, manifest or template asserts a one-line receipt read (`rg logLines` → local only). 886's B1 resolution note re-confirmed: `rg -c 'repaired by #892'` → 2.
Completeness: S1–S3 resolved — S1/S2 (P1–P5) verified in the prior receipt, no regression re-run contradicts them; S3/P6 validator `cd packages/agentic-workflow-schema && node --test test/verification-preflight.test.mjs` → exit 0 (8 pass, bound 250 ms, reason cell cites the measurement); S3/P7 validator `bun test scripts/unit-route.test.mjs` → exit 0 65/0 including `F6: the universal tier flags beside --help still answer help`; S3/P8 validator `bun test packages/agentic-workflow/test/verify.test.mjs` → exit 0 24/0 with all three new cases green. Open ids: none — but O10–O13 ledger rows must flip to `verified` (A4) before close.
Spot check: bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check → match (PASS · 3 checked · 0 stale — E7/E12 verbatim)
Verdict: VERIFIED
```
