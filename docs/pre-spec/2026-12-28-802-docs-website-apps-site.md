# pre-spec — 802-docs-website-apps-site

```text
pre-spec@1
id: 2026-12-28-802-docs-website-apps-site
request: "Docs website (apps/site): the web packaging milestone — landing, versioned docs and the initial docs pass"
shape: feature
elicitor: glm
implementer: glm
same-family: one session, one model family available in this environment — the lane runs elicitation and execution with the same family; cross-family review is owed at the review step per the lane's composition rule
questions: none — the issue body carries scope (goal, business value, In scope, Out of scope, CLAUSE, Surfaces, ACs), the owner's decision registries (rounds 2–3: stack, theme, palette, search, versioned-docs grammar, landing, analytics, editUrl, logo, locale→en+es i18n, domain) and the promote triage verdict are on the forge; every applicable bank row is answered by the request or the tree
```

## Checklist (pre-spec-row@1 — one row per applicable bank row)

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | Two actors: a technical user installing `@gtrabanco/pi-agentic-workflow` into Pi reads install/first-run/first-unit guides at `agwo.party` and follows them in his host; a non-technical user coming from Claude/ChatGPT lands, runs the install wizard, and honestly checks "should I use this" on the fit page; both observe it working by loading agwo.party and finding their journey's answer in one or two clicks — with the deploy itself observable via the Cloudflare build's public URL, so every criterion carries an observation | request (issue §Goal, §Business value) | issue 785 body |
| non-goals | No UI framework/styling/bespoke components beyond Starlight (+Rapide) and one palette; no translation of committed artifacts; no rewriting skills/AGENTS.md/docs/workflow for human audiences; no governed-hosting or reader-PII deferral is ledgered — the human reads the site's fit guidance and only `promoted`-labeled forge items are planned | request (issue §Out of scope + CLAUSE) | issue 785 body |
| observation | `bun run --cwd apps/site build` exits 0; `node --test scripts/site-doctor.mjs.test.mjs` exits 0; `bun scripts/local-gate.ts` green (site checks wired); `runner docs-generated-merge --check`-equivalent `docs-generate --check` drift-free; `rg`-consensus shows no committed narrative install/walkthrough prose outside apps/site; Cloudflare Workers static-assets are the deploy target; per-push canary → the public URL checks fresh | request + repository | AGENTS.md §Verification; issue 785 §ACs; CLAUSE §Validation |
| lane-collision | none — no other worktree exists in .worktrees/ and the branch is at origin/main; batch scheduler reports the lane free | repository | `ls ../../.worktrees` empty; `git status` branch-only |
| reversibility | reversible — one branch diff; the new apps/site namespace and gate wiring revert by reverting the PR; the deterministic unit budget keeps the diff bounded (diff-guard breach → exception recorded, never a silent expand) | repository | AGENTS.md §Working rules (diff guard); IR6 |

## Design-tier items routed to the design step (not pre-spec questions)

1. **Theme install verdict architecture** — issue round-3 decides Starlight Rapide conditionally ("unless the inspect falls"); the fallback (stock theme + palette) is a decision the design step re-derives against the actual build, not asked here.
2. **Historical archive builds render mode** — issue §Open questions: frozen snapshots rebuilt on explicit re-render vs redirects to stable + migration notes; "decide at triage" — this is the design step's, with the owner's recorded direction read first.
3. **Preview deploy wiring** — Cloudflare preview URLs per PR is packaging+infra; the design step defines the mechanism it lands with (Workers CI or a PR comment) at plan time, sourced from Cloudflare's current docs.

## Sources
- Issue #785 body (goal, business value, decisions 2026-11 study, refined 2026-12-16 versioned-docs, guides+diagrams 2026-12-16, In scope, CLAUSE, Out of scope, Surfaces, ACs, Open questions)
- Comment 7352552552 (owner, 2026-12-16 round-2 + round-3 decision registry): theme → Starlight Rapide; i18n en+es (fallback notice); Pagefind; path-based versioned grammar `/docs/`, `/docs/next/`, `/docs/<tag>/` with `latest` alias; docs-first landing + hero + install-wizard island; Cloudflare Web Analytics only; `editUrl` on; logo/favicon reuse of `docs/assets/logo.svg`
- Palette (issue body): #0E0F1C navy · #2FD4AE mint · #6E5DE8 violet · #EEF1F7 near-white, via `--sl-color-*` overrides in one `custom.css`
- Triage comment 7391895746 (2026-12-26): VERDICT promote — unit doc + design + plan; not one-shot (multiple surfaces, new namespace, gate integration, build pipeline)
