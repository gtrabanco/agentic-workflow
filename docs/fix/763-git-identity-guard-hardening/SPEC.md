---
type: fix
scope: small
roadmap_summary: Issue [#763](https://github.com/gtrabanco/agentic-workflow/issues/763) (S, fix-now 2026-11-28): the identity guard had three escape vectors — `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` skipped the push-range identity check along with the rest of the gate, a persisted consent could authorize a write no explicit operator request ever asked for, and nothing in the suite verified that the commit identity a project would publish matches its approved profile. SPEC: [SPEC](fix/763-git-identity-guard-hardening/SPEC.md)
---

# fix/763-git-identity-guard-hardening

> Fix specification — applied through the owner's local, unpublished workflow:
> the ledgers below are frozen at cut, the change is worked inline, and the owner
> is the external verifier.

```text
doc-provenance@1
written_by: agentic-workflow@4.10.1
schema: @gtrabanco/agentic-workflow-schema@4.10.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
```

## Issue

`#763` — [git identity guard: attribution must be non-escapable, consent requires explicit operator request, and commits must be verified against the configured identity at test time](https://github.com/gtrabanco/agentic-workflow/issues/763).
The PR closes it via `Closes #763`.

Triage verdict (owner, 2026-11-28): `fix-now (high severity)`, label `fix-next`.

## Specs

The issue's own words, one requirement per distinct ask, in issue order. The
three *Summary* gaps map to R1–R3; AC1–AC4 are the issue's own acceptance
criteria and are frozen as the `## Acceptance criteria` section below, never
re-summarized here.

**S1 — Attribution is non-escapable under `deny`.**
> - R1: when `guard.gitIdentity.mode` is `deny`, every identity-write attempt is refused — no hatch, no consent store entry, no allowlist path can bypass it.

**S2 — The push-range identity check is non-skippable.**
> - R2: the push-range identity check (`push-identity-check.mjs`) is non-skippable: the `pre-push` hook runs it even when `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1`, and the gate's skip path refuses to drop it.

**S3 — Consent answers the instruction's provenance, not just the scope.**
> - R3: `allow-listed` writes are answered against the *source of the instruction*: verified as legitimate automation only when no unbounded instruction chain requested the write; any identity write whose provenance is not an explicit operator request (or a direct operator config action) is refused. The consent dialog is only reachable through that provenance.

**S4 — A test-borne gate verifies the commit identity against the profile.**
> - R4: a test-borne verification gate asserts that the resolved commit identity (from `git config --show-origin --get-all user.name/user.email`, matching the wrapper `git var` fallback) equals the project's approved profile before/whenever the suite commits — same carrier pattern as `scripts/identity-hook-parity.test.mjs`.

**S5 — The three gaps named in the Summary, verbatim.**
> 1. **The pre-push escape hatch kills attribution too.** `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` (documented in `.git/hooks/pre-push`) skips the whole offline gate, including `scripts/push-identity-check.mjs`. It exists so an environment-broken suite cannot trap a push, but attribution is not an environment problem — skipping it made the misattributed commits publishable. The identity check must run even under the hatch.
>
> 2. **`ask` can be approved by the agent without explicit operator intent.** The consent store (`git-identity-consent.ts`) records per-scope approvals that stand forever; nothing requires that an identity write originate from an explicit operator request. An agent (or an indirect instruction from another source) must never be able to mint, request, or renew an identity-write approval. Only an explicit user instruction — or a config process the user drives directly — may create one.
>
> 3. **No test-time verification that commits actually carry the configured identity.** The profile (`gitIdentity.approved`) is only consulted at commit time via the opt-in pre-commit hook and at push time via the gate. There is no sibling test gate that verifies, in the suite, that what would be committed matches `git config`/`git config --global` resolution — so a misconfigured identity surfaces only at push, after the commit already exists.

**S6 — The incident this repairs.**
> The cp238916 contributor-attribution incident (feature 669's correction batch, 2026-11-28) exposed three gaps in the identity guard system that today's hardening (cfd95876e) does not close:

**S7 — The dependency boundary.**
> - Related: #514 (original guard), #655 (disposition wiring), #618 (read-parser), #626 (guard section), #546 (portability).

**S5–S7 disposition (2026-11-29, recorded against EXTERNAL VERIFY A6).**
`wontfix` as task targets, dated: none carries a task of its own. S5 is the
issue's Summary restated — its three gaps are the requirements S1–S4 answer;
S6 is the incident this unit repairs; S7 is the dependency boundary answered by
`## Depends on` below. Each maps to work that exists; none was dropped.

## Impact

| Surface | Why it changes | Its consumers |
|---|---|---|
| `scripts/local-gate.mjs` | S2: the emitted `pre-push` hook runs `push-identity-check.mjs` before it honours the hatch, and the gate's own skip path keeps the step | every clone that installs the hook (`--install-hook`); `scripts/local-gate.test.mjs`; CI (`root-suite.yml` delegates to the same script) |
| `packages/agentic-workflow/src/guard/git-identity.mjs` | S1: one exported predicate answering "does this disposition refuse every write?" so the pi guard, the hook and the checker share the rule instead of each reading `mode` | `packages/pi-agentic-workflow/src/guards/git-identity.ts`; `scripts/push-identity-check.mjs`; the schema package's `normalizeGuard` |
| `packages/pi-agentic-workflow/src/guards/git-identity.ts` | S1/S3: `deny` is answered before the allow-list and before the consent store; `ask` is reachable only from an explicit operator origin | the extension's bash branch; `git-identity-guard.test.mjs` |
| `packages/pi-agentic-workflow/src/guards/git-identity-consent.ts` | S3: the store records the *origin* it was granted from and refuses to answer a write whose origin is not an explicit operator request | `applyGitIdentityGuard`; `git-identity-guard.test.mjs` |
| `packages/pi-agentic-workflow/test/git-identity-guard.test.mjs` | S1/S3: the frozen reproducers — deny beats the allow-list and the store; a persisted grant cannot answer an agent-origin write | the pi package test run |
| `scripts/push-identity-check.test.mjs` | S2/S4: the hook-level skip reproducer and the identity-resolution corpus | the root gate |
| `scripts/identity-resolved.test.mjs` | S4: the new test-borne gate — the resolved identity (`--show-origin --get-all`, `git var` fallback) equals the approved profile | the root gate |
| `packages/pi-agentic-workflow/README.md` | S1/S3: the guard's shipped description must state that `deny` answers first and that a consent needs an explicit operator origin | every package reader |
| `docs/ROADMAP.md` `## Fixes` row | this unit's registration (the emitter writes the summary cell) | the roadmap readers |
| `.changeset/763-git-identity-guard-hardening.md` | the pi package's behaviour change ships its release intent (`patch`) | the release |

Sweep at plan time: `rg -n 'SKIP_LOCAL_GATE' --glob '!docs/fix/**' --glob '!docs/LOGS.md'`
names `scripts/local-gate.mjs` only — the hatch has one implementation and one
documentation site, so no skill prose states it. `rg -n 'consentKey|approved\('
packages/pi-agentic-workflow/src` names the store and its two callers, both in scope.

## Surfaces

- `scripts`
- `packages/pi-agentic-workflow`
- `packages/agentic-workflow`
- `docs`

## Retirements

Nothing is retired. The change adds a predicate and a provenance field: no
exported name, command, flag, config key or doc section is superseded. The
hatch keeps its purpose (an environment-broken suite must not trap a push) and
loses only the identity carve-out it should never have had (S2).

## Non-goals

- **No new config key.** R3's provenance is a runtime fact of *this* call, not a
  declared setting — the config policy's four questions are not opened. The store
  gains a field, the user declares nothing new.
- **No re-litigation of #514's write corpus** (S7). Every existing write row keeps
  its classification; `deny` is answered earlier over the same set.
- **No change to the pi guard's parser** (#618's `findGitConfigWrites` is untouched).
- **No gate exception for this repository.** The new test gate judges whatever
  profile the checkout declares; a project with no profile is inert, exactly as
  the existing hook is.

## Risk tier

- **Tier** — `standard` · **Task Size** — understood / contained / resumable-from-diff
- **Named high-risk item** — none — not a high-tier unit (`signals: []`)
- **Reason** — `executable-content`: the planned paths carry executable content

## Future

none

## Future cost

- **A consent is only as strong as the origin asked for it.** A future caller of
  `applyGitIdentityGuard` must declare whether its instruction came from the
  operator or from an agent; a default would silently restore the escape this unit
  closes. Binds whoever adds the next guard host or the next write path.
- **The hatch's identity carve-out is pinned by a hook test.** Moving the hatch
  means moving its case in `scripts/push-identity-check.test.mjs` in the same change.

## Applicable tests

- `bun test packages/pi-agentic-workflow/test/git-identity-guard.test.mjs`
- `bun test scripts/push-identity-check.test.mjs`
- `bun test scripts/identity-resolved.test.mjs`
- `bun test scripts/local-gate.test.mjs`
- `cd packages/pi-agentic-workflow && bun run test`
- `node scripts/run-root-suite.mjs`

## Known pre-existing issues

- **`scripts/local-gate.test.mjs` asserts the hook body's shape**, so its
  `hookBody()` cases must move in this change (S2) — *affects* this unit: the
  hatch line is exactly what changes; the case is updated with the behaviour, never
  relaxed.
- **The `push-identity` step declares `pushBase: true`** and is dropped when the
  hook cannot prove a base (`scripts/local-gate.mjs:294`) — *does not affect* this
  unit: R2 is about the *hatch*, and a base-less push still has no range to judge.

## Acceptance criteria

- **AC1 (S2)** — A push whose range contains an unapproved identity succeeds under
  `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` only if the identity check itself passes;
  skipping the identity check is impossible. Check: `bun test
  scripts/push-identity-check.test.mjs` exits 0 (cases `HATCH-1`…`HATCH-4`):
  `HATCH-1`/`HATCH-2` pin the emitted order and the refusal wiring, `HATCH-3` runs
  the checker itself against a fixture range, and `HATCH-4` installs the emitted
  hook and runs it under the hatch — a failing identity check refuses with exit 1
  and a passing one lets the hatch stand the rest down with exit 0.
- **AC2 (S1)** — mode `deny` blocks every write shape in the existing #514 corpus;
  no write path (hatch, allowlist, persisted consent) can reach the filesystem.
  Check: `bun test packages/pi-agentic-workflow/test/git-identity-guard.test.mjs`
  exits 0 (cases `DENY-1`…`DENY-3`).
- **AC3 (S3)** — a consent grant persisted earlier cannot authorize a write whose
  provenance is not an explicit operator request; the store records the
  requested-by surface. Check: the same suite exits 0 (cases `ORIGIN-1`…`ORIGIN-3`).
- **AC4 (S4)** — the identity-verification test gate fails with a printing refusal
  when the resolved identity does not match the approved profile. Check: `bun test
  scripts/identity-resolved.test.mjs` exits 0 (cases `RESOLVED-1`…`RESOLVED-5`),
  whose mismatch case asserts a non-zero exit and the printing refusal — the
  gate's machine result on stdout, matched over `${stdout}${stderr}`.

## Tasks

- P1 — freeze the frozen-failure corpus: the four RED suites that fail on today's
  tree (validator: `bun test scripts/identity-resolved.test.mjs` fails with the
  module absent, and the three sibling suites fail on their new cases)
  (Implements: S1, S2, S3, S4)
  - Relevant files: scripts/identity-resolved.test.mjs, scripts/push-identity-check.test.mjs, packages/pi-agentic-workflow/test/git-identity-guard.test.mjs
- P2 — one shared predicate for `deny` and the deny-first order in the pi guard
  (validator: `bun test packages/pi-agentic-workflow/test/git-identity-guard.test.mjs` exits 0)
  (Implements: S1)
  - Relevant files: packages/agentic-workflow/src/guard/git-identity.mjs, packages/pi-agentic-workflow/src/guards/git-identity.ts
- P3 — the consent store records the origin and answers only an explicit operator origin
  (validator: `bun test packages/pi-agentic-workflow/test/git-identity-guard.test.mjs` exits 0)
  (Implements: S3)
  - Relevant files: packages/pi-agentic-workflow/src/guards/git-identity-consent.ts, packages/pi-agentic-workflow/src/guards/git-identity.ts
- P4 — the non-skippable push-range identity check in the emitted hook and the gate's skip path
  (validator: `bun test scripts/push-identity-check.test.mjs` exits 0)
  (Implements: S2)
  - Relevant files: scripts/local-gate.mjs, scripts/push-identity-check.test.mjs
- P5 — the test-borne identity-resolution gate
  (validator: `bun test scripts/identity-resolved.test.mjs` exits 0)
  (Implements: S4)
  - Relevant files: scripts/identity-resolved.mjs, scripts/identity-resolved.test.mjs
- P6 — docs, roadmap row and changeset
  (validator: `bun scripts/docs-generate.mjs --check` exits 0)
  (Implements: S1, S2, S3, S4)
  - Relevant files: packages/pi-agentic-workflow/README.md, docs/ROADMAP.md, .changeset/763-git-identity-guard-hardening.md
- P7 — verification: every obligation row's validator run in the foreground
  (validator: `node scripts/run-root-suite.mjs` exits 0)
  (Implements: S1, S2, S3, S4)

### Planning evidence

Embedded ledger for this S unit (owner: `skills/pre-execution-review/references/LEDGERS.md`).

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | `repo-evidence` | The emitted `pre-push` hook exits 0 on `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` before running anything, so `push-identity-check.mjs` never runs under the hatch | `scripts/local-gate.mjs:872-875` (`hookBody()`), read at cut | cut | O2, O3 |
| PE-002 | `repo-evidence` | The `push-identity` step is step id `push-identity` with `pushBase: true`; `selectSteps` drops a `pushBase` step only when no base is proven | `scripts/local-gate.mjs:287-300` and `:1023`, read at cut | cut | O2 |
| PE-003 | `repo-evidence` | `applyGitIdentityGuard` consults `host.approved(consent)` before any origin question and `remember`s forever; `dispositionFor` maps `deny`→`block` but `questionFor` answers `null` first for an allow-listed local key | `packages/pi-agentic-workflow/src/guards/git-identity.ts:502, 583-590`, read at cut | cut | O1, O4 |
| PE-004 | `repo-evidence` | The consent store is a `{gitIdentityConsent: {<project>: [<scope>:<key>]}}` document with no origin field; a corrupt file answers "no approvals" | `packages/pi-agentic-workflow/src/guards/git-identity-consent.ts:19-99`, read at cut | cut | O5, O6 |
| PE-005 | `repo-evidence` | `GUARD_MODES` is `["allow","deny","ask"]` and `normalizeGitIdentity` resolves the guard disposition through `normalizeGuard(guardValue).gitIdentity` | `packages/agentic-workflow-schema/src/config.ts:127`, `git-identity.mjs:143`, read at cut | cut | O1 |
| PE-006 | `repo-evidence` | `resolveIdentityProfile` merges global then project `approved`, and `query()` runs `git var GIT_AUTHOR_IDENT`/`GIT_COMMITTER_IDENT` — the fallback S4 names | `packages/agentic-workflow/src/guard/git-identity.mjs:130-186, 210-235`, read at cut | cut | O7 |
| PE-007 | `repo-evidence` | `identity-hook-parity.test.mjs` is the carrier pattern S4 cites: a fixture repo, `-c`-passed identities, and both carriers asserted against one corpus | `scripts/identity-hook-parity.test.mjs:120-160`, read at cut | cut | O7 |
| PE-008 | `tool-version` | `git config --show-origin --get-all user.name` prints `<origin>\t<value>` per entry, in the git this project pins (whatever `git --version` reports at run time) | verified by `git config --show-origin --get-all user.name` on this checkout at cut | cut | O7 |

### Obligations

Embedded ledger for this S unit (shape owner:
`skills/pre-execution-review/references/LEDGERS.md`).

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 | `deny` refuses every write shape — the #514 corpus plus an allow-listed key — before the store or the dialog | P2 | P2 | `git-identity.ts` `applyGitIdentityGuard` + `git-identity.mjs` predicate | `bun test packages/pi-agentic-workflow/test/git-identity-guard.test.mjs` exits 0 | suite output, cases `DENY-1`…`DENY-3` green | verified |
| O2 | S2 | The `pre-push` hook runs `push-identity-check.mjs` and refuses the push even under `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` when the range is misattributed | P4 | P4 | `scripts/local-gate.mjs` `hookBody()` | `bun test scripts/push-identity-check.test.mjs` exits 0 | suite output, cases `HATCH-1`…`HATCH-4` green — `HATCH-4` installs and runs the emitted hook | verified |
| O3 | S2 | The gate's own skip path refuses to drop the `push-identity` step (it is not `tests:`, not `network:`) | P4 | P4 | `scripts/local-gate.mjs` step table | `bun test scripts/local-gate.test.mjs` exits 0 | suite output green, `push-identity` absent from the drop predicate's reach | verified |
| O4 | S3 | An allow-listed key never opens the dialog for an agent-origin write; the allow-list is answered against the instruction's provenance | P3 | P3 | `git-identity.ts` `questionFor`/`applyGitIdentityGuard` | `bun test packages/pi-agentic-workflow/test/git-identity-guard.test.mjs` exits 0 | suite output, cases `ORIGIN-1`…`ORIGIN-3` green | verified |
| O5 | S3 | A consent persisted earlier cannot authorize a write whose origin is not the operator's | P3 | P3 | `git-identity-consent.ts` `approved()/remember()` | `bun test packages/pi-agentic-workflow/test/git-identity-guard.test.mjs` exits 0 | suite output, `ORIGIN-2` green with a prior grant present | verified |
| O6 | S3 | The store records the requested-by surface for every grant, and a legacy store without it answers "not approved" | P3 | P3 | `git-identity-consent.ts` document shape | `bun test packages/pi-agentic-workflow/test/git-identity-guard.test.mjs` exits 0 | suite output, `ORIGIN-3` green; the file's recorded origin asserted | verified |
| O7 | S4 | The resolved commit identity (`--show-origin --get-all`, `git var` fallback) equals the approved profile, and a mismatch refuses with a printing message | P5 | P5 | `scripts/identity-resolved.mjs` + its suite | `bun test scripts/identity-resolved.test.mjs` exits 0 | suite output, cases `RESOLVED-1`…`RESOLVED-4` green | verified |
| O8 | S5 | The hatch keeps its stated purpose: an environment-broken suite still pushes, so the hatch never blocks a *clean* range | P4 | P4 | `scripts/local-gate.mjs` `hookBody()` | `bun test scripts/push-identity-check.test.mjs` exits 0 | suite output, `HATCH-3` (clean range under the hatch) exits 0 | verified |
| O9 | S1, S3 | The #514 write corpus keeps every verdict except the one escape this unit closes by name: M7's allow-listed `user.name` row moved to M7a with the inverted verdict (decisions D1), and two store cases gained the explicit `operator` argument their contract now requires | P2, P3 | P2, P3 | both carriers | `bun test packages/pi-agentic-workflow/test/git-identity-guard.test.mjs` exits 0 | the diff receipt shows only those named changes (`git diff --numstat origin/main..HEAD -- packages/pi-agentic-workflow/test/git-identity-guard.test.mjs` → 126+/11− at the correction head), every other row untouched, each named edit covered by a `path-protection-records@1` justification row (re-scoped 2026-11-29 against EXTERNAL VERIFY B3) | verified |
| O10 | S4 | A checkout with no approved profile is inert: the new gate skips instead of failing a project that never configured identity | P5 | P5 | `scripts/identity-resolved.mjs` | `bun test scripts/identity-resolved.test.mjs` exits 0 | suite output, `RESOLVED-4` green (`skipped` on no profile) | verified |

## Triaged steps

Pasted verbatim from the owner's triage of #763 (2026-11-28): `fix-now (high
severity)`, route `/unit-lane --fix 763`, surfaces listed in the issue comment.
The step list is the four requirements R1–R4 as `S1`–`S4` above.

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-11-28, the issue, verbatim: see `## Specs` `S1`–`S7` above (the
  issue body and its triage comment).
