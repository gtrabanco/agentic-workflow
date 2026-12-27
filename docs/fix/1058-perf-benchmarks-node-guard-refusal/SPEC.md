---
type: fix
scope: small
roadmap_summary: the perf-benchmarks node invocation refuses cleanly on stderr without resolving a `bun:` module, and its suite spawns bun first with a documented fallback — the remote node leg is green without weakening the policy.
---

# fix/1058-perf-benchmarks-node-guard-refusal

> One-line: a bare `node` run of `scripts/perf-benchmarks.mjs` dies in the ESM
> loader on a `bun:` import before any refusal can print, and
> `tests/perf-benchmarks.test.mjs` spawns its bench with `process.execPath` — so
> the node CI leg fails every bench case. The bench now refuses a bare `node`
> cleanly on stderr (exit 2 with the usage block) before lazily resolving the
> crate module that imports `bun:sqlite`, and the suite resolves bun first with
> the documented fallback to the current runtime. Both files stay `.mjs`
> (issue #1045 owns the TypeScript conversion).

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@3
grammars: {"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"deepseek-v4-flash"},"reasoning_effort":"medium"}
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

`#1058` — tracked issue in the project's forge, label `bug`, triaged inline by
the owner's local-minimal apply workflow (2026-12-19). The PR closes it via
`Closes #1058`.

## Specs

**S1 — the remote node leg reds on perf-benchmarks and the refusal path crashes.**
> ### What happened
>
> The remote gate (`root-suite.yml`, node leg) fails at `tests/perf-benchmarks.test.mjs` with 4 assertion failures, all the same shape:
>
> - `AssertionError [ERR_ASSERTION]: --check refused the shipped catalogue:` wrapping
> - `Error [ERR_UNSUPPORTED_ESM_URL_SCHEME]: Only URLs with a scheme in: file, data, and node are supported by the default ESM loader. Received protocol 'bun:'`
>
> ### Root cause
>
> Fix 975 (`ddbce5b99`, 2026-12-16) hardened `scripts/perf-benchmarks.mjs`'s invocation guard: a bare `node` invocation is refused (stderr: "`node` is the fallback runtime … Run: `bun scripts/perf-benchmarks.mjs --check`"), and the refusal path itself crashes under node with `ERR_UNSUPPORTED_ESM_URL_SCHEME` because the guard's creative-error form imports a `bun:` module before printing.
>
> But `tests/perf-benchmarks.test.mjs` still spawns the bench with **`process.execPath`** (its `bench()` helper, spawnSync node) — so on the node CI leg every `--check`-driving case gets the refusal (exit 1, expected 0/2) and fails. Under bun the identical suite passes 16/16.
>
> ### Why it was never seen
>
> `main`'s last CI run predates the fix (green at `36c1e4916`, 2026-11-30); the commit landed 2026-12-16 and only branch runs happened after. Reproduced byte-identically in a clean `git archive` of `origin/main`'s tip (`node scripts/perf-benchmarks.mjs --check` → exit 1) — pre-existing, exposed the first time a branch (PR #1056) ran the remote gate.
>
> ### Suggested fix (owner to decide)
>
> Either (a) the suite's `bench()` helper resolves `bun` first (mirroring the repo's bun-first rule at spawn time) or pins `BUN` like other suites do, or (b) the bench's invocation guard keeps its refusal but prints it without importing a `bun:`-scheme module, so a node invocation fails cleanly with exit 2 and the usage block. (a) fixes the suite, (b) fixes the guard's crash; both together would keep `node --test` green without weakening the policy.

**S2 — the owner's local-minimal directive and hard limits.**
> Apply the fix for issue #1058 in local-minimal mode. The frozen-failure reproducer is `node scripts/perf-benchmarks.mjs --check` → exit 1 and the guard crash (already failing on main; that red suite is the red test, do not edit it: IR3). Files: `scripts/perf-benchmarks.mjs` (refusal to stderr without importing `bun:` at the top — lazy or reordered) and the test's spawn (bun if available, documented fallback). HARD LIMIT: stay in `.mjs`; #1045 owns the conversion. Create the PR at the end. (owner, translated from Spanish)

## Acceptance criteria

- **AC1 (S1, S2)** — a bare `node` invocation of `scripts/perf-benchmarks.mjs`
  refuses cleanly on stderr with exit 2 and the usage block, with no
  `ERR_UNSUPPORTED_ESM_URL_SCHEME` / `bun:` loader crash: the guard runs before
  any module that imports `bun:sqlite` is resolved (lazy/reordered import).
- **AC2 (S1, S2)** — `tests/perf-benchmarks.test.mjs` resolves bun first for
  spawning the bench (`AGENTIC_WORKFLOW_BUN` or a `bun --version` probe) with
  the fallback to the current runtime documented in place, so the suite is green
  under both `node --test tests/perf-benchmarks.test.mjs` and
  `bun test tests/perf-benchmarks.test.mjs` without touching an assertion.
- **AC3 (S1)** — the bun path is unchanged: `bun scripts/perf-benchmarks.mjs
  --check` still exits 0 with the same check line, `--check`/`--list`/`--scan`
  match a base-commit copy byte for byte, and `--smoke --json` keeps the same
  schema, case id set and exit code (its timing fields vary by nature).
- **AC4 (S2)** — the hard limit holds: no `.ts` conversion lands in this unit
  (#1045 owns it) and the diff names only the script, the suite, this unit doc,
  the writer-owned roadmap projection (`docs/ROADMAP.md`,
  `docs/generated/units.md`) and the session journal fragment.

## Impact

- `scripts/perf-benchmarks.mjs` — adds the bare-`node` invocation refusal to
  stderr (exit 2 plus the usage block) before any bun-only module resolves, and
  moves the `storePath` import from the static import list to a dynamic
  top-level import after the guard. Every bun-mode behaviour (`--check`,
  `--list`, `--scan`, run/`--smoke --json`) is otherwise untouched.
- `tests/perf-benchmarks.test.mjs` — the `bench()` helper resolves the bun
  launcher first (`AGENTIC_WORKFLOW_BUN` or `bun --version`), falling back to
  `process.execPath` with the fallback documented beside the helper; every
  assertion stays byte-identical (IR3).
- Consumers: the root suite's node leg (`node scripts/local-gate.mjs`, which
  runs on a CI job that installs bun via `oven-sh/setup-bun`) and any local
  `node --test tests/perf-benchmarks.test.mjs` run. `scripts/local-gate.mjs`
  never composes the bench into a step (unchanged and pinned by the suite).
- `docs/ROADMAP.md` and `docs/generated/units.md` — written only through
  `runner docs-generate` (the unit doc's `roadmap_summary` syncs the row and the
  generated projection carries the unit's row); no hand edit.
- What stops being true: "a node invocation of the bench crashes before its
  refusal prints" and "the suite always spawns `process.execPath`".
- Ask before touching something live: nothing — the change is a read-only
  script guard and a test spawn helper; no shipped package, skill or gate step
  changes.

## Surfaces

- `scripts`
- `tests`
- `docs`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `scripts/perf-benchmarks.mjs` CLI invocation | bare `node` is refused on stderr (exit 2 + usage) before any `bun:` import resolves; bun runs unchanged | `scripts/perf-benchmarks.mjs` guard + lazy `storePath` import |
| `tests/perf-benchmarks.test.mjs` `bench()` helper | spawns the resolved bun runtime first, falls back to `process.execPath` with the fallback documented | `tests/perf-benchmarks.test.mjs` |
| `node scripts/local-gate.mjs` (CI node leg) | the root suite spawns the bench under bun (installed by CI), so the node test runner is green | `.github/workflows/root-suite.yml` + the suite helper |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| error states | the bench's bare-`node` invocation | covered — clean stderr refusal plus the usage block, exit 2; no loader crash |
| observability | the refusal and the suite helper | covered — the refusal names the bun command form and prints usage; the helper's fallback is documented beside it |
| security-by-default | — | `n/a` — no input validation, auth, secret or dependency surface changes |
| a11y, i18n-and-copy | committed artifacts | covered — every committed artifact stays English; no user-facing UI surface |

## Retirements

- The static top-level `storePath` import in `scripts/perf-benchmarks.mjs:47`
  is retired in favour of a dynamic top-level import after the runtime guard —
  the static import resolved `store.mjs` → `sqlite.mjs` → `bun:sqlite` before
  the script body could print its refusal.
- The unconditional `process.execPath` spawn in `tests/perf-benchmarks.test.mjs`
  is retired in favour of a bun-first runtime resolution with the documented
  fallback.

Nothing else is removed; no package surface or gate step is retired.

## Non-goals

- No TypeScript conversion of `scripts/perf-benchmarks.mjs` or the test suite:
  the hard limit leaves the `.mjs` files as they are and #1045 owns the
  conversion.
- No weakening of the bun-only policy (the bench still refuses bare `node`; the
  refusal is simply printable instead of crashing in the ESM loader).
- No change to any assertion, case count or fixture in
  `tests/perf-benchmarks.test.mjs` (IR3).
- No changeset: no package surface moves.

## Risk tier

```json
{
  "contract": "risk-tier-verdict@1",
  "tier": "standard",
  "reason": "2 path(s) carry executable content: scripts/perf-benchmarks.mjs, tests/perf-benchmarks.test.mjs",
  "reason_kind": "executable-content",
  "task_size": {
    "understood": true,
    "contained_risk": "contained",
    "resumable_from_diff": true,
    "ceremony": "unit-doc",
    "verification": "gates"
  },
  "signals": [],
  "paths": {
    "changed": [
      "scripts/perf-benchmarks.mjs",
      "tests/perf-benchmarks.test.mjs",
      "docs/fix/1058-perf-benchmarks-node-guard-refusal/SPEC.md"
    ],
    "escalating": [
      "scripts/perf-benchmarks.mjs",
      "tests/perf-benchmarks.test.mjs"
    ],
    "inert": [
      "docs/fix/1058-perf-benchmarks-node-guard-refusal/SPEC.md"
    ]
  }
}
```

- **Tier** — `standard` · **Task Size** — `understood · contained · resumable-from-diff`
- **Named high-risk item** — none — not a high-tier unit.
- The owner runs this unit through the local inline apply workflow, which
  substitutes the `review-change` leg with the owner's own external verification
  (no self-approval).

## Future

none

## Future cost

- The bench depends on bun through `bun:sqlite`; any future bun-only module
  added to its import graph must be resolved after the runtime guard (dynamic
  import or a reordered early refusal), never as a static top-level import.
- A suite that spawns `scripts/perf-benchmarks.mjs` must resolve bun first with
  a documented fallback, mirroring this suite's helper; spawning
  `process.execPath` directly will hit the refusal under the node leg.

## Known pre-existing issues

- Issue #1058 itself — the frozen failure this unit repairs; `affects` this
  unit by definition.
- A host with no `bun` at all: the suite's documented fallback spawns
  `process.execPath` (node), which then hits the bench's deliberate refusal —
  this is the intended policy, and the CI job always installs bun
  (`oven-sh/setup-bun`), so the fallback never decides the CI verdict.
  `does-not-affect` this unit's acceptance.
- Issue #1045 owns the TypeScript conversion of `scripts/`; this unit stays in
  `.mjs` and never collides with that conversion. `does-not-affect` this unit.

## Triaged steps

> Verbatim from `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261218.2 unit-route --triage 1058-perf-benchmarks-node-guard-refusal` after the doc was cut:

```text
TRIAGE — 1058-perf-benchmarks-node-guard-refusal (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/1058-perf-benchmarks-node-guard-refusal
relay-seam: ask (relay.seam; absent = relays) — the question stays open
relay-next: create .agentic-workflow/relays/1058-perf-benchmarks-node-guard-refusal/ (charter → docs/fix/1058-perf-benchmarks-node-guard-refusal/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 1058-perf-benchmarks-node-guard-refusal P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/1058-perf-benchmarks-node-guard-refusal/status.md then agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/1058-perf-benchmarks-node-guard-refusal", leg: "1") as the final action · legs: 6 = 5 phases + 1 coherence review · final duty (coherence-review leg): push the branch, open the PR with `Closes #<issue>` and the unit doc as verification record, post the `/review-change` receipt at the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, and run `runner relay check 1058-perf-benchmarks-node-guard-refusal` to PASS before writing `State: Complete`
```

> The owner runs this unit through the local inline apply workflow (no relay,
> no `/execute-phase` hand-off, no `review-change`): the relay line above is
> the sensor's standing answer, recorded verbatim, not the route this session
> takes.

## Log

- **L1** — 2026-12-19, issue #1058, verbatim (the AI signature line elided):
  ```
  ### What happened

  The remote gate (`root-suite.yml`, node leg) fails at `tests/perf-benchmarks.test.mjs` with 4 assertion failures, all the same shape:

  - `AssertionError [ERR_ASSERTION]: --check refused the shipped catalogue:` wrapping
  - `Error [ERR_UNSUPPORTED_ESM_URL_SCHEME]: Only URLs with a scheme in: file, data, and node are supported by the default ESM loader. Received protocol 'bun:'`

  ### Root cause

  Fix 975 (`ddbce5b99`, 2026-12-16) hardened `scripts/perf-benchmarks.mjs`'s invocation guard: a bare `node` invocation is refused (stderr: "`node` is the fallback runtime … Run: `bun scripts/perf-benchmarks.mjs --check`"), and the refusal path itself crashes under node with `ERR_UNSUPPORTED_ESM_URL_SCHEME` because the guard's creative-error form imports a `bun:` module before printing.

  But `tests/perf-benchmarks.test.mjs` still spawns the bench with **`process.execPath`** (its `bench()` helper, spawnSync node) — so on the node CI leg every `--check`-driving case gets the refusal (exit 1, expected 0/2) and fails. Under bun the identical suite passes 16/16.

  ### Why it was never seen

  `main`'s last CI run predates the fix (green at `36c1e4916`, 2026-11-30); the commit landed 2026-12-16 and only branch runs happened after. Reproduced byte-identically in a clean `git archive` of `origin/main`'s tip (`node scripts/perf-benchmarks.mjs --check` → exit 1) — pre-existing, exposed the first time a branch (PR #1056) ran the remote gate.

  ### Suggested fix (owner to decide)

  Either (a) the suite's `bench()` helper resolves `bun` first (mirroring the repo's bun-first rule at spawn time) or pins `BUN` like other suites do, or (b) the bench's invocation guard keeps its refusal but prints it without importing a `bun:`-scheme module, so a node invocation fails cleanly with exit 2 and the usage block. (a) fixes the suite, (b) fixes the guard's crash; both together would keep `node --test` green without weakening the policy.
  ```
- **L2** — 2026-12-19, the apply request for local-minimal mode, verbatim
  (translated from Spanish):
  ```
  Apply to this repository: apply the fix for issue #1058 in local-minimal mode. S1 (verbatim from the issue): the guard of scripts/perf-benchmarks.mjs refuses with bare node but its refusal path imports a bun: module: BEFORE printing → under node it crashes with ERR_UNSUPPORTED_ESM_URL_SCHEME; and tests/perf-benchmarks.test.mjs spawn of the bench with process.execPath (node) → in node CI, 4 failures. Red reproducer: `node scripts/perf-benchmarks.mjs --check` → exit 1 and the guard crash (already fails on main; it is the frozen failure corpus — that red suite IS the red test, do not edit it: IR3). Files: scripts/perf-benchmarks.mjs (refusal to stderr without importing bun: at the top — lazy or reordered) and the test spawn (bun if available, documented fallback). HARD LIMIT: stay in .mjs; #1045 owns the conversion. Create the PR at the end.
  ```

- **P1** — 2026-12-19 01:58, cut this unit doc with the frozen ledgers, acceptance criteria, computed risk tier (`standard`) and the triaged-steps block · `4629f4c15` (later updated with the pasted triage block in `de627f323`).
- **E1** — 2026-12-19, base `02819a2a0` frozen-failure reproductions: direct `Bun.spawnSync(["node", "scripts/perf-benchmarks.mjs", "--check"])` · exit 1 · `ERR_UNSUPPORTED_ESM_URL_SCHEME … Received protocol 'bun:'` (Node v26.13.0); `node --test tests/perf-benchmarks.test.mjs` · exit 1 · 15 fail / 1 pass; `bun test tests/perf-benchmarks.test.mjs` · exit 0 · 16 pass / 0 fail — justifies: the relevant suite is the frozen red corpus and its assertions are untouched (S1, S2).
- **E2** — 2026-12-19, fixture validation before the real tree (`mktemp -d /tmp/perf1058-*` copy of `git archive HEAD` with the candidate guard + spawn helper): `bun test tests/perf-benchmarks.test.mjs` · exit 0 · 16 pass / 0 fail; `node --test tests/perf-benchmarks.test.mjs` · exit 0 · 16 pass / 0 fail; direct node spawn of `--check` · exit 2 · refusal + usage on stderr, no `ERR_UNSUPPORTED_ESM_URL_SCHEME` — justifies: the mechanic passes on a throwaway copy before the real tree changes (S1, S2).
- **E3** — 2026-12-19, implementation `1a61e2e07` foreground validators: O1 probe `bun -e … Bun.spawnSync(["node", "scripts/perf-benchmarks.mjs", "--check"])` · exit 0 · `exit 2 usage true no-loader-crash true`; `node --test tests/perf-benchmarks.test.mjs` · exit 0 · 16 pass / 0 fail; `bun test tests/perf-benchmarks.test.mjs` · exit 0 · 16 pass / 0 fail; `bun scripts/perf-benchmarks.mjs --check` · exit 0 · `catalogue: 18 rows · bench: 12 cases · rules: 6` + `verdict: PASS`; differential against base `02819a2a0`: `--check`, `--list`, `--scan` byte-identical stdout/stderr/exit, `--smoke --json` same schema/12 case ids/exit 0 — justifies O1, O2, O3.
- **E4** — 2026-12-19, hard-limit and no-assertion-change checks: `git diff --name-only 02819a2a0..HEAD` · names only `scripts/perf-benchmarks.mjs`, `tests/perf-benchmarks.test.mjs`, `docs/fix/1058-perf-benchmarks-node-guard-refusal/SPEC.md`, `docs/ROADMAP.md`, `docs/generated/units.md` (no `.ts` path); `git diff -U0 02819a2a0..HEAD -- tests/perf-benchmarks.test.mjs | rg -c '^[+-].*assert\.'` · matches 0 — justifies O4, O5.
- **G1** — 2026-12-19, HEAD `de627f323`, `bun scripts/local-gate.mjs --jobs 2` · exit 0 · `local-gate: PASS — 20 step(s) in 884s` (root suite includes `tests/perf-benchmarks.test.mjs` under the node leg: PASS) — justifies P5/O2/O3/O4 at the code head.
- **P5** — 2026-12-19, verification and docs state at `de627f323`: full gate PASS; roadmap row and generated projection written only through `runner docs-generate`; journal fragment still to be written through `runner journal write` and the PR opened.

- **E5** — 2026-12-19, handoff state: `gh pr create` opened PR [#1059](https://github.com/gtrabanco/agentic-workflow/pull/1059) against `main` with `Closes #1058`; `runner journal write --kind narrative` landed `.agentic-workflow/journal/20261219T022712Z-fix-1058-remote-gate-perf-benchmarks-narrative-local.md`; `runner session-close close` · exit 0 · clean commit `66005bec2`; docs-only push pre-push gate · exit 0 · `local-gate: PASS — 15 step(s) in 15s`.

## References

- Issue [#1058](https://github.com/gtrabanco/agentic-workflow/issues/1058) —
  `Closes #1058`.
- Issue [#1045](https://github.com/gtrabanco/agentic-workflow/issues/1045) —
  owns the TypeScript conversion this unit must not start.
- The measured bench and its contract suite: `scripts/perf-benchmarks.mjs`,
  `tests/perf-benchmarks.test.mjs` (issue #870).
- The bun-only sqlite adapter: `packages/agentic-workflow/src/doc/sqlite.mjs`
  (issue #470 / unit 1011).

## Branch

`fix/1058-remote-gate-perf-benchmarks`

## Depends on

none — independent of every open unit.

## Regression scope

| Scenario | Verifying command |
|---|---|
| `bun scripts/perf-benchmarks.mjs --check` still exits 0 with the same check line | `bun scripts/perf-benchmarks.mjs --check` exits 0 and prints `catalogue: 18 rows · bench: 12 cases · rules: 6` |
| `--list` and `--scan` keep byte-identical stdout/stderr/exit; `--smoke --json` keeps its schema, case ids and exit | differential against a `git archive` copy of base `02819a2a0` |
| the suite's 16 cases and every assertion stay intact, only the spawn target resolves bun first | `node --test tests/perf-benchmarks.test.mjs` and `bun test tests/perf-benchmarks.test.mjs` both exit 0 (16 pass) |
| the bench is still never composed into `local-gate` | the suite's `the bench is never composed into the repository gate` case stays green |
