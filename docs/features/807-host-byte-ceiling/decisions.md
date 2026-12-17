# decisions.md — unit 807-host-byte-ceiling

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
none — the issue's four scope items name the design; the two implementation choices below are recorded as dated decisions with their evidence, and the repo guide's split point is declared and machine-checked rather than guessed
```

## Decisions

```text
D1 | 2026-12-16 | decision | — | repository (docs/workflow/LOADING.md owns the loading ladder and window facts; issue #807 evidence names it as the candidate) | docs/workflow/LOADING.md + host-byte-ceilings@1 record the 32,768 B ceiling with provenance; the crate's guide-bytes module owns the enforced constant and its suite pins the doc and code agreement | a new doc under docs/research or a config key (no consumer would read either) | unit-only
D2 | 2026-12-16 | decision | — | repository (template/AGENTS.md is 45,223 B and issue #807 S3 says the guide becomes a map) | move the full `## Workflow conventions` body into template/docs/workflow/WORKFLOW_CONVENTIONS.md and keep a short pointer section plus the normative tool-choice sentence; add template/docs/workflow/LOADING.md (the ladder + ceiling fact) and link both from the documentation map with when-to-read lines | splitting every section into separate files (more hops than the measured budget needs; the single conventions body alone brings the guide under the ceiling) | unit-only
D3 | 2026-12-16 | decision | — | repository (the repo guide is 75,974 B; its prose core plus the machine region cannot fit 32,768 B without breaking the guide/charter consumers, and S2 allows a declared split point) | declare `<!-- host-byte-split -->` after Verification: the transfer-relevant core ahead of the marker stays ≤ 32,768 B (Project charter and the on-disk tail move below it; the marker says the tail is read on demand), and `runner guide-bytes` machine-checks the prefix | moving the machine regions out of the guide (LOADING.md records that split was evaluated and rejected: gates read it and three blocks are normative); shrinking the whole guide below the ceiling (out of this unit's scope) | unit-only
D4 | 2026-12-16 | decision | — | repository (issue #807 scope item 4 says init-workspace upgrade + wizard warns) | both init-workspace routes run `runner guide-bytes --root <dir> --json`: the bootstrap write measures and repairs a fresh guide, the upgrade route warns and offers the referenced-doc/split repair as an additive proposal without clobbering owner content; SKILL.md carries the shared guardrail | writing into a target guide automatically (violates upgrade's additive-only, never-clobber rule) | unit-only
D5 | 2026-12-16 | decision | — | repository (`runner test-budget --base main` measured 84.75% added test/production LOC against the 20% ladder ceiling; E11) | the suite is justified as-is: the new CLI command has six distinct fail-closed branches (ok, over, split-prefix ok/over, missing-guide refusal, duplicate-marker refusal/unknown-arg usage) plus the live-tree and doc-agreement pins; every case covers a requested rule and no assertion is padding; shrinking it would drop a named failure path, so the finding is reported rather than gamed | deleting refusal cases or narrowing the suite to lower the ratio | unit-only
D6 | 2026-12-16 | decision | — | repository (`runner diff-guard --base main --unit 807` measured 1,668 lines / 27 files against 400/8; E12) | the range exceeds the slice ceiling because the template guide's 225-line conventions body moves (delete + add) and the owner docs/manifest/coverage ledger/roadmap projection move with the feature; the feature is one coherent unit and the alternative (stacked PRs) is forbidden by the repo's one-PR-per-unit rule; nothing was shrunk to fit | splitting into stacked PRs (forbidden) or omitting docs/tests (forbidden) | unit-only
```

## Assumptions

| id | date | assumption | correctable |
|---|---|---|---|
| A1 | 2026-12-16 | the host ceiling enforced is the single measured 32,768 B cut (Codex 0.167.0, 2026-11-08); a second host ceiling enters the block and constant together when measured | yes — data/constant edit, not a contract change |
| A2 | 2026-12-16 | the repo guide's transfer-relevant core is the contiguous prefix ahead of the `host-byte-split` marker; the Project charter and the reference/machine tail below the marker are read on demand by path | yes — the owner can pick a different split in a later re-cut |
