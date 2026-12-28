# pre-spec — 1124-qdiv0-preset-package

```text
pre-spec@1
id: 2026-12-27-1124-qdiv0-preset-package
request: "Add a second optional companion preset package — `@gtrabanco/pi-qdiv0-agentic-workflow` (mirror of `@gtrabanco/pi-nan-agentic-workflow` from #388, for the QDivZero provider) — and **namespace every companion profile by provider** (`nan:*`, `qdiv0:*`) in both packages plus the provider-preset seam, so both companions can be installed at once without profile-name collisions and each provider's posture is selectable independently."
shape: feature
elicitor: glm
implementer: glm
same-family: one session, one model family available in this environment — the lane runs elicitation and execution with the same family; cross-family review is owed at the review step per the lane's composition rule
questions: none — every applicable bank row is answered by the request's own body (owner-authored) or by the tree; the both-installed fallback semantics the issue defers ("Decide and pin in the unit") is design-tier and enters the design step's gap interview, not a pre-spec question
```

## Checklist (pre-spec-row@1 — one row per applicable bank row)

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | A user running the workflow with one or both companion presets installed: each provider's posture resolves to a distinct, namespaced chain entry (`nan:balanced` vs `qdiv0:balanced`), selectable independently via `presetProfile`; a qdiv0 user without a preset selection gets the credit-surviving cut, and the decision donation stays shadow until configured | request | — |
| non-goals | No `quality` posture for qdiv0 (premium rungs are pool-killers); no embed/rerank donation; no premium (≥220 cr/Mtok) model in any shipped rung; the main package stays provider-neutral; #959 is not a dependency | request | — |
| observation | Both-installed suite (mirror of `test/registration.test.ts`) resolves `presetProfile: ["nan:balanced", "qdiv0:no-credits-continue-working"]` to exactly those two postures; schema accepts only the declared grammar; root suites + both companion suites + crate typecheck, plus the rendered-facts package counter | request | — |
| lane-collision | none — the only other active lane is fix/1136-model-discipline, whose diff touches only the runner crate, skills and tests; zero overlap with this unit's paths | repository | rg -n "1136" .worktrees/../../.worktrees/fix-1136-model-discipline 2>/dev/null && git -C ../../.worktrees/fix-1136-model-discipline diff --name-only main...HEAD |
| reversibility | reversible — one branch's diff; the breaking profile rename lands in one release train with its migration note (IR6: no shims) | repository | docs/workflow/MIGRATION.md:1 |

## Design-tier items routed to the design step (not pre-spec questions)

1. **Both-installed semantics for a selection naming only one provider** — issue: "today's seam would still append the other preset's default entry — deliberate fallback or suppress? Decide and pin in the unit" (design step's gap interview).
2. **Colon (owner ask) vs dot separator** — schema-grammar change; the issue already reasons colon is the ask and dots are the fallback; design step re-derives against the schema seam and asks only if the colon form is refused by evidence.
3. **Package-name confirmation at triage** — the tree answers it: the owner opened this worktree as `feat-1124-qdiv0-preset-package`, and the 2026-12-27 owner decision (Engram, "pi-core goes internal-only: embed at build into pi-aw/pi-nan/pi-qdiv0") names `pi-qdiv0`. Recorded as repository evidence; re-confirmed in the design ask batch (cheap to include).
