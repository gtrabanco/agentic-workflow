# Log — 1023-product-proj-purge

## Leg 0 (bootstrap)

- 2026-12-25 — packet bootstrapped after the plan step (lane conductor
  session). Unit doc cut from the forge issue with the six owner decisions
  (OQ1–OQ6) recorded in `docs/fix/1023-product-proj-purge/decisions.md`;
  triage block pasted verbatim; obligations ledger planned; risk tier
  `standard` (classifier, contained); ac-hash frozen
  `d6e2eb1a80d6de9505575a6df257129d081c568784ead27488e5e1c18305a280`.
  Owner answered the relay seam question: **relay legs**. 5 phases + 1
  coherence review = 6 legs. Next: seed leg 1 (P1 — the `unit-doc
  section-hash` op red-first + changeset) and dispatch.

- 2026-12-25 — owner answered the seam question: **relay legs**. Baton moved
  `Draft — awaiting approval` → `Active`; `relay check` PASS (dispatch: leg 1 ·
  kind execute · tier cheap · model `nan/deepseek-v4-flash` · transport
  `pi-web (auto: bridge present)`); `relay budget` PASS (441/1200 est lines).

## Leg 1 (P1 code half)

- 2026-12-25 — leg 1 closed P1. Slice: the `unit-doc section-hash` op red-first,
  as the baton's `## Next` asked.
  - Red corpus `packages/agentic-workflow/test/unit-doc-section-hash.test.ts`
    landed alone (`49f4cb5d8`), observed 0 pass / 5 fail on `EDIT REFUSAL —
    Unknown unit-doc operation: section-hash`.
  - Implementation (`b2c8cae0e`): `sectionHash(doc, name?)` in
    `packages/agentic-workflow/src/edit/UnitDoc.ts` (defaults to `Acceptance
    criteria`, hashes `sectionText`'s body with sha256), the CLI op in
    `bin/agentic-workflow.ts` (positional or default section, `--json` receipt,
    fail-closed on unknown section / unknown slug), help registry op list +1.
    Suite 5/5 green; `bun check -p tsconfig.json` exit 0; crate `bun run test`
    exit 0 (213 suites PASS).
  - Decision: the recorded ac-hash `d6e2eb1a…` never re-derived — the doc-cut
    leg froze a digest of no state the section ever carried
    (`scaffold-contract authoring` reported `acceptance-hash` STALE, declared
    `d6e2eb1a…` vs computed `867c2151…`; no slice/trimming of the AC section
    reproduces it). P1 re-pinned it to the op's digest per DESIGN.md's
    plan-repair rule, after the op existed to own the value. `SCAFFOLD OK` now.
  - Changeset `.changeset/product-proj-purge.md` written with the internal
    marker `doc-provenance: internal — no user-facing outcome` (the literal P4
    will validate) and accepted by `scripts/lint-changeset.ts` (ok, exit 0).
  - SPEC Log E3 (red run), E4 (op digest byte-equal to the retired recipe, suite
    + typecheck + crate test green), P2 (the doc changes) + `## Next` → P2 —
    commit `ed90d3349`.
  - Note for successors: the shared telemetry pre-commit hook stages
    `docs/workflow/TIER_COST.md` and collides with concurrent commits on the
    same `.git`; commit with `AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1` and stage
    only your own paths (the JSONL/TIER_COST dirt is not yours).
  - Next: leg 2 runs P2 (the purge pass over the distributable set).

## Leg 2 (P2)

- 2026-12-25 — leg 2 closed P2. Slice: the purge pass over the distributable
  set (33 distributable skills + `packages/pi-agentic-workflow/prompts/*.md`;
  the 7 `metadata.internal: true` skills excluded).
  - N1: the dead `../../../docs/workflow/CONFIG.md` href in
    `skills/init-workspace/references/PERMISSIONS.md` replaced by the owning
    package doc (`@gtrabanco/pi-agentic-workflow`'s README).
  - N2: the `bun -e '…unit-doc-phases.mjs…'` digest recipe in
    `skills/unit-lane/references/DESIGN.md` replaced by `runner unit-doc <slug>
    section-hash ["Acceptance criteria"]`.
  - N3: 40 dev-tree citations replaced by the published owning surface
    (`runner <subcommand>`, npm package name, owner doc); the
    `ledger-ownership@1` machine block kept untouched (machine contract, inside
    a fence).
  - N4: 369 bare `#N` citations outside fenced blocks replaced by owner-doc
    citations or dropped; fenced blocks untouched.
  - Census (fenced blocks excluded, distributable set): base `1e03853e4` N3 40 /
    N4 369 across 69 files → 0 / 0.
  - The purge invalidated prose pins from earlier units; re-pointed to the new
    citation form in the same change: `tests/product-audit-rescope.test.ts`,
    `packages/agentic-workflow/test/knowledge-honesty-contract.test.ts`,
    `product-audit-surplus.test.ts`, `journal.surfaces.test.ts`,
    `review-loop-discipline.test.ts`, the review-code checklist hash in
    `tests/review-pack-preamble.test.ts`, the `ask-dont-infer` heading in
    `docs/workflow/GATE_INVENTORY.md`; the pi projection manifest hash rebound
    via the engine's own `reboundContentHashes`; the unit's pre-spec row added
    to the reading-coverage ledger (`docs/fix/646-docs-skills-reconciliation/second-read.md`);
    `docs/workflow/SKILL_CONTEXT_BUDGETS.json` re-pinned downward to
    `ceil(measured x 1.10)` for the touched skills and routes; the generated
    units projection + roadmap row synced through `runner docs-generate`.
  - Commits: `5385eee03` (N1+N2), `c157bce44` (N3 + N4 parens), `4d19640ed`
    (N4 inline), `a4f5b9058` (pins/hash/ledger/heading), `780ba17c6` (generated
    sync), `ab61e942f` (budgets), plus the unit-doc log commit.
  - Checks: `bun scripts/skill-lint.ts` PASS · `runner skill-context` PASS (40
    skills) / `--routes` PASS (15) / `--documents` PASS (9) · root suite exit 1
    only `tests/bench-aot.test.ts` (compiled binary absent in a fresh worktree —
    environmental, pre-existing) · crate suite exit 0 · pi suite exit 0 · schema
    suite exit 0 · `runner docs-generate --check` PASS · `invocation-drift`
    PASS · `restatement-sweep` 0 findings · `unit-doc validate` ok ·
    `phase-lint` PASS (fingerprint unchanged).
  - Next: P3 — the leak-pattern check in `scripts/skill-lint.ts` red-first.
