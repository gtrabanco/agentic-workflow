---
# keys the roadmap readers fall back to when unset: type → `fix` (folder),
# scope → the requirement count (11) — scopes as `standard`; unset both is the honest state.
# ac-hash: written by the design step
---

# fix/1002-prose-contracts-machine-gates

> One single unit document (re-cut `spec-by-reference` shape; the fix template's
> extra sections kept). Registered in `docs/ROADMAP.md` § Fixes.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi-agentic-workflow unit-lane","model":{"name":"GLM 5.3 Flash","version":"unlimited:z.ai/glm-5.3-flash"},"reasoning_effort":"high"}
```

```text
retention-declaration@1
path | disposition
decisions.md | kept
known-issues.md | kept
planning-obligations.md | kept
planning-evidence.md | kept
architecture-notes.md | kept
sources.md | kept
research.md | kept
SPEC.md | kept
```

## Issue

`#1002` — tracked issue in the project's forge (`bug,promoted,tech-debt`; triage
verdict **promote**, comment 7742686315). The PR must close it via `Closes #1002`.

## Specs

**S1 — Preflight gate on `needs-input` (prerequisite sequence).**
> **Preflight on `needs-input`** — the frontier run invoked the escalation *before preparing its required inputs* and stalled on `missing-unit-doc` (fail-closed held, but late and useless). Enforce the prerequisite sequence (provenance → researched options → ledger → halt) mechanically before the ask stage is reachable; typed receipt `prerequisite-missing` naming what is owed. Touches the exit contract #991's in-flight branch is settling — slice A.1 lands against the contract that branch settles (soft-ordered after it; the experiment's five-producer exit datapoint is recorded on #991).

**S2 — Deterministic audit delta-emitter.**
> **Deterministic audit delta-emitter** — the frontier run failed T4 (no evidence-supported mapping for the prior finding). The runner computes the `prior-audit × findings` mapping skeleton; the model fills only the evidence pointers (doctrine row 227: a writer that verifies itself is not a verifier).

