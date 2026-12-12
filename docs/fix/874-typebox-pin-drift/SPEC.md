---
type: fix
scope: xs
ac-hash: 3783ce34fc204cd34d8f83fca612161e60318fee6cd4b3a75ba23d41649d67a1
---

# fix/874-typebox-pin-drift

> The runner crate's `typebox` pin (`1.4.7`) is behind the registry's latest
> (`1.4.8`). The drift lands as one deliberate `fix(deps)` unit: the pin moves,
> the lock rides the same commit, and the release intent carries the notes
> window the watch named but did not read.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"qwen4-35b-a3b","version":"qwen4-35b-a3b"},"reasoning_effort":"medium"}
```

## Issue

`#874` — tracked issue in the project's forge. The PR must close it via
`Closes #874` in the body (the implementation commit carries the footer).

## Specs

**S1 — the drift the watch named.**
> "`@gtrabanco/agentic-workflow` pins `typebox` at **1.4.7**,
> but the registry published **1.4.8**."

**S2 — the delivery shape and the parity rule.**
> "**The fix is a deliberate `fix(deps)` PR**: bump the pin and the package
> version together, with the CHANGELOG companion row — the rule lives in
> `docs/workflow/PACKAGES.md` (Version bumps)."

**S3 — never an automation side effect.**
> "Nothing is bumped automatically — dependency upgrades are never side effects
> of other work."

**S4 — read the window's notes and record what mattered.**
> "Release notes: https://github.com/sinclairzx81/typebox/releases
> Read the release notes that cover this window before bumping, and record in
> the PR which changes matter here and which do not: the watch names the
> version that moved, not what it changed."

**S5 — the watched manifest.**
> "Watched manifest: `packages/agentic-workflow/package.json`"

**S6 — the closure trace.**
> "Resolve by closing this issue from that PR (a `Closes` footer keeps the trace).
> Repository: gtrabanco/agentic-workflow"

## Impact

- `packages/agentic-workflow/package.json` — the `typebox` pin `1.4.7` →
  `1.4.8`. No other field changes; no dependency added or removed.
