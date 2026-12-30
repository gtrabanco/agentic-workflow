# decisions — 1116-identity-guard-ordinary-commits

Append-only. One question per turn.

| id | date | type | question | answer | source |
|---|---|---|---|---|---|
| D1 | 2026-12-29 | decision | Defect 3 asks for the distribution shape: `#1042` finding 4 (D3/D4) recorded DEFER, while `#1042` `decisions.md` D12 (owner clarification 2026-12-22) records compiled AOT platform packages with a launcher and JS fallback. Which record governs this unit? | Cite `#1042` `decisions.md` D12 as the recorded owner decision — no new shape is chosen and no guess is made. Amend `docs/fix/1042-bun-150-migration-d9/SPEC.md` Non-goals D3/D4 to name D12 as the superseding record, and update `AGENTS.md`'s runtime convention so exactly one distribution shape (AOT platform binary via npm launcher, bundled JS CLI fallback under node) is stated consistently. | owner decision recorded at `docs/fix/1042-bun-150-migration-d9/decisions.md` D12 (2026-12-22); issue #1116 S3/S6/S8 |
| D2 | 2026-12-29 | decision | The external verifier's Advisory 1 names the checkout-local bin branch (template/.agentic-workflow/hooks/git-identity-check.sh:108-116): a partial/sparse fork checkout with the `.ts` bin present but src/ absent prints a node traceback instead of the shim's refusal. Which repair shape governs the resolution order? | The checkout-local resolution prefers the built launcher `packages/agentic-workflow/dist/bin/agentic-workflow.js` (works offline under node and bun — PE-010), runs the dev `bin/agentic-workflow.ts` through `bun` when `bun` is on PATH (the workspace graph resolves under bun where node cannot), and only bare-execs the `.ts` when no `bun` exists; PATH/global/override and the package runners stay exactly as cut. The annex, its mirror and the hooks README wording name that order. | external-verify.md 2026-12-29 Advisory 1 (verdict VERIFIED); PE-010 evidence |

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | tests/identity-hook-install.test.ts | P2 | 2026-12-29 | local-apply | Red-first corpus for the identity shim's package-runner resolution: added cases pin the spaced env override, checkout-local bin order, PATH, bunx/npx/pnpm resolution, total absence and the annex/mirror install wording; every pre-existing assertion is unchanged and the cases are observed failing before the shim implementation (IR4) and passing after.
```
