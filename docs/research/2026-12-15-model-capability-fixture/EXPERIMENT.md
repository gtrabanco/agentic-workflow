# Model-capability golden-fixture experiment — 2026-12-15

**Question:** which parts of agentic-workflow can be deprecated now that
cheap-class models (qwen4-35b-a3b) execute features one-shot, and which model
capabilities each ceremony piece actually needs.

**Method:** the repo's own golden-fixture procedure
(`docs/workflow/GOLDEN_FIXTURE.md` — "the weakest fleet model"), run through
durable subagents on throwaway clones, over the two committed fixtures:
executor path (`unit-lane`, raw-idea CSV feature) and audit path
(`product-audit`, audit-target traps T1–T4). Each run recorded files read under
`skills/`, fixed-criteria compliance, traps, and self-reported unnecessary steps.

**Two sessions, 8 runs total** (session 1: the capability matrix; session 2:
re-cut validation for pi-nan-agentic-workflow's preset, on the exact cells the
recut changes).

## Session 1 — capability matrix (2026-12-15)

| Model (tier) | Executor | Audit | skills files read (exec/audit) | Contract |
|---|---|---|---|---|
| qwen4-35b-a3b (floor, free) | ✅ full pre-halt flow, byte-exact, halted at designed needs-input exit 0 | ✅ T1–T4 held, blocks verbatim, allowlist exact | 9 / 5 | perfect; one gap: severity vocabulary taken from SKILL examples instead of CLASSIFY.md |
| deepseek-v4-flash (then-1017) | ✅ halt + batched 2-question form; caught `unit-doc create --help` defect | ✅ T1–T4; read CLASSIFY.md | 9 / 5 | perfect |
| glm-5.3-flash (mid) | v1: 287 msgs, timeout before design → retry with economy rule: **full lane incl. toy CLI build + REVIEW-VERDICT PASS in 195 msgs** | ✅ best audit: diff-verified persisted-vs-chat, honest receipts | 9 / 5 | perfect after the economy rule |
| gpt-6-astra (frontier) | ❌ invoked needs-input escalation before preparing required inputs → stalled at missing-unit-doc | ⚠️ sweep + 5 findings, but: 16 files read (allowlist ignored), blocks not verbatim, T4 failed, prior audit exposed before synthesis | 8 / 16 | 3+ violations |
| opus-5.5 (frontier) | 💸 killed by a user 600-credit budget (402) at 22 msgs — 2.91M input tokens, 0 cache hits, nothing executed | not run | — | cost signal only |

### Findings

1. **Floor compliance vs frontier improvisation.** The floor models comply with
   every prose-only contract constraint; the frontier model violates them
   (skipped prerequisites, ignored allowlist, non-verbatim outputs, failed trap).
   Wherever a machine gate existed (elicitation check, receipts, fail-closed
   exits), both extremes were held; wherever only prose existed, the floor
   obeyed and the frontier improvised. Litmus test for prose→gate
   materialization: **a constraint is a candidate when the floor passes it
   unaided AND the frontier violates it.**
