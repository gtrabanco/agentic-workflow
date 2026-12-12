## 2026-12-11T09:20:00Z — fix/917-unit-doc-strict-fence-parse — wave 2: path-policy strict pairing + the triage tests detector

Applied the owner's second correction wave on PR #924 (fix/917): two `fix-in-unit` findings, both red-first, both size S.

## Body
- **path-policy strict pairing (the #896-comment follow-up):** `extractFencedBlocks` rode the tolerant pairing — a nested fence-run line closed a record early and an unterminated block ran to EOF, so a corrupt `decisions.md` answered `PATH-GUARD pass — approved` where #917's reader refuses. The reader now rides `src/edit/Fences.mjs` (`UnreadableRecord` carries the code + the opener's line; the parsers map it to their own `malformed-declaration`). The fenceless legacy shape (the engine suite's bare-body calls) keeps working; #896's dispositions hold — one declaration block, records union every balanced block. Red `7f17a0bbe` → green `548cc2f10`; the real-CLI differential: base approved the corrupt ledger, head names the fence defect.
- **unit-route tests detector:** the body test (`/n\/a/i` over the whole `## Applicable tests` section) matched `n/a` inside `bin/agentic-workflow.mjs`, so a tests-declared unit triaged as `tests: tests n/a` and skipped the tests step — the shape every fix unit of this repo carries. The detector now reads lines: a line whose own text is the mark is the only n/a reading. Red `3f15bb079` (fixture 57 pins the field shape) → green `6a3970da1`; the live triage of 917 itself now carries the tests step.
- **Suites:** crate `bun run test` 103 PASS, `test:node` 103 PASS, `scripts/unit-route.test.mjs` 66/0, the new strict-pairing suite 5/0, the engine suite 21/0. Unit doc: `## Log` L3/P6–P8 + E11/E12 appended, the triage disagreement dated-resolved, `unit-doc validate` / `phase-lint` / `verify` / `roadmap-settle` / `docs-generate --check` all PASS.

## Decisions
- The STRICT pairing rejects only fenced (or fence-adjacent) imbalance; the bare-body `parsePlanDeclaration` calls in the engine suite are a legacy input shape, not corruption — the fallback keeps them, or eight engine cases break for a shape nobody called defective.

## Next step
Push this wave and the owner's delta re-verification of PR #924.
