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

`mem_save` → topic `unit/855-telemetry-analytics/doc` → id 5922 (scope project, project agentic-workflow). The runner capture is its `memory` probe (read-only — the `save` attempt is refused outright: `EDIT REFUSAL — memory requires the probe operation`), so the runner drill for a **save** is not a harness the runner exposes and cannot be recorded as discovered vs. missing here; the save itself hires Pi-native `mem_save` (one-shot id 5922 above), and its verification lands once verification is backed (RECALL.md; G1 expected its exit 0).

## Stage 2 — phase-transition saves

(appended at each execution-phase boundary)

## Stage 3 — close save

(written once the close-out ladder runs)
