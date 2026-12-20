### Phase 0 — Re-explore `main` (mandatory before implementing)

Re-read `skills/triage-issue/SKILL.md` + its `references/`, `skills/unit-lane/SKILL.md`,
and the schema's `TRIAGE_VERDICTS`/`FINDINGS_TABLE_SEVERITIES` exports before
any fixture is written. If the verdict vocabularies or the `→ Next:` fence
grammar drifted from the committed ground truth, re-scope this issue first.
Nothing here edits a skill — the suites are read-only fixtures.

---

## Goal

The first two pilot eval suites on the harness (payload 1): scripted
`triage-issue` and `unit-lane` runs asserted mechanically against the skills'
published exit contracts — triage verdict/severity vocabularies, the routed
dependency postures, and `unit-lane`'s `→ Next:` reactor grammar.

## Business value

The capability fixture (`docs/research/2026-12-15-model-capability-fixture`)
proved floor models execute the executor path byte-exact **and** exposed a
severity-vocabulary placement gap — exactly the ambiguity class this suite
catches on every future `SKILL.md` push, before it reaches a target repo. The
harness shape is the proven Nov-28 / Dec-16 protocol, no new methodology.

## In scope

- Fixture corpus under `tests/evals/fixtures/triage-lane/`: one
  intentionally-ambiguous SKILL form as the committed-red control, plus
  contract-clean variants (the expected red is committed red-first).
- `triage-issue` scripted runs → strict-JSON; asserts validate every
  severity against `FINDINGS_TABLE_SEVERITIES`, every verdict against
  `TRIAGE_VERDICTS`, criterion provenance against
  `TRIAGE_CRITERIA_PROVENANCE`.
- `unit-lane` runs → every `→ Next:` fence target resolves to a routed skill
  id in the shipped set; unknown routes red (the fence grammar asserted
  mechanically, mirroring the run-root-suite check).
- Both arms of the model matrix per payload 1 (gate = qwen3.6; control =
  glm5.3-flash / deepseek-v4-flash on red runs); per-run CSV rows (provider,
  tokens, wall-time, credits) in `tests/evals/results/`.

## Out of scope

- Editing any `SKILL.md` (fixtures are read-only); product/template surfaces;
  new schema vocabulary; any LLM-judged layer.

## Surfaces

- tests
- docs/research (results summary; cross-ref with payload 1's CSVs)

## Acceptance criteria

1. Fixture corpus in `tests/evals/fixtures/triage-lane/` with the
   intentionally-ambiguous control + ≥2 clean variants; the first run's
   expected red is committed red-first (IR4).
2. `triage-issue` scripted output is strict-JSON; every `severity` ∈
   `FINDINGS_TABLE_SEVERITIES`, every verdict ∈ `TRIAGE_VERDICTS`,
   provenance ∈ `TRIAGE_CRITERIA_PROVENANCE` — anything else red.
3. Every `→ Next:` fence in `unit-lane` answers resolves to a shipped skill
   route; unknown/garbled targets red.
4. Gate-model run reproduces the committed red on the ambiguity fixture
   (both arms red) and stays green on the clean variants; per-run rows logged
   (provider, tokens, time, credits).
5. A qwen-only-red scenario (de-anchored sentence injected into
   `unit-lane`'s SKILL text) proves the control layers' discrimination;
   recorded as a case row in the unit doc's Log.
6. Rerun stability per payload 1's AC 4 (temperature 0, fixed seed, repeat
   2 — harness QA only; surface re-review stays owned by `review-due`).

## Dependencies

| relation | issue | why |
|---|---|---|
| blocked-by | #1066 (skill-eval harness) | Needs the assert module, provider matrix and trigger wiring; nothing here can run before the harness lands. |

*Native `blocked-by`: the harness issue (added at creation).*

## Open questions / risks

- Fixture ground truth must cite git-recorded history (same discipline as the
  recall eval's `corpus.json`), never prompt-author taste — reviewer at
  triage verifies the citations.

## Pre-submission checks

- [x] I checked the ROADMAP — this is not already planned under a different number.
- [x] I read AGENTS.md and the relevant docs for this area.
