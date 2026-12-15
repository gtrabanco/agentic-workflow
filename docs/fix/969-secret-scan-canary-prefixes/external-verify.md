# EXTERNAL VERIFY — fix/969-secret-scan-canary-prefixes (PR #999)

EXTERNAL VERIFY — base: a5971f46c15c1c2b951d012c716d0378755b56db · head: 3f9d0f762
Blockers: 0
Advisories: 1 — docs/ROADMAP.md:32 (Features table row 969 still `idea` with a `blocked-by 937` dependency cell while the Fixes row at :330 is `done · [#999]`): advisory only — the change's diff does not touch the Features row, the Features/roadmap lifecycle is issue #926/#921's writer domain (out of this mode's ceremony scope), and the Fixes row the change's writer owns is current and post-PR updated.
Known: 0 — no pre-existing defect in the touched records re-reported; script `scripts/test-timeout-allowlist.json`, `known-issues.md` trays and prior receipts own nothing on these paths beyond the base-red reading-coverage ledger the unit itself already repaired and recorded (SPEC `## Known pre-existing issues`, D3/E10).
Sibling sweep: clean — no surviving mention asserting an old `secretsScan` shape; `loadExtraRules`, the config contract, `docs/workflow/CONFIG.md:88`, the hooks README (honesty line verbatim, lines 207/216-222), BOOTSTRAP_WRITE step 13, UPGRADE and SKILL.md all carry the canary arm; the removed `scanLine(line, extraRules = [])` signatures have no stale caller; no `{ "extraRules": [] }` defaults string survives outside the unit's own historical PE-002 quote.
Completeness: S1, S2, S3, S4 resolved — P1–P5 each carry `(Implements: S#)` with validators re-run green here; all 7 obligations (O1–O7) `verified` with green re-runs on this tree.
Spot check: `bash template/.agentic-workflow/hooks/tests/test-secret-scan.sh` → 28 case(s), 0 failure(s) — matches E3 (match); `bun test scripts/secret-scan.test.mjs` → 54 pass / 0 fail, matches E3.
Verdict: VERIFIED

## Claim verification (own probes, not only the shipped tests)

Recorded 2026-12-15 at head `3f9d0f762`, scratch copy in `mktemp -d` (removed), no live-tree or forge mutation:

- AC1 (S1, S2 / O1): own scratch fixture with `secretsScan.canaries: ["FAKE_GITHUB_TOKEN_"]` declared in `.pi/agentic-workflow.json`: `ok FAKE_GITHUB_TOKEN_run-42` → `FINDING b.txt:1 — secret-canary-match: matches declared canary prefix "FAKE_GITHUB_TOKEN_"`, exit 1; the finding names rule + file:line, never the value tail.
- AC1 boundary probe: `NOTFAKE_GITHUB_TOKEN_run-42` (prefix not at a token boundary) → 0 findings, exit 0 — exact-prefix at a token boundary holds as declared.
- Finding-rule applied to the config file itself (the declaration lives in tracked content) — consistent with "a line carrying a declared prefix is a finding" (rule+file:line named, no value echoed); a project that declares a prefix its own config carries must allowlist that file or move the declaration out of tracked content.
- AC2 (O2): absent key → 0 findings exit 0 (zero behavior change); `canaries: []` → 0 findings exit 0; `canaries: "nope"` → usage exit 2, `secretsScan.canaries must be an array of prefixes` — declared refusal, never silent.
- AC3 (O3): token-shaped declaration `FAKE_GITHUB_TOKEN_run-42xyz` → exit 2, `looks like a full token value, not a prefix (length 27, entropy 4.36)`; prefix `FAKE_GITHUB_TOKEN_` accepted.
- O4: `bun test packages/agentic-workflow/test/journal.redact.test.mjs` exit 0; `RULES` table byte-unchanged (diff shows only additive `CANARY_RULE` beside it).
- O5: `check:config-schema` exit 0 (`config.schema.json` regenerated with `canaries: { maxItems 64, pattern ^\S+$, minLength 1 }`); `config-cli.test.mjs` exit 0.
- O6: README honesty line rg count 1; changeset lints exit 0.
- O7: full `bun scripts/run-root-suite.mjs` exit 0 at head (all suites PASS, incl. `secret-scan.test.mjs`); `phase-lint` → `verdict PASS` (5/5); `unit-doc validate` grammar accepted; `docs-generate --check` → `0 missing · 0 stale · 0 orphaned`, roadmap unchanged; schema package suite exit 0.
- Changes introduced/modified by the change were never executed against a live/shared tree — all mutation-capable probes ran in scratch with fake fixtures.

Read-only compliance: no commit, push, branch, PR mutation, or file edit outside this receipt appended to the unit dir's evidence carrier.
