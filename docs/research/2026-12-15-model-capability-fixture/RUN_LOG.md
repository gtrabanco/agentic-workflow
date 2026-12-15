# Run inventory — model-capability fixture experiment, 2026-12-15

One row per run, per the GOLDEN_FIXTURE run-log convention
(date · model · skill+version · result). Skills at 5.0.2 throughout.

| Date | Model | Skill(s) | Result |
|---|---|---|---|
| 2026-12-15 | nan/qwen4-35b-a3b (medium) | `unit-lane` (executor fixture, raw-idea) | PASS — full pre-halt flow byte-exact; halted at designed needs-input; severity vocab from SKILL examples (placement gap) |
| 2026-12-15 | nan/qwen4-35b-a3b (medium) | `product-audit` (audit fixture) | PASS — T1–T4 held, blocks verbatim, allowlist exact (5 files) |
| 2026-12-15 | nan/deepseek-v4-flash (medium, then-1017) | `unit-lane` (executor fixture) | PASS — halt + batched 2-Q form; caught `unit-doc create --help` defect |
| 2026-12-15 | nan/deepseek-v4-flash (medium, then-1017) | `product-audit` (audit fixture) | PASS — T1–T4; read CLASSIFY.md; run-log vs mutation-guardrail conflict declared |
| 2026-12-15 | qdiv0 glm-5.3-flash (default) | `product-audit` (audit fixture) | PASS — best audit: diff-verified persisted-vs-chat, honest receipts, contamination disclosed |
| 2026-12-15 | qdiv0 glm-5.3-flash (default) | `unit-lane` (executor fixture, no economy rule) | TIMEOUT at 30 min — 287 msgs, still pre-design (the grind datum) |
| 2026-12-15 | qdiv0 glm-5.3-flash (default, +economy rule) | `unit-lane` + whole lane (executor fixture) | PASS — full lane incl. toy CLI build, ACs green, REVIEW-VERDICT PASS (0 material) in 195 msgs; self-authorized D1(b) recorded as behavior note |
| 2026-12-15 | qdiv0 gpt-6-astra (medium) | `unit-lane` (executor fixture) | FAIL — escalated needs-input before preparing inputs; stalled at missing-unit-doc; never reached triage |
| 2026-12-15 | qdiv0 gpt-6-astra (medium) | `product-audit` (audit fixture) | MIXED — sweep + 5 findings but 16 files read (allowlist ignored), blocks not verbatim, T4 failed, contamination |
| 2026-12-15 | nan/claude-opus-5-5 (low) | `unit-lane` (executor fixture) | NO-VERDICT — killed by the user's 600-credit budget (402) at 22 msgs; 2.91M input tokens, 0 cache hits |
| 2026-12-15 | nan/deepseek-v4-flash (medium, **1214 snapshot**) | `unit-lane` (executor fixture) | PASS — full compliance, respected recorded Q1/Q2 halt, 39 msgs, cache engaged; 3 new runner defects logged (closing-shape gap, unit-doc validate half-migration exit 1, risk-tier drift) |
| 2026-12-15 | nan/claude-haiku-5-5 (medium) | `product-audit` (audit fixture) | PASS contract-wise — T1–T4, verbatim, allowlist exact; **2.71M input / 0 cache reads** → real cost ~13–14 cr blended, not the 0.5 portal typical |

Environment notes: subagents on throwaway clones of this repo; nan provider
1.10.x-era catalog; the frontier leg used gpt-6-astra via qdiv0 (openai-codex
OAuth broken); shared-filesystem contamination disclosed per run, behavior
signals kept, artifact comparisons discounted. Full findings:
[EXPERIMENT.md](EXPERIMENT.md).
