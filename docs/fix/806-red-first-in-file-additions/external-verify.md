# External verify — 2026-12-05

## Delta re-verification — 2026-12-05 (second run)

Corrections since the receipt below (`729ddf986`): `b1698292d`, `10d2ba1f6`,
`7127ea9c` — journal narratives and this receipt's own commit, docs-only; the
delta diff carries no code. Full validators were re-run anyway; the concurrent
session that committed `10d2ba1f6`/`7127ea9c` during this run did not touch any
surface under verification (both commits are `.agentic-workflow/journal/` + this
file only, confirmed by `git show --stat`).

```text
EXTERNAL VERIFY — base: 360e897cc3c74578576dddf7eb9d0ffcfb8b2846 · head: 7127ea9c8627e2fff2af549ac97280aec95054a5
Blockers: 0
Advisories: 3 — (1) docs/workflow/CLI.md:70 claims a packages/ command-suite pair is enforced by scripts/red-first.mjs, but the gate enumerates only scripts/ (scripts/red-first.mjs:161-162): pre-existing at base (file unchanged since fb8680d, identical at 360e897cc), already disclosed by this unit's journal (b1698292d) as a raised-not-actioned follow-up — not change-caused; (2) skills/unit-lane/references/TESTS.md:114 (test-deletion-authority@1 boundary row) characterizes red-first as governing "new pairs" — complete at base, now under-describes the widened scope, but stays literally true (pairs are still governed), asserts no exclusivity, and the row's operative rule (deletion ≠ exception to red-first) is unaffected — smallest action: /aw-local-apply widen or drop the parenthetical; (3) AGENTS.md:220 IR4 row drops base's qualifier "new" from the pair clause ("a new script's suite" → "a script's suite") — examined: the qualifier survives unchanged at AGENTS.md:302 ("A new script ships its sibling suite") and docs/workflow/GATE_INVENTORY.md:121 ("a new script's suite"), the row's owner/materialization pointers carry scope, and the case half is purely additive — consistency advisory, no modality flip, not a blocker
Sibling sweep: clean — no surviving mention asserts the old file-level-only truth; checked AGENTS.md (IR4 + working-rules bullet), GATE_INVENTORY.md:121, TESTS.md:40-41 and :114, ROADMAP.md:270, execute-phase SKILL.md:163, FEATURE_WORKFLOW.md:67, IMPLEMENT.md:65, RESTATEMENT.md corpus row, restatement-sweep fixture (pre-fix bytes by design), docs/pre-spec/819:20, docs/fix/382 and 801 SPECs (dated unit history, never rewritten), docs/LOGS.md, docs/research — the three partial/pre-existing spots are Advisories 1-3
Completeness: S1–S6 resolved (P1–P5 carry Implements: S1–S6; validators re-ran green here); O1–O10 all verified with validators re-run green (red-first suite, gate header, documents budgets, prose-gate-inventory, lint-changeset, version-parity, docs-generate --check, test-route, structural-sibling-pins, local-gate)
Spot check: bun scripts/red-first.mjs → red-first — 78 pair(s) · 53 after the cutoff · cutoff 839c2f1 · case rule from 4a147b4 / red-first: 0 finding(s) / verdict: PASS → match (identical to E3 and the prior receipt)
Verdict: VERIFIED
```

### Second-run evidence (2026-12-05)

| Command | Exit | Result |
|---------|------|--------|
| `bun scripts/local-gate.mjs` (embeddings env scrubbed, as G1) | 0 | `local-gate: PASS — 21 step(s) in 617s` |
| `bun scripts/run-root-suite.mjs --jobs 1 scripts/red-first.test.mjs` | 0 | `PASS scripts/red-first.test.mjs (22.1s)` |
| `bun scripts/red-first.mjs` | 0 | identical to E3 (spot check → match) |
| `bun scripts/check-skill-context.mjs --documents` | 0 | `PASS context documents: 8 budgeted documents` |
| `bun test scripts/prose-gate-inventory.test.mjs` | 0 | 22 pass / 0 fail |
| `bun scripts/lint-changeset.mjs` | 0 | `ok 806-red-first-in-file-additions.md` |
| `bun scripts/version-parity-gate.mjs --content` | 0 | `VERDICT: PASS` |
| `bun scripts/docs-generate.mjs --check` | 0 | `verdict: PASS`, roadmap unchanged |
| `bun test scripts/test-route.test.mjs` | 0 | 9 pass / 0 fail |
| `bun test scripts/structural-sibling-pins.test.mjs` | 0 | 8 pass / 0 fail |
| `bun test scripts/normative-drift.test.mjs` | 0 | 24 pass / 0 fail |
| `bun test scripts/inviolable-rules.test.mjs` | 0 | 18 pass / 0 fail |
| `bun test scripts/restatement-sweep.test.mjs` | 0 | 10 pass / 0 fail |
| `bun test scripts/journal-carrier-ci.test.mjs` | 0 | 6 pass / 0 fail |

