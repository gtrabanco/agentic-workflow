---
"@gtrabanco/agentic-workflow-schema": minor
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
---

feat(secret-scan): `secretsScan.canaries` — canary-prefix matching for the push-range scan

Custodian seeds unique fake canary values into agent runs; this key is the
scan's first alarm line for one that reached tracked content. A project declares
constant canary *prefixes* (never values) in the unified config:

```jsonc
{ "secretsScan": { "canaries": ["FAKE_GITHUB_TOKEN_"] } }
```

A tracked line carrying a declared prefix is the typed fail-closed
`secret-canary-match` finding — it names the rule and the file:line, never the
value — in both the push-range and whole-tree modes through the shipped module
and runner. The key is off by default (an empty list means no canary rule); a
broken list shape is a declared config/scanner refusal, and an entry that clears
the scan's payload floors (a full token-shaped value) is refused at both
boundaries so no canary value enters config or tree. The closed `RULES` table
and the journal redactor's kind set keep their parity; `init-workspace` offers
the key only when the project declares canary use, and the hooks README states
that canary matching is exact-prefix on declared shapes, not semantic secret
detection.
