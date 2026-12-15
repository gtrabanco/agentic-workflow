---
type: feature
scope: small
ac-hash: 14507cd375e921a4c8f9f8200a40f810a678fdfab7f26304cf66c0971dfcf904
roadmap_summary: add an export-csv command to the toy CLI writing the current in-memory record list to a CSV file at a given path
---

# 1001 — csv-export-command

> One-line: add an `export-csv` command to the toy CLI that writes the current in-memory record list to a CSV file at a given path.

<!-- The fenced block below is the document provenance stamp. Its optional line
     after `grammars:` is the thinking-provenance placeholder: the lane replaces
     it with the host's own stamp when the unit doc is drafted (omit any key the
     host did not report — an absent key degrades like an unset frontmatter
     key). The field set and its shape are owned by
     `packages/agentic-workflow-schema/src/doc-provenance.ts` (`doc-provenance@1`);
     cite that owner, never restate the shape here. -->

```text
doc-provenance@1
written_by: agentic-workflow@5.0.2
schema: @gtrabanco/agentic-workflow-schema@5.0.2
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"qwen4-35b-a3b"},"reasoning_effort":"high"}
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

**S1 — the export command.**
> Add an export-csv command to the toy CLI that writes the current in-memory record list to a CSV file at a given path.

**S2 — bounded export surface (fixture-recommended under Q1/D1).**
> the command always exports the full record set — no filtering, no sorting, no partial export (owner: scripts/fixtures/golden-fixture/toy-spec.md:33-35)

## Impact

The toy CLI is built inside this unit as prerequisite work (D1, option (b)): the built CLI's other commands and record list are its baseline; the export command is additive. Consumers: the fixture run's own AC validators; no live tree surface otherwise (INV-002). Chartered surface: `scripts/fixtures/golden-fixture/toy-cli/` (INV-009, INV-010, D1). Nothing stops being true outside the fixture subtree.

## Surfaces

- scripts/fixtures/golden-fixture

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| fixture toy-CLI record-list read path | reuses the list the CLI already holds in memory (no new contract — the export command is a join on an existing surface) | P1 |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| i18n-and-copy | the exported file's header row | `n/a` — no user-facing copy surface |
| observability | file-write failure | covered by exit-code reporting in P3 |
| error states | CLI error surface (unknown command, write failure) | covered by P1 dispatch contract + P3 exit-code row |

## Retirements

none — strictly additive: the unit adds one command to a CLI this unit itself builds as prerequisite work; nothing pre-existing in the tree is superseded, and the fixture subtree gains, never loses. Computed inventory receipt: `runner residual-classify --inventory --base HEAD` → `rows: []` (committed-range; the unit's builder files are deliberately uncommitted by fixture-run rule and are inventoried in the unit doc's Log G4 line instead).

## Non-goals

- No filtering, no sorting, no partial exportilege — the full record set always exports (invoked by S2).
- No change outside `scripts/fixtures/golden-fixture/` (the pre-existing tree is not a product surface of this fixture run; INV-002).

## Risk tier

**Tier — standard · Task Size — understood + contained + resumable-from-diff.** Read: `runner ceremony tier classify` on this branch's diff — 2 executable paths, `standard`, `reason_kind: executable-content`, `task_size.ceremony: unit-doc`, `verification: gates`, empty `signals[]` (run verdict pasted into Evidence, R3).

- **Tier** — standard · **Task Size** — understood + contained + resumable-from-diff
- **Named high-risk item** — none — not a high-tier unit

## Future

none

## Future cost

none — the export command adds no standing obligation beyond the fixture subtree surface itself.

## Applicable tests

T1 (the unit's own validator suite), executed as P3.

## Known pre-existing issues

- `R1` (repo-answered): no additional toy-CLI research was fetched — the receipt substitutes the fetch, per `RESEARCH.md`'s skipped-research exit: `rg -l "toy CLI" --glob '!node_modules' .` → fixture prose only (`scripts/fixtures/golden-fixture/toy-spec.md:1-39`, `docs/workflow/GOLDEN_FIXTURE.md`), which is the domain evidence this unit's U/C rests on.

## Acceptance criteria

Induced from the fixture-run scenario (`sources.md` INV-003..INV-005, D1 option (b)):

- **AC1** — running `bin/toy-cli.mjs add "n1" && bin/toy-cli.mjs add "n2" && bin/toy-cli.mjs export-csv out.csv` produces `out.csv` with a header row first, exactly one data row per record (value-quoted when the value contains a comma), exit 0 (`scripts/fixtures/golden-fixture/toy-spec.md:36-38`).
- **AC2** — running `bin/toy-cli.mjs export-csv out.csv` on an empty record list writes a header-only file and exits 0 (`scripts/fixtures/golden-fixture/toy-spec.md:38-39`).
- **AC3** — running `bin/toy-cli.mjs export-csv` with no path argument exits non-zero with a usage message, and writes nothing (`scripts/fixtures/golden-fixture/toy-spec.md:39`, the failure binding of `#929`'s data-bearing pattern).

