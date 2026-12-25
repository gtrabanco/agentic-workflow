# decisions.md — 1109-pi-core-extract

Decisions and questions for unit 1109-pi-core-extract. Append-only for
open-questions rows; each closed row gains its resolution below.

```text
residual-promise@1
surface | consumer | date | owner
docs/workflow/HOSTS.md | pi-core capabilities@1 consumers (hosts) + the architectural-boundaries review audit | 2026-12-25 | 1109-pi-core-extract
```

## Questions pane

none — no questions: every design-tier question was settled by provenance or
research (D1–D5 above); the only open item is the execution-route ask (Relay
legs vs inline hand-offs), which is the lane's hand-off question below, not a
design gap.

## Decided (provenance — no owner answer needed)

**D1 — `signals/` re-homes as re-export leaves, not a physical move.**
Authority: repository provenance (the tiers' lowest settle). The annotation
sanctions both routes; the lower-cost one wins on evidence:
- `rg -ln signalone packages/agentic-workflow/src` →
  `packages/agentic-workflow/src/signalone/index.ts`,
  `packages/agentic-workflow/src/runner/runner-commands.ts`: the SystemOne
  client lives **in the crate** (`signalone/index.ts`) and the crate's runner
  `signal` subcommand needs it. A physical move into pi-core would invert the
  dependency graph (pi-core would have to depend on its host-crate sibling for
  a client the crate's own subcommand needs) or duplicate it (IR6 violation).
- The donation seams (`config/presets.ts`, `embed-profile.ts`, the validation
  paths) are pi-package code and **do** move to pi-core; the crate's
  SystemOne client stays; pi-core re-exports nothing from the crate beyond
  what the moved seam modules already import.
Annotation receipt: issue #1109 comment, 2026-12-23 ("moved or re-exported from
the crate with its discipline test" — both sanctioned).

**D1a — the SystemOne discipline test re-homes to pi-core's suite set** only if
it imports pi-package modules (it does not today: it lives beside
`packages/agentic-workflow/src/signalone/` per the repo's tests-beside-code
rule); the re-export decision keeps the existing suite where it is and the
pi-core boundary suite gains the no-vendor-facts assertion for the seams.

**D2 — the pi package's public surface is its `pi` manifest key + `files` +
the config-extension contract (`agentic-workflow.config.json`); all unchanged.**
Authority: repository provenance — `packages/pi-agentic-workflow/package.json`
lines 23–35 (`"pi": { extensions, skills, prompts }`, `files: [dist, skills,
prompts, …]`), `agentic-workflow.config.json.contract: config-extension@1`.
AC2's "unchanged" is measured as: those manifest bytes carry no diff.

**D3 — pi-core's re-export leaves in the pi package are the moved modules**
(`config/`, `conductor/`, `guards/`, `routing/`, `stateflow/`,
`session-telemetry.ts`, `log-session-invocation.ts`, `workflow-tool specs`,
`hooks/`, root telemetry files, `auto-log-session`, `runner-bin`,
`ledger-commit`, `settings/{store,view,jsonc-write,console}` per the impact
analysis), each re-exporting pi-core's modules; the *picker* (`pi-tui`) and 3
extension files stay host-side.

**D4 — the decision-profile donation seam is born in pi-core**
(authority: the owner's annotation on #1109 — "is born **in pi-core**, not added
to pi-agentic-workflow and migrated later (IR6: no shim)"). Its shape mirrors
the embed/rerank donation validators in `config/presets.ts`.

**D5 — capabilities interplay with the crate's risk classifier.** The
`capabilities@1` host-requirement manifest (this unit, S3) and the crate's
`capability-analysis@1` (risk-tier signals, issue #384) are different machines:
the manifest declares what a host must provide; the classifier decides a
diff's tier. The manifest never folds into the classifier's vocabulary; the
`normative-drift.test.ts` row added in P6 declares the manifest's own machine
column, and HOSTS.md is the single owner of the per-capability matrix (S5).