- `bun.lock` (root, the workspace's one lockfile) — the resolved artifact and
  its integrity ride the same commit, so `bun install --frozen-lockfile` stays
  installable. `bun install --lockfile-only` on the bumped manifest answers a
  two-line diff (the importer's pin and the `typebox` entry) — measured in a
  `mktemp -d` fixture before the live tree was touched (E5).
- `.changeset/874-typebox-pin-bump.md` — new; the release intent for the crate
  (`@gtrabanco/agentic-workflow`: patch) and the S4 window record.
- `docs/ROADMAP.md` `## Fixes` row (written through the crate's `roadmap fixrow`, never by hand), `docs/generated/` projections that read the unit tree.
- Consumers: the crate imports `typebox` lazily from exactly two modules
  (`src/doc/envelope.mjs:34,43,45`, `src/doc/structure-schema.mjs:15,17`) and
  builds only `Type.Object/String/Integer/Number/Boolean/Literal/Union/Array/
  Tuple/Record/Unknown/Null` plus `Compile` — no `$ref`, `$id`, `$dynamicRef` or
  `$dynamicAnchor` anywhere in `src/` or `test/` (E4), so the release's only
  behavioural surface is unreachable. No skill, template or package README
  states the typebox version, so no prose stops being true.

## Retirements

None — the change only moves a value. It supersedes no surface: the pin is a
value, not a contract, and the previous version leaves no helper, flag or doc
behind. The one narration that names an older number is another unit's frozen
ledger of what it read at its own cut (`docs/fix/484-chore-deps-pin-drift/`),
which is never rewritten.

## Non-goals

- The `--pins` gate's default wiring. `scripts/version-parity-gate.mjs`
  resolves `packageDir` to `PACKAGE_DIR` (the Pi package) when `--package` is
  absent, and `scripts/local-gate.mjs` runs it flagless, so the crate's pins
  are checked only when a caller passes the flag — while the script's own
  header says "by default every package under `packages/` is checked".
  **does-not-affect** this unit's deliverable (the drift is caught by
  `pin-watch` and by `--pins --package packages/agentic-workflow`); it
  **affects** the premise S1 quotes. Recorded for the owner — a pre-existing
  gate gap, deliberately not repaired here.
- A manual `version:` bump of the crate: D-40-14 keeps one train version across
  the four packages (`scripts/unit-doc-contract.test.mjs:442` enforces it) and
  the release train stamps every version at cut from the changeset (PE-004).
  Bumping one package by hand would break the train invariant, not satisfy S2.
- Any other pin: pin-watch reports this one drift on the crate (a second drift
  for `@gtrabanco/pi-nan-provider` at issue #875 exists but is out of scope).
  A dependency upgrade is never a side effect of unrelated work (S3).

## Risk tier

Computed by the crate's own classifier over this unit's declared paths at the
cut, copied verbatim, never written from memory.

- **Cut verdict** — `standard` (`reason_kind: executable-content` — 1 path
  carries executable content: `packages/agentic-workflow/package.json`) ·
  **Task Size** — `understood: true`, `contained_risk: contained`,
  `resumable_from_diff: true`, `ceremony: unit-doc`, `verification: gates` ·
  **signals** — `[]`
- **Named high-risk item** — none — not a high-tier unit

## Acceptance criteria

- **AC1 (S1)** — the crate's `typebox` pin names the registry's latest release
  and the drift reproducer turns green: `bun scripts/pin-watch.mjs --check` prints
  no `drift: @gtrabanco/agentic-workflow · typebox` line (the remaining DRIFT
  line for `@gtrabanco/pi-nan-provider` is issue #875, out of scope), and
  `bun scripts/version-parity-gate.mjs --pins --package packages/agentic-workflow`
  exits 0 (both showed drift/rejection at the cut, E1/E2b).
- **AC2 (S2)** — the release intent declares the crate and the content half
  accepts it in place of a manual bump:
  `bun scripts/lint-changeset.mjs .changeset/874-typebox-pin-bump.md` exits 0
  and `bun scripts/version-parity-gate.mjs --content --base origin/main`
  exits 0.
- **AC3 (S3)** — the drift lands only through this unit's own commits: the
  branch diff is the pin, the lock, the changeset and the unit's docs, and no
  other work is folded in — `git diff --stat origin/main...HEAD` names exactly
  those paths.
- **AC4 (S4)** — the window is read and its record separates what matters from
  what does not: the changeset body names the 1.4.7→1.4.8 surface change
  (the fast path for `IsUrl` — a regex pre-filter for strings ≤ 1024 chars with
  `URL.canParse` still deciding — an optimization, not a semantic change, and the
  version bump in `package.json`) and states that the crate reaches none of it.
- **AC5 (S5)** — the bumped manifest is the crate's and the lock agrees with
  it: `rg -c '"typebox": "1.4.8"' packages/agentic-workflow/package.json`
  matches 1, `rg -c 'typebox@1\.4\.8' bun.lock` matches 1, and
  `bun install --frozen-lockfile` exits 0.
- **AC6 (S6)** — the trace exists:
  `git log -1 --format=%B | rg -c 'Closes #874'` matches 1 on the
  implementation commit.

## Future

none — nothing was deferred. The `--pins` default wiring is a pre-existing gate
gap recorded for the owner under Known pre-existing issues, not a deferred row of
this unit.

## Future cost

| Standing obligation | Who it binds |
|---|---|
| A pin bump is only ever a deliberate `fix(deps)` unit with its release intent — never a side effect of unrelated work | every future dependency bump |
| The crate's `typebox` surface stays the `Type` builders plus `typebox/compile`; reaching for `$ref`/`$dynamicRef` helpers would put the one part of the library 1.4.8 rewrote into this crate's load path | future `doc` / schema work in the crate |

## Applicable tests

No new test — the change is a manifest value and its lock, and every rule it
must satisfy already has an owner-backed check. The derived set (the
`test-impact` hint over the two changed paths — its foreground run and the
retired-route correction recorded at E14 → verdict `targeted`, 10 suites) is:

- `scripts/pin-watch.test.mjs` — the drift evaluator that produced the finding
  (exact-pin drift, the local-sibling rule, partial pins; unchanged here).
- `scripts/version-parity-gate.test.mjs` — the content/pins matrix (unchanged).
- `scripts/workspace-lock-policy.test.mjs` — the lock-policy contract the
  refreshed lock must keep satisfying.
- `scripts/differential-baseline.test.mjs`, `scripts/normative-drift.test.mjs`,
  `scripts/gate-receipt.test.mjs`, `scripts/release.test.mjs`,
  `scripts/dependency-advisory-pass.test.mjs` —
  the release-intent, receipt and advisory paths the changed manifest feeds.
- `packages/agentic-workflow-schema/test/gate-receipt.test.mjs`,
  `packages/agentic-workflow-schema/test/verification-gates.test.mjs` — the
  schema package's contract suites the workspace lock resolves.
- `packages/agentic-workflow/test/doc.section-locator.test.mjs` — the crate's
  own consumer of the bumped runtime.

The differential (§6) is the crate suite at base vs head: no new failure is
allowed (E3 vs E9).

## Known pre-existing issues

- **`version-parity-gate --pins` defaults to the Pi package only** — the
  script's header and `docs/workflow/PACKAGES.md` both say every package under
  `packages/` is checked; `main()` does not, and `scripts/local-gate.mjs` runs
  it flagless, so a crate-only pin drift passes the wired gate.
  **does-not-affect** this unit's deliverable (the drift is caught by
  `pin-watch` and by `--pins --package packages/agentic-workflow`); it
  **affects** the premise S1 quotes. Recorded for the owner — a pre-existing
  gate gap, deliberately not repaired here.
- **Sibling drift on #875** — pin-watch also reports `@gtrabanco/pi-nan-provider`
  1.7.2 → 1.8.2 (separate issue #875, deliberate `fix(deps)` unit).
  **does-not-affect** this unit — out of scope.

## Tasks

- P1 — Cut the unit doc, both planning ledgers and the `## Fixes` row (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/874-typebox-pin-drift/SPEC.md` prints `verdict PASS`)
  (Implements: S1, S2, S3, S4, S5, S6)
- P2 — Move the pin in the crate manifest and refresh the root lockfile (validator: `bun install --frozen-lockfile` exits 0 and `rg -c 'typebox@1\.4\.8' bun.lock` matches 1)
  (Implements: S1, S5)
- P3 — Ship the release intent with the notes-window record (validator: `bun scripts/lint-changeset.mjs .changeset/874-typebox-pin-bump.md` exits 0)
  (Implements: S2, S4)
  - Relevant files: .changeset/874-typebox-pin-bump.md
- P4 — Verify the drift reproducers and the gate halves (validator: `bun scripts/pin-watch.mjs --check 2>&1 | rg -c 'drift:.*typebox'` matches 0 and `bun scripts/version-parity-gate.mjs --content --base origin/main` exits 0)
  (Implements: S1, S2, S3)
- P5 — Docs and state: roadmap row, projections (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0 and `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle` verdict PASS)
  (Implements: S1, S2, S6)

### Planning evidence

One row per Engineering claim (column order and vocabularies owned by
`skills/pre-execution-review/references/LEDGERS.md`).

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | registry | `typebox`'s latest published release is `1.4.8` (on npm), so the crate's pin at `1.4.7` is behind | `npm view typebox version` → `1.4.8` (E1) | current | O1, O2 |
| PE-002 | repository | the drift is real at the cut HEAD `077310410`: the crate pins `1.4.7` and the watch reports it | `packages/agentic-workflow/package.json` (`dependencies.typebox`); `bun scripts/pin-watch.mjs --check` → exit 1, `drift: @gtrabanco/agentic-workflow · typebox 1.4.7 → 1.4.8` (E1) | current | O1, O2 |
| PE-003 | repository | `version-parity-gate --pins` defaults to `PACKAGE_DIR` (Pi only) when `--package` is absent, and the local gate calls it flagless — so the crate's pins are only checked with an explicit `--package` | `bun scripts/version-parity-gate.mjs --pins` → PASS, 4 Pi pins (E2a) vs `--pins --package packages/agentic-workflow` → FAIL, `GATE REJECTION — dependency-pin-drift` (E2b) | current | O1, known pre-existing issue 1 |
| PE-004 | repository | a valid `.changeset/*.md` declaring the package satisfies the version-parity content half in place of a manual version bump, and the release train applies it at cut; D-40-14 keeps one train version across the four packages | `docs/workflow/PACKAGES.md:46-50`; `scripts/unit-doc-contract.test.mjs:442` (one train version); precedent `docs/fix/588-typebox-pin-drift/` D1 | current | O4, O7, S2 |
| PE-005 | repository | no deterministic emitter writes a single package's companion CHANGELOG row: the row is inserted only by `release.mjs apply` (the whole train) | `scripts/release.mjs` (`insertCompanionRow`, apply path only); `docs/fix/588-typebox-pin-drift/` PE-005 | current | O4 |
| PE-006 | tool-behaviour | `typebox` 1.4.8 changes no surface this crate reaches: two files differ from 1.4.7 (`build/format/url.mjs`, `package.json`), 0 added, 0 removed, and the crate imports only `Type` builders plus `typebox/compile` while using no `$ref`/`$id`/`$dynamicRef`/`$dynamicAnchor`/format (rg → 0 hits, E4) | npm tarball diff 1.4.7 vs 1.4.8 (E4); `rg -n 'IsUrl|Type\.Format|"format"' packages/agentic-workflow/{src,test}` → 0 hits (E4); `src/doc/envelope.mjs:34,43,45`, `src/doc/structure-schema.mjs:15,17` | current | O6 |
| PE-007 | registry | upstream publishes no GitHub release notes for this window: the `releases` API answers an empty array, so the recorded effect is the npm tarball diff | `gh api "repos/sinclairzx81/typebox/releases"` → `[]` (E4) | current | O4 |
| PE-008 | environment | the toolchain is complete in this worktree: bun `1.4.6-canary`, node `v26.13.0`; `bun install` provisioned the workspace and the crate suite runs on both runtimes | `bun install` (169 packages), `bun --version` (E8) | current | O6, O1, O2 |

### Obligations

One row per normative behaviour, compatibility invariant, affected use case and
required failure state (shape owned by
`skills/pre-execution-review/references/LEDGERS.md`).

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 | the crate's `typebox` pin never lags the registry's latest release | P1 | P2 | execute-phase | `bun scripts/version-parity-gate.mjs --pins --package packages/agentic-workflow` exits 0 | the E line quoting the run, replacing E2b's rejection | verified |
| O2 | S1 | the scheduled watch's drift reproducer turns green (the §2 frozen failure) | P1 | P4 | execute-phase | `bun scripts/pin-watch.mjs --check` prints no `drift: @gtrabanco/agentic-workflow · typebox` line | the E line with the output | verified |
| O3 | S3 | the bump arrives only as this unit's deliberate work — no schedule, hook or unrelated commit touches a pin | P1 | P2 | execute-phase | `git diff --stat origin/main...HEAD` names only the pin, `bun.lock`, the changeset and this unit's docs | the stat recorded at E15 | verified |
| O4 | S2, S4 | the release intent declares `@gtrabanco/agentic-workflow` and its body records the window: what changed and what does not reach the crate | P1 | P3 | execute-phase | `bun scripts/lint-changeset.mjs .changeset/874-typebox-pin-bump.md` exits 0 | the E line with the lint's output | verified |
| O5 | S5 | the bumped manifest is the crate's and the workspace lock resolves exactly that artifact, installable frozen | P1 | P2 | execute-phase | `bun install --frozen-lockfile` exits 0 and `rg -c 'typebox@1\.4\.8' bun.lock` matches 1 | the E line with both results | verified |
| O6 | regression scope | the crate's behaviour on 1.4.8 is unchanged: no new failure against the base commit | P1 | P4 | execute-phase | `bun test --timeout=30000 test/` in `packages/agentic-workflow` on both sides of the differential reports zero head-only failures on the same 1738-test total | the pair of E lines (base vs head) | verified |
| O7 | S2 | the version-parity gate's content half accepts the change without a manual version bump | P1 | P4 | execute-phase | `bun scripts/version-parity-gate.mjs --content --base origin/main` exits 0 | the E line with the gate's verdict | verified |
| O8 | S6 | the tracked issue is closed by the landing commit (a `Closes` footer keeps the trace) | P1 | P2 | execute-phase | `git log -1 --format=%B \| rg -c 'Closes #874'` matches 1 | the footer quoted at E16 | verified |

## Triaged steps

> Verbatim from `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-route
> --triage 874-typebox-pin-drift` after the doc was cut:

```
TRIAGE — 874-typebox-pin-drift (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .pi-web/relays/874-typebox-pin-drift
relay-next: create .pi-web/relays/874-typebox-pin-drift/ (charter → docs/fix/874-typebox-pin-drift/SPEC.md) then dispatch_relay(packet: ".pi-web/relays/874-typebox-pin-drift", leg: "1") · legs: 6 = 5 phases + 1 coherence review
```

The lane runs inline (owner's apply workflow, §4): no Relay packet is cut for
this unit and the `relay-next` addendum is not acted on; the review step is the
owner's external verification. The deterministic readers still run over the doc
— `phase-lint` (P1's validator), `roadmap-settle` and `docs-generate --check`
(P5's) — so it satisfies the same grammars a lane-cut doc does.

## Findings

No OPEN row: this unit carries no `review-change` or `triage-issue` run (§4
runs the surgery inline), so nothing here was persisted by either writer of the
`review-findings` truth class. The one advisory the verification surfaced — the
`--pins` default that never checks the crate — is a pre-existing gate gap
recorded under `## Known pre-existing issues` and in the handoff, not a finding
this unit owns.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-07, the issue, verbatim:
  ```
  `@gtrabanco/agentic-workflow` pins `typebox` at **1.4.7**,
  but the registry published **1.4.8**.

  Reported by the scheduled pin watch (`scripts/pin-watch.mjs`, feature 67
  AC2 / issue #219). The PR-time `version-parity-gate.mjs --pins` half fails
  the same drift once it reaches a PR; this is the early warning in front of it.

  **The fix is a deliberate `fix(deps)` PR**: bump the pin and the package
  version together, with the CHANGELOG companion row — the rule lives in
  `docs/workflow/PACKAGES.md` (Version bumps).
  Nothing is bumped automatically — dependency upgrades are never side effects
  of other work.

  Release notes: https://github.com/sinclairzx81/typebox/releases
  Read the release notes that cover this window before bumping, and record in
  the PR which changes matter here and which do not: the watch names the
  version that moved, not what it changed.

  Watched manifest: `packages/agentic-workflow/package.json`
  Resolve by closing this issue from that PR (a `Closes` footer keeps the trace).
  Repository: gtrabanco/agentic-workflow
  ```


- **E1** — 2026-12-07, `bun scripts/pin-watch.mjs --check` at base · exit 1 · `drift: @gtrabanco/agentic-workflow · typebox 1.4.7 → 1.4.8`, `VERDICT: DRIFT`.
- **E2a** — 2026-12-07, `bun scripts/version-parity-gate.mjs --pins` flagless · exit 0 · `VERDICT: PASS` — crate unchecked (PE-003).
- **E2b** — 2026-12-07, `bun scripts/version-parity-gate.mjs --pins --package packages/agentic-workflow` at base · exit 1 · `GATE REJECTION — dependency-pin-drift`.
- **E3** — 2026-12-07, `bun test --timeout=30000 test/` in a `git archive` copy of `077310410` in `/tmp` (typebox 1.4.7) · 1723 pass / 15 fail (711s).
- **E4** — 2026-12-07, the notes window from two npm tarballs in `/tmp`: 1419 files, 0 added, 0 removed, 2 changed — `build/format/url.mjs` (IsUrl fast path) + `package.json` (version). rg → 0 hits. Scratch removed.
- **E5** — 2026-12-07, the §3 lock fixture: `mktemp -d` mirror, pin set to 1.4.8; `bun install --lockfile-only` · exit 0 · two-line diff. Scratch removed.
- **E6** — 2026-12-07, `bun scripts/test-impact.mjs --paths packages/agentic-workflow/package.json bun.lock` · `verdict: targeted`, 10 suites.
- **E7** — 2026-12-07, `bun scripts/pin-watch.mjs --check` at head · exit 1 · no `drift: @gtrabanco/agentic-workflow · typebox` line (only #875 drift), `VERDICT: DRIFT` (O2).
- **E8** — 2026-12-07, `bun scripts/version-parity-gate.mjs --pins --package packages/agentic-workflow` · exit 0 · `VERDICT: PASS` (O1).
- **E9** — 2026-12-07, `bun test --timeout=30000 test/` at head (typebox 1.4.8) · 1729 pass / 9 fail (838s) — zero head-only failures vs base (O6).
- **E10** — 2026-12-07, `bun scripts/version-parity-gate.mjs --content --base origin/main` · exit 0 · `VERDICT: PASS` (O7).
- **E11** — 2026-12-07, `bun install --frozen-lockfile` · exit 0 · 2 packages installed; `rg -c'"typebox": "1.4.8"' package.json` matches 1 (O5).
- **E12** — 2026-12-07, `bun scripts/lint-changeset.mjs .changeset/874-typebox-pin-bump.md` · exit 0 · `ok 874-typebox-pin-bump.md` (O4).
- **E13** — 2026-12-07, `docs-generate` regenerated projection, `--check` verdict PASS; `roadmap-settle` verdict PASS, 0 violations.
- **P1** — 2026-12-07 20:28, unit doc + ledgers + roadmap fixrow · `e8bdc6af7`.
- **P2** — 2026-12-07 20:33, pin moves + lock refreshed + changeset · `96c3a2011`.
- **P3** — 2026-12-07 20:40, projection regenerated · `2ab43c2c7`.
- **L2** — 2026-12-08, owner apply-request, verbatim: "Apply to this repository: triage and fix those that deserve to fix but understand the context before fix and check you haven't broke another different thing, if you have done, start the loop again until you fixed full symbol/related stuff" — state resolved it to **fix findings / repair**: one correction batch over the 2026-12-08 `EXTERNAL VERIFY` receipt's blockers B1–B4 ([external-verify.md](external-verify.md)).
- **E14** — 2026-12-08, `bun packages/agentic-workflow/bin/agentic-workflow.mjs test-impact --paths packages/agentic-workflow/package.json bun.lock` · exit 0 · `TEST IMPACT — targeted`, `suites (10)` — the identical set E6 records; E6's cited `bun scripts/test-impact.mjs` route answers `error: Module not found "scripts/test-impact.mjs"` (retired by #858 before the cut), so this line supersedes E6's command and the Applicable tests section now cites the crate entry (B1).
- **E15** — 2026-12-08, `git diff --stat origin/main...HEAD` · exit 0 · `9 files changed` — the pin, `bun.lock`, the changeset, this unit's doc, this unit's external-verify receipt, the `## Fixes` row, `docs/generated/units.md` and this unit's two journal fragments; nothing else (O3; the path set is the judged outcome).
- **E16** — 2026-12-08, `git log -1 --format=%B 96c3a2011 | rg -c 'Closes #874'` · exit 0 · `1`; the footer verbatim: `Closes #874` (O8).
- **E17** — 2026-12-08, the correction batch RED→GREEN for B2/B4, foreground. RED: O6's validator claimed "the same pass/fail count" while the fresh pair answers base 1723 pass / 15 fail vs head 1729 pass / 9 fail, and the regression row claimed pin-watch "exit 0" while it exits 1. GREEN: O6's reworded validator re-run on both sides — a `git archive` copy of `077310410` in `mktemp -d` (scratch, removed) · 1723 pass / 15 fail, head · 1729 pass / 9 fail, same 1738-test total, **zero head-only failures** (the 6 base-only failures are the scratch's environment class); the regression rows now state the observed outcomes — `--pins --package packages/agentic-workflow` · exit 0, pin-watch · exit 1 with no `typebox` drift line (O6, O1, O2).
- **E18** — 2026-12-08, the batch's own induced defect, found by `local-gate` and fixed in the same batch: re-pointing the Applicable tests citation to `bin/agentic-workflow.mjs` put the literal `n/a` (`bin/agentic`) inside that section body, which `unit-route`'s triage scan (`/n\/a/i` over `## Applicable tests`) reads as `tests: n/a` — `Steps` lost `tests`, `Skipped` gained `tests: tests n/a`, and `unit-lineage` answered `triage block currency failed — differing line(s): Steps: Skipped:` (the relay-path lines the rederivation also shows are outside the check's three compared lines and env-dependent, pre-existing). RED at `feb9efefc`; GREEN after the section named the hint and points at E14's runnable command: `unit-lineage --branch --stage plan` · exit 0 · `LINEAGE OK — lane-era (triage block re-derives) · obligations declared (8)`, the three compared lines byte-identical to the pasted block, section `n/a` count 0, `phase-lint` · `verdict PASS`, fingerprint `8da100ba…` unchanged. This line also supersedes E14's closing clause: the section no longer carries the crate-entry path (the path itself is what trips the scan).
- **G1** — 2026-12-08, `env -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MAX_REQUEST_CHARS -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MODEL -u NAN_API_KEY bun scripts/local-gate.mjs` at `e2e17b88f` · **PASS — 22 step(s) in 538s** — every step green, root-suite (`exit 0 in 233s`), both crate suites, `unit-lineage`, `docs-generated-projection`, `log-immutability` and `identity-resolved` included; the session's embedding/NAN variables stripped the way unit 777's G5 did, so the crate suites judge the tree and not the ambient env.
- **E19** — 2026-12-08, `runner dimension-regression --base ca8efc963` (run via the crate entry `bun packages/agentic-workflow/bin/agentic-workflow.mjs dimension-regression`) at head · exit 0 · `verdict: clean` — the push range touches one review surface (`skills/review-perf/SKILL.md`, the Evidence source section unit 870 wired in via the merge from main); 22 dimensions base and head, no regression. This line is the reverification evidence the evolution-regression gate reads.
- **P4** — 2026-12-08, the external-verify correction batch (B1–B4) plus its own induced `n/a` repair — claims reworded/re-pointed, evidence E14–E18 appended, the receipt and the session fragment landed · `feb9efefc`, `e2e17b88f`.

## Next

The unit is built and its reproducers, gate halves and differential are green
(E7–E15); it hands back for the owner's external verdict over `HEAD`.

## References

Issue [#874](https://github.com/gtrabanco/agentic-workflow/issues/874) · the same
package's previous bump, [#588](https://github.com/gtrabanco/agentic-workflow/issues/588)
(`1.4.6` → `1.4.7`) and [#484](https://github.com/gtrabanco/agentic-workflow/issues/484)
(`1.4.5` → `1.4.6`) and [#425](https://github.com/gtrabanco/agentic-workflow/issues/425)
(`1.4.3` → `1.4.5`) · the watch that filed it, issue
[#219](https://github.com/gtrabanco/agentic-workflow/issues/219)
(`scripts/pin-watch.mjs`, feature 67 AC2) · `docs/workflow/PACKAGES.md`
(Version bumps).

## Branch

`fix/874-typebox-pin-drift`

## Depends on

none — independent.

## Regression scope

| Scenario | Verified by |
|---|---|
| The crate's `doc` envelope and index schemas still build and validate on 1.4.8 (the only `typebox` load path) | `bun test --timeout=30000 test/` in `packages/agentic-workflow` — zero head-only failures at head against the base run at a `git archive` copy of `077310410` in `/tmp`, same 1738-test total (E3/E9, O6) |
| The rest of the crate suite is unchanged by the bump — no new failure, no newly-skipped case | the base-vs-head differential at `/tmp` (O6) |
| A fresh checkout stays installable from the committed lock | `bun install --frozen-lockfile` at the repo root exits 0 (O5) |
| The sibling packages' pins that live in the same lock are untouched | `git diff origin/main...HEAD -- bun.lock` touches only the `typebox` entry (O3, E5) |
| The release train still reads the crate's intent | `bun scripts/release.mjs plan` lists the new changeset and resolves without breaking the plan (O4) |
| The wired pin gate and the scheduled watch still agree | `bun scripts/version-parity-gate.mjs --pins --package packages/agentic-workflow` exits 0, and `bun scripts/pin-watch.mjs --check` prints no `drift: @gtrabanco/agentic-workflow · typebox` line — it still exits 1 on the out-of-scope #875 drift (O1, O2) |