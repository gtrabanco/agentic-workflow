---
type: fix
scope: medium
roadmap_summary: Issue [#800](https://github.com/gtrabanco/agentic-workflow/issues/800) (M): close the Pi host-version delta 1.7.0→1.8.0 for both Pi packages — lock bump with two GHSA-closing transitives, dated baseline replace, event-matrix citation re-pin, DeepSeek prompt-update measurement routed to #631/#632, `pi.appendUsage()` probe routed not reimplemented — and codify the delta method once in `docs/workflow/PI_DELTA.md` so the next release train is a routine unit, while `pin-watch` finally judges the peer pins through which 1.8.0 arrived unseen.
---

# fix/800-pi-1.8.0-delta-method

> Close the Pi host-version delta **1.7.0 → 1.8.0** for `pi-agentic-workflow` and
> `pi-nan-agentic-workflow`, and codify the delta-verification method itself as a
> **project-domain** surface so the next release train is a routine unit instead
> of a re-derivation. The gap that let 1.8.0 arrive unnoticed is closed in the
> same change: before it, `pin-watch` watched `dependencies`/`devDependencies`
> pins but not the Pi peers, which enter through bun peer auto-install and never
> appear in the lock pins it reads.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi-coding-agent","model":{"name":"deepseek-v4-flash","version":"deepseek-v4-flash"},"reasoning_effort":"high"}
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

`#800` — tracked issue in the project's forge. The PR closes it via `Closes #800`.

Delivered through the **fix lane** (`docs/fix/800-pi-1.8.0-delta-method/`) per
decision D1: the Features table's row `800` belongs to issue `#802`, so issue
`#800` has no free Features number and claiming one would be a hand edit of a
machine-managed row.

## Specs

Requirements, each numbered `S#` and quoting the requester's own words verbatim
between the quote markers. A later correction is appended under its own id
(`S1a`, `S2a`, …) and never rewrites the id it corrects.

**S1 — Lock bump (`fix(deps)`).**
> 1.7.0 → 1.8.0. The peers auto-install via bun (no manifest edit, peer floor `>=1.1.0` unchanged); the bump brings `cross-spawn@7.1.2` (GHSA-ghv9-86vm-4v8m, command injection via `cmd.exe` batch files on Windows) and `minimatch@11.0.9` (GHSA-cf2h-pxjq-68xw, GHSA-hqmv-qgp3-jx75, GHSA-c859-jr93-m5j4) inside the host tree. The root `minimatch` already resolves 11.0.9 through `pi-extensible-workflows`' range.

**S2 — Baseline re-pin.**
> **Replace** (never append) the single dated `Also verified against Pi …` entry in `packages/pi-agentic-workflow/README.md` §Notes with the 1.8.0 record — `verified-baseline.test.mjs` requires exactly one entry. Release-train changelogs re-emitted for both packages.

**S3 — Event-matrix `source` citation re-pin.**
> `docs/workflow/CONFIG.md` `pi-event-reliability@1` names `@earendil-works/pi-coding-agent@1.8.0` after re-verifying the 41-event catalogue. The row set does not move: 1.8.0 publishes no new events, and the one event whose contract changed (`session_before_tree`, #12576) is not a listener either package holds.

**S4 — DeepSeek cache re-verification (the substantive item).**
> 1.8.0 fixes how prompt updates are sent to DeepSeek models (#12658): `deepseek-flash` gets them in place with the cached prefix preserved, `deepseek-v4-pro` gets one merged leading prompt. The NaN catalog serves exactly `deepseek-v4-flash` and `deepseek-v4-pro`. Verify the effect against the NaN gateway (pi's detection may be model-id-based and therefore applies), re-derive the affected cache facts, and **route** the findings to their owners — #631 (tier-cost corpus) and #632 (`cache_posture`/phase-batching vocabulary). `derive-model-facts --check` re-run if the capability record moves.

**S5 — `pi.appendUsage()` probe + decision (1.8.0).**
> Extensions can now record usage the session's messages do not carry (e.g. a subagent's) into the footer's cost and session stats. `pi-extensible-workflows@6.4.0` exposes no child final-message/usage event to the parent (its accounting is only readable through `subagents_inspect`), so this is a **probe first**: if the parent cannot reach child usage, record the gap and route (upstream issue against the dependency, or a small command reading its accounting). Never implement a second usage tracker in-tree (#752 D2's lesson: no reimplementation of the host's job).

**S6 — The project-domain internal skill (owner-ordered).**
> Codify the delta method as a **project-domain** surface — never in the product `skills/` tree (IR7: that tree is stack-agnostic; host-agent names only where portability requires):
>   - `docs/workflow/PI_DELTA.md`: the method — changelog read → adopt/dismiss/route table → two-leg `tsc --noEmit` → baseline replace → event-matrix citation re-pin → NaN catalog facts re-derivation → full gate; the evidence carrier (the unit's `external-verify.md`) and the checks it must run (`verified-baseline`, `event-reliability-matrix`, `pi-compat-guard`, `derive-model-facts --check`).
>   - One new documentation-map row in AGENTS.md (IR11: one owner, consumers cite it — #694 and #752 become its precedents, never restatements).
>   - **`pin-watch.mjs` peers gap:** extend it to judge the declared peer dependencies (`@earendil-works/pi-coding-agent`, the `@gtrabanco/*` peer) — peers enter through bun auto-install, never through the lock pins the watch reads, which is exactly how 1.8.0 landed with no filed issue. Red-first sibling suite per IR4.
>   - Each future release executes as a unit citing the doc; the doc owns the method, the unit is the executor.

**S7 — Free wins, no code.**
> `session_shutdown` now also fires when the terminal goes away without SIGHUP (EPIPE, #12317) — the auto-log-session wiring and the machine-ledger teardown commit (#727) gain reliability on anomalous exits. The dialog fixes (#12676 cursor at prefilled fields, dialog undo, #12727 `modifyOtherKeys`/Kitty keys) benefit the settings console and the consent wizards directly. Both recorded in the unit doc; no listener changes.

```text
spec-requirement@1
kind | shape | what it orders
requirement | **S<n>[a-z]? — <title>.** | one requirement; the id is what a task links and a finding cites
quote | > <the requester's words, verbatim> | the requirement's own text, unedited apart from a marked elision
correction | **S<n><letter> — <title>.** | an appended amendment to requirement S<n>; never an edit of it
```

## Acceptance criteria

Frozen at cut. One observable criterion per `S#`, each naming the check that
proves it. `AC-S1` carries the issue's conjunction: the delta is closed only when
every other criterion holds.

- **AC-S1** — The committed lock resolves `@earendil-works/pi-coding-agent@1.8.0`
  (with `cross-spawn@7.1.2` and `minimatch@11.0.9`) and the peer floor stays
  `>=1.1.0`; the superseded `1.7.0` entry is gone from `bun.lock`. Proved by
  `rg -c '@earendil-works/pi-coding-agent@1\.8\.0' bun.lock` matches 1 and
  `rg -c '"@earendil-works/pi-coding-agent": ">=1.1.0"' packages/pi-agentic-workflow/package.json`
  matches 1 (O1).
- **AC-S2** — `packages/pi-agentic-workflow/README.md` §Notes carries exactly one
  dated verified baseline and it names `1.8.0`; no `1.7.0` baseline survives.
  Proved by `bun test packages/pi-agentic-workflow/test/verified-baseline.test.mjs`
  exits 0 plus the one/zero counts (O2).
- **AC-S3** — `docs/workflow/CONFIG.md`'s `pi-event-reliability@1` `source` names
  `pi-coding-agent@1.8.0` with the re-counted 41-event catalogue, and the listener
  row set is unchanged at 10 rows. Proved by the citation count, the 10-row count
  and `bun test scripts/normative-drift.test.mjs` exits 0 (O3).
- **AC-S4** — The DeepSeek prompt-update effect is measured against the NaN
  gateway and the resulting cache facts are routed to #631 and #632;
  `check:model-facts` stays green. Proved by the gateway receipt as an `E` line
  plus `bun run --cwd packages/pi-nan-agentic-workflow check:model-facts` exits 0
  (O4).
- **AC-S5** — `pi.appendUsage()`'s adopt/route decision is recorded with the gap
  evidence, and no second usage tracker exists in-tree. Proved by
  `rg -c 'appendUsage' packages/pi-agentic-workflow/src packages/pi-nan-agentic-workflow/src`
  matches 0 (O5).
- **AC-S6** — `docs/workflow/PI_DELTA.md` owns the six-stage method and names the
  four checks it must run; `AGENTS.md` carries exactly one documentation-map row
  pointing at it; nothing about it enters `skills/`. Proved by the existence
  check, the one-row count, the zero `skills/` count and
  `bun scripts/check-skill-context.mjs --documents` exits 0 (O6).
- **AC-S6-pin-watch** — `pin-watch` judges the declared peer dependencies, with
  its suite landed red-first. Proved by the observed-red reproducer commit and
  `bun test scripts/pin-watch.test.mjs` exits 0 (O7).
- **AC-S7** — The free wins are recorded in the unit doc with no listener change:
  the packages' `src` diff against `main` is empty. Proved by
  `git diff --stat main -- packages/pi-agentic-workflow/src packages/pi-nan-agentic-workflow/src`
  matches 0 lines (O8).
- **AC-S8** — Both `tsc --noEmit` legs are named in the Evidence and a full
  `bun scripts/local-gate.mjs` run is green at the head. Proved by the gate's
  `pi-compat-guard` leg lines and verdict (O9).

## Impact

What this fix touches beyond its own lines.

- **The lock is consumed by every install.** `bun.lock` is the single lockfile for
  the bun workspace; the Pi peers resolve through bun auto-install, so the bump
  reaches both Pi packages and the crate without a manifest edit. A consumer that
  pinned `1.7.0` outside this workspace keeps its own pin (IR6: a project that
  needs an older line keeps an older pin, not a fork).
- **`pin-watch` is a scheduled surface with two filing modes.** Widening it to
  peers changes what the weekly run reports, so its `--file-issues` and `--file-pr`
  paths inherit the new findings. `--file-pr` must keep never rewriting a peer
  spec: a peer floor is a range the host resolves, so the PR may only report it.
- **`pi-event-reliability@1` is read by the drift gate.** `AGENTS.md`'s
  `normative-surfaces@1` pins the matrix, so the `source` cell is machine-read
  prose, not free text; a re-pin that moved a row would fail `normative-drift`.
- **`AGENTS.md` is an always-loaded surface.** The documentation-map row is a new
  permanent line in the guide every session loads; the `--documents` ceiling check
  is the budget it must stay inside, and `PI_DELTA.md` lands behind a pointer
  rather than as a copy.
- **Two packages' verification records.** The README baseline and the event-matrix
  citation are the two places a consumer reads "verified against Pi X"; both are
  single-entry rules, so a replace that appended instead of replacing is the exact
  defect feature 72 folded three times.

## Surfaces

The batch scheduler's lane keys this unit occupies, one per line (vocabulary owner:
`skills/batch-scheduler/references/PLAN.md` § The surface vocabulary).

- packages/pi-agentic-workflow
- packages/pi-nan-agentic-workflow
- scripts
- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `bun.lock` (host tree) | the `1.8.0` resolution plus `cross-spawn@7.1.2` / `minimatch@11.0.9`, through the existing peer auto-install — no manifest edit | P1 |
| `scripts/pin-watch.mjs` → `watchedPackages` / `PIN_FIELDS` | peers join the watched pin set and are evaluated by `evaluatePins`, the same evaluator the PR gate uses | P4 |
| `scripts/pin-watch.mjs --file-pr` | a peer finding is reported as a note, never rewritten into a floor bump | P4 |
| `docs/workflow/CONFIG.md` `pi-event-reliability@1` | the `source` cell re-pinned to `1.8.0` with the re-counted catalogue | P3 |
| `packages/pi-agentic-workflow/README.md` §Notes | one dated `1.8.0` baseline replaces the `1.7.0` one | P2 |
| `AGENTS.md` §Documentation map | one row routing "Verifying a Pi host-version delta" to `docs/workflow/PI_DELTA.md` | P7 |
| `docs/workflow/README.md` pages index | the new doc is discoverable from the tutorial's index rather than orphaned | P7 |

## Non-functional requirements

The project charter names no `Standing requirements` list for this repository
(AGENTS.md § Project charter records domain-layer policy, not a standing ladder),
so this section answers the common shapes directly.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| security-by-default | the lock bump | covered: the bump is chosen *for* the two GHSA ranges it closes inside the host tree (PE-006); no new dependency is added by this unit |
| error states | `pin-watch` | covered: an unreachable registry still degrades visibly and never reads as drift; a peer whose spec carries no floor is reported as skipped with its reason, never silently passed |
| observability | `pin-watch`, the delta method | covered: the drift report names package, dependency, both versions; `PI_DELTA.md` makes each future delta's evidence carrier and checks explicit |
| a11y, i18n-and-copy | n/a | no user-facing surface and no translated artifact: committed docs are English-only (IR9) |

## Retirements

**Strictly additive** — nothing is retired. The two surfaces that *change* are
edits in place (`pin-watch`'s watched set, the matrix's `source` cell), and the
one superseded literal — the README's `1.7.0` baseline — is replaced in the same
edit that supersedes it (IR6), not left beside the new one. No installed surface,
token or helper loses its last consumer, so there is no `retirement-eligible` row
to hand the machine-region retirement sweep.

## Non-goals

Verbatim from the issue's §Out of scope; findings discovered during
implementation never expand scope beyond this boundary.

> - Raising the peer floor (`>=1.1.0` stays — no breaking in the range touches a surface the packages use; both 1.8.0 breakings checked: `getShellConfig()` `commandTransport` is imported by nobody (either package or `pi-extensible-workflows`), and `SessionManager.open(path)`'s `sessionDir` default change is not a call we make — the subagents layer passes `sessionDir` explicitly).
> - `openrouter-images` → `openrouter-chat-images` rename: NaN registers its own `nan-images` API and the catalog carries zero OpenRouter entries.
> - The new decision models (OpenCode Go/Zen `jev-1.14` et al., Baseten): non-NaN providers; #752 D11 precedent — the preset pins its own catalog facts.
> - MCP `2026-07-28` and the `mcp.json` `$schema`: the Engram provisioning only reads declared server names, never writes `mcp.json` or negotiates protocol.
> - Removing any pi-nan-provider workaround: `http-attempts`, `reasoning-only-stream-guard` and the sanitizer answer NaN-gateway behavior, not pi bugs. The adjacent pi fixes (upstream-SSE retry #12605, thinking-signature handling #9534/#12615) are **re-verified** against the NaN leg as evidence, never adopted as deletions.
> - llama.cpp, HTML export, `@`-autocomplete, GNU screen colors, Codex/Gemini/Groq/Bedrock provider fixes: no footprint in either package.

## Risk tier

Computed, never chosen — `runner ceremony tier classify` at cut:

```text
risk-tier-verdict@1
tier: standard
reason: 1 path(s) carry executable content: bun.lock
reason_kind: executable-content
task_size: understood=true contained_risk=contained resumable_from_diff=true
signals: []
```

- **Tier** — `standard` · **Task Size** — `understood + contained + resumable`
- **Named high-risk item** — none — not a high-tier unit (`signals[]` is empty;
  the only escalating path is the lockfile, which carries no executable code).

## Future

Rows the owner deferred, captured verbatim with a date and a status. This unit
never implements, specs, or tasks a row here.

- **`docs/fix/<issue>-<topic>` cannot be created by `unit-doc create`** —
  `packages/agentic-workflow/bin/agentic-workflow.mjs:1646` hardcodes
  `join(rootDir, "docs", "features", slug)`, so a fix-lane unit scaffolded through
  the typed service refuses with `EDIT REFUSAL — Directory does not exist:
  …/docs/features/<slug>`, and `unit-doc validate` cannot read a fix unit either.
  Discovered 2026-12-05 while cutting this unit; **status: open** (a fix-lane
  reader is a separate change, not this one's scope).
- **The Features table's row `800` points at issue `#802`** and
  `docs/features/800-deferred-cli-tools/` is that issue's empty folder, while
  issue `#800` has no Features row at all — the 2026-12-04 triage recorded issue
  `#800` as `delta-corpus-pins`, which is issue `#799`'s slug. Discovered
  2026-12-05; **status: open** (row surgery is an owner edit, reported not
  performed — see `## Log` E1).

## Future cost

Standing obligations this fix imposes on future work. Each row: the rule and who
it binds.

- **Every Pi release runs as a unit citing `docs/workflow/PI_DELTA.md`.**
  Binds: whoever picks up the next host-version delta. The doc owns the method;
  the unit is only the executor, so the checklist is never re-derived.
- **A peer dependency is a watched pin.** Binds: anyone adding a `peerDependencies`
  entry to a package under `packages/` — `pin-watch` now reports a peer whose
  published release moved past the declared floor, so a new peer either declares
  a floor the watch can evaluate or is reported as skipped with its reason.
- **The matrix's `source` cell names the host version it was verified against.**
  Binds: the delta unit, which re-pins it whenever the catalogue is re-read.

## Applicable tests

- `packages/pi-agentic-workflow/test/verified-baseline.test.mjs` — the one-dated-entry, at-or-above-floor and floor-sentence contract (O2).
- `scripts/pin-watch.test.mjs` — the offline pin-drift suite; P4 adds the peer cases and the reproducer (O7).
- `scripts/normative-drift.test.mjs` — reads the matrix as a normative surface (O3).
- `scripts/doc-discipline.test.mjs` — committed artifacts stay English (IR9).
- `packages/pi-nan-agentic-workflow/test/model-facts.test.mjs` — the capability record's own gate (O4).
- The root gate, `bun scripts/local-gate.mjs`, is the integration proof (O9).

## Known pre-existing issues

- **`unit-doc` hardcodes `docs/features/`.** Observed 2026-12-05 while cutting
  this unit. `affects` this unit only in that its doc was authored from the
  template rather than through `create`; the doc's grammar is still validated by
  the repo's own suites. Recorded as a `Future` row, not repaired here.
- **The Features row/unit-folder collision on `800`.** Observed 2026-12-05.
  `does-not-affect` this unit's delivery: the fix lane is the declared route for
  a feature issue whose number is taken (ROADMAP.md §Preamble `carried by fix #N`),
  and the corrupt row is reported, never hand-edited.
- **`pi-event-reliability@1` has no gate on its `source` cell's truth.** The drift
  gate checks the grammar and the pin, not whether the version named is the
  installed one. `does-not-affect` this unit, whose O3 names the re-count as an
  explicit validator; a check for the cell's freshness is not this unit's scope.

## Path protection

The freezes this unit takes. `**/*.test.*` is a frozen class in the shipped
policy: the red-first order is only meaningful if the phase that implements may
not edit the assertion it must satisfy (IR3).

```text
path-protection-plan@1
freeze-after: P4-red
kind | path | justification
modified | scripts/pin-watch.test.mjs | P4's red-first half: the peer-drift reproducer and its whole-floor cases are appended and observed failing before `pin-watch.mjs` learns to watch peers, then frozen for the implementation commit so P4-green repairs the code the suite judges, never the suite
```

## Tasks

Dependency-topological, smallest within a ready set. Each task carries its
validator — a backticked command plus the outcome it must produce — and the
requirements it delivers.

- P1 — Bump the Pi peer resolution to `1.8.0` in the workspace lock and record the
  two GHSA-closing transitives; the peer floor stays `>=1.1.0`. (validator:
  `rg -c '@earendil-works/pi-coding-agent@1\.8\.0' bun.lock` matches 1) (Implements: S1)
  - Relevant files: bun.lock
- P4-red — Land the peer-drift suite alone and observe it failing: the reproducer
  (a peer whose published release moved past the declared floor must be a
  finding), plus the clean, no-floor and `--file-pr`-notes cases. (validator:
  `bun test scripts/pin-watch.test.mjs` exits non-zero, naming the peer cases; the
  RED sha is recorded) (Implements: S6)
  - Relevant files: scripts/pin-watch.test.mjs
- P4-green — Teach `pin-watch` to judge peer dependencies through the existing
  `evaluatePins` evaluator; a peer floor that still admits the published version
  stays clean and a peer with no floor is skipped with its reason. (validator:
  `bun test scripts/pin-watch.test.mjs` exits 0) (Implements: S6)
  - Relevant files: scripts/pin-watch.mjs
- P2 — Replace the README's dated verified baseline with the `1.8.0` record
  (replace, never append) and state the two clean legs. (validator:
  `bun test packages/pi-agentic-workflow/test/verified-baseline.test.mjs` exits 0) (Implements: S2)
  - Relevant files: packages/pi-agentic-workflow/README.md
- P3 — Re-pin `pi-event-reliability@1`'s `source` to
  `@earendil-works/pi-coding-agent@1.8.0` with the re-counted 41-event catalogue,
  leaving every listener row untouched. (validator:
  `bun test scripts/normative-drift.test.mjs` exits 0) (Implements: S3)
  - Relevant files: docs/workflow/CONFIG.md
- P5 — Record the `pi.appendUsage()` probe: the parent cannot reach child usage
  from `pi-extensible-workflows@6.4.0`, so the gap and its route are written and
  no tracker enters the tree. (validator:
  `rg -c 'appendUsage' packages/pi-agentic-workflow/src packages/pi-nan-agentic-workflow/src`
  matches 0) (Implements: S5)
  - Relevant files: docs/fix/800-pi-1.8.0-delta-method/SPEC.md
- P6 — Measure the DeepSeek prompt-update effect at the NaN gateway on
  `deepseek-v4-flash`, re-derive the cache facts and route them to #631/#632;
  leave the capability record untouched unless the measurement moves it.
  (validator: `bun run --cwd packages/pi-nan-agentic-workflow check:model-facts`
  exits 0) (Implements: S4)
  - Relevant files: docs/fix/800-pi-1.8.0-delta-method/SPEC.md,
    packages/pi-nan-agentic-workflow/catalog/nan-catalog-2026-11.jsonc
- P7 — Write `docs/workflow/PI_DELTA.md` as the method's single owner, add exactly
  one documentation-map row in `AGENTS.md` and one pages-index line in
  `docs/workflow/README.md`; keep it project-domain. (validator:
  `bun scripts/check-skill-context.mjs --documents` exits 0 and
  `rg -c 'PI_DELTA\.md' AGENTS.md` matches 1) (Implements: S6)
  - Relevant files: docs/workflow/PI_DELTA.md, AGENTS.md, docs/workflow/README.md
- P8 — Record the free wins with no listener change. (validator:
  `git diff --stat main -- packages/pi-agentic-workflow/src packages/pi-nan-agentic-workflow/src`
  matches 0 lines) (Implements: S7)
  - Relevant files: docs/fix/800-pi-1.8.0-delta-method/SPEC.md
- P9 — Verification: both `tsc --noEmit` legs and the full gate, green at the
  head. (validator: `env -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MAX_REQUEST_CHARS -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MODEL -u NAN_API_KEY bun scripts/local-gate.mjs` exits 0 — the session's five keys unset, G4) (Implements: S1, S2, S3, S4, S5, S6, S7)
  - Relevant files: docs/fix/800-pi-1.8.0-delta-method/SPEC.md

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

## Triaged steps

Fix-lane unit: the triage step list is this document's `## Tasks`, cut at §5 of
the governing request rather than derived by `runner unit-route --triage`.
`runner unit-route --triage 800-pi-1.8.0-delta-method` is not run for this unit —
`unit-route` resolves fix units from `docs/fix/` independently, and re-deriving
the step list would contradict the frozen plan.

## Findings

OPEN rows only; a folded row leaves for an `F` line in `## Log`.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

```text
findings-table@1
column | shape | what it holds
id | F<n> | the stable finding id a fold and a log line cite
target | S<n> · <file>:<line> | the requirement or the location the finding names
axis | <axis> | the review axis that found it
severity | BLOCKER \| CRITICAL \| WARNING \| SUGGESTION | the published ladder (meanings owned by `skills/review-implementation/references/CLASSIFY.md` §Severity ladder): `BLOCKER` requires a reproducer and is never a conversion target
impact | blocking \| docs-only \| report-only | whether the finding affects behaviour, only documents, or nothing that blocks: `blocking`/`docs-only` for a `BLOCKER`, and `report-only` for a pre-existing advisory, which never earns a correction round
class | product \| plan \| source \| environment \| runtime \| workflow | the owner that repairs it; `workflow` names the workflow's own scaffold, gate or carrier and is `report-only`, routed upstream (issue #698)
route | fold \| replan-in-unit \| decision-required \| product owner — … \| <free prose> | where the row goes; the router reads this column's head first (`agentic-workflow unit-route`), and `class` names the owner that repairs it
```

## Log

Append-only. `L1` is the request verbatim; later lines carry one closed kind
token (`log-kind@1`). A correction never edits an earlier line — it appends.

- **L1** — 2026-12-05, the issue, verbatim (`gh issue view 800 --json body`, body
  sha256 prefix `632995422393cfa2`, 67 lines):

  ```
  ### Goal

  Close the Pi host-version delta for the two Pi packages — **1.7.0 → 1.8.0** (released 2026-12-03; the installed host is already 1.8.0, the repo lock still resolves 1.7.0) — and **codify the delta-verification method itself** as a project-domain internal surface. The method exists twice already (#694: 1.2→1.6, #752: 1.6.1→1.7.0, "the #694 method"); this unit applies it a third time and lands its owner doc so the next release train is a routine unit, not a re-derivation.

  Evidence carried into this issue (2026-12-05): the `pi-compat-guard` `latest` leg executed manually against `@earendil-works/pi-coding-agent@1.8.0` + `@earendil-works/pi-tui@1.8.0` — `tsc --noEmit` **exit 0**; no new host events published in 1.8.0; the packages' registered set (10 events) unchanged; the compile-time drift guards (`THINKING_LEVELS` mirror, the `blocked`/`blockedKind` typing intersections) all still hold on the 1.8.0 typings.

  ### Business value

  Stay a good citizen of the host, keep the verified-baseline contract honest before the next release train, and stop re-deriving the verification checklist every release. The gap that made 1.8.0 arrive unnoticed is also fixed here: `pin-watch.mjs` watches `dependencies`/`devDependencies` pins but not the pi peers, which enter through bun peer auto-install and never appear in the lockfile pins it reads.

  ### In scope

  1. **Lock bump (`fix(deps)`).** … 2. **Baseline re-pin.** … 3. **Event-matrix `source` citation re-pin.** … 4. **DeepSeek cache re-verification (the substantive item).** … 5. **`pi.appendUsage()` probe + decision (1.8.0).** … 6. **The project-domain internal skill (owner-ordered).** … 7. **Free wins, no code.** …

  (full text of items 1–7 is quoted verbatim under `## Specs` S1–S7, and
  `### Out of scope` under `## Non-goals`; elided here only where this line would
  duplicate a frozen quote byte for byte)

  ### Surfaces

  - packages/pi-agentic-workflow
  - packages/pi-nan-agentic-workflow
  - scripts
  - docs
  ```

- **E1** — 2026-12-05, the unit-identity resolution before any action. State
  evidence: `gh issue view 800` → `NEW FEATURE: pi 1.7.0→1.8.0 delta …`;
  `rg -n '^\| 80[0-2] ' docs/ROADMAP.md` → row `800` is
  `deferred-cli-tools` citing **issue #802**, row `801` is `delta-corpus-pins`
  citing **issue #799**, row `802` is `docs-site` citing **issue #785**;
  `git ls-files docs/features/ | rg '80[0-2]'` → only `801-delta-corpus-pins`
  tracked, `docs/features/800-deferred-cli-tools/` and
  `docs/features/802-docs-site/` untracked and empty; the 2026-12-04 triage
  journal (`.agentic-workflow/journal/20261204T183121Z-docs-context-engineering-findings-narrative-01a23da9-28fa-711b-baac-e670cd4df714.md:6`)
  records `800 (delta-corpus-pins)`, which is issue #799's slug. **Verdict:**
  issue #800 has no free Features number → the unit runs through the fix lane
  (D1). · exit 0
- **E2** — 2026-12-05, `bun update @earendil-works/pi-coding-agent` · exit 0 ·
  `^ @earendil-works/pi-coding-agent 1.7.0 -> 1.8.0`, `Saved lockfile`.
- **E3** — 2026-12-05, `rg -c 'on\(event: "([a-z_]+)"' -r '$1' dist/core/extensions/types.d.ts | sort -u | wc -l`
  in the installed `1.8.0` tree · exit 0 · `41`; all 10 matrix listener events
  present (`session_start agent_settled turn_start turn_end tool_execution_end
  session_shutdown model_select thinking_level_select tool_call tool_result`).
- **E4** — 2026-12-05, `rg -c "appendUsage" -S src dist` in
  `pi-extensible-workflows@6.4.0` · exit 1 (0 hits) · the dependency never calls
  the new API; `dist/src/agents-actions-contract.d.ts:78` is the only child
  accounting surface (`the /subagents detail rows (state, model, tokens, cost,
  error, ...)`).
- **E5** — 2026-12-05, `runner ceremony tier classify` · exit 0 · `tier:
  standard`, `reason_kind: executable-content`, `signals: []`.
- **E6** — 2026-12-05, the red-first pair (IR4). RED `2f8c7a692`:
  `bun test scripts/pin-watch.test.mjs` → `10 tests failed`, `56 pass` (the peer
  contract, observed failing). GREEN `f38564013`: same command → `68 pass`,
  `0 fail`, the 56 pre-existing cases untouched.
- **E7** — 2026-12-05, the differential check, run on a `git archive` of `main`
  (`fd8e936bc`) extracted to a temp tree: base `bun scripts/pin-watch.mjs --check`
  → `pins checked: 17`, the two pre-existing drift lines
  (`typebox 1.4.7 → 1.4.8`, `@gtrabanco/pi-nan-provider 1.7.2 → 1.8.2`), **no
  peer notice at all**; change → `pins checked: 20` (+3 peer declarations), the
  same two drift lines byte-identical, plus three peer notices. Both exit 1
  (DRIFT) for the pre-existing pair — no unrequested change.
- **E8** — 2026-12-05, baseline re-pin (O2):
  `bun test packages/pi-agentic-workflow/test/verified-baseline.test.mjs` →
  `3 pass`, exit 0; `rg -c 'Also verified against Pi 1\.8\.0' <readme>` → `1`;
  `rg -c 'Also verified against Pi 1\.7\.0' <readme>` → `0`;
  `rg -c 'Also verified against Pi' <readme>` → `1` (the one-entry rule holds).
- **E9** — 2026-12-05, matrix citation re-pin (O3):
  `rg -c 'pi-coding-agent@1\.8\.0' docs/workflow/CONFIG.md` → `1`; the ten
  listener rows → `10`; `bun test scripts/normative-drift.test.mjs` → `24 pass`,
  exit 0. The pi.dev half was re-read rather than re-stamped: all 41 installed
  `pi.on` events are present in `https://pi.dev/docs/latest/extensions`
  (one fetch, 2026-12-05), and the installed `1.8.0` typings declare exactly 41
  overloads (E3).
- **E10** — 2026-12-05, the `pi.appendUsage()` probe's consequence (O5):
  `rg -c 'appendUsage' packages/pi-agentic-workflow/src packages/pi-nan-agentic-workflow/src`
  → `0`; the dependency calls the API nowhere (E4). **Routed, not implemented**
  (D2) — the gap row is in `## References`.
- **E11** — 2026-12-05, the DeepSeek measurement at the NaN gateway (O4).
  `deepseek-v4-flash` via `POST https://api.nan.builders/v1/chat/completions`,
  a 2135-token prompt issued seven times with a preserved prefix and the
  trailing instruction alternated:
  `cached = 2048, 2048, 2048, 2048, 2048, 2048` tokens (`prompt_tokens_details.cached_tokens`),
  i.e. **~96 % of the prompt billed as a cache read**, and the hit survives a
  *changed suffix* — the gateway's cache is prefix-keyed, not
  request-identical. The seventh request returned the gateway's real ceiling:
  `429 deepseek-v4-flash rate limit: 6,291,456 tokens/min exceeded`. **The
  pi-side form is inert here:** `detectCompat` derives `isDeepSeek` from
  `provider === "deepseek" || baseUrl.includes("deepseek.com")`, and the NaN
  provider is `nan` at `https://api.nan.builders/v1` with no `compat` override
  in the preset or the catalog — so 1.8.0's #12658 form never engages and the
  observed caching is the gateway's own.
- **E12** — 2026-12-05, `bun run --cwd packages/pi-nan-agentic-workflow check:model-facts`
  · exit 0 · `derive-model-facts: immaterial — src/model-capabilities.generated.ts`
  `matches @gtrabanco/pi-nan-provider@1.7.2`. The capability record does not
  move: the range changes no catalog rate, so `cache_posture` keeps deriving
  from the unchanged `cached`/`input` pair.
- **D1** — 2026-12-05, unit home decided from state, not preference: the
  Features row `800` belongs to issue #802, so this unit runs through the fix
  lane (`docs/fix/800-pi-1.8.0-delta-method/`) and the corrupt row is reported,
  never hand-edited. Authority: ROADMAP.md §Preamble (`carried by fix #N`);
  evidence: E1. Recorded as D1 in `decisions.md`.
- **D2** — 2026-12-05, `pi.appendUsage()` routed, not implemented (no second
  usage tracker in-tree). Authority: issue #752 D2; evidence: E4, E10.
  Recorded as D2 in `decisions.md`.
- **D3** — 2026-12-05, the DeepSeek effect is measured and routed, and no
  catalog or capability value is edited by this unit. Authority: issue #800
  §Out of scope; evidence: E11, E12. Recorded as D3 in `decisions.md`.
- **D4** — 2026-12-05, peer drift reuses the partial-pin rule (the lock's
  resolution against the newest release the floor admits, inside the lock's own
  major) — no second evaluator, no new drift definition. Authority: S6;
  evidence: PE-005, E6. Recorded as D4 in `decisions.md`.
- **D5** — 2026-12-05, the free wins are recorded here with **no listener
  change** (S7):

  | Win | What changes for a session | Why no code |
  |---|---|---|
  | `session_shutdown` on an anomalous terminal exit (EPIPE, #12317) | pi now runs the same session cleanup as for SIGHUP instead of exiting immediately, so the auto-log-session fallback entry and the machine-ledger teardown commit (#727) gain reliability when the terminal goes away without a signal | the packages already register `session_shutdown`; 1.8.0 makes the event *fire* in a case it previously did not, which is a host fix, not a listener change |
  | dialog fixes (#12676 prefilled-field cursor, dialog undo, #12727 `modifyOtherKeys`/Kitty keys) | the settings console and the consent/ASK wizards stop placing the cursor before prefilled text and start accepting shifted characters and Shift+Backspace/Delete in those terminals | the packages render those dialogs through `ctx.ui`; the defect and the repair are both the host's |
- **D6** — 2026-12-05, the delta routing is **folded into the row that already
owns `packages/`**, not added as a tenth map row: `scripts/guide-split.test.mjs`
pins the map at 7–9 rows (feature 332 S10) and nothing about a host-version
delta outranks that pin. The routing (and therefore the discoverability S6 asks
for) is unchanged; the pin is not weakened, and the guide spends no line.
- **P1** — 2026-12-05, the lock resolves the host at `1.8.0` with both
  GHSA-closing transitives · `98963a86f7e1b598cacf32e954ccfb60c5de5bc3`.
- **P2** — 2026-12-05, the peer-drift suite lands and is observed red ·
  `2f8c7a692e6b182bfa49f2ca7034995641466a6c`; the watch is taught to judge
  peers and the suite goes green · `f38564013f5281d1cd4aefe44c9a1a35a54e1ea8`.
- **P3** — 2026-12-05, baseline and event-matrix citation re-pinned to `1.8.0` ·
  `bbece73c913a44e8fa943476003cdb30108a562f`.
- **P4** — 2026-12-05, the method's owner doc, the guide's routing row, the
  tutorial index line, the measured evidence and the route table · `82e4bea443dda9d6775cc27d75afc7d3087eb6b0`.
- **P5** — 2026-12-05, the gate's findings repaired: routing folded to respect
  the 7–9 pin, the projection regenerated, the new doc rowed at its real read
  depth, the changeset the parity gate demands · `6a369af3b5177fdd26ce5dacd143ac680f37f7d2`.
- **G1** — 2026-12-05, HEAD 6a369af3b5177fdd26ce5dacd143ac680f37f7d2: `bun scripts/local-gate.mjs --only pi-compat-guard --no-bail` · exit 0 · `pi leg 1.1.0: tsc --noEmit clean` and `pi leg latest: tsc --noEmit clean` — both legs named here as the criterion requires.
- **G2** — 2026-12-05, HEAD 6a369af3b5177fdd26ce5dacd143ac680f37f7d2: `bun scripts/run-root-suite.mjs --jobs 4` · exit 0 · `152 suite(s)` with no failing suite reported.
- **G3** — 2026-12-05, HEAD 6a369af3b5177fdd26ce5dacd143ac680f37f7d2: `bun scripts/local-gate.mjs --jobs 4 --no-bail`. Every
  offline step passes: `version-parity-content` (changeset-intent after the
  `GATE REJECTION` the changeset answers), `secret-scan`, `temp-hygiene`,
  `tmp-gc`, `worktree-guard`, `rigidity-review`, `dependency-pin-gate`,
  `schema-build`, `root-suite`, `docs-generated-projection`,
  `skill-context-budgets`, `journal-carrier-check`, `log-immutability`,
  `identity-resolved`, `dependency-advisories` (report-only). **Two test steps
  stay red and both reproduce identically on `main`** — the differential was
  run on a detached worktree at `360e897cc` with the same env: the crate's
  `doc.query`/`doc.hybrid` suites measure `44 pass / 9 fail` on both trees
  (they need `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` **unset**, which this shell has
  set), and `pi test:node` fails 15 cases on `main` against 7 here with **zero**
  failures present on the branch that are absent from the base
  (`comm -23` empty). Neither is this unit's regression, and neither is repaired
  here.
- **E13** — 2026-12-05, correction batch against the 2026-12-05 EXTERNAL VERIFY
  receipt (B2/B3, plus the same defect class found in O3's cell): every
  obligation validator re-run verbatim from the repaired cells —
  `rg -c '@earendil-works/pi-coding-agent@1\.8\.0' bun.lock` → `1`,
  `rg -c '"@earendil-works/pi-coding-agent": ">=1.1.0"' packages/pi-agentic-workflow/package.json` → `1`
  (O1's three counts, first recorded as `E` lines — its required-evidence),
  `rg -c -e '"cross-spawn@7\.1\.2"' -e '"minimatch@11\.0\.9"' bun.lock` → `2`
  (the cell's `\|` read as a literal pipe under rg, while a bare `|` would
  split the table cell — the cell now carries `-e` flags, both constraints
  satisfied),
  `rg -c -e '^\| session_start \|' -e '^\| agent_settled \|' -e '^\| turn_start \|' -e '^\| turn_end \|' -e '^\| tool_execution_end \|' -e '^\| session_shutdown \|' -e '^\| model_select \|' -e '^\| thinking_level_select \|' -e '^\| tool_call \|' -e '^\| tool_result \|' docs/workflow/CONFIG.md` → `10`
  (O3's second cell carried the same `\|`-as-alternation defect — repaired the
  same way),
  `rg -c 'deepseek-v4-flash' packages/pi-nan-agentic-workflow/catalog/nan-catalog-2026-11.jsonc` → `4`
  (O4's cell named a path that never existed — repaired, and P6's Relevant
  files with it). A3 disposition: S2's "Release-train changelogs re-emitted for
  both packages" is release-time — `scripts/release.mjs apply` writes both
  changelog rows at cut and their headers forbid hand edits, the pending intent
  rides `.changeset/800-pi-1.8.0-delta.md` (`pi-nan-agentic-workflow` is
  unchanged, so it earns no row of its own), and `docs/workflow/PI_DELTA.md`
  §Traps records the rule.
- **E14** — 2026-12-05, the B4 repair (renderReport's skipped-notice label):
  RED `deb355425` — `bun test scripts/pin-watch.test.mjs` → 68 pass / 1 fail
  (the label pin failing on the reworded line); GREEN `b21b234e5` — the same
  command → 69 pass, 0 fail — justifies: a ranged dependency skipped by the
  watch still renders `notice: <package>: <message>` — a peer addition may not
  reformat existing report lines (suite tag obligation `contract`). The
  differential on `git archive` copies of `origin/main` and the fixed head shows
  the skipped-notice line byte-identical; the only remaining difference is the
  asked-for peer clause in the `no drift` summary. Errata on E7: the change-side
  `--check` prints **four** peer notice lines (three `peer floor … is current` +
  the pi-tui no-floor skip), not three; every material E7 count (17→20 checked,
  the two drift lines byte-identical, exit 1 both) stands. A5 disposition: the
  1.7.0 baseline's malformed-`models.json` → `diagnostics` sentence stays
  superseded with the replaced entry — the parse-failure path is still present
  in the installed 1.8.0 bundle (static sample), and this batch behaviorally
  re-verifies nothing it did not run, so it is not restated under 1.8.0.
- **G4** — 2026-12-05, HEAD 5a7b8dfb7: `env -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MAX_REQUEST_CHARS -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MODEL -u NAN_API_KEY bun scripts/local-gate.mjs` · exit 0 · `local-gate: PASS — 21 step(s) in 505s`, with `pi leg 1.1.0: tsc --noEmit clean` and `pi leg latest: tsc --noEmit clean` — the session's five keys unset; with them set (G3's shell) the two pre-existing crate suites and the pi node leg redden, base-identical at `360e897cc`, which is why O9's and P9's validators now carry the scrub. This is O9's green run.

## Next

Hand the diff to the owner as the external verifier. Nothing is self-approved:
the obligations ledger reads nine `verified` rows because each validator was run
in the foreground and its receipt is in `## Log`, not because a checkbox was
ticked. The owner's review is the next action, and the two pre-existing red
steps named in G3 are reported with their differential rather than excused.

## References

- Issue [#800](https://github.com/gtrabanco/agentic-workflow/issues/800) — `Closes #800`.
- Precedents the method's owner doc supersedes as prose, never restates:
  [features/694-pi-delta-migration](../features/694-pi-delta-migration/SPEC.md)
  (1.2→1.6) and
  [features/752-pi-delta-verification](../features/752-pi-delta-verification/SPEC.md)
  (1.6.1→1.7.0).
- Owners the routed findings land in: issue `#631` (per-tier cache hit rate —
  the `tier-cost@2` corpus), issue `#632` (model-aware phase batching — the
  `cache_posture` vocabulary).

  | Route | What lands there | Evidence |
  |---|---|---|
  | #631 `per-tier-cache-hit-rate` | measured prefix-cache behaviour of `nan/deepseek-v4-flash`: `2048` of `2135` prompt tokens billed cached on every request of the run, including after a changed trailing instruction — a measured hit ratio the corpus did not have | this file, `## Log` E11 |
  | #632 `model-aware-phase-batching` | `cache_posture` does **not** move: the record still derives from the catalog's `cached`/`input` pair (`0.0059` vs `0.295` USD/1M for flash, `0.0618` vs `1.85` for pro), and `check:model-facts` reports `immaterial`; the pi-side DeepSeek prompt-update form is inert on the NaN provider, so no adoption is claimed | this file, `## Log` E11, E12 |
  | `pi-extensible-workflows` (upstream) | the `pi.appendUsage()` gap: the dependency exposes no child final-message/usage event to the parent, so child cost reaches the parent only through `subagents_inspect`; if the parent should feed `pi.appendUsage()`, the event is the dependency's to add | this file, `## Log` E4, E10 |
- The two GHSA ranges this lock bump closes inside the host tree:
  `GHSA-ghv9-86vm-4v8m` (`cross-spawn`), `GHSA-cf2h-pxjq-68xw` /
  `GHSA-hqmv-qgp3-jx75` / `GHSA-c859-jr93-m5j4` (`minimatch`).
- Verdict-carrying precedents for the red-first pair: the `IR4` rule in
  `AGENTS.md` §Working rules and `skills/unit-lane/references/TESTS.md`.

## Branch

`feat/800-pi-1.8.0-delta-method`

## Depends on

none

## Regression scope

What previously-working behaviour must NOT break.

| Scenario | Verified by |
|---|---|
| `pin-watch --check` still reports the runtime/dev exact pins and the partial pins exactly as before; a floating spec is still skipped with its reason | `bun test scripts/pin-watch.test.mjs` exits 0 (the pre-existing cases, plus the skipped-notice label pin the 2026-12-05 verify's B4 added) |
| `pin-watch --file-pr` still refuses to rewrite a partial pin and still opens exactly one PR for exact-pin drift | `bun test scripts/pin-watch.test.mjs` exits 0 (`planBumps`, `prFor`, `publishPr` cases) |
| `verified-baseline.test.mjs` still rejects a second dated entry and a version below the floor | the suite's own three cases, unchanged, exits 0 |
| The `pi-event-reliability@1` listener row set is untouched, so the drift gate's parse is unchanged | `bun test scripts/normative-drift.test.mjs` exits 0 and the 10-row count |
| Both Pi packages still type-check against the peer floor and against `latest` | `bun scripts/local-gate.mjs` `pi-compat-guard` step, both legs clean |
| `AGENTS.md` stays inside its declared document ceilings after the new map row | `bun scripts/check-skill-context.mjs --documents` exits 0 |
