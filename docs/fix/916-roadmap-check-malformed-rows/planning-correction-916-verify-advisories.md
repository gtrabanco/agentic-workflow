# planning-correction-916-verify-advisories.md — external-verify correction batch (2026-12-11)

One correction batch on the EXTERNAL VERIFY (2026-12-11, base `a91802bb6` · head
`5ee6e2548`, verdict VERIFIED, 0 blockers / 5 advisories). The owner directed:
triage and fix the advisories that deserve fixing, check nothing else broke, and
loop until the related surface is fully covered. Advisories are not blockers, so
nothing here reopens a settled behaviour; the batch repairs the two findings a
deterministic change can own and records dated dispositions for the rest.

## Verbatim request (frozen)

- **S1** — "Apply to this repository: triage and fix those that deserve to fix but understand the context before fix"
- **S2** — "and check you haven't broke another different thing"
- **S3** — "if you have done, start the loop again until you fixed full symbol/related stuff"

## Triage of the receipt's five advisories

| id | finding | verdict | why |
|---|---|---|---|
| advisory 1 | a junk row in a `## Fixes` table is width-clean; its `undefined` key cell is read by no rule | **decision-required, dated 2026-12-11** — not fixed here | out of the frozen S1–S3 scope (they name the slug cell and row widths; S2 is features-only by D1); every live key cell is well-formed (0 non-`[#N]` fix keys, 0 non-numeric feature NNs — probed 2026-12-11); extending a closed vocabulary is #921's adjacent territory (the fixes-table column set is already disputed there). Goes to the owner as a proposal, never a silent gap. |
| advisory 2 | merged `roadmap check` violations sort by line only; equal-line pairs keep append order | **fixed in this batch** | determinism is the checker's own published contract ("Determinism (no clock…)" NFR row, SPEC) and the CLI's printed lines are a machine receipt; the fix is one append-order swap plus a pin. |
| advisory 3 | bun-leg 5s-default timeouts hit live-spawning suites on a loaded box; `scripts/roadmap-settle.test.mjs`'s live case measured 5.0–5.4s standalone and the gate's 10s default passed only because the box was idle | **fixed in this batch** | the annotated allowlist (`scripts/test-timeout-allowlist.json`, issue #493 S4) is the repo's own declared mechanism for exactly this; `red-first.test.mjs`'s entry is the precedent. |
| advisory 4 | the live `[#873]` duplicate Fixes rows keep `index-document.test.mjs` red | **already owned — no action here, dated 2026-12-11** | commit `b778f4074` on `origin/fix/915-config-validation-fail-fast` (open PR #923) drops the row with its own frozen correction ledger (C1–C3 verified, `docs/fix/915-config-validation-fail-fast/planning-correction-873-dup-rows.md`); the dup is a merge artifact of `c58121749`, not this unit's surface, and landing a second copy would double-own the repair. |
| advisory 5 | the verifier's `git stash pop` dropped a pre-existing stash entry (restored byte-identically from the object database) | **n/a — verifier-process, dated 2026-12-11** | no repository surface changed; the tree state was provably restored (`git rev-parse stash@{0}` → `c2f2e012ea82f62502e2f7f917e9d1b16bfcc110`); disclosed in the receipt, nothing to repair in the code. |

## Obligations (correction rows)

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| C1 | external-verify.md 2026-12-11, advisory 2 + SPEC NFR "Determinism" | the merged `roadmap check` violation list is a total order: at equal lines the doc↔row comparison's violations precede the table-wide refusals, so the printed receipt and the `--json` envelope are byte-stable for a given index | P1 | P2 | execute-phase | `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` exits 0 with the equal-line ordering case passing | the RED run's observed failure and the GREEN run's tally in `## Log` `E` lines | verified |
| C2 | external-verify.md 2026-12-11, advisory 3 + issue #493 S4 (the allowlist's own contract) | `scripts/roadmap-settle.test.mjs` carries an annotated allowlist entry (timeoutMs 30000, reason + measured) so the gate leg and the loaded-box runs stop racing bun's default; the entry satisfies `readAllowlist`'s schema and every pin that reads the file stays green | P1 | P3 | execute-phase | `bun test scripts/run-root-suite.test.mjs` exits 0, and `bun scripts/run-root-suite.mjs scripts/roadmap-settle.test.mjs` exits 0 printing `PASS scripts/roadmap-settle.test.mjs` | both readouts in `## Log` `E` lines | verified |
| C3 | S2 | nothing outside the batch's declared files changed: `bin/agentic-workflow.mjs` (append order), the crate suite (one case), `scripts/test-timeout-allowlist.json` (one row), this correction doc | P1 | P4 | execute-phase | `git diff --stat <batch-base>..HEAD` names exactly those files | the stat in an `E` line | verified |
| C4 | S3 (the loop) | the sibling surfaces sharing the changed symbol keep their behaviour: `roadmap-settle`'s own merged list stays deterministic (its append order is already doc-loop → tables-loop, no sort), and a clean-tree `roadmap check` answers byte-identically at base and head | P1 | P4 | execute-phase | `bun test scripts/roadmap-settle.test.mjs` exits 0, and the differential readout (base vs head over a scratch copy, clean and corrupted fixtures) shows no unintended stdout difference | the readouts in `E` lines | verified |

## Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|----|----------------|-------|--------|-----------|---------------------------------|
| CE-001 | repository | the merged list's order is append-then-sort-by-line: `bin/agentic-workflow.mjs` pushes the table refusals first, `result.violations` last, then `violations.sort((l, r) => l.line - r.line)` — two violations on one line keep insertion order | `packages/agentic-workflow/bin/agentic-workflow.mjs:2016-2027` (head); the sort comparator has no tiebreak | current | C1 |
| CE-002 | repository | `checkUnitDoc` itself is order-stable (fixed push sequence `row-missing` → `slug-mismatch` → `pr-url-unsettled`, first violation wins), so the doc↔row half needs no change — only the merge point does | `packages/agentic-workflow/src/edit/Roadmap.mjs:367-404` | current | C1 |
| CE-003 | repository | no test pins the interleaving: the S4 CLI case asserts codes through `includes`/`Set` and `checkUnitDoc` cases assert `violations[0]` within one source only — the pin is additive, never a rewrite | `packages/agentic-workflow/test/roadmap-check.test.mjs:139-172` (the CLI case's assertions) | current | C1 |
| CE-004 | measurement | the settle suite's live-tree case measured 5093/5406/5288 ms standalone under load and 4040 ms idle; the gate's per-test budget gave it 10s in the 2026-12-11 gate run (757s wall, 165 PASS) — the row raises the gate bound to 30s and documents the measured cost | the EXTERNAL VERIFY's bun-leg readouts (2026-12-11); `scripts/test-timeout-allowlist.json` (the existing 16 rows' shape) | current | C2 |
| CE-005 | repository | `readAllowlist` validates `path` against `^(?:scripts\|packages\/[\w.-]+\/test)\/[\w./-]+\.test\.mjs$` and requires `timeoutMs`/`reason`/`measured`; `scripts/run-root-suite.test.mjs` pins the schema and `scripts/invocation-drift.mjs:79` lists the file in its tree set — a new valid row keeps both green | `scripts/run-root-suite.mjs:375-417`; `scripts/run-root-suite.test.mjs:215-237`; `scripts/invocation-drift.mjs:79` | current | C2 |
| CE-006 | repository | `roadmap-settle`'s merged list needs no change: `settle()` appends in fixed loop order (features docs → fix docs → the two/three tables) and never sorts, so its output is already a deterministic function of the tree | `packages/agentic-workflow/src/roadmap-settle/index.mjs:118-161` (head) | current | C4 |
| CE-007 | repository | the `[#873]` duplicate is owned by PR #923's correction batch: `b778f4074` (drop commit + `planning-correction-873-dup-rows.md`, C1–C3 verified) sits on `origin/fix/915-config-validation-fail-fast`, not on `main`, not on this branch | `git branch --contains b778f4074`; `gh pr list --head fix/915-config-validation-fail-fast` → #923 OPEN | current | the advisory-4 disposition |
| CE-008 | repository | the red-first history gate polices `scripts/` pairs; the crate suite is outside it, so the ordering pin's red-first discipline is honoured as commit ordering (RED test commit observed failing, then the GREEN implementation commit), the same law AGENTS.md states for suites beside changes | `scripts/red-first.mjs:1-40` (scope) | current | C1 |

## Acceptance criteria (correction batch)

- **C-AC1 (S1, advisory 2)** — a fixture whose doc-comparison violation and a table refusal share one line prints the doc↔row violation first in both the text block and the `--json` envelope; the ordering case is observed red before the bin change and green after (C1).
- **C-AC2 (S1, advisory 3)** — the allowlist carries the settle-suite row, `readAllowlist` accepts it, and `bun scripts/run-root-suite.mjs scripts/roadmap-settle.test.mjs` prints `PASS` (C2).
- **C-AC3 (S2)** — the touched suites and gate steps are green and the differential (base vs head over scratch copies of a clean and a corrupted tree) shows no unintended output change on unequal lines (C3, C4).
