# external-verify — fix/863-relay-leg-dispatch-reference

2026-12-07 — first `EXTERNAL VERIFY` recorded for this unit (the dir carried no
prior block, so this run is a full verdict, once, not a delta). State bound in
order: unit dir `docs/fix/863-relay-leg-dispatch-reference`, base ref
`origin/main`, target PR #869. Read-only run: no commit, no push, no branch, no
forge mutation, no source edits. The modified relay family ran only inside
`mktemp -d` scratch copies of base and head; nothing mutation-shaped touched the
live tree or a shared worktree. Live-tree writes: none in tracked space (tree
clean before and after); gitignored build/test artifacts from the declared gate
and package-test runs, plus this receipt file.

```text
EXTERNAL VERIFY — base: ef4b44a8eec13a56c060513bc69ebc5b4dd2c04d · head: a532e5ed973731d354880f971dac2c4ba0bb0be6
Blockers: 1 — B1: docs/fix/863-relay-leg-dispatch-reference/SPEC.md:288 (O3 validator cell) and SPEC.md:140-143 (Retirements pin) both assert `rg -c 'budget_tier' packages/agentic-workflow/src/runner/unit-route.mjs` → 0, and the tree measures 6; reproducer: the same `rg -c` → 6 (exit 0), deterministic; the six occurrences are the router's own #291-AC4 step-tier reads, which the unit's own D9 declared legitimate and re-pinned the shipped test case to assert (`neither consumer reads relay.legs or a leg's budget_tier`), but did not propagate to these two cells — change-caused (neither cell exists at the base commit) and stable (the count moves only with unit-route.mjs's step-tier region, an area this unit owns). Smallest action (/aw-local-apply): re-pin both cells to D9's corrected assertion (e.g. `rg -c 'relay\?\.legs|catalog\.relay\.legs' packages/agentic-workflow/src/runner/unit-route.mjs` → 0, matching the green shipped case) and let the corrected `E` line carry the 6 count.
Advisories: 4 — A1: docs/fix/863-relay-leg-dispatch-reference/SPEC.md:244 + SPEC.md:298 — both P5/O13 validator cells name `bun scripts/docs-generate.mjs --check`, a path that does not exist (only `scripts/docs-generate.test.mjs` does); the outcome reproduces green through the canonical runner route (`bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check`), only the cell's named argv is invocable by nobody; advisory because the stated outcome holds via the real route, and `scripts/` is gate-only by the working rules. A2: packages/pi-agentic-workflow/src/routing/relay-dispatch.ts:41-46 — an operator-supplied `model: ""` is treated as operator-supplied (per-field `!== undefined`), passes untouched, and pi-web's own schema accepts `model: Type.String` with no pattern, so a malformed explicit value reaches the dispatch bridge; out-of-domain input with identical base behavior (no seam) and the win belongs to the operator by S3's carve-out, so no inheritance default is introduced; the packet/leg fields are normalized (`text()`) and `model` is not. A3: packages/agentic-workflow/src/relay/Packet.mjs `dispatchLineOf` (via src/passes/resolve.mjs:331-380) — a flagless `relay check` on an Active packet prints `dispatch: unresolved — $.commands.execute-phase: the cheap tier's route is not configured…`, wording that says "not configured" where the cause may be "no flag carried the two config texts"; the same message is the base `tiers[]` refusal (pre-existing behavior transported), so it is base-present, not change-caused. A4: packages/agentic-workflow/src/relay/Packet.mjs `tiersOf` — the malformed-catalog refusals gained a leg prefix through the delegation (`catalog: relay leg execute names no step` → `execute leg: catalog: relay leg execute names no step`; same for `has no budget_tier`), exit 2 and fail-closed preserved, no suite pins the old text, realistic input requires a corrupted shipped catalog; contract-preserving output drift, accept-or-normalize at the lane's choosing.
Sibling sweep: clean — no surviving mention of `relayTiers(,)`'s private leg arithmetic (the router's wrapper now delegates), `RELAY_LEG_NAMES` gone, no workflow-owned "does not apply to check" wording outside archived history, omit-to-inherit advice survives only where S4 sanctions it (RELAY.md §Model routing quoting the pi-relay wording) and #798's retirement pin (`otherwise omit both and inherit` → 0) still holds, the D2-superseded pre-existing suite case is re-cut exactly as declared, every pre-existing case in the three touched suites keeps its assertion (relay-route.test.mjs and the pi guards' suites untouched).
Completeness: S1-S4 all resolve to tasks carrying (Implements: S#) whose validators re-ran green here (P1 red receipts historical; P2-P6 validators all green); S2's auxiliary obligation-level count sub-check is the open B1; every S# carrying a verbatim example/boundary got at least one probe of my own (listed below), none shipped-test-only.
Spot check: bun test scripts/relay-packet.test.mjs → match (52 pass / 0 fail, exit 0 — reported E4 exit 0 · 52/0; also matched E2 17/0, E3 25/0, E5 25/0).
Verdict: NEEDS-DECISION (B1 — O3 validator cell + Retirements pin assert a count of 0 the tree measures as 6)
```

## Executed receipts (this run; embeddings vars unset, as the unit's runs declare)

