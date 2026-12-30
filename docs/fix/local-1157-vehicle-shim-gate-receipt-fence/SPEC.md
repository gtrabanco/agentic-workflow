---
type: fix
scope: small
---

# local-1157 — vehicle-shim-gate-receipt-fence

> One-line: three crate corrections from the owner's 2026-12-30 directive — delete `overrideTarget`'s retired `.mjs` passthrough (IR6), make `gateArgv` never re-enter the compiled binary (the F8 receipt blocker's root cause), and render the passive record's closing fence on its own line (A2) — with the red-first suites and the 1040 E61/D8 evidence recorded.

```text
doc-provenance@1
written_by: agentic-workflow@5.1.0-canary.20261227.2
schema: @gtrabanco/agentic-workflow-schema@5.1.0-canary.20261227.2
format: unit-doc@1
grammars: {"obligations":1,"unit-doc":1}
```

## Issue

`#1157` — the landing unit this correction batch serves; the owner's directive
("Arregla A2, F8/F9, elimina el passthrough .mjs / Reporta F6-842") governs
this batch.

## Specs

**S1 — fix A2, F8 and F9, delete the .mjs passthrough, report F6-842 (owner's words, English as asked):**
> Arregla A2, F8/F9, elimina el passthrough .mjs
> Reporta F6-842

**S2 — A2, the glued-fence finding (receipt quote kept):**
> docs/passive/2026-12-30-1157-papers-sweep-evidence.md:8: the closing ``` fence is glued to the end of the `gate` row instead of sitting on its own line as the sibling records render it

**S3 — F8, the verification-gate blocker (row kept):**
> gate receipt at head 611b31722 — verdict fail (crate-suite-bun, load-bound test timing); four gate-receipt run attempts observed exit 1 (E54) … route: fold — re-run `runner gate-receipt run`

**S4 — the passthrough (owner's words):**
> elimina el passthrough .mjs

**S5 — F6-842 (owner's words):**
> Reporta F6-842

## Impact

Three crate source files (one line each), two test suites each carrying one
new case, the 1157 passive record's bytes, and the 1040 unit's `## Log`
(evidence only — no finding row was mutated). The compiled-install spawns that
read `process.execPath` are the affected seam class; `crate-entry.ts` already
documents the same failure mode for entry seams. Every consumer of
`overrideTarget`'s `.mjs` recognition (a pre-#1093 artifact nobody's writer
produces) loses it.

## Non-goals

No fold flip on the 1040 findings rows (the fold owns the flip); no roadmap
row edit for #842 (the open PR #1174 owns the #1156 row; #842's settle is the
owner's); no schema/vocabulary change; no change to `vehicleCommand`'s output
(.ts already).

## Future cost

none

## Applicable tests

`test/doctor.vehicle.test.ts`, `test/setup-env.test.ts`,
`test/triage-setup-defect.test.ts`, `test/ceremony-passive.test.ts`,
`test/gate-receipt.test.ts` — two new cases red-first (one per changed
behaviour), observed failing, then green; the whole crates' suites re-ran
through the full `gate-receipt run` receipt (E3).

## Known pre-existing issues

- `docs/ROADMAP.md` duplicate Fixes rows for #1156 — byte-identical at
  `origin/main`; PR #1174 owns the repair. does-not-affect: this batch
  (no roadmap row touched).
- The full-gate red is exactly that standing case (E3 evidence).

## Tasks

- P1 — delete the `.mjs` passthrough from `overrideTarget` (validator: `bun test packages/agentic-workflow/test/doctor.vehicle.test.ts packages/agentic-workflow/test/setup-env.test.ts packages/agentic-workflow/test/triage-setup-defect.test.ts` exits 0)
  (Implements: S4)
  - Relevant files: packages/agentic-workflow/src/doctor/vehicle.ts
- P2 — render the passive record's fence on its own line; re-emit the 1157 record (validator: `bun test packages/agentic-workflow/test/ceremony-passive.test.ts` exits 0 and `runner ceremony passive read --id 2026-12-30-1157-papers-sweep-evidence` exits 0)
  (Implements: S2)
  - Relevant files: packages/agentic-workflow/src/runner/ceremony/passive.ts, docs/passive/2026-12-30-1157-papers-sweep-evidence.md
- P3 — `gateArgv` resolves the runtime explicitly (validator: `bun test packages/agentic-workflow/test/gate-receipt.test.ts` exits 0 and `bun packages/agentic-workflow/bin/agentic-workflow.ts gate-receipt run` writes the receipt)
  (Implements: S3)
  - Relevant files: packages/agentic-workflow/src/gate-receipt/index.ts
- P4 — record E61/D8 on the 1040 unit's `## Log` and the F6-842 comment (validator: `runner unit-doc validate 1040-test-diet-coverage-floor` exit 0)
  (Implements: S3, S5)
  - Relevant files: docs/features/1040-test-diet-coverage-floor/SPEC.md

## Triaged steps

> Verbatim from `runner unit-route --triage 1157-vehicle-shim-gate-receipt-fence`:

```text
TRIAGE — 1157-vehicle-shim-gate-receipt-fence (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
```

## Findings

No new rows: the batch repairs receipt-named items (A2, F8, F9, the passthrough,
F6-842). The 1040 F8/F9 rows stay OPEN by ownership (the fold closes them) —
E61/D8 recorded as their evidence.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-30, the owner's directive, verbatim:
  ```
  Arregla A2, F8/F9, elimina el passthrough .mjs
  Reporta F6-842
  ```
- **E1** — 2026-12-30, `bun test packages/agentic-workflow/test/doctor.vehicle.test.ts test/setup-env.test.ts` (red commit 9a5ce500a) | the two new cases observed failing: `overrideTarget's .mjs passthrough …` and `a vehicle file armed to a relative .mjs path is re-armed …` (impl stashed, assertion error reproduced).
- **P1** — 2026-12-30, the shim deleted (`e093fb609`); the three vehicle/setup suites 110 pass · 0 fail.
- **E2** — 2026-12-30, `bun test packages/agentic-workflow/test/ceremony-passive.test.ts` (red a33913eef) | `C2b the writer's record closes the fenced block on its own line` observed failing.
- **P2** — 2026-12-30, `renderRecord` emits the fence alone (a777b6473); the 1157 record re-emitted writer-shaped (774b0234e, byte-verified through `ceremony passive read`).
- **E3** — 2026-12-30, `bun packages/agentic-workflow/bin/agentic-workflow.ts gate-receipt run` at `c725d6448` | exit 1 as the gate's own verdict — `checks: 15 passed, 1 failed, 6 skipped`, the sole red the standing #1156 duplicate-Fixes case (issue #1173, PR #1174); 5m41s, no load flake, and the compiled-binary refusal is gone (the gate's argv now names the runtime, red-first 33b3069d8 → green c725d6448). The receipt rides `.agentic-workflow/gate/` (gitignored), the evidence line is the committed record.
- **P3** — 2026-12-30, the F8 root cause fixed (c725d6448).
- **P4** — 2026-12-30, E61/D8 appended to the 1040 unit's `## Log` (unit-doc validate ok); the F6-842 report comment posted on issue #842 (2026-12-30): the row's merge-through demand was satisfied by PR #851's merge (2026-12-06T14:49:49Z), the cited `red-first.mjs` is today's `red-first.ts` running `0 finding(s)` green, and the comment says so with the current-head receipt — no new issue opened because every real pointer already exists.

## Next

Owner verification of the delta; push and PR.

## References

`docs/features/1157-papers-sweep-evidence-landing/external-verify.md` (the
delta receipt); issue [#842](https://github.com/gtrabanco/agentic-workflow/issues/842)
· PR [#851](https://github.com/gtrabanco/agentic-workflow/pull/851) (merged
2026-12-06); PR [#1174](https://github.com/gtrabanco/agentic-workflow/pull/1174)
(owns the standing #1156 red); `crate-entry.ts` § the compiled-belt seam.

## Branch

`fix/1157-papers-sweep-evidence`

## Depends on

`docs/fix/1157-gate-inventory-sentence-repair` (the earlier correction batch).

## Regression scope

- A `.ts` path target keeps working — validator: `bun test packages/agentic-workflow/test/doctor.vehicle.test.ts` (the `an absolute path target keeps working` case) exits 0.
- A release override stays a release override — same suite, same case.
- The passive record still parses and lists — validator: `runner ceremony passive read --id 2026-12-30-1157-papers-sweep-evidence` exits 0.
- `gate-receipt verify`'s freshness contract unchanged — validator: `bun test packages/agentic-workflow/test/gate-receipt.test.ts` exits 0.

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | receipt | Under the compiled install, `process.execPath` names the binary itself, and spawning it with the gate script makes the binary read the path as a subcommand (`EDIT REFUSAL — Unknown service`) — reproduced in the scratch run and pinned crate-entry.ts § the compiled-belt seam | the reproduction log `.agentic-workflow/gate/gate-receipt.log` (2026-12-30) before the fix; `packages/agentic-workflow/src/crate-entry.ts` module comment | measured 2026-12-30, pre-fix | P3, O3 |
| PE-002 | contract | `overrideTarget`'s `.mjs` branch served the pre-#1093 bin shape only; `vehicleCommand` writes absolute `.ts` paths, and the absolute-path rule already covered any real arm value | `packages/agentic-workflow/src/doctor/vehicle.ts` (VEHICLE_TARGET, vehicleCommand); PR #1093 | current head, 2026-12-30 | P1, O1 |
| PE-003 | contract | The passive writer's fence-glued tail diverges from the sibling records' shape; the byte-identical re-emit is the writer's own output | renderRecord before/after; the round-trip `ceremony passive read` | current head | P2, O2 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S4 | A vehicle override naming an absolute path still resolves as a path; a release override stays a release override; the `.mjs` shape names no path | P1 | P1 | executor | `bun test packages/agentic-workflow/test/doctor.vehicle.test.ts packages/agentic-workflow/test/setup-env.test.ts packages/agentic-workflow/test/triage-setup-defect.test.ts` exits 0 with the new case | E1/P1 receipts in ## Log | verified |
| O2 | S2 | The record the writer emits parses and its fence stands alone; the 1157 record byte-matches the writer's output | P2 | P2 | executor | `bun test packages/agentic-workflow/test/ceremony-passive.test.ts` exits 0 and `runner ceremony passive read --id 2026-12-30-1157-papers-sweep-evidence` exits 0 | E2/P2 receipts | verified |
| O3 | S3 | The gate receipt producer runs under the compiled belt: the argv never names the compiled binary as the gate runtime | P3 | P3 | executor | `bun test packages/agentic-workflow/test/gate-receipt.test.ts` exits 0 and `bun packages/agentic-workflow/bin/agentic-workflow.ts gate-receipt run` writes a receipt (15 passed / 1 failed = the standing known red) | E3 receipt | verified |
| O4 | S3, S5 | The 1040 ledger records the evidence without a fold flip, and the F6-842 report lands on the forge with the standing pointers | P4 | P4 | executor | `runner unit-doc validate 1040-test-diet-coverage-floor` exits 0; the comment URL is recorded | E61/D8 + the comment URL 8224529272 | verified |

## Risk tier

**Tier** — `standard` · **Task Size** — understood · contained risk · resumable-from-diff · verification: gate + suites (computed by `ceremony tier classify` on the planned set: `standard / executable-content`, 3 executable paths).
**Named high-risk item** — none — not a high-tier unit.
