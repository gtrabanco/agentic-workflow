---
"@gtrabanco/pi-core": minor
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-qdiv0-agentic-workflow": minor
---

feat(1138): the decision-profile donation gets its consumer — a fail-closed, shadow-first materialization analog of the embed pair

A donation registered through `registerDecisionProfile` (#1109's seam) now
reaches `signal run`'s provider resolution when the operator has no
`decisions.provider` block and the donated profile's credential is present.

- **`@gtrabanco/pi-core`** — `config/decision-materialization.ts` ships the
  declared env trio (`AGENTIC_WORKFLOW_SIGNAL_BASE_URL`, `…_MODEL`,
  `…_API_KEY`) and the `planDecisionDefaultOn` / `applyDecisionDefaultOn`
  pair: the embed analog's withhold ladder (`explicit-provider-block` via the
  unified `decisions.provider`, `operator-environment` against a foreign trio,
  `no-credential`), and the withdrawal of a trio this resolver wrote before the
  next decision. Exported at the `./config/decision-materialization` subpath and
  re-exported by the config barrel. Provider-neutral: pi-core still names no
  vendor.
- **`@gtrabanco/agentic-workflow`** — `resolveDecisionProvider(section, env)`
  falls back to the declared env trio when the resolved section declares no
  provider; the trio must be present, non-empty and pass the same provider
  formula — fail-closed on any missing or malformed value, and never above an
  operator-configured entry. Consumer switches keep their `off`/`shadow`
  defaults; the donation path never flips one `on`.
- **`@gtrabanco/pi-qdiv0-agentic-workflow`** — the companion applies its Clef 2
  donation to the process env surface right after registration, exports the
  trio when `QDIV0_API_KEY` is set (absent or empty withholds, nothing written),
  and reports the one detail line per process.
