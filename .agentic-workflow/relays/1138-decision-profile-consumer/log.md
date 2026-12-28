# Relay log — 1138-decision-profile-consumer

## Bootstrap (2026-12-28, conductor session — feat/1138-decision-profile-seam)

- Pre-spec `docs/pre-spec/2026-12-28-1138-decision-profile-consumer.md` (questions: none — the issue was a design-ready brief).
- Unit doc + fused design+plan at `0aa06073e`: S1–S6 verbatim from issue #1138, AC1–AC7 frozen (`ac-hash: 2281345e…`), P1–P4 with validators, planning ledgers PE-001…006 + O1…O7 (O5 n/a-evidenced — registration refusal is unit 1109's shipped surface).
- Design decisions D1–D8 (env-channel transport + `AGENTIC_WORKFLOW_SIGNAL_*` vocabulary, pi-core planner reads the unified `decisions` section, qdiv0-only apply site, no new degradation cause, one detail line per process, planner module `decision-materialization.ts`).
- Snapshots bound: spec `28978e1e20c0b277c1e3c303aebbde62d37bbb676bf6560165017611947b44eb` → plan `ae4ed24498919023e2b29d9e5203f86a5e1bca79d3a932e96b894408704c3428` (parent-bound). phase-lint PASS 4/4; unit-doc validate ok.
- Relay-seam ask answered by the owner (pi-web form 982bb31e, D9): **relay legs** — legs 1–4 run P1–P4, leg 5 the fresh-context coherence review, the final leg owns push + PR (`Closes #1138`) + the review receipt before `State: Complete`.
- transport: pi-web (owner session) — dispatch via agentic_workflow_dispatch_relay.
- Handoff: dispatch leg 1 (P1 — pi-core decision materialization, red-first).

## Leg 1 — P1 pi-core decision materialization (2026-12-28, pending dispatch)

- Not yet run — the baton seeds Phase P1; this entry records the seeded dispatch so the packet carries its legs from bootstrap.
- Expected shape (from the unit doc's P1): red-first `test/decision-materialization.test.ts`, then the planner/apply pair in `src/config/decision-materialization.ts`, env vocabulary `AGENTIC_WORKFLOW_SIGNAL_{BASE_URL,MODEL,API_KEY}`, withhold ladder explicit-provider-block / operator-environment / no-credential, withdrawal rules.
- Ran in one context: **P1, P2 and P3** (see the next entry).

## Leg 1 — P1–P3 (2026-12-28, feat/1138-decision-profile-seam)

Ran P1, P2 and P3 in one context; left P4 (verification + docs + changeset) and the review leg to the successor.

- **P1 (pi-core materialization)** — red `269484310` → green `05571e71c`. New `packages/pi-core/src/config/decision-materialization.ts` (`DECISION_DIRECT_ENV`, `DECISION_DEFAULT_ON_REASONS`, `planDecisionDefaultOn`, `applyDecisionDefaultOn`, `resetDecisionSelfExported`), the `./config/decision-materialization` subpath export and config-barrel re-export. Withhold ladder mirrors the embed analog: `explicit-provider-block` (unified `decisions.provider` via `resolveConfigDocuments`), `operator-environment` (foreign trio), `no-credential`; self-exported trios are withdrawn before the next decision. Suite `test/decision-materialization.test.ts` (11 pass); AC6 `qdiv0` byte-scan row added to `test/vendor-neutral.test.ts`. pi-core suite 441 pass, typecheck 48 files clean.
  - Path-protection rows added to `decisions.md` for `decision-materialization.ts`, the suite, `vendor-neutral.test.ts`, `config/index.ts`, `package.json` (the plan's rows named `decision-profiles.test.ts`, not the suite the P1 validator names; the `authority` cell must be `execute-phase`).
  - `planDecisionDefaultOn` reads config candidates `.json/.jsonc/.json5` through the injected `readFile` (the loader's `existsSync`-based `configFilePaths` ignored the injected reader in tests).
- **P2 (crate reader)** — red `d4cceecae` (corrected `b39fd0061`, `cb0ba54fe`) → green `83f97fbaf`. `resolveDecisionProvider(section, env = process.env)` gains the `AGENTIC_WORKFLOW_SIGNAL_*` env fallback behind operator config — fail-closed on any missing/empty/malformed value, same formula (`validateDecisionProviderEntry`); `index.ts` passes the run's env. AC1 kept the exact `no provider configured` reason (a "which source" suffix was tried and reverted — AC1 pins the string). Dead `source` field dropped at `87a04c54c` (IR6). Suite 48 pass; crate suite 4034 pass, typecheck 452 files clean.
- **P3 (qdiv0 apply site)** — red `189c198d8` → green `588ec8781`. `applyQdiv0DecisionDefault()` in `extension.ts` right after `registerQdiv0DecisionProfile()` (env trio export, once-per-process detail line via a `reported` set + stderr; `getAgentDir()` from the pi host); README documents the donation's env-channel reach. Suite 11 pass; package suite 77 pass, typecheck 5 files clean.
- Decisions: no new degradation cause (AC1's reason string unchanged); the `resolution.source` field was not surfaced anywhere, so it was deleted rather than left dead.
- Evidence: SPEC `## Log` E5–E14; obligations O1/O2/O3/O4/O6/O7 `verified`, O5 `n/a`. `runner phase-lint` PASS (fingerprint unchanged), `runner unit-doc … validate` ok, `runner test-obligation-tags` PASS, `bun scripts/red-first.ts` PASS, `bun scripts/structural-sibling-pins.ts` exit 0, `bun packages/pi-core/scripts/capabilities.ts --check` no drift.
- Handoff: leg 2 → **P4 — verification** (AC1–AC7 as one pass, docs currency, `.changeset/*.md`, path-protection receipt), then leg 3 the fresh-context coherence review, then the final ladder (push + PR `Closes #1138` + receipt) before `State: Complete`.
