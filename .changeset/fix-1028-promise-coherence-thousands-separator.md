---
"@gtrabanco/agentic-workflow": patch
---

fix(promise-coherence): accept thousands separators in budget-narration formulas

The formula extractor matched only bare-digit integer operands, so a manifest
narration that used the project's prose convention — `ceil(7,976 x 1.10) = 8,774`
— parsed as nothing: the entry's derived-value set never carried the declared
ceiling and `*EstimateMax` checks failed `formula-mismatch`. The one formula
grammar and the paired line-ceiling scan now accept `,`, `_`, `\u00a0` or space
group separators, strip them before the exact decimal ceiling, and keep the
wrong-arithmetic failure path named.

Closes #1028