- **D1** — 2026-11-28, the ledgers are frozen at cut; the change is applied inline
  under the owner's local workflow, with the owner as external verifier.
- **E1** — 2026-11-29, `bun test scripts/push-identity-check.test.mjs` · exit 0 ·
  23 pass, 0 fail (was 21 pass, 2 fail at the red commit `dd635bf2b`: `HATCH-1`,
  `HATCH-2`).
- **E2** — 2026-11-29, `bun test packages/pi-agentic-workflow/test/git-identity-guard.test.mjs`
  · exit 0 · 62 pass, 0 fail (was 57 pass, 4 fail at `dd635bf2b`: `DENY-2`,
  `ORIGIN-1`…`ORIGIN-3`).
- **E3** — 2026-11-29, `bun test scripts/identity-resolved.test.mjs` · exit 0 ·
  5 pass, 0 fail (all 5 red at `dd635bf2b` on the absent module).
- **E4** — 2026-11-29, `bun test scripts/local-gate.test.mjs` · exit 0 · 66 pass,
  0 fail.
- **E5** — 2026-11-29, `bun scripts/identity-resolved.mjs --root .` · exit 0 · `ok:
  Gabriel Trabanco Llano <1969593+gtrabanco@users.noreply.github.com>`.
- **G1** — 2026-11-29, `node scripts/run-root-suite.mjs` · 149 suites PASS, 1 FAIL
  (`scripts/findings-corpus.test.mjs`, a pre-existing count pin: 1188 vs 1180,
  reproduced identically on the clean tree at `a1f076c64`).
