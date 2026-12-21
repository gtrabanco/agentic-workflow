# 2026-12-21-1071-determinism-citation-reanchor

```text
passive-record@1
id | `2026-12-21-1071-determinism-citation-reanchor` | the passive unit's stable id
tier | passive | the verdict as the classifier emitted it
paths | `README.md`, `docs/research/ATTRIBUTION.md`, `docs/ROADMAP.md`, `.agentic-workflow/journal/20261221T072328Z-fix-1071-determinism-citation-reanchor-narrative-01a2976f-3a69-77ac-be38-d56feaf6f640.md` | the readback's own scope
readback | Every changed path was read and classified: all are Markdown prose with no executable effect. README.md §References rewrote the arXiv:2505.06177 row to keep only the fuzz/validators-degrade-unmaintained reading, added determinism anchors for arXiv:2603.04417 and GroundEval arXiv:2606.22737 (the repo's own extension marked as ours), added Wataoka arXiv:2410.21819, Newcombe CACM 2015 (doi:10.1145/2699417), and Memon et al. ICSE-SEIP 2017 (doi:10.1109/ICSE-SEIP.2017.16; the issue's ICSE 2020 Google attribution was corrected to the verifiable paper). docs/research/ATTRIBUTION.md gained tla-ts and Promptfoo incorporated-project rows, both idea adapted with no bytes vendored, every tla-ts benchmark figure labelled author-self-reported. docs/ROADMAP.md row #1071 was settled through the roadmap fixrow writer with CAS to done · PR #1094. The journal fragment was written by journal write. No SKILL.md or code path changed; test-impact against origin/main answered empty (2 prose paths, 0 executable). | the structural readback: every changed file read and classified
gate | `bun scripts/local-gate.ts --jobs auto` · exit 0 | the deterministic gate that ran beside it
```

## External verify — 2026-12-21 (read-only)

```text
EXTERNAL VERIFY — base: 7bafdc8875706ae6c6937156efa40e31eba02dd6 · head: 7d3adf1a254c55a703cbf45f4985431daf618dae · 2026-12-21
Blockers: 0
Advisories: 1 — README.md:638 (GroundEval row): the single unverified-outside-arXiv citation in the re-anchored set — arXiv has no independent copy indexed at verify time; everything it asserts (deterministic, trace-observable judging usable as a regression gate) is however consistent with the abstract's GroundEval 0.000 vs judge 0.85 case study, so an abstract-level factual disagreement was not found; the finding names the check that was not possible, not a defect. New finding, not in any record. Not a gate surface.
Known: 0 — no prior EXTERNAL VERIFY receipt for this unit (full verdict, not delta); the standing 180s-vs-369s (or 89.5s corpus-delta) slow-suite rows are script artifacts, not findings
Sibling sweep: clean — for every removed-or-rewritten phrase (the 2505.06177 determinism wording; the unlabelled tla-ts figures), all 11 matches across README.md, docs/research/*, docs/features/36 SPEC, docs/features/55 SPEC/decisions, docs/LOGS.md, docs/ROADMAP.md assert history or the new truth, none asserts the old coupling; skills/ and template/ untouched
Completeness: S1 S2 S3 S4 resolved — AC1 (2505.06177 keeps only fuzz-degradation reading) and AC2 (determinism anchors 2603.04417 + GroundEval 2606.22737 added) verified against the live abstracts; AC2 AC3 rows (Newcombe CACM 2015, Memon ICSE-SEIP 2017 with the issue's ICSE-2020 drift corrected, Wataoka 2410.21819, tla-ts + Promptfoo idea-adapted no-bytes rows, author-self-reported labels) verified against Crossref, npm and the upstream repo; AC4 (no other file, no citation in any SKILL.md) verified by the diff scope and the sibling sweep; only AC2's GroundEval row carries the advisory above
Spot check: bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261220.1 test-impact --base origin/main → match (TEST IMPACT — empty · executable: 0 · reason "no executable path changed"; the receipt's "2 prose paths" parenthetical was the diff at readback time — 2 of the 6 prose paths — the property "empty · 0 executable" reproduces)
Verdict: VERIFIED
```

Declared command receipts: `bun scripts/local-gate.ts --jobs auto` → PASS, 21 steps, exit 0 (wall 369s vs the 180s wall budget on this host — across 287 measured suites the slowest were tests/corpus-delta-check.test.ts 89.5s and packages/agentic-workflow/test/doc.structure.test.ts 86.8s; the gate's own instruction names them, the record's allowlist owns slow suites, no re-report);
citation external checks: arXiv abstracts 2410.21819 / 2603.04417 / 2606.22737 fetched — titles/authors match the rows, 2603.04417's abstract confirms score instability explicitly including temperature 0, GroundEval's abstract confirms deterministic judge-free trajectory-scored evaluation, GPT-4 self-preference 0.52 confirmed in the paper's reported results (alphaxiv overview);
Crossref: DOI 10.1145/2699417 → "How Amazon web services uses formal methods" (CACM, Newcombe/Rath/Zhang), DOI 10.1109/ICSE-SEIP.2017.16 → "Taming Google-scale continuous testing" (2017);
npm: `tla` 0.0.23 and `promptfoo` 0.128.0 both live; tla-ts upstream README carries the 2.2×/2.4×/1.1–1.5× figures, marked author-self-reported in-tree (RESEARCH.md:49–50, ATTRIBUTION.md:138); roadmap settle cross-checked against forge reality (PR #1094 OPEN, base main).
</s>antml:function_results>
