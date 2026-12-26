# Planning obligations — fix/1129-telemetry-session-row-pingpong

Shape owned by `skills/pre-execution-review/references/LEDGERS.md`. One row per
normative behaviour, compatibility invariant, affected use case, and required
failure state.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| OB-1 | issue #1129 AC4 (S4) | two successive reconstruct/live emissions never produce two successive ledger replacements | P1 | P1 | lane | telemetry-reconstruct.test.ts red-first case | red run recorded in Evidence (E6), then green on P2 (E7) | verified |
| OB-2 | issue #1129 AC2 (S2) | a reconstruct against a ledger carrying the session's row leaves it byte-identical; provenance decides ownership | P2 | P2 | lane | same suite, freshness cases green | green run names the stale-skip receipt (E7) | verified |
| OB-3 | issue #1129 AC1 (S1) | session-close close completes with the hook installed and a concurrent telemetry writer | P3 | P3+P4 | lane | session-close.test.ts close-with-hook case + P4 rehearsal receipt | P3 part green (E9: session-close hook opt-out cases 32 pass); P4 rehearsal receipt E10 (exit 0, close_window_ref_lock_failures 0, session_rows 1) | verified |
| OB-4 | issue #1129 AC3 (S3) | ledger grammar, corpus-delta pin, secret-scan gates stay green on every telemetry commit | P5 | P5 | lane | bun scripts/local-gate.ts exit 0 | G line in the unit doc Log — G1: the S3 carriers (secret-scan, corpus-delta-check, ledger grammar) PASS; the gate's one red is `journal-carrier-check`, a duplicate narrative slot the branch's own legs wrote | planned |
| OB-5 | #623 S6 / #624 contract comment ledger.ts:141-147 | live flush still replaces a *previous* reconstruction's row for the same live session (no double row) | P2 | P2 | lane | telemetry-library.test.ts one-row-per-session | suite stays green (E7) | verified |
| OB-6 | #948 D2 corpus fill | reconstructed rows' null corpus cells fill in place; live rows untouched | P2 | P2 | lane | telemetry-reconstruct.test.ts corpus-fill cases | suite stays green (E7) | verified |
| OB-7 | machine-ledger-commit@1 (LEDGERS.md) | commit mechanics untouched: lock answers, zones, subjects, path-scoped commit | P5 | P5 | lane | machine-ledger-commit.test.ts | suite untouched, stays green (E12: 22 pass) | verified |
| OB-8 | telemetry-hook-install@1 (hook-install.ts doc comment) | hook stays best-effort, never a gate; a reconstructor failure still exits 0 | P3 | P3 | lane | tests/telemetry-precommit-hook.test.ts failure-path cases | suite stays green + new re-entry case green (E9: 11 hook, 32 session-close) | verified |