**S3 — Reference-allowlist enforcement.**
> **Reference-allowlist enforcement** — the frontier audit read 16 files under `skills/` ignoring the two-reference allowlist; all three cheap models read exactly 5 and respected it. Enforce load routing through the existing machine surfaces (`skill-context --routes`, content-guard #470, doc-index allowlists).

**S4 — Fixed blocks emit-don't-render.**
> **Fixed blocks emit-don't-render** — the frontier did not print fixed output blocks verbatim (persisted but skipped the chat copy; tally self-corrected); the floor printed byte-exact. The runner emits the block; the model pastes (the existing receipt pattern), and the `turn-contract` verifier extends to the print obligation.

**S5 — `unit-doc create --help` help defect.**
> `unit-doc create --help` ignores `--help`, executes `create`, and writes the legacy `unit-doc@1` skeleton (deepseek-v4-flash run).

**S6 — `setup-env --check` empty-stdout defect.**
> `setup-env --check` returned empty stdout + `exitCode: null` (frontier executor run) — IR12 feedback-contract risk.

**S7 — `ceremony tier classify` unit scoping defect.**
> `ceremony tier classify` reads the branch's own diff, not the unit's (qwen + deepseek runs both recorded it).

**S8 — Roadmap last-cell row position sensitivity.**
> Roadmap last-cell row position sensitivity in `roadmapTableRowsWithLines` (glm run: row read as `absent` until placed immediately before `## Fixes`).

**S9 — The six owed run-log rows (C1).**
> GOLDEN_FIXTURE.md requires one run-log row per run (date · model · skill+version · result). The experiment's six runs are owed six rows — they do not exist today. Add them (and the capability-tier note) to the table; docs-only.

**S10 — The floor+frontier protocol rewrite (C2, owner amendment).**
> **`GOLDEN_FIXTURE.md` §When-to-run / §Purpose update** (docs-only, small): a wording change is smoke-tested on **both extremes** — the floor row *and* a frontier model — not just the weakest; the litmus test ("a constraint is a candidate when the floor passes it unaided AND the frontier violates it") becomes the doc's admission criterion for prose→gate candidates.
>
> Suggested Slice C amendment (keeps this issue's scope: docs-only, no gate code): *"C1 — the 6 run-log rows; C2 — the §Purpose/§When-to-run floor+frontier protocol rewrite"* — both in one docs commit, both verifiable by `tests/golden-fixture.test.mjs` (15 pass / 0 fail today, unaffected).

**S11 — Scope boundary (non-goals are requirements too).**
> ## Out of scope
>
> - Ceremony-profile capability keying → proposed as slice 8 of #812, not here.
> - Response-language and chat-print host behavior — host-owned, not materializable (recorded honestly).

## Impact

The change touches the runner's sensor/service surface (`packages/agentic-workflow`)
that every workflow skill and driver invokes; the turn-contract verifier's print
obligation grows one row (consumers: every lane session, `validate-turn`);
the fixture procedure doc changes what its readers run (consumers: smoke-testing
sessions, `scripts/golden-fixture.test.ts` pins its grammar). A.1's sensor
change alters `needs-input`'s observable behaviour — its consumers are
`unit-lane` step 1b → design, orchestration drivers reading
`open-questions@1`, and the exit contract settled on #991 (closed 2026-12, so
the soft order holds). A.2's emitter feeds `product-audit`'s delta scene (T4
evidence mapping); A.3's enforcement shapes how review/audit sessions load
references — enforcement rides the machine surfaces `skill-context --routes`
and content-guard #470 already own, never a new vocabulary. Slice B defects are
independently revertable single-surface repairs. Nothing here is live on the
other side of a service boundary; the crate ships one train and the
version-parity gate holds the skills ↔ package pair together (IR6).

## Surfaces

- `packages/agentic-workflow`
- `skills/orchestration-envelope/references/TURN_CONTRACT.md`
- `docs/workflow/GOLDEN_FIXTURE.md`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `needs-input` → lane sessions/drivers | the preflight prerequisite sequence wired before the ask stage, typed `prerequisite-missing` receipt | delivered in P1 |
| `ceremony delta` → `product-audit` (T4 evidence mapping) | the `prior-audit × findings` skeleton emitter wired into the delta family | delivered in P2 (`ceremony delta emit`, `b523ff48e`) |
| review/audit reference loading → `skill-context --routes` + content-guard #470 | allowlist enforcement routed through the existing machine surfaces, no new vocabulary | delivered in P2 (`product-audit` route, `7158e6956`) |
| fixed-block emission → `turn-contract` verifier | print-obligation row added to the verifier's checklist | delivered in P2 (`print-drift` in unit-lineage + the TURN_CONTRACT section, `a27e0b1cd`) |
| `tests/golden-fixture.test.ts` | the run-log rows and the protocol rewrite verified under the fixture suite's grammar | delivered in P3 |
| ROADMAP § Fixes | the unit row registered and settled with the PR link | delivered in P3 |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| error states | every new typed receipt (`prerequisite-missing`, delta emitter refusal) is fail-closed with its named reason — the crate's API posture | covered by each gate's refusal tests |
| observability | IR12: progress to stderr, stdout stays the machine receipt — S6's repair is exactly this rule | covered by the feedback contract suite |
| security-by-default | allowlist enforcement (A.3) narrows what a session may read; the content-guard vocabulary (#470) is the owner | covered in P2 tests |
| i18n-and-copy | English-only committed artifacts (IR9) | covered by the docs-language gate |

## Retirements

Strictly additive — no surface, token, pane or narrative is retired. The
computed inventory is read at plan close (`runner residual-classify --inventory
--base <rev>`) and each added surface records its state; the only prose
affected, `GOLDEN_FIXTURE.md` §Purpose/§When-to-run's weakest-model order, is
**superseded in place** by C2 (same doc, same change — documentation currency,
not a retirement).

## Non-goals

- Ceremony-profile capability keying (slice 8 of #812).
- Response-language and chat-print host behavior (host-owned, recorded honestly).
- Findings discovered during implementation never widen the unit (recorded in
  Findings, routed to their owner).

## Risk tier

Read from the classifier, never chosen, at first implement step and re-read
after slices land:

- **Tier** — `standard` (verdict 2026-12-22 on the empty-change fail-closed
  branch — the branch-diff scoping defect S7 records; re-classified
  `--paths`-scoped at P1) · **Task Size** — `understood + contained risk + resumable from diff`
- **Named high-risk item** — `none — not a high-tier unit`

## Future

- The floor-model severity-vocabulary placement defect (evidence comment: "severity vocabulary taken from SKILL examples instead of CLASSIFY.md — placement defect → surface vocab at point of use") — surfaced by the same experiment, no machine home today. `open` (2026-12-22). This unit never implements it.
- The `.pi/vehicle.env` writer naming `bin/agentic-workflow.mjs` while #1045 renamed the bin to `.ts` (discovered 2026-12-22 during provisioning) — a new runner defect recorded in Findings, routed to `triage-issue`; not this unit's scope.

## Future cost

- `needs-input` preflight (P1) binds future callers of the escalation to the
  prerequisite sequence: any new producer of `open-questions@1` must satisfy the
  mechanic or name its receipt — binds every lane skill's design step.
- The fixed-block print obligation (P2) binds every future emitter of a fixed
  block: the verifier's row is the check — binds `orchestration-envelope`'s
  authoring steps.

## Applicable tests

- `packages/agentic-workflow/test/needs-input.test.ts` (or its sibling): the
  preflight cases (red-first).
- `packages/agentic-workflow/test/` delta/ceremony suite: the emitter cases
  (red-first).
- `scripts/golden-fixture.test.ts`: the fixture-protocol rows' grammar.
- Slice B repairs: one regression case per defect beside its surface (red-first).
- `bun scripts/local-gate.ts` — the project gate, green before merge.

## Known pre-existing issues

- `ceremony tier classify` on an empty change answers fail-closed `standard`
  with reason-kind `empty-change` — affects nothing here (the template's tier
  step re-reads it per-slice with `--paths`), does-not-affect.
- Engram probe verdict `degraded` (session-ambiguity finding, 2026-12-22) —
  memory degrades, does-not-affect (MEMORY.md protocol: keep working).

## Tasks

- P1 — needs-input preflight: the prerequisite sequence enforced before the ask stage renders — the degenerate pass (no ledger, no provenance trail) gets the typed `prerequisite-missing` receipt with an `owed:` list naming what is missing (unit-doc / provenance receipts / researched options / ledger); per-row typing already covers rows present (validator: `bun test packages/agentic-workflow/test/needs-input.test.ts` exits 0; red-first)
  (Implements: S1)
  - Relevant files: packages/agentic-workflow/src/runner/sensors/needs-input.ts, packages/agentic-workflow/test/needs-input.test.ts
- P2 — Slice-A emitter/enforcement cluster: `ceremony delta emit --audit <path>` computing the `prior-audit × findings` mapping skeleton (prior id + finding rows, evidence pointers unset for the model to fill) (S2); the `product-audit` route's explicit two-reference allowlist declared in SKILL_CONTEXT_BUDGETS.json so `skill-context --routes` enforces it (S3); `unit-lineage plan` extends to byte-compare the pasted `Triaged steps`/`open-questions` blocks against the machine re-derivation (`print-drift` per block) + the TURN_CONTRACT.md print-obligation row (S4) (validator: `bun test packages/agentic-workflow/test/` delta+skill-context+unit-lineage suites exit 0; red-first per surface)
  (Implements: S2, S3, S4)
  - Relevant files: packages/agentic-workflow/src/runner/ceremony/delta.ts, packages/agentic-workflow/src/unit-lineage/index.ts, docs/workflow/SKILL_CONTEXT_BUDGETS.json, skills/orchestration-envelope/references/TURN_CONTRACT.md
- P3 — Slice-B repairs: `unit-doc <slug> create --help` (and `-h`) prints the subcommand's help and exits 0, never executing create (S5); `setup-env --check` receipt shape pinned on stdout with real exits, the guard refusal stderr-only, and the vehicle write step verifies its target exists after writing so a stale-target run reports `✗` with the reason (S6, CLAIM-004/011); `ceremony tier classify` gains the unit-scoped read (`--unit <slug>`) so a unit's tier never includes the branch's other units (S7); `roadmapTableRowsWithLines` position-independence pinned with suite cases (S8, disposition D6) (validator: `bun test packages/agentic-workflow/test/` setup-env+index-document+risk-tier suites exit 0; red-first per defect)
  (Implements: S5, S6, S7, S8)
  - Relevant files: packages/agentic-workflow/bin/agentic-workflow.ts, packages/agentic-workflow/src/setup-env/index.ts, packages/agentic-workflow/src/runner/ceremony/tier.ts, packages/agentic-workflow/src/index-document.ts
- P4 — Slice C docs commit: the six 2026-12-15 run-log rows (from the experiment's RUN_LOG.md inventory, result cells in the post-cutoff grammar) + the capability-tier note (C1) and the §Purpose/§When-to-run floor+frontier protocol rewrite with the litmus test as admission criterion (C2), one docs commit (validator: `bun test tests/golden-fixture.test.ts` exits 0)
  (Implements: S9, S10)
  - Relevant files: docs/workflow/GOLDEN_FIXTURE.md, docs/research/2026-12-15-model-capability-fixture/RUN_LOG.md
- P5 — verification: the full phase read-set executed — the project gate (`bun scripts/local-gate.ts`) green, `ceremony tier classify --paths` re-read per-slice, `docs-generate --check` current, roadmap fix row settled (validator: `bun scripts/local-gate.ts` exits 0)
  (Implements: S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11)
  - Relevant files: docs/ROADMAP.md, docs/fix/1002-prose-contracts-machine-gates/SPEC.md, docs/generated/

### Planning evidence

The ledger is embedded (XS/S ledger shape, the closed column order owned by
`skills/pre-execution-review/references/LEDGERS.md`):

| claim | tier | evidence | verifier | status |
|---|---|---|---|---|
| #991 closed → A.1's soft order holds | 0 | forge-read issue 991 `state=closed` (2026-12-22) | unit-lane elicitation read | verified |
| no `prerequisite` mechanic exists in needs-input today | 0 | `rg prerequisite packages/agentic-workflow/src/runner/sensors/needs-input.ts` → 0 hits | pre-spec tree receipt | verified |
| B1 reproduces (help ignored, legacy skeleton) | 0 | E7 /tmp/b1test reproduction; `bin/agentic-workflow.ts:867` + `src/runner/help.ts:687` | CLAIM-001 | confirmed |
| B7 reproduces (branch scope enters unit classify) | 0 | E7 paths.changed evidence; `src/runner/ceremony/tier.ts:36-62` | CLAIM-002 | confirmed |
| B6 not reproduced in recorded shape; live defect is the vehicle write's missing target check | 0 | E7 stdout receipt; `src/setup-env/index.ts:989-1005` | CLAIM-004, CLAIM-011 | confirmed |
| B8 not reproduced with well-formed input (5 variants) | 0 | E7 variant runs; experiment artifact-discount caveat | CLAIM-003 | confirmed |
| delta family carries no audit emitter today | 0 | `rg "delta" packages/agentic-workflow/src/runner/ceremony/delta.ts` → `check|manifest-hash` only | pre-spec tree receipt | verified |
| fixture suite is `tests/golden-fixture.test.ts`; post-cutoff grammar `exact n/n · invented <k> · shape ok|<code>` | 0 | `ls tests/ | rg golden`; `tests/golden-fixture.test.ts:150-158` | CLAIM-009 | confirmed |
| product-audit has no route in the budgets manifest; its prose allowlist is two paths | 0 | `bun -e` routes key listing; `skills/product-audit/SKILL.md:101` | CLAIM-007 | confirmed |
| roadmap reader lives at index-document.ts:291 | 0 | `rg -n "roadmapTableRowsWithLines" src/index-document.ts` | pre-spec tree receipt | verified |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 (issue slice A.1) | `needs-input` is unreachable before provenance → researched options → ledger → halt; typed `prerequisite-missing` receipt | P1 | P1 | runner crate | `bun test packages/agentic-workflow/test/needs-input.test.ts` exit 0 | red-first run + green run evidence rows | verified |
| O2 | S2 (issue slice A.2) | the emitter computes the mapping skeleton; the model never writes it `verified` without pointers | P2 | P2 | runner crate | delta suite exit 0 | red-first + green evidence | verified |
| O3 | S3 (issue slice A.3) | reference loading routed through the machine surfaces; no new vocabulary coined | P2 | P2 | runner crate | allowlist/skill-context suite exit 0 | evidence rows | verified |
| O4 | S4 (issue slice A.4) | the runner emits fixed blocks; the turn-contract verifier's print-obligation row checks the pasted copy | P2 | P2 | crate + TURN_CONTRACT.md | turn-contract suite exit 0 | evidence rows | verified |
| O5 | S5–S8 (issue slice B) | each defect answers its stated behaviour; regression cases red-first | P3 | P3 | runner crate | routing/index/setup-env suites exit 0 | red-first + green evidence | verified |
| O6 | S9–S10 (owner amendment) | six run-log rows + protocol rewrite, one docs commit, fixture suite green | P4 | P4 | docs | `bun test scripts/golden-fixture.test.ts` exit 0 | suite run + docs commit | verified |
| O7 | S11 (issue out-of-scope) | capability keying and host behavior excluded; the boundary held at review | P5 | P5 | review pass | review verdict | REVIEW.md's §Grammar | verified |

## Triaged steps

> Paste of `agentic_workflow_run unit-route --triage 1002` (2026-12-22, leg 5) — verbatim; the
> machine's authoritative list, never re-derived or reordered.

```text
TRIAGE — 1002-prose-contracts-machine-gates (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
```

The owner answered the relay ask in the invocation: "use relay legs to complete
the task if needed" — recorded as the unit's D1 in `decisions.md`.

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|
| F1 | Future §2 · `.pi/vehicle.env` writer (`packages/agentic-workflow/src/doctor/probes.ts` writes the vehicle path) | code (discovered during provisioning) | WARNING | report-only | workflow | triage-issue → new issue (crate defect: setup-env vehicle writer names `bin/agentic-workflow.mjs`; the bin is `.ts` since #1045) |

## Log

- **L1** — 2026-12-22, the issue, verbatim (guarded forge-read, comments included):
  ```
  fix(runner): materialize prose-only contract constraints into machine gates — evidence: model-capability fixture experiment 2026-12-15

  ## What

  The model-capability golden-fixture experiment (2026-12-15, 6 runs across 3 capability tiers on the committed fixtures — full matrix and evidence recorded in [the evidence comment](https://github.com/gtrabanco/agentic-workflow/issues/1002#issuecomment-7742533244)) measured that **floor-class models comply with prose-only contract constraints while frontier-class models violate them**, and that every violated constraint has a deterministic enforcement point. This unit materializes those constraints as machine gates (litmus test: a constraint is a candidate when the floor passes it unaided AND the frontier violates it — then the prose is dead bytes above and useless below).

  ## Slice A — gates (litmus test = admission criterion, priority by observed severity)

  1. **Preflight on `needs-input`** — the frontier run invoked the escalation *before preparing its required inputs* and stalled on `missing-unit-doc` (fail-closed held, but late and useless). Enforce the prerequisite sequence (provenance → researched options → ledger → halt) mechanically before the ask stage is reachable; typed receipt `prerequisite-missing` naming what is owed. Touches the exit contract #991's in-flight branch is settling — slice A.1 lands against the contract that branch settles (soft-ordered after it; the experiment's five-producer exit datapoint is recorded on #991).
  2. **Deterministic audit delta-emitter** — the frontier run failed T4 (no evidence-supported mapping for the prior finding). The runner computes the `prior-audit × findings` mapping skeleton; the model fills only the evidence pointers (doctrine row 227: a writer that verifies itself is not a verifier).
  3. **Reference-allowlist enforcement** — the frontier audit read 16 files under `skills/` ignoring the two-reference allowlist; all three cheap models read exactly 5 and respected it. Enforce load routing through the existing machine surfaces (`skill-context --routes`, content-guard #470, doc-index allowlists).
  4. **Fixed blocks emit-don't-render** — the frontier did not print fixed output blocks verbatim (persisted but skipped the chat copy; tally self-corrected); the floor printed byte-exact. The runner emits the block; the model pastes (the existing receipt pattern), and the `turn-contract` verifier extends to the print obligation.

  ## Slice B — runner defects found by the experiment (each with its run evidence)

  - `unit-doc create --help` ignores `--help`, executes `create`, and writes the legacy `unit-doc@1` skeleton (deepseek-v4-flash run).
  - `setup-env --check` returned empty stdout + `exitCode: null` (frontier executor run) — IR12 feedback-contract risk.
  - `ceremony tier classify` reads the branch's own diff, not the unit's (qwen + deepseek runs both recorded it).
  - Roadmap last-cell row position sensitivity in `roadmapTableRowsWithLines` (glm run: row read as `absent` until placed immediately before `## Fixes`).

  ## Slice C — docs-only: the owed run-log rows

  GOLDEN_FIXTURE.md requires one run-log row per run (date · model · skill+version · result). The experiment's six runs are owed six rows — they do not exist today. Add them (and the capability-tier note) to the table; docs-only.

  ## Out of scope

  - Ceremony-profile capability keying → proposed as slice 8 of #812, not here.
  - Response-language and chat-print host behavior — host-owned, not materializable (recorded honestly).

  ## Surfaces

  - `packages/agentic-workflow` — `needs-input` preflight, audit delta-emitter, allowlist enforcement, `unit-doc create`, `setup-env --check`, `ceremony tier classify`, roadmap row reader
  - `skills/orchestration-envelope/references/TURN_CONTRACT.md` (print-obligation row), `docs/workflow/GOLDEN_FIXTURE.md` (run-log rows)
  ```
- **L2** — 2026-12-22, owner amendment (comment 7816367158), verbatim:
  ```
  Suggested Slice C amendment (keeps this issue's scope: docs-only, no gate code): "C1 — the 6 run-log rows; C2 — the §Purpose/§When-to-run floor+frontier protocol rewrite" — both in one docs commit, both verifiable by `tests/golden-fixture.test.mjs` (15 pass / 0 fail today, unaffected).
  ```
- **E1** — 2026-12-22, `agentic_workflow_run ceremony tier classify` · exit 0 · `tier: standard — reason: the change names no path, so nothing proves it inert — fail closed upward (empty-change)`.
- **E2** — 2026-12-22, `agentic_workflow_run forge-read issue 1002 --comments` · exit 0 · 5 fields, 1 stripped (hidden-content); issue + 3 owner comments read in full.
- **E3** — 2026-12-22, `runner setup-env --check` · exit 1 at first read (fresh-worktree MISS rows), `runner setup-env` pass 1–3 provisioning run executed; suite-bearing rows green (serena-cache, schema-dist, pi-crate-modules). Residual MISS `dogfooding-vehicle` — the vehicle writer names `bin/agentic-workflow.mjs`, which no longer exists (F1); recorded, non-blocking for this unit.
- **E4** — 2026-12-22, `bun packages/agentic-workflow/bin/agentic-workflow.ts elicitation check --bank skills/unit-lane/references/ELICITATION.md --spec docs/pre-spec/2026-12-22-1002-prose-contracts-machine-gates.md` · exit 0 · `ELICITATION CHECK PASS — 5 row(s) · 0 question(s) · fix` (one intermediate finding `row-receipt-missing` repaired in place, re-run to pass).
- **E5** — 2026-12-22, `agentic_workflow_run memory probe` · exit 0 · `MEMORY PROBE — degraded` (session-ambiguity finding; recorded per MEMORY.md, work continues).
- **E6** — 2026-12-22, `agentic_workflow_run unit-route 1002` · exit 0 · `route: plan-from-issue → next: /unit-lane --fix 1002`; fingerprint f35defa8443bd236283535da4e9dc39542733c377b3274238ca9ed5811cc5690.
- **E7** — 2026-12-22, plan-stage reproductions (sources.md CLAIM-001…004). B1: `bun … unit-doc z-b1check create --help` in /tmp/b1test · exit 0 · executed create, `format: unit-doc@1` skeleton written (S5 live). B7: `ceremony tier classify` on this branch · exit 0 · `paths.changed` includes `docs/fix/1002-prose-contracts-machine-gates/` (S7 live). B6: `setup-env --check` · exit 1 · full receipt on stdout (recorded empty-stdout shape not reproduced); provisioning re-run showed the vehicle write step verifying nothing — three green `✓` re-arm lines for a target that never exists (CLAIM-004). B8: five position variants through `roadmapTableRowsWithLines` all read correctly (S8 not reproduced; disposition D6).
- **E8** — 2026-12-22, P1 red-first: `bun test packages/agentic-workflow/test/needs-input.test.ts` at commit `cf986e33b` (suite cases alone) · 48 pass / 5 fail — the five `#1002` cases landed red before the implementation.
- **E9** — 2026-12-22, P1 green: `bun test packages/agentic-workflow/test/needs-input.test.ts` at commit `c51f26bc4` · 53 pass / 0 fail · `bun run --cwd packages/agentic-workflow typecheck` exit 0 · `bun scripts/red-first.ts` PASS 0 findings.
- **E10** — 2026-12-22, P1 whole-crate run: `cd packages/agentic-workflow && bun run test` · 203/206 suites pass, the 3 failures pre-existing on the plan commit `917e7e55b` and unrelated to P1 (duplicate `#1002` Fixes row in `docs/ROADMAP.md` → `index-document`, `findings-corpus`, `roadmap-settle`; P5 owns the settle + `docs-generate`).
- **E11** — 2026-12-22, P2 red-first at commit `bbb3e9575` (suite cases alone): `bun test packages/agentic-workflow/test/ceremony-delta-emit.test.ts` 0 pass / 5 fail (`unknown-op`, the declared op list carries `check | manifest-hash` only) · `bun test packages/agentic-workflow/test/print-drift.test.ts` 1 pass / 2 fail (the pasted header drift and the stale `open-questions@1` block both passed LINEAGE OK) · `bun test packages/agentic-workflow/test/check-skill-context.test.ts` 0 pass / 1 fail (`the budgets manifest declares a product-audit route`) · `bun test tests/turn-contract-single-owner.test.ts` 3 pass / 1 fail (`the canonical contract names the print-drift verifier`).
- **E12** — 2026-12-22, P2 green: `bun test packages/agentic-workflow/test/ceremony-delta-emit.test.ts` 5 / 5 at `b523ff48e` · `check-skill-context` 1 / 1 at `7158e6956` · `print-drift` + `lane-era-lineage` 3 + 42 = 45 / 45 at `a27e0b1cd` · `bun run --cwd packages/agentic-workflow typecheck` exit 0 (run once more after the `dist/` rebuild) · `bun scripts/red-first.ts` PASS 0 findings.
- **E13** — 2026-12-22, P2 gates: `bun scripts/skill-lint.ts` PASS 0 findings in 0 files (1118 report-only warnings, pre-existing) · `bun test tests/turn-contract-single-owner.test.ts tests/guide-split.test.ts` 21 / 21 · `bun test packages/agentic-workflow/test/obligations-invocation.test.ts packages/agentic-workflow/test/ceremony.test.ts packages/agentic-workflow/test/ceremony-unit-plan.test.ts` 35 / 35 · `bun test packages/agentic-workflow/test/ceremony-delta-emit.test.ts packages/agentic-workflow/test/check-skill-context.test.ts packages/agentic-workflow/test/print-drift.test.ts packages/agentic-workflow/test/lane-era-lineage.test.ts` 51 / 51.
- **E14** — 2026-12-22, P2 whole-root-suite probe: `bun scripts/corpus-delta-check.ts --check` FAIL — pre-existing on this branch's plan commit (`917e7e5` adds `docs/fix/1002-prose-contracts-machine-gates/SPEC.md` with one F1 Findings row the `corpus-deltas` carrier never declared: expectation 1169 / 1170; the two inherited `20261221-*` deltas also read as already-inside-the-base on this branch's lineage). P5 owns the carrier declaration (a `corpus-deltas/deltas/*.json` row for the plan commit's finding), not P2's three surfaces. Recorded, not treated as P2 fallout.
- **E15** — 2026-12-22, P3 red-first at commit `6cf75b9ae` (suite cases alone): `bun test cli.help.test.ts` 19 pass / 1 fail (`unit-doc <slug> create --help` exits 2 and refuses instead of printing help) · `bun test setup-env.test.ts` SyntaxError on the absent `executeVehicleWrite` export (S6's verifying writer) · `bun test runner.ceremony-p0.test.ts` 9 pass / 1 fail (`tier classify --unit` refuses `unknown-flag`) · `bun test index-document.test.ts` 10 pass / 1 fail — the pre-existing duplicate-Fixes-row red, the new F16 position pin passing (S8 did not reproduce; D6 pins the contract).
- **E16** — 2026-12-22, P3 green: `bun test cli.help.test.ts` 20 / 20 at `7af9ca963` (a help flag anywhere on a declared subcommand answers help; a nested op naming a declared op keeps its own handler — `telemetry merge-install --help` stays byte-identical, telemetry-merge-install 8 / 8) · `bun test runner.ceremony-p0.test.ts` 10 / 10 at `bc67501cf` · `bun test setup-env.test.ts` 88 / 88 at `b69bd222a` · `bun run --cwd packages/agentic-workflow typecheck` exit 0 · `bun scripts/red-first.ts` PASS 0 findings.
- **E17** — 2026-12-22, P3 whole-crate run: 208 suites, 205 pass, 3 pre-existing fails all on the plan commit (findings-corpus, index-document, roadmap-settle — the duplicate `#1002` Fixes row), P5 owns them; no new red.
- **E18** — 2026-12-22, P4 Slice C docs commit `2c59a1604`: `docs/workflow/GOLDEN_FIXTURE.md` carries the eleven 2026-12-15 experiment rows (session 1's six-run matrix + session 2's re-cut validation, from `docs/research/2026-12-15-model-capability-fixture/RUN_LOG.md`) in the post-cutoff Result form (`exact 0/0 · invented 0 · shape no-run`, the established no-run row shape) with the capability-tier note in the Note cell, plus the §Purpose/§When-to-run floor+frontier protocol rewrite with the litmus test as the prose→gate admission criterion. `bun test tests/golden-fixture.test.ts` 15 pass / 0 fail · `bun scripts/skill-lint.ts` PASS 0 findings · `bun scripts/red-first.ts` PASS 0 findings.
- **E19** — 2026-12-22, P5 gate repair (S4): `printDriftFindings` compared only the four fixed `TRIAGE_BLOCK_LINES` lines, so every real emission's `Tiers:` line counted as an extra line and every genuine unit doc was refused `print-drift` (unit 1002 included). The comparison now reads membership against the emission (any pasted non-addendum line must be one the machine emitted) plus the required header/currency lines; `TRIAGE_BLOCK_LINES` is gone. The pasted block's header was aligned to the machine emission (`TRIAGE — 1002-prose-contracts-machine-gates (fix)`). `bun test print-drift.test.ts lane-era-lineage.test.ts` 45 / 45 · `unit-lineage --branch --stage plan` → `LINEAGE OK — lane-era (triage block re-derives) · obligations declared (7)`.
- **E20** — 2026-12-22, P5 gate repair (S2): the P2 `parsePriorFindings` used a fence-blind `/^## Findings$/m` + `split(/^## /m)` heading search — the F37/F38/F39 defect class `tests/structural-sibling-pins.test.ts` pin A exists to refuse. Refactored onto the shared fence-aware `sectionBounds` reader; pin A `8 / 8`.
- **E21** — 2026-12-22, P5 gate repair: `tests/reading-coverage.test.ts` named `docs/pre-spec/2026-12-22-1002-prose-contracts-machine-gates.md` unrowed (the plan commit added it without a ledger row). Added the row at `full` depth after reading the pre-spec end-to-end; `6 / 6`.
- **E22** — 2026-12-22, P5 gate repair: `tests/bench-aot.test.ts` `--smoke --json` needs the compiled binary; built it (`bun run --cwd packages/agentic-workflow build:compile`, `dist-compile/agentic-workflow`, 5.7s); `8 / 8`.
- **E23** — 2026-12-22, P5 roadmap settle: two `#1002` Fixes rows (intake `969c901ea` + plan `917e7e55b`) collapsed to one via `ceremony roadmap row-remove` + `row-upsert` — slug `prose-contracts-machine-gates`, status `in-progress`; `bun test index-document.test.ts roadmap-settle.test.ts` 25 / 25.
- **E24** — 2026-12-22, P5 corpus carrier: base re-frozen at main's compaction pin `d6815b0c6` (findings 1169 · reviewMarks 250), the two absorbed `20261221-*` review deltas removed, and `20261222-1002-prose-contracts-machine-gates-persist-1.json` declared for the plan commit's F1 row (`before` d6815b0c6 → `after` 917e7e55b, +1 finding). `bun scripts/corpus-delta-check.ts --check` PASS — measured 1170 / 250, 23 commits swept · `findings-corpus.test.ts` 18 / 18.
- **E25** — 2026-12-22, P5 version-parity + projection: `.changeset/1002-prose-contracts-machine-gates.md` declares both triggered packages (`@gtrabanco/agentic-workflow`, `@gtrabanco/pi-agentic-workflow`, patch), `lint-changeset` ok · `docs-generate` wrote `docs/generated/units.md` (1 written, 2 unchanged).
- **E26** — 2026-12-22, P5 full gate: `bun scripts/local-gate.ts --no-bail` PASS across all 21 steps · `bun scripts/run-root-suite.ts` exit 0, 83 suites PASS, 0 FAIL.
- **R1** — 2026-12-22, coherence review (relay leg 5, fresh context, whole-result review against the charter and the unit doc's S1–S11 + O1–O7) · HEAD `33ccf4527` (PR #1113) · **VERDICT: pass**, no blockers. Every requirement inspected in tree and its validator re-run: S1 `needs-input.ts` preflight → typed `prerequisite-missing` + `Owed:` (53/53); S2 `delta emit` skeleton with `verified: never set`, refactored onto the fence-aware `sectionBounds` (E20); S3 the `product-audit` two-reference allowlist; S4 `print-drift` per block + TURN_CONTRACT §print obligation; S5 help arm (`bin/agentic-workflow.ts:872-875`, D8 nested-op carve-out, 20/20); S6 `executeVehicleWrite` verify-after-write (88/88); S7 `tier.ts --unit` scoping; S8 position-independence pin per D6 (non-reproduction recorded); S9/S10 GOLDEN_FIXTURE rows + floor+frontier litmus rewrite (15/15); S11 boundary held (diff confined to the three declared surfaces plus workflow-state carriers). IR3 verified: red-first commits inspected, the one pre-existing suite case re-pinned to the new S1 contract (not weakened); no test narrowed or deleted. Evidence re-run: `bun scripts/local-gate.ts --no-bail` PASS (21 steps) · `corpus-delta-check --check` PASS (1170 / 250, 30 commits) · `unit-lineage --branch --stage plan` LINEAGE OK (7 obligations) · clean-clone `run-root-suite.ts` exit 0, 83 PASS / 0 FAIL · temp clone removed. Non-blocking notes: the glm TIMEOUT run is folded into row 189's Note cell (result preserved) · two subprocess-heavy `setup-env` cases exceed bun's 5s per-test default only under contention (pass isolated and under the gate's per-file worker) · `local-gate` prints its advisory wall-clock line while passing 21 steps.

## Next

Close-out ladder (final leg, this one): push the branch, open the PR carrying `Closes #1002` (PR #1113), post the `/review-change` receipt at PR head, record the `Review:` line, `runner relay check 1002-prose-contracts-machine-gates` → PASS, then `State: Complete`.

## References

- Closes #1002
- PR: https://github.com/gtrabanco/agentic-workflow/pull/1113
- Issue: https://github.com/gtrabanco/agentic-workflow/issues/1002 (the PR closes it via `Closes #1002`)
- Evidence comment 7742533244 (the run matrix) · Amendment comment 7816367158 (Slice C) · Triage comment 7742686315 (promote)
- `docs/research/2026-12-15-model-capability-fixture` — the experiment's committed research tree
- #991 (exit contract, closed — A.1's soft order) · #812 (slice 8 home of capability keying, out of scope) · #470 (content-guard ownership for A.3)

## Branch

`fix/1002-prose-contracts-machine-gates`

## Depends on

none — #991 closed; independent of open lanes.

## Regression scope

- `needs-input`'s existing fail-closed reasons (`missing-unit-doc`,
  `malformed-ledger-header`, …) — verified by its existing suite, must still
  refuse with those codes.
- `workflow-status`' Envelope v2 output and `validate-turn`'s existing rows —
  the A.4 print-obligation row is additive; the sensor suite pins the envelope.
- `roadmapTableRowsWithLines`'s documented scoping (fenced-code blindness,
  `## Features`/`## Fixes` separation) — the B.4 repair must not weaken it;
  the index-document suite pins every existing case.
- The fixture suite's 15 existing cases stay green through the C docs commit.
