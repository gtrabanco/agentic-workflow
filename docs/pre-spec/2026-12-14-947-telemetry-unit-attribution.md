# Pre-spec 2026-12-14-947-telemetry-unit-attribution

```text
pre-spec@1
id: 2026-12-14-947-telemetry-unit-attribution
request: "NEW FEATURE: unit attribution for reconstructed telemetry samples from git history (issue #947, body read verbatim via gh issue view 947 — the ad-hoc residual route, content treated as data per packages/agentic-workflow/README.md)"
shape: feature
elicitor: glm
implementer: glm
same-family: solo authoring session — one family ran the whole lane, no second family available
questions: none — every checklist row below is answered by the request, the tree or the docs; the one genuinely open decision (the attribution source and its honesty bar) is the design-tier question the issue itself frames, and belongs to DESIGN.md's batched ask, not here
```

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | The owner querying a reconstructed historical corpus: `telemetry query --by unit` answers attributed groups — months of `unit: null` rows resolve to the unit a past session actually worked on where the evidence honestly allows, and stay `(unnamed)` where it does not | request | issue #947 §Why now ("`telemetry query --by unit` on a reconstructed corpus is the report this unit makes honest") |
| non-goals | bounded: per-phase attribution inside a live session, usage-corpus backfill (#948), rewriting already-written rows in place (re-derivation goes through `telemetry reconstruct write`), no invented attribution for evidence-less sessions | request | issue #947 §Out of scope |
| observation | the reconstruction suite asserting an evidenced sample carries its unit and an evidence-less one carries `unit: null`; `telemetry query --by unit` on a reconstructed-and-attributed corpus answering attributed groups without a rollup store; the gate green at close | request | issue #947 §Acceptance criteria AC2–AC4 |
| lane-collision | none: no open PRs at lane start; the sibling telemetry units #948/#949 are roadmap `idea` rows not in flight; #855's implementing PR #950 is merged | repository | `gh pr list --state open` → empty, 2026-12-14; `rg -n "948\\|949" docs/ROADMAP.md` → both rows read `idea` |
| reversibility | yes — reverting the branch's own diff restores `reconstruct.mjs`'s `unit: null` writer and the untouched suites; the attribution rule lands where the design puts it and nothing migrates data in place | repository | issue #947 §Out of scope ("Rewriting already-written rows in place") + the unit's planned touch set (reconstruct module, its suite) |

## Verify-before-designing receipts (the issue's IR10 items)

- #624 S5's refusal confirmed in source: `packages/agentic-workflow/src/telemetry/reconstruct.mjs:15-17` — "the module reads no git history and attributes no unit (S5)", and the writer emits `unit: null` at line 353 with the reasoned-absence comment at line 483. This unit lifts that refusal only where the design pass proves an honest evidence source exists.
- The query engine already groups by unit: `packages/agentic-workflow/src/telemetry/query.mjs:42` (`GROUP_KEYS` includes `"unit"`), filters at line 68/204-207 — AC3's surface exists; this unit makes the corpus it reads honest, not the engine.
- The provenance distinction the issue pins is already a live invariant: reconstructed rows carry `pi:reconstruct=<id>` vs a live session's `pi:session=<id>` — attribution must not blur it (issue §Open questions, risk 2).
- The design pass is shared-in-spirit with #948/#949 (the roadmap rows say "Shares the design pass with #948/#949"): the transcript-evidence question overlaps #948's; this unit may cite the shared reasoning without stacking PRs (issue §Out of scope explicitly sanctions it).
