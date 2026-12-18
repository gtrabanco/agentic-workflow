# Review campaign — 2026-12-16 (issue #812 P5: slices 7 + 8)

The fold's shared measurement campaign: two questions, one dataset, the
reusable instrument from
[`2026-11-28-review-on-slices-ab/`](2026-11-28-review-on-slices-ab/). The
numbers live in
[`results/campaign-2026-12-16.csv`](2026-11-28-review-on-slices-ab/results/campaign-2026-12-16.csv);
the runner is
[`harness/campaign.mjs`](2026-11-28-review-on-slices-ab/harness/campaign.mjs)
with its grid in `harness/campaign.json`; the decision rows are D9–D11 in the
unit folder's `decisions.md`.

## What was run

Both grids score against the **committed ground truth** (`gt.json` — the two
real cycle-1 defect ledgers, `U1` = 8 review-countable ids, `U2` = 9), by the
same file-match semantics `score.mjs` owns. Every arm reads byte-identical
material (`harness/ctx-campaign/<unit>/*.txt`, rendered by
`campaign.mjs contexts`) and differs only in **reader shape** — which is what
these two slices ask about. 32 calls in all, 2026-12-16, `nan` chat
completions API (`NAN_API_KEY`), temperature 0, fixed seeds, `max_tokens`
12000, `enable_thinking:false` (same protocol as the November run).

### S7 (#836) — delegate-vs-solo, the four prose-reading axes

- **delegate arm** (`mono-delegate`): a cheap unlimited model (`qwen3.6`,
  `gemma4`, `qwen4-35b-a3b`) on the same context with an **axis-restricted
  prompt** — the four prose-reading axes (review-seo, review-a11y,
  review-brand, review-design) only, returning the strict-JSON finding array.
- **solo arm** (`mono-solo`): the **strong** reviewer (`glm5.3-flash`,
  `deepseek-v4-flash`) on the full context — the review-change shape as
  shipped (the 2026-11-28 mono arm).
- **decision rule (stated up front, S7's own words):** adopt only if the
  quality delta stays inside the harness's scoring tolerance at the claimed
  cost drop; non-adoption is a valid outcome recorded with the numbers.
  Tolerance = the harness's measured pass-to-pass spread: **±1 GT id**
  (`VERIFICATION.md`).

### S8 (#839) — adversarial-parallel, N=1 vs N=2 unioned

- **N=1** (`parallel-n1`): one reviewer call per (unit, model).
- **N=2** (`parallel-n2`, scored as `parallel-n2-union`): two independent
  reviewer calls (runs 1 + 2) whose findings are **unioned** — the parallel
  form 2612.02313 says should win under an equal budget.
- **decision rule (S8's measure-first clause):** the ladder flips only if the
  measurement confirms the parallel form's quality lift; otherwise the default
  stays opt-in and the ladder stays "surfaced as a report line only."

## Results — recall of the ground truth (matched GT ids, per arm)

### S7 — delegate-vs-solo (best of 2 runs per model)

| unit | delegate best (cheap, 4 prose axes) | solo best (strong, full) | delta | delegate tokens | solo tokens |
|---|---|---|---|---|---|
| U1 | **2 / 8** (gemma4 F3+F5, qwen3.6 F3+F5) | **7 / 8** | −5 | 18k–21k | 34k–37k |
| U2 | **0 / 9** | **7 / 9** | −7 | 87k–99k | 174k–177k |

The delegate arm parsed JSON and reported findings (0–25 per call) but
**matched almost none of the answer key** — on U2, zero ids at any delegate
model. `qwen4-35b-a3b` returned `[]` on every call (it declined to report).

### S8 — parallel-vs-solo (best of the runs)

| unit | model | N=1 matched | N=2 union matched | N=1 tokens | N=2-union tokens |
|---|---|---|---|---|---|
| U1 | glm5.3-flash | 8 | 8 | 35,712 | 72,840 |
| U1 | deepseek-v4-flash | 7 | 7 | 34,657 | 68,610 |
| U2 | deepseek-v4-flash | 7 | 7 | 175,959 | 353,270 |
| U2 | glm5.3-flash | 6 | 6 (one of the two reviewers errored) | 176,006 | 351,419 |

**N=2 union matched no more GT ids than N=1 in every cell, at ~2× the tokens.**

## Decision outcomes

- **D10 — S7 non-adoption recorded.** The quality delta (−5 to −7 GT ids) is
  far outside the ±1-id tolerance; the four prose-reading axes are **not**
  delegated to the cheap models. The cost drop exists (delegate contexts are
  roughly 2× cheaper and the cheap models are unbilled) but not at the
  claimed quality. No adoption surface is touched.
- **D11 — S8 flip is NOT measured in.** N=2 unioned produced **no recall
  lift** over N=1 on either unit; 2612.02313's parallel lift is refuted on
  this instrument at this scale. The adversarial default **stays opt-in —
  Default OFF**; the ladder prose carries the measurement citation and
  the honest result, and nothing auto-runs.

The two `ATTRIBUTION` rows land in
[`docs/workflow/TIER_COST.md`](../workflow/TIER_COST.md) §Attribution
(measured 2026-12-16, citing this CSV).

## Honest limits (for the successor)

- **No prose-reading GT ids.** `gt.json`'s 19 ids are code/perf/security/
  spec-drift/usage-docs/workflow axes — **none** on the four prose-reading
  axes. A delegate restricted to prose axes therefore *cannot* match them; the
  S7 delta is partly a property of the GT's axis mix, not only the delegate's
  quality. A cleaner S7 GT would be a unit whose ledger carries a
  prose-reading-axis defect; none exists in the committed corpus yet (the
  same hole slice 4's recall corpus has to fill). Recorded, not hidden.
- **`qwen4-35b-a3b` declined entirely** (empty arrays on every call): this is
  a real property of that model at this prompt, recorded rather than spun.
- **Parse failures:** 4 of 32 calls failed to parse (prose instead of JSON) —
  the delegate prompt was fixed mid-run to carry the strict JSON contract
  (first render omitted it; the fix is in `campaign.mjs` `AXIS_PROMPT`).
- **`glm5.3-flash` r2 on U2 errored** (returned prose), leaving the N=2 union
  on U2-`glm5.3-flash` with only r1's findings; the U2-`deepseek` N=2 union is
  the clean comparison, and it also shows no lift.
- **The `parallel-n2` union over U1** matched 8 (glm) — equal to N=1's 8, not
  better, at 2× tokens.

## How to reproduce

```bash
cd docs/research/2026-11-28-review-on-slices-ab/harness
bun campaign.mjs contexts "$REPO_ROOT"   # renders ctx-campaign/<U1|U2>/<job>.txt
bun campaign.mjs run                     # calls out-campaign/campaign__*.json (32 calls)
bun campaign.mjs score                   # prints the table, writes results/campaign-2026-12-16.csv
```

`campaign.mjs` reads `campaign.json` (units, grids, models, runs) and reuses
`config.json` + `gt.json` from the same folder; the November scripts and their
`out/` records are untouched.
