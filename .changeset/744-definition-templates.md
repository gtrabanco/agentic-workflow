---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
"init-workspace": minor
---

feat(template): the three definition templates the best instances wrote by hand (issue #744)

Every `n/a` answer a unit writes was being mined from the observation's prose
rather than offered by the templates it cuts from, so the three definition
heads that repeated themselves hand-drawn across instances now ship as template
sections — strictly additive, nothing superseded:

- `template/docs/features/ROADMAP.md` gains the **optional objectives/phases
  block**: an arc (an objective, its criterion of closure, the MVP marking) and
  one phase row per theme/scope, offered as template guidance; the flat feature
  table stays valid with the block empty, and the empty arc is the honest
  default — a recorded human-review obligation, never a validator's failure.
- Both exported SPEC templates (`docs/features/_TEMPLATE/SPEC.md`,
  `docs/fix/_TEMPLATE/SPEC.md`) gain `## Integration surfaces`: one row per
  surface/endpoint/data consumer the unit must deliver (linked / routed /
  enabled / imported / registered — the verbs vary per domain, none imposed),
  `n/a` first-class per row, a stated reason required when the table is empty,
  and the review pack already resolving every row.
- Both exported SPEC templates gain `## Non-functional requirements`: the
  quality ladder (a11y, security-by-default, error states, observability,
  i18n-and-copy, plus the platform-native equivalents a firmware- or
  device-class project names), seeded from the charter's
  `Standing requirements` slot **by reference** — never copied — every row
  `n/a`-able, degrading to one recorded `manual:` review obligation when the
  slot answers `slot absent` or `none`.

`init-workspace`'s `UPGRADE.md` step 2 names all three blocks as additive
offers for an install that predates them: an install whose own template already
carries one keeps it byte-stable, and a tailored template is repaired only from
`runner scaffold-contract check`'s `MISMATCH` rows, never re-shaped wholesale.
