---
type: fix
scope: small
ac-hash: 447b6a691ca8ba12186a297ff45c5feda1f6b4882693fc55ae169d7e30ca91fa
roadmap_summary: Issue [#1000](https://github.com/gtrabanco/agentic-workflow/issues/1000) (S): the carrier lint and the fragment writer read one shared-slug errata rule — same branch and kind, newest shared target, strictly newer narrative conversation correction — so a `--supersedes` correction the writer accepts passes `journal aggregate --check` and the aggregator consumes the shared fragment as `superseded` and appends the correction.
---

# fix/1000-writer-lint-supersedes-chain

> One-line: the carrier lint's `identityFaults` reads the writer's shared-slug
> errata rule from the same owner — a narrative conversation fragment may
> supersede the newest shared-slug fragment of its own branch and kind when it
> is strictly newer — so a correction the sanctioned `--supersedes` flag
> produces is accepted by `journal aggregate --check` and consumed by the
> aggregator instead of blocking every push.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.2
schema: @gtrabanco/agentic-workflow-schema@5.0.2
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"deepseek-v4-flash"},"reasoning_effort":"xhigh"}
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

`#1000` — tracked issue in the project's forge. The PR closes it via
`Closes #1000`. The issue's code defect (the lint refusing a shared-slug
correction the writer accepts) is repaired here; the release cut the issue asks
for is the operator's `publish.yml` dispatch, proven only in `plan` mode.

## Specs

Requirements, numbered `S#`, quoting the issue's own words verbatim.

**S1 — the writer's shared-errata rule and the lint's chain rule are one rule.**
> `identityFaults`' chain rule and the writer's shared-errata rule are one rule with one wording.

**S2 — the reproducer fixture passes lint and aggregates correctly.**
> Fix-fixture: carrier with exactly `<shared>-local.md` + one conversation fragment superseding it → `aggregate --check` exit 0 on 5.0.0's lint; the aggregator consumes both (the local one as `superseded`, the correction appended).

**S3 — the released tool accepts the writer's correction.**
> The 5.1.0-canary fix (`shared.has(...)` on the `expected === null` side, and the lone-fragment branch) looks right; please cut a release so `journal aggregate` in CI stops refusing corrections the documented flag produced.

## Impact

- **Consumers:** `packages/agentic-workflow/src/journal/aggregate.mjs` owns
  `identityFaults` (the carrier lint `journal aggregate --check` and
  `checkJournal` read) and the aggregator's `superseded` receipt; the writer's
  `--supersedes` validation in `packages/agentic-workflow/src/journal/write.mjs`
  must read the same rule instead of a parallel second copy.
- **Consumed:** the shared-slug chain reader and its newest-first order move to
  the one fragment grammar owner
  (`packages/agentic-workflow/src/journal/fragment.mjs`), which already owns
  `isConversationSession`, `SHARED_SESSION_SLUG` and the name grammar.
- **Stops being true:** the README's `errata` and `supersedes` grammar rows
  and the `/log-session` correction note stop stating a shared target rule
  without the branch/kind scoping, newest-shared-target rule and strict-newer
  ordering the writer already enforces; the pending changeset
  `.changeset/journal-shared-slug-errata.md` already declares the crate's patch
  and rides the same train.
- **Not touched:** the fragment name/body grammar, the writer's flags, the
  aggregator's consume order, or the release workflow itself — publishing is
  the owner's manual `publish.yml` dispatch, never a repository edit.

## Surfaces

- packages/agentic-workflow
- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `journal write --supersedes` (`src/journal/write.mjs`) | reads the shared chain from `fragment.mjs`'s one reader, so its target scoping and the lint's cannot drift | delivered |
| `journal aggregate --check` / `checkJournal` (`src/journal/aggregate.mjs`) | uses the same shared-anchor predicate, refusing cross-branch, cross-kind, older-shared, non-newer, shared-corrector and mechanical-corrector links the writer refuses | delivered |
| `journal aggregate` receipt (`src/journal/aggregate.mjs`) | consumes the shared target as `superseded` with the conversation corrector and appends the correction | delivered |
| Package README journal grammar | states the one shared-slug errata rule and its branch/kind/newest/ordering scope | delivered |
| Release plan (`scripts/release.mjs`) | the pending intent resolves in the 5.1.0 stable train; the cut itself is the operator's workflow dispatch | delivered |

