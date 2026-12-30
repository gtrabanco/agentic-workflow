# Relay log — 1161-ceremony-carriers-fold

## Leg 0 — bootstrap (the lane's plan step; no leg dispatched yet) — 2026-12-30

- Unit doc cut at `docs/fix/1161-ceremony-carriers-fold/SPEC.md` from the fix template (spec-by-reference shape, `planning-obligations.md` + `planning-evidence.md` frozen beside it); phase-lint PASS 7/7; `unit-doc validate` ok; commit `cdf3c799b` (unit doc + fixes row + projection), packet bootstrapped at `6c036c2f4`.
- Fixes-table row + `docs/generated/units.md` projection row landed through the row-upsert writer and `docs-generate` (check PASS after).
- Triage block pasted verbatim into the SPEC's `## Triaged steps`; relay addendum read `bootstrap-needed` + `relay-seam: ask`.
- Owner pre-answered (q2, in the session start line): **relay legs** — `State: Active` + dispatch leg 1 is the recorded answer executed by code; the owner also pre-answered the PR-body shape (q1: full plan-upfront, the #1150 → #1160 shape).
- Packet checks: `relay check` (with the global routing file) PASS fingerprint `5c2dd8577667c18b`; `relay budget` PASS (629 est / 21 lines against 1200 / 120); `relay tiers` PASS (`execute: cheap · deepseek-v4.1-flash-1214 · off · commands.execute-phase`; `coherence-review: strong · glm-5.3-flash · high · commands.review-change`); transport `pi-web (auto: bridge present)`.
- Handoff: dispatch leg 1 (execute, cheap tier) as the turn's final operational action.

## Leg 1 — 2026-12-30

- Chose the P1 slice (S1 relay dispatched cursor) against the finish line: the bare `Legs: N → M` cursor left a polling conductor unable to tell "running" from "stale" (audit Fst-R1/Fst-R2).
- Red-first suite `packages/agentic-workflow/test/relay-cursor-dispatch.test.ts` landed at `2bc6605b3` (10 cases, observed red on the missing `markDispatched`).
- Implementation at `cd7c17185`: `DISPATCH_SPAN_RE`/`LEGS_CURSOR_RE` + `batonOf` reading session/transport back dual-shape; `markDispatched` (idempotent same-dispatch, `DispatchCursorRefusal` over a live cursor, `force` override recorded); the dispatch seam writes the span at dispatch and refuses a live cursor; `relay check` gains the `reality:` HEAD/branch/upstream probe line; `RELAY.md` documents the single-writer-per-checkout rule and the stale-lease TTL, and publishes the cursor span in `relay-status@1`.
- Checks: new suite 10 pass; relay + pi-package relay suites green (105 + 75 + 56 + 1054 pass); crate typecheck exit 0; root-suite over the crate's 229 suites — only the pre-existing `index-document` duplicate-Fixes-row (issue 1156) failure, reproduced on base.
- Evidence rows E4/E5/P1 recorded in the unit doc's `## Log`; phase-lint PASS 7/7.
- Handoff: leg 2 (execute, cheap tier), Phase P2.
- 2026-12-30 — Leg 2 dispatched on transport: pi-web (auto: bridge present)

## Leg 2 — 2026-12-30

- Chose the P2 slice (S2 journal/session writer git-base chain + header validity + commitlint-safe subjects) against the finish line: `resolveBase` pinned `origin/main` first and crashed the whole write on an orphan-`main` / dev-rooted clone (audit Fst-S2), the bare-retry fallback shipped `Summary: x` stubs, and `session-close close`'s auto-subject failed the scaffold's own commitlint `subject-case` (audit Fmw-33).
- Red-first suite `packages/agentic-workflow/test/journal-git-base.test.ts` landed at `b1744afc1` (9 cases, 5 observed red on the missing chain/refusal/subject seams).
- Implementation at `1701470c3`: `resolveBase` chain reordered to upstream (`@{upstream}`) → default branch (remote HEAD, then main/master/trunk) → explicit `--base` (never `origin/main` first; an unresolvable explicit base still refused); `readSessionFacts` degrades to commit facts alone when `base...HEAD` has no merge base; `summaryPlaceholder`/`placeholderSummaryRefusal` refuse a placeholder `Summary` on the field path and on a supplied `--content` block (after the structural checks); `commitlintSubject` lowers the leading ASCII letter and drops a trailing full stop for the `docs(log):` splice. Two existing fixtures follow the S2 contract at `f34742c11` (the naming test's prose; the close subject's normalized spelling).
- Checks: new suite 9 pass; journal family + session-close 216 pass across 7 files; `tests/log-immutability` + relay-cursor + staged-verification 53 pass; crate typecheck exit 0 (471 files); phase-lint PASS 7/7.
- Evidence rows E6/E7/P2 recorded in the unit doc's `## Log`.
- Handoff: leg 3 (execute, cheap tier), Phase P3.

## Leg 3 — 2026-12-30

- Chose the P3 slice (S3 session-close idempotency + stall cooperation) against the finish line: a second close on an already-closed session was a hard refusal, filler bookkeeping could satisfy append-detection, and a foreign `index.lock` hit a raw git lock race.
- Red-first suite `packages/agentic-workflow/test/session-close-idempotency.test.ts` landed at `205c10ca9` (12 cases, observed red on the missing `closeRefusal`/`entryHash`/`sessionDedupe`/`fillerBookkeeping`/`gitIndexLock` seams).
- Implementation at `a4849649e`: repeat close on an already-committed session exits 0 with a `dedupe` field (log: hash of the last committed block's first lines; carrier: the committed fragment name), no second commit and no stub; `fillerBookkeeping` refuses a placeholder-`Summary`/facts-only/whitespace append as nothing appended; `closeRefusal`/`gitIndexLock` carry typed name + detail + repair; a foreign `index.lock` holder is a typed stall naming the lock and its repair and is never removed; staging stays pathspec-scoped. Existing fixtures followed the S3 contract (`appendedOnly` cases use a real `Summary`; the carrier no-new-fragment case re-closes as a dedupe no-op).
- Checks: new suite 12 pass; session-close.test.ts 32 pass; journal family 125 pass across 5 files; crate full suite 4531 pass with 9 pre-existing failures reproduced on base (index-document duplicate Fixes-row issue 1156, unit-route fixtures ×6, envelope row, extensions-off row); crate `typecheck` exit 0 (472 files); `phase-lint docs/fix/1161-ceremony-carriers-fold/SPEC.md` PASS 7/7.
- Evidence rows E8/E9/P3 recorded in the unit doc's `## Log`.
- Handoff: leg 4 (execute, cheap tier), Phase P4.
