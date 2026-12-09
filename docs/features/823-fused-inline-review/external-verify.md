# External verify — feat/823-fused-inline-review

```
EXTERNAL VERIFY — 2026-12-09 — base: a14c799e7 (origin/main merge-base) · head: ead7f1a1d
Blockers: 4
  1. skills/review-change/references/REVIEW_PROCESS.md:152-153 — step 8 rewrite is garbled and
     lost a binding qualifier. Base: "Run `review-implementation` over the synthesized table
     (isolated, per the *Isolation rule*) — the single classification engine (D5)." Head:
     "Run `review-implementation` over the synthesized table the *Session topology* rule (step 1
     read its receipt) — the single classification engine (D5)." The "(isolated, per the
     *Isolation rule*)" qualifier does not survive — SKILL.md's new block restates isolation for
     step 6 only ("a candidate is still confirmed in a context that did not raise it"), leaving
     the classifier (step 8) and debt transform (step 9) with no stated topology anywhere — and
     the replacement sentence is ungrammatical. Reproducer: read the two sentences side by side.
     Not present at base. Smallest action: restore the qualifier (e.g. "(run isolated — the
     classifier is not moved by the topology, per the *Session topology* rule)").
  2. README.md:232 — surviving old truth: "reviews isolated per axis returning findings tables
     only" asserts the unconditional per-axis isolation this change removed for `standard`
     tiers. Reproducer: the claim contradicts `review-topology@1` (standard = fused finder
     session). True at base, false at head. Smallest action: one-sentence rewording that defers
     to the recorded tier (`review-topology@1`).
  3. docs/workflow/REVIEW_AND_CLASSIFY.md:36 — surviving old truth: "/review-change — ... each
     pass **isolated by default** (context-clean, ...)". Same class as blocker 2: unconditional
     per-pass isolation no longer holds for a `standard` tier. Smallest action: same one-clause
     deferral to the recorded tier.
  4. docs/features/823-fused-inline-review/SPEC.md:84-86 (S11) + AC-S6/AC-S11 vs the delivered
     diff — internal contradiction. S11 names three review-change paths; the diff carries four
     (adds references/PORTABILITY.md), so AC-S6's frozen validator ("names no path outside the
     three review-change files S11 names") fails as written, and AC-S11's surface set omits
     PORTABILITY.md, docs/workflow/GATE_INVENTORY.md, docs/workflow/SKILL_CONTEXT_BUDGETS.json
     and packages/agentic-workflow/README.md. planning-obligations.md O7 (line 18) asserts "the
     four review-change paths S11 declares" — S11 declares three. Smallest action: one SPEC
     amendment declaring the fourth path and the extra doc/state surfaces (docs-only; the
     machine behaviour is untouched).
Advisories: 4
  1. skills/review-change/SKILL.md:289 — "Keep reviewer contexts isolated." is an ambiguous
     survivor of the old wording in the same file's Portability section; the fused mode keeps
     every session context-clean and no axis reads another's output, so read charitably this
     still holds, but the per-reviewer-isolation reading is available. Prose, not a binding rule.
  2. skills/review-change/references/PORTABILITY.md:8-13 — the "Default-pass topology" bullet
     narrows scope from all passes (base: the *Isolation rule* covered finders + verify +
     classifier + debt) to "the finder sessions a tier owes"; the verify/classifier/debt
     sessions lose coverage in that bullet. Prose; the owner block still covers them.
  3. AC-S6's validator glob `-- 'skills/review-*/SKILL.md' 'skills/review-*/references'` matches
     no file inside `references/` (git pathspec without a trailing glob matches the literal
     path), so the frozen command checks only the SKILL.md files — weaker than the criterion's
     intent; O7's `'skills/review-*'` form is the correct one.
  4. origin/main has moved 3 commits past the merge-base (units 861/886) and touches
     ROADMAP.md, GATE_INVENTORY.md, SKILL_CONTEXT_BUDGETS.json and the crate README — merge-time
     conflict risk on the PR, not a branch defect.
Sibling sweep: 4 living-surface hits (blockers 2-3, advisory 1; the same-skill sibling section
  SKILL.md:289 counted advisory). Historical records only beyond that — docs/features/107/
  INVENTORY.md:603,615, docs/fix/667-review-pack-preamble/SPEC.md:94, CHANGELOG.md:567, and
  settled units' review-findings logs name the old "Isolation rule"; frozen records, grandfathered.
Completeness: S1-S13 all resolve to P1-P6 tasks with (Implements:) links and validators that
  re-run green here; no open id. Obligations O1-O11 all `verified`; every stated validator
  re-ran green here (O7's evidence is contradicted by its own SPEC text — blocker 4).
Spot check: docs-generate --check → PASS (3 files, 0 stale) → match; scaffold-contract authoring
  → SCAFFOLD OK / ACCEPTANCE MATCH → match; verify SPEC → ok:true, violations [] → match.
Mutation-path disclosure: the only new executable surface is the read-only `topology` op (reads
  two files, writes none). All malformed-declaration probes ran against scratch catalog copies
  via REVIEW_TOPOLOGY_CATALOG in mktemp -d; the live tree was never mutated; scratch removed.
Also re-run green here: both unit suites (14+11 pass), red-first (0 findings), normative-drift
  (24 pass), lint-changeset (ok), ceremony review topology on standard/high/passive/no-tier units
  (receipts as declared), unknown-slug → exit 1.
Verdict: NEEDS-DECISION (4 blockers — all documentation-text; no machine defect found)
```

