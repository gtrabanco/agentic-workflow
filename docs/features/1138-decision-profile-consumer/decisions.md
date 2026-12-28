# decisions — 1138-decision-profile-consumer

Append-only open-questions ledger. The `open-questions@1` block is unfenced
(the reader skips fenced examples — the block must be raw pipe rows).

open-questions@1
id | date | type | question | blocks | search-receipt | options | route
D8 | 2026-12-28 | decision | Q1 (relay-seam ask 982bb31e, pi-web form) — how should the execution phases run: relay legs or inline hand-offs? | the triage's `relay-seam: ask` stops the lane for this answer; on relay the packet bootstraps and leg 1 dispatches | triage block (`relay: bootstrap-needed`, `relay-seam: ask`); #1124 precedent (its decisions.md D4 chose relay legs too) | relay legs — packet at .agentic-workflow/relays/1138-decision-profile-consumer, legs = 4 phases + coherence review, final leg owns push+PR+receipt \| inline — this session hands off one phase per turn \| Decide for me | unit-lane
D9 | 2026-12-28 | decision | Q1 | human-owner | pi-web ask form 982bb31e (2026-12-28), transcribed here | relay legs — packet at .agentic-workflow/relays/1138-decision-profile-consumer; legs 1–4 run P1–P4, leg 5 is the fresh-context coherence review, the final leg owns push + PR (`Closes #1138`) + the review receipt before `State: Complete` | inline hand-offs discarded for this unit (the owner chose the #1124 precedent) | project

open-questions@1 (decision rows)
id | date | type | question | blocks | search-receipt | options | route
D1 | 2026-12-28 | decision | (design, no-question) Transport for the donation end→runner: the embed analog's env channel (INV-006/007: `signal run` runs in the runner process; the companion's registry is populated in the Pi host; the embed analog ships the operator-facing values via env) | any crate-side consumer of the donation | sources.md INV-006, INV-007 (the transport precedent read at packages/pi-core/src/config/embed-profile.ts:517-641 + packages/agentic-workflow/src/doc/embeddings.ts:164-168) | env channel (recommended — the embed analog's proven transport, no registry crossing, operator-readable) \| registry read inside the runner process (impossible — the registry is populated in the Pi host, INV-006; would need a new IPC surface, a new unit's cost) \| resolved-layer donation merge inside `createConfigApi` (same process hole as registry read) | design
D2 | 2026-12-28 | decision | (design, no-question) The env channel's naming: donative names ship as a new documented public vocabulary (`DECISION_ENVELOPE_ENV` family, `AGENTIC_WORKFLOW_SIGNAL_*`), declared once in pi-core, reused by the crate reader — the donation's data follows it (mirrors embed's `EMBED_DIRECT_ENV`/`DIRECT_ENV` pair in one repository-wide declared home) | the crate reader + the companions' planner must agree on the names; wrong names = a public API that cannot move | sources.md INV-007; embed's names pre-exist as package READMEs; the decision family has no names today (rg receipt in sources.md/CLAIM-001a) | `AGENTIC_WORKFLOW_SIGNAL_*` family (recommended: read nearest to the consumer side, mirrors the `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` embedding family with the signal side named once) \| `AGENTIC_WORKFLOW_DECISION_PROVIDER_*` (names the seam's product line instead of the consumer) | design
D3 | 2026-12-28 | decision | (design, decide-for-me) Operator-config precedence check location: pi-core planner reads the unified config's `decisions` section via pi-core's own `loadConfig`-shaped read (pi-core reads `BASE_CONFIG_SECTIONS` today, INV-009) — reusing the crate's config surface is the plan's third option, but pi-core already imports what it needs (INV-010), so no runtime dep direction change is needed | the precedence S4 encodes: operator config wins | sources.md INV-009, INV-010 | pi-core planner reads via pi-core's loadConfig-with-decisions (recommended: one module, no dir-file dance; pi-core already reads BASE_CONFIG_SECTIONS) \| crate-side check only (would put the operator-config check in the runner process and drop the embed analog's "withdraw before decision" semantics for the trio) | design
D4 | 2026-12-28 | decision | (plan, decide-for-me) Apply-site shape: one apply fn per companion mirroring the embed analog's module-top call after `register()` — the qdiv0 call site sits after `registerQdiv0DecisionProfile()`; the nan companion's apply call site is its module top too — this unit does NOT add a nan decision donation (no nan decision product line today), only the seam's shared planner/apply surface is usable by any donation | the companions' call sites; wrong step = a donation that never reaches the runtime | sources.md INV-011; #1124 S4 (qdiv0's donation is the sole donor today), issue #1138 § Dependencies ("#1124's other work is independent and continues") | qdiv0-only apply site (recommended — the sole registered donation; nan stays without a decision donation) \| both-companion apply sites (would add a nan decision donation without product ask — a scope grow, forbidden) | unit-lane
D5 | 2026-12-28 | decision | (plan, decide-for-me) The runner-side reader's behavior when BOTH operator config and a donation are absent: identical to today — `configured:false` + the UNCONFIGURED degradation with its reason; no new degradation cause is coined when no new cause is needed (the donation's absence is not a different product answer) | the signal read's fail-closed path | sources.md INV-003, INV-005 | keep UNCONFIGURED default (recommended; detail line explains which source answered) \| coin a new degradation cause (a new public cause for the same no-provider answer, vetoed by IR6: a rewrite of the same state) | unit-lane
D6 | 2026-12-28 | decision | (design, no-question) The donation's consumer-facing surface is the signal's `provenance` (`endpoint`, `model`) + the audit row: no new user-facing copy language beyond the once-per-process report line the planner's detail carries (mirrors embed's `detail` line, said once per process) | the operator-facing report | sources.md INV-012; embed detail line precedent (`packages/pi-core/src/config/embed-profile.ts:565-567` — mirror in decision's planner) | detail-line only (recommended: the operator hears what resolved and why, once per process, mirroring nan's embed line) \| full settings-console rows (a separate future surface — ## Future) | design
D7 | 2026-12-28 | decision | (plan, decide-for-me) Planner module home: a new `packages/pi-core/src/config/decision-materialization.ts` mirroring `embed-profile.ts`'s module granularity, re-exported by the config barrel; the crate reader imports only the env names | the planner/apply pair's home; wrong home = a second import surface or a vendor leak | sources.md INV-010 (pi-core's import precedent); #1124's 1124/S8 charter (the seam born in pi-core) | decision-materialization.ts (recommended — one module, mirrors embed-profile.ts's shape) \| extend decision-profiles.ts (mixes registration with materialization, grows the already-shipped surface's contract) | unit-lane

decision-scope@1 (assumptions)

## Assumptions

- assumed 2026-12-28 — Donative names are the `AGENTIC_WORKFLOW_SIGNAL_*` family: `AGENTIC_WORKFLOW_SIGNAL_BASE_URL`, `AGENTIC_WORKFLOW_SIGNAL_MODEL`, `AGENTIC_WORKFLOW_SIGNAL_API_KEY` (D2's recommended option; correctable by the owner).
- assumed 2026-12-28 — The planner's operator-config read uses pi-core's existing `loadConfig`-shaped surface (pi-core already reads BASE_CONFIG_SECTIONS incl. `decisions`; INV-009) — the planner injects `agentDir`/`cwd`/`readFile`, never imports a host.
- assumed 2026-12-28 — The donation data stays in the companion; the seam's vocabulary stays provider-neutral; a byte-scan for `qdiv0` in pi-core's src is added to pin S5 (the vendor-neutral suite's current byte scan judges `nan` only).

## Path-protection records

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | packages/pi-core/src/config/decision-profiles.ts | P1 | 2026-12-28 | execute-phase | the env-vocabulary home + the donors' registry (the unit's declared scope; the seam is the surface S2/S5 own)
justification | packages/pi-core/test/decision-materialization.test.ts | P1 | 2026-12-28 | execute-phase | the red-first suite for the P1 planner/apply pair (env vocabulary, withhold ladder, withdrawal — IR4; the P1 validator names this file)
justification | packages/pi-core/src/config/decision-materialization.ts | P1 | 2026-12-28 | execute-phase | the planner/apply pair home (D7; mirrors embed-profile.ts's module granularity)
justification | packages/pi-core/test/vendor-neutral.test.ts | P1 | 2026-12-28 | execute-phase | AC6 S5 gate: the qdiv0 byte-scan row beside the nan scan (the seam names no vendor)
justification | packages/pi-core/src/config/index.ts | P1 | 2026-12-28 | execute-phase | the config barrel re-exports the planner module (D7)
justification | packages/pi-core/package.json | P1 | 2026-12-28 | execute-phase | the config/decision-materialization subpath export the suite imports (D7)
justification | packages/pi-core/test/decision-profiles.test.ts | P1 | 2026-12-28 | execute-phase | the red-first suite: env-channel names, planner rules, precedence (IR4)
justification | packages/agentic-workflow/src/signalone/templates.ts | P2 | 2026-12-28 | execute-phase | the crate reader's env fallback for the resolved read (CLAIM-002)
justification | packages/agentic-workflow/test/producer-signalone.test.ts | P2 | 2026-12-28 | execute-phase | the red-first crate suite: operator-config-wins + donation-resolves integration (IR4)
justification | packages/pi-qdiv0-agentic-workflow/src/extension.ts | P2 | 2026-12-28 | execute-phase | the qdiv0 apply call site (after registerQdiv0DecisionProfile) + qdiv0 README
justification | packages/pi-qdiv0-agentic-workflow/test/decision-donation.test.ts | P2 | 2026-12-28 | execute-phase | the apply-integration suite additions (the donation reaches the env trio when credential present)
```

## Residual promise

```text
residual-promise@1
surface | consumer | date | owner
packages/pi-core/src/config/decision-profiles.ts (env-vocabulary + planner/apply exports) | unit:1138-decision-profile-consumer | 2026-12-28 | unit-lane (this unit's own P1/P2)
decisions env vocabulary (`AGENTIC_WORKFLOW_SIGNAL_*`) | signalone `resolveDecisionProvider` fallback read (P2) | 2026-12-28 | unit-lane
```