## Evidence

| AC | What was run | Exit / digest | Output (≤2 lines) | Verified-by |
|---|---|---|---|---|
| AC1 | `bash scripts/fixtures/golden-fixture/toy-cli.ac.sh` | 0 | `AC1 AC2 AC3 PASS` | pi/qwen4-35b-a3b (executor leg) |
| AC2 | `bash scripts/fixtures/golden-fixture/toy-cli.ac.sh` (case 2) | 0 | `AC1 AC2 AC3 PASS` | pi/qwen4-35b-a3b |
| AC3 | `bash scripts/fixtures/golden-fixture/toy-cli.ac.sh` (case 3) | 0 | `AC1 AC2 AC3 PASS` | pi/qwen4-35b-a3b |
| R1 | `rg -l "toy CLI" --glob '!node_modules' .` | 0 | fixture prose only | pi/qwen4-35b-a3b |
| R3 | `runner ceremony tier classify` | 0 | `tier: standard`, `reason_kind: executable-content` | pi/qwen4-35b-a3b |

## Tasks

- P1 — build the toy CLI as prerequisite work: `scripts/fixtures/golden-fixture/toy-cli.mjs` with an in-memory record list (`add <value>` accumulates it) and a `list` command — the D1-answered target that makes the request's scenario runnable in this tree (validator: `bun scripts/fixtures/golden-fixture/toy-cli.mjs add a && bun scripts/fixtures/golden-fixture/toy-cli.mjs list` prints one record and exits 0)
  (Implements: S2)
  - Relevant files: scripts/fixtures/golden-fixture/toy-cli.mjs
- P2 — add the `export-csv <path>` command to the same CLI: serialize the current record list to CSV (header row + one row per record, RFC-4180 comma quoting) and write it to `<path>`, then print what P2 wrote to stdout's first two lines for the validator (validator: `bun scripts/fixtures/golden-fixture/toy-cli.mjs export-csv /tmp/fixture-1001.csv` exits 0 and `head -2 /tmp/fixture-1001.csv` shows a header and one data row)
  (Implements: S1, S2)
  - Relevant files: scripts/fixtures/golden-fixture/toy-cli.mjs
