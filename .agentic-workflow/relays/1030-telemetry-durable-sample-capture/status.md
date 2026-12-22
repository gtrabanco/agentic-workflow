# Baton — 1030-telemetry-durable-sample-capture

State: Complete
Legs: 4 → 4
Phase: done
Location: branch `feat/1030-telemetry-durable-sample-capture` @ a0c74282a (merge of
  origin/main, cleared the pre-existing corpus-delta failure)
Progress: P1 complete — composition on every route, C2 lifecycle tail on the JSONL
  line (D4/D5). P2 complete — the reconstructor reads the transcript's real fields
  (`pi-workflows:tool-timing` → `tool_ms` + `tools_by_name`, window, executed
  `mcp__` names → `mcps`, abort classes, separated `stall_ms`; D6/D7). P3 complete
  — the pre-commit capture net (hook body, carrier staging, `telemetry hook-install`
  route, narrow `.gitignore` exception; D8/D9). P4 complete — the O4 gap closed at
  the live side (the wiring writes the `pi-workflows:tool-timing` entry and the
  `tools_by_name` tail breakdown; D10), AC1–AC10 swept (E25), AC4 cross-check run
  (E24). Coherence review done (E27): two doc-accuracy fixes (`f5ecf4858`), no
  blocker. Close-out ladder complete: branch pushed, PR #1114 opened
  (`Closes #1030`), `review-receipt emit` → receipt current at a0c74282a.
Evidence: unit doc `docs/features/1030-telemetry-durable-sample-capture/SPEC.md`
  `## Log` E5–E27, decisions D4–D10 — never copied here.
Checks: `bun scripts/local-gate.ts --jobs 4 --no-bail` → PASS — 21 steps at
  a0c74282a after merging origin/main (the pre-existing
  `tests/corpus-delta-check.test.ts` failure carried in from the base cleared by
  the merge — `ef0b93d1a` compacted the base pin); pre-push gate PASS — 20 steps.
Review: receipt current at a0c74282ad17035d6cfd60355b1d3788aa3478cf · pr https://github.com/gtrabanco/agentic-workflow/pull/1114
Blockers: none