Next receipt on this unit is a delta verdict: re-verify these four blockers and the delta diff only.

---

```
EXTERNAL VERIFY (delta) — 2026-12-09 — base: ead7f1a1d (the last receipt's head) · head: 0ae9f8456
Blockers: 0 — the four previous blockers re-verified at this head, each now closed:
  B1 REVIEW_PROCESS.md:152-155 — "**isolated** — the classifier is not an axis finder: the *Session
     topology* rule composes the finder stage only and never moves it" — qualifier restored, grammar
     repaired (was: an ungrammatical clause with the isolation qualifier dropped).
  B2 README.md:232-234 — "reviews composed per the unit's recorded tier — one fused finder session for
     `standard`, one isolated session per pass for `high` (`review-topology@1`)". The unconditional
     per-axis claim is gone.
  B3 docs/workflow/REVIEW_AND_CLASSIFY.md:36-40 — same tier-deferred phrasing; "each pass **isolated by
     default**" no longer appears anywhere in the tree's living surfaces (broader sweep: 0 hits).
  B4 SPEC.md — AC-S6's validator cell cites the `'skills/review-*'` glob (which also matches files
     inside `references/`, unlike the frozen cell's pathspec) and AC-S11's cell names the closed
     delivered set; `ac-hash` re-derives: `scaffold-contract authoring` → ACCEPTANCE MATCH,
     `verify` → ok:true, violations [].
Advisories: 1 new (F5-adjacent), 3 carried
  A1 CLOSED — SKILL.md:290 now names the receipt as the composition owner.
  A2 CLOSED — PORTABILITY.md's Default-pass topology bullet covers the held-out axes and the step-6/8/9
     stages the topology never moves.
  A3 CLOSED — AC-S6's glob corrected in the frozen cell.
  A4 CLOSED — the origin/main integration landed (24599966e) and this receipt verifies the merged tree.
  A5 new, advisory — the integration commit (24599966e) dropped one branch edit in a shared file: the
     `normative-surface-grammar` row in docs/workflow/GATE_INVENTORY.md took main's `fold-path-checkpoint`
     member and lost this branch's `review-topology` member. Caught by the gate it feeds
     (`prose-gate-inventory` → FAIL `uncited-surface — review-topology is declared by
     AGENTS.md#normative-surfaces@1 and no row claims it`, exit 1) and repaired in 521bc5761, whose same
     commit re-pinned the merged guide's AGENTS.md ceilings to the union of both lineages
     (822 lines / 255 machine / 18,312 est) by the #859-merge precedent. Advisory rather than blocker
     because it was caught and repaired inside the delta before this receipt, not because it was harmless.
Sibling sweep: clean — the post-fix sweep over living surfaces answers 0 hits for "isolated per axis",
  "isolated by default" and the per-pass phrasing outside the tier-deferred wording; the surviving
  mentions are frozen historical records (audits, settled unit logs, CHANGELOG).
Completeness: S1–S13 → P1–P6 with validators re-run green here; O1–O11 all `verified`, O7's validator
  cell now cites the runnable glob. Acceptance re-derives (ACCEPTANCE MATCH).
Spot check: `runner ceremony review topology 823-fused-inline-review` → tier standard · mode
  fused-inline · fused_session true · isolated_axes ["review-verify"] — matches the reported receipt.
Delta diff reviewed: 40010384b (the correction batch), 521bc5761 (the merge-resolution completion),
  0ae9f8456 (this batch's F5 fix) plus the two integration merges; main's landed units (861, 880, 886)
  arrive through the merge and carry their own receipts — not re-verified here.
Gates at this head: review-topology suites 25/0 · normative-drift 24/0 · skill-lint PASS ·
  skill-context --routes/--documents/--skill PASS · prose-gate-inventory exit 0 · docs-generate --check
  PASS · red-first PASS · scaffold-contract ACCEPTANCE MATCH · verify ok:true.
Verdict: VERIFIED
```