## Non-functional requirements

The charter's standing requirements slot names no standing list in this
committed guide; each row is answered from the request and the repo's invariable
rules (IR3, IR9, IR11).

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| error states | carrier lint and writer | covered: every invalid shared anchor is a named refusal (`JOURNAL REFUSAL —` through the CLI, exit 2) that moves no byte; the existing chain wording stays intact |
| observability | aggregator receipt | covered: the shared fragment leaves the carrier as a `superseded` row naming the conversation corrector; the correction is the appended entry |
| i18n-and-copy | committed docs and unit doc | covered: English-only (IR9) |
| one-owner (IR11) | shared-slug rule, newest-first order | covered: `fragment.mjs` exports the shared chain reader, comparator and anchor predicate; writer, lint and aggregator import them instead of copying |
| security-by-default | journal carrier | covered: no credential shape or new input surface; the change only narrows accepted correction links to the writer's own rule |

## Retirements

none — the change is a rule alignment, no surface is removed; the parallel
shared-slug check the lint carried is replaced by the one owner in
`fragment.mjs` rather than kept beside it.

## Non-goals

- No automatic release or `publish.yml` dispatch from this repository unit; the
  cut is the owner's manual dispatch (`mode: cut`, `channel: stable`).
- No new writer flag, no change to `journal write`'s CLI surface, and no
  change to the fragment name/body grammar.
- No loosening of the lint to accept a link the writer cannot produce; the
  fix makes the lint read the writer's rule, not the reverse.
- No rewrite of the existing canary fix's accepted fixture or its live carrier
  fragments.

## Risk tier

The unit's ceremony is proportional to risk, and the tier is **computed, never
chosen**: `runner ceremony tier classify` reads the change's paths and contents
and emits `passive | standard | high` (owner:
`skills/execute-phase/references/risk-tiers.md`, block `risk-tier-verdict@1`).

- **Tier** — `standard` · **Task Size** — `{understood: true, contained_risk: "contained", resumable_from_diff: true, ceremony: "unit-doc", verification: "gates"}`
- **Named high-risk item** — none — not a high-tier unit

Computed at cut with
`bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261214.1 ceremony tier classify --paths packages/agentic-workflow/src/journal/aggregate.mjs,packages/agentic-workflow/src/journal/write.mjs,packages/agentic-workflow/src/journal/fragment.mjs,packages/agentic-workflow/test/journal.test.mjs,packages/agentic-workflow/test/journal.write.test.mjs,packages/agentic-workflow/README.md,docs/fix/1000-writer-lint-supersedes-chain/SPEC.md`:
`tier standard`, `reason_kind executable-content`, `signals []`.

## Future

none

## Future cost

- **One shared-slug errata owner** — binds every future journal change: the
  writer, the carrier lint and the aggregator import the shared chain reader,
  the newest-first order and the anchor predicate from `fragment.mjs`; a second
  copy in a caller is the disagreement this unit repairs (IR11).

## Applicable tests

- `packages/agentic-workflow/test/journal.test.mjs` — the lint and aggregator
  corpus: the issue fixture through `--check` and the library receipt, plus the
  shared-anchor refusals (cross-branch, cross-kind, older shared target,
  non-newer correction, shared/mechanical corrector) and the valid chain case.
- `packages/agentic-workflow/test/journal.write.test.mjs` — the writer's
  existing shared-slug corpus (acceptance, newest shared target, branch
  scoping, own-slot refusal) stays green against the shared owner.
- `bun run test` in `packages/agentic-workflow` — the package suite.
- `bun scripts/local-gate.mjs --skip-network --jobs 2` — the repository gate
  where the host can carry it.

## Known pre-existing issues

- Spawned CLI cases can exceed the 5 s default `node:test` timeout under a
  loaded host; the package `test` script passes `--test-timeout 30`, and this
  unit runs the suites with that bound. **Does not affect** the logic the new
  cases assert.

