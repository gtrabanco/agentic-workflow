# Baton — 1109-pi-core-extract

State: Complete
Legs: 5 → 5
Phase: done
Location: branch `feat/1109-pi-core-extract` pushed to origin; PR
  [#1127](https://github.com/gtrabanco/agentic-workflow/pull/1127) (base
  `main`, `Closes #1109`); final head `57f9db6d21cc8ae7aef0c77774d86710ca546294` (the baton commit).
  Landmark commits: P1 skeleton `448fb3270`, P2 move `05b365e2c`, P3 rewire
  `9a2ed2bdd`, P4 red-first suites `659da9ba9`, P5 capabilities@1 `5aa27656e`,
  P6 surfaces+grammar `e13dd5afc`, P8 decision seam `a2d7bd287`, P9
  docs/architecture/publish job `c72376354`, P10 gate repairs `2b369c802`,
  E23–E25 `b7863800f`; review leg `f20853abf`/`92bc219ca`; repair leg
  F-1 `95464427b`, budget re-pin `91246fa08`, main integration `29ae4f083`,
  close-out docs `93bce9d98`/`282651fe0`/`704ba2369`.

Progress: the relay's work is done. Leg 5 executed the F-1 repair and the full
close-out ladder:

- **F-1 repaired (IR3-legal)** — the defective `capabilities-manifest`
  `normative-surfaces@1` row (schema-export `CAPABILITIES` on a pi-core file)
  deleted from AGENTS.md; echo citations synced in `docs/workflow/HOSTS.md`
  L61 (with the "manifest instance is data, not a normative surface" note) and
  `docs/workflow/GATE_INVENTORY.md` L77 surface list; SPEC Phase 6 errata
  added (P6 line kept, errata records the finding, the rejected alternatives
  and the IR3 reasoning). Validators: `vocabulary-parity` 37/1 → **38/38**,
  `normative-drift` **24/24**.
- **Guide budgets re-pinned** — the row deletion shrank the pinned machine
  region; `skill-context --documents` caught `machineLines 266 != 267`.
  Repinned per the fix #571 precedent with the recorded hand-edit reason in
  `docs/workflow/SKILL_CONTEXT_BUDGETS.json` sources (`machineLines` 267→266,
  `linesMax` 869→868, `estimateMax` 19,129→19,076) → PASS 9 budgeted
  documents. (This dependency was not in the baton's fact list — found by
  running the validator.)
- **Branch integrated with origin/main** — 8 upstream commits (telemetry
  ledger rows + a changeset); the dirty telemetry/TIER_COST churn committed
  first as its own `chore(telemetry)` row per the baton rule;
  `docs/workflow/TIER_COST.md` merged under the snippet class by union with
  the two shared reconstruction rows taken from main's fresher data.
- **Review attempt 2 of 3 (the correction + changed evidence)** — every
  gate from the baton's repair list re-run green at the merged tree:
  vocabulary-parity 38/38, normative-drift 24/24, structural-sibling-pins 8/8,
  `skill-context` PASS 40 skills, `skill-context --documents` PASS,
  `docs-generate --check` PASS, `version-parity-gate --content` PASS,
  `core-boundary.test.ts` 2/2, `relay check` PASS. No remaining blocker →
  REVIEW-PASS.
- **Close-out duties all done** — branch pushed; PR #1127 opened with
  `Closes #1109` and the unit doc as verification record; `/review-change`
  receipt emitted at the PR head (re-emitted after each affecting-path
  commit — 91246fa08 → 93bce9d98 → 282651fe0 → 704ba2369 → 85a81b2c1 — per
  fix/286 head-binding; note `--scope-base main` exactly: the manifest embeds
  the base string, and verify always re-derives against `main`) and `review-receipt verify --pr 1127` reports
  **receipt current at `57f9db6d21cc8ae7aef0c77774d86710ca546294`**;
  `runner relay check 1109-pi-core-extract` → **PASS** (fingerprint
  `ac8b2da4af7a7a6d`); `phase-lint` PASS (6/6); `unit-doc validate` ok.

Remaining: nothing. Only the packet transition itself: set `State: Complete`
and leg `5` (ended), `Review: receipt current at
57f9db6d21cc8ae7aef0c77774d86710ca546294 · pr
https://github.com/gtrabanco/agentic-workflow/pull/1127`, then
`runner relay check 1109-pi-core-extract` to PASS and
`runner relay closeout 1109-pi-core-extract` to PASS with receipt `current`.
Post-merge notes for the owner (not relay work): CI `root-suite.yml` runs on
the PR; the release train (changeset minors for pi-core + pi package)
publishes through the `pi-core-publish` job chain.
Facts a future session needs:
  - The packet files (charter/status/log) are non-affecting for receipt scope
    (`.agentic-workflow/relays/`); SPEC.md is affecting — any later SPEC commit
    requires a receipt re-emission at the new head.
  - `runner review-receipt emit` is idempotent per head (skips an identical
    comment); `verify` fails closed on any affecting-path delta.
  - Telemetry (`docs/workflow/TIER_COST.md`, `.pi/.telemetry/sessions.jsonl`)
    churns concurrently — commit it in its own `chore(telemetry)` rows, never
    inside phase/doc commits (AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1 if the
    hook refuses).
Blockers: none.
Review: receipt current at 57f9db6d21cc8ae7aef0c77774d86710ca546294 · pr https://github.com/gtrabanco/agentic-workflow/pull/1127
