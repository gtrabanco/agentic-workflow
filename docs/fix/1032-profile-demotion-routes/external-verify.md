# External verification — fix/1032-profile-demotion-routes

```text
EXTERNAL VERIFY — base: 25dff3058ec10e3b3a1bb6b2a4df84384a8bb02a · head: dbe86d3ec02ae4289193beaf8f25c04e9d74906e
Blockers: 0
Advisories: 1 — docs/fix/1032-profile-demotion-routes/SPEC.md (Scope section, S2 wording): two typos ("resolvia", "explicitaprobeada") and a stray backtick-closed "probed" token inherited verbatim from the issue body into a binding AC — the implemented behavior is correct and tested; the wording is the only defect, so advisory.
Known: 1 — scripts/local-gate.mjs wall advisory (180 s) → already owned by the same unit's own record, G1 line: "the 180 s wall advisory report-only (`local-gate: over the 180s wall this run (375s)`)" — my own gate reproduced the same report-only advisory (477s), no regression.
Sibling sweep: clean
Completeness: S1, S2, S3, S4 all resolved (each task P1–P5 carries its (Implements: S#); validators re-run green here); obligations O1–O7 verified with re-run green validators
Spot check: bun test packages/pi-agentic-workflow/test/profile-fallback.test.mjs test/settings-console.test.mjs test/model-profiles.test.mjs test/config-extension.test.mjs test/default-inherit.test.mjs → match (140 pass / 0 fail, exactly as E2 recorded)
Verdict: VERIFIED
```

Dated: 2026-12-17

> **Erratum (2026-12-17, correction batch per D2 in the unit doc's `## Log`).**
> The advisory below misattributes its own evidence: the cited lines
> (SPEC.md L62, L279, L290, L310) sit **inside verbatim quotes of forge issue
> #1032's body** — L62 is the `spec-requirement@1` quote cell, L279/290/310 are
> inside the `## Log` L1 quoted block — and `gh issue view 1032` confirms the
> issue's own body carries the same spellings at its lines 23/34/54. The quote
> grammar orders the quote cell "unedited", so the advisory's suggested
> "trivial wording pass" would falsify a faithful quotation instead of fixing
> a defect. **The advisory is retracted as a tree finding**; the real typo, if
> anyone wants it tidy, lives in the upstream issue body. See SPEC.md `## Log`
> D2/E6 for the evidence run.

## Evidence recorded during this verdict

- Focused suites re-run green (O1–O4): profile-fallback + settings-console +
  model-profiles + config-extension + default-inherit — 140 pass / 0 fail
  (matches E2's recorded numbers exactly).
- Whole package suite (O6): `bun run test` in `packages/pi-agentic-workflow` —
  1401 pass / 0 fail across 114 files; `RUNNER-SUBCOMMANDS — pass: 85 names`
  (matches E3).
- Unit/roadmap/journal validators (O5): `unit-doc 1032-profile-demotion-routes
  validate` → `ok: true, violations: []`; `phase-lint` → PASS (6/6) per phase;
  `journal aggregate --check` → exit 0; `roadmap check` → `verdict: PASS,
  violations: 0`; `docs-generate --check` → exit 0.
- Repository gate (O7): `bun scripts/local-gate.mjs --skip-network --jobs auto`
  → `local-gate: PASS — 19 step(s) in 477s`, the 180 s wall advisory
  report-only, same class as G1's own record.
- Independent probes (not the change's tests), run against scratch copies of
  base `25dff3058` and head `dbe86d3ec` — head passes all, the change-caused
  ones fail at base exactly as the fix intends:
  - S2 (issue scenario): explicit `commands["log-session"].model` in the
    `default` profile with the fallback profile actively demoted → head serves
    `q/1` with no `profileSwitched`; base drops the explicit route and serves
    the fallback.
  - S1: explicit per-command route in a user-named profile before the demotion
    boundary → head serves the explicit route; base demotes past it.
  - S1 stability: inherited profile-default route stays demoted (AC8
    preserved) — passes at base AND head.
  - S2 stability: no-demotion path and `applyTo: "command"` path unchanged —
    pass at both.
  - S3: failed explicit route under `onProfileSwitch: "restart"` defers once,
    then sends on the fallback with no repeated `profileSwitched` — identical
    at base and head (no-thrash preserved).
  - S4: `persist: false` keeps the demotion memory-only (state store
    untouched, visible via `profileDemotion()`, governs the next dispatch on
    the same router); `clearProfileDemotion()` clears both memory and store —
    fail at base (no such surface), pass at head.
  - S4 view probe: merged view renders the demotion profile, since timestamp
    and expiry plus the in-memory persistence posture.
  - Edge: two explicit routes before the demoted profile, first dead, second
    alive → serves the alive one, records the demotion converging on it (no
    thrash on the next dispatch).
- **Unproven mutation paths**: none executed against the live tree — all
  probes ran in `mktemp -d` scratch copies (base and head), scratch removed
  after; the receipt write below is this verdict's only file write.
- Read-only discipline held: no commit, no push, no branch, no forge mutation.

## Notes for the owner (no action owed by this verdict)

- The S2 spec wording's typos ("resolvia", "explicitaprobeada") come verbatim
  from the issue body; if the family trims or cites this SPEC later, a trivial
  wording pass would tidy it (route to /aw-apply with any future batch — not a
  blocker).
- The gate wall advisory (375 s → 477 s between two runs) is report-only and
  already recorded; next slow-suite measures own it.
