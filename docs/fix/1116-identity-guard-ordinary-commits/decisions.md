# decisions — 1116-identity-guard-ordinary-commits

Append-only. One question per turn.

| id | date | type | question | answer | source |
|---|---|---|---|---|---|
| D1 | 2026-12-29 | decision | Defect 3 asks for the distribution shape: `#1042` finding 4 (D3/D4) recorded DEFER, while `#1042` `decisions.md` D12 (owner clarification 2026-12-22) records compiled AOT platform packages with a launcher and JS fallback. Which record governs this unit? | Cite `#1042` `decisions.md` D12 as the recorded owner decision — no new shape is chosen and no guess is made. Amend `docs/fix/1042-bun-150-migration-d9/SPEC.md` Non-goals D3/D4 to name D12 as the superseding record, and update `AGENTS.md`'s runtime convention so exactly one distribution shape (AOT platform binary via npm launcher, bundled JS CLI fallback under node) is stated consistently. | owner decision recorded at `docs/fix/1042-bun-150-migration-d9/decisions.md` D12 (2026-12-22); issue #1116 S3/S6/S8 |

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | tests/identity-hook-install.test.ts | P2 | 2026-12-29 | local-apply | Red-first corpus for the identity shim's package-runner resolution: added cases pin the spaced env override, checkout-local bin order, PATH, bunx/npx/pnpm resolution, total absence and the annex/mirror install wording; every pre-existing assertion is unchanged and the cases are observed failing before the shim implementation (IR4) and passing after.
```