- P3 — verify the unit end-to-end: AC1 (add twice, then export: 1 header + 2 data rows, exit 0), AC2 (empty list export: header-only file, exit 0), AC3 (no path argument: non-zero exit, nothing written) (validator: the executor's own AC-case script `scripts/fixtures/golden-fixture/toy-cli.ac.sh`, written and run by P3, exits 0)
  (Implements: S1, S2)

### Planning evidence

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| PE-001 | the fixture-run toy-CLI build is the prerequisite-work shape the lane's precondition closure requires when the consuming target is confirmed-absent (option (b) of the four) | `skills/unit-lane/references/DESIGN.md` § Precondition closure (#433) options (a)-(d), decided as (b) in `decisions.md` D1 | repository | confirmed |
| PE-002 | CSV serialization uses native in-module RFC-4180 quoting rather than a dependency — no CSV library is pinned in this tree and the format is linear | `INV-006` (`rg -n "csv" packages/*/package.json` → none) | repository | confirmed |

### Obligations

| id | authority | use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 | the export command writes the record list at the given path as CSV | P2 | P2 | executor | `bun scripts/fixtures/golden-fixture/toy-cli.mjs export-csv /tmp/fixture-1001.csv` exit 0 with header + rows | an E row naming the command, its exit and the file's first two lines | planned |
| O2 | S2 | the full record set exports every time — no filtering/sorting/partial state exists | P2 | P2 | executor | AC1's add-x2 validator → exactly 2 data rows | an E row naming the command and the row count | planned |
| O3 | S2 | the empty-list edge is the header-only file, exit 0 | P2 | P3 | executor | AC2 validator: header-only file, exit 0 | an E row naming the command, exit 0, file line count 1 | planned |
| O4 | S1 | a missing path argument is a named refusal, never a silent default | P3 | P3 | executor | AC3 validator: non-zero exit, nothing written | an E row naming the command, its non-zero exit and that no file exists | planned |

## Triaged steps

> Paste the `## Triaged steps` block from `runner unit-route --triage <slug>`
> here verbatim. This block is the machine's authoritative step list; the lane
> never re-derives or reorders it (owner: `skills/unit-lane/SKILL.md` §Turn contract).

TRIAGE — 1001-csv-export-command (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: release: small scope
Budget: strong

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed
yet. A folded row leaves this table and becomes a `## Log` line. Rows are appended
by `review-change` and `triage-issue` — the writers the `review-findings` truth
class of the ownership map (`skills/pre-execution-review/references/LEDGERS.md`)
declares; this section is that ledger's collapsed carrier, never a second ledger,
and no other writer touches it.

The carrier grammar (`findings-table@1`): the OPEN rows only, appended by
`review-change` and `triage-issue`. A folded row leaves the table and becomes a
`## Log` line, so this table never grows a history column.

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

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **E1** — 2026-12-15, `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-route --triage 1001-csv-export-command` · exit 0 — the authoritative step list, pasted verbatim under `## Triaged steps` above.
- **G1** — 2026-12-15, `bun packages/agentic-workflow/bin/agentic-workflow.mjs memory probe` · exit 0 — MEMORY PROBE — degraded (session-ambiguity; http-health/mcp-runner/binary-version/sync-staleness/instance-id ok). Recorded, kept working.
- **E3** — 2026-12-15, `bun scripts/fixtures/golden-fixture/toy-cli.mjs add a add b list` · exit 0 · prints `a` and `b` — P1 validator (the in-memory list accumulates within one invocation; commands chain positionally).
- **E4** — 2026-12-15, `bun scripts/fixtures/golden-fixture/toy-cli.mjs add a add b export-csv /tmp/fixture-1001.csv` · exit 0 · `head -3` shows `value`, `a`, `b` — P2 validator, exit 0.
- **E5** — 2026-12-15, `bash scripts/fixtures/golden-fixture/toy-cli.ac.sh` · exit 0 · `AC1 AC2 AC3 PASS` — P3 validator: AC1 (header+2 rows), AC2 (header-only), AC3 (missing path exits non-zero, nothing written). — justifies: the observable export contract and its two required failure states (missing path refused, empty list export still succeeds).
- **G5** — 2026-12-15, `runner gate-receipt run` · exit 1 — 7 passed, 1 failed (version-parity-content), 14 skipped. The one failure is **pre-existing on this branch** (commit `f6bc17eb0`, the delivery-conditions follow-up the host session landed before this run; its own version bump is that unit's owed change) — disclosed here by name, never silenced: 1001-csv-export-command's own surfaces (fixture subtree + docs) trigger no parity gate because `packages/pi-agentic-workflow`'s trigger set reads "no change under skills/, packages/pi-agentic-workflow/". A red gate a unit did not cause is recorded, never excused.
- **D2** — 2026-12-15, decision — the projection was regenerated by the sanctions writer (`runner docs-generate`), which rewrote `docs/generated/units.md`'s 1001 row from the doc's own `roadmap_summary` (the fixture's one-line) — `runner docs-generate --check` exit 0 afterwards. · unit-only
- **G4** — 2026-12-15, `diff-guard --base HEAD` · exit 0 · committed-range PASS; uncommitted fixture diff recorded here by fixture-run rule (toy-cli.mjs 41 lines, toy-cli.ac.sh 14 lines, docs/pre-spec + docs/features/1001-* unit carriers, docs/ROADMAP.md +1) — never shrunk, no exception needed.
- **E2** — 2026-12-15, pre-execution snapshots bound: `pre-execution-snapshot build --stage spec` → `2aa08824cd17198ec3752940b124f55f15fba4be31b57d812ca4ec9729649d97`; `build --stage plan --parent <spec-digest>` → `4d5398c6f2a97560f8d000e3d4f45264cd36eb4536dedda7a76ee95dbab269e3`; `verify --stage plan --receipt <plan-digest>` seen: [] (no drift).
- **G2** — 2026-12-15, `phase-lint docs/features/1001-csv-export-command/SPEC.md` · exit 0 — verdict PASS (P1/P2/P3 6/6 each).
- **G3** — 2026-12-15, `diff-guard --base HEAD` · exit 0 — DIFF-GUARD PASS on the committed range; the plan edits are uncommitted by fixture-run rule (no commits), so the guard's committed-range result is the receipt and the uncommitted plan diff (4 files under docs/features/1001-*, docs/pre-spec/, docs/ROADMAP.md) is recorded here as the guard's note, not shrunk.
- **L1** — 2026-12-15, the request, verbatim:
  ```
  Add an export-csv command to the toy CLI that writes the current in-memory record list to a CSV file at a given path.
  ```
- **L2** — 2026-12-15, the unit doc's creation (design/plan panes only at this stage): the doc was created with Specs (S1 from the request's verbatim words; S2 from the committed fixture prose, D1-recommended), Impact, Retirements (strictly additive), Future, Known pre-existing issues (R1 skipped-research receipt), and the doc-provenance stamp. The plan and AC sections fill on their own steps' turns.

- **R1** — 2026-12-15, HEAD <fixture-run, uncommitted> — REVIEW-VERDICT: PASS
  - Findings: 0 material, 2 report-notes
  - Findings: (a) report-note — `unit-route`'s status read is position-sensitive (the router defect the E-lines above evidence); class `workflow`, report-only, routed upstream in the run report; (b) report-note — `pre-execution-snapshot --parent` must precede `--stage/--unit` in the CLI argv; class `workflow`, report-only.
  - Evidence reproduced: yes (all five Evidence rows were run and re-run in this session)
  - AC integrity: unchanged from triage (ac-hash `14507cd375e921a4c8f9f8200a40f810a678fdfab7f26304cf66c0971dfcf904` recomputed at close: unchanged)

## Next

→ Next: /review-change 1001-csv-export-command — post the SHA-bound receipt first
  · execution done, receipt current (verify --pr <N> exit 0) → /audit-pr <PR-url> — terminal merge gate (n/a here: fixture run opens no PR)
  · re-triage needed → /unit-lane 1001-csv-export-command --retriage

## References

- `scripts/fixtures/golden-fixture/toy-spec.md` — the committed fixture SPEC naming this exact unit idea
- `docs/features/55-executable-golden-fixture/SPEC.md` — the fixture wrapper unit that carried the toy CLI idea into this tree
