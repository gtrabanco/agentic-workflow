---
"@gtrabanco/agentic-workflow": patch
---

docs(unit-docs-english-only-sweep): IR9 language sweep — residual Spanish prose in unit docs translated to English

No code, no skill, no gate change: a repository-wide pass over docs/features,
docs/fix and docs/pre-spec translating residual Spanish prose (owner verbatim
quotes, decision cells, progress and review-findings Spanish blocks) to English,
per IR9's English-only committed-artifacts rule. Every translated quote carries
a "(owner, translated from Spanish)" marker for provenance; retired Spanish
heading literals of the withdrawn bilingual docs are described in English.
docs/LOGS.md is intentionally untouched (owner decision). The forge-input
recognition phrases in `delivery-condition@1` stay: they are
`CONDITION_PATTERNS` machine literals, not prose.
