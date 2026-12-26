# planning-obligations — 1109-pi-core-extract

One row per normative behaviour, applicable compatibility invariant, affected
use case, and required failure state (shape owner:
`skills/pre-execution-review/references/LEDGERS.md` §2). Frozen except for
`status`; before the unit ships every row is `verified` or an evidenced `n/a`.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| AC1-core-pure | AC1 (SPEC Acceptance criteria) | core never imports a host (the ARCHITECTURAL_INVARIANTS row lands with P9) | P2 | P2, P4 | execute-phase | `bun test packages/pi-core/test/core-boundary.test.ts` exits 0 | E-line naming the suite and its exit; the invariant row cites it | verified |
| AC2-adapter-surface | AC2 (SPEC Acceptance criteria) | the pi package's public surface unchanged (manifest, commands, prompts) | P3 | P3, P4 | execute-phase | `bun run --cwd packages/pi-agentic-workflow test` exits 0 | E-line naming the suite family and its exit; the manifest bytes carry no diff | verified |
| AC3-capabilities | AC3 (SPEC Acceptance criteria) | closed vocabulary, mechanically derived manifest, deterministic bytes | P5 | P5, P4 | execute-phase | `bun scripts/capabilities.ts --check` exits 0 twice with byte-identical output | E-line with both runs; the schema export and the `normative-surfaces@1` row cited | verified |
| AC4-hosts-matrix | AC4 (SPEC Acceptance criteria) | HOSTS.md is the single owner of the host matrix (IR11 — no restatement) | P9 | P9 | execute-phase | `runner skill-context --documents` exits 0 | E-line; HOSTS.md cited from the invariant and the manifest consumers | verified |
| AC5-train-parity | AC5 (SPEC Acceptance criteria) | one train, minor changeset for both packages, gate green | P10 | P10, P9 | execute-phase | `bun scripts/local-gate.ts` exits 0 | G-line naming the gate and its exit; the changeset declares both packages minor | verified |
| O6-no-copy | S2 (IR6 — move, no copies) | the moved modules exist once; the pi package keeps no second copy | P2 | P2, P3 | execute-phase | a grep over `packages/pi-agentic-workflow/src` for the moved module names reports only re-export leaves | E-line with the grep receipt and the goal count · E12 (moved-src grep over `packages/pi-agentic-workflow/src` counts 0 copies; 43 pi-core modules vs 37 pi-package host modules), commit `f1fbac9e9` | verified |
| O7-no-shim | S8 (#1124 readiness, IR6) | the decision-profile donation seam is born in pi-core, never added first to the pi package | P8 | P8 | execute-phase | a grep for `getDecisionProfiles` inside `packages/pi-agentic-workflow/src` counts 0 matches | E-line with the grep receipt | verified |
| O8-rendered-fact | S5 (rendered-facts@1 — machine authoritative) | any surface rendering the companion-package count re-derives it | P9 | P9 | execute-phase | the rendered-facts@1 row added and its re-derivation passes in the root suite | E-line; the row added to the `rendered-facts@1` block | verified |
| O9-O6-annotation-order | Issue #1109 owner annotation (2026-12-23) | #1109 lands before #1124; the seam this unit feeds is provider-neutral | P8 | P8 | execute-phase | the seam's validate path refuses loudly (a TypeError subclass or a typed refusal receipt), mirroring `config/presets.ts`'s donation validators | E-line naming the refusal path; no vendor fact appears in pi-core | verified |