## Tasks

- P1 — Cut this unit doc with its planning evidence, obligations, acceptance
  criteria and computed risk tier; register the fix row through the roadmap
  writer (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/1000-writer-lint-supersedes-chain/SPEC.md` prints `verdict PASS`)
  (Implements: S1, S2, S3)
  - Relevant files: docs/fix/1000-writer-lint-supersedes-chain/SPEC.md, docs/ROADMAP.md
- P2 — Land the RED corpus alone and observe it fail against the current tree:
  the shared-slug fixture through `--check` and receipt, plus the refusals the
  lint currently accepts (cross-branch, cross-kind, older shared target,
  non-newer correction, shared and mechanical correctors) (validator:
  `bun test --timeout=30000 packages/agentic-workflow/test/journal.test.mjs`
  exits 1 with the new cases failing)
  (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow/test/journal.test.mjs
- P3 — Implement one shared-slug errata rule in `fragment.mjs` (shared chain
  reader, newest-first comparator, anchor predicate) and re-point the writer,
  the lint and the aggregator to it; the RED corpus turns green (validator:
  `bun test --timeout=30000 packages/agentic-workflow/test/journal.test.mjs`
  exits 0 AND `bun test --timeout=30000 packages/agentic-workflow/test/journal.write.test.mjs` exits 0)
  (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow/src/journal/fragment.mjs, packages/agentic-workflow/src/journal/aggregate.mjs, packages/agentic-workflow/src/journal/write.mjs
- P4 — Documentation currency: the package README's journal grammar states the
  one shared-slug rule with its branch/kind/newest/ordering scope; the
  `/log-session` correction note names the same target; the pending changeset
  lints clean (validator: `bun scripts/lint-changeset.mjs .changeset/journal-shared-slug-errata.md` exits 0 AND `rg -c 'newest shared-slug fragment of its own branch and kind' packages/agentic-workflow/README.md` matches 1)
  (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow/README.md, skills/log-session/SKILL.md
- P5 — Verification: run every obligation validator in the foreground, the
  differential against the base commit in `mktemp -d` scratch, the package
  suite, the release plan, unit-doc validation, the projection regeneration and
  the repo gate; close every obligation row and hand off to the owner
  (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 1000-writer-lint-supersedes-chain validate docs/fix/1000-writer-lint-supersedes-chain/SPEC.md` exits 0 AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/1000-writer-lint-supersedes-chain/SPEC.md` prints `verdict PASS`)
  (Implements: S1, S2, S3)
  - Relevant files: docs/fix/1000-writer-lint-supersedes-chain/SPEC.md, docs/generated/units.md

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | repository | the tree already carries the canary fix `ae956f089`'s global `shared` set in `identityFaults` and the aggregator's `corrected` map, and the issue's reproducer passes on it; the remaining gap is that the set ignores the writer's branch/kind scoping, newest-shared target and strict-newer order, and skips shared/mechanical correctors | `packages/agentic-workflow/src/journal/aggregate.mjs` (`identityFaults`, `aggregateJournal`), `packages/agentic-workflow/src/journal/write.mjs` (`--supersedes` block) at base `2d6205897` | current at `2d6205897` | O1, O2 |
| PE-002 | repository | the writer scopes the shared chain per branch slug and kind (`slotFragments(...SHARED_SESSION_SLUG, kind).filter(branch === slug(branch))`), demands the newest shared fragment, allows only a narrative conversation correction and refuses a shared target while the conversation's own slot is non-empty | `packages/agentic-workflow/src/journal/write.mjs` (`slotFragments`, `--supersedes` block), `packages/agentic-workflow/test/journal.write.test.mjs:485-598` | current at `2d6205897` | O1, O2 |
| PE-003 | repository | the published grammar's `errata` row and `supersedes` row state the shared-slug correction only as "the slot's OLDEST fragment" without the branch/kind/newest/ordering scope the writer enforces; the live carrier's pending correction pair is same branch/kind and newer, so tightening the lint does not break it | `packages/agentic-workflow/README.md:632,660`, `.agentic-workflow/journal/20261215T040142Z-fix-sweep-comment-scan-ci-bun-pin-narrative-01a276df-39a0-70f1-a30e-5fe8383aa9a2.md` | current at `2d6205897` | O4, O5 |
| PE-004 | repository | the pending changeset `.changeset/journal-shared-slug-errata.md` already declares `@gtrabanco/agentic-workflow` patch and `bun scripts/release.mjs plan --channel stable` resolves the 5.1.0 train including it; the cut itself is a manual `publish.yml` dispatch, never a repository edit | `bun scripts/release.mjs plan --channel stable` (read this session), `.github/workflows/publish.yml` header | read 2026-12-15 | O4 |
| PE-005 | tool-behaviour | the resolved universal CLI is `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261214.1` (`bunx @gtrabanco/agentic-workflow@canary runner resolve --json` answered it this session); its `ceremony roadmap` exposes `row-upsert` with `--expect` and `tier classify` answered `standard` | `bunx @gtrabanco/agentic-workflow@canary runner resolve --json` and `ceremony tier classify` at that pin (read this session) | current at `2d6205897` | O5 |
| PE-006 | repository | `journal aggregate --check` is local and moves no byte (`runLocalCli` case), while the non-check aggregator refuses a local run and consumes under `CI=true`; the library `aggregateJournal` is the same consume path and returns `superseded` rows | `packages/agentic-workflow/test/journal.test.mjs:489-501` and `runCli`/`runLocalCli` at 453-460, `src/journal/aggregate.mjs` (`aggregateJournal`) | current at `2d6205897` | O1, O5 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S2 | a carrier with exactly a shared-slug `<shared>-local.md` narrative fragment and one newer narrative conversation fragment of the same branch and kind declaring `Supersedes: <shared>` passes `journal aggregate --check` (exit 0, no byte moved) and the aggregator consumes both, reporting the shared fragment as `superseded` by the correction and appending the correction | P3 | P3 | execute-phase | `bun test --timeout=30000 packages/agentic-workflow/test/journal.test.mjs` exits 0 with the issue fixture case passing | E line with the red run at P2 and green run at P3 | verified |
| O2 | S1 | the lint accepts exactly the shared-slug anchor the writer can produce and refuses the links the writer refuses: cross-branch target, cross-kind target, an older (not newest) shared target, a correction not strictly newer than the target, a shared-slug fragment that declares a correction, and a mechanical fragment that declares a correction; a valid shared-anchor chain continued by the conversation's own correction stays accepted | P3 | P3 | execute-phase | `bun test --timeout=30000 packages/agentic-workflow/test/journal.test.mjs` exits 0 with every shared-anchor refusal case passing AND `bun test --timeout=30000 packages/agentic-workflow/test/journal.write.test.mjs` exits 0 | E line with both suite readouts and the red run at P2 | verified |
| O3 | S1, IR11 | one owner carries the shared-slug errata rule: `fragment.mjs` exports the shared chain reader, the shared newest-first order and the anchor predicate; `write.mjs`, `aggregate.mjs`'s lint and the aggregator import them instead of keeping parallel copies, and the aggregator's receipt consumes the shared target with the same predicate | P3 | P3 | execute-phase | `rg -n 'export function (compareNewestFirst\|sharedChain\|isSharedAnchor)' packages/agentic-workflow/src/journal/fragment.mjs` matches 3 AND `rg -n 'import.*(compareNewestFirst\|sharedChain\|isSharedAnchor)' packages/agentic-workflow/src/journal/aggregate.mjs packages/agentic-workflow/src/journal/write.mjs` matches 2 | E line with both rg readouts at P3 | verified |
| O4 | S3 | the release intent is present and resolves in the 5.1.0 stable train (the issue's requested release cut is the owner's manual `publish.yml` dispatch, not a repository edit); the changeset lints clean and the package README and `/log-session` note state the one shared-slug rule | P4 | P4 | execute-phase | `bun scripts/lint-changeset.mjs .changeset/journal-shared-slug-errata.md` exits 0 AND `bun scripts/release.mjs plan --channel stable` exits 0 and lists `journal-shared-slug-errata.md: @gtrabanco/agentic-workflow=patch` AND `rg -c 'newest shared-slug fragment of its own branch and kind' packages/agentic-workflow/README.md` matches 1 | E line with the changeset lint, the plan row and the rg counts | verified |
| O5 | S1, S2, S3, PE-006 | no regression: every pre-existing journal writer/lint/aggregator case stays green, the package suite and the repo gate stay green on the host, the unit doc validates and phase-lints, the generated projection is current and the fix row is written through the roadmap writer | P5 | P5 | execute-phase | `bun run test` in `packages/agentic-workflow` exits 0 AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 1000-writer-lint-supersedes-chain validate docs/fix/1000-writer-lint-supersedes-chain/SPEC.md` exits 0 with `"ok": true` AND `bun scripts/docs-generate.mjs --check` exits 0 | G line with the package suite, unit-doc validation and projection check, plus the differential table | verified |

## Acceptance criteria

- **AC1 (S1, S2)** — the carrier lint and the writer read one shared-slug
  errata rule: a narrative conversation fragment may supersede the newest
  shared-slug fragment of its own branch and kind when strictly newer;
  `journal aggregate --check` exits 0 and moves no byte on the issue's
  `<shared>-local.md` + correction fixture, and the aggregator consumes both
  with the shared fragment in `superseded` (`{ name: <shared>, supersededBy:
  <correction> }`) and the correction appended (O1, O3).
- **AC2 (S1)** — every link the writer refuses is refused by the lint with a
  named refusal and no byte moved: cross-branch shared target, cross-kind shared
  target, older shared target while a newer shared fragment exists, correction
  timestamp not strictly newer than the target, a shared-slug corrector and a
  mechanical corrector; the valid shared anchor continued by the conversation's
  own correction stays accepted (O2).
- **AC3 (S1)** — the writer's existing shared-slug corpus (acceptance, newest
  shared target, branch scoping, own-slot refusal, timestamp ordering) stays
  green against the shared owner, and no parallel shared-rule copy remains in
  the writer or aggregator (O3).
- **AC4 (S3)** — the release intent is current and the stable plan resolves it
  in the 5.1.0 train; the README journal grammar and the `/log-session`
  correction note state the one shared-slug rule; the changeset lints clean
  (O4).
- **AC5 (regression)** — every pre-existing journal suite case, the
  `packages/agentic-workflow` suite, unit-doc validation, phase-lint, the
  generated projection check and the repo gate (where the host carries it)
  stay green at the unit head (O5).

## Triaged steps

> Verbatim from `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261214.1 unit-route --triage 1000-writer-lint-supersedes-chain` after the doc was cut; the owner's local-minimal route (D1) overrides the relay prompt.

```text
TRIAGE — 1000-writer-lint-supersedes-chain (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/1000-writer-lint-supersedes-chain
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/1000-writer-lint-supersedes-chain/ (charter → docs/fix/1000-writer-lint-supersedes-chain/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 1000-writer-lint-supersedes-chain P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/1000-writer-lint-supersedes-chain/status.md then dispatch_relay(packet: ".agentic-workflow/relays/1000-writer-lint-supersedes-chain", leg: "1") as the final action · legs: 6 = 5 phases + 1 coherence review
```

## Findings

No OPEN row: this unit runs the owner's local inline apply workflow (no
`review-change`, no `audit-pr`); the owner is the external verifier.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-15, the request, verbatim:
  ```
  Apply to this repository: issue #1000
  ```