- **G2** — 2026-11-29, `cd packages/pi-agentic-workflow && bun run test` · 1194 pass,
  6 fail — the 6 are the pre-existing provider/embedding failures, identical at
  `a1f076c64` and untouched by this change.
- **G3** — 2026-11-29, `bun scripts/local-gate.mjs --only version-parity-content
  --skip-network` · exit 0 (the changeset declares both packages).
- **G4** — 2026-11-29, `bun scripts/docs-generate.mjs --check` · exit 0 (the
  projection and the roadmap are a fixed point).
- **P1** — 2026-11-29, the four RED suites landed · `dd635bf2b`.
- **P2** — 2026-11-29, S1+S3: the deny predicate, the origin-aware guard and the
  consent provenance · `d9932944c`.
- **P3** — 2026-11-29, S2: the non-skippable push-range identity check · `bac730ea0`.
- **P4** — 2026-11-29, S4: the suite-borne identity-resolution gate · `6c5aa7d34`.
- **P5** — 2026-11-29, docs, roadmap row and changeset · `5c11a875b`.

### Differential check

`push-identity-check.mjs` is unmodified by this change (`git diff a1f076c64 --
scripts/push-identity-check.mjs` is empty). The gate's step list differs from the
base commit by exactly one line — `identity-resolved` — which is the step this
unit registers; no other step's id, order or argv moved.

