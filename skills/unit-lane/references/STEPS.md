# Triaged Step Catalog

The 9 closed steps. Each step is defined by its reference file in
`references/<step>.md`.

| Step | Applies when | Skipped when | Requires gate |
|---|---|---|---|
| research | unit_type == feature, scope != trivial | unit_type in [docs, chore] or scope == trivial | No |
| design | unit_type == feature, scope != trivial | unit_type in [docs, chore] or scope == trivial | No |
| plan | unit_type in [feature, fix], scope != trivial | unit_type in [docs, chore] or scope == trivial | No |
| implement | unit_type in [feature, fix, chore] | unit_type == docs | No |
| tests | unit_type in [feature, fix], scope != trivial, tests != n/a | unit_type == docs or scope == trivial or tests == n/a | No |
| evidence | always (never skipped) | Never | Yes |
| review | unit_type in [feature, fix], scope != trivial | unit_type == docs or scope == trivial | Yes |
| docs | unit_type == docs or (feature/fix and scope != trivial) | unit_type == chore or scope == trivial | No |
| release | unit_type == feature, scope in [medium, large, xlarge] | unit_type != feature or scope in [trivial, small, xs] | Yes |

**Execution order:** research → design → plan → implement → tests → evidence →
review → docs → release. The catalog returns a filtered, ordered subset.

**The `review` step's session topology** is not this table's question and is not
restated here: the review's session count follows the unit's recorded risk tier,
and the one owner of what each mode means is `review-topology@1` in
[`skills/review-change/SKILL.md`](../../review-change/SKILL.md) §Session topology
(per-tier values: the catalog's `reviewTopology`; reader: `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") ceremony
review topology <unit>`). A `standard`
tier fuses the finder axes into one session; `high` keeps one per pass; the
`--adversarial N` route is isolated at every tier.

**When a step is skippable:** a step is skipped when its `skipped_when` rule is
true per the catalog. A skipped step is recorded in the Evidence section as
`n/a: <reason>`, not omitted entirely.

**When the project declares a ceremony profile** (`ceremony-profile@1`, owned
by the guide's `## Project charter`): the triage block itself
applies it — a step whose piece the profile discards arrives in `Skipped`
carrying the receipt (`<step>: ceremony-profile@1: <piece> discarded by project
charter`). The receipt is a valid, recorded route: record it in Evidence as
`n/a — <the receipt verbatim>`, never re-emit the step as a hand-off and never
treat its absence as an error. A minimal adopter (prose-only, one-shot) pays
its chosen slice and nothing else; a full-ceremony adopter's block changes
nothing.

**When the change is `size_tier: small` and the charter pays `compressed-lane`:**
the lane runs the compressed one-doc modulation of the `standard` ceremony —
investigate, design and plan fold into one short unit doc (`## Objective`,
`## Acceptance criteria`, `## Tasks`), then implement + log, **one fused review
run on a model distinct from the implementer's** ([`ORCHESTRATE.md`](ORCHESTRATE.md)'s
model-distinctness floor), and **no `audit-pr` session**. The modulation never lowers a `high`
risk-tier signal and never replaces the expanders: a compressed lane that
outgrows `small` re-routes to the full ceremony by the existing fail-closed
rule (the diff-size guard, path-protection and scope guards). Owner:
`skills/execute-phase/references/risk-tiers.md`'s per-tier table — cited, never
restated here (IR11).

## The provenance stamp's `created_by`

`created_by` (*who thought the unit*) is the one stamp field the
lane itself writes: at the doc's **first** provenance write — creation —
replace the template's placeholder line with the host's own values, omitting
any field the host did not report. Later writes are a re-cut only, and a
re-cut preserves a carried value, so a placeholder left unreplaced at creation
is never repaired afterwards. The field set's shape and its malformed-value
refusals are owned by `@gtrabanco/agentic-workflow-schema`'s `doc-provenance@1`
contract — cited, never restated here (IR11).