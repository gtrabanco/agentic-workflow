# 859-cli-extension-registry — decisions

Append-only `open-questions@1` rows; a row never edits, it appends its
`decision`. Grammar owner: `skills/orchestration-envelope/references/TURN_CONTRACT.md`.

```text
open-questions@1
open-question | search-receipt | options | decision
```

| open-question | search-receipt | options | decision |
|---|---|---|---|
| Q1: How should the unit execute — Relay legs or inline `/execute-phase`? | `unit-route --triage 859` printed `relay: bootstrap-needed` + `relay-seam: ask` (E3, SPEC `## Triaged steps`) | relay legs · inline · relay delegated | **Relay legs** — owner's answer, 2026-12-07 (form `a19854af`). Packet `.agentic-workflow/relays/859-cli-extension-registry/`, legs 1–6 = P1–P6, leg 7 = coherence review |
| Q2: Where do extensions declare themselves? | `ls .agentic-workflow` — carriers live there; `docs/workflow/CONFIG.md` § Files and scopes owns the config mechanics (#427) | disk dir + config consent · config-only · disk-only incl. consent | **Disk dir + config consent** — `.agentic-workflow/extensions/<name>/` with the unified config base section holding enablement/consent. Owner's answer 2026-12-07 |
| Q3: Which package owns the versioned, typed contract? | `packages/agentic-workflow-schema/package.json` exports map + `dist/index.d.ts` observed; the crate ships no exports and no TS | schema package owns types · hand-maintained `.d.ts` in the crate | **Schema package owns the types** — descriptor contract, envelope types, validation; the crate re-exports typed. Owner's answer 2026-12-07 |
| Q4: Does this unit also widen the pi `agentic_workflow_run` tool surface? | issue #859 §Proposed shape 6 ("Compose with the platforms… #802's factory") | defer to #802 · include the pi tool now | **Deferred to #802's composition** — no second ad-hoc schema pass in this unit. Owner's answer 2026-12-07 |
| Q5: What ships as the first extension consumer? | issue GOs; issue §Proposed shape 1 ("a `command` — a new subcommand") | core only · core + one in-repo consumer | **Core + one in-repo consumer** — the demo extension plus one dogfooding consumer of the registry in this unit. Owner's answer 2026-12-07 |

## Path-protection records

Append-only `path-protection-records@1` rows (owner:
`skills/orchestration-envelope/references/TURN_CONTRACT.md` § Path-protection
checkpoint). One block per phase that touched a protected path; a row is never
edited, and a new need is a new row.

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | packages/agentic-workflow/test/runner.extensions.test.mjs | P2 | 2026-12-07 | execute-phase | the phase's own suite first grew its red-first commit (06d0e8312) and then its repair in the same phase; the second touch fixes two assertions this leg authored hours earlier (a `/9/` pattern that stood for the supported version, and a fixture default that could not express "absent"), never a pre-existing case and never a relaxation — E10/E11 are the runs
justification | packages/agentic-workflow-schema/test/config-contract.test.mjs | P2 | 2026-12-07 | execute-phase | the base section list this suite pins gains the `extensions` row the schema package now publishes; the assertion is strengthened in place (same deepEqual, one more declared section), never weakened
justification | scripts/cli-coverage.test.mjs | P2 | 2026-12-07 | execute-phase | unchanged by this leg — the file enters the range through the P1 repair that re-pointed it at the shipped table's new home and is listed here because the checkpoint re-reads the whole unit range from the unit base
justification | packages/agentic-workflow/test/cli.surface.test.mjs | P2 | 2026-12-07 | execute-phase | unchanged by this leg — it enters the range through P1's README/usage parity re-pin and is listed for the same range reason
justification | packages/agentic-workflow/test/doctor.cli.test.mjs | P2 | 2026-12-07 | execute-phase | unchanged by this leg — it enters the range through P1 and is listed for the same range reason
justification | packages/agentic-workflow/test/quality-metrics.cli.test.mjs | P2 | 2026-12-07 | execute-phase | unchanged by this leg — it enters the range through P1 and is listed for the same range reason
justification | scripts/lane-era-lineage.test.mjs | P3 | 2026-12-07 | execute-phase | the case pins that the pi package's planLedger guard imports the unit-lineage module "instead of a second obligations reader"; the specifier it asserts is the deep path this phase deletes, so the regex is re-pointed at the mapped name in the same change — same obligation, same strength, no assertion relaxed (IR3, AC3)
justification | scripts/local-gate.test.mjs | P3 | 2026-12-07 | execute-phase | comment prose only: the guard's own note cited the deep-import shape it protects; the wording names the mapped form now. No case line, expectation or assertion changed
justification | packages/agentic-workflow/test/runner.exports.test.mjs | P3 | 2026-12-07 | execute-phase | the phase's own new suite, authored hours earlier in this same leg: the twin-parser regex learned the pre-existing twins' `export const/function` style beside the `export declare` one, so the case can read every mapped module. The change strengthens the comparison (it now covers the five twins the crate already shipped) and the `./runner/resolve` row gained the twin it was missing; no assertion was relaxed, skipped or removed
justification | packages/pi-agentic-workflow/test/auto-log-session-parity.test.mjs,packages/pi-agentic-workflow/test/auto-log-session-wiring.test.mjs,packages/pi-agentic-workflow/test/auto-log-session.test.mjs,packages/pi-agentic-workflow/test/embed-profile-default-on.test.mjs,packages/pi-agentic-workflow/test/embed-profile-e2e.test.mjs,packages/pi-agentic-workflow/test/log-session-command.test.mjs,packages/pi-agentic-workflow/test/log-session-invocation.test.mjs,packages/pi-agentic-workflow/test/runner-description-parity.test.mjs | P3 | 2026-12-07 | execute-phase | 12 lines, all import specifiers: `…/src/<module>.mjs` → the mapped `…/<module>` form the phase's exports map requires (`git diff --cached -U0` pasted in the Log's L4 line). The map blocks the old shape at resolution time, so every consumer — the package's own suites included — must move in the same change. No case, expectation, assertion or fixture was edited; the suites were re-run green (E23)
justification | packages/agentic-workflow/test/cli.surface.test.mjs | P4 | 2026-12-07 | execute-phase | the observation became hermetic, never weaker: `OBSERVED` now spawns the bin in a fresh temporary project (`observeInFreshProject`) instead of the developer's checkout. This checkout consents to its own extension (D6, `.pi/agentic-workflow.jsonc`), so the ambient run listed `surface-report` in the generated usage line and compared the crate README's shipped tokens against this workspace's consent list. The assertion is unchanged and its input is now the product's surface; the two `README` parity cases and the `HELP_NAMES`/`OBSERVED` comparison strengthened by becoming independent of any project configuration
justification | packages/agentic-workflow/test/runner.exports.test.mjs | P4 | 2026-12-07 | execute-phase | `ROOT_NAMES` gained exactly the three names the barrel now publishes (`deferredToolSpecs`, `hasDeferredTool`, `EXTENSION_TOOL_ERROR_SCHEMA`) — the visible suite edit this surface is designed to require ("widening the public API is a suite edit, visible in review"). No case was removed, skipped or relaxed; EXP-5's deepEqual is the same assertion over a longer list
justification | scripts/single-repo-leaks.test.mjs | P4 | 2026-12-07 | execute-phase | `published()` now spawns `help --json` in a fresh temporary project rather than the checkout, for the same ambient-input class as the crate's parity suite: the census measures the **shipped** CLI surface, and this checkout's own extension row is not the product's to declare. The assertion (`declared.rows` vs `published()`) is unchanged and its input is now hermetic; the producer's own cases (S10) were untouched
```
