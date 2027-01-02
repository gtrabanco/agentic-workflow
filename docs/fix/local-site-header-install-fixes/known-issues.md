# Known issues — local-site-header-install-fixes

| id | observation | affects |
|---|---|---|
| K1 | `skills/unslop-ui/SKILL.md:4` frontmatter does not parse (unquoted `: ` in the description) — `packages/pi-agentic-workflow/test/argument-hint-frontmatter.test.ts` is red on main; issue #1207 filed, PR #1212 open from `fix/1207-unslop-ui-frontmatter` | does-not-affect — this unit touches no skill surface; the red suite is pre-existing at base (54e43a6bb) and is #1212's closed surface |
