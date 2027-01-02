# log — fix/1189 relay

## Leg 0 (bootstrap — conductor session, no dispatch)

- **2027-01-02 — L0.** Unit cut finished before dispatch: P0 at `92b3947e0`
  (SPEC + pre-spec + decisions + obligations + Fixes row pending + triage
  pasted). Probes pinned the class face at the issue's own pin
  (5.1.0-canary.20261230.1) and at the working crate: the four write arms
  refuse a `docs/fix` doc with ENOENT at the features path; the reader half
  validates the same doc `{"ok": true}`. The pre-spec passed the elicitation
  check (5 rows · 0 questions — the issue carries reproducer/expected/surfaces;
  FIX-01/02/03).
- **2027-01-02 — the seam answered: relay legs** (owner, ask 36bb1f2a —
  the pi-web ask form). This approval rides the packet (recorded in
  status.md's Seam row) and is leg 1's dispatch authority. Baton set
  `State: Active`, `Legs: none → 1`, `Phase: P1`. Next: dispatch leg 1 = P1
  (the red-first suite) via `agentic_workflow_dispatch_relay` as the turn's
  final action.

## Leg 1 (2027-01-02)

- **Chosen slice:** the implementation through the docs step — the charter's
  phases P1–P4 plus P5's in-doc half. One commit per phase as the unit doc's
  Tasks declare.
- **P1 red-first — `6ba1c26be`.** The sibling suite
  `packages/agentic-workflow/test/unit-doc.setsection.test.ts` gained the
  two-home contract: fix-tree-only `setSection`/`evidence`/`progress`, the
  receipt's `path` naming the addressed home, both-homes features-first, and
  `create` for a fix-tree-only slug. Observed RED: 11 pass / 4 fail (the
  both-homes row already green; the committed green rows stayed green).
- **P2 seam — `7c980fa5b`.** `setSection`, `evidence`, `progress` now call
  `resolveUnitDoc()` (the reader's candidate list, features first, `docs/fix`
  fallback); `create` resolves a fix-tree-only slug into its own home. Reader
  half untouched. unit-doc.setsection 15/15; edit 56/56; provenance and
  section-hash green; typecheck clean; crate gate exit 0; docs-generate
  --check PASS.
- **P3 pins + readback — `f864f612b`.** S2 rows (a slug resolving to no unit
  doc anywhere refuses exit 2, `EDIT REFUSAL —` naming both homes, text and
  `--json`) and the AC5 readback (validate/section-hash/provenance answer the
  same doc before/after a write; a re-stamp is byte-identical). Also added the
  P0 cut's omitted `ac-hash:` frontmatter line (`c3ee7a38…`,
  `scaffold-contract authoring` state `match`). 94/94 across the four suites;
  test-obligation-tags PASS; red-first PASS.
- **P4 docs — `e3bb0f9ea`.** The crate README's `unit-doc` row and
  LANE_FLOW's `setSection` SDK row name the two-home write resolution;
  docs-generate --check PASS; doc-discipline 21/21; invocation-drift PASS.
- **P5 in-doc — `66c8a7815`.** OB1–OB5 verified (evidenced by the E2/E4/E5
  lines), changeset `.changeset/1189-unit-doc-fix-layout-ops.md` (patch),
  `relay obligations` PASS (0 open), `lint-changeset` ok,
  `version-parity-gate --content` PASS.
- **Pre-existing at origin/main (report-only, not caused):** the schema
  package's `normative-drift` suite reads README's 40-skill count against the
  41-skill tree; `cli.seam` + `cli.surface` run together show one ordering
  failure (both pass alone).
- **Not done this leg:** the fresh-context coherence/final review verdict
  (`REVIEW-VERDICT`) and the close-out ladder (push, PR with `Closes #1189`,
  SHA-bound `review-change` receipt, Fixes row → done · PR URL, `relay check`
  PASS, `State: Complete`). Handing off leg 2.

## Leg 2 (2027-01-02) — the coherence review + the close-out ladder

