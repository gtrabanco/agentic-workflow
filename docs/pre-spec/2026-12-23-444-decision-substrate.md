# pre-spec@1 — 444 decision-substrate (from tracked issue #444)

```text
pre-spec@1
id: 2026-12-23-444-decision-substrate
request: "--from-issue #444 and use relay legs to fullfill the issue"
shape: feature
elicitor: qdiv0-unlimited-glm (unlimited:z.ai/glm-5.3-flash)
implementer: nan-deepseek (relay execute legs resolve nan/deepseek-v4-flash; coherence-review resolves qdiv0/unlimited:z.ai/glm-5.3-flash)
questions: none — the tracked issue answers the actor (#444 Goal + Business value), the observation (its own acceptance-criteria bullets) and the non-goals (Out of scope); the owner comments 2026-11-13 (home split, provider formula, serial client), 2026-11-15 (per-consumer switches, default-off, metrics loop, decision audit log), 2026-12-09 (preset semantics, own-steps boundary, codemode split) and 2026-12-22 (un-postpone trigger: pi 1.11.0 classifiers + gateway classifier profiles) settle the remaining rows
```

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | The workflow's operator (this repo's owner and every project installing agentic-workflow). Observed working: with no `decisions` config section every consumer stays on its deterministic path byte-identically; with a configured provider the consumer sends bounded state over closed option sets and gets a typed calibrated answer, every call recorded in the decision audit log. Relay legs are the session's execution shape (owner in-chat direction), not a product row | request | issue #444 Goal + Business value; issue comments 2026-11-15 owner requirements 7–10 |
| non-goals | nan-specific endpoint facts (#388's companion package); replacing any deterministic verdict/gate/receipt producer; model fine-tuning; the conductor-level worktree batching orchestrator itself | request | issue #444 § Out of scope, verbatim |
| observation | `bun test` per package (schema, crate, pi package), the byte-identity suites, the discipline suite, `runner phase-lint docs/features/444-decision-substrate/SPEC.md` exits 0 PASS, project gate `bun scripts/local-gate.ts` exits 0 | request | issue #444 § Acceptance criteria — six bullets, "test-enforced, not prose" |
| lane-collision | none — no active lane occupies the decide/config surfaces; worktrees are only feat/444 (this one) and feat/1050 (materialization routes, disjoint files) | repository | rg -n "decision-substrate" /home/agent/projects/agentic-workflow/.worktrees/feat-1050-materialization-gap-rungs/docs/ROADMAP.md — the one other active lane names only materialization rows (0 hits on decide/config surfaces) |
| reversibility | yes — additive subcommand, additive config section, additive templates and doc; consumers fall back to the deterministic path when unconfigured, so reverting the diff restores today's behavior exactly | repository | docs/ROADMAP.md:170 — row 444: "no provider configured → zero behavior change"; issue comment 6867144191 (2026-11-15) owner requirement 8 (default fully off) |

## Bounded gaps carried, never asked

- The triage shadow-panel **calibration measurement** needs a reachable decision endpoint. Measured evidence in the thread: the Radius gateway answers valid model ids with **HTTP 402 insufficient balance** (probe 2026-12-22) and nan's `clef` stays gated — no calibration run is possible today. Cheap default taken: build the substrate and the pilot harness fail-closed-off now; record the measurement in the unit doc's `## Future` with that degradation evidence. Reconfigure + rerun later; no rework.
- Relay leg tiers resolve through `runner relay tiers` from the catalog at dispatch — session mechanics, not a product fact.
