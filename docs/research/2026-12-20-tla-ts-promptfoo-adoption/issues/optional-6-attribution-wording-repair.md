### Phase 0 — Re-explore `main` (mandatory before implementing)

Re-read README.md `## References` (the offending row is at README.md:625
today) and `docs/research/ATTRIBUTION.md` to confirm neither payloads 1 nor 5
has already re-anchored the sentence in a merged PR. If they did,
close-fixes-instead.

---

## What's broken

README `## References` cites arXiv:2505.06177 (Görz et al., FSE '26) as the
grounding for the *validator-determinism* rule ("a validator depending on
network, wall-clock time, randomness, or unordered concurrency re-fails a
frozen criterion with zero changes"). The paper is about **fuzz-harness
degradation over time**, not judge determinism — the network/wall-clock/
randomness phrasing is this repo's own synthesis, presented as if the paper
said it. Independently, any quote of tla-ts's conformance/speed figures
carries no author-self-reported label in the reference surface that would
quote them next.

## Detected in

Research session 2026-12-20
(`docs/research/2026-12-20-tla-ts-promptfoo-adoption/RESEARCH.md` §1.3,
citation-correction row) while cross-checking every cited paper on arXiv.

## Reproduction steps

1. `rg -n "2505.06177" README.md docs/research/ATTRIBUTION.md`
2. Compare the FSE '26 abstract (fuzz-harness degradation) with the claim
   the row attributes to it (validator determinism re-failing frozen
   criteria).

## Expected behaviour

Every citation's claim matches the cited work's actual content; determinism
claims anchor on the papers that studied exactly that (arXiv:2603.04417
"Same Input, Different Scores"; GroundEval arXiv:2606.22737); benchmark
figures sourced from a project's own README/repo carry a visible
author-self-reported label.

## Actual behaviour

The determinism claim hangs off a fuzz-degradation paper; the repo's
interpretation (validators degrade unmaintained) is legitimate but must be
kept as that paper's own reading, not merged into the determinism wording.

## Root cause (if known)

The row was written as a synthesis of several sources into one sentence;
the citation anchor drifted from the claim's true owner in the process.

## Surfaces

- README
- docs/research

## Acceptance criteria

1. The 2505.06177 row keeps only its correct reading (**fuzz/validators
   degrade unmaintained**) — the determinism/timing wording moves to new
   anchor rows: arXiv:2603.04417 and GroundEval arXiv:2606.22737.
2. New rows exist where this thread needs them: Newcombe et al. CACM 2015
   (doi:10.1145/2699417), Memon et al. ICSE 2020 (flaky tests at Google),
   Wataoka et al. arXiv:2410.21819 — each with its one-line justification,
   in the file's existing style.
3. `docs/research/ATTRIBUTION.md` gains the incorporated-projects rows
   (tla-ts, Promptfoo; `idea adapted`, no bytes vendored) with every
   self-reported figure labelled.
4. No other file is touched; no citation enters any `SKILL.md`.

## Rollback strategy (if known)

Single-commit wording revert; no code or data dependencies.

## Severity

low (cosmetic / docs)

## Depends on

Independent — may land before, with, or after payloads 1–5. If the owner
prefers, fold the same wording repair into payload 1 or payload 5's
ATTRIBUTION work instead (owner decision point 2 in the runbook).
