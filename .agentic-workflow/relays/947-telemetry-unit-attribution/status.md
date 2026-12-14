# Relay status — 947 telemetry-unit-attribution

State: Active
Legs: 2 done → 3
Phase: implementation, evidence, docs and release done; final review pending (attempt 1 of max 3)

## Goal
Land unit attribution for reconstructed telemetry samples per the owner's A+ rule (D1): worktree evidence + unit-doc writes decide; incidental mentions never; absence or ambiguity stays `unit: null`; the rule lives in reconstruct.mjs at write time; AC1–AC4 verified, gate green, rule promoted to docs/workflow/TELEMETRY.md.

## Baton
- Branch: feat/947-telemetry-unit-attribution (worktree .worktrees/feat-947-telemetry-unit-attribution). Head: b0d43c4b9 (the leg-2 packet commit); the reviewed work is `f3c7e8b99` and everything under it — the packet commit touches only `.agentic-workflow/relays/`. PR **#964** open against main: https://github.com/gtrabanco/agentic-workflow/pull/964 (`Closes #947`).
- Leg 1 (P1+P2): 13cd3436b red-first suite (8 attribution cases + 5 transcript fixtures; 25 pass / 3 fail on the missing rule) → bc9d25f4a green (`unitCensus`/`attributionOf`/`collectAttributionEvidence` in `reconstruct.mjs`, `attribution` summary in the `telemetry-reconstruct@1` receipt, `.d.mts` twin, AC3 case in `telemetry-query.test.mjs`) → 06c403029 evidence E6–E11 + obligations O1–O3 verified + decisions D2 (diff-guard exception: 664 lines / 18 files over the whole lane, 8 files / +381 −13 authored, nothing shrunk).
- Leg 2 (docs + evidence + release):
  - `154fd5853 docs(947): promote the attribution rule to TELEMETRY.md, docs step + evidence E12-E13` — new `docs/workflow/TELEMETRY.md` (D1's cross-unit home: rule, honesty bar, executable owner, receipt/query surfaces); indexed in `docs/workflow/README.md` + `AGENTS.md` deep references; `AGENTS.md` `**Decision records:**` slot declares TELEMETRY.md and `D1` carries the trailing `cross-unit` scope cell (and its `docs/(features|fix)` pipe escaped) so `runner decision-promotion .` → `verdict | clean`; `docs/workflow/SKILL_CONTEXT_BUDGETS.json` re-pinned (TELEMETRY.md 83/1106, AGENTS.md 834/18687); reading-coverage ledger rowed TELEMETRY.md + the unit's pre-spec; `packages/agentic-workflow/README.md` `telemetry reconstruct` paragraph rewritten (old "never attributes a unit" sentence deleted); `.changeset/947-telemetry-unit-attribution.md` (minor, `@gtrabanco/agentic-workflow`) makes `version-parity-content` pass; decisions.md D3 (the promotion record); SPEC E12–E13.
  - `e6cfda848 docs(947): P4 release settle` — `runner roadmap docs/ROADMAP.md rowUpsert` set row 947 `done · [#964](…)` (other cells preserved); PR #964 in SPEC References + E14; roadmap-settle PASS.
  - `f3c7e8b99 docs(947): regenerate the units projection after the roadmap row settle` — `docs/generated/units.md` regenerated (the push hook's `docs-generated-projection` step had caught it stale; now `docs-generate --check` PASS).
- Checks (leg 2, on committed trees): `bun scripts/local-gate.mjs` → **PASS, 22 steps in 1007s** on 154fd5853 (E13, AC4); pre-push gate PASS on the two later pushes; `runner unit-doc 947-telemetry-unit-attribution validate` ok; `runner needs-input docs/features/947-telemetry-unit-attribution` → 0 open questions; `runner decision-promotion .` → clean; `runner skill-context --documents` → ok; `runner roadmap-settle --root .` → PASS; reconstruct suite 28/0, query 11/0, exports 8/0; reading-coverage 6/0; guide-split 17/0; decision-promotion/inviolable-rules/doc-discipline/workflow-docs-index green.
- Census (fresh local transcript store, 1147 transcripts): 119 worktree-token sessions, 70 unit-doc-write sessions, 34 multi-unit refusals, 52 resolve against the repo's real census, 75 orphan worktree names refuse → `unit: null`.

## Remaining gaps to the goal
- **Final review (relay attempt 1 of max 3)** — the one outstanding gate. Record the verdict, the attempt count and the reviewed-work reference (head f3c7e8b99 / PR #964) in this packet.
- Nothing else on the charter's finish line is open: AC1 (D1 + sources.md), AC2 (E6/E7), AC3 (E8), AC4 (E13 + E14), P4 (roadmap row settled, `roadmap-settle` PASS).

## Useful pointers
- Unit doc: docs/features/947-telemetry-unit-attribution/ (SPEC.md — evidence E1–E14, obligations O1–O3 verified, `## Next`; decisions.md D1 cross-unit scope, D2 diff-guard exception, D3 promotion; sources.md INV-001..014).
- Rule home: packages/agentic-workflow/src/telemetry/reconstruct.mjs (`unitCensus`, `attributionOf`, `collectAttributionEvidence`, `attributionSummary`).
- Promotion home: docs/workflow/TELEMETRY.md; its budget row and the AGENTS.md rows it touched live in docs/workflow/SKILL_CONTEXT_BUDGETS.json.
- Suites: test/telemetry-reconstruct.test.mjs (attribution section at the end), test/telemetry-query.test.mjs (AC3 case at the end).
- PR #964: https://github.com/gtrabanco/agentic-workflow/pull/964 — body carries the evidence list and the AC checklist.
- `runner <subcommand>` = `bun packages/agentic-workflow/bin/agentic-workflow.mjs <subcommand>`; memory probe degraded (`session-ambiguity`) — recorded, keep working.

## Review
pending — attempt 0 of max 3 completed; leg 3 performs the final review of the work through `f3c7e8b99` (PR #964; `b0d43c4b9` is packet-only).