- **Chosen slice:** the relay's final-review gate (the fresh-context coherence
  review the leg-1 baton left pending) and, once it passed, P5's close-out
  ladder — push, PR, the SHA-bound receipt, the Fixes-row settle, `relay
  check` PASS, `State: Complete`.
- **R1 coherence review — `1c0b173e4` (unit doc `## Log` R1, `## REVIEW-VERDICT
  (2027-01-02)`).** Reviewed the whole relay result (`origin/main..HEAD`,
  12 content paths) against the charter and `skills/unit-lane/references/RELAY.md`
  §Coherence review: (a) log ↔ diff consistent; (b) decisions ↔ plan ↔ ACs
  consistent (D1, D2 move no AC); (c) evidence reproduced at the head —
  unit-doc.setsection 18/18, section-hash + provenance + edit 71/71, typecheck
  clean (493 files), obligations PASS, docs-generate --check PASS, red-first
  PASS, test-obligation-tags PASS (89 suites), version-parity-gate --content
  PASS, lint-changeset ok, phase-lint PASS 6/6, scaffold-contract SCAFFOLD OK;
  (d) AC-section hash `c3ee7a38…` = the `ac-hash:` frontmatter line. Verdict
  **PASS** — 0 material findings, 3 report-notes (the `create` AC3 assertion
  shape; the untracked leg-1 session-narrative fragment; the pre-existing
  normative-drift + cli.seam/cli.surface reds at origin/main).
- **Gate reds the review surfaced, repaired in the same leg:** (1)
  `corpus-delta-check` red on the R1 review mark (undeclared +1 `reviewMarks`)
  → delta carrier `.agentic-workflow/corpus-deltas/deltas/20270102-1189-unit-doc-fix-layout-ops-review-1.json`
  (`7fa35c6d0`, before `110b35ffc` → after `1c0b173e4`), the same repair the
  1187 sibling made; (2) `reading-coverage` unrowed `docs/pre-spec/2027-01-02-1189-…`
  → its row in `docs/fix/646-docs-skills-reconciliation/second-read.md`
  (`65d92dfc7`); (3) the session-narrative fragment committed by the journal
  worker as `b6ba2676f` — not this leg's diff, left as-is. Both re-run green:
  `corpus-delta-check` PASS, `reading-coverage.test.ts` + `corpus-delta-check.test.ts`
  49/49. Two hot states cleared with the documented commands, not diffs:
  `site-doctor` (absent `apps/site/dist` → `bun run --cwd apps/site build`,
  20/20) and `bench-aot` (absent compiled binary → `bun run --cwd
  packages/agentic-workflow build:compile`, 14/14). Gate evidence G1 in the
  unit doc `## Log` (`589823239`).
- **Close-out ladder — head `b1a007387`.** Local gate PASS (21 steps) at
  `589823239` → branch pushed → PR
  [#1210](https://github.com/gtrabanco/agentic-workflow/pull/1210) against
  `main` with `Closes #1189` and the unit doc as the verification record →
  `review-receipt emit --pr 1210 --head 589823239… --scope-base main` current →
  Fixes row settled to `done · [#1210](…)` via `ceremony roadmap row-upsert`
  + `docs-generate` (`b1a007387`, `roadmap-settle` PASS, docs-generate --check
  PASS) → pushed → receipt re-emitted at the new head `b1a007387` (`verify
  --pr 1210` → current) → baton `State: Complete`, `Phase: done`.
- **Checks at `b1a007387`:** pre-push local gate PASS (16 steps, 8s) after the
  full 21-step gate PASS at `589823239`; `relay check` PASS (state Complete,
  receipt current); `relay closeout` PASS → `/audit-pr …/1210`; obligations
  PASS (open 0); unit-doc validate ok; phase-lint PASS 6/6.
- **Stop:** finish line met — `State: Complete` recorded; the merge gate's
  `/audit-pr` on the open PR is the owner's next step, not relay work.
