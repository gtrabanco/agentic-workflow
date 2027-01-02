---
"@gtrabanco/pi-agentic-workflow": patch
---

fix(skills): quote the unslop-ui frontmatter scalars so the YAML parses (issue #1207)

`skills/unslop-ui/SKILL.md`'s `description` and `vendored.scope` lines carried an
unquoted `: `, so the frontmatter failed YAML parsing and
`packages/pi-agentic-workflow/test/argument-hint-frontmatter.test.ts` was red on
`main`. Both scalars are quoted with their text byte-identical.
