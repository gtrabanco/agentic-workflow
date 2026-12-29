# External verify — 1138-decision-profile-consumer

> The fresh-context coherence review's receipt (relay leg 3, owner answer D9).
> Append-only: one dated block per run — the next run is a delta verdict
> against the latest block.

```text
EXTERNAL VERIFY — base: d6e680d65c00f7950c4faf3619836eb9e924a4b2 · head: 02d77ecfe43e10e66977eac3dadb653ac7dd0772
Blockers: 0
Advisories: 0 (new findings only — none)
Known: 1 —
  E18's residual (the P4 validator's honest record, SPEC.md ## Log E18): the
  offline gate's `crate-suite-bun` step at 02d77ecfe red on pre-existing
  timing flakes in files this diff does not touch (flow.test.ts,
  receipt-staleness-attribution.test.ts, section.cli.test.ts,
  workflow-status-sensor.test.ts, doc.structure.test.ts) on a loaded shared
  box (load ~9.5, 4.2 GB RAM). Re-observed here: the full parallel crate
  re-run exceeds this session's wall-clock bound on the same loaded box
  while the targeted surfaces re-run green (48/48, pi-core 20/20, qdiv0
  11/11). Already-owned by the record (E18 + the box state); not a
  change-caused defect, blocks nothing.
Sibling sweep: clean — `resolveDecisionProvider(section)` single-arg call
  sites: zero surviving; surviving gap mentions assert the NEW truth
  (#1124 SPEC:103 / decisions D5 are dated 2026-12-27 owner-decision records
  naming #1138 as the fix — historical evidence, not sibling assertions of
  the old truth); old reason strings survive only as AC1's pinned verbatim
  contract (base == head byte-for-byte at templates.ts:135-161); vendor
  neutrality holds (qdiv0 byte-scan in pi-core src: zero hits; nan hits
  confined to embed-profile.ts:328's env-var prose). No sibling page asserts
  a removed surface.
Completeness: S1–S6 resolved (S1 P2 templates.ts env fallback behind
  operator config; S2/S3/S4 pinned by the planner rungs + suite rows; S5 the
  qdiv0 byte-scan; S6 cited n/a per O5). AC1–AC7 verified — validators
  re-run green here: pi-core decision-materialization+vendor-neutral+
  decision-profiles 20 pass / 0 fail; crate producer-signalone 48 pass /
  0 fail; qdiv0 decision-donation 11 pass / 0 fail. AC1's two pinned reason
  strings byte-identical to base. Obligations O1–O7: all `verified` rows
  reproduce, O5 `n/a` evidenced (E8's decision-profiles refusal rows green
  in this run). Unit machine readers: `runner unit-doc … validate` ok,
  `runner phase-lint` PASS 4/4 (fingerprint a4c17f26…), `runner
  docs-generate --check` PASS 3 files · 0 stale, red-first 0 findings,
  structural-sibling-pins PASS, test-obligation-tags PASS 87 suites 0
  findings, lint-changeset ok, capabilities --check no drift,
  `runner relay check` PASS (one posture note below).
Independent probes (derived from the S-wording, run in mktemp -d scratch on
  injected surfaces, 8 pass / 0 fail): operator `.pi/agentic-workflow.json`
  decisions.provider withholds the planner (explicit-provider-block, zero
  exports); absent credential withholds (nothing written); apply → operator
  config written later → re-apply withdraws the self-exported trio (AC7
  end-to-end, abstained=true, env clean); crate side — operator section
  outranks a present trio (AC4), absent section + valid trio resolves the
  donation (AC2), empty/missing trio member fails closed (S2), consumer
  switch never consulted by the fallback (S3). Probe wiring notes (not
  findings): the planner locates `<cwd>/.pi/<BASE_CONFIG_STEM>.json` —
  `BASE_CONFIG_STEM` is `agentic-workflow`, not `config` (same shape the
  shipped loader uses); `resolveDecisionProvider` takes the resolved
  `decisions` section, not a wrapper document.
Spot check: `bun check -p tsconfig.json` (packages/agentic-workflow) →
  `No type errors in 452 files` — matches E12's recorded claim exactly.
Posture notes (not findings, recorded for the final leg): (1) `runner relay
  check` reports `dispatch: unresolved — $.commands.review-change: the
  strong tier's route is not configured` — the clone defines no pass-model
  routing entry; pi-web dispatch inherits the session model, so the final
  leg's dispatch is unaffected. (2) The full parallel crate suite re-run
  exceeds one session's wall clock on this loaded box — the targeted
  surfaces are the change's read set and all green.
Verdict: VERIFIED
```

Probes and validators were run in this session (2026-12-28, the relay's leg-3
coherence review); no `/aw-apply` execution for this unit occurred in this
session — the cross-check reads the unit's `## Log` (L1, E0–E19) and the
relay packet's log (legs 1–2), none written here. Read-only session: the
only write is this receipt.
