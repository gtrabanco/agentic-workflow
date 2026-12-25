# Baton — 1109-pi-core-extract

State: Active
Legs: 4 → 5
Phase: done
Location: branch `feat/1109-pi-core-extract` (local-only, never pushed) at
  `92bc219ca` (review leg committed 1 baton commit: f20853abf). Landmark
  commits: P1 skeleton `448fb3270`, P2 move `05b365e2c`, P3 rewire `9a2ed2bdd`,
  P4 red-first suites `659da9ba9`, P5 capabilities@1 `5aa27656e`, P6
  surfaces+grammar `e13dd5afc`, P8 decision seam `a2d7bd287`, P9
  docs/architecture/publish job `c72376354`, P10 gate repairs `2b369c802`,
  E23–E25 `b7863800f`.

Progress: the coherence-review leg ran (leg 4, this session, fresh context) —
review-attempt 1 of 3. It re-derived every AC on fresh evidence and found
**one concrete, evidence-backed blocker**; everything else verified green:

- **F-1 (blocker, the one repair this relay needs)** — the `normative-surfaces@1`
  row `capabilities-manifest` (P6, `e13dd5afc`) declares grammar
  `schema-export:CAPABILITIES` with file cell
  `packages/pi-core/src/capabilities.generated.ts`. The schema package's #643
  class-2 test (`packages/agentic-workflow-schema/test/vocabulary-parity.test.ts`,
  "every schema-export inventory row points at the schema package") refuses any
  `schema-export:` row whose file cell names a non-schema file, and its first
  assertion also fails: the schema package publishes no const `CAPABILITIES`
  (line 551: `the machine surface CAPABILITIES is published by no schema module`).
  Result: `bun test packages/agentic-workflow-schema/test/vocabulary-parity.test.ts`
  → 37 pass / 1 fail, **deterministic at the baton commit** — leg 3's "schema
  1287 pass" record does not reproduce (the full local gate at leg 3 cannot
  have run this suite green; treat that log line as stale).
  - Repair (IR3 — the test judges and stays untouched; the unit's row is the
    defect): `CAPABILITIES` is pi-core's **derived manifest instance**
    (generated from the pi-core tree by `scripts/capabilities.ts`), not a
    schema-published vocabulary — a `schema-export:` row is the wrong grammar
    for data. The real grammar claims AC3 makes are already carried by
    `capability-id-vocabulary` (schema-export `CAPABILITY_IDS`),
    `host-requirement-vocabulary` (schema-export `HOST_REQUIREMENTS`) and the
    README's `block:capabilities-grammar@1` — all pass. Remove the
    `capabilities-manifest` row from AGENTS.md's `normative-surfaces@1` block
    (and sync its echo rows in `docs/workflow/GATE_INVENTORY.md` L77 and the
    `normative-drift`-related citations in `docs/workflow/HOSTS.md` L61), then
    re-run `bun test packages/agentic-workflow-schema/test/vocabulary-parity.test.ts`
    (expect 38/38) and `bun test packages/agentic-workflow-schema/test/normative-drift.test.ts`
    (expect 24/24 — the drift gate read the row fine, it only parrots the
    inventory). Update the SPEC `## Log`/`Phase 6` prose that names the row
    (search `capabilities-manifest` in
    `docs/features/1109-pi-core-extract/SPEC.md`) with a dated errata line
    (IR3-legal: the unit doc records the finding, it does not weaken an AC).
  - Alternatives rejected and why (record in decisions.md if useful): (a)
    publishing `CAPABILITIES` from the schema package — impossible without the
    schema package learning pi-core's module layout, inverting the dependency
    (the schema package is below pi-core); (b) extending the #643 test with a
    derived-manifest exception — weaker than deletion, since the row is not a
    vocabulary at all and IR11 gives the grammar rows the ownership duty.
- Verified green on leg-4 fresh evidence: AC1 boundary suite exit 0 +
  `rg '@earendil-works|pi-tui' packages/pi-core/src` = 0 hits + pi-core
  package.json has no host dep; AC2 pi suite 1042 pass / 0 fail, crate suite
  212/212 PASS exit 0, `.pi`/config manifest bytes 0-line diff vs origin/main;
  AC3 `bun packages/pi-core/scripts/capabilities.ts --check` twice — byte-
  identical, "no drift"; AC4 `docs/workflow/HOSTS.md` exists with the
  common/particular matrix and is cited from AI-003 (INVARIANTS L103), the
  pi-core README L52 and ARCHITECTURE.md; AC5 `bun scripts/version-parity-gate.ts
  --content` PASS, `.changeset/1109-pi-core-extract.md` declares pi-core + pi
  package minor (schema minor, pi-nan patch, crate patch), `red-first` PASS
  (49 pairs, 0 findings), `docs-generate --check` PASS, nan suite 138 pass,
  schema typecheck clean. `runner relay check` verdict PASS
  (fingerprint `9bee99da70d1b2d3`).
Gaps: the F-1 repair, then the close-out duties. **The branch is still
  local-only.** After the repair lands green, the close-out leg (may be the
  same leg as the repair): push `feat/1109-pi-core-extract` to origin, open
  the PR against `main` with `Closes #1109`, post the `/review-change`
  receipt at the PR head, record `Review: receipt current at <40-hex>`, re-run
  `runner relay check 1109-pi-core-extract` to PASS, then `State: Complete`.
  Note: the compiled dist-compile binary is a gitignored local artifact built
  for `tests/bench-aot.test.ts` — `runner` the installed pi package binary at
  `packages/agentic-workflow/dist/bin/agentic-workflow.js` for receipts.
Facts the successor needs:
  - The repair touches AGENTS.md (the guide's `normative-surfaces@1` block) —
    RE-paste the exact row line for deletion; the block's trailing blank line
    separator must survive. AGENTS.md guide budgets: deleting one row shrinks
    the file — `runner skill-context` budgets are ceilings (PASS stays PASS);
    the transfer-prefix ceiling (32768 B) only tightens, never breaks.
  - After the row is gone re-run `bun test tests/normative-surfaces-rows.test.ts
    2>/dev/null || true` — no root suite pins the row count, verified in leg 4
    (`rg capabilities-manifest tests/` = 0); the only cross-references are
    GATE_INVENTORY L77's surface list and HOSTS L61 (both echo rows).
  - Telemetry churn: `.pi/.telemetry/sessions.jsonl` and
    `docs/workflow/TIER_COST.md` are concurrently dirty — never stage them
    (use `AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1` on commits if the hook
    refuses).
  - The packet files themselves (charter/status/log) are tracked — commit the
    baton update as its own `chore(1109): baton …` commit, never inside the
    repair commit.
Blockers: F-1 (the row above) is the only concrete in-scope blocker; review
  attempt 1 of 3 used. After the repair, the close-out duties above; the
  review gate needs no second full pass — the follow-up review focuses on the
  correction and changed evidence (relay-runner review budget).
Review: 1 of 3 — one blocker (F-1) against review baseline `92bc219ca`;
  everything else green on fresh evidence (see Progress and log.md Leg 4).
