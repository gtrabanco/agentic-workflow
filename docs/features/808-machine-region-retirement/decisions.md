# decisions.md — unit 808-machine-region-retirement

## Stage 3 — ask

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
none — no questions: every claim was settled by provenance or research (sources.md INV-001…009, CLAIM-001…007; research.md RQ-001…RQ-006), the design seconds were recorded as tier-0 decisions below, and the only owner-facing moment the lane owes is the execution hand-off's relay seam ask (relay: bootstrap-needed)
```

## Decisions

```text
D1 | 2026-12-04 | decision | — | repository (INV-005: the classical sweep shape is a crate module dispatched from the runner CLI; the roadmap row's own slug is `machine-region-retirement`) | sources.md | the report ships as a crate module + one runner CLI service named `machine-region-retirement` (same shape as `restatement-sweep`: no subcommand nesting, block on stdout, feedback on stderr), published with its help-registry and README registration | a scripts/ utility (splits a product surface from the closed CLI registry and loses help parity); a nested `ceremony …` member (a second command family's burden with no extra value here) | unit-only
D2 | 2026-12-04 | decision | — | repository (INV-003/CLAIM-005: the drift gate resolves exactly the `schema-export:`/`const:` recompute sources from committed schema source) | sources.md | the predicate's scope: any machine-region row whose recompute source is a published schema export — normative rows via the `grammar` cell (`schema-export:<NAME>`), rendered-facts rows via the `machine` cell (`const:<NAME>`/`schema-export:`); every other row (`count:`, `package:`, block/fenced/table/frontmatter grammars) classifies `not-eligible` with the typed reason `no-schema-export-source` | extending eligibility to derived publishers (`count:`, `package:`) in this unit — they have no vocabulary semantics to count consumers of, and inventing one would guess (ask-dont-infer@1) | unit-only
D3 | 2026-12-04 | decision | — | repository (INV-002: the issue names three consumer classes; AI-001 says a consumer imports it, a re-export keeps it alive) | sources.md | live-consumer roots (closed set): `packages/agentic-workflow-schema/src`, `packages/agentic-workflow/src` + `/test`, `packages/pi-agentic-workflow/src` + `/test`, `scripts/`, `skills/`; the guide itself and `docs/` tutorial prose are never consumers — a declaration counts nothing, and `node_modules`/`dist`/gitignored state is excluded | counting `docs/` tutorial prose as consumers (the guide would keep rows alive by restating them — the exact anomaly the unit exists to find); counting the row's own declaration surface as its consumer | unit-only
D4 | 2026-12-04 | decision | — | repository (INV-006/INV-007: the charter's objectives layer answers the alignment question the absent slot would have asked) | sources.md + `AGENTS.md` § Project charter | objective alignment recorded so it never re-asks at the phases: the unit advances the charter's "keeps the docs in order" work — the machine region lives in `AGENTS.md`, and a zero-consumer exit is docs-ordering at machine precision; the slot-read (`Active objective: slot absent`) is recorded, not silent | asking the owner an alignment question the charter's own text answers (tier-0 settlement is the tier order, and the absent slot key is a read degradation, not a gap in the objective) | unit-only
D5 | 2026-12-04 | decision | — | repository (CLAIM-004: AI-001's token-change row — schema const + consumer use + grammar block when surfaced, one PR) | sources.md | the report's verdict + rejected-reason tokens publish as schema exports (`packages/agentic-workflow-schema/src/machine-region-retirement.ts`: `MACHINE_REGION_VERDICTS`, `MACHINE_REGION_REASONS`) bound into `AGENTS.md`'s `normative-surfaces@1` with `must-name: yes` in the same PR as the consuming module | keeping the codes internal to the crate (a driver consuming the report would import prose, against AI-001); reusing existing vocabularies for a different meaning (closed set, one home) | unit-only
D6 | 2026-12-04 | decision | Q-relay-seam | human-owner (ask da927511, 2026-12-04 — the Relay seam question `relay: bootstrap-needed` mandates) | this file + the ask's answer message | the owner chose **relay legs**: the execution phases run as pi-web Relay legs from the packet `.pi-web/relays/808-machine-region-retirement/` (State set `Active` at bootstrap), one phase per leg (legs 1–6 = P1–P6), then the fresh-context coherence-review leg (leg 7) performs the review verdict | inline per-phase hand-off (discarded: the owner's explicit seam answer on the two-answer question) | unit-only
```

```text
residual-promise@1
surface | consumer | date | owner
packages/agentic-workflow/src/machine-region-retirement/index.mjs | row:808 | 2026-12-04 | triage (the roadmap row is the report's standing consumer)
packages/agentic-workflow-schema/src/machine-region-retirement.ts | scripts/vocabulary-parity.test.mjs + scripts/normative-drift.test.mjs | 2026-12-04 | plan (binding task P4)
packages/agentic-workflow/test/machine-region-retirement.test.mjs | unit:808-machine-region-retirement | 2026-12-04 | plan (the suite binds its own module)
```

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | packages/agentic-workflow-schema/test/machine-region-retirement.test.mjs | P1 | 2026-12-04 | execute-phase | the suite for the phase's own published vocabulary: it pins the verdict, reason, consumer-class and refusal sets P1 creates, and the schema package's `bun run test` validator is the phase's evidence
justification | packages/agentic-workflow/test/machine-region-retirement.test.mjs | P2/P3 | 2026-12-04 | execute-phase | the report's own suite: it pins the eligibility predicate's fail-closed directions, the no-write property and the CLI's exit contract, and it is the validator both phases name
```

## Assumptions

| id | date | assumption | correctable |
|---|---|---|---|
| A1 | 2026-12-04 | the report takes `--root <dir>` (default: the repository the command finds from its workspace, mirroring the other read-only sensors) and no other flags this unit — `--json`, per-class filters and friends stay unclaimed until a consumer asks | yes — a flag, not a contract |

## Reviewer brief

| Asked | Resolution |
|---|---|
| none — no questions: every claim was settled by provenance or research | — |
