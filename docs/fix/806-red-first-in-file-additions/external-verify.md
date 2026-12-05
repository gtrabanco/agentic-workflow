# External verify — 2026-12-05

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