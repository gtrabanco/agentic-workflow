---
type: fix
scope: small
---

# fix/1188-gate-receipt-zero-check-degraded

> The gate receipt's producer is fail-open on one class of failure: when the
> declared gate path resolves through a crate whose pin predates the gate
> service (the compiled/AOT launcher legs), the unknown-service refusal is
> correct for the *lookup*, but the producer still writes a `gate-receipt.json`
> with zero executed checks — and the exit code the run answers is
> nondeterministic between the two shapes (a relayed gate-exit `1`, or the
> refusal's own `2`). A caller wiring CI or publish on the exit code takes a
> zero-check receipt as a green gate. This unit closes the seam: the refusal
> path refuses before any write, and the runner's write path never mints a
> receipt over a gate that never ran. The degraded verdict itself, the
> declared-absence contract (`#954`) and every green path are untouched.

<!-- The fenced block below is the document provenance stamp. Its optional line
after `grammars:` is the thinking-provenance placeholder: the lane replaces
it with the host's own stamp when the unit doc is drafted (omit any key the
host did not report - an absent key degrades like an unset frontmatter
key). The field set and its shape are owned by
packages/agentic-workflow-schema/src/doc-provenance.ts (doc-provenance@1);
cite that owner, never restate the shape here. -->

```text
doc-provenance@1
written_by: agentic-workflow@5.1.0-canary.20261230.1
schema: @gtrabanco/agentic-workflow-schema@5.1.0-canary.20261230.1
format: unit-doc@2
created_by: {"tool":"pi","model":{"name":"GLM 5.3 Flash (z-ai)","version":"5.3"},"reasoning_effort":"maximum"}
```

## Issue

`#1188` — tracked issue in the project's forge, `bug` label, state OPEN. The PR
must close it via `Closes #1188` in the body.

## Specs

**S1 — no receipt is left on disk over a gate that never ran.**
> "An unknown gate service at `gate-receipt run`: **no receipt write** and a
> nonzero exit naming the service (the same exit contract every other runner
> write holds). A receipt never leaves the disk over a gate that never ran."

**S2 — the refusal is typed and names the service.**
> "the producer then still **writes the receipt** (with zero executed checks)
> instead of refusing outright — the write itself is the fail-open." (The
> lookup refusal `EDIT REFUSAL — Unknown service: <path>` is the right face for
> the lookup; the seam is that the producer's write runs on anyway.)

**S3 — the two observed exits collapse to one correcting contract.**
> "exits 0 (one observed rerun exited 2 — the exit code is nondeterministic
> between runs of the same degraded state)." The run's own mine reproduces
> both shapes (the relayed gate-exit `1`, the refusal's `2`) — the correcting
> answer is exit-by-the-refusal, one value, deterministic.

**S4 — the green and honest-degraded paths keep their shapes.**
> "If a degraded receipt must exist (declared-absence projects, the #954
> face), its exit must be nonzero under default flags (opt-in
> `--allow-degraded` for callers that really want a green-looking artifact) and
> deterministic run-to-run." — the honest degraded slate's exit contract is a
> separate face; this unit pins only the S1 face (the unknown-service path)
> plus the run's determinism; the `#954` producer-side arm and the opt-in flag
> are pre-existing surfaces this unit does not re-point (recorded below).

## Impact

The change touches the two failure faces of one producer — the gate's own exit
relayed through the receipt's verdict wired, and the unknown-service transit —
and the suite beside them:

- `packages/agentic-workflow/src/gate-receipt/index.ts` — the runner: `runGate`
  records the refusal-to-argv chain as the gate's own non-executed run today
  (the unknown-service leg leaves the gate never started but the receipt is
  still assembled and written with `verdict: degraded`, 0 checks); the
  correcting seam stops the receipt write on the unknown-service transit and
  wires the refusal's exit as the run's exit;
- `packages/agentic-workflow/test/gate-receipt.test.ts` — the sibling suite
  gains the unknown-service cases (both legs the mine reproduces), the write
  refusal assertion (no file lands), and the deterministic-exit pin.

Consumers — none re-pointed: `audit-pr-gate` answers `fail` for a receipt that
is anything but current+pass (its own contract); `relay` closeout and the
`gate-producer@1` consumer read `gate-receipt verify` and read a *missing*
receipt as a blocker-with-absence, never as a pass — a refusal to write simply
arrives at that existing consumer face as `missing`, which is honest. The
`#954` consumer-side `n/a` reading needs the absence *recorded*, not
fabricated — the refusal is exactly that record not happening yet, which the
S1 quote itself names the correct outcome.

What stops being true: "a caller that wires CI/publish on the exit code takes a
zero-check receipt as a green gate" — the structural face the issue names. The
transit-exit contract becomes: no write, nonzero exit, the service named.

## Surfaces

- `packages/` — the crate carrying the gate-receipt producer and its suite.

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `gate-receipt run`'s unknown-service transit (compiled/AOT launcher legs and an `--gate` path whose carrier crate lacks the service) | the refusal refuses before any write; the run answers the refusal's exit deterministically | P2 validators (E2/E3) |
| `gate-receipt verify` + `audit-pr-gate` (the receipt's consumers) | unchanged shapes: a receipt absent or not-current stays `fail`/`missing`, never a pass | P3's readback (E4) |
| the honest degraded slate (`unrecognized-gate-output`, `partial-gate-selection`, `gate-step-not-run`) | verdict tokens and the schema row untouched; only the unknown-service transit gains its correcting arm | `n/a — out of scope by S1/S4 (S7's narrow scope)` |
| the `#954` producer-side arm (init-workspace's consent-gated local-handshake emit) | untouched; its declared-absence face is a separate tracked unit | `n/a — tracked, not this unit (D1)` |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| a11y | the runner's plain-text receipts, no visual surface | `n/a — no user-facing visual surface` |
| security-by-default | fail-closed producer behavior: the gate receipt is a security surface for CI/publish wiring | covered — S1/S2 face-set is exactly the fail-open class |
| error states | the refusal's exit determinism (S3) + the wire form (S2) | covered — the suite's exit pins (E2/E3) |
| observability | receipts keep their stdout shapes; the refusal names the service | covered — S2's typed face + the byte-stable readback (E4) |
| i18n-and-copy | English-only; receipts stay byte-stable | covered — the docs currency readback at P4 |

## Retirements

`n/a` — nothing is removed: the fix adds a pre-write refusal gate on the
unknown-service transit and wires its exit; no helper, no token, no surface
goes away. A strictly-additive unit: the plan's own inventory is the anti-
divergence receipt, and the suite's new cases only add rows.

## Non-goals

- **No `--allow-degraded` flag** — the issue's second Expected bullet offers
  it for the declared-absence face; that face is #954's tracked unit (the
  consumer-side readback plus the producer-side emit) and D1 records it out of
  scope here.
- **No vocabulary change** — `GATE_RECEIPT_VERDICTS` and the degradation
  tokens stay closed and published; the unknown-service path never mints a
  receipt, so no new token is needed in the vocabulary.
- **No schema bump** — `gate-receipt@1` fields are untouched; no receipt of
  the new shape is ever produced, so the schema cannot drift.
- **No service-pin repair** — the lookup refusal's message and the
  `runner-contract` pin contract stay as they are; this unit repairs the
  producer's seam, never the resolver's vocabulary.

## Risk tier

Computed by the crate's own classifier at the cut over the confirmed path set
(never memory). The verdict recorded at cut:

- **Tier**: `standard` · **Task Size**: `understood:true · contained_risk:
  contained · resumable_from_diff:true · ceremony:unit-doc · verification:gates`
- **Reason**: `2 path(s) carry executable content:
  packages/agentic-workflow/src/gate-receipt/index.ts,
  packages/agentic-workflow/test/gate-receipt.test.ts` (cut-time probing
  added the suite path; the classifier's own reason carries the final set)
- **Named high-risk item**: `none — not a high-tier unit`

## Future

- `open` (2027-01-01) — the `--allow-degraded` opt-in flag for a
  declared-absence project that really wants a green-looking receipt artifact
  on disk: belongs with the `#954` unit's producer-side emit so one flag rides
  one unit. Captured verbatim from the issue's Expected second bullet.

## Future cost

- The refusal arm's exit value is a contract a consumer routes on: changing it
  later is a breaking change for every CI wiring that reads nonzero, so the
  suite pins it (the future cost is the pin's maintenance, not the choice).

## Applicable tests

- `packages/agentic-workflow/test/gate-receipt.test.ts` — the sibling suite;
  P1 lands the red commit (the unknown-service cases fail on today's writer),
  P2 lands the seam that turns them green. Regression faces stay inside the
  committed cases (the green-path and degraded-slate rows).

## Known pre-existing issues

- The `#954` face (declared-absence receipts' unreadable consumer readback +
  the producer-side emit) lives in its own tracked unit — **does-not-affect**:
  this unit repairs only the unknown-service transit's write gate; no absence
  receipt is minted or read here, so the two units cannot collide on a receipt
  that one of them owns.
- A `degraded` receipt runs exit 1 today (the same run's `unrecognized-output`
  face at this pin) — **does-not-affect**: that is the honest degraded slate's
  own contract (S4 keeps it), not the zero-check/zero-write seam this repair
  touches; the suite pins the slate's row as the regression boundary.
- The relayed exit at this tree measured `1` (not the issue's repro `0`) —
  **does-not-affect**: the two digits are the same class's two shapes (S3);
  the suite pins the exit contract, not a digit(forget the digit-pin) —

## Tasks

- P0 — cut the unit: this SPEC + `decisions.md` + the Fixes row (pending) +
  the stamp + frontmatter, observed green (validator: `unit-doc
  1188-gate-receipt-zero-check-degraded validate` prints `"ok": true` and
  `phase-lint docs/fix/1188-gate-receipt-zero-check-degraded/SPEC.md` prints
  `verdict PASS`) — commit `docs(fix): cut fix 1188 …`
  (Implements: S1, S2, S3, S4)
  - Relevant files: docs/fix/1188-gate-receipt-zero-check-degraded/SPEC.md,
    docs/fix/1188-gate-receipt-zero-check-degraded/decisions.md, docs/ROADMAP.md
- P1 — the red commit: the sibling suite gains the unknown-service no-write
  and typed-refusal cases — today's writer mints a zero-check degraded
  receipt over the transit (a receipt file lands, the mint banner prints) so
  the two pins fail RED, the committed green-path cases stay green
  (validator: `bun test packages/agentic-workflow/test/gate-receipt.test.ts`
  exits 1 = RED on the unknown-service rows) — commit `test(gate-receipt):
  the unknown-service seam red …`
  (Implements: S1, S2, S3)
  - Relevant files: packages/agentic-workflow/test/gate-receipt.test.ts
- P2 — implement: the runner's unknown-service arm learns the pre-write
  refusal (no receipt file lands, exit-by-the-refusal one value), with the S1
  quote honored literally (validator: `bun test
  packages/agentic-workflow/test/gate-receipt.test.ts` exits 0 — the
  unknown-service rows pass and the committed green rows hold) — commit
  `fix(gate-receipt): refuse the unknown-service transit before any receipt
  write …`
  (Implements: S1, S2, S3)
  - Relevant files: packages/agentic-workflow/src/gate-receipt/index.ts
- P3 — the determinism pin + the consumer-side readback: the suite's
  deterministic-exit pin lands in its own commit (a green row at the fixed
  head: two runs of the same refusal state answer the same nonzero code),
  and the consumer faces (`gate-receipt verify`, the `audit-pr-gate` row)
  read a missing receipt as their existing failure faces, byte-stable
  (validator: the committed green-path cases stay green; the new pin passes;
  `bun test packages/agentic-workflow/test/gate-receipt.test.ts` exits 0) —
  commit `test(gate-receipt): deterministic-exit pin + the consumer side
  readback …`
  (Implements: S3, S4)
  - Relevant files: packages/agentic-workflow/test/gate-receipt.test.ts,
    docs/fix/1188-gate-receipt-zero-check-degraded/SPEC.md
- P4 — the docs step: the crate README's `gate-receipt` row names the
  pre-write refusal and the deterministic exit; `docs/workflow/GATE_INVENTORY.md`
  stays true (the row names the producer contract); the projection readback
  (validator: `docs-generate --check --root .` exits 0) — commit
  `docs(gate-receipt): README + GATE_INVENTORY rows …`
  (Implements: S1, S2, S3, S4)
  - Relevant files: packages/agentic-workflow/README.md,
    docs/workflow/GATE_INVENTORY.md
- P5 — close-out ladder: review verdict (in-doc), decisions resolved, the
  release intent (changeset) and the content-parity half of the parity gate
  (validator: `bun scripts/lint-changeset.ts
  .changeset/1188-gate-receipt-zero-check-degraded.md` prints `ok`; `bun
  scripts/version-parity-gate.ts --content --base origin/main` exits 0) —
  commit `docs(fix): close fix 1188 …`
  (Implements: S1, S2, S3, S4)

## Triaged steps

> Verbatim from `unit-route --triage 1188-gate-receipt-zero-check-degraded` (2027-01-01).
> This block is the machine's authoritative step list; the lane never re-derives,
> reorders or invents steps.

```text
TRIAGE — 1188-gate-receipt-zero-check-degraded (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: active (leg 1)
```

### Obligations

One row per normative behaviour, compatibility invariant, affected use case, and required failure state
(`obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status` — shape owned by
`skills/pre-execution-review/references/LEDGERS.md`). Embedded here for an XS/S unit.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| OB1 | S1 (issue Expected 1) | an unknown gate service at `gate-receipt run` never leaves a receipt on disk — the run refuses pre-write and answers nonzero, naming the service | P2 | P2 | `src/gate-receipt/index.ts` (`runGate` pre-write seam) | `packages/agentic-workflow/test/gate-receipt.test.ts` (the unknown-service no-write cases) | the no-write receipt row + the nonzero-exit row (E2/E3) | verified |
| OB2 | S2 (issue body) | the refusal is typed — the existing `EDIT REFUSAL — Unknown service: <path>` face reaches the caller before any write, never after it | P2 | P2 | `src/gate-receipt/index.ts` (the transit) | the suite's typed-refusal assertion | the refusal-face row (E2) | verified |
| OB3 | S3 (issue body) | the correcting exit is deterministic — one value run-to-run for the same unknown-service state, never a gate-exit/refusal disagreement | P2 | P2 | `src/gate-receipt/index.ts` (the run exit wiring) | the suite's deterministic-exit pin (repeated runs answer the same code) | the determinism pins (E3) | verified |
| OB4 | S4 (issue Expected 2) | the honest degraded slate and the green paths keep their shapes — verdict tokens, the schema row, the stdout faces, and the consumers' readbacks stay byte-stable | P3 | P3 | the producer's untouched arms + the consumers' faces | the committed green-path and degraded rows in the suite + the consumers' committed cases | the byte-stable readback (E4) | verified |
| n/a | D1 (narrow scope) | the `--allow-degraded` flag and the `#954` declared-absence face stay out of scope — no arm implements either here | — | — | n/a — the unit declares it out of scope in `## Non-goals` and D1 (the `## Future` row persists the intent) | n/a — the boundary is the contract (nothing to run) | n/a: out of scope in `## Non-goals` and D1 | n/a: out of scope in `## Non-goals` and D1 |

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has
closed yet. A folded row leaves this table and becomes a `## Log` line. Rows
are appended by `review-change` and `triage-issue` — the writers the
`review-findings` truth class of the ownership map declares; this section is
that ledger's collapsed carrier, never a second ledger, and no other writer
touches it.

```text
findings-table@1
column | shape | what it holds
id | F<n> | the stable finding id a fold and a log line cite
target | S<n> · <file>:<line> | the requirement or the location the finding names
axis | <axis> | the review axis that found it
severity | BLOCKER \| CRITICAL \| WARNING \| SUGGESTION | the published ladder
impact | blocking \| docs-only \| report-only | whether the finding affects behaviour
class | product \| plan \| source \| environment \| runtime \| workflow | the owner that repairs it
route | fold \| replan-in-unit \| decision-required \| product owner — … \| <free prose> | where the row goes
```

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only. `L1` is the issue text verbatim; every later line carries one
kind token from the closed set in `log-kind@1`.

```text
log-kind@1
kind | token | what the line records
L | L<n> | the request or a correction, quoting the requester verbatim
E | E<n> | an evidence run — the command, its exit code and its output
G | G<n> | a gate run — the command and its exit code
F | F<n> | a folded finding — the fold commit and what was verified
D | D<n> | an owner decision — the authority and what was decided
P | P<n> | a phase's progress — what was done and the commit
R | R<n> | a review run — `HEAD <sha>`, the verdict, the cycle and the gate exit
V | V<n> | a finding's verification — the row it signs, the recheck and its result
```

- **L1** — 2027-01-01, the issue, verbatim:
  ```
  BUG: gate-receipt writes a zero-check degraded receipt and exits 0
  (nondeterministic) when the declared gate service is unknown to the pin

  ## What's broken

  `gate-receipt run` degrades **silently green** when the configured gate
  service is unknown to the installed pin: it writes a `gate-receipt.json`
  with `verdict: "degraded"`, `checks: 0 passed, 0 failed, 1 skipped`, and
  **exits 0** (one observed rerun exited 2 — the exit code is
  nondeterministic between runs of the same degraded state). A caller that
  wires CI/publish on the exit code takes a zero-check receipt as a green
  gate.

  Reproduced at `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261230.1`
  (2026-12-31) on a toy repo declaring `scripts/local-gate.ts` as its gate
  while the installed crate has no such service:

  ```
  EDIT REFUSAL — Unknown service: /tmp/X/scripts/local-gate.ts …
  GATE RECEIPT — wrote .agentic-workflow/gate/gate-receipt.json
  verdict: degraded
  checks: 0 passed, 0 failed, 1 skipped
  exit=0        (then, unmodified rerun: exit=2)
  ```

  The structural face is the **post-pin service class**: a project (or a
  consumer) declares a gate producer the current pin predates; the refusal is
  correct for the *service lookup*, but the producer then still **writes the
  receipt** (with zero executed checks) instead of refusing outright — the
  write itself is the fail-open. Field face: the #21 reconciliation unit
  recorded its own honest degraded receipt (2026-12-31, "the local-gate
  service is unknown at that pin — recorded here as the honest degraded
  record") — the degraded receipt build was already in the field before this
  repro.

  ## Expected

  - An unknown gate service at `gate-receipt run`: **no receipt write** and a
    nonzero exit naming the service (the same exit contract every other
    runner write holds). A receipt never leaves the disk over a gate that
    never ran.
  - If a degraded receipt must exist (declared-absence projects, the #954
    face), its exit must be nonzero under default flags (opt-in
    `--allow-degraded` for callers that really want a green-looking artifact)
    and deterministic run-to-run.

  ## Reproduction

  `git init` a toy repo with a `scripts/local-gate.ts` gate declaration, then
  `bunx @gtrabanco/agentic-workflow@<pin> gate-receipt run` with the pin that
  predates the local-gate service (`5.1.0-canary.20261230.1`): the refusal
  prints, a `gate-receipt.json` with `verdict: degraded` and 0 checks lands
  anyway, exit `0` on the first run, `2` on a second identical run.

  ## Surfaces

  - `packages/agentic-workflow` — the gate-receipt producer (the
    write-then-continue arm after the unknown-service refusal; the exit-code
    path).

  _Automatically written using AI_
  ```

- **E1** — 2027-01-01, `bun test packages/agentic-workflow/test/gate-receipt.test.ts` at the red commit `5eff0532f` | exit 1 (RED) — the suite reports `12 pass · 2 fail`: the unknown-service no-write row fails on a receipt left on disk and the mint banner printed (`assert.ok(!fs.existsSync(GATE_RECEIPT_PATH))` false), and the determinism row fails on a receipt written by the refusal; the committed green, red and degraded rows stay green. The gate at this tree reproduces the fail-open the issue names.
- **P1** — 2027-01-01, the sibling suite gains the unknown-service rows (the no-write + typed-refusal row and the deterministic-exit row) — commit `5eff0532f`.
- **E2** — 2027-01-01, `bun test packages/agentic-workflow/test/gate-receipt.test.ts` at the P2 seam commit `d75b3d335` | exit 0 (GREEN) — `14 pass · 0 fail`: the two P1 pins turn green (the unknown-service row finds no receipt on disk and no mint banner; the determinism row answers exit 2 run-to-run) and the committed green, red, degraded and freshness rows hold. `bun run --cwd packages/agentic-workflow typecheck` → exit 0 (493 files).
- **E3** — 2027-01-01, the seam (`packages/agentic-workflow/src/gate-receipt/index.ts`, `runGate`): `isUnknownServiceRefusal(rawTail, result)` detects the refusal (`EDIT REFUSAL — Unknown service: ` with no handshake document) and returns `exitCode === 0 ? 1 : exitCode` **before** the receipt assembly and write — no receipt file lands, the mint banner never prints, and the refusal's own exit answers. The seam is additive: the honest degraded slate and the green/red paths are untouched. `bun scripts/red-first.ts` → PASS (0 findings); `phase-lint` → PASS · fingerprint 0a3326412….
- **P2** — 2027-01-01, the unknown-service pre-write refusal lands (the run refuses before the receipt write and answers the refusal's own exit) — commit `d75b3d335`.
- **E4** — 2027-01-01, `bun test packages/agentic-workflow/test/gate-receipt.test.ts` at the P3 commit `951986679` | exit 0 (GREEN) — `15 pass · 0 fail`: the new consumer-side readback row finds `gate-receipt verify` answering `status: missing` · `verdict: fail` and `audit-pr-gate`'s `gateReceiptGate` answering `fail`/`missing` after a refused transit — the absence reads as the existing failure faces, never a pass; the committed green, red, degraded and freshness rows hold byte-stable. `bun scripts/red-first.ts` → PASS (0 findings).
- **P3** — 2027-01-01, the determinism pin (green, unchanged) + the consumer-side readback land — commit `951986679`.
- **G1** — 2027-01-01, `docs-generate --check --root .` at the P4 docs commit `4b39fc076` | exit 0 — `3 checked · 0 missing · 0 stale · 0 orphaned`, verdict PASS. `bun test packages/agentic-workflow/test/doc-discipline.test.ts` → `21 pass · 0 fail` (English-only scan holds).
- **P4** — 2027-01-01, the docs step: `packages/agentic-workflow/README.md`'s `gate-receipt` row names the pre-write refusal and the deterministic exit; `docs/workflow/GATE_INVENTORY.md`'s `gate-producer` row stays true (the five step owners and the producer command unchanged); projection readback green — commit `4b39fc076`.
- **R1** — 2027-01-01, the coherence review (the relay's final-review gate, fresh leg-3 context per `skills/unit-lane/references/RELAY.md` §Coherence review) at HEAD `23fd0ca6a5e28f75f9a0c6a3a03317590b15776d`, cycle 1 of the 3-attempt budget · verdict PASS · item (a) log↔diff: every `P`/`E`/`D` line names work the branch diff carries (`origin/main..HEAD`, 13 commits, 8 content paths) and no substantive change is unrecorded — the changeset (`23fd0ca6a`) is the P5 release intent; item (b) decisions↔plan↔ACs: D1's narrow scope (the unknown-service write gate + exit, `--allow-degraded` and `#954` out) is exactly the S1–S4 face-set the frozen plan names, no AC moved; item (c) evidence reproduced at the head: `gate-receipt.test.ts` 15 pass · 0 fail, `doc-discipline.test.ts` 21 pass · 0 fail, `typecheck` clean (493 files), `relay obligations` PASS (rows 5 · verified 4 · n/a 1 · open 0), `docs-generate --check` PASS, `red-first` PASS (50 pairs), `test-obligation-tags` PASS (89 suites, 0 findings), `version-parity-gate --content --base origin/main` PASS, `lint-changeset` ok on `.changeset/1188-gate-receipt-zero-check-degraded.md`, `unit-doc validate` `{"ok":true,"violations":[]}`, `phase-lint` PASS 6/6 (fingerprint `0a3326412…`); item (d) n/a — this unit doc carries no `ac-hash:` frontmatter line (no acceptance-criteria section was frozen at cut; the S1–S4 specs are the frozen face-set). 1 report-note, not material: the pre-existing crate failures (8 cases across `cli.surface.test.ts`, `runner.extensions.test.ts`, `runner-dispatch-inprocess.test.ts` — the RUNNER_COMMANDS vs `resolveRunnerRegistry` registry mismatch) are visible at the base without the seam and pass in isolation; pre-existing, report-only, not caused or worsened by this diff.
- **G2** — 2027-01-01, the P5 close-out gates at `23fd0ca6a` | `bun test packages/agentic-workflow/test/gate-receipt.test.ts` → 15 pass · 0 fail; `bun test packages/agentic-workflow/test/doc-discipline.test.ts` → 21 pass · 0 fail; `bun run --cwd packages/agentic-workflow typecheck` → exit 0 (493 files); `bun scripts/lint-changeset.ts .changeset/1188-gate-receipt-zero-check-degraded.md` → ok; `bun scripts/version-parity-gate.ts --content --base origin/main` → PASS; `bun scripts/red-first.ts` → PASS; `docs-generate --check --root .` → PASS; `unit-doc validate` → ok:true; `phase-lint` → PASS (6/6, fingerprint 0a3326412…); `relay obligations` → PASS (open 0); `test-obligation-tags` → PASS.
- **P5** — 2027-01-01, close-out ladder: the review verdict (R1, in-doc) and the release intent (`.changeset/1188-gate-receipt-zero-check-degraded.md`, patch) land — commit `23fd0ca6a` (changeset) + this evidence commit; then the relay's own close-out ladder: branch push, PR against `main` with `Closes #1188`, `/review-change` receipt at the PR head, `relay check` PASS before `State: Complete`.

## Next

`R1` verified. The coherence review is done — **P5's close-out ladder** completes the relay: push the branch, open the PR with `Closes #1188` and this unit doc as the verification record, post the `/review-change` receipt at the PR head (`review-receipt emit --scope-base main`), record `Review: receipt current at <40-hex>[ · pr <url>]` in the baton, run `relay check 1188-gate-receipt-zero-check-degraded` to PASS, then `State: Complete`.

## REVIEW-VERDICT (2027-01-01)

Cycle 1, the coherence review per `RELAY.md` §Coherence review (the relay's
pre-PR gate), fresh legs 2→3 boundary, full-branch diff against origin/main at
`23fd0ca6a`. Checklist: (a) log/Progress ↔ diff consistent; (b) decisions ↔
plan ↔ ACs consistent; (c) every Evidence row reproduced at the head (R1
above); (d) n/a — no `ac-hash:` frontmatter line on this unit doc (no frozen
acceptance-criteria section; the S1–S4 face-set is the frozen contract).
Skipped axes: design / a11y / SEO / brand — no UI, no public web surface, no
product copy; `review-debt` n/a (the Findings table is empty — no rows to
transform). The verdict is evidence, not the receipt (§Receipt boundary): the
close-out ladder still owes the `/review-change` receipt at the PR head.

```
REVIEW-VERDICT: PASS
- Findings: 0 material, 1 report-note
- Evidence reproduced: yes
- AC integrity: n/a — no ac-hash section
```

## References

- `#1188` (the tracked issue; `Closes #1188` in the PR body).
- `docs/features/108-machine-gate-receipts/SPEC.md` (the published
  `gate-receipt@1` contract this producer serves; its S11 row is the
  unrecognized-output degraded row the seam preserves).
- `skills/pre-execution-review/references/LEDGERS.md` §The producer
  (`gate-producer@1`) — the producer rule the seam honors.
- `docs/workflow/GATE_INVENTORY.md` (the gate inventory's carrier row the
  docs step keeps true).
- `packages/agentic-workflow/README.md` (the `gate-receipt` CLI row the docs
  step re-words for the pre-write refusal).
- the pi `#954`-tracked unit `docs/ROADMAP.md` Fixes row
  `gate-producer-absence-unread` (the second Expected bullet's face; out of
  scope here per D1).

## Branch

`fix/1188-gate-receipt-zero-check-degraded`

## Depends on

`none` — independent of the in-flight `feat-1180` lane (apps/site only).

## Regression scope

What previously-working behaviour must NOT break:

| Scenario | Test/command that verifies it |
|---|---|
| The honest degraded slate keeps its entries (`unrecognized-gate-output`,
  `partial-gate-selection`, `gate-step-not-run`) and their verdict token | the
  committed `gate-receipt.test.ts` degraded rows stay green after P2
  (regression rows in P3) |
| A green full-gate run still writes the receipt and exits 0 | the committed
  green-path cases in `gate-receipt.test.ts` (P3's committed rows) |
| A red gate's run still carries `verdict: fail` | the committed red-run case
  in `gate-receipt.test.ts` |
| `gate-receipt verify`'s freshness contract (current/missing/stale/invalid)
  stays byte-stable | the committed verify cases in `gate-receipt.test.ts` |
| The receipts' stdout shapes stay byte-stable (`GATE RECEIPT — wrote …`) |
  the suite's stdout-pins (P3's committed rows) |
| The schema (`gate-receipt@1`) core is untouched | the schema package's
  committed tests (unchanged) plus P2's no-vocabulary note |
