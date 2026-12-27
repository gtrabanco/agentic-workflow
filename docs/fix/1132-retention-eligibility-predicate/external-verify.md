# External verify — 1132-retention-eligibility-predicate

```text
EXTERNAL VERIFY — base: d7e22614f · head: 3aa0f4c7f
Blockers: 0
Advisories: 0
Known: 1 — packages/agentic-workflow/test/cli.surface.test.ts + packages/agentic-workflow/test/runner.extensions.test.ts
  → order-dependent failures already recorded in SPEC.md ## Log L5 (identical at
  base d7e22614f, pass in isolation, does-not-affect this unit)
Sibling sweep: clean — `before any byte moved` survivors are either the
  sanctioned conditional (bin + test + RETENTION.md) or unrelated units'
  immutable logs (817's E12/P3, pre-spec); no sibling asserts the old truth.
Completeness: S1, S2, S3, S4 all resolved — S1→P1/P2 (schema suite 6/0 green
  here), S2→P2+P5 (spot check below), S3→P3 (cli suite green, 24/0 across the
  three retention suites), S4→P4 (RETENTION.md table + wording; unit-doc
  validate `{"ok":true,"violations":[]}` and verify receipt `ok:true` here).
Spot check: `doc archive --dry-run` on the repo tree →
  `doc archive: unstamped=87 not-done=219 already-settled=79 carrier-incomplete=8
  no-trail=21 · mode=archive` and `workflow-status` → `"pending_trim": []` —
  MATCHES SPEC.md L8's reported claim; the 21/8 counts equal the exact 21/8
  refused populations issue #1132 reported, now typed non-candidates.
Verdict: VERIFIED
```

## Evidence (2026-12-27, fresh-context review leg 6)

Every claim reproduced in this transcript:

- Validators re-run green here: `bun test packages/agentic-workflow-schema/test/doc-retention.test.ts` (6 pass/0 fail); the three retention suites of `packages/agentic-workflow` (24 pass/0 fail); crate `typecheck` clean (452 files).
- Unit doc machine checks: `unit-doc 1132-retention-eligibility-predicate validate` → ok, no violations; `verify SPEC.md` → VERIFY PASS, 8 checks, 0 violations (obligations closure included — OB1–OB4 all `verified`).
- Independent probes (not the change's own tests) from S1–S3's verbatim wording, in `mktemp` scratch with the CLI built from HEAD:
  1. a no-trail unit answers state `no-trail` in the dry run and never enters `eligible`/`offered`;
  2. a stamped SPEC missing `## Acceptance criteria` (the issue's missing-settled-section population) answers `carrier-incomplete` while a sibling stays `eligible`;
  3. a sweep archiving 1 and refusing 2 exits 2 and prints `doc: archived=1 · refused=2 (first reason: archive-exists)` with no `before any byte moved`, the archived row printing above — counts and reason taken from the run's own receipt, not a hardcoded phrase; the "2 refusals" population was built by pre-creating two archive targets (achievement differs from the shipped suite's 1, proving the rendering reads the receipt).
  4. a write-path precondition probe that first refused all units with `archive-not-ignored` was identified as a probe-fixture defect (the fixture lacked the archive-dir gitignore), corrected, and the probe re-run — the final results above are all from the corrected run.
- Changeset `.changeset/1132-retention-eligibility-predicate.md` declares patch for both changed packages; both pins stay at 5.0.3 (single-train parity untouched).
- Probes and scratch fixtures were created under `/tmp` and removed after the run; the live tree was never mutated by a probe (write-path probes ran in `mktemp -d` scratch).

Verdict: VERIFIED — no in-scope blocker remains; the relay's close-out duties (push, PR `Closes #1132`, `State: Complete`) may proceed.
