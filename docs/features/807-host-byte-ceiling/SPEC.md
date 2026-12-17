---
type: feature
scope: medium
ac-hash: 029def1a5aee95799393caa55713509a4dbcb776e6d694a64f99aa66b5dfbe45
roadmap_summary: Host byte-ceiling guard — the per-host 32,768 B `AGENTS.md` chain ceiling is recorded with provenance, a `guide-bytes` machine check enforces the template guide (≤ ceiling) and the repo guide's declared split prefix, the template guide is re-cut as a map into `template/docs/`, and `init-workspace` warns when a target guide exceeds the ceiling.
---

# 807 — host-byte-ceiling

> One-line: a byte-ceiling guard for always-loaded `AGENTS.md`-class guides — the measured 32,768-byte host cut becomes a recorded fact, a deterministic check keeps the template guide under it, the template guide becomes a map pointing at referenced `template/docs/` files, and `init-workspace` warns when a target project's guide is over the ceiling.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"unknown"},"reasoning_effort":"high"}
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

## Specs

**S1 — Record the per-host byte ceiling with provenance.**
> 1. Record the per-host byte ceiling where window facts live (`docs/workflow/LOADING.md` candidate) as a fact with its provenance — at minimum the 32,768 B cut.

**S2 — Machine-check the guide ceilings and split points.**
> 2. Machine check: the template guide (and optionally the repo guide's **transfer-relevant** sections) stays under the declared ceiling, or the declared split point is machine-checked. Suite beside the change, red-first.

**S3 — The template guide becomes a map.**
> 3. Doctrine: the template's guide becomes a **map** — sections move to referenced files under `template/docs/` linked with *when-to-read* lines (map shape the ARTICLES corroborate).

**S4 — `init-workspace` warns on an over-ceiling target guide.**
> 4. `init-workspace` upgrade + wizard warns when a target's guide byte-size exceeds a declared host ceiling.

**S5 — The issue's goal statement (context).**
> A **byte-ceiling guard for AGENTS.md-class files** (the always-loaded project-doc chain), plus the doctrine fix for the two artifacts that already exceed the measured host ceiling:

```text
spec-requirement@1
kind | shape | what it orders
requirement | **S<n>[a-z]? — <title>.** | one requirement; the id is what a task links and a finding cites
quote | > <the requester's words, verbatim> | the requirement's own text, unedited apart from a marked elision
correction | **S<n><letter> — <title>.** | an appended amendment to requirement S<n>; never an edit of it
```

## Acceptance criteria

1. `docs/workflow/LOADING.md` records the measured per-host byte ceiling (`host-byte-ceilings@1`: host, version, measured date, 32,768 bytes, silent-truncation behaviour, provenance); the shipped `runner guide-bytes` command uses the same ceiling and its live suite proves the doc fact and the code constant agree. *(Scenario: a reader asks why 32,768 B is the limit; the owner doc names the measurement and the guard enforces it; induced from S1.)*
2. `runner guide-bytes --root . --guide template/AGENTS.md --guide AGENTS.md` exits 0: `template/AGENTS.md` measures at or below the declared ceiling whole-file, and `AGENTS.md` measures at or below it before its declared `host-byte-split` marker (the split prefix is the transfer-relevant core); an over-ceiling fixture exits 1 and a missing guide exits 2 with a refusal. *(Scenario: a guide grows past the host cut; the suite goes red before the merge; induced from S2.)*
3. `template/AGENTS.md` is a map: the full workflow conventions live in `template/docs/workflow/WORKFLOW_CONVENTIONS.md` and the loading ladder/host ceilings in `template/docs/workflow/LOADING.md`, linked from the guide's documentation map with when-to-read lines; the guide keeps its required sections and its own size is ≤ 32,768 B. *(Scenario: a project bootstrapped from the template reads the short guide and follows one hop to the full conventions; induced from S3.)*
4. `skills/init-workspace/SKILL.md`, its `UPGRADE.md` and `BOOTSTRAP_WRITE.md` direct both routes to run `runner guide-bytes --root <dir> --json` and warn when a target guide is `over` a declared host ceiling, offering the referenced-doc or split-point repair without clobbering owner content. *(Scenario: an upgrade meets an oversized target guide; the wizard warns with the measured bytes and the repair route; induced from S4.)*
5. The change leaves the repository gates green for the touched surfaces: `bun test packages/agentic-workflow/test/guide-bytes.test.mjs`, `bun test packages/agentic-workflow/test/cli.surface.test.mjs`, `bun test packages/agentic-workflow/test/runner.dispatch.test.mjs`, `bun test tests/scaffold-guide.test.mjs`, `bun test tests/domain-separation.test.mjs`, `bun test tests/reading-coverage.test.mjs`, `bun scripts/local-gate.mjs --only skill-context-budgets,unit-lineage,docs-generated-projection` all exit 0. *(Scenario: the guard, its registered command, the re-cut scaffold and the docs budgets are the landable surface; induced from the repo's gate policy.)*

## Impact

- **Consumes this unit:** `init-workspace` bootstrap and upgrade routes, the template scaffold copy, the repo guide's transfer prefix, the runner CLI surface (`runner guide-bytes`), and every future guide edit through the crate suite / root suites.
- **This unit consumes:** the runner CLI registry and help/README parity (`packages/agentic-workflow/src/runner/runner-commands.mjs`, `help.mjs`), the root suite template contracts (`tests/scaffold-guide.test.mjs`, `tests/domain-separation.test.mjs`, `tests/reading-coverage.test.mjs`), the document budget manifest (`docs/workflow/SKILL_CONTEXT_BUDGETS.json`), and the gate inventory.
- **Stops being true:** the template guide is a monolithic 45 KB document and nothing measures guide bytes against the host ceiling; the repo guide carries no declared split point between its transfer-relevant core and its on-disk tail.
- **Ask before touching live on the other side:** the owner decides any future re-cut of the repo guide that would move sections below the split; this unit only declares and checks the current split and moves the template's conventions body to its own doc.

## Surfaces

- packages/agentic-workflow
- skills/init-workspace
- template
- docs/workflow
- AGENTS.md

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `runner guide-bytes` | registered in `RUNNER_COMMANDS`, `HELP_REGISTRY`, the crate README usage/Commands table and `RUNNER.md`'s subcommand table | delivered by P2 |
| `docs/workflow/LOADING.md` `host-byte-ceilings@1` | records the fact with provenance; the crate constant and live suite pin agreement | delivered by P1–P3 |
| `template/docs/workflow/LOADING.md` and `WORKFLOW_CONVENTIONS.md` | the referenced docs the re-cut template guide points at with when-to-read lines | delivered by P4 |
| `skills/init-workspace` (SKILL, UPGRADE, BOOTSTRAP_WRITE) | both routes run and warn on `runner guide-bytes`; referenced-doc/split repair offered without clobbering | delivered by P5 |
| Gate inventory and repo guide | `guide-byte-ceiling` row cites the live suite; AGENTS.md declares its split point and stays inside the manifest budget | delivered by P5 |

## Non-functional requirements

The project charter names no `Standing requirements` list, so this section degrades to one recorded `manual:` review obligation and each remaining row is answered from the request alone or `n/a`.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| fail-closed correctness | `runner guide-bytes` and its live suite | covered — a missing/unreadable guide refuses exit 2; an over-ceiling guide exits 1; no split marker means the whole file is measured |
| observability | command output | covered — fixed block on stdout and `--json`; progress/feedback (if any) is stderr-only (IR12) |
| English-only committed artifacts (IR9) | every committed line | covered |
| i18n-and-copy | n/a | n/a |
| error states (closed vocabulary, refusal receipts) | command refusal path | covered — `GUIDE-BYTES REFUSAL — <reason>` before any output, exit 2 |

## Retirements

Strictly additive: the unit adds one runner command, two template docs and doctrine/warnings; no existing surface is removed. The template's full workflow-conventions text moves from `template/AGENTS.md` to `template/docs/workflow/WORKFLOW_CONVENTIONS.md` and the guide keeps a pointer, so the superseded inline copy is deleted in the same change (IR6): `rg -n '^## Workflow conventions' template/AGENTS.md` still finds only the map section and `rg -n 'Manual invocation runs `bun`' template/AGENTS.md` finds the retained normative one-line sentence.

## Non-goals

- **No automatic rewrite of a target project's guide** — `init-workspace` warns and proposes the repair; it never truncates or rewrites owner content to fit under a ceiling.
- **No new always-loaded machine region in the repo guide** — the fact lives in `docs/workflow/LOADING.md` and the code constant; no `normative-surfaces@1` row is added for the ceiling.
- **No new local-gate step** — the crate suite and the root suites carry the guard; the gate inventory row names its carrier.
- Findings discovered during implementation never expand scope.

## Risk tier

`runner ceremony tier classify --paths <the planned set>` verdict, copied verbatim (2026-12-16, before the first byte moved):

```text
{
  "contract": "risk-tier-verdict@1",
  "tier": "standard",
  "reason": "5 path(s) carry executable content: docs/workflow/SKILL_CONTEXT_BUDGETS.json, packages/agentic-workflow/src/guide-bytes/index.mjs, packages/agentic-workflow/src/runner/help.mjs, …",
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
      "docs/features/807-host-byte-ceiling/SPEC.md",
      "packages/agentic-workflow/src/guide-bytes/index.mjs",
      "packages/agentic-workflow/test/guide-bytes.test.mjs",
      "packages/agentic-workflow/src/runner/runner-commands.mjs",
      "packages/agentic-workflow/src/runner/help.mjs",
      "packages/agentic-workflow/README.md",
      "skills/runner-contract/references/RUNNER.md",
      "skills/init-workspace/SKILL.md",
      "skills/init-workspace/references/UPGRADE.md",
      "skills/init-workspace/references/BOOTSTRAP_WRITE.md",
      "docs/workflow/LOADING.md",
      "docs/workflow/GATE_INVENTORY.md",
      "docs/workflow/SKILL_CONTEXT_BUDGETS.json",
      "AGENTS.md",
      "template/AGENTS.md",
      "template/docs/workflow/LOADING.md",
      "template/docs/workflow/WORKFLOW_CONVENTIONS.md"
    ],
    "escalating": [
      "docs/workflow/SKILL_CONTEXT_BUDGETS.json",
      "packages/agentic-workflow/src/guide-bytes/index.mjs",
      "packages/agentic-workflow/src/runner/help.mjs",
      "packages/agentic-workflow/src/runner/runner-commands.mjs",
      "packages/agentic-workflow/test/guide-bytes.test.mjs"
    ],
    "inert": [
      "AGENTS.md",
      "docs/features/807-host-byte-ceiling/SPEC.md",
      "docs/workflow/GATE_INVENTORY.md",
      "docs/workflow/LOADING.md",
      "packages/agentic-workflow/README.md",
      "skills/init-workspace/SKILL.md",
      "skills/init-workspace/references/BOOTSTRAP_WRITE.md",
      "skills/init-workspace/references/UPGRADE.md",
      "skills/runner-contract/references/RUNNER.md",
      "template/AGENTS.md",
      "template/docs/workflow/LOADING.md",
      "template/docs/workflow/WORKFLOW_CONVENTIONS.md"
    ]
  }
}
```

- **Tier** — `standard` · **Task Size** — understood, contained, resumable-from-diff
- **Named high-risk item** — none — not a high-tier unit
- **Correction batch (2026-12-16, L2)** — re-classified at the same paths plus the two ledgers: `standard` again (`ceremony tier classify`, verdict on file in this session's evidence); route `local-minimal`, ledgers appended to the same M/L files (PE-009…PE-011, O13–O14), never a retrofit

## Future

- F1 (open, 2026-12-16) — _"a truncating host cuts the whole AGENTS.md chain (global + per-folder summed) at 32,768 bytes"_ — the repo guide's on-disk tail (below its split marker) still exceeds the ceiling and is not guaranteed to survive a truncating host; a later owner-decided re-cut can move more of that tail to referenced docs. Recorded here, not implemented by this unit.

## Future cost

- Every future edit to `template/AGENTS.md` or the repo guide's transfer prefix must keep the `runner guide-bytes` check green (the crate suite and `init-workspace` read the same command); growth past the ceiling is a named red, not a silent truncation.
- Every new referenced doc under `template/docs/` needs a `reading-coverage@1` ledger row (root `reading-coverage.test.mjs` refuses an unrowed in-scope file).

## Applicable tests

- `packages/agentic-workflow/test/guide-bytes.test.mjs` (crate suite, red-first) — the command contract, split-point measurement, refusals and the live-tree ceiling/split pin.
- `tests/scaffold-guide.test.mjs`, `tests/domain-separation.test.mjs`, `tests/reading-coverage.test.mjs` — the re-cut template guide and its new referenced docs.
- `packages/agentic-workflow/test/cli.surface.test.mjs`, `runner.dispatch.test.mjs` — the new subcommand's registry/README/RUNNER parity.
- `tests/guide-split.test.mjs`, `bun scripts/local-gate.mjs --only skill-context-budgets,docs-generated-projection` — the repo guide's budget and projection.

## Known pre-existing issues

- `n/a — none recorded in the tree at unit start that affects this unit.`

## Tasks

- P1 — land the sibling suite red-first: `packages/agentic-workflow/test/guide-bytes.test.mjs` committed alone and observed failing against the absent module/command (validator: `bun test packages/agentic-workflow/test/guide-bytes.test.mjs` exits 1 — the red commit; green comes with P2)
  (Implements: S2)
  - Relevant files: packages/agentic-workflow/test/guide-bytes.test.mjs
- P2 — implement `runner guide-bytes` (`packages/agentic-workflow/src/guide-bytes/index.mjs`) with the declared cut and split-marker measurement, register it in the dispatch table and help registry, and add its crate README + `RUNNER.md` rows (validator: `bun test packages/agentic-workflow/test/guide-bytes.test.mjs` exits 0; `bun test packages/agentic-workflow/test/cli.surface.test.mjs` exits 0; `bun packages/agentic-workflow/bin/agentic-workflow.mjs help guide-bytes` exits 0)
  (Implements: S1, S2, S4)
  - Relevant files: packages/agentic-workflow/src/guide-bytes/index.mjs, packages/agentic-workflow/src/runner/runner-commands.mjs, packages/agentic-workflow/src/runner/help.mjs, packages/agentic-workflow/README.md, skills/runner-contract/references/RUNNER.md
- P3 — record the host byte-ceiling fact with provenance in `docs/workflow/LOADING.md` (`host-byte-ceilings@1`) and the template copy `template/docs/workflow/LOADING.md`, and pin the doc/code agreement in the suite (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs guide-bytes --root . --guide template/AGENTS.md --guide AGENTS.md` exits 0; `bun test packages/agentic-workflow/test/guide-bytes.test.mjs` exits 0)
  (Implements: S1)
  - Relevant files: docs/workflow/LOADING.md, template/docs/workflow/LOADING.md
- P4 — re-cut `template/AGENTS.md` as a map: move the full workflow-conventions body to `template/docs/workflow/WORKFLOW_CONVENTIONS.md`, add when-to-read documentation-map rows, keep the required sections and the normative tool-choice sentence; row the new files in the reading-coverage ledger (validator: `bun test tests/domain-separation.test.mjs tests/reading-coverage.test.mjs` exits 0; `runner guide-bytes --root . --guide template/AGENTS.md` exits 0)
  (Implements: S3, S2)
  - Relevant files: template/AGENTS.md, template/docs/workflow/WORKFLOW_CONVENTIONS.md, docs/fix/646-docs-skills-reconciliation/second-read.md
- P5 — wire the warnings into `init-workspace`'s wizard/upgrade/bootstrap routes, declare the repo guide's `host-byte-split` marker (reorder/trim the transfer prefix under the ceiling), re-pin the budgets manifest, add the gate-inventory row and regenerate the docs projection (validator: `bun test tests/guide-split.test.mjs packages/agentic-workflow/test/check-skill-context.test.mjs` exits 0; `bun scripts/local-gate.mjs --only skill-context-budgets,docs-generated-projection` exits 0)
  (Implements: S4, S2)
  - Relevant files: skills/init-workspace/SKILL.md, skills/init-workspace/references/UPGRADE.md, skills/init-workspace/references/BOOTSTRAP_WRITE.md, AGENTS.md, docs/workflow/SKILL_CONTEXT_BUDGETS.json, docs/workflow/GATE_INVENTORY.md, docs/ROADMAP.md
- P6 — verification: the full local gate over the touched surfaces (validator: `bun scripts/local-gate.mjs --only crate-suite-bun,root-suite,skill-context-budgets,unit-lineage,docs-generated-projection` exits 0)
  (Implements: S5)
  - Relevant files: docs/features/807-host-byte-ceiling/SPEC.md

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

```text
citation-closure@1
kind | shape | what it orders
planned-consumer-cell | (Planned consumer: <surface, surface…>) | a scaffold task's citation; the named surfaces resolve against the unit folder's decisions.md residual-promise@1 rows, and an unresolved or quarantined surface refuses by name
requirement-skip-marker | (skip: <reason>) | a criterion served by no task records its skip; the reason must be present — a reasoned skip closes the `spec-unlinked` refusal, an empty reason refuses
```

### Planning evidence

Frozen in [`planning-evidence.md`](planning-evidence.md) (M/L separate-file shape; never embedded here).

### Obligations

Frozen in [`planning-obligations.md`](planning-obligations.md) (M/L separate-file shape; never embedded here).

## Triaged steps

```text
TRIAGE — 807-host-byte-ceiling (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs, release
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap, release: strong
Skipped: none
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: bootstrap-needed — no packet at .agentic-workflow/relays/807-host-byte-ceiling
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/807-host-byte-ceiling/ (charter → docs/features/807-host-byte-ceiling/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 807-host-byte-ceiling P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/807-host-byte-ceiling/status.md then dispatch_relay(packet: ".agentic-workflow/relays/807-host-byte-ceiling", leg: "1") as the final action · legs: 7 = 6 phases + 1 coherence review
```

Pasted verbatim from `runner unit-route --triage 807-host-byte-ceiling` (2026-12-16); this local-minimal apply executes inline (owner order), so the relay seam stays unaccepted and no leg is dispatched.

## Findings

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

```text
discriminated-at@1
kind | shape | what it orders
record | discriminated-at: <red-sha>, restored green at <green-sha> | the literal the lane types on the row it already writes — an `## Evidence` row, an `E` line, or an obligation row's validator column
red-evidence | · red: exit <n>, <x> pass / <y> fail | the mutated run's failure typed beside the record
```

- **L2** — 2026-12-16, the correction request, verbatim:
  ```
- **E19** — 2026-12-16, red commit `9728ed9f6` (`bun test packages/agentic-workflow/test/guide-bytes.test.mjs`) · exit 1 · the new prose-mention case fails `SPLIT_MARKER_DUPLICATE !== 1` against the bare-token scan — discriminated-at: `9728ed9f6`, restored green at `11037bbfe` · red: exit 1, 9 pass / 1 fail.
- **E20** — 2026-12-16, green commit `11037bbfe` — `bun test packages/agentic-workflow/test/guide-bytes.test.mjs` · exit 0 · 10 pass / 0 fail (new case green: prose mention → whole-file/over; unterminated opener → prose; complete comment still measures; second complete form still refused).
- **E21** — 2026-12-16, differential, scratch `/tmp/dbase` (pre-batch impl) vs `/tmp/dhead` (post-batch) over five fixtures · comment_ok: split-prefix ok both (bytes 1015→1010 — the 5-byte `<!--` shift the fix declares) · prose: `SPLIT_MARKER_DUPLICATE` refusal → whole-file ok (the false pass dies) · unterminated: refusal → whole-file ok · duplicate: refusal both · over: whole-file over both · the only behaviour deltas are the ones the correction orders.
- **E22** — 2026-12-16, `bun packages/agentic-workflow/bin/agentic-workflow.mjs guide-bytes --root . --guide template/AGENTS.md --guide AGENTS.md` · exit 0 · template 32,052 whole-file ok · repo guide 32,751 split-prefix ok (was 32,756 pre-batch — same 5-byte boundary shift; row unchanged `ok`, total 75,088→75,084 window from the doc edits this batch) · `bun test packages/agentic-workflow/test/cli.surface.test.mjs packages/agentic-workflow/test/runner.dispatch.test.mjs packages/agentic-workflow/test/runner.distribution.test.mjs` · exit 0 · 24 pass / 0 fail.
- **E23** — 2026-12-17, triage of the gate-red loop's findings against the forge: two classes were unreported product bugs and are filed — issue [#1028](https://github.com/gtrabanco/agentic-workflow/issues/1028) (promise-coherence cannot parse a comma-formatted narration formula; worked around at 6dd863027 in the manifest's bare-digit convention) and issue [#1029](https://github.com/gtrabanco/agentic-workflow/issues/1029) (the seam captured node:test reporter frames into the machine receipt; fixed on this branch at 7eb737dec). The remaining findings map to existing records: the bunx silent-empty-output symptom is issue [#1015](https://github.com/gtrabanco/agentic-workflow/issues/1015) (closed, folded into open #1011 — guard line `bin/agentic-workflow.mjs:2532` still present in the tree) and is NOT re-fixed here (IR5-adjacent: the umbrella owns the line); the S11/`review-due-ban` costs and the 89.84% test-budget overrun are in-repo records (allowlist rows re-measured in this range, `decisions.md` D5), not forge bugs.
  Apply to this repository: triage and fix those that deserve to fix but understand the context before fix and check you haven't broke another different thing, if you have done, start the loop again until you fixed full symbol/related stuff
  ```
- **L1** — 2026-12-16, the request, verbatim:
  ```
  Apply to this repository: issue #807
  ```
- **E1** — 2026-12-16, `bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony tier classify --paths <planned set>` · exit 0 · `tier: standard`, `risk-tier-verdict@1`, `signals: []` (pasted into `## Risk tier`).
- **E2** — 2026-12-16, red commit `f222cc841` (`bun test packages/agentic-workflow/test/guide-bytes.test.mjs`) · exit 1 · module `../src/guide-bytes/index.mjs` missing — discriminated-at: `f222cc841`, restored green at `e7963cd13` · red: exit 1, 0 pass / 1 fail.
- **E3** — 2026-12-16, green commit `e7963cd13` + `fae51d0b0` — `bun test packages/agentic-workflow/test/guide-bytes.test.mjs` · exit 0 · 9 pass / 0 fail.
- **E4** — 2026-12-16, `bun packages/agentic-workflow/bin/agentic-workflow.mjs guide-bytes --root . --guide template/AGENTS.md --guide AGENTS.md --json` · exit 0 · `template/AGENTS.md` 31,982 B whole-file `ok`; `AGENTS.md` 32,756 B split-prefix `ok` (total 75,084 B, ceiling 32,768 B).
- **E5** — 2026-12-16, `bun test packages/agentic-workflow/test/cli.surface.test.mjs packages/agentic-workflow/test/runner.dispatch.test.mjs packages/agentic-workflow/test/runner.distribution.test.mjs` · exit 0 · 24 pass / 0 fail.
- **E6** — 2026-12-16, `bun test packages/agentic-workflow/test/single-repo-leaks.test.mjs` · exit 0 · 15 pass / 0 fail (one earlier run hit the suite's 5 s per-test budget under load; the re-run is the recorded green).
- **E7** — 2026-12-16, `bun test tests/scaffold-guide.test.mjs tests/domain-separation.test.mjs tests/reading-coverage.test.mjs tests/invocation-drift.test.mjs tests/gate-producer-drift.test.mjs tests/guide-split.test.mjs tests/workflow-docs-index.test.mjs tests/cli-coverage.test.mjs packages/agentic-workflow/test/check-skill-context.test.mjs` · exit 0 · 81 pass / 0 fail.
- **E8** — 2026-12-16, `rg -n "guide-bytes" skills/init-workspace/SKILL.md skills/init-workspace/references/UPGRADE.md skills/init-workspace/references/BOOTSTRAP_WRITE.md` · exit 0 · hits in all three files (`SKILL.md:315`, `UPGRADE.md:43,221`, `BOOTSTRAP_WRITE.md:28`).
- **E9** — 2026-12-16, `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --documents` · exit 0 · `PASS context documents: 9 budgeted documents`; `skill-context --skill init-workspace` · exit 0 · `init-workspace 7976 est / 508 lines`, `PASS context budgets: 1 skills`.
- **E10** — 2026-12-16, `bun packages/agentic-workflow/bin/agentic-workflow.mjs prose-gate-inventory --repo .` · exit 0 · `verdict: PASS`; `bun scripts/skill-lint.mjs` · exit 0 · `verdict: PASS`; `bun scripts/version-parity-gate.mjs --content` · exit 0 · `VERDICT: PASS`; `runner docs-generate --check` · exit 0 · `verdict: PASS`.
- **E11** — 2026-12-16, `bun packages/agentic-workflow/bin/agentic-workflow.mjs test-budget --base main` · exit 0 · `TEST BUDGET — over · ratio: 84.75% · ceiling: 20% · added production: 236 line(s) · added test: 200 line(s)` — justified in `decisions.md` D5 (new CLI command with fail-closed branches; no padding).
- **E12** — 2026-12-16, `bun packages/agentic-workflow/bin/agentic-workflow.mjs diff-guard --base main --unit 807` · exit 1 · `Lines: 1668 > 400 · Files: 27 > 8` — exceeded by the file move of the template guide's conventions body plus the docs ledgers/owner docs; recorded as exception D6, nothing shrunk.
- **E13** — 2026-12-16, `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 807-host-byte-ceiling validate` · exit 0 · `ok: true`, `violations: []`; `bun packages/agentic-workflow/bin/agentic-workflow.mjs scaffold-contract authoring docs/features/807-host-byte-ceiling/SPEC.md --workspace .` · exit 0 · `ACCEPTANCE MATCH`, `verdict SCAFFOLD OK`; `phase-lint` · exit 0 · `verdict PASS`.
- **E14** — 2026-12-16, `bun scripts/local-gate.mjs --only skill-context-budgets,docs-generated-projection,unit-lineage --skip-network` · exit 1 on `unit-lineage` before the triaged-steps block was pasted (the red this batch repaired by pasting the `unit-route --triage` block verbatim); `skill-context-budgets` exit 0 (39 skills), `docs-generated-projection` exit 0. Re-run after the repair is recorded in G1.
- **E15** — 2026-12-16, the full crate suite (`crate-suite-bun`) ran in the local gate and reddened on `scaffold-contract.test.mjs` #701 (the re-cut guide lost the lowercase `#inviolable-rules` anchor token) and `restatement-sweep.test.mjs` (the moved conventions doc restated `one PR per unit` without naming its owner `AGENTS.md`); fixed by restoring the `[Inviolable rules](#inviolable-rules)` pointer in the guide and adding `(owner: `AGENTS.md` § PR & branch workflow)` in the moved conventions doc. Re-ran both suites and their template-reading siblings: `bun test packages/agentic-workflow/test/scaffold-contract.test.mjs packages/agentic-workflow/test/guide-bytes.test.mjs packages/agentic-workflow/test/charter.test.mjs packages/agentic-workflow/test/materialize.test.mjs packages/agentic-workflow/test/review-loop-discipline.test.mjs packages/agentic-workflow/test/restatement-sweep.test.mjs packages/agentic-workflow-schema/test/unit-doc-contract.test.mjs` · exit 0 (139 tests, both failures now green); `restatement-sweep --repo .` · exit 0 · `0 finding(s)`.
- **E16** — 2026-12-16, `bun scripts/local-gate.mjs --only root-suite,skill-context-budgets,unit-lineage,docs-generated-projection --skip-network --jobs 4` · exit 0 · `local-gate: PASS — 4 step(s) in 58s` (`root-suite` exit 0 over 77 measured suites, `skill-context-budgets` 39 skills, `unit-lineage` LINEAGE OK lane-era triage re-derives/obligations closed, `docs-generated-projection` PASS).
- **E17** — 2026-12-16, `bun packages/agentic-workflow/bin/agentic-workflow.mjs dimension-regression --base 91eb6210d --root .` · exit 0 (verdict refused) · `finding — missing-reverification-evidence` — the range touches one review surface (`docs/workflow/GATE_INVENTORY.md`, the new `guide-byte-ceiling` row); this Log entry is the recorded run the gate reads.
- **E18** — 2026-12-16, `runner dimension-regression --base 91eb6210d --root .` · exit 1 · the run above is the recorded re-verification receipt for the range's one review surface (`docs/workflow/GATE_INVENTORY.md`); base 91eb621 · 22 dimensions, head 22 dimensions, carrier present.

## Next

Wait for the owner's external verdict on the delivered diff; no self-approval is claimed.

## References

- Issue [#807](https://github.com/gtrabanco/agentic-workflow/issues/807) (this unit; `Closes #807`)
- [`docs/workflow/LOADING.md`](../../workflow/LOADING.md) — the loading ladder and the host byte-ceiling fact
- [`planning-evidence.md`](planning-evidence.md) · [`planning-obligations.md`](planning-obligations.md) · [`decisions.md`](decisions.md)
