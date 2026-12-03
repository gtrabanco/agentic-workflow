# Pre-spec — 2026-12-03-746-materialization-gap-sensor

The pre-spec for the `unit-lane --from-issue 746` invocation: the checklist
answers what the issue, the roadmap row and the tree already say, and nothing
survives to become a question. Owner, bank and grammar:
`skills/unit-lane/references/ELICITATION.md`.

```text
pre-spec@1
id: 2026-12-03-746-materialization-gap-sensor
request: "NEW FEATURE: materialization-gap sensor in product-audit + design-step skill emission — routine→skill and convention→carrier candidates, routed by the finding machinery"
shape: feature
elicitor: nan
implementer: nan
same-family: the owner's single NaN account routes every session (`PI_PROVIDER=nan`, `PI_MODEL=glm5.3-flash`); the issue is fully specified (goal, verified context, in/out scope, non-negotiables, acceptance criteria, dependencies), so no open question survived and no cross-model gap could hide inside one
questions: none — the issue names the deliverable shapes (the two signal cameras + the emission rule), the corpus (journal-corpus@1 + session metrics + project docs), the admission rule (exact-or-skip, two independent evidence pointers), the routing (finding-route@1 → forge-backed issue or docs folder + ROADMAP row), the in-scope surfaces, the out-of-scope list and four acceptance criteria; the soft-order cross-reads (#744 landed PR #768, #745 landed PR #775) are both closed, so no design decision is pending
```

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | the owner runs product-audit on a target project; the materialization-gap dimension produces candidate rows per evidence class (repeated procedure → target-authored skill; unmaterialized written statement → deterministify carrier; competing pattern → confirmed current way) each with two evidence pointers, routed by the finding machinery; and a lane design step that exposes an integration contract writes it as a target-authored skill draft instead of prose promise, with `review-implementation` classifying the miss | request | issue §Goal + §In scope + AC1–AC3 (forge-read, guarded, 2026-12-03) |
| non-goals | no new shipped skill anywhere in `skills/` (no alias, no mode-with-a-skill, no `npx skills` surface growth); the sensor never executes a conversion (no rule-writing, no baseline computation, no dependency installs — the plain lane materializes after triage); `AGENTS.md`'s own `inviolable-rules` promotion path untouched; no decision-substrate or model call inside the routing (candidates are classified sensor-side with corpus evidence; only the risk/route reading stays judgment) | request | issue §Out of scope + §Non-negotiables (forge-read) |
| observation | AC1 (≥3 evidence classes or `none — <why>` per class, both pointers or skipped with reason) is observable on a real target run; AC2 verified in the audit dry-run (both routing paths); AC3 (no integration-promise prose; the miss classified); AC4 (`count:user-facing` + every `rendered-facts` counter unchanged; budgets green under both runtimes) is observable by the drift gate and the budget sweep | request | issue §Acceptance criteria (forge-read) |
| lane-collision | no collision — #744 (`definition-templates`, done · PR #768) and #745 (`lane-scope-guards`, done · PR #775) landed the same template/DESIGN.md family already; the open units that touch neighbours (743 charter slots — charter + interview + the lane's headlight prose, already landed `58ff9dd3d`; 752 pi-delta — pi packages; 703/705 doctor rows — doctor surfaces; 747 unit-doc provenance — unit-doc frontmatter + schema; 748 progressive loading) name no file in this unit's surface set; #746's row is the only one owning `product-audit/**` materialization work | repository | `docs/ROADMAP.md:218` (row 746, issue-only — no unit folder existed before this invocation); `docs/ROADMAP.md:228-230` (744/745 done); `docs/ROADMAP.md:227` (743 in-progress — lane prose already landed; remaining work is charter + interview surfaces); `ls docs/features` (no open 74x/75x folder names product-audit or review-implementation) |
| reversibility | reversible — reverting the branch's diff removes the dimension block, the emission-rule prose, the classification note and any vocabulary + normative row in the same change; no sensor consumes the new tokens before that, so nothing downstream holds a byte of them | repository | issue §Surfaces (the five surface roots) · branch diff adds only prose + schema mirrors + unit docs |