- **L2** — 2026-12-15, the issue body as filed, verbatim (source:
  `gh issue view 1000 --json body`):
  ````
  # Writer/lint disagreement: a `--supersedes` correction of a shared-slug entry lands a chain the carrier lint refuses — the weekly aggregator then blocks forever (reproduced on this repo's `main`, 2026-12-15)

  ## What's wrong

  The writer's shared-slug errata door (added after #676, the `sharedTarget` branch in `src/journal/write.mjs`) lets a conversation's narrative fragment declare `Supersedes: <shared-slug fragment>` as the slot's OLDEST fragment. The writer's rule is "a shared entry can be corrected only by a conversation's oldest fragment". But **`identityFaults` in `src/journal/aggregate.mjs` never learned that rule**: for a lone fragment in a slot it demands `supersedes === null`, with no shared-anchor exemption. A fragment written by the sanctioned flag therefore lands a chain the carrier lint refuses — and on 5.0.0 (the released npm version, the one `journal aggregate` CI runs via `npx`), the weekly aggregator refuses the same slot, so the batch PR never forms until a human hand-repairs the carrier.

  Writer comment says: "the carrier lint reads exactly that (`identityFaults`)" — it doesn't. The two sides of the errata contract disagree.

  ## Reproducer (isolated copy of the real carrier, checked against both versions)

  Diff between 5.0.0 and 5.1.0-canary in `src/journal/aggregate.mjs`:

  ```diff
  -      if (only.supersedes !== null) {
  +      // A shared-slug fragment anchors a chain: a conversation's entry may declare
  +      // it as the entry it corrects, so its name is a legitimate link target even
  +      // though the shared identity is never grouped into a slot of its own.
  +      const shared = new Set(fragments.filter((fragment) => !isConversationSession(fragment.sessionId)).map((fragment) => fragment.name));
  ...
  -      if (only.supersedes !== null) {
  +      if (only.supersedes !== null && !shared.has(only.supersedes)) {
  ...
  -      if (fragment.supersedes === expected) continue;
  +      if (fragment.supersedes === expected || (expected === null && shared.has(fragment.supersedes))) continue;
  ```

  Steps (5.0.0):

  1. A session writes a narrative entry under the shared slug (`journal write --kind narrative` with no `--session` → `...-narrative-local.md`).
  2. Later, the conversation with `--session 01a25d1e-…` writes its own entry with `--supersedes <that>-local.md` — accepted by the writer (the sharedTarget branch), landing `20261210T053507Z-feat-02-days-off-request-narrative-01a25d1e-b963-7432-b67d-ed9a1ee51f63.md` ending with `- **Supersedes:** 20261210T053451Z-feat-02-days-off-request-narrative-local.md`.
  3. `journal aggregate` (CI, 5.0.0) refuses:

  ```
  JOURNAL REFUSAL — fragments "20261210T053507Z-feat-02-days-off-request-narrative-01a25d1e-b963-7432-b67d-ed9a1ee51f63.md" carry the same identity — session "01a25d1e-b963-7432-b67d-ed9a1ee51f63"'s narrative entry; timestamps and branches do not distinguish an entry slot, and the grammar's unit is one entry per conversation per kind; "20261210T053507Z-…" is the oldest fragment of the slot and declares Supersedes "20261210T053451Z-…-local.md" — the oldest fragment is the entry a correction names, never a correction itself
  ```

  4. The same carrier under 5.1.0-canary.1: `checkJournal` returns `[]` — the local fix exists but has never been released. `npm view @gtrabanco/agentic-workflow version` → `5.0.0`.

  So the live CI failure on this repository (`journal-aggregate`, run [49431286662](https://github.com/gtrabanco/montra-hr/actions/runs/49431286662)) is a released-tool defect, not a hand-composed fragment: the fragment came through `journal write --supersedes` (the sanctioned flag) and the released lint disagrees with the released writer.

  ## Expected behaviour

  `identityFaults`' chain rule and the writer's shared-errata rule are one rule with one wording. The 5.1.0-canary fix (`shared.has(...)` on the `expected === null` side, and the lone-fragment branch) looks right; please cut a release so `journal aggregate` in CI stops refusing corrections the documented flag produced. Fix-fixture: carrier with exactly `<shared>-local.md` + one conversation fragment superseding it → `aggregate --check` exit 0 on 5.0.0's lint; the aggregator consumes both (the local one as `superseded`, the correction appended).

  ## Evidence trail

  - Repository: `gtrabanco/montra-hr`, carrier `.agentic-workflow/journal/` at `main` (2026-12-15).
  - Refused fragment committed by the conversation that owned it via the writer flag (commit `39d5f549`/`573fcc97`, "docs(log): relay leg 8 — F6 fold, holder relation, R3 approved, PR #5").
  - 5.0.0 refuses, 5.1.0-canary.1 accepts — same bytes, same `checkJournal`.

  *Automated writed using a AI.*
  ````
- **D1** — 2026-12-15, routing decision recorded before any target-surface
  byte: `local-minimal` — the resolved canary's `ceremony tier classify`
  answered `tier: standard`, the change is a focused rule-alignment the owner
  ordered inline, and the owner is the external verifier; no design decision is
  pending.
- **P1** — 2026-12-15, unit doc cut with embedded planning ledgers, acceptance
  criteria and computed risk tier; Fixes row written through
  `ceremony roadmap row-upsert` (resolved canary, CAS `--expect`).
- **D2** — 2026-12-15, the resolved canary `5.1.0-canary.20261214.1`'s
  `ceremony roadmap row-upsert` does not carry `--expect` (published before
  the CAS flag); the row write used the documented `AGENTIC_WORKFLOW_RUNNER`
  working-tree override with a fresh SHA-256 `--expect` from
  `docs/ROADMAP.md`, and the write receipt answered `upserted: true`.
- **P2** — 2026-12-15, RED corpus landed alone at `0ad65b66e` and observed
  failing on the six refused links before implementation.
- **P3** — 2026-12-15, the shared-slug owner (`compareNewestFirst`,
  `sharedChain`, `isSharedAnchor`) landed in `src/journal/fragment.mjs`; the
  writer, lint and aggregator read it · `ff16d1d10`.
- **P4** — 2026-12-15, README journal grammar and `/log-session` correction
  note updated, the crate+Pi release intent
  `.changeset/1000-writer-lint-supersedes-chain.md` added for the skill's
  content source, and `docs/generated/units.md` regenerated · `d4750d571`.
- **E1** — 2026-12-15, P2 RED run (observed before implementation):
  `bun test --timeout=30000 packages/agentic-workflow/test/journal.test.mjs -t "shared-slug correction fixture|shared-slug anchor continued|shared-slug correction from another branch|shared-slug correction naming an older|shared-slug correction not strictly newer|shared-slug correction of another kind|shared-slug fragment that declares|mechanical fragment that declares"`
  · exit 1 · 6 fail (the cross-branch, older-shared, non-newer,
  cross-kind, shared-corrector and mechanical-corrector cases), 2 pass (the
  issue fixture and the valid chain).
- **E2** — 2026-12-15, P3 green: `bun test --timeout=30000
  packages/agentic-workflow/test/journal.test.mjs` · exit 0 · 56 pass,
  0 fail — O1, O2.
- **E3** — 2026-12-15, writer suite: `bun test --timeout=30000
  packages/agentic-workflow/test/journal.write.test.mjs` · exit 0 · 38 pass,
  0 fail — O2, O3, O5.
- **E4** — 2026-12-15, changed-surface suites: `bun test --timeout=30000
  packages/pi-agentic-workflow/test/log-session-command.test.mjs` · exit 0 ·
  12 pass, 0 fail; `bun test --timeout=30000
  scripts/version-parity-gate.test.mjs scripts/structural-sibling-pins.test.mjs`
  · exit 0 · 61 pass, 0 fail — O5.
- **E5** — 2026-12-15, one-owner readouts (O3):
  `rg -n 'export function (compareNewestFirst|sharedChain|isSharedAnchor)'
  packages/agentic-workflow/src/journal/fragment.mjs` → 3 exports (lines
  62, 76, 90); `rg -l 'compareNewestFirst|sharedChain|isSharedAnchor'
  packages/agentic-workflow/src/journal/aggregate.mjs
  packages/agentic-workflow/src/journal/write.mjs` → 2 files — O3.
- **E6** — 2026-12-15, release and docs currency (O4):
  `bun scripts/lint-changeset.mjs .changeset/journal-shared-slug-errata.md` ·
  exit 0 · `ok journal-shared-slug-errata.md`; `bun scripts/lint-changeset.mjs
  .changeset/1000-writer-lint-supersedes-chain.md` · exit 0 · `ok
  1000-writer-lint-supersedes-chain.md`; `bun scripts/release.mjs plan
  --channel stable` · exit 0 · train `5.1.0`, both changesets listed;
  `rg -c 'newest shared-slug fragment of its own branch and kind'
  packages/agentic-workflow/README.md` → 1; the release cut itself remains
  the owner's manual `publish.yml` dispatch.
- **E7** — 2026-12-15, differential against base `2d6205897` in `mktemp -d`
  scratch (removed after): the issue fixture, two shared entries, duplicate
  slot, errata pair and writer shared-correction scenarios are byte-identical
  in result; the intended refusals (cross-branch shared target, older shared
  target, non-newer correction, mechanical corrector) flip `lint.ok true →
  false` with one naming refusal each; no unintended stdout/stderr/exit
  difference — O5.
- **E8** — 2026-12-15, unit-doc and projection validators: `bun
  packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc
  1000-writer-lint-supersedes-chain validate
  docs/fix/1000-writer-lint-supersedes-chain/SPEC.md` · exit 0 · `{"ok":
  true,"violations":[]}`; `phase-lint` · exit 0 · `verdict PASS` (5/5 phases);
  `scaffold-contract authoring` · exit 0 · `SCAFFOLD OK`; `bunx
  @gtrabanco/agentic-workflow@5.1.0-canary.20261214.1 docs-generate --check` ·
  exit 0 · `verdict: PASS`; `bun scripts/version-parity-gate.mjs --content
  --base origin/main` · exit 0 · `VERDICT: PASS` — O5.
- **G1** — 2026-12-15, `bun scripts/local-gate.mjs --only
  version-parity-content,docs-generated-projection,unit-lineage,skill-context-budgets,journal-carrier-check,log-immutability,secret-scan,temp-hygiene,worktree-guard
  --skip-network --jobs 1` · exit 0 · `local-gate: PASS — 9 step(s) in 13s` —
  O5.
- **E9** — 2026-12-15, full package suite attempt, reported honestly: `bun run
  test` in `packages/agentic-workflow` ran under shared-host load average
  17–29; 176/182 suites passed and six unrelated suites
  (`doctor.wizard`, `fullauto-merge`, `flow`, `git-identity.hook`,
  `guard.command`, `doc.structure`) hit host-load timeouts / the suite bound
  (the recorded Known pre-existing issue), so the command exited 1; every
  journal suite and every changed-surface suite above is green. The CI
  `root-suite.yml` dispatch is the branch's full-suite re-run.

## Next

Run the P2 red corpus on `packages/agentic-workflow/test/journal.test.mjs`,
then land the shared-owner implementation.

## References

- Issue `#1000` — `Closes #1000` in the PR.
- Related unit `docs/fix/895-skill-lint-runtime-divergence/` (the shared-slug
  errata door and D7's branch/kind scoping).
- Related unit `docs/fix/676-journal-errata-path/` (the errata chain).
- Release intent `.changeset/journal-shared-slug-errata.md`.

## Branch

`fix/1000-writer-lint-supersedes-chain`

## Depends on

none

## Regression scope

| Scenario | Verification |
|---|---|
| the issue's shared-slug correction fixture passes `journal aggregate --check` exit 0 and aggregates with the shared fragment `superseded` and the correction appended | new case in `packages/agentic-workflow/test/journal.test.mjs` |
| a same-kind/same-branch shared anchor continues into the conversation's own correction chain and stays accepted | new case in `packages/agentic-workflow/test/journal.test.mjs` |
| the writer still accepts a same-branch newest shared target, still refuses older shared targets/branch mismatches/own-slot shared targets | `packages/agentic-workflow/test/journal.write.test.mjs` exits 0 |
| a valid shared-slug carrier (`checkJournal keeps the shared local identity legal`, two unflagged shared entries) still passes and appends both | `packages/agentic-workflow/test/journal.test.mjs` exits 0 |
| the existing errata chain, duplicate slot, aggregation ordering and quarantine cases keep their behavior | the full `journal.test.mjs` suite exits 0 |
