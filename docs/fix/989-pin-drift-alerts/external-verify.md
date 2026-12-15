# External verify — 2026-12-15 (first receipt; no prior EXTERNAL VERIFY block existed)

```
EXTERNAL VERIFY — base: a5971f46c15c1c2b951d012c716d0378755b56db · head: cff4667b8
Blockers: 0
Advisories: 3 —
  1. docs/features/953-preset-doc-index-embedder-seam/planning-obligations.md:16 (+ SPEC.md:160,395,415,437,448,490) — the settled #953 unit still asserts "the provider pin stays 1.10.1" / "the pinned 1.10.1"; the pin moved to 1.10.2 in this change. Advisory, not a blocker: those are settled-unit records and provenance-dated (`version-pinned doc`) citations of what was true at their cut, not live contract surfaces; a future unit touching #953 should re-cut the stale mentions.
  2. docs/pre-spec/2026-12-14-953-embedder-injection-seam.md:63 — provenance citation of `pi-nan-provider@1.10.1` tarball lines; dated evidence, not a live pin claim.
  3. docs/audits/3-2026-12-15.md `reading-coverage` red (E20–E21) — reconfirmed pre-existing at base a5971f46c; worsened by nothing here.
Known: 1 — scripts/version-parity-gate.mjs (evaluatePins reads `pkg.dependencies ?? {}`; flagless run covers the Pi package only) → already recorded in SPEC.md § Known pre-existing issues (1), with E2a–E2d; unchanged by this diff (verified: flagless run PASS, --pins --package packages/agentic-workflow PASS at head).
Sibling sweep: clean on live surfaces — no manifest, README, d.ts, lock entry or comment carries the old pins (typebox 1.4.8 / @types/node 26.6.11 / provider 1.10.1 / pi-coding-agent@1.8.0 all 0 hits outside dated records; remaining `1.10.1` mentions are #953's settled ledger + LOGS.md history, see advisories 1–2).
Completeness: S1–S5 all resolved — each maps to P1–P5 validators re-run green here (S1: pin-watch exit 0 + all rg counts match; S2: changeset lint + --content gate PASS, version fields 5.0.2; S3: all four windows named in the changeset; S4: three watched manifests only, peer floors >=1.1.0 ×2 intact, frozen install exit 0; S5: Closes #989 present on 11e4dc1e5). Obligations O1–O13 all verified, each validator re-run green here.
Spot check: bun scripts/pin-watch.mjs --check → match (20 pins, no drift, VERDICT: PASS)
Verdict: VERIFIED
```