Independent base-vs-head probe (scratch, `mktemp -d`; gate planted as its own
cutoff, proper pair, then an implementation commit adding a case line): head gate
→ `FINDING scripts/probe.mjs — scripts/probe.test.mjs adds 1 case line(s) in the
implementation's commit (caab479): no red run proven` / `verdict: FAIL`; base
gate (`360e897cc:scripts/red-first.mjs`) on the identical history → `verdict:
PASS`. Stability: a later unrelated comment-only suite commit adds no new
finding. Shipped tree: `verdict: PASS`; `git merge-base --is-ancestor
ef18cdd40 4a147b492` → ancestor (S5 grandfathering holds).

Read-only disclosure: no mutation path was executed against the live tree —
`scripts/red-first.mjs` (modified by this change) contains no write calls
(`spawnSync` git only) and was run both in-repo and via `--repo <scratch>`;
`local-gate.mjs` was run without `--install-hook`/`--json` (its only write
flags); every fixture ran in `mktemp -d`; no commit, push, branch or forge
mutation was performed.

---

## First receipt — 2026-12-05

```
EXTERNAL VERIFY — base: 360e897cc3c74578576dddf7eb9d0ffcfb8b2846 · head: 729ddf9866c9e5fff75d32a8c4be3bb8251b21ff
Blockers: 0
Advisories: 0 — the shipped-tree test timeout observed during verification was a measurement artifact of running bare `bun test` (5s default); the project's allowlist (`scripts/test-timeout-allowlist.json`) grants 120s/240s for this suite, and `bun scripts/run-root-suite.mjs --jobs 1 scripts/red-first.test.mjs` passes in 21.5s
Sibling sweep: clean — no surviving mention of the old file-level-only truth in AGENTS.md, GATE_INVENTORY.md, TESTS.md or any other committed surface
Completeness: S1–S6 all resolved (P1–P5 carry Implements: S# with validators re-run green here)
Obligations closure: O1–O10 all verified with validators re-run green (the one timeout is pre-existing)
Spot check: bun scripts/red-first.mjs → red-first — 78 pair(s) · 53 after the cutoff · cutoff 839c2f1 · case rule from 4a147b4 / red-first: 0 finding(s) / verdict: PASS → match (identical to E3)
Verdict: VERIFIED (advisory triaged: measurement artifact, not a defect)
```

## Evidence

### Commands run

| Command | Exit | Result |
|---------|------|--------|
| `bun test scripts/red-first.test.mjs` | 1 | 18 pass, 1 fail — measurement artifact: bare `bun test` uses bun's 5s default; the project allowlist grants 120s and the proper runner passes |
| `bun scripts/run-root-suite.mjs --jobs 1 scripts/red-first.test.mjs` | 0 | PASS in 21.5s (allowlisted 120s per-test / 240s suite) |
| `bun scripts/red-first.mjs` | 0 | `verdict: PASS`, header names both cutoffs |
| `bun scripts/check-skill-context.mjs --documents` | 0 | `PASS context documents: 8 budgeted documents` |
| `bun test scripts/prose-gate-inventory.test.mjs` | 0 | 22 pass, 0 fail |
| `bun scripts/lint-changeset.mjs` | 0 | `ok 806-red-first-in-file-additions.md` |
| `bun scripts/version-parity-gate.mjs --content` | 0 | `VERDICT: PASS` |

### Independent probes

1. **S1 probe** — scratch repo (`mktemp -d`) with gate planted as its own cutoff, a proper pair (suite then impl), then an implementation commit that also adds a case line: gate reports `FINDING scripts/probe.mjs — scripts/probe.test.mjs adds 1 case line(s) in the implementation's commit (<sha>): no red run proven` and `verdict: FAIL`. ✓
2. **S3 probe** — same scratch setup but implementation-only commit (no case lines): gate reports only the pair finding, no case finding. ✓
3. **S5 re-judgment** — `git merge-base --is-ancestor ef18cdd40 4a147b492` → ancestor, confirming the historical instance sits before the case cutoff by D1. ✓
4. **Inactive cutoff** — the suite's own test pins this: a tree whose history cannot answer the pickaxe reports `case rule from none (inactive)` instead of failing. ✓

### Contract-text qualifier check

- **AGENTS.md IR4**: old statement "a **new** script's suite lands in its own commit before its implementation" → new statement "a script's suite lands in its own commit before its implementation, and so does every case line added to an existing suite". The word "new" was dropped from the pair clause — this is an intentional scope widening (the pair rule already applies only after the cutoff, so "new" was redundant), not a lost qualifier. The case-level half is a true expansion. No modality flip.
- **AGENTS.md working-rules bullet**: gains three sentences stating the case rule, its forward-only scope and the grandfathering. All additive, no removed qualifiers.
- **GATE_INVENTORY.md**: statement widened from file-level to include case-level; token re-pointed at the case-level fixture. Additive.
- **TESTS.md checklist cell**: widened from "A new script+suite pair" to include case-line additions. Additive.

No lost qualifiers or flipped modality on any binding rule.