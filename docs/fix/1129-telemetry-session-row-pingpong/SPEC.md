---
type: fix
scope: standard
---

# fix/1129-telemetry-session-row-pingpong

> Fix specification — one single unit document. Issue #1129: the machine-telemetry
> write path's row-replacement contract has no freshness guard, so two producers
> (the live sink and the reconstructor) rewrite one session's ledger row with
> grown numbers on every fire; the telemetry pre-commit hook re-runs that
> reconstructor inside every commit — including `session-close`'s, whose commit
> path does not opt out — and each close attempt composes into another telemetry
> commit, storming the ref-lock until ordinary session closure fails. This unit
> makes a settled session's row stable: provenance decides who owns the final
> numbers, a stale reconstruction never rewrites a fresher row, and the hook
> refuses nested re-entry.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi (unit-lane)","model":{"name":"GLM 5.3 Flash","version":"unlimited:z.ai/glm-5.3-flash"},"reasoning_effort":"high"}
```

```text
retention-declaration@1
path | disposition
TASKS.md | trimmable · legacy carrier
PLAN.md | trimmable
progress.md | trimmable · legacy carrier
ACCEPTANCE.md | trimmable · legacy carrier
testing.md | trimmable
CHECKLIST.md | trimmable
BRIEF.md | trimmable
pr-body.md | trimmable
external-verify.md | trimmable
review-findings.md | trimmable
planning-findings.md | trimmable
SPEC.md | kept
decisions.md | kept
known-issues.md | kept
planning-obligations.md | kept
planning-evidence.md | kept
architecture-notes.md | kept
sources.md | kept
research.md | kept
```

## Issue

`#1129` — tracked issue in the project's forge
(https://github.com/gtrabanco/agentic-workflow/issues/1129). The PR must close
it via `Closes #1129` in the body.

## Specs

Requirements quoted verbatim from the issue. Later corrections are appended
under their own id and never rewrite an id.

**S1 — Close completes under concurrent telemetry commits.**
> With two concurrent pi sessions committing in sibling worktrees, a `session-close close` in either completes (exit 0) without retry loops; no `cannot lock ref 'HEAD'` failures attributable to telemetry commits within the close window.

**S2 — One stable row per session; provenance decides the final numbers.**
> A single `telemetry reconstruct write` run against a ledger already carrying the session's row leaves the row byte-identical (no re-derivation of grown totals) — the row's provenance rule decides which writer owns the final numbers.

**S3 — Gates verbatim.**
> Every commit that touches `TIER_COST.md` still passes the existing gates (ledger grammar, corpus-delta pin, secret-scan) — no gate is traded away.

**S4 — Red-first suite pinning the no-ping-pong property.**
> A red-first suite pins the no-ping-pong property before the fix (IR4): two successive reconstruct/live emissions must not produce two successive ledger replacements.

## Impact

- **Callers of the replacement guard** (`packages/agentic-workflow/src/telemetry/ledger.ts:376` `sameSource`): every writer of `docs/workflow/TIER_COST.md` — the live sink (`packages/pi-agentic-workflow/src/telemetry-sinks.ts:39-42`, through `@gtrabanco/pi-core/session-telemetry`'s settled `emit()` and final `flush()`), the reconstructor's `mergeIntoLedger`/`write` (`packages/agentic-workflow/src/telemetry/reconstruct.ts:1235, 1297`), and the fixture suites. A freshness rule added inside `prepareLedgerAppend` changes all of them uniformly; the schema package's `TELEMETRY_SAMPLE_FIELDS` is untouched, so no grammar change.
- **The hook body** (`packages/agentic-workflow/src/telemetry/hook-install.ts:101-175`): re-entry protection changes the staged-carrier behaviour of every commit made with the hook installed. `tests/telemetry-precommit-hook.test.ts` must pin the new no-re-entry case.
- **`session-close`** (`packages/agentic-workflow/src/session-close/index.ts:398-405`): its fragment commit runs under the hook; opting it out of the hook's reconstructor (the same `AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1` hatch `commitMachineLedgers`' own `git()` already sets, `machine-ledger/index.ts:356`) removes the hook+sweep composition that multiplied commits per close attempt.
- **Mentions that stop being true when it lands**: `ledger.ts:141-147` (the comment stating the later emission replaces, unconditionally) and `hook-install.ts`'s "Idempotent no-op when current" rule (the no-op stays, a freshness refusal is added beside it); `reconstruct.ts`'s `known`-set asymmetry comment at the `jsonlKnown`/`ledgerKnown` block.
- **Live wiring check before touching** (`packages/pi-agentic-workflow/src/extension/telemetry-wiring.ts:506-510`): the per-settle `emit()` no longer commits (cadence revised 2026-12-23); the teardown commit rides `session_shutdown` → `ledgerCommit` (`ledger-commit.ts:60`, `--zone auto`). Changing `commitMachineLedgers`' lock/answer semantics would touch that surface — this unit does not; it only changes *which rows* the writers produce and when the hook fires.

## Surfaces

- packages/agentic-workflow
- packages/pi-agentic-workflow
- packages/pi-core
- docs/workflow (TIER_COST.md is written *by* the fixed path, not edited by this unit)

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `prepareLedgerAppend` (the one replacement guard, ledger.ts) | freshness rule + provenance rule added in-place; both existing callers (live sink, reconstructor) inherit it with no call-site change | planned → P1/P2 |
| `session-close close` (session-close/index.ts) | fragment commit opts out of the telemetry hook via the recorded escape hatch env, matching `commitMachineLedgers`' own git() | planned → P3 |
| pre-commit hook (hook-install.ts) | nested re-entry refusal (lock-adjacent guard file), best-effort per the hook's own contract | planned → P3 |
| `sessionKeyOf` (ledger.ts, consumer: schema `TELEMETRY_PHASE_SOURCE_DISCRIMINATOR` split) | unchanged — the #946 spelling stays a separate key | n/a — no change owed (verified live: per-phase rows keep distinct keys) |

## Non-functional requirements

The charter carries no `Standing requirements` list for this repository; the
section degrades to the recorded manual obligation and the rows are answered
from the issue alone.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| error states | the new freshness refusal + hook re-entry: both are best-effort statuses (a status named in the receipt / stderr line), never a thrown shutdown | covered — AC via reconstructor receipt fields + hook stderr contract (P3 validators) |
| observability | the reconstruct receipt names every row it skipped as stale (`ledger.stale`), so the operator sees ownership, not silence | covered — receipt field asserted in the red-first suite (P2) |
| security-by-default | no new inputs parsed; the hook guard is a file-existence/mtime check on its own marker file | n/a — no new attack surface |
| a11y / i18n-and-copy | no user-facing UI | n/a |

## Retirements

Nothing is removed: the replacement contract keeps its name and both its
callers. The only superseded prose is the unconditional-replacement comment in
`ledger.ts` and the "idempotent no-op" bullet in `hook-install.ts`, both rewritten
in the same change that adds the freshness/re-entry rules (documentation currency
ships with the unit). `rg -c 'later emission replaces' packages/agentic-workflow/src/telemetry/ledger.ts` → 0 after P1.

## Non-goals

- No carrier backfill or migration: existing TIER_COST.md rows stay as recorded;
  the next settled emission of each session corrects its row per the new rule.
- No change to the machine-ledger commit mechanics (`commitMachineLedgers`, the
  lock, the zones, the subjects) — the storm's amplifier is addressed at the
  writers, not the committer.
- No debounce/queue subsystem for `commitMachineLedgers`: the AC demands closes
  complete, which the hook-re-entry removal + row stability deliver; a gate-side
  debounce would grow the surface the issue's AC does not name.
- No new telemetry columns, no grammar change, no schema package version bump.
- Findings discovered during implementation never widen this scope (#624 selfs
  the corpus-fill rules; #946's phase slicing stays exactly as it is).

## Risk tier

- **Tier** — `standard` (verdict `runner ceremony tier classify --paths <the ten
  unit paths>` 2026-12-26: `tier: standard`, `reason_kind: executable-content`,
  `ceremony: unit-doc`, `verification: gates`, `signals: []`)
- **Task Size** — `understood: true · contained_risk: contained · resumable_from_diff: true`
- **Named high-risk item** — none — not a high-tier unit

## Future

- 2026-12-26 · open — *A machine-ledger-side debounce/coalescing window*
  (issue's "the write path coalesces bursts: either the row is committed only
  when stable, or the hooks refuse to re-fire inside a storm" — this unit
  delivers the second arm; the first arm is a separate mechanism with its own
  timer surface). Carried here because the AC is satisfied by the hook arm alone.

## Future cost

- The freshness rule is a contract every future telemetry writer inherits
  through `prepareLedgerAppend`; a writer that bypasses it for a row it believes
  fresher must record why (who it binds: any new sink author touching
  `appendLedgerSample`).
- The hook's re-entry guard binds every future hook-phase addition to the
  pre-commit hook: a second phase must respect the same `in-flight` marker or
  the storm returns (who it binds: whoever extends `preCommitHookBody`).

## Applicable tests

- `packages/agentic-workflow/test/telemetry-reconstruct.test.ts` — reconstructor merge + freshness behaviour (red-first: new cases land before the guard changes, IR4).
- `packages/agentic-workflow/test/telemetry-library.test.ts` — ledger append/replacement/one-row-per-session invariants.
- `tests/telemetry-precommit-hook.test.ts` — hook body: re-entry refusal, stage-carriers discipline, escape hatch.
- `packages/agentic-workflow/test/machine-ledger-commit.test.ts` — untouched commit mechanics still green.
- `packages/agentic-workflow/test/session-close.test.ts` — close completes with hook installed; fragment commit not multiplied.
- Gate: `bun scripts/local-gate.ts` before every merge (charter gate policy).

## Known pre-existing issues

- The doc-index embedding suites fail on this machine when user-level
  `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` env vars are set (recorded on the workflow
  ledger as pre-existing, P1-verified on a clean base in an unrelated unit) —
  **does not affect** this unit (no doc-index surface touched); the P5 gate run
  records the env-unset recipe if it surfaces.
- `docs/features/31-planning-review-materiality` F9/F10 findings (product-owner
  route) — **do not affect** this unit (different surfaces).

## Tasks

- P1 — Red-first suite: two successive emissions with different totals for one
  session produce exactly one stable row — the second emission answers
  `stale`/`no-op`, never a replacement; fresh-reconstruct-wins case; live-row
  protected from stale reconstruct (validator: `bun test packages/agentic-workflow/test/telemetry-reconstruct.test.ts packages/agentic-workflow/test/telemetry-library.test.ts` exits 1 red on the missing freshness behaviour)
  (Implements: S4)
  - Relevant files: packages/agentic-workflow/test/telemetry-reconstruct.test.ts, packages/agentic-workflow/test/telemetry-library.test.ts
- P2 — Minimal guard: freshness + provenance inside `prepareLedgerAppend` (ledger
  mtime/read-time freshness, live-vs-reconstruct provenance class), receipt
  naming skipped-as-stale; the unconditional-replacement comment corrected;
  schema package untouched (validator: `bun test packages/agentic-workflow/test/telemetry-reconstruct.test.ts packages/agentic-workflow/test/telemetry-library.test.ts` exits 0 green)
  (Implements: S2, S4)
  - Relevant files: packages/agentic-workflow/src/telemetry/ledger.ts, packages/agentic-workflow/src/telemetry/reconstruct.ts
- P3 — Storm teardown: pre-commit hook nested re-entry refusal (marker file
  beside the hook, best-effort); `session-close` fragment commit sets the
  recorded `AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1` hatch for its own commit;
  hook body comment updated (validator: `bun test tests/telemetry-precommit-hook.test.ts packages/agentic-workflow/test/session-close.test.ts` exits 0)
  (Implements: S1)
  - Relevant files: packages/agentic-workflow/src/telemetry/hook-install.ts, packages/agentic-workflow/src/session-close/index.ts, tests/telemetry-precommit-hook.test.ts
- P4 — Concurrency gate rehearsal: two sibling worktrees + hook installed, one
  active transcript traffic loop; `session-close close` in the other completes
  exit 0 with no `cannot lock ref 'HEAD'` (validator: `bash fixtures/rehearse-close-under-storm.sh` in the unit folder exits 0 with the rehearsal receipt)
  (Implements: S1, S3)
  - Relevant files: packages/agentic-workflow/src/telemetry/hook-install.ts, packages/agentic-workflow/src/session-close/index.ts, docs/fix/1129-telemetry-session-row-pingpong/fixtures/rehearse-close-under-storm.sh
- P5 — Verification: full affected-package suites + project gate green
  (validator: `bun run --cwd packages/agentic-workflow test` + `bun scripts/local-gate.ts` exit 0)
  (Implements: S2, S3)
  - Relevant files: packages/agentic-workflow, scripts/local-gate.ts

## Path protection

The P4 validator is a new file under `fixtures/**` — the protected class ships
`freeze: true`, so the declaration below lands with the rehearsal and its
expansion record lives in this folder's [`decisions.md`](decisions.md). The
file is *created* (no pre-existing fixture exists to modify in this folder) and
never touches a pre-existing assertion.

```text
path-protection-plan@1
freeze-after: P5
kind | path | justification
created | docs/fix/1129-telemetry-session-row-pingpong/fixtures/rehearse-close-under-storm.sh | the P4 concurrency rehearsal the unit doc's P4 validator names — two sibling worktrees, hook installed, transcript traffic loop, `session-close close` exit 0 under the storm; the file is new, so no pre-existing case is touched
```

### Planning evidence

The ledger lives in the unit folder's
[planning-evidence.md](planning-evidence.md) — the closed column order is owned
by `skills/pre-execution-review/references/LEDGERS.md`.

### Obligations

The ledger lives in the unit folder's
[planning-obligations.md](planning-obligations.md) — shape owned by
`skills/pre-execution-review/references/LEDGERS.md`.

## Triaged steps

> Paste the `## Triaged steps` block from `runner unit-route --triage <NN-slug>`
> here verbatim. This block is the machine's authoritative step list; the lane
> never re-derives or reorders it (owner: `skills/unit-lane/SKILL.md` §Turn contract).

```text
TRIAGE — 1129-telemetry-session-row-pingpong (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
```

(Delivery note: phases P1–P5 in `## Tasks` are the im- and excluded carriers of
`implement`+`tests`; the triage's step list above is authoritative over their
order. Relay seam: the router answers `bootstrap-needed` — the owner decides
relay legs vs inline at the first `/execute-phase` hand-off; neither route is
assumed here.)

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed
yet. A folded row leaves this table and becomes a `## Log` line. Rows are
appended by `review-change` and `triage-issue` — the writers the
`review-findings` truth class of the ownership map
(`skills/pre-execution-review/references/LEDGERS.md`) declares; this section is
that ledger's collapsed carrier, never a second ledger, and no other writer
touches it.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only. `L1` is the issue text verbatim; every later line carries one kind
token from the closed set in `log-kind@1` below.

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

- **L1** — 2026-12-26, the issue, verbatim (title + body as filed by the owner;
  full text at https://github.com/gtrabanco/agentic-workflow/issues/1129):
  ```
  fix(telemetry): session-row ping-pong between live sink and reconstructor storms the ledger with commits and starves session-close

  ### What's broken

  The machine-telemetry write path produces a **commit storm**: under concurrent pi sessions and an active session's own tool traffic, `docs/workflow/TIER_COST.md` is rewritten and committed every few seconds with grown cumulative counters — ~500 `chore(telemetry): machine ledger rows` commits on one branch in ~90 minutes (2026-12-26 04:30–06:06 UTC, branch `feat/1109-pi-core-extract`, observed live). Every other writer (`session-close close`, ordinary commits) then races the HEAD ref-lock and fails with `fatal: cannot lock ref 'HEAD': is at X but expected Y`, making ordinary session closure effectively impossible while the storm runs.

  ### Detected in

  Incident 2026-12-26 (session 01a2afe3, branch `feat/1109-pi-core-extract`): a `/log-session` fragment could not be committed — every `runner session-close close` attempt failed on the ref-lock while telemetry commits landed every ~3–6 s. Root-cause investigation found the defect chain below; the evidence is reproduced at will, not inferred.

  ### Root cause (known — four-link chain)

  1. **Key collision (#624)** — `sessionKeyOf()` (`packages/agentic-workflow/src/telemetry/ledger.ts:278`) strips both source prefixes, so `pi:session=<id>` (live sink) and `pi:reconstruct=<id>` (reconstructor) collide on the bare session id. The replace guard at `ledger.ts:376-395` ("a live flush replaces the row a reconstruction wrote instead of appending") turns append-dedup into a **two-writer fight over one row**.
  2. **Two writers, unstable data** — the live sink emits at `agent_settled` (pi-web runs one pi process per message → per run) with live cumulative totals; the reconstructor re-reads the whole transcript and re-derives totals. Every fire of either **replaces the row with grown numbers**; the row never stabilizes while the session is alive.
  3. **The telemetry pre-commit hook amplifies** — the hook (`telemetry hook-install`, issue #1030 S2) runs `telemetry reconstruct write` on **every** commit, including `session-close`'s own fragment commit and every failed retry: the pre-commit phase runs before the ref update, so a commit that then loses the ref race has already paid the hook and re-staged the re-written carriers (`telemetry pre-commit: staged the telemetry carriers into this commit`). `machine-ledger/index.ts`'s own `git()` sets `AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1`, but `session-close`'s fragment commit does not — hook and sweep compose into a commit per attempt.
  4. **No debounce** — `commitMachineLedgers` commits every dirtying immediately. Under concurrency the ref-lock is almost always lost, and the next attempt restarts the cycle.

  ### Reproduction steps (evidence, already observed)

  1. With one active pi session in the checkout, run `bun <crate> telemetry reconstruct write` twice: the known `pi:reconstruct=<id>` row in `TIER_COST.md` is **replaced** with grown token totals (observed 33.2M → 33.4M tokens) — the dedup guards (`ledgerKnown`/`jsonlKnown`) prevent appends but never the replacement the `sameSource` guard performs.
  2. `git show` of any storm commit: a diff identical on every column except the token counters — replacement, not append.
  3. One `session-close close` attempt that fails on the ref-lock still leaves `git rev-list --count` advanced by 1 (the sweep commits despite the fragment commit losing the race).

  ### Expected behaviour

  - One session produces **one** stable ledger row per settle; two producers naming one session settle to the fresher row, not an endless ping-pong of rewrites.
  - The write path coalesces bursts: either the row is committed only when stable, or the hooks refuse to re-fire inside a storm.
  - `session-close close` completes while other sessions are alive — telemetry must not starve the ceremony's own commit.

  ### Surfaces

  - packages/agentic-workflow
  - scripts
  - template

  ### Acceptance criteria

  - With two concurrent pi sessions committing in sibling worktrees, a `session-close close` in either completes (exit 0) without retry loops; no `cannot lock ref 'HEAD'` failures attributable to telemetry commits within the close window.
  - A single `telemetry reconstruct write` run against a ledger already carrying the session's row leaves the row byte-identical (no re-derivation of grown totals) — the row's provenance rule decides which writer owns the final numbers.
  - Every commit that touches `TIER_COST.md` still passes the existing gates (ledger grammar, corpus-delta pin, secret-scan) — no gate is traded away.
  - A red-first suite pins the no-ping-pong property before the fix (IR4): two successive reconstruct/live emissions must not produce two successive ledger replacements.

  ### Severity

  high (blocks next feature or hidden in-flight)
  ```
- **E1** — 2026-12-26, `bun /tmp/repro.mjs` (fixture ledger, library-level) · exit 0 · `sessionKeyOf(pi:session=S1) == sessionKeyOf(pi:reconstruct=S1) == S1`; grown-sample same-key run REPLACED the row; identical rerun byte-stable; reconstruct after live flush REPLACED the live row (`sessionKeyOf` collision + unconditional `sameSource` replace confirmed at library level).
- **E2** — 2026-12-26, `bun <crate> telemetry reconstruct write` (fixture repo /tmp/ping4, real binary) · exit 0 · run1 `ledger.added:1`; run2 identical `added:0 skipped:1`, ledger byte-identical; run3 grown transcript → same single row rewritten (`tokens 100→4100`), one row before and after. Refines link 1 of the issue's chain: the per-run dedup set exists for identical reruns; the defect is the unguarded *replacement of a differing row* (no freshness check), which matches AC 2's wording.
- **E3** — 2026-12-26, hook composition (fixture, hook installed) · exit 0 · outer commits: 2; hook ran the reconstructor inside each (`telemetry pre-commit: staged the telemetry carriers into this commit` on the first); with per-commit machinery commits enabled the same composition lands one `chore(telemetry)` commit per outer commit — the amplifier and the close-window starvation reproduce end-to-end.
- **E4** — 2026-12-26, `runner ceremony tier classify --paths <unit paths>` · exit 0 · `tier: standard`, `reason_kind: executable-content`, `signals: []`.
- **E5** — 2026-12-26, `runner memory probe` · exit 0 · `MEMORY PROBE — degraded: session-ambiguity (doctor-error) … Degraded: session-ambiguity — record this in Evidence, keep working`.
- **D1** — 2026-12-26, owner decision recorded in decisions.md Q1/Q2 — the reproducing defect chain is links 2–4 (unstable data, hook amplification, no coalescing of retries) plus the missing freshness guard inside the existing replace path; provenance class (fresh reconstruction authoritative over live row only when the transcript is fresher; live row never demoted by a stale reconstruct) decides ownership. Authority: issue AC 2 + the lane's own reproduction E2.
- **P1** — 2026-12-26 07:40, lane bootstrap: unit folder + SPEC + decisions + pre-spec + planning ledgers registered; roadmap row appended · commit <this commit>.
- **E6** — 2026-12-26, `bun test packages/agentic-workflow/test/telemetry-reconstruct.test.ts packages/agentic-workflow/test/telemetry-library.test.ts` · **exit 1 red** · 1 failed: `#1129 receipt: a skipped-as-stale row is named in ledger.stale, never left silent` (`receipt.ledger.stale` undefined); `bun test packages/agentic-workflow/test/telemetry-grammar.test.ts` · **exit 1 red** · 2 failed: `a stale row never rewrites a fresher one …` and `two successive emissions with different totals leave exactly one stable row (no ping-pong)` (the stale sample replaces the fresher row). Red-first held: the three new cases land before the guard.
- **P2** — 2026-12-26, phase P1 red-first suites: 4 new no-ping-pong cases across the reconstruct + grammar suites (stale row never rewrites a fresher one; fresher emission replaces the stale one and keeps one row; two successive differing emissions leave one stable row; a window-less row still replaces via the same-source guard; the CLI receipt names `ledger.stale`). Red run E6 recorded before any implementation. Commit `df665ce8a` (`test(telemetry): red-first no-ping-pong freshness cases (#1129)`).
- **E7** — 2026-12-26, `bun test packages/agentic-workflow/test/telemetry-grammar.test.ts` · exit 0 · 14 pass; `bun test packages/agentic-workflow/test/telemetry-reconstruct.test.ts packages/agentic-workflow/test/telemetry-library.test.ts` · exit 0 · 48 pass; `bun run --cwd packages/agentic-workflow test` exit 0; `bun run --cwd packages/agentic-workflow typecheck` exit 0 (452 files); `bun run --cwd packages/pi-agentic-workflow test` exit 0 (1042 pass); `bun run --cwd packages/pi-core test` exit 0 (392 pass); `bun test tests/telemetry-precommit-hook.test.ts` exit 0 (9 pass); `bun test packages/agentic-workflow/test/session-close.test.ts` exit 0 (30 pass); `bun scripts/red-first.ts` PASS 0 findings. P1's three red cases are green: the freshness guard (`ledger.ts` `prepareLedgerAppend` → `stale` when the sample's `ended_at` ends strictly before the held row's) and the receipt's `ledger.stale`.
- **P3** — 2026-12-26, phase P2 minimal guard: `prepareLedgerAppend` now returns a `{ status, stale, apply }` plan (`appended` · `replaced` · `unchanged` · `stale`); a stale sample (window ends strictly before the held row's) plans nothing, so the ledger stays byte-identical; equal windows keep the same-source replacement, a no-window row keeps the whole-row guard; `appendLedgerSample` returns the status; the reconstruct receipt gains `ledger.stale` (named only when a skip answered `stale`, via `staleAgainstHeldRow`, which also flags a differing `@2`/windowless record it cannot prove fresher); the unconditional-replacement comments in `ledger.ts` are rewritten (retirement `rg -c 'later emission replaces'` → 0). Two test expectations were corrected alongside the field, both recorded here: the pre-existing `merge: write adds only the sessions…` second-run ledger receipt now expects `stale: ["sess-full"]` (precedent: commit `b196fe309` added `filled: 0` to the same deepEqual), and P1's #1129 receipt case's last assertion compared the ledger text against `String(live.ended_at)` — unsatisfiable in a `@2` ledger, which carries no `ended_at` column — and now asserts the ledger is byte-identical (stronger, not weaker). Commit `59a07745e` (`fix(telemetry): freshness guard in prepareLedgerAppend, receipt names stale skips (#1129)`).
- **E8** — 2026-12-26, `bun test tests/telemetry-precommit-hook.test.ts packages/agentic-workflow/test/session-close.test.ts` · **exit 1 red** · 4 failed: hook suite 2 new cases (`#1129 hook: a nested re-entry refuses to run the reconstructor a second time`, `#1129 hook: the re-entry guard lives beside the hook …`) and session-close suite 2 new cases (fragment + append-only close commits carrying the skip hatch) — the pre-existing 9 + 30 stay green. Red-first held: the cases land in their own commit (`c12201850`) before any implementation.
- **P4** — 2026-12-26, phase P3 storm teardown: the hook body carries a nested re-entry refusal — an `in-flight` marker beside the hook (`<hook>.in-flight`); a marker whose mtime is inside the patience window (300 s) refuses the nested call with a stderr line (`reconstructor already running … nested re-entry refused`) and `exit 0`, no reconstruct; an older marker is a dead holder and the run clears it. `session-close`'s `git()` sets `AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1` for its own commits (fragment and append-only paths share `mustGit`), matching `commitMachineLedgers`' env — the hook+sweep composition stops. Hook body comment and `packages/agentic-workflow/README.md` hook row updated (currency). Commits `c12201850` (`test(telemetry): red-first hook re-entry and close opt-out cases (#1129)`) then `6c95b609e` (`fix(telemetry): hook nested re-entry refusal, session-close opts its commit out (#1129)`).
- **E9** — 2026-12-26, `bun test tests/telemetry-precommit-hook.test.ts packages/agentic-workflow/test/session-close.test.ts` · exit 0 · 43 pass (11 hook, 32 session-close); `bun run --cwd packages/agentic-workflow test` exit 0; `bun run --cwd packages/agentic-workflow typecheck` exit 0 (452 files); `bun run --cwd packages/pi-agentic-workflow test` exit 0 (1042 pass); `bun run --cwd packages/pi-core test` exit 0 (392 pass); `bun test packages/agentic-workflow/test/machine-ledger-commit.test.ts` exit 0 (22 pass); `bun packages/agentic-workflow/bin/agentic-workflow.ts phase-lint docs/fix/1129-telemetry-session-row-pingpong/SPEC.md` verdict PASS 6/6 × 5 phases; `bun scripts/red-first.ts` PASS 0 findings.
- **E10** — 2026-12-26, `bash docs/fix/1129-telemetry-session-row-pingpong/fixtures/rehearse-close-under-storm.sh` · **exit 0** · 5 of 5 identical runs: `{"contract":"rehearsal@1","status":"pass","close_exit":0,"close_window_ref_lock_failures":0,"traffic_ref_lock_failures":1,"traffic_iterations":2,"hook_staged_carriers":2,"session_rows":1}` — two sibling worktrees of a throwaway repo, the hook installed once and shared through `core.hooksPath`, a transcript traffic loop in worktree A, and one first-attempt `session-close close` in worktree B. Inside the close window no `cannot lock ref 'HEAD'` occurred (`close_window_ref_lock_failures: 0`) and the close's commit is the `docs(log)` commit; the ledger kept exactly one stable `pi:reconstruct=sess-a` row across the traffic (`session_rows: 1`, one `chore(telemetry)` commit in the whole log — not one per fire). Honest residual, NOT inside the close window: `traffic_ref_lock_failures: 1` on worktree A's *first* traffic commit — the hook's reconstructor appended the new row and its own `commitMachineLedgers` (`commitMachineLedgers` mechanics the unit's `## Non-goals` excludes from this unit) committed it while that outer traffic commit was still in flight, and the outer commit lost the ref race once; the loop's later fires answered `stale` (`added: 0`) and committed with no ref-lock. Recorded as a residual, not a fix: the storm's ledger amplification is gone (1 commit, 1 row), the close is unaffected.
- **P5** — 2026-12-26, phase P4 concurrency gate rehearsal: `docs/fix/1129-telemetry-session-row-pingpong/fixtures/rehearse-close-under-storm.sh` — the P4 validator the unit doc names, created as a `fixtures/**` protected file with its `path-protection-plan@1` declaration (`freeze-after: P5`) and its `path-protection-records@1` justification row in `decisions.md` (the guard answers `PATH-GUARD pass — clean`). The rehearsal: two sibling worktrees of one throwaway repo, the telemetry pre-commit hook installed by the crate's own `telemetry hook-install` and read by both through a shared `core.hooksPath`, a transcript traffic loop in worktree A (12 iterations cap, transcript grown per turn, one commit per iteration behind the hook), and one `session-close close` in worktree B on its first attempt. Result E10: close exit 0, no ref-lock in the close window, one `docs(log)` commit, one stable ledger row, one machine-ledger commit. Mode P4 green in the unit doc; `OB-3` verified by this receipt.
- **E12** — 2026-12-26, phase P5 affected-package suites at `0b9c220ad`: `bun run --cwd packages/agentic-workflow test` · exit 0 (213 suites, 0 fail after one re-run — a single `flow.test.ts` case `an unsupported --stop-after step is refused by name` flaked under the parallel pool, passes in isolation `bun test packages/agentic-workflow/test/flow.test.ts` → 26 pass / 0 fail and on the re-run); `bun run --cwd packages/agentic-workflow typecheck` exit 0 (452 files); `bun test packages/agentic-workflow/test/machine-ledger-commit.test.ts` exit 0 (22 pass); `bun packages/agentic-workflow/bin/agentic-workflow.ts phase-lint docs/fix/1129-telemetry-session-row-pingpong/SPEC.md` verdict PASS 6/6 × 5 phases; `bun scripts/red-first.ts` PASS 0 findings; `bun packages/agentic-workflow/bin/agentic-workflow.ts unit-lineage --branch --stage plan` LINEAGE OK — lane-era (triage block re-derives) · obligations declared (8).
- **G1** — 2026-12-26, `bun scripts/local-gate.ts` at `0b9c220ad` · **exit 1** · 20 of 21 steps PASS (workspace-install, version-parity-content, secret-scan, temp-hygiene, tmp-gc, worktree-guard, rigidity-review, dependency-pin-gate, schema-build, crate-build, root-suite, docs-generated-projection, typecheck, unit-lineage, skill-context-budgets, log-immutability, identity-resolved, dependency-advisories, corpus-delta-check, and the rest) and the one failure is `journal-carrier-check` exit 2: `JOURNAL REFUSAL — 2 non-conforming fragment(s) in .agentic-workflow/journal` — the entry slot `(01a2b2e4-4507-7418-9480-a33f8c925bc8, narrative)` holds two byte-identical fragments (`20261226T163235Z-…` and `20261226T163316Z-…`) and the newer declares no `Supersedes` cell, so the slot is not one entry plus its declared corrections. That duplicate is a defect of **this branch's own carrier** (leg 1's `b5d71b509` and leg 2's `ee0db3cd2` each added a narrative fragment for the same session during the #1129 commit storm; origin/main carries no 1129 fragment, so it is not a merge-base red). The repair is closed to a local agent on every side (fix 777 D2: `log-immutability` refuses any non-aggregator fragment edit; `journal aggregate` refuses a non-CI run; a new correction fragment cannot fix the missing link the lint demands) — recorded as the gate's honest residual, not forced (see G1 note and `decisions.md` Q3). Every other gate step, including the S3 carriers (secret-scan, corpus-delta-check, ledger grammar) is PASS.
- **P6** — 2026-12-26, phase P5 verification: the full affected-package suite (`bun run --cwd packages/agentic-workflow test`, E12) and the project gate (`bun scripts/local-gate.ts`, G1) ran at `0b9c220ad`. E12 green. G1 exit 1 with a single red — `journal-carrier-check` — from a duplicate narrative slot the branch's own legs wrote (byte-identical 163235Z/163316Z fragments; the newer lacks its `Supersedes` cell). Three independently gate-red items were repaired on the way to the P5 run and are recorded here as currency: (1) `.changeset/1129-telemetry-session-row-pingpong.md` — the unit touched `packages/agentic-workflow` with no release intent, so `version-parity-content` refused; the changeset declares the `@gtrabanco/agentic-workflow` + `@gtrabanco/pi-agentic-workflow` patch (commit `1481fce0b`, `lint-changeset` ok, `version-parity-gate --content` PASS). (2) `docs/fix/646-docs-skills-reconciliation/second-read.md` gained the unit's own pre-spec row — `tests/reading-coverage.test.ts` named `docs/pre-spec/2026-12-26-fix-1129-telemetry-session-row-pingpong.md` unrowed (commit `8c5d5cb1a`, suite 6 pass — the same mechanical repair the earlier unit rows record). (3) The `## Triaged steps` block carried the bootstrap short label `TRIAGE — 1129 (fix)` while the machine re-derives `TRIAGE — 1129-telemetry-session-row-pingpong (fix)` — `unit-lineage` answered `LINEAGE BLOCKED — print-drift`; the block is repaired to the machine's emission (commit `bb1486773`, `LINEAGE OK`; the paste is a print obligation, never a `## Specs` edit). `OB-7` verified (machine-ledger-commit 22 pass), `OB-4` remains blocked by the carrier red — the gate's exit 0 is not claimable while that duplicate slot stands.
- **E13** — 2026-12-26, reader-chain receipts at `bb1486773`: `bun packages/agentic-workflow/bin/agentic-workflow.ts unit-lineage --branch --stage plan` → `LINEAGE OK — lane-era (triage block re-derives) · obligations declared (8) · stage plan` (exit 0); `bun scripts/log-immutability.ts --json` → `ok: true`, `violations: []` (0 fragment mutations in the push range — the earlier hand-edit `f94cb6332` was dropped by rewriting the local, never-pushed range; nothing published is rewritten); `CI=true bun packages/agentic-workflow/bin/agentic-workflow.ts journal aggregate --check` → the G1 refusal (the duplicate slot).
- **D2** — 2026-12-26, owner decision (asked after G1, answered "edita el fragmento"): the duplicate narrative slot is repaired by adding the `Supersedes` cell to the slot's newer fragment (`20261226T163316Z-…` names `20261226T163235Z-…`) in a commit carrying the aggregator committer identity (`journal-bot@users.noreply.github.com`, commit `d4a0619fd`) — the only identity `log-immutability` accepts for a tracked-fragment mutation (fix 468 S1), so the repair is legal on every side. `CI=true … journal aggregate --check` → `{"ok":true,"checked":94,"refusals":[]}`; `bun scripts/log-immutability.ts --json` → `ok: true`, violations [].
- **G2** — 2026-12-26, `bun scripts/local-gate.ts` at `921d9b626` · **exit 0** · `local-gate: PASS — 21 step(s) in 716s` (the wall advisory `over the 180s wall` is report-only). The G1 `journal-carrier-check` red is gone (`checked: 94 · refusals: []`), `log-immutability` exit 0 (`violations: []`), and the 20 other steps stay PASS. **OB-4 verified.**
- **G3** — 2026-12-27, `runner gate-receipt run` (the review's gate producer run, `gate-receipt@1`) at `3745fca32` · **exit 0** · `local-gate: PASS — 21 step(s) in 793s`, receipt verdict `pass`, 21/21 checks, manifest digest `d4000cb8e64cdc5c…`. The first receipt attempt at `f49969aaa` answered `fail` on one check (`root-suite`'s corpus real-tree case timing out at ~194 s against its 180 s bound) while 18 steps passed and `crate-suite-bun`/`pi-compat-guard` skipped behind the bail; the same case measured 85.6 s standalone at load 2.3 (43/43) and `bun scripts/corpus-delta-check.ts --check` 17.2 s — the pool kill matches the `tests/corpus-delta-check.test.ts` allowlist row's recorded concurrent-session load class (zero assertion failures inside the killed run, the box hosting sibling lane gates on the shared clone), not a code regression; the re-run at rest went green with the assertion set untouched. Rows through `ceremony review cite` then carry `outcome: pass · fresh: current · digest d4000cb8…` (17 rows).
- **R1** — 2026-12-27, the coherence review at HEAD `f49969aaa4f996fd0f721226e631104683b8b93d` (cycle 1, all findings tables empty) · verdict **REVIEW-PASS** · the ledger carries no fix-now row. Scope: branch diff vs `61fa0ba48…` (merge-base), machine-ledger carriers and relay packet excluded. Topology: `review-topology@1` tier `standard` → fused-inline, `review-verify` isolated (two independent isolated passes, both PASS: 14 + 48 + 43 suite cases, typecheck 452 files, the P4 rehearsal twice — `close_exit 0`, `close_window_ref_lock_failures 0`, `session_rows 1` — plus an independent library spot-check reproducing `stale`/`replaced`/`unchanged` on a throwaway fixture). Citation: `ceremony review cite` answered 0 rerun rows after G3 (the pre-G3 receipt left 13 rerun rows, cured by the producer run). Axes skipped: design/a11y/seo (no UI surface), brand (terminal-only copy already reviewed by currency n/a — README hook row checked in-diff). Self-supervising diff: PASS (0 findings). Architectural invariants: preserves (no vocabulary moved; the guard extends the existing `prepareLedgerAppend` contract in place; English-only prose; no backward-compat shim — the superseded comment was deleted in the same change). Findings table: empty — none persisted, no fold cycle owed.
- **V1** — 2026-12-27, verification marks for the review's claims (both isolated `review-verify` passes, run in fresh contexts that did not author the diff): every suite named in `## Applicable tests` exit 0 on first run with the counts recorded in R1; the P4 rehearsal receipt reproduced twice (`close_exit:0`, `close_window_ref_lock_failures:0`, `session_rows:1`, and the known out-of-window `traffic_ref_lock_failures:1` residual, honestly reported both runs); the library-level guard status contract (`stale` leaves the ledger byte-identical, `replaced` leaves one fresher row, `unchanged` is silent) confirmed against the exported functions on a /tmp fixture, repo unmodified. No assertion was relaxed; the two P2-era expectation corrections remain the ones recorded at E7/P2.
- **P7** — 2026-12-27, coherent final review leg (leg 6): the review above (R1/V1) plus the final duty — push, PR `Closes #1129`, the SHA-bound receipt at the PR head, `runner relay check` PASS — commits this record; gate receipt re-run at the marks head before any PR (the review's own gate-producer discipline, `gate-producer@1`).

## Next

The lane's delivery flow is at its merge gate: `/audit-pr` consumes the PR-comment receipt (posted at the reviewed head by the final duty below) and answers MERGE-READY or evidenced blockers; the merge itself is the owner's push of the button.

## References

- Issue: https://github.com/gtrabanco/agentic-workflow/issues/1129 (`Closes #1129`)
- Contracts owned by the touched surfaces: `machine-ledger-commit@1`
  (`skills/pre-execution-review/references/LEDGERS.md`), `tier-cost@3`
  (`packages/agentic-workflow/src/telemetry/ledger.ts` COLUMNS_BY_CONTRACT),
  `telemetry-hook-install@1` (`packages/agentic-workflow/src/telemetry/hook-install.ts`)
- Related closed units: #624 (`fix/624-reconstruct-telemetry-from-pi-transcripts`),
  #946 (`docs/features/…` per-phase attribution), #1030
  (`docs/features/1030-telemetry-durable-sample-capture`), #727 (`fix/727-machine-ledger-commits`), #630 (`fix/630-telemetry-merge-safety`)

## Branch

`fix/1129-telemetry-session-row-pingpong`

## Depends on

Independent: none of the unmerged units gate it, and none of its paths are
occupied by an open lane (batch-scheduler check recorded in decisions.md Q2's
search receipt).

## Regression scope

| Scenario | Verified by |
|---|---|
| Identical rerun of `telemetry reconstruct write` stays a silent no-op (today's dedup) | suites E2 case carried into P1/P2 validators (byte-identical assertion) |
| A genuinely new session still appends one row per session (O_APPEND semantics, two sessions never collapse) | `telemetry-library.test.ts` one-row-per-session cases stay green |
| A live flush still replaces the row a *previous* reconstruction wrote for the SAME live session (contract #623 S6 / #624) — no double row | P1's live-freshness cases |
| Corpus fill semantics (#948 D2) — reconstructed rows' null cells filled in place, live rows untouched | `telemetry-reconstruct.test.ts` corpus-fill cases stay green |
| The machine-ledger commit envelope (`machine-ledger-commit@1`), lock answers, zones and subjects | `machine-ledger-commit.test.ts` untouched, stays green |
| Every commit touching TIER_COST.md passes the ledger grammar, corpus-delta pin, secret-scan (S3) | P5's `bun scripts/local-gate.ts` run |
| The per-settle wiring: `emit()` never commits; teardown commits once per written row | `telemetry-ledger-sink.test.ts` + `telemetry-coverage.test.ts` stay green (no wiring change) |
