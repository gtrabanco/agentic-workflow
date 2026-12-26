---
unit: fix/1023-product-proj-purge
date: 2026-12-25
source: forge issue #1023
tier: standard
---

# Pre-spec — fix/1023-product-proj-purge

## Checklist

- [x] The request has a concrete, verifiable objective: purge project-internal
  references from distributable product prose (skills/, prompts/) and settle the
  no-user-facing changeset policy into its owner docs.
- [x] The distributable set is enumerable deterministically: skills/** minus
  `metadata.internal: true` (7 internal: author-issues, aw-apply, aw-review,
  performance-patterns, pi-host-delta, skill-lint, typescript-patterns → 33
  distributable), cross-checked against the staged pi bundle
  `packages/pi-agentic-workflow/skills/`, plus `packages/pi-agentic-workflow/prompts/`.
- [x] The issue's verified findings (F1) re-verified clean 2026-12-25:
  no `docs/research/` citation remains in the four fixed skills.
- [x] Owner decisions 2026-12-16 already on record via memory obs 3133
  (`product-project-separation-leaks`): the three-worlds rule, the internal-skill
  exception, the scaffold-contract exception, the changeset body convention
  ("no user-facing surface changed").
- [x] Candidate classes N1–N4 measured 2026-12-25 (rg counts, see unit SPEC
  Impact) from the issue's §Plan-1 patterns.
- [x] The standing criterion (issue plan step 4) routes through
  `docs/fix/717-audit-single-repo-leaks/census.md`'s declared-convention grammar,
  not a parallel vocabulary.

## Triple-world classification (measured 2026-12-25, candidate set)

| id | Where (file:line measured) | What | Provisional class (issue §Plan-2 vocabulary, from #717) |
|---|---|---|---|
| F1-r | unit-lane/references/RESEARCH.md · ELICITATION.md · init-workspace/references/ENGINEERING_INTERVIEW.md · MATERIALIZATION.md | the 2026-12-16 fixes | owner-ok, already fixed — residuals re-verified absent |
| N1 | init-workspace/references/PERMISSIONS.md:105 | relative href `../../../docs/workflow/CONFIG.md` resolving only in this checkout | candidate defect (matters only if the scaffold copies CONFIG.md to the target; the href needs a target-resolvable form or an npm-package citation) |
| N2 | unit-lane/references/DESIGN.md:444 | `bun -e '…import("./packages/agentic-workflow/src/runner/unit-doc-phases.mjs")…'` instruction importing monorepo src | candidate defect — runner `unit-doc` exposes the digest path already? (verify at design) |
| N3 | ~40 dist-skill lines citing `packages/[a-z-]+/(src|test|bin|README)` | monorepo tree paths cited as owner/mechanism homes | split per row: npm-published package names are legitimately citable; monorepo *tree paths* are project-only |
| N4 | 386 `#N` citations across 30 dist skills | this repo's issue numbers cited as decision provenance | split per row: the decision text lives in its owner doc (IR11); the number is provenance that resolves only here |
| P1 | pi package prompts/aw-apply.md, aw-review.md | repo-internal two-skill projection; references to `docs/fix/_TEMPLATE/SPEC.md`, `runner journal` targets are scaffold contracts | candidate declared-convention (target-tree paths the prompts are allowed to name) |

## Open question

**O1 (one, batched to the owner interview with the N1–N4 per-row decisions):**
The issue's "fix confirmed" step says *move project docs to project docs and keep
user content in the product*, and its standing-criterion step says
*materialize the leak pattern machine-checked forward*. The machine check can be
(A) extend `single-repo-leaks` to also probe distributable prose, (B) a new
declarative corpus block in the #717 census shape consumed by an existing
repo-graphical sweep (restatement-sweep / docs-language class), or (C) skill-lint
— but skill-lint is `metadata.internal: true`, so an internal skill cannot be the
distributable product's enforcement route for consumers. Which route does the
owner want?
