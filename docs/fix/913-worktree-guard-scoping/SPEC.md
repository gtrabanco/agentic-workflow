---
type: fix
scope: small
ac-hash: 38051c8a19ca883a52f370a8efa9e3d6c2b185ef0fe53e477f6cc33bc1e7b145
roadmap_summary: Issue [#913](https://github.com/gtrabanco/agentic-workflow/issues/913) (M) — the push gate's `worktree-guard` step audited the whole repository, so another session's merged-and-clean worktree rebounced an innocent unit's push (5× in one PR); it now audits the pushed scope (`--scope <ref|path>`, branch↔flat-name law) with foreign findings report-only, and a `worktree-session@1` stamp written by the pi extension marks live worktrees so attribution no longer needs a hand cleanup.
---

# fix/913-worktree-guard-scoping

> One-line: `local-gate`'s `worktree-guard` step judged the *whole box*: unit X's
> finished-but-not-yet-removed worktree (`STALE`, legitimately) failed unit Y's
> push. The step now audits the scope the push owns — the pushed ref, its flat
> worktree name, and the pushing checkout — and reports every foreign finding
> without blocking on it. The second half is attribution: nothing recorded who
> created a worktree, so the guard could not tell a leftover from an in-flight
> session; the pi extension now stamps the worktree it runs in
> (`<per-worktree git dir>/aw-session.json`, `worktree-session@1`) and the guard
> reads liveness from it, so a live session's worktree is reported and never
> pruned.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"deepseek-v4-flash"},"reasoning_effort":"high"}
```

```text
retention-declaration@1
path | disposition
TASKS.md | trimmable · legacy carrier
SPEC.md | kept
decisions.md | kept
known-issues.md | kept
planning-obligations.md | kept
planning-evidence.md | kept
external-verify.md | trimmable
```

## Issue

`#913` — tracked issue in the project's forge, label `bug`, severity recorded as
`medium — operational, not correctness`. The PR closes it via `Closes #913`.
Applied through the owner's local inline workflow: the planning ledgers are
frozen in this document at cut, no `review-change`/`audit-pr`/fold cycle runs on
this change, and the only machinery this unit runs is the repository's
deterministic gate (owner instruction, `## Log` L2).

## Specs

The issue's own text, verbatim. S1–S2 are its two defects, S3–S4 its root cause,
S5–S6 the owner-sanctioned fix split, S7 the reproducer that is this unit's
frozen failure corpus, and S8 its severity and sequencing.

