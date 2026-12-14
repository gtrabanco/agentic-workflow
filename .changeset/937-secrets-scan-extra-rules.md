---
"@gtrabanco/agentic-workflow-schema": minor
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
---

feat(config): `secretsScan.extraRules` — the secret scan's own extension point

A project that needs a shape the shipped scan does not carry (an internal token
prefix, a house-format key) declares it in the unified config instead of forking
the scanner:

```jsonc
{ "secretsScan": { "extraRules": [
  { "name": "acme-token", "pattern": "\\bacme_[A-Za-z0-9]{24}\\b", "description": "Acme's service token" }
] } }
```

The scanner reads the project config directly (a scaffolded project installs the
hooks alone and has no crate to import), matches the declared shapes beside its
closed provider table, and prints the project's own rule name in the finding. The
`RULES` table keeps its ownership: a declared name that shadows a shipped rule is
refused by name, and the journal redactor's kind-set parity is untouched because
the key adds no kind. `pattern` is compiled at validation time, so a bad
expression is a config refusal rather than a push-time surprise.
