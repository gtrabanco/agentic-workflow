# EXTERNAL VERIFY — PR #955 (fix/921-roadmap-status-vocabulary)

Appended 2026-12-13 by the owner's external-verify pass (aw-review, read-only profile).
Base `54cc7f08b9a4c3c48ac8d5370f5f5741e4d5f26e` (merge-base with `origin/main`) · head `a69f149ce7059312b46e35e81007a100484e0d18` (7 commits).

```text
EXTERNAL VERIFY — base: 54cc7f08b · head: a69f149ce
Blockers: 0
Advisories: 2
  — packages/agentic-workflow/src/runner/ceremony/roadmap.mjs:153,129 — the SPEC's Retirements
    line claims `settle`'s object-field read was "replaced by kind-aware cell reads", but the diff
    only repairs `list`; `settle` and `check` still read rows positionally (`row.nn ?? row[1]`,
    `keyOf = issueKeyInCell(entry[0])`), so a fixes table whose Issue column is not first still
    reports `row-missing` and `settle` never settles (scratch probes at head; base `54cc7f08b`
    reproduces both identically — the writers became order-tolerant, the sibling readers did not).
    Base-inherited, narrowed by this change on the writer side; the retirement claim is prose-only.
  — docs/fix/921-fixes-table-status-vocabulary/SPEC.md:275, O7 row — P5/O7 name
    `.changeset/fix-921-roadmap-status-vocabulary.md`; the delivered changeset is
    `.changeset/fix-921-fixes-table-status-vocabulary.md`, so the recorded validator command as
    written fails ENOENT (observed). E7 records the actual lint on the existing file (`ok`), so
    the obligation holds in substance; the unit doc's path text is stale.
Known: 2
  — docs/ROADMAP.md:260 — feature row 880's stale `idea` cell (`fold-path-guard`) sits in the
    `idea` bucket: already disclosed in E5/E9, base data, non-goal ("no repair of stale statuses").
  — scripts/workflow-status-sensor.test.mjs / scripts/roadmap-settle.test.mjs — bare `bun test`
    (5s default) times out the forge-timeout and live-walk cases: the class is owned by
    `scripts/test-timeout-allowlist.json` (30s entries); identical at base. At the gate's own
    invocation (`bun test --timeout=30000`): 88/0 and 14/0.
Sibling sweep: clean
Completeness: S1–S6 resolved (P1–P6, O1–O7 verified, all validators re-run green here)
Spot check: bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony roadmap list →
  match (PR body's {idea:53, defined:0, planned:1, pending:9, in-progress:10, done:206,
  declined:3} reads {53,0,1,9,9,207,3} at head — the one-cell delta is E10's own recorded
  `done · [#955]` settle)
Verdict: VERIFIED
```

## The runs behind the numbers

| Check | Command | Observed |
|---|---|---|
| AC1 | import `ROADMAP_STATUSES` · legend grep | `idea,defined,planned,pending,in-progress,done,declined` · exit 0 · `docs/ROADMAP.md:283,288,293` carry the closed-set citation and both semantics |
| AC2 | `ceremony roadmap list` · suite | `{idea:53, defined:0, planned:1, pending:9, in-progress:9, done:207, declined:3}` — all nine remaining `pending` fixes in `pending`; `runner.ceremony-p1p2` 20 pass / 0 fail |
| AC3 | sensor + scheduler suites | `workflow-status-sensor` 88/0 (30s bound) · `batch-scheduler` 114/0 — `pending` reads `status: "pending"`, no `statusUnknown`, not a design candidate, not startable; `triaged: false` with `roadmap status 'pending' (registered, not triaged)`; `planned` stays triaged; `roadmapStatus` never reaches the JSON envelope (buildLanes strips it) |
| AC4 | edit + ceremony suites | `edit.test.mjs` 44/0 · preserve cases green; scratch probes: status-only fix update keeps topic/notes/key link, explicit empty still clears, status-only feature update keeps depends-on/summary, alternate header order preserved, `bad-status` refuses with `allowed` carrying `pending` |
| AC5 | `unit-route` suite | 68/0 — `pending` fix routes `plan-from-issue` → `/unit-lane --fix 22`; `planned` keeps execute; findings branches (replan/decision/product/fold) precede the `pending` branch in `computeRoute`, so a `pending` fix with open rows keeps its fold route |
| AC6 | `bun scripts/local-gate.mjs --skip-network` | `local-gate: PASS — 18 step(s) in 1366s` (E8 reported 571s on a quieter box; same 18 steps, same verdict) |
| AC7 | changeset lint · `docs-generate --check` · parity | `ok` · `verdict: PASS` · `vocabulary-parity` 38/0 |
| doc | `unit-doc 921-fixes-table-status-vocabulary validate` · `phase-lint` | `{ok: true, violations: []}` · P1–P6 PASS 6/6, verdict PASS |
| red-first | commit order | `c0ea99b17` (red corpus) precedes `197d78dd2` (implementation) — IR4 holds; D2's re-cut expectation is stricter (forbids the data loss), not weakened |

Anti-self-verify: this session wrote no journal fragment and no `## Log` line for this unit —
the fragments are `20261212T035607Z-feat-905…` and the unit's own `20261213T205058Z-fix-921…`
lines, none authored here. No `/aw-apply` execution ran in this conversation.

→ Next: the owner's verdict on PR #955 — the verdict is VERIFIED with two advisories; the
advisories are unapplied corrections and ride `aw-apply`'s correction bounds if the owner orders
them (one batch, one blockers-only recheck — there are no blockers), otherwise the PR is the
owner's to land.