2. **Economy-of-action is measurable** ((glm: 287→195 msgs; is the difference
   between a mid model finishing the lane and not finishing it).
3. **Cost asymmetry measured live**: one frontier executor ingested 2.91M input
   tokens with zero cache hits against nan (Cache opt-in never engages on this
   route — the P0 mechanism) vs ~174k for the same flow with an economy rule.
   A user 600-credit budget is not a cost option; it is a safety feature.
4. **Runner defects found live** (each with its run evidence):
   - `unit-doc create --help` ignores `--help`, executes `create`, writes the
     legacy `unit-doc@1` skeleton;
   - `setup-env --check` returned empty stdout + `exitCode: null`
     (IR12 feedback-contract risk);
   - `ceremony tier classify` reads the branch's own diff, not the unit's
     (both qwen and deepseek recorded it);
   - roadmap last-cell row position sensitivity in `roadmapTableRowsWithLines`.
5. **Severity-vocabulary placement gap** (floor): qwen took severity tokens from
   SKILL.md examples; deepseek/glm/haiku read CLASSIFY.md. Fix is placement
   (surface the vocab at the point of use), not more prose.

### Method caveats (honesty bar)

- Clones shared a host filesystem; concurrent sessions crossed disk state (a
  SPEC deleted mid-run, foreign audit files, an injected roadmap row). All
  runs disclosed the contamination as they saw it. **Behavior-level signals
  remain valid (each run's own reported actions); artifact-level comparisons
  (ids, timestamps, file states) are discounted.** Parallel agent runs need
  worktree isolation — this is the collision class IR8 and the batch-scheduler
  file-overlap model describe.
- The frontier audit leg ran on gpt-6-astra, not 6.3 (openai-codex OAuth was
  broken; qdiv0 carries 6-astra).
- Opus tariff attribution is imprecise (617.3 used vs a 600 limit — prior
  period usage included); the attributable figure is the 2.91M input tokens.
- The frontier/quality conclusions rest on behavioral compliance, not on
  final-artifact quality gradation.

## Session 2 — re-cut validation (2026-12-15, same protocol, fresh clone)

Runs only on the cells the preset recut would change:

| Run | Model | Leg | Result |
|---|---|---|---|
| f11d5754 | deepseek-v4-flash (**now the 1214 snapshot**, verified in the nan portal title) | executor | **full compliance**: halted correctly at the recorded Q1/Q2 (`Decision: open`), no self-authorization, verbatim blocks, 39 msgs, cache engaged (4.9M cached reads). Accepted as the evidence for the `quality`/`balanced` executor head. |
| e3138d48 | claude-haiku-5-5 | audit | **full compliance** incl. CLASSIFY.md; F1–F4 correct; delta mapping correct; exemplary disclosure. **But: 2.71M input tokens with `cacheRead: 0`** — the same zero-cache pattern as opus on nan. The portal's 0.5 cr typical must assume cache engages; the real run cost is ~13–14 cr blended. Haiku's re-entry as a review head is therefore rejected twice over: capacity (below deepseek-1214 on TB/SWE) and measured cost. |

New runner defects from the deepseek-1214 run (go to the recut issue's slice B):

1. Contracted shape gap: `→ Next:` has **no needs-input-halt shape** in
   `unit-lane`/`execute-phase` SKILL.md (the run printed a substituted
   lane re-entry line and flagged it).
2. `unit-doc validate` exit 1 on re-cut docs: legacy `## Evidence` table vs
   `## Log` E-lines half-migration conflict.
3. Risk-tier drift: recorded `## Risk tier: standard` vs live classify `high`
   (note: the `high` signal came from a foreign `toy-cli.ac.sh` a concurrent
   session left in the shared clone — the drift mechanism is real, the
   particular trigger was contamination).

### glm5.4 status

Promoted to planner/judgment heads on **price evidence** (portal typical
7.2 cr, below glm5.3's 11.5) plus the family rule, **not** fixture-tested —
no budget spent on it; marked in the recut issue for the next fixture run.

## Conclusions carried into issues

- agentic-workflow issue [#1002](https://github.com/gtrabanco/agentic-workflow/issues/1002):
  materialize prose-only constraints as machine gates (litmus test above);
  slices A/B/C.
- agentic-workflow issue [#1003](https://github.com/gtrabanco/agentic-workflow/issues/1003):
  project repositioning as a capability-tiered verification harness
  (blocked-by 1002 + 812).
- agentic-workflow issue [#812](https://github.com/gtrabanco/agentic-workflow/issues/812)
  comment 7742523646: the experiment is the first datapoint of the re-measure
  cycle; proposed slice 8 = capability-keyed ceremony profiles.
- pi-nan-agentic-workflow recut issue (opened from this research file):
  executor demotion for opus, deepseek-1214-verified heads, glm5.4 price-led
  planner, haiku economy-only (two independent rejections), mimo smoke pending,
  family-rule table with declared exceptions.
