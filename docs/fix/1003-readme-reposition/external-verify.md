# external-verify.md — fix/1003-readme-reposition

```text
EXTERNAL VERIFY — base: cc589a4325d59dd918f9cd70799334357bbf5452 · head: 2566b023f57c208c37a6e9de8d12519f50faf3c2
Blockers: 2 —
  1. apps/site/astro.config.mjs:37 (+ apps/site/src/content/docs/index.mdx:3, apps/site/src/content/docs/start/introduction.md:3, apps/site/src/lib/llms.mjs:64) — the site still asserts the removed "doc-driven feature/issue workflow" identity at the public homepage description, the intro description, the Starlight site description and the llms.txt tagline, contradicting the repositioned README/REPLICATE/taglines. Base-vs-head: at base cc589a432 the README's intro and these four site spots carried the same old claim (internally consistent); at head the README/REPLICATE moved to "the verification and audit layer" while the site spots are unchanged — the change-caused cross-surface contradiction. Smallest action: rewrite the four strings to the same short-form claim used in .claude-plugin/marketplace.json (route via /aw-apply).
  2. AGENTS.md:12-13 — the repository guide still self-describes the repo as "a stack-agnostic set of agent skills that run a disciplined, doc-driven feature/issue workflow", the exact sentence README removed at head. Base-vs-head: at base the guide and README agreed; at head they diverge, and the guide steers every future session/agent reading it. Smallest action: one sentence in AGENTS.md §Repository layout carrying the verification-layer identity (route via /aw-apply).
Advisories: 1 —
  1. docs/research/papers-sweep-2026-12-04.md:11 — "The product ships a doc-driven lane (16 user-facing skills + internals)" is a dated 2026-12-04 research snapshot whose present-tense terrain line now reads against the new identity; evidence carriers are historical so this is wording, not a defect (one temporal qualifier would settle it whenever the file is next touched).
Known: 1 —
  1. G4 advisory wall (360s over the 180s budget; bench-aot dist prerequisite per D5) already named in the unit's own G4/D5 log lines above.
Sibling sweep: 3 hits beyond the diff — apps/site quartet (blocker 1), AGENTS.md identity sentence (blocker 2), dated papers-sweep line (advisory 1); no other surviving mention asserting the old claim in product prose (packages/*/package.json descriptions, template/, docs/workflow/, ROOT suites all clean).
Completeness: S1..S13 all resolved to tasks with (Implements: S#) and validators re-run green here (unit-doc validate, phase-lint PASS 6/6, verify ok, docs-generate --check PASS, roadmap-settle PASS, promise-coherence PASS, test-impact targeted 4 suites green, manifests JSON-valid with non-description content byte-identical to base); all 20 obligations verified and their validators re-ran.
Spot check: bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261227.2 docs-generate --check → match (3 checked · 0 missing · 0 stale · 0 orphaned · verdict PASS, as E25) ; local-gate --skip-network re-run exit 0 PASS 18 steps (matches G4).
Verdict: NEEDS-DECISION (2 blockers — apps/site identity copy; AGENTS.md identity sentence)
```

2026-12-29 — external verify session (read-only; the only write is this receipt).
