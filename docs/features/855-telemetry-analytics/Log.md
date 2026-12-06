# Log.md — unit 855-telemetry-analytics

## Stage 0 — captured

```text
memory-probe@1
verdict: degraded
checks: http-health ok · mcp-runner ok · binary-version ok · sync-staleness ok · session-ambiguity failed:doctor-error (1 ambiguous_active_runtime_sessions finding, 20 sync_target_closed_space) · instance-id ok
missing: engram 3.7.2 answered every read/write surface probed; the ambiguity finding is a host-side session bookkeeping defect, not a memory-store outage
```

Degraded is the unit's recorded probe verdict (read once, at lane start); saves proceed under `unit/855-telemetry-analytics/doc` when the topic work lands.

## Stage 1 — unit save (2026-12-06)

`mem_save` → topic `unit/855-telemetry-analytics/doc`. The first save returned id 5922, which `mem_get_observation(5922)` then could not read and `mem_search` never surfaced — a phantom id; a retry returned the real id **2900** (scope project, project agentic-workflow), now the lane's current memory id. The runner capture is its `memory` probe (read-only — `memory save` is refused outright: `EDIT REFUSAL — memory requires the probe operation`), so runner capture is not the save route; the Pi-native `mem_save` above is, and its verification-cost expectation is recorded honestly here rather than as a receipt: no runner verification exists for saves today.

## Stage 2 — phase-transition saves

(appended at each execution-phase boundary)

## Stage 3 — close save

(written once the close-out ladder runs)
