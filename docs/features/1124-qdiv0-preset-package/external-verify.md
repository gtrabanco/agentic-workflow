# External verify — 1124-qdiv0-preset-package

> The `aw-review` receipt carrier for this unit (appended append-only, one
> dated block per run — the next run is a delta verdict against this one).

```text
EXTERNAL VERIFY — base: 53f8ba5f344f873295710c7869722be308722cfe · head: 04f970e89aca982d0813123f4351368549203f2c
Blockers: 0
Advisories: 0 (new findings only — none)
Known: 2 —
  docs/features/1124-qdiv0-preset-package/SPEC.md:276 → `runner verify` refuses
  `cited-path-missing: scripts/derive-model-facts.ts`: the P3 task cites the
  generator without its package root while the sibling citation at SPEC.md:433
  keeps it. Receipt-with-citation gate defect; the validator it anchors
  (`bun run --cwd packages/pi-qdiv0-agentic-workflow test`) exits 0 — recorded
  here + in the PR body; repairable with the PR's own docs commit (cite the
  path WITH its package root). Not a change-caused behavior defect.
  tests/bench-aot.test.ts → pre-existing environment gap (not this change):
  root-suite bails at bench-aot on the absent gitignored
  `packages/agentic-workflow/dist-compile/agentic-workflow` binary —
  reproduced at base 53f8ba5f3 with a clean tree (E15's record holds).
Sibling sweep: clean — bare nan profile names: zero in the nan package's
  src/test/README (O-2/AC2 census re-run); old chain-name spellings survive
  only in retold forms asserting the new truth (MIGRATION.md names the old key
  in the rename note; docs/fix/1032 SPEC quotes 2026-12 historical evidence, a
  pre-existing unit doc); stale "13 companion" count: zero (rendered-facts 14
  re-verified, restatement-sweep PASS 0 findings); qdiv0 facts in pi-core /
  pi-agentic src: zero (provider neutrality holds, vendor-neutral 3 pass).
Completeness: S1–S9 resolved; AC1–AC6 verified (AC5 partial per the recorded
  D3/#1138 delivery condition — the donation's data, registration and
  fail-closed posture ship; the pi-core consumer is #1138's PR, blocked-by on
  #1124, recorded — not this change's defect). Obligations O-1–O-12: all
  verified (O-8's validator re-run green during this review; its row updated).
Spot check: bun scripts/version-parity-gate.ts --content --base origin/main →
  PASS (exit 0) — matches the recorded E14 output.
Probes run (new tests derived from the request's wording, not the shipped
  suites): colon-grammar accept/refuse matrix via parseConfigFile (4 refusal
  messages at $.presetProfile.N, triple-colon refused, single string kept);
  presetProfile untouched by COMMAND_NAME consumers; synthetic both-installed
  seam run — `provider:profile` resolves to exactly its preset with chain name
  `provider.profile` (no double prefix), bare/dot/unknown forms pinned,
  double-prefix input normalized harmlessly (advisory-note, same posture,
  chain build strips the prefix); qdiv0 ladder closed-map + premium-ban +
  no-counter-end probe over both shipped profiles; freeChain 4 members all
  no-counter; unknown-selection → default identical; bare `balanced` folds to
  `qdiv0:balanced`; donation #444 entry NAME-only, shadow defaults, idempotent
  re-registration, malformed auth_env_var throws (`auth_env_var must be an
  env-var NAME`), refused entry never enters the registry.
Registry validators re-run green (all exit 0): qdiv0 72 pass (+ derive-model-facts
  identical) · nan 139 · pi-core 429 · pi-agentic 1054 · release-workflows 38 ·
  vendor-neutral 3 · config-schema-preset-profile + provider-presets 44 ·
  config-extension 3 · typescript-patterns 19 · capability-inventory 15 ·
  normative-drift 24 · scaffold-guide 9 · release 72 · gate-producer-drift 13 ·
  changeset lint ok · version-parity --content PASS · docs-generate --check
  PASS · restatement-sweep 0 findings · `unit-doc validate` ok, 0 violations ·
  ac-hash section-hash == frontmatter (0071fa8b…) · typecheck clean (bun check
  pi-qdiv0 5 / pi-core 47 / pi-nan 9 / pi-agentic 38 / crate 452 / schema 30
  files; local-gate --only typecheck PASS).
Base-vs-head proof spot check: the `\S[-a-z]+-publish` → `\S[-a-z0-9]+-publish`
  matcher widening at tests/release-workflows.test.ts:242,252 — reproduced at
  base clone (/tmp scratch, removed): the base regex misses `qdiv0-publish`
  where the head regex sees it; `qdiv0` absent from base tree entirely (the
  package, publish.yml job, seam colon handling are all new).
Verdict: VERIFIED
```

Reviewer note (prose, dated 2026-12-27, relay leg 5 fresh-context run —
session wrote none of the unit's journal fragments):
architecture holds — both companions register into the seam at load; with both
installed the `["nan:balanced","qdiv0:unlimited"]` selection yields exactly
those two postures plus the leading default, per D1's provider-purity posture.
The AC5 partial-delivery note (D3, issue #1138) carries forward unchanged.
