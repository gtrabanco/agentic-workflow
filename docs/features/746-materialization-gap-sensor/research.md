# Research — 746-materialization-gap-sensor

The issue carried its own research (verified by the owner, 2026-11-27): the
context and the upstream precedent are consumed here, not re-derived.

**Upstream concept, verified against its own history.**
[CodelyTV/agent-harness `/deterministify`](https://github.com/CodelyTV/agent-harness/blob/main/.agents/skills/deterministify/SKILL.md)
(born 2026-11-17) — statement as the unit, written-vs-mined evidence, a
mechanism ladder ending in the project's own tools, a baseline that only
shrinks with a proven red/green per rule, one ask with cards then zero
questions. Its churn teaches the negative half: the per-mode alias skills
(`docs-to-rules`, `code-conventions-to-rules`) lived **3 days**
([issue #11](https://github.com/CodelyTV/agent-harness/issues/11)) — a skill
per mode is surface, never adopted here. Adopted for this unit: the
**exact-or-skip** admission rule (Sadowski 2018 — a rule that guesses dies at
~10%) and the sensor + lane split (the converter is never a new shipped skill).

**Theory the design cites, already vetted by the issue.**
Sadowski et al., *Lessons from Building Static Analysis Tools at Google*
(CACM 2018) — exact-or-skip as the admission criterion. Anthropic guidance —
prose is advisory, deterministic carriers are not. Distefano 2019 — diff-time
70% fix rate vs batch 0% governs **where candidates land** (the lane, at the
finding, not a bulk sweep), not how they are found.

**Repo-side confirmation (the gap is real).**
`AUDIT_DIMENSIONS.md`'s dimension table names no skill-candidate camera and no
unmaterialized-convention camera (INV-003); `DESIGN.md` carries no emission
rule (INV-008); `journal-corpus@1` and the `finding-route@1` machinery are in
place to build on (INV-004, INV-005). No further external research is owed —
the options below are recorded in `decisions.md` and the design's batched ask,
per `RESEARCH.md`'s cheap-tier shape.

## Dry-run — the Materialization-gap dimension on this repository (relay leg 7, 2026-12-03)

D4's demonstration, executed against this repo per
`AUDIT_DIMENSIONS.md` § Materialization-gap sweep. The sensor is emission-only:
nothing here is materialized by the run — each candidate ships as a finding
the lane takes.

**Producer receipt (`journal-corpus@1`, run 2026-12-03 over this checkout,
receipt-quoted, not re-derived):**

```text
journal-corpus@1
log | docs/LOGS.md · entries 1533
fragments | .agentic-workflow/journal · files 25
entries | 1558 · skipped headings 34
rows | 30 · corrections 3 · refuted 27
join | rows 30 · corpus-rows 13 · clusters 3 · unjoined 14
verdict | signals 253
```

Both carriers present (`docs/LOGS.md`, 25 fragments) — the dimension runs
(the `n/a — no journal carrier` verdict does not apply).

### Candidates

Each kind below is one published value of `MATERIALIZATION_CANDIDATE_KINDS`
(owner `packages/agentic-workflow-schema/src/vocabularies.ts` — cited, never
restated).

**C1 — `repeated-procedure` — the ceiling re-basis routine (camera 1,
routine→skill).** The project executes by hand, more than once, the procedure:
measure the grown surface with `check-skill-context`, compute
`ceil(measured × 1.10)`, hand-edit `docs/workflow/SKILL_CONTEXT_BUDGETS.json`,
record the growth source in `sources`. Two independent evidence pointers:
`docs/LOGS.md:128` (four route ceilings re-based
after the prose convergence, "each raised to `ceil(measured × 1.10)` with a
`sources` note naming fix #224") and `docs/LOGS.md:363` (fix #159: "Route
ceilings re-based per manifest policy (ceil(measured×1.10)) with the growth
source named in the fix commit, not silently raised"). Corroborating occurrences
beyond the two required pointers: the manifest's per-unit `sources` rows in
`docs/workflow/SKILL_CONTEXT_BUDGETS.json` (#375, #716, #361, #696, #645,
#693, #755 each recording the same hand arithmetic), and this branch's own
legs 1/5/6 (commits 758942c4a, ec36ac6ce, b69b77ef9 — re-basis #16). Carrier
absence: no script in `scripts/` performs the re-basis; the checker only
measures, and the manifest rows call the edit "a recorded hand edit, never a
silent one" (`SKILL_CONTEXT_BUDGETS.json` #693/#755 rows). Authored shape:
the target's next authored skill, shaped per `docs/workflow/SKILL_AUTHORING.md`
(cited, never restated) — the lane materializes; never a product skill.

**C2 — `unmaterialized-convention` — the narrative flow-order convention
(camera 2, convention→carrier).** Pointer 1, the statement:
`AGENTS.md:498` (§ Conventions) — narrative surfaces (README "The skills"
`###` sections, `docs/workflow/SKILLS.md`) follow **flow order — never
alphabetized**. The statement could check exactly: every narrative `###`
heading ordered against the published stage list. Pointer 2, the
carrier-absence pointer: the convention's own inventory row
(`docs/workflow/GATE_INVENTORY.md:93`, `authoring-conventions`) declares its
script carrier `scripts/pre-execution-quality.test.mjs`, whose receipt cell
names only "plugin skills stay alphabetical"; verified at this run — that
test carries no check of the narrative order (no README, narrative or
`SKILLS.md` reference in the file). Deterministic check exists, carrier
absent — the camera's canonical shape (prose is advisory; carriers are not).

**C3 — `competing-pattern` — the ceiling-raise job done two ways (camera 2,
mined pattern).** One pointer per observed way. Way A, the re-basis:
`docs/LOGS.md:128` and `docs/LOGS.md:363` (floor = `ceil(measured × 1.10)`,
growth source declared). Way B, the cleared value: `docs/LOGS.md:547`
(feature 30: "resolved by clearing the manifest's referenceEstimateMax to
2800 with feature-30 source declaration"). Confirmed current way, proposed
to remain until the owner decides otherwise: the manifest's own arithmetic
(`SKILL_CONTEXT_BUDGETS.json` note: "Every ceiling is ceil(measured x 1.10)
with its reason declared in `sources`") — every later point in the corpus
uses it; nothing here re-flags a declined candidate (none recorded).

**S1 — `skipped`.** The per-unit doc-step gate combo
(`bun scripts/local-gate.mjs --only skill-context-budgets,`
`dimension-regression,journal-carrier-check,docs-generated-projection`),
hand-run in ≥2 legs of this unit (unit doc Log E2/E3 — two pointers exist),
is a repeated hand procedure that nonetheless **skips**: a carrier exists
(the push hook's offline subset runs the same steps), so the hand run is a
necessity of the relay cadence, not a missing materialization — the pointer
it cannot bound is the conversion claim, not the occurrences. Skip count: 1
(reported, not dropped).

### Per-class coverage (AC1)

- repeated procedure: **C1** (two pointers) + **S1** (skipped, reason given)
- unmaterialized written statement: **C2** (statement line + carrier-absence
  pointer)
- competing pattern: **C3** (one pointer per observed way, confirmed current
  way stated)

The three evidence classes each produced a candidate — no `none — <why>` row
is owed on this corpus.

### Routing-path verification (shape only — no real issue opened)

**Forge-backed path.** This repository is forge-backed, so each candidate's
`route:` cell would be a `finding-route@1` hand-off (`fix — <target>`,
never bespoke prose, never a command invocation) landing as an issue written
against the `delivery-condition@1` issue grammar (owner:
`skills/triage-issue/references/ISSUE_PROCESS.md:290` — DC1–DC5 shapes
verified: one phrase, one `#N` citation in the clause that follows, at most
three citations) with a `## Dependencies` prose section plus the native
`blocked-by` relation where other work gates the candidate — the repo's
feature issue template carries the field (`.github/ISSUE_TEMPLATE/feature.yml:88`
`id: dependencies`) and `ISSUE_PROCESS.md` (§201, §343) makes the native
relation authoritative over the prose. Verified dry-run shape: none of the
three candidates carries a current forge dependency, so the issued form is
"`## Dependencies` recorded with the findings' linkage as prose (soft-order
cross-reads) and no `blocked-by` link" — a legal empty-of-blockers shape under
the grammar.

**Non-forge path.** Shape verified against the target carriers: the candidate
lands as `docs/features/<candidate>/SPEC.md` built from
`docs/features/_TEMPLATE/SPEC.md` (the template carries `spec-requirement@1`,
`task-spec-link@1`, `citation-closure@1` and the `## Dependencies` section)
plus its `docs/ROADMAP.md` row appended by `scripts/docs-generate.mjs`
(`| NN | Slug | Status | Depends on | Summary |`, hand cells untouched —
fix #507's machine-synced columns). Neither destination was executed: the
lane boundary holds — candidates are findings; the sensor never authors.

**Pass-only-if self-check:** every candidate names one closed kind from
`MATERIALIZATION_CANDIDATE_KINDS`; every non-skipped candidate carries two
independent evidence pointers with the skip count stated; the corpus read
receipt is quoted above; the materialization half stays the lane's; no
declined candidate is re-flagged (none recorded). Verdict: the dimension
demonstrates on this corpus with all three classes present.