### Known deviations

- `M7`'s first row (an allow-listed `user.name` passing under `deny`) was the
  escape S1 closes; it split into `M7` (the non-asking classes, unchanged) and
  `M7a` (the inverted verdict), per `D1` in `decisions.md`.
- `scripts/findings-corpus.test.mjs` and the six pi-package
  provider/embedding cases fail identically at the base commit `a1f076c64`; they
  are pre-existing and outside this unit's regression boundary.
- **The carrier refusal and two crate-suite reds are pre-existing at
  `a1f076c64`** (re-proved 2026-11-29, the correction batch): `journal-carrier-check`
  and `journal.surfaces` 13/1 both name the fragment `20261128T234521Z-…` from
  `eb9ba3f6f` on `main`, and `doc.query` 19/3 plus `doc.hybrid` 25/6 answer
  `unavailable-embeddings-not-indexed`/`embeddings-model-mismatch` where the
  cases expect `unavailable-embeddings-not-configured` — this host's embeddings
  configuration. All four reproduce identically against a clean `origin/main`
  copy in the same environment, so they stay outside this unit's boundary.
- **L2** — 2026-11-29, the owner's correction order, verbatim: "Apply to this
  repository: triage and fix those that deserve to fix but understand the context
  before fix and check you haven't broke another different thing, if you have done,
  start the loop again until you fixed full symbol/related stuff" (the batch
  against `external-verify.md`'s B1–B5).