**S1 — the cross-unit false block, the reproducible defect.**
> **Cross-unit false block (the reproducible one).** A worktree of unit X that is merged-and-clean (legitimately `STALE` — its owner session hasn't removed it yet, or its verdict is about to land) fails the push of unit Y. Unit Y's diff, gate and history can be flawless; the red is entirely foreign state. Observed 5× in one PR's push sequence.

**S2 — the live-session attribution gap.**
> **Live-session attribution gap.** For worktrees of *live* sessions the guard cannot distinguish "leftover" from "in flight": `DETACHED`/`STALE` verdicts flip minute-to-minute on third-party worktrees while another push's hook is running (875 flipped `DETACHED → STALE → alive` across three consecutive hook runs). The guard is correct per signature, but the gate treats foreign in-flight state as blocking.

**S3 — the root cause: a push-gate step auditing state it does not own.**
> **Scope:** the push-gate step audits global state it doesn't own. `local-gate`'s own header says "no former remote job (issue #476) — CI never carries worktrees", assuming a single-operator box; the repo's documented working model (batch-scheduler, parallel lanes, relay) is multi-session on one box.

**S4 — the root cause: no attribution, so liveness is undecidable.**
> **Attribution:** nothing records who created a worktree, so "live" vs "orphaned" is undecidable from git metadata alone.

**S5 — fix A, the deterministic scope (portable, all hosts).**
> **A — deterministic scope in the crate (portable, all hosts):** the push-gate's `worktree-guard` step audits only the worktree(s) belonging to the ref being pushed (branch ↔ flat worktree name mapping is already the repo law, `docs/workflow/WORKTREES.md` § naming), or equivalently grows a `--scope <ref|path>` flag; foreign worktrees are reported but **non-blocking**. All 6 signatures stay enforced *within* the audited scope; `STALE` of a foreign unit stays a reported finding — just never a bounce of another unit's push. No skill prose changes; the skills keep citing `runner` unchanged.

**S6 — fix B, session attribution in the pi package (code-only, no prose).**
> **A+B — session attribution in `pi-agentic-workflow` (code-only, no prose):** the pi extension already owns conversation identity (host session id; the journal's conversation slug, `journal write --session` one-entry law) and pi's own subagent layer creates/cleans worktrees with host-known paths. The extension stamps its worktrees (e.g. `git config aw.session <slug>` in the worktree's local config, or a marker file) at creation, and the guard reads it: a worktree with a **live session owner** is never a push-blocking finding for another unit (STALE of another unit still reports). B is feasible only here because the session carrier exists in pi code; skills-only hosts cannot promise it, so B never enters `skills/` prose — per the guide's host-adapter sanction (portability/adapter features only).

**S7 — the reproducer, which is the frozen failure corpus.**
> 1. On a box with a concurrent session working unit X in `.worktrees/fix-X-*` whose PR has just merged (or is mid-recut), push unit Y from its own clean worktree.
> 2. `git push` → pre-push hook → `local-gate` → `worktree-guard` → `FINDING .worktrees/fix-X-* — STALE …` → `verdict: FAIL` → `error: failed to push some refs`. Unit Y is blocked by X's housekeeping.

**S8 — severity, surfaces and sequencing.**
> medium — operational, not correctness: pushes rebound on a shared box; manual third-party cleanup; the final push needed several retries (and elapsed > 1 h of wall time across attempts). No work was destroyed (the guard's own `--prune` is non-destructive; removals here were hand-verified clean+merged).
>
> - `scripts/local-gate.mjs` (the push-range step wiring) + `scripts/worktree-guard.mjs` (`--scope` flag) — A
> - `packages/pi-agentic-workflow` (extension: stamp the session on worktrees it manages) + the guard's reader — B (pi-only, never skill prose)

**D1 — decision taken at cut: B's carrier is a marker file, not `git config`.**
S6 offers "e.g. `git config aw.session <slug>` in the worktree's local config, or a
marker file". The git-config spelling is refused on measurement: in a linked
worktree `git config --local` writes the **shared** `$GIT_COMMON_DIR/config` (every
worktree of the repository inherits the stamp — the opposite of attribution), and
`git config --worktree` refuses unless `extensions.worktreeConfig` is enabled
repo-wide, a shared side effect this unit does not get to impose (E2). The marker
file lives in the worktree's own admin dir (`<common>/worktrees/<name>/aw-session.json`),
is invisible to the working tree (so `isDirty` cannot be influenced by it), and is
removed by git with the worktree. D1 also fixes the liveness rule: `live` means
the recorded pid is alive on the recorded host **or** the stamp is younger than
`--live-ttl` (default 900 s), refreshed by the extension on `session_start` and
`turn_start`.

```text
spec-requirement@1
kind | shape | what it orders
requirement | **S<n>[a-z]? — <title>.** | one requirement; the id is what a task links and a finding cites
quote | > <the requester's words, verbatim> | the requirement's own text, unedited apart from a marked elision
correction | **S<n><letter> — <title>.** | an appended amendment to requirement S<n>; never an edit of it
```

## Acceptance criteria

Frozen at the cut; the `ac-hash:` frontmatter line is this section's SHA-256.
One criterion per requirement, each naming the check that proves it.

1. **(S1, S5, S7) A foreign merged worktree never rebounds another unit's push.**
   `bun test scripts/worktree-guard.test.mjs` exits 0 with the `#913` case: two
   worktrees, `foreign` merged-and-clean and `own` unmerged, then
   `--scope fix/913-own` — exit 0, `REPORT <foreign> — STALE: … · foreign to the
   audited scope`, `verdict: PASS`.
2. **(S5) Every signature stays enforced inside the scope.** The same suite exits
   0 with the case where the *scoped* worktree is itself merged-and-clean:
   `FINDING <own> — STALE: …` and `verdict: FAIL`, exit 1.
3. **(S5) The branch ↔ flat-name law puts the pushed ref's own worktree in scope.**
   The same suite exits 0 with the case where the worktree is `.worktrees/fix-913-own`
   with a `DETACHED` HEAD and the scope is the ref `fix/913-own`: `FINDING
   .worktrees/fix-913-own — DETACHED`, exit 1 — so a mid-recreate worktree of the
   pushed unit is still judged, never excused as foreign.
4. **(S5) The push gate hands the scope down.** `bun test scripts/local-gate.test.mjs`
   exits 0 with two cases: the installed hook's recorded argv carries
   `--push-ref refs/heads/<the pushed branch>` for a single publishable ref, and
   `stepArgv` composes `--scope <ref>` plus `--scope <root>` for the
   `worktree-guard` step (and for no other step).
5. **(S2, S6) A live stamp makes a worktree report-only and unprunable.**
   `bun test scripts/worktree-guard.test.mjs` exits 0 with the case where a
   merged-and-clean worktree carries a `worktree-session@1` stamp for the
   *current* pid: unscoped run → exit 0, `REPORT … — LIVE: session …`, `verdict:
   PASS`; `--prune` → `SKIP … — live session`, the directory survives.
6. **(S4, S6) A dead stamp never launders the finding.** The same suite exits 0
   with the case whose stamp records an absent pid and an old `updated`:
   `FINDING … — STALE: …`, exit 1, and `--prune` removes it.
7. **(S6) The extension writes the stamp.** `bun run test` inside
   `packages/pi-agentic-workflow` exits 0 with `test/worktree-session.test.mjs`:
   a linked-worktree fixture gains `<git-dir>/aw-session.json` carrying
   `contract: worktree-session@1`, the host session id, the pid, the host name and
   `updated`; a refresh moves `updated`; the primary checkout gains no stamp; a
   checkout that is not a repository answers `written: false` with its reason
   instead of throwing.
8. **(S3, S8) No unrequested behaviour delta.** The guard invoked with no flags
   over the fixture matrix prints the same lines and the same exit status as the
   base commit's copy — the differential of `## Log` E6. The six signature codes,
   the fixed block shape, `--json`'s fields and the exit contract are unchanged.
9. **(S8) The prose and the release intent name the new contract.**
   `bun scripts/lint-changeset.mjs .changeset/913-worktree-guard-scoping.md` exits
   0, `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check`
   exits 0, and `docs/workflow/WORKTREES.md` states that the push gate audits the
   pushed scope while the whole-repo sweep is the manual `--prune` run.

## Impact

- `scripts/worktree-guard.mjs`: `--scope <ref|path>` (repeatable), the session
  stamp reader, `--live-ttl`, and the report-vs-finding split. The audit's six
  signature codes, the fixed stdout block, `--json`'s existing fields, `--prune`'s
  repair/remove/skip vocabulary and the exit contract stay as they are; a seventh
  report code (`LIVE`) is added beside the existing report-only `OUTSIDE`.
- `scripts/local-gate.mjs`: `--push-ref <ref>` (repeatable) reaches the step
  through `stepArgv` for steps declaring `worktreeScope: true`; the pre-push hook
  body collects the publishable refs it already parses and passes them. No other
  step receives the flag.
- `packages/pi-agentic-workflow`: a new Pi-free module (`src/worktree-session.ts`)
  and two listeners in `src/extension/index.ts` (`session_start`, `turn_start`).
  No command surface, no config key, no skill prose.
- Consumers of the guard's text: `scripts/local-gate.mjs`'s step (unchanged argv
  shape plus the scope flag), `scripts/inviolable-rules.test.mjs` (pins the
  `worktree-audit` row, not the output), `scripts/release-workflows.test.mjs`
  (pins the step id, not its flags). `docs/workflow/GATE_INVENTORY.md`'s
  `worktree-audit` row and `AGENTS.md`'s gate paragraph describe the step, and
  `docs/workflow/WORKTREES.md` describes the sweep — the three prose surfaces.

## Surfaces

- `scripts`
- `packages/pi-agentic-workflow`
- `docs`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `scripts/local-gate.mjs`'s `worktree-guard` step | declares `worktreeScope: true`; `stepArgv` appends `--scope <pushed ref>…` and `--scope <root>` | P5 |
| The pre-push hook body (`hookBody()`) | collects the local ref of every publishable line and passes `--push-ref <ref>` per ref | P5 |
| `packages/pi-agentic-workflow/src/extension/index.ts` | registers the stamp on `session_start` and refreshes it on `turn_start`, beside the existing `sessionIdOf(ctx)` reads | P7 |
| `packages/pi-agentic-workflow/src/worktree-session.ts` | the writer the guard's reader is contracted against (`worktree-session@1`) | P7 |
| `docs/workflow/WORKTREES.md` | states the two audit modes (scoped gate step vs manual whole-repo `--prune`) and the stamp | P8 |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| security-by-default | the stamp file and the guard's reads | covered — the stamp is written into the worktree's own git admin dir (never the working tree, never the shared config, D1); every path is resolved from git's own output, and no shell string is built |
| error states | a stamp that does not parse, a worktree with no admin dir, a checkout that is not a repository | covered — the guard treats an unreadable stamp as "no attribution" (today's behaviour) and the writer returns `written: false` with its reason instead of throwing |
| observability | the guard's block | covered — one `REPORT … — LIVE` line names the session and the stamp age; the scoped report lines say `foreign to the audited scope` |
| performance | the guard's per-worktree work | covered — the admin-dir map is one `readdir` plus one small file read per worktree, no extra git spawn (*the scope* costs none either) |
| a11y, i18n-and-copy | n/a — no user-facing surface | n/a |

## Retirements

Strictly additive: no signature, code, flag, field or line is removed. The
surface inventory (`runner residual-classify --inventory --base main`) lists the
added surfaces and their consumers:

- `--scope` / `--push-ref` / `--live-ttl`: consumers in the same change (the gate
  step and the hook) — P5.
- the `LIVE` report code: the reader that emits it is this unit, and its own
  suite records it — P3.
- `worktree-session@1`: written by P7, read by P3, so the consumer ships in the
  same PR.

## Non-goals

- Changing the six signature codes, their meaning, or the audit's block shape.
- Pruning automatically: `--prune` still never runs from the push gate, and
  `aw.worktreePrunePolicy` keeps governing the one `git worktree prune`.
- Deciding liveness across hosts: the stamp records the host, and a pid it cannot
  see is only ever a TTL fact.
- Any `skills/` prose (S6's reach limit) and any new config key: `--live-ttl` is a
  command flag with a constant default, not a tunable in the unified config.
- Attributing worktrees created outside pi (`git worktree add` by hand keeps no
  stamp, and then nothing changes).

## Risk tier

- **Tier** — `standard` · **Task Size** — `small`
- **Named high-risk item** — none — not a high-tier unit

Verdict verbatim from `runner ceremony tier classify --paths <the planned set>`
(`risk-tier-verdict@1`: `tier: standard`, `reason_kind: executable-content`,
`signals: []`, `task_size.ceremony: unit-doc`, `task_size.verification: gates`).

## Future

none

## Future cost

- The stamp's `worktree-session@1` shape has one writer
  (`packages/pi-agentic-workflow/src/worktree-session.ts`) and one reader
  (`scripts/worktree-guard.mjs`). It binds whoever changes it: bump the contract
  token in both, or the guard reads the old file as unattributed and the incident's
  attribution half silently regresses.
- A future runner subcommand that audits worktrees must take the same `--scope`
  rather than growing a second scope notion: the matcher (ref equality OR the
  branch↔flat-name path OR path equality) is the guard's, and a copy is a second
  truth.

## Applicable tests

- `bun test scripts/worktree-guard.test.mjs`
- `bun test scripts/local-gate.test.mjs`
- `bun run test` in `packages/pi-agentic-workflow`
- `bun scripts/local-gate.mjs` — the gate, in the foreground

## Known pre-existing issues

1. **`pi-node-compat` fails under an ambient embedding environment** — roadmap
   item [#885](https://github.com/gtrabanco/agentic-workflow/issues/885). **Resolved
   2026-12-14** (was open at this row's 2026-12-06 writing): the decision-window
   fixture landed on `main` (`6e7b8559d`, the issue closed, the roadmap row
   `done`) and arrived here with the `c5cdb9164` integration — measured on this
   branch's merged tree: `node --test --test-timeout=10000
   test/embed-profile-e2e.test.mjs test/embed-profile-default-on.test.mjs`
   under exported `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL/MODEL/API_KEY` and
   `NAN_API_KEY` · 32 pass / 0 fail, and the whole node leg
   (`bun run test:node` under the same hostile env) · 1348 pass / 0 fail. No
   hatch needed; the row stays as the dated record.
2. **The gate is not its own subject.** No `dimension-regression` surface names
   `scripts/`, so a range touching only the guard answers `not-applicable` on
   itself. **does-not-affect:** the sibling suites are the declared carriers and
   they run in the root suite.
3. **`corpus-delta-check.test.mjs`'s real-tree case crossed its declared 30 s per-test
   budget under a loaded box.** Two push attempts on 2026-12-06 (gate pools sized
   `auto` then `2`) died at 30.4 s / 30.6 s on `check: the real tree passes at HEAD
   and its carrier is the declared one` while the box carried load 13.9 on 6 CPUs;
   the same case measures 12.3 s standalone at that load, and `local-gate: PASS` was
   observed at `45bb6d051` minutes earlier. The push used the hook's own recorded
   hatch (`AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1`) with the reason carried to the PR.
   **Resolved 2026-12-14 by the row's own re-measure discipline**: the allowlist
   row `scripts/corpus-delta-check.test.mjs` re-pins the per-test bound to 90000 ms
   — 3.0× the recorded worst measure (30.4 s), the family standard the row itself
   names — with this session's fresh measurements recorded (case 3.6 s and suite
   10.5 s through `scripts/run-root-suite.mjs` at load 12.7; the G3 reds were the
   pool's five concurrent suites at load 13.9, exactly the 2026-12-06 30001 ms
   precedent the row already carries). The case's own `timeout:` declaration moves
   with the row, no assertion touched.
4. **`ceremony roadmap fixrow` does not exist in this pin** (`unknown-op`, ops:
   `read, list, row-upsert, settle, check`). **Superseded 2026-12-14** — the
   2026-12-06 search stopped at the first surface: the same pin's file-scoped
   writer `agentic-workflow roadmap <file> fixrow <json> --expect <revision>`
   (issue #498, `bin/agentic-workflow.mjs:1912`) carries `fixRowUpsert` and is
   the writer the #921 settle used (`a69f149ce`). It is what settled this row to
   `done · [#957]` — CAS-proved on a scratch copy first, key cell preserved, no
   `undefined` junk row (the bare no-payload invocation inserts one — that
   invocation shape is never used). The `ceremony roadmap` object still lacks
   the op in every published canary through `20261211.1`; `row-upsert` remains
   the vocabulary-validated writer there.

## Tasks

P1…P9, dependency-topological, smallest within a ready set.

- P1 — Cut this unit doc with both planning ledgers embedded, the frozen acceptance criteria, the computed risk tier and the issue quotes (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs scaffold-contract authoring 913-worktree-guard-scoping` matches `verdict SCAFFOLD OK`)
  (Implements: S1, S2, S3, S4, S5, S6, S7, S8)
  - Relevant files: docs/fix/913-worktree-guard-scoping/SPEC.md
- P2 — RED: land the `#913` guard cases alone — the foreign-STALE reproducer, the in-scope finding, the flat-name mapping, the path scope, the live stamp, the dead stamp (validator: `bun test scripts/worktree-guard.test.mjs` exits 1 with those cases failing)
  (Implements: S1, S2, S4, S5, S6, S7)
  - Relevant files: scripts/worktree-guard.test.mjs
- P3 — The scoped audit and the stamp reader in the guard (validator: `bun test scripts/worktree-guard.test.mjs` exits 0)
  (Implements: S1, S2, S4, S5, S6)
  - Relevant files: scripts/worktree-guard.mjs
- P4 — RED: land the gate-wiring cases alone — the hook passes `--push-ref`, `stepArgv` composes the scope for the one step (validator: `bun test scripts/local-gate.test.mjs` exits 1)
  (Implements: S5, S7)
  - Relevant files: scripts/local-gate.test.mjs
- P5 — The gate wiring: `--push-ref`, the `worktreeScope` step flag, the hook body (validator: `bun test scripts/local-gate.test.mjs` exits 0)
  (Implements: S1, S5, S7)
  - Relevant files: scripts/local-gate.mjs
- P6 — RED: land the pi suite alone for the stamp writer (validator: `bun test test/worktree-session.test.mjs` in `packages/pi-agentic-workflow` exits 1)
  (Implements: S6)
  - Relevant files: packages/pi-agentic-workflow/test/worktree-session.test.mjs
- P7 — The stamp writer and its two listeners (validator: `bun run test` in `packages/pi-agentic-workflow` exits 0)
  (Implements: S2, S6)
  - Relevant files: packages/pi-agentic-workflow/src/worktree-session.ts, packages/pi-agentic-workflow/src/extension/index.ts
- P8 — Docs and state: the worktrees guide's two audit modes, the changeset, the roadmap fix row through its writer, the journal entry (validator: `bun scripts/lint-changeset.mjs .changeset/913-worktree-guard-scoping.md` exits 0 AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0)
  (Implements: S5, S6, S8)
  - Relevant files: docs/workflow/WORKTREES.md, .changeset/913-worktree-guard-scoping.md, docs/ROADMAP.md
- P9 — Verification: the unscoped differential against the base copy and the whole gate in the foreground (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S3, S8)
  - Relevant files: scripts/local-gate.mjs

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

### Planning evidence

Column order and vocabularies are owned by
`skills/pre-execution-review/references/LEDGERS.md` §1; this is the S carrier, so
the embedded table below **is** the ledger.

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | known (read this session) | the guard audits every entry of `git worktree list --porcelain` under the main repo root and turns each signature into a blocking finding; `--scope` does not exist today | `scripts/worktree-guard.mjs:186-275` (audit), `:82-99` (parseArgs); read 2026-12-06 | current | S1, S5, O1, O4 |
| PE-002 | known (read this session) | the gate dispatches the guard as one offline step (`argv: [NODE, "scripts/worktree-guard.mjs"]`, `tests: false`, no `pushBase`) | `scripts/local-gate.mjs:406-415`; read 2026-12-06 | current | S1, S3, O5 |
| PE-003 | known (read this session) | the hook body already parses git's pre-push stdin line by line for the base, but keeps only the two shas (`while read -r _local_ref local_sha _remote_ref remote_sha`) — the pushed ref names are discarded, so a step cannot scope by ref today | `scripts/local-gate.mjs:1056-1074` (`hookBody`); read 2026-12-06 | current | S5, O5, O6 |
| PE-004 | known (read this session) | `stepArgv` is the one place run-time flags reach a step: `pushBase` + `remote` (dropped when no base) and `bailFlag`; a new flag must be declared per step, and the gate's `--push-base` also gates the impact skip | `scripts/local-gate.mjs:818-825`, `:1218-1260`; read 2026-12-06 | current | S5, O5, O6 |
| PE-005 | known (read this session) | the branch↔flat-name law is `.worktrees/<branch with / → ->`, and `<repo>/.worktrees` is the guard's default legal home | `docs/workflow/WORKTREES.md:56-70`; `scripts/worktree-guard.mjs:206`; read 2026-12-06 | current | S5, O2, O3 |
| PE-006 | measured (this session) | the frozen failure reproduces in `mktemp -d`: with a foreign merged-and-clean worktree and an own unmerged one, today's guard answers `FINDING …/wts/foreign — STALE: branch feat/foreign is merged into main`, `verdict: FAIL`, exit 1 — the red that bounced unit Y's push | `## Log` E1 | current | S1, S7, O1 |
| PE-007 | measured (this session) | in a linked worktree `git config --local aw.session foo` writes the **shared** `<common>/config`, and `git config --worktree --get` refuses (`--worktree cannot be used with multiple working trees unless the config extension worktreeConfig is enabled`) — so the git-config spelling of S6 stamps every worktree and the `--worktree` spelling needs a repo-wide extension | `## Log` E2 | current | S6, D1, O8 |
| PE-008 | measured (this session) | a linked worktree's admin dir is discoverable without spawning git per entry: `<common>/worktrees/<name>/gitdir` holds `<absolute worktree path>/.git`; this repository's five worktrees resolve that way | `## Log` E3 | current | S4, S6, O8, O9 |
| PE-009 | known (measured this session, registry) | pi's peer floor is `>=1.1.0` and that published version exposes `on("session_start")`, `on("turn_start")` and `on("agent_settled")`, so the heartbeat needs no event above the floor | `packages/pi-agentic-workflow/package.json:66-69`; `## Log` E4 | current | S2, S6, O9 |
| PE-010 | known (read this session) | the extension already reads the host session id (`sessionIdOf(ctx)`) and registers `session_start` and `agent_settled`, so the stamp writer has a home and a seam a suite can drive | `packages/pi-agentic-workflow/src/extension/index.ts:223-226,606,926`; read 2026-12-06 | current | S6, O9 |
| PE-011 | known (read this session) | `scripts/red-first.mjs`'s case rule refuses a commit that adds case lines to a suite while touching that script's implementation, so each suite lands in its own commit before its script | `scripts/red-first.mjs:60-80`; `AGENTS.md` § Working rules (IR4); read 2026-12-06 | current | O1, O5 |
| PE-012 | known (read this session) | `ceremony roadmap row-upsert --slug <nn-slug> --status <s> --issue <n> --summary <text>` is the fix-row writer here (`fixRowUpsert`); `roadmap fixrow` is not in this pin | `packages/agentic-workflow/src/runner/ceremony/roadmap.mjs:90-124`; `## Log` E5 | current | O10 |

### Obligations

One row per normative behaviour, invariant, use case and required failure state.
Every row is `planned` at the cut and flips only on a foreground validator run
whose receipt lands where `required-evidence` says.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 · S5 · S7 · PE-001 · PE-006 | **The frozen failure (S7's step 2):** a foreign merged-and-clean worktree no longer fails the push of the unit that owns a different worktree — it prints a foreign report and the verdict is `PASS`, exit 0 | P3 | P2, P3 | direct application (this session) | `bun test scripts/worktree-guard.test.mjs` exits 0 with the `#913` foreign-STALE case | the `E` line naming the case, the foreign report line and the verdict | verified |
| O2 | S5 · PE-005 | **All six signatures stay enforced inside the scope:** the scoped worktree's own `STALE` still blocks, exit 1 — the scope narrows *what blocks*, never *what is checked* | P3 | P2, P3 | direct application (this session) | `bun test scripts/worktree-guard.test.mjs` exits 0 with the in-scope STALE case | the `E` line naming the case and the `FINDING` line | verified |
| O3 | S5 · PE-005 | **The branch ↔ flat-name law is the mapping:** a scope naming a ref also names `.worktrees/<flat>` for that ref, so a worktree of the pushed unit that lost its branch line (detached mid-recreate) is judged in scope, not excused as foreign | P3 | P2, P3 | direct application (this session) | `bun test scripts/worktree-guard.test.mjs` exits 0 with the detached-flat-name case | the `E` line naming the case and the `DETACHED` finding | verified |
| O4 | S5 · PE-001 | **A scope may name a path:** `--scope <path>` puts that worktree in scope and leaves the rest report-only, so the gate can scope to the pushing checkout without inventing a ref | P3 | P2, P3 | direct application (this session) | `bun test scripts/worktree-guard.test.mjs` exits 0 with the path-scope case | the `E` line naming the case | verified |
| O5 | S1 · S3 · S5 · PE-002 · PE-003 · PE-004 · PE-011 | **The push gate hands the scope down:** the hook passes every publishable ref as `--push-ref`, and `stepArgv` composes `--scope <ref>` plus `--scope <root>` for the `worktree-guard` step alone | P5 | P4, P5 | direct application (this session) | `bun test scripts/local-gate.test.mjs` exits 0 with the hook-argv and step-argv cases | the `E` line with both cases and the recorded argv | verified |
| O6 | S5 · PE-003 | **No ref is lost on the hook's path:** a deletion-only push and a push that sends nothing keep their existing outcomes, and the ref list is passed only for publishable lines | P5 | P4, P5 | direct application (this session) | `bun test scripts/local-gate.test.mjs` exits 0 with its `#580` cases unchanged | the `E` line with the suite tally | verified |
| O7 | S5 · PE-001 | **The unscoped audit keeps its whole-repo mandate:** with no `--scope`, every signature blocks exactly as before (the manual sweep), and `--prune` fixes only what it may | P3 | P2, P3 | direct application (this session) | `bun test scripts/worktree-guard.test.mjs` exits 0 with its pre-existing cases unchanged | the `E` line with the suite tally | verified |
| O8 | S2 · S4 · S6 · D1 · PE-007 · PE-008 | **A live stamp is never push-blocking and never pruned:** a worktree stamped `worktree-session@1` for the current pid is a `REPORT … — LIVE` line (verdict `PASS`, exit 0) and `--prune` answers `SKIP … — live session`, leaving the directory | P3 | P2, P3 | direct application (this session) | `bun test scripts/worktree-guard.test.mjs` exits 0 with the live-stamp case | the `E` line naming the case, the LIVE report and the SKIP line | verified |
| O9 | S4 · S6 · D1 · PE-009 · PE-010 | **A dead or absent stamp changes nothing:** an unparsable stamp, an absent pid with an old `updated`, or no file at all leaves today's finding in place (exit 1 for a stale worktree, removed by `--prune`) | P3, P7 | P2, P3, P6, P7 | direct application (this session) | `bun test scripts/worktree-guard.test.mjs` exits 0 with the dead-stamp case AND `bun run test` in `packages/pi-agentic-workflow` exits 0 | the `E` lines with both suites' tallies | verified |
| O10 | S6 · PE-009 · PE-010 | **The extension writes the stamp the guard reads:** a linked worktree gains `<git-dir>/aw-session.json` with `contract`, `session`, `pid`, `host`, `updated`; a refresh moves `updated`; the primary checkout gets none; a non-repository answers `written: false` with its reason | P7 | P6, P7 | direct application (this session) | `bun run test` in `packages/pi-agentic-workflow` exits 0 with `test/worktree-session.test.mjs` | the `E` line naming the case and the file's keys | verified |
| O11 | S3 · S8 · PE-011 | **No unrequested delta:** the unscoped guard's stdout and exit over the fixture matrix equal the base commit's copy; the six codes, the block shape, `--json`'s fields and the exit contract are untouched | P9 | P9 | direct application (this session) | the `mktemp -d` differential: base copy vs head over the same fixtures, comparing stdout and exit | the `E` line with the per-fixture comparison and the named difference set | verified |
| O12 | S8 · PE-012 | **Docs and state through their writers:** the worktrees guide names the two audit modes, a changeset names the touched package at `patch`, the fix row lands through `ceremony roadmap row-upsert`, the projection is emitted, and the session entry goes through `runner journal write` | P8 | P8 | direct application (this session) | `bun scripts/lint-changeset.mjs .changeset/913-worktree-guard-scoping.md` exits 0 AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0 AND `bun scripts/version-parity-gate.mjs --content --base main` exits 0 | the `E` lines with the three verdicts and the row's receipt | verified |
| O13 | S3 · S8 | **No hidden red:** the whole gate runs in the foreground and every failure it reports is named as this change's or a recorded pre-existing issue | P9 | P9 | direct application (this session) | `bun scripts/local-gate.mjs` exits 0 | the `G` line with the gate verdict and the step tally | verified |

## Triaged steps

> Pasted verbatim from `runner unit-route --triage
> 913-worktree-guard-scoping` after the unit doc existed; the machine's block is
> authoritative and the lane never re-derives it. The `relay-seam` question the
> block leaves open is answered by the owner's own instruction for this change
> (L2): local, inline, no relay packet — the phases run directly and the diff is
> handed back.

```text
TRIAGE — 913-worktree-guard-scoping (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/913-worktree-guard-scoping
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/913-worktree-guard-scoping/ (charter → docs/fix/913-worktree-guard-scoping/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 913-worktree-guard-scoping P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/913-worktree-guard-scoping/status.md then dispatch_relay(packet: ".agentic-workflow/relays/913-worktree-guard-scoping", leg: "1") as the final action · legs: 10 = 9 phases + 1 coherence review
```

## Findings

OPEN rows only. This unit runs the owner's local inline workflow, which does not
persist `review-change` findings; the owner's verdict is the review (`## Log`
R1).

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only. `L1` is the issue text verbatim (quoted in `## Specs`); every later
line carries one kind token from the closed set in `log-kind@1`.

- **L1** — 2026-12-06, the owner's request, verbatim:
  ```
  Apply to this repository: issue #913 and create the PR when finish the implementation
  ```
- **L2** — 2026-12-06, the owner's standing local-apply instructions (the
  `aw-local-apply` projection pasted in the same turn), verbatim in its operative
  part: `Work inline — never run this repo's own machinery on its own surgery`, `The
  one exception is the repo's deterministic gates (tests, lints) — run those
  always`, `Freeze the planning ledgers before the first line of code`, and `I am
  the external verifier. Do not self-approve, do not claim done before my
  verdict`.
- **E1** — 2026-12-06, the frozen reproduction (S7) in a throwaway fixture: a
  merged-and-clean foreign worktree plus the unit's own unmerged worktree, then
  `node scripts/worktree-guard.mjs --repo <fixture> --home <fixture>/wts` · exit 1
  · `FINDING wts/foreign — STALE: branch feat/foreign is merged into main` +
  `verdict: FAIL` — the red that bounced unit Y's push.
- **E2** — 2026-12-06, the carrier measurement (D1): in a `mktemp -d` fixture, from
  the linked worktree, `git config --local aw.session foo` wrote
  `<common>/config` (`[aw]\n\tsession = foo` visible in the shared file), and
  `git config --worktree --get aw.session` · exit 128 ·
  `fatal: --worktree cannot be used with multiple working trees unless the config extension worktreeConfig is enabled`.
- **E3** — 2026-12-06, the admin-dir discovery (PE-008): reading
  `<repo>/.git/worktrees/*/gitdir` resolved the five live worktrees' absolute
  paths (`…/.worktrees/fix-913-worktree-guard-scoping/.git`), so the guard needs no
  git spawn per entry.
- **E4** — 2026-12-06, the peer floor (PE-009): the published
  `@earendil-works/pi-coding-agent@1.1.0` types carry
  `on(event: "session_start")`, `on(event: "turn_start")` and
  `on(event: "agent_settled")` (`npm pack … @1.1.0` in `mktemp -d`, then `rg` on
  `dist/core/extensions/types.d.ts`).
- **E5** — 2026-12-06, the row writer (PE-012): `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261211.1
  ceremony roadmap fixrow` · exit 0 · `{"error":"unknown-op","op":"fixrow","ops":["read","list","row-upsert","settle","check"]}`
  — `row-upsert` is this pin's fix-row writer.
- **D1** — 2026-12-06, decided at cut on E2's measurement: fix B's carrier is the
  marker file `<per-worktree git dir>/aw-session.json` (`worktree-session@1`), not
  `git config aw.session` — the local scope stamps every worktree of the
  repository and the worktree scope needs a repo-wide extension. Liveness =
  recorded pid alive on the recorded host OR stamp younger than `--live-ttl`
  (default 900 s), refreshed by the extension on `session_start` and `turn_start`.
- **D2** — 2026-12-06, decided at cut: the gate scopes the step to the pushed refs
  **plus the pushing checkout's own path**, so a full local run (no `--push-base`,
  no refs) still judges the checkout it runs in and never another session's
  housekeeping; the whole-repo sweep stays the manual `--prune` run.

- **D3** — 2026-12-06, decided at implementation: AC8's "`--json`'s fields … unchanged"
  is read as *no pre-existing field changed*, and the scope run adds one field
  (`scopes`) that names what was audited. Nothing in the tree parses the guard's
  `--json` (`rg` over `scripts/`, `skills/` and the crate finds no consumer), so the
  addition breaks no reader; the frozen criteria are not rewritten.
- **P1** — 2026-12-06, the unit doc cut: `31a83735b`.
- **E6** — 2026-12-06, the differential (AC8/O11), base copy at `main` vs head, in
  `mktemp -d`: eight unscoped fixtures (healthy, foreign+own, detached, outside,
  dirty-stale, `ADMIN_NAMESPACE`, corrupted link, vanished directory) · stdout,
  stderr and exit **identical** in all eight; `--prune` on two identical fixture
  copies · stdout identical after path normalization, stderr identical, and the
  resulting `git worktree list` identical. The named difference set is empty.
- **P2** — 2026-12-06, the guard cases landed alone and failed on the unchanged
  guard: `71fe377dc` (19 pass, 8 fail).
- **P3** — 2026-12-06, the scoped audit and the stamp reader: `d2bae6750`;
  `bun test scripts/worktree-guard.test.mjs` · exit 0 · 27 pass.
- **P4** — 2026-12-06, the gate-wiring cases landed alone and failed: `fefaa3b94`
  (73 pass, 3 fail).
- **P5** — 2026-12-06, `--push-ref`, the `worktreeScope` step flag and the hook
  body: `c9c69d7af`; `bun test scripts/local-gate.test.mjs` · exit 0 · 76 pass.
- **P6** — 2026-12-06, the pi suite landed alone and failed on the missing module:
  `10a8c4531` (0 pass, 1 error).
- **P7** — 2026-12-06, the stamp writer and its two listeners: `459bc5191` and the
  suite correction `bc4933f35`; `bun run test` in `packages/pi-agentic-workflow` ·
  exit 0 · 1339 pass, `RUNNER-SUBCOMMANDS — pass: 80 names`.
- **E7** — 2026-12-06, the three suites in the foreground: `bun test
  scripts/worktree-guard.test.mjs` · exit 0 · 27 pass; `bun test
  scripts/local-gate.test.mjs` · exit 0 · 76 pass; `(cd packages/pi-agentic-workflow
  && bun run test)` · exit 0 · 1339 pass / 1 skipped.
- **P8** — 2026-12-06, docs and state: `50c750b37` — `docs/workflow/WORKTREES.md`,
  the `worktree-audit` inventory row, the changeset, the roadmap fix row through
  `ceremony roadmap row-upsert` and the emitted projection; the `WORKTREES.md`
  budget re-pinned to the measured 171 lines / 2,034 est with its recorded source
  line (the fix #571 exact-pin precedent). `bun scripts/lint-changeset.mjs
  .changeset/913-worktree-guard-scoping.md` · exit 0 · `ok 913-worktree-guard-scoping.md`;
  `runner docs-generate --check` · exit 0 · `PASS`.
- **G1** — 2026-12-06, the whole gate in the foreground: `bun scripts/local-gate.mjs`
  · exit 0 · `local-gate: PASS — 22 step(s) in 1111s`, `pi-node-compat: exit 0 in 86s`
  and the pi suite's 1339/1339 inside it. One red preceded it and was this change's
  own: `check-skill-context` refused `docs/workflow/WORKTREES.md` at 171 lines
  against its 159-line ceiling — fixed by the recorded budget re-pin above, never by
  trimming the new contract.

- **G2** — 2026-12-06, the whole gate re-run at the final head `45bb6d051` (the
  session entry included): `bun scripts/local-gate.mjs` · exit 0 · `local-gate:
  PASS — 22 step(s) in 1150s`, `pi-node-compat: exit 0 in 92s`.

- **G3** — 2026-12-06, two push attempts through the installed hook, each red on
  the same pre-existing case: `bun scripts/local-gate.mjs --skip-network --jobs auto
  --push-ref refs/heads/fix/913-worktree-guard-scoping --push-base a58c62542` ·
  exit 1 · `check: the real tree passes at HEAD and its carrier is the declared one`
  timed out at 30.4 s (attempt 1) and 30.6 s (attempt 2, `--jobs 2`), box load 13.9;
  the same case · exit 0 · 12.3 s standalone. Recorded as known pre-existing issue 3;
  the branch was pushed under the hook's recorded hatch and the remote gate was run
  by hand.
- **E8** — 2026-12-14, the correction batch on this unit's EXTERNAL VERIFY (0
  blockers, 3 advisories; owner direction: triage and fix what deserves it,
  check nothing else broke, loop until the related surface is covered):
  `docs/fix/913-worktree-guard-scoping/planning-correction-913-verify-advisories.md`
  froze the batch. Advisory 1 (the silent-PASS scope) is fixed: an unmatched
  `--scope` token now prints its own `REPORT <token> — SCOPE: matched no
  worktree` line (`--json` carries it in `reports[]`). The loop (S3) found two
  sibling gaps in the same emit() seam and fixed them: a foreign `OUTSIDE`
  report now carries the `· foreign to the audited scope` suffix and a live
  stamp on an `OUTSIDE` worktree is seen (`LIVE`), `OUTSIDE` never blocking
  either way; and `--prune`'s `SKIP … — live session` names only worktrees the
  run could actually touch (the run's own scope, or everything unscoped).
  Advisory 2 is `n/a` on the provenance law (a re-cut preserves a carried
  `created_by` value; the schema validates only a non-empty string); advisory
  3 is `n/a` on the receipt's own differential (pre-existing shape, no base
  aggravation). RED: `266facd26` — 3 new cases observed failing on the
  unchanged guard (27 pass / 3 fail). GREEN: `68e977344` — the disclosure, the
  OUTSIDE seam and the skip filter; `bun test scripts/worktree-guard.test.mjs`
  · exit 0 · 30 pass / 0 fail.
- **E9** — 2026-12-14, the differential (C4/C5, in `mktemp -d`, removed
  after): base copy `a58c62542` vs corrected head over the eight-fixture
  matrix — unscoped stdout, stderr and exit identical; `--prune` stdout
  identical; and on matched scopes the pre-correction head `772d14647` vs the
  corrected head differ only in the intended `OUTSIDE` suffix (every other
  line byte-identical, same exits). The no-scope/no-stamp audit is unchanged
  byte-for-byte.
- **E10** — 2026-12-14, the sibling readouts (C2/C3/C7): `bun test
  scripts/local-gate.test.mjs` · exit 0 · 76 pass (the `#580` and `#693`
  classes untouched); `bun run test` in `packages/pi-agentic-workflow` · exit
  0 · 1339 pass (no package change — the stamp contract is untouched);
  `bun scripts/red-first.mjs` · exit 0 · 43 pairs, 0 findings; `docs-generate
  --check` · exit 0 · PASS; `skill-context --documents` and `skill-context` ·
  exit 0 · PASS (the `WORKTREES.md` ceilings re-pinned to the exact measured
  175 / 2,110 with their recorded source row).
- **E11** — 2026-12-14, the batch's own expectation correction `9e0d3aa1c`
  (test-only, the red-first case rule honoured): two of the batch's RED cases
  asserted more than the real contract — the scoped OUTSIDE fixture's unstamped
  stray keeps today's plain report (only the *foreign* one gains the suffix,
  and a live stamp makes it `LIVE`, so the unscoped sweep's second line is the
  plain `OUTSIDE` the unstamped worktree always printed), and the foreign-live
  absence is pinned against a `SKIP` line rather than the session id anywhere
  in the output (the foreign `LIVE` report legitimately names its session).
  Neither change loosens an obligation: C2's `OUTSIDE` never blocks and C3's
  scoped-prune skip filter are asserted unchanged; the suite stays 30 pass /
  0 fail.
- **E12** — 2026-12-14, the disclosed write detour inside the batch: the first
  `journal write` carried the `**Summary:**` label inside the `--summary` prose
  (a duplicated prefix in the rendered cell), and the writer refuses
  `--supersedes` on the shared `local` identity at this pin, so the malformed
  fragment could not be corrected through the writer. It was deleted uncommitted
  and re-written with clean field text (`20261214T005444Z…`); no committed byte
  ever carried the malformed cell, and `journal aggregate --check` answers
  `ok` (63 fragments, 0 refusals) after both writes.
- **E13** — 2026-12-14, the push gate's `dimension-regression` step caught the
  correction batch's `docs/workflow/GATE_INVENTORY.md` edit (a review surface):
  the first push answered `missing-reverification-evidence`. The run the gate
  names, recorded here so the committed tree carries it: `runner dimension-regression --base a58c6254`
  (resolved to `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261211.1
  dimension-regression --base a58c6254`) · exit 1 · base `22 dimensions` /
  head `22 dimensions ·
  changed review surfaces 1`, `evidence | none`, carrier present, finding
  `missing-reverification-evidence`, verdict `refused` — no dimension left the
  published set (22 = 22), so the only gap was the unrecorded run itself; this
  line is that record, and the re-run after it commits is the
  re-verification the gate reads (its receipt is the next `E` line, written
  only after the run answers).
- **E14** — 2026-12-14, the re-verification receipt, `runner dimension-regression --base a58c6254`
  re-run after E13 committed · exit 0 · `dimension-regression@1`, base `22
  dimensions` / head `22 dimensions · changed review surfaces 1`, `evidence |
  docs/fix/913-worktree-guard-scoping/SPEC.md`, carrier present, `verdict |
  clean` — the review surface's re-derivation holds and the push refusal is
  answered.

## Next

P1's receipt: `scaffold-contract authoring` on this document, then the RED slice.

## References

- Issue [#913](https://github.com/gtrabanco/agentic-workflow/issues/913) — closed by `Closes #913`.
- PR: https://github.com/gtrabanco/agentic-workflow/pull/957
- Issue [#476](https://github.com/gtrabanco/agentic-workflow/issues/476) — the guard this unit scopes.
- Issue [#693](https://github.com/gtrabanco/agentic-workflow/issues/693) — `aw.worktreePrunePolicy`, the gate `--prune`'s one prune goes through.
- Issue [#505](https://github.com/gtrabanco/agentic-workflow/issues/505) — the `ADMIN_NAMESPACE` signature and the legal home.
- Issue [#580](https://github.com/gtrabanco/agentic-workflow/issues/580) — the hook's base resolution this unit extends with the ref list.

## Branch

`fix/913-worktree-guard-scoping`

## Depends on

none — S8's split: A is independent, B layers on A in the same PR.

## Regression scope

| Scenario | Verified by |
|---|---|
| The unscoped audit still blocks on each of the six signatures, and `--prune` still repairs/removes/skips exactly as before | `bun test scripts/worktree-guard.test.mjs` (its pre-existing cases, unchanged) |
| `--prune` still goes through `aw.worktreePrunePolicy` (deny refuses, ask with no channel refuses) | the suite's two `#693` cases |
| The hook's base resolution is untouched: nothing-to-publish, deletion-only, new-branch merge-base, several refs | `bun test scripts/local-gate.test.mjs` (its `#580` cases) |
| The gate's step table, dependency graph and dry-run plan are unchanged apart from the one new step flag | `bun test scripts/local-gate.test.mjs` (its table cases) |
| The pi package's public surface (commands, tools, config keys, generated runner subcommands) is untouched | `bun run test` in `packages/pi-agentic-workflow` (`alias-coverage`, `runner-subcommands --check`) |
