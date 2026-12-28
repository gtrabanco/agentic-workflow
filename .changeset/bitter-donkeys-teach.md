---
"@gtrabanco/agentic-workflow": patch
---

docs(1152): the docs site teaches the runnable launcher, fitting diagrams and a real Spanish locale

The pages at agwo.party taught the symbolic `runner <service>` form — the
in-pi tool mapping no shell can run — as literal commands, four `flowchart LR`
fences measured 1067–1820px wide and scaled to unreadable label size in the
content column, and the declared `es` locale served English fallback
everywhere. The pages now pin the CLI per docs version (`@latest` on stable,
`@canary` on canary, evidenced against the live dist-tags; `version-parity-gate`
quoted with its real refusal on the stable tree), the four wide fences fold to
`flowchart TD`, seven committed `es/` pages serve the Spanish reader's first
journey, and a new `site-doctor` check (`runner-commands`, red-first suite
cases) refuses any future page that re-teaches the symbolic form.
