# Pre-spec — 1002 prose contracts to machine gates (id: 2026-12-22-1002-prose-contracts-machine-gates)

```text
pre-spec@1
id: 2026-12-22-1002-prose-contracts-machine-gates
request: "--from-issue #1002 and use relay legs to complete the task if needed — the fix's content is forge issue #1002 in full, read via the guarded forge-read (body + the three owner comments), fix family"
shape: fix
elicitor: glm
implementer: glm
same-family: one model family on this box — GLM 5.3 Flash is the only family this pi-web session has; the lane runs elicitation and implementation in the same session by constraint, recorded as the degradation the artifact grammar declares
questions: none — the issue names every slice's constraint, its enforcement point, its non-goals and its surfaces; the owner's comment 7816367158 amends Slice C explicitly (C1 run-log rows + C2 protocol rewrite); the tree answers the remaining reproduction questions (receipts below, checked 2026-12-22). The gate-mechanism choices inside Slice A are the design step's batched ask, not this layer's, and the issue already fixes their typed contracts (`prerequisite-missing` receipt, emit-don't-render pattern)
```

## Checklist — elicitation-checklist@1 rows, applicable families (fix + any)

| field | value | provenance | receipt |
|---|---|---|---|
| reproducer | Slice A: the 2026-12-15 experiment's six-run matrix is the reproducer corpus (frontier gpt-6-astra: premature `needs-input` escalation stalling on `missing-unit-doc`, no evidence-supported T4 mapping, 16-file allowlist breach, non-verbatim fixed blocks; floor qwen4-35b-a3b: all four held); Slice B: four live defects named with their runs (`unit-doc create --help` executes create + writes legacy skeleton — deepseek run; `setup-env --check` empty stdout + `exitCode: null` — frontier executor; `ceremony tier classify` reads the branch's own diff instead of the unit's — qwen + deepseek; roadmap last-cell row position sensitivity in `roadmapTableRowsWithLines` — glm run); Slice C: the six owed run-log rows absent from `docs/workflow/GOLDEN_FIXTURE.md` today | request | forge-read issue 1002 slices A/B/C + evidence comment 7742533244 (the run matrix) |
| expected-behaviour | A.1 `needs-input` unreachable until the prerequisite sequence (provenance → researched options → ledger → halt) is mechanically satisfied, with typed receipt `prerequisite-missing` naming what is owed; A.2 the runner computes the `prior-audit × findings` mapping skeleton and the model fills only evidence pointers (doctrine row 227); A.3 load routing enforced through the machine surfaces (`skill-context --routes`, content-guard #470, doc-index allowlists); A.4 fixed blocks emit-don't-render — the runner emits, the model pastes — and the `turn-contract` verifier extends to the print obligation; B.n each defect repaired to its stated behaviour; C1 six run-log rows + capability-tier note; C2 `§Purpose`/`§When-to-run` floor+frontier protocol rewrite, both docs-only and both verified by the fixture suite | request | forge-read issue 1002 (verbatim slice text quoted in the unit doc's S-quotes) |
| blast-radius | `packages/agentic-workflow` (needs-input sensor, ceremony delta family, reference routing/allowlist surfaces, fixed-block emission, `unit-doc` create/--help path, `setup-env` seam, `ceremony tier` scoping, `roadmapTableRowsWithLines`), `skills/orchestration-envelope/references/TURN_CONTRACT.md` (print-obligation row), `docs/workflow/GOLDEN_FIXTURE.md` (run-log rows + protocol). A.1 is soft-ordered after #991's exit contract — settled: issue #991 is closed | request | forge-read issue 1002 §Surfaces; forge-read issue 991 `state=closed` (2026-12-22) |
| lane-collision | none — triage comment 7742686315 checked scope membership 2026-12-15 ("no open unit matches"); re-checked 2026-12-22: no `docs/fix/1002-*` or `docs/features/*-1002-*` folder exists, and the near neighbours (#1107 receipt staleness, #1029 in-process seam stdout) are landed on this branch's base | repository | `rg -c "1002-prose-contracts" docs/ROADMAP.md docs/fix docs/features` → no match (2026-12-22) |
| reversibility | yes — every slice is additive code or docs whose own diff reverts whole; no destructive migration, no schema break; the litmus-test framing means each gate independently revertable | request | issue #1002 (each slice names one enforcement point; no out-of-scope keying, host behavior excluded) |

## Tree receipts (checked 2026-12-22, before design)

- `packages/agentic-workflow/src/runner/sensors/needs-input.ts` — no `prerequisite`/preflight step exists (`rg prerequisite` → 0 hits); the `missing-unit-doc` fail-closed reason at `needs-input.ts:477` is the late stall A.1 describes. Live.
- `packages/agentic-workflow/src/runner/ceremony/delta.ts` — `delta(op)` answers `check|manifest-hash` only; no audit delta-emitter. A.2 unlanded.
- `docs/workflow/GOLDEN_FIXTURE.md` exists; the fixture's sibling suite is `scripts/golden-fixture.test.ts` (the owner comment's "tests/golden-fixture.test.mjs" names the class; tests live beside the code per the guide's location rule — exact path re-verified at plan before the docs commit).
- `packages/agentic-workflow/src/index-document.ts:291` — `roadmapTableRowsWithLines` present (B.4's repro surface).
- Per-defect current-state verification (four Slice B rows may have moved since 2026-12-15, e.g. #1029's seam work touched the same crate) is the design step's obligation: each row is verified live-or-already-fixed before its task is written, and an already-fixed defect records the fixing unit and drops to `n/a`.