- **E6** — 2026-11-29, the frozen-failure corpus observed red *before* any fix ·
  `bun test scripts/index-document.test.mjs` → 9 pass, 1 fail (`duplicate Fixes
  rows (issue keys): 763`), green at `604199310` → 10 pass, 0 fail; the guard
  suite with only the observability repair → 61 pass, 1 fail (`an interactive
  approval is remembered and never asked twice`, red on the pre-batch tree at
  `2d1a3ed44`); `HATCH-4`'s refused case against `origin/main`'s emitted body →
  all three assertions red (hatch exit 0, the checker never ran), green at
  `562ca7cca`.
- **E7** — 2026-11-29, the correction batch's obligation validators, foreground:
  guard suite 62/0 · `push-identity-check` 24/0 · `identity-resolved` 5/0 ·
  `local-gate` 66/0 · `index-document` 10/0 · regression rows
  `release-workflows` 28/0, `identity-hook-parity` 15/0, `git-config-writes`
  10/0 · `findings-corpus` still 1188/1180 (byte-identical to the pre-batch
  observation) · `bun scripts/docs-generate.mjs --check` exit 0 (PASS).
- **G5** — 2026-11-29, `cd packages/pi-agentic-workflow && bun run test` · 1194
  pass, 6 fail (the same six provider/embedding cases, base-proven); `bun run
  test:node` · 1193 pass, 6 fail (same set); `packages/agentic-workflow-schema`
  `bun run test:node` · exit 0; `bun run --cwd packages/pi-agentic-workflow
  build` (tsc) · exit 0.
