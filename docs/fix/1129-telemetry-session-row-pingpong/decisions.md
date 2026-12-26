# Open-question ledger — fix/1129-telemetry-session-row-pingpong

Append-only `open-questions@1` record. Resolved rows are never edited; a
correction appends a new dated row.

| date | id | question | search receipt | resolution |
|---|---|---|---|---|
| 2026-12-26 | Q1 | Does the reconstructor's missing per-run dedup (the issue's link 1 as literally worded) reproduce? | `/tmp/ping4` fixture: two identical `telemetry reconstruct write` runs → run1 `ledger.added:1`, run2 `added:0 skipped:1`, byte-identical carriers; the `sameSource` replace guard (ledger.ts:376-381) is in-run only | **Resolve-for-me** — the literal claim does not reproduce (an identical rerun is a no-op); what reproduces is the replacement of a *differing* row (grown/fresh totals) because `prepareLedgerAppend` reads the ledger with no `known`-set exclusion, unlike `mergeIntoJsonl`. The fix targets the defect that reproduces; the issue's acceptance criteria (byte-identical stable row, no two-writer ping-pong) are unchanged. Recorded as the unit's own evidence, issue text quoted verbatim in `## Log` L1 |
| 2026-12-26 | Q2 | Should the freshest writer be resolved by timestamp or by provenance class? | issue #1129 AC2: "the row's provenance rule decides which writer owns the final numbers"; contract comment ledger.ts:141-147 ("the later emission replaces"); sink ordering: live sink writes first (in-band), reconstruction later (out-of-band) | **Resolve-for-me** — provenance class decides: a fresh reconstruction of the settled session is the authoritative final row (whole transcript, authoritative window), and a *stale* reconstruction (transcript mtime older than the row's emitted `ended_at`) must not rewrite a live row. Live rows stay fresher-than-their-own-replacement. Design D1 |
| 2026-12-26 | Q3 | The P5 gate's one red — `journal-carrier-check`, the duplicate narrative slot `(01a2b2e4…, narrative)` holding two byte-identical fragments (163235Z/163316Z) the branch's own legs wrote during the #1129 storm — can a local leg repair it? | fix 777 D2 ("the gate refused the repair … no local commit, this branch's or the owner's, can carry that repair; it is reported, not forced"); fix 468 S1 (only the aggregator identity — committer `journal-bot@users.noreply.github.com` / `github-actions[bot]` / `GITHUB_ACTOR=github-actions[bot]` in CI — may mutate a tracked fragment; carrier additions stay legal for anyone); fix 706 §56/§109/§165 (a local `journal aggregate` run is refused; a local journal-bot commit is an explicitly unanswered owner question); the lint's slot rule (a correction fragment names its immediate predecessor, so a new fragment cannot repair a missing link on the existing newer fragment; verified: `journal write --supersedes` on the slot's head left 3 non-conforming) | **Blocked on the owner** — not forced, reported instead. Hand-editing the fragment fixes the lint but `log-immutability` refuses it (`fragment-hand-edited`); the local hand-edit commit was dropped by rewriting the never-pushed local range (`f94cb6332` no longer in history; no published SHA moved). The owner's options: (a) land the fragment repair via the forge Contents API as a web-flow commit on the branch (precedent: docs/LOGS.md 2026-11-30T11:01:41Z, d6a2b76cf), (b) an owner-dispatched aggregate/push that clears the slot, or (c) authorize the aggregator identity for this one repair. Recorded in `## Log` G1/P6/E13 |

## Path-protection records

Append-only `path-protection-records@1` rows (grammar owned by
`skills/orchestration-envelope/references/TURN_CONTRACT.md`); the declaration
they answer lives in [`SPEC.md`](SPEC.md) `## Path protection`.

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | docs/fix/1129-telemetry-session-row-pingpong/fixtures/rehearse-close-under-storm.sh | P4 | 2026-12-26 | execute-phase | the P4 validator's rehearsal fixture is created (the folder carried none): two sibling worktrees of a throwaway repo, the installed pre-commit hook, a transcript-traffic loop, and one `session-close close` — it writes only `mktemp -d` scratch and never edits a pre-existing fixture or assertion
```
