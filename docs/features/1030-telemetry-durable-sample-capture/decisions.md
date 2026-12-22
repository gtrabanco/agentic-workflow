# decisions — 1030-telemetry-durable-sample-capture

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
Q1 | 2026-12-22 | open-question | S2 stages the JSONL store (`.pi/.telemetry/`) into commits, but `.gitignore:38-40` ignores it by design (#504 S3 "the per-session telemetry JSONL this package appends") — which posture wins for this repo? | the hook's staging set (AC2) is undecidable both ways: staging forces a gitignore exception (`!`-pattern) and lands per-session lines in history; skipping the JSONL keeps the ignore and stages the ledger alone, weakening AC2 ("carries its own telemetry deltas") to ledger-only | .gitignore:38-40; packages/pi-agentic-workflow/src/telemetry-sinks.ts (jsonFile default for issue #504 S3); packages/agentic-workflow/src/telemetry/reconstruct.ts DEFAULT_JSONL; n/a of no prior unit deciding it (rg "#504" .gitignore) | A — ledger-only staging (keep the gitignore; the ledger is the durable per-unit history, the JSONL is a local streaming cache) \| B — stage both carriers (gitignore exception for one or both; the JSONL grows one line per settled run per session, so history weight grows) \| C — stage both, JSONL only under a configured path (opt-in via telemetry.jsonFile) \| Decide for me \| Explain the options | design
Q2 | 2026-12-22 | open-question | Execution route at the phase seam: relay legs (one fresh context per phase) or inline `/execute-phase`? This session is a pi-web session; the router prints `relay: bootstrap-needed` and no `relay.seam` is configured anywhere in this machine's pi config. | execution cannot start until the owner picks the route at the seam | .pi/settings.json (no relay key); /home/agent/.pi/agent/settings.json (no relay key); runner unit-route triage output 2026-12-22 (`relay: bootstrap-needed · relay-seam: ask`) | relay legs \| inline per-phase \| Decide for me \| Explain the options | unit-lane
```

## Decisions

*(decisions.land answers appear here as D-rows, newest last)*
