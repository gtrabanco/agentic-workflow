# pre-spec — fix 1129 telemetry session-row pingpong

```text
pre-spec@1
request | "fix(telemetry): session-row ping-pong between live sink and reconstructor storms the ledger with commits and starves session-close — with two concurrent pi sessions committing in sibling worktrees, a session-close close in either completes; one stable ledger row per session; the write path coalesces bursts."
shape | fix
elicitor | glm (z.ai — GLM 5.3 Flash)
implementer | glm (z.ai — GLM 5.3 Flash)
same-family | single-model session: this operator session runs one model family; the degradation is declared rather than hidden
questions | none — the issue names the reproducer, the expected behaviour, the regression scope and the acceptance criteria; every checklist row is answered by the request, the tree, or evidence gathered in the lane's design pass
```

## Checklist

```text
pre-spec-row@1
field | value | provenance | receipt
reproducer | a single `telemetry reconstruct write` against a ledger carrying the session's row replaces it when the transcript grew; the pre-commit hook runs the reconstructor inside every commit and stages the carriers; `session-close close` composes hook + sweep into one commit per attempt | repository | verified during the design pass: growing a session's transcript between runs rewrote the same row (tokens 100→4100, one row before/after); the hook body (hook-install.ts:101-175) reconstructs per commit; session-close/index.ts:398-405 commits via mustGit with no hook-skip env while machine-ledger's own git() sets skip (index.ts:356) — `fix-1129` fixture, /tmp replay discarded
expected-behaviour | one stable row per session per settle; alternative provenance for the same session settles to the fresher row with provenance deciding; session-close completes under concurrent telemetry commits; gates verbatim | request | issue #1129 acceptance criteria, quoted verbatim into SPEC `## Specs`
blast-radius | every writer of TIER_COST.md + .pi/.telemetry/sessions.jsonl: live sink (pi-core session-telemetry → telemetry-sinks.ts), reconstructor (reconstruct.ts write), machine-ledger commit (machine-ledger/index.ts commitMachineLedgers), the hook (hook-install.ts body), session-close (session-close/index.ts) | repository | callers found by rg: `appendLedgerSample` consumers = telemetry-sinks.ts:39-42 + reconstruct.ts mergeIntoLedger; `commitMachineLedgers` consumers = reconstruct.ts:1297, session-close/index.ts:423, ledger-commit.ts:60, local-gate prelude
lane-collision | checked — the area's other units are closed or tracked as separate issues (#946/#947/#948/#949 all done; #1030 done; 1109-pi-core-extract merged on this branch's base) | repository | docs/ROADMAP.md § Fixes rows for 630/690/727/1032 = done; no open lane names the telemetry ledger sinks
reversibility | yes — reverting the unit's own diff restores today's write path; no data migration | assumption | assumed 2026-12-26 — the fix is code-only on the crate's write path, no carrier backfill required (a stale ledger row is append-only data, corrected by the next settled emission)
```