- **G6** — 2026-11-29, `bun scripts/local-gate.mjs --no-bail --skip-network` ·
  exit 1 — failed only `journal-carrier-check` (the non-conforming fragment
  `20261128T234521Z-…` comes from `eb9ba3f6f` on `main`, untouched by this
  range) and `root-suite` (`findings-corpus` 1188/1180); `machine-ledger-commit`
  clean (nothing pending), 4 network steps skipped by flag, 4 dependents
  skipped. The gate-skipped legs run directly: `crate-suite-bun`/`-node` red on
  `doc.query` 19/3, `doc.hybrid` 25/6, `journal.surfaces` 13/1 — each identical
  at `origin/main` in this environment; `schema` `test:node` exit 0; pi
  `test:node` the six base-proven cases.
- **P6** — 2026-11-29, the correction batch: `1d5d6bd38` (B1), `887ec170f`
  (B2's red pin) → `604199310` (B2's settle), `562ca7cca` (B4's executed hook),
  `7d9bacd6e` (B3/B5/A1/A6), receipt + this log in the batch's last commit.

## Next

Owner delta external-verify: B1–B5 rechecked green in the correction batch —
read `external-verify.md`'s addendum, re-run its blockers, then push the branch
and merge PR #765.

## References

- Issue [#763](https://github.com/gtrabanco/agentic-workflow/issues/763)
- PR [#765](https://github.com/gtrabanco/agentic-workflow/pull/765)
- Related: #514 (the guard), #655 (disposition wiring), #618 (read parser), #626 (guard section), #546 (push scope)

## Branch

`fix/763-git-identity-guard-hardening`

## Depends on

none — every related issue (#514, #655, #618, #626, #546) is resolved.

## Regression scope

| Scenario | Verifies |
|---|---|
| An allow-list sans identity key still passes its local writes without asking | `bun test packages/pi-agentic-workflow/test/git-identity-guard.test.mjs` |
| `ask` mode still asks once and remembers for an operator-origin write | same suite (`an interactive approval is remembered…`) |
| A clean push range still pushes under the hatch | `bun test scripts/push-identity-check.test.mjs` (`HATCH-3`) |
| A prose-only push still skips the test-bearing steps | `bun test scripts/local-gate.test.mjs` |
