# EXTERNAL VERIFY — 1016-relay-closeout-ladder (2026-12-17)

```
EXTERNAL VERIFY — base: 9a4bc4549bf7ccb45d320b71443f2ce0f8d2cc3d · head: c8c331e693cf0ba84b1e10987987ed7bca3bf700
Blockers: 0
Advisories: 0
Known: 3 — (1) out-of-band shell writes to status.md bypass the write-time guard → SPEC.md "Known pre-existing issues" + PE-012 (recorded `does-not-affect`, close-out ladder remains the detection surface); (2) issue's `tests/relay-packet-check.test.mjs` path vs the tree's `packages/agentic-workflow/test/relay-packet-check.test.mjs` → SPEC.md "Known pre-existing issues" (issue #840 residency, recorded `does-not-affect`); (3) local-gate wall advisory (>180s) → SPEC.md ## Log G1 + `.changeset/local-suite-wall-load-fragility.md` (report-only, load-class)
Sibling sweep: clean — RELAY.md §Receipt boundary/§Bootstrap, unit-lane SKILL.md §8, REVIEW.md, both package READMEs, Packet.mjs and unit-route.mjs comments carry no surviving mention asserting the old "Complete without receipt passes" truth
Completeness: S1, S2, S3, S4, S5, S6 — all resolved to tasks with `(Implements:)` and validators re-run green here; obligations O1–O12 all `verified`, `runner relay obligations 1016-relay-closeout-ladder` → PASS (12 verified / 0 open)
Spot check: `bun test packages/agentic-workflow/test/relay-packet-check.test.mjs` → 54 pass / 0 fail — matches E2's recorded output
Verdict: VERIFIED
```

## Evidence recorded by this run

- Full verdict (no prior EXTERNAL VERIFY receipt for this unit; the post-G1 commit
  `c8c331e69` — the obligations-ledger close — is inside the verified head).
- Validators re-run at head, all green: the five AC suites (`relay-packet-check`
  54/0, `relay-route` 32/0, `runner.exports` 8/0, `relay-packet` 25/0, pi suite
  1387/0 across 113 files), `unit-doc validate` (`ok: true, violations: []`),
  `relay obligations` (PASS), `skill-context` (PASS 39 skills), `skill-lint`
  (0 findings), `docs-generate --check` (3 checked, 0 stale), `roadmap check`
  (PASS, 0 violations), `lint-changeset` (ok), `journal aggregate --check` (ok,
  58 entries), and the deterministic gate at the true head: `bun scripts/local-gate.mjs
  --jobs 3` → `PASS — 23 step(s) in 447s` (wall advisory report-only, Known class).
- Issue failure reproduced and proved change-caused in `mktemp -d` scratch: at base
  `9a4bc4549`, cli write of a faulting `State: Complete` succeeds unverified; at head
  `relayCompleteGuard` refuses the same write with the existing fault wording
  (`a Complete verdict carries no current review receipt … coherence verdict is
  evidence, not a receipt`) and names `runner relay check <slug>`; an edit deriving
  the same state is refused identically; a current receipt, an Active baton, an
  unapplicable edit and a foreign path all pass — independent probes, not the
  suite's own fixtures.
- No-regression differential re-run in scratch: `relay check` (verdict-Complete and
  receipt-Complete packets), `relay closeout` and `relay budget` byte-identical and
  exit-equal base↔head; `unit-route --triage` diff is the `relay-next:` final-duty
  append alone; `relay.seam: never` prints no duty (O7 probe).
- ac-hash re-derives (`acceptanceState` → `state: match`); train `5.0.3` parity
  across all packages; roadmap row `#1016` present with `pending`; PR #1034 exists
  as `Closes #1016`.
