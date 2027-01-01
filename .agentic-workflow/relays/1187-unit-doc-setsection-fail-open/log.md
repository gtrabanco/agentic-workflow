# Relay log — 1187-unit-doc-setsection-fail-open

## Leg 0 (bootstrap — conductor session, no dispatch)

- 2026-12-31 — issue read through the guarded route (`runner forge-read issue 1187`,
  trusted-author content, guards clean); probes E1/E2/E4 reproduced both faces on
  toy repos at 5.0.3 working-copy sources (recorded in the SPEC's `## Log`).
- Pre-spec `docs/pre-spec/2026-12-31-1187-unit-doc-setsection-fail-open.md`
  written (checklist-qualified, 5 fix-family rows, `questions: none` with the why).
- Unit doc cut: SPEC (S1–S5, AC1–AC6 frozen at ac-hash `0ea65243…`, Tasks P0–P5),
  `decisions.md` (D1 narrow scope = owner answer; D2 fill-then-refuse + the diff-size
  exception), `planning-obligations.md` (OB1–OB7 planned + 1 evidenced n/a), stamp
  minted, `unit-doc validate` ok, `phase-lint` PASS 6/6 (fingerprint `2e07f73d…`),
  triage block pasted verbatim into `## Triaged steps`; `staged-verification plan`
  frozen (29 commands: 6 fast / 23 full).
- Fixes row registered `pending` through the roadmap fixrow writer (CAS
  `432f7e1f → a07119c1`); commits `882559e2e`, `1cfc59589`, `edd0208b2`,
  `2bf2f573e`.
- Seam answered (2026-12-31, owner on the pi-web ask form): **relay legs** —
  baton `State: Active`, `Legs: none → 1`, `Phase: P1`.
- Environment notes for every leg:
  - `runner memory probe` — degraded: `session-ambiguity` (20 findings) — record
    and continue; the lane's own memory writes carry explicit `project`.
  - Tool choice every turn: `bun` before `node`, `rg` before `grep`.
  - The 5.0.3 runner pin is not on npm (canary trains only): run the runner as
    `bun packages/agentic-workflow/bin/agentic-workflow.ts <subcommand> …` from the
    repo root, never `bunx` at the pin.
  - `relay tiers` from the standalone CLI needs the routing files named
    explicitly (the strict #798 fail-closed rule): `--global
    /home/agent/.pi/agent/pi-agentic-workflow.json` (or without flags, where the
    dispatch tool resolves them the same way the host does — the pi sessiond's
    `configFilePaths(agentDir, workspace)`).
  - The diff-size exception stands (`decisions.md` D2): report the real count per
    phase, never shrink the diff.
- Next: leg 1 = P1 (the red-first suite `unit-doc.setsection.test.ts`, observed
  failing on today's writer) — dispatch via `agentic_workflow_dispatch_relay`
  as the turn's final action.
- 2026-12-31 — Leg 1 dispatched on transport: pi-web (auto: bridge present)

## Leg 1 — P1 → P3

- 2026-12-31 — chose slice P1+P2+P3 (three coupled phases in two source files):
  the red-first suite, the seam and the exit wiring are one contract at the SDK
  and CLI boundaries and each was verified before the next.
- P1 — `packages/agentic-workflow/test/unit-doc.setsection.test.ts` landed
  (`52e31a90c`), observed RED on today's writer (5 pass / 5 fail): AC1
  three-write no-trailing-newline sequence, AC2 fenced `## ` example, AC3
  bad-body refusal + byte-unchanged, AC4 per-op fail exit (text + `--json`) and
  typed NO_MATCH/AMBIGUOUS_MATCH exit 2, AC5 clean-body regression + stdout
  shape, AC6 no raw heading scan in `UnitDoc.ts`.
- E5 fixture correction `a4955831c`: the bad-body fixture held a legitimate
  heading (validated after the fix) and the miss case named a
  closed-list-refused section — both repaired to hit the real refusal paths; no
  assertion weakened (IR3).
- P2 — `src/edit/UnitDoc.ts` (`3f3e0bf96`): `setSection` window from the #407
  locator (`locate(content, { heading: name })`) — line-anchored, fence-safe —
  with a separator gap so a no-trailing-newline window never fuses the body to
  the next heading; all four editing writers validate the resulting document
  before the atomic write and answer the refused receipt (`ok:false`, both
  digests the pre-write digest).
- P3 — `bin/agentic-workflow.ts` (`0b2242e2c`): the `unit-doc`
  `create`/`setSection`/`evidence`/`progress` arms set `exitCode = 1` on
  `receipt.ok === false`; a `SectionLocatorError` takes the `EDIT REFUSAL —
  <code> — <message>` exit-2 path.
- Record — `b0bced482` (SPEC `## Log` P1–P3 + E5, `planning-obligations.md`
  OB1–OB4, OB6 verified).
- Checks: new suite 10/10 green; `edit.test.ts` 56, `provenance` 15,
  `section-hash` 5, `cli.seam` 5, `index-document` 11,
  `obligations-invocation` 10 green; typecheck 493 files clean; `phase-lint`
  PASS 6/6; `unit-doc validate` ok; `test-obligation-tags` PASS; `red-first`
  PASS; diff-guard BREACH 912/11 (D2 exception). `local-gate` fails only at
  `version-parity-content` (missing `.changeset` — P5) + site-doctor/site-links
  `apps/site/dist` absence (pre-existing).
- Next: leg 2 = P4 (docs rows) → P5 (close-out, changeset) → coherence-review
  leg → Complete/PR.

## Leg 2 — P4 → implementation done, final review pending

- 2026-12-31 — chose slice: close P4 (docs + release intent) and the record
  gaps P4's gates exposed; the review is left to a fresh leg by the packet's own
  rule (a leg that did substantive work never reviews it).
- P4 — `packages/agentic-workflow/README.md` (the `unit-doc` row now names
  validate-before-write, the locator's fence-safe window and exit-by-verdict),
  `docs/workflow/LANE_FLOW.md` (§4 SDK table + §5 receipt shape: the verdict is
  the exit), `docs/generated/units.md` regenerated (the unit's own row),
  `.changeset/1187-unit-doc-setsection-fail-open.md` (`@gtrabanco/agentic-workflow`
  patch) — commits `dd48c27ae`, `b350029a5`.
- Care-code fix found re-reading the P2 seam: `setSection` accepted a body
  carrying its own `## <name>` heading — the window ends at the next root
  heading, so the duplicate landed never-addressable (the AC1 corruption one
  caller away, still with `ok: true`). `spliceSection` now re-locates the
  spliced document's `## <name>` and lets the locator's `AMBIGUOUS_MATCH` refuse
  it (typed, exit 2, byte-unchanged). Probe: a body carrying `## Next` raises
  `AMBIGUOUS_MATCH`, file keeps one `## Next`.
- Record repairs (`191a09914`): P4's `## Log` line and `## Next`; the obligations
  ledger's `n/a` row closed as `n/a: out of scope in …` (the verifier's
  `CLOSED_STATUS` is `verified|n/a:`), and the `TEST_IMPACT.md` citation
  repointed to its owner `skills/execute-phase/references/TEST_IMPACT.md` —
  `verify <unit doc>` went from 2 violations to `"ok": true`.
- Record repair (`a73d74d84`): the `## Triaged steps` block was never actually
  pasted at bootstrap (the `### Obligations` subsection only) — `unit-lineage`
  reads a fenced `Steps:`/`Skipped:`/`Budget:` block, so it answered
  `LINEAGE BLOCKED` at leg 2's gate run. Pasted verbatim from `unit-route
  --triage 1187-unit-doc-setsection-fail-open`; `unit-lineage --branch --stage
  plan` answers `LINEAGE OK`.
- Checks: `unit-doc.setsection` 10/10 · `edit` 56/56 · `provenance` 15/15 ·
  `index-document` 11/11 · `cli.seam` 5/5 · `typecheck` 493 files clean ·
  `phase-lint` PASS 6/6 · `unit-doc validate` ok · `verify` ok ·
  `relay obligations` PASS (open 0) · `docs-generate --check` PASS ·
  `lint-changeset` ok · `version-parity-gate --content` PASS · `red-first` PASS ·
  `structural-sibling-pins` exit 0 · `invocation-drift` PASS ·
  `diff-guard` BREACH 1044/15 (D2 exception, real count) · `local-gate
  --skip-network` fails only at `root-suite`/`tests/bench-aot.test.ts` —
  reproduced at `origin/main` (pre-existing, not this unit's surface).
- Final review is **pending**: the next leg is the coherence review (RELAY.md
  §Coherence review, the four-point checklist, then the receipt boundary).
- Next: leg 3 = coherence review → close-out ladder.
- 2027-01-01 — Leg 3 dispatched on transport: pi-web (auto: bridge present)

## Leg 3 — 2027-01-01

- Slice chosen: the coherence review (RELAY.md §Coherence review, checklist
  (a)–(d)) and — it PASSING with no corrections — the close-out ladder in the
  same leg (§Receipt boundary: the leg that ends the relay owes the ladder).
- Coherence review **PASS** (cycle 1, 0 material / 3 report-notes) at head
  `9f2f7b5c3`: checklists (a) log↔diff, (b) decisions↔plan↔ACs and (d)
  ac-hash recorded in the unit doc (`## REVIEW-VERDICT (2027-01-01)` commit
  `e94545894`, the R1 log row beside it); every recorded check row re-run
  green at the head.
- Report-note (ii) proven: `tests/bench-aot.test.ts`'s red case is a stale
  gitignored build, not a defect — after `bun run build:compile` in the crate
  it is 14 pass / 0 fail (the AOT binary `dist-compile/agentic-workflow` was
  missing on a fresh checkout; the suite's own fail message says so).
- Close-out ladder: push-gate failures repaired one at a time, each a
  pre-existing-or-record defect, none in the unit's surface: (1) bench-aot
  (stale `dist-compile/`, rebuilt); (2) `corpus-delta-check` — the R1 review
  mark is a corpus movement, declared per the carrier README as
  `.agentic-workflow/corpus-deltas/deltas/20270101-1187-unit-doc-setsection-fail-open-review-1.json`
  (+0 findings, +1 review mark; `rowDigests` dropped — that field pins `|`
  table rows, not log marks) at HEAD `eb4b1b797`; (3) `reading-coverage` — the
  P0 pre-spec was unrowed in the 646 ledger, row added inside the
  `reading-coverage@1` block, the run answers `covered` (0 findings); plus the
  `site-doctor` llms.txt staleness (rebuild of the gitignored
  `apps/site/dist`).
- Pre-push gate then PASS, branch pushed at `eb4b1b797`, **PR #1190** opened
  with `Closes #1187` and the unit doc named as the verification record.
- `/review-change` receipt posted at the PR head (scope manifest
  `24bac72a2590d9f3fde2efd327d120f7a10fb2aa0e1c30146418d84813e9d5b8`,
  manifest-verified byte-identical at the head);
  `review-receipt verify --pr 1190` exit 0, `receipt current at eb4b1b797`.
- Checks at the ladder head: `unit-doc.setsection` 10/10 · `edit` 56/56 ·
  `corpus-delta-check` 43/0 · `reading-coverage` covered / 0 findings ·
  `site-doctor` 20/0 · `bench-aot` 14/0 · `validate`/`phase-lint` PASS ·
  `docs-generate --check` PASS.
- Review state: **receipt current at eb4b1b797 · pr
  https://github.com/gtrabanco/agentic-workflow/pull/1190** — the relay can
  close.
- Post-record: the packet-record commit moved the head to `1bc078204`, so the
  receipt was re-stamped there (idempotent post, `verify --pr 1190` exit 0
  current at `1bc078204`); the scope manifest digest differs from the head
  manifest only by the two non-affecting packet records (`log.md`,
  `status.md`) — bookkeeping paths, zero branch-substantive paths, per the
  verify attribution row. The two later baton commits (`08c0d7ca2`,
  `b74105371`) and the packet-final commit (`294f125c1`) moved the head again;
  the receipt's final restamp followed each to the live PR head. Fixed point:
  the packet's `Review:` line names the head of the commit embedding it, the
  stamp is posted at that head after the push, and no packet write follows —
  the relay closes on that state.
- Packet writes this leg go through the file write/edit tool, never bash —
  the relay-packet guard refuses a bash append (`log.md` guarded 2027-01-01,
  confirmed live).