- `bun test packages/pi-agentic-workflow/test/relay-dispatch-seam.test.mjs` → exit 0, 17 pass / 0 fail (E2's count).
- `bun test packages/agentic-workflow/test/relay-packet.test.mjs` → exit 0, 25 pass / 0 fail (E3's count: 17 pre-existing + 8 new).
- `bun test scripts/relay-packet.test.mjs` → exit 0, 52 pass / 0 fail (E4's count).
- `bun test scripts/relay-route.test.mjs` → exit 0, 25 pass / 0 fail, file untouched at head (E5's "unedited" claim confirmed by diff).
- `bun run --cwd packages/pi-agentic-workflow test` → exit 0, 1280 pass / 0 fail (E6).
- `bun run --cwd packages/agentic-workflow test` → exit 0 (E6).
- `bun run --cwd packages/pi-agentic-workflow build` → exit 0 (P3 validator).
- `bun scripts/local-gate.mjs --jobs 3` → exit 0 — `local-gate: PASS — 22 step(s) in 1018s` (G1/G2; this box slower than the recorded 668s).
- `roadmap check docs/fix/863-relay-leg-dispatch-reference/SPEC.md` → exit 0, `verdict: PASS`, `violations: 0` (E7).
- `docs-generate --check` (crate bin route) → exit 0, `3 checked · 0 missing · 0 stale` (E7).
- `bun scripts/lint-changeset.mjs` → exit 0, `ok 863-relay-leg-dispatch-reference.md` (E7).
- `journal aggregate --check` → exit 0, `{"ok":true,"checked":184}` (E7 recorded 183 — one later fragment since; conforming).
- `relay obligations 863-relay-leg-dispatch-reference` → exit 0, `verified: 15 · open: 0 · PASS` (E10).
- `unit-lineage --branch --stage close` → exit 0, `obligations closed (15)` (E10).
- `scaffold-contract authoring` → exit 0, `ACCEPTANCE MATCH · verdict SCAFFOLD OK` (E10 covers the ac-hash promise).
- `skill-context` → PASS 33 skills; `skill-context --documents` → PASS 8 documents; AGENTS.md measures 818/251/567/18199 and GATE_INVENTORY.md 199/104/95/10716 — exactly the SKILL_CONTEXT_BUDGETS.json re-pins (D11), AGENTS.md at 818 lines = the new `linesMax` boundary.
- `rg -c 'budget_tier' packages/agentic-workflow/src/runner/unit-route.mjs` → 6 (the blocker's reproducer).

## Own probes (derived from the S# wording; shipped tests not treated as evidence)

- **Decision module** (built dist, current): bare call fills both fields; operator `thinkingLevel` fills only the model; operator complete pair is a pass whose resolve is never invoked (zero reads); model supplied + tier `thinking: inherit` invents no `thinkingLevel`; number-typed `thinkingLevel` passes through to pi-web's own rejection; refused-with-partial-operator-input blocks naming the JSON path (the pair, not one field, is the escape hatch); wrong tool and incomplete call pass untouched.
- **Wiring** (in-memory fixtures): a `Draft — awaiting approval` baton with `Phase: P1` owes leg 1; unknown state and a garbage cursor (`Phase: X9`) owe none; tiers read from a custom catalog's rows (custom `execute → docs → strong` picked the strong route — no hardcoded cheap); catalog without `relay.legs`, and a step without `budget_tier`, refuse with the crate's exact vocabulary; the read set is exactly the packet's `status.md` + the two resolved `.json5` config paths; nested packet paths are foreign, absolute paths owned; untrusted projects contribute no project config.
- **CLI differential** (base archive vs head archive around a real fixture packet, `--repo` at scratch): `check[]` adds exactly the `dispatch:` line, fingerprint identical both sides; `check --global`: base flag-refusal (exit 2) → head exit 0 `dispatch: leg 3 · tier cheap · model nan/deepseek-v4-flash · thinking off · source commands.execute-phase`; missing config file: fail-closed refusal (exit 2), never an inherited model; `tiers`/`budget`/`obligations`/`closeout` byte-identical base-vs-head across flag/no-flag/missing-file; the config flags still refuse `budget`/`obligations`/`closeout` on both sides (D2's narrowing exact); usage narration updates only.
- **S1's verbatim frozen boundaries on the CLI**: `Phase: P1` + leg "1" → `dispatch: leg 1 · tier cheap · … source commands.execute-phase`; `Phase: done` + legs `6 → 7` → `dispatch: leg 7 · tier strong · model anthropic/claude-opus-4-5 · thinking high · source commands.review-change`; no readable baton → `dispatch: none — no readable baton state`; the dispatch line never moved a verdict.

## Triage ledger — `/triage-issue` on this receipt (2026-12-07, code-verified at `d8622c4a4`: `git log 54cf1b85a..HEAD -- packages/` empty — every cited surface byte-identical to the receipt's bound head)

↳ A2 — triaged 2026-12-07: wontfix — no issue (out-of-unit by design: S3's per-field operator-win IS the asked behaviour (D13), pi-web owns `dispatch_relay`'s schema (`model: Type.String`, no pattern) and is a third-party surface; the receipt's own carve-out records it as saved-for-later, not as a 863 lane item).
↳ A3 — triaged 2026-12-07: postpone — no issue (valid but trigger unmet: no lane owns relay diagnostics now; the wording is `src/passes/resolve.mjs`'s #798 fail-closed vocabulary transported, `unresolved — <reason>` is per-contract, the packet verdict never moves; a lane that touches relay check's diagnostics wording re-reads this note — dated re-confirmation, never implemented inline by triage).
↳ A4 — triaged 2026-12-07: wontfix — no issue (bounded: exit 2 + fail-closed preserved and the leg prefix carries more context; no consumer suite pins the refusal text; the old per-catalog canon lives in #798's domain, not this fix's).
