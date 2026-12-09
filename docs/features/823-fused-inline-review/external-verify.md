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
