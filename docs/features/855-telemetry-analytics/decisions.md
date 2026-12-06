# decisions.md — unit 855-telemetry-analytics

## Stage 3 — ask

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
none — no questions: the tracked issue names the deliverables, surfaces and ACs (receipts on each SPEC claim), the owner comment adds the reconstruction items (S9), and the chat turns added the privacy posture (S10/S10a/S14) and the default-in-scope corpus (S13) verbatim; the remaining choices — PR-detection method, anonymity granularity, writer shape, retention — are design-tier and ride the fused design+plan pass, with one per-session no-unit question surfaced at design if the tier-0 receipts cannot settle it
```

## Decisions

```text
D1 | 2026-12-06 | decision | — | human-owner (chat directive, 2026-12-06, verbatim en el Log L7) | este archivo + SPEC `## Log` L7 | **Hold de ejecución**: no se arranca la implementación (ni el fused design+plan pass) hasta que #842 (PR #851, abierta) y #854 (rama fix/854-batch-scheduler-file-overlap-collision, commit b1f522c07, PR aún no abierta) aterricen en main — sus cambios pueden solapar superficies de telemetría/planificador y el owner quiere incorporarlos antes para evitar merge-conflicts | implementar ya y resolver conflictos después (descartada: directiva explícita del owner) | unit-only (la condición es de calendario, no de diseño)
D2 | 2026-12-07 | decision | — | design (S10a/S14: "user must be able to disable certain stats") | planning-obligations O5, O7 | **`tier-cost@3`** = the `@2` column set with any cell allowed to be `null`. `@1`/`@2` keep their accepted shapes byte for byte and no existing ledger is rewritten; this repo's own ledger keeps `@2`. A null cell is the only honest way the ledger can say "this stat is absent" — `0` reads as measured. | widen `@2` in place (refused: it silently changes a published grammar's row shape, AI-001); keep `@2` and project absence to `0` (refused: AC16 forbids a zero that reads as measured)
D3 | 2026-12-07 | decision | — | design (S13/S14 + issue "Surfaces") | planning-obligations O1, O2 | **Sample widening is additive at the end**: eleven fields appended after `source` — `provider`, `pr`, `issue`, `title`, `started_at`, `ended_at`, `duration_ms`, `subcommands`, `skills`, `tools`, `mcps`. Existing columns keep their positions, so a `@1`/`@2` ledger keeps being written from a wider sample (PE-003). | insert identity fields beside `unit` (refused: it renumbers every published column); a second accumulator/store (refused: two truths, #504's one-home rule)
D4 | 2026-12-07 | decision | — | design (workspace A1 refined, SPEC NFR "no new spawn in the hot path") | planning-obligations O14 | **PR identity resolves offline only**: the branch name shapes `pull/<n>`, `pr/<n>`, `pr-<n>`; anything else leaves `pr: null`. No `gh` call and no network spawn at `session_start` — a session must never wait on a forge. | `gh pr view` at `session_start` (refused: a network call in the hot path, and a slow forge would stall every session — the NFR forbids it); guessing the PR from the issue number (refused: an issue is not a PR)
D5 | 2026-12-07 | decision | — | design (S10a/S14/AC16) | planning-obligations O5, O16, O21 | **Absence is `null`, never `0` or `""`**: an individually disabled param, and a value the session honestly could not observe, are both `null` in the sample and in every projection (ledger cell, JSONL line, query answer, export cell, writer payload). A measured zero stays `0`. | omit the key in JSONL (refused: every consumer would need a special case, and `appendJsonlSample`'s whole-field contract exists to prevent that)
D6 | 2026-12-07 | decision | — | design (S10a/S14: "write their own wrapper to externalize") | planning-obligations O6, O16 | **The external writer is `telemetry.writer = { command, args } | null`**, spawned with `execFile` (no shell), receiving one JSON line of the post-opt-out sample on stdin. Additive beside ledger/JSONL, off unless declared, and a failure rides the existing sink-error channel (one report per sink per session). | a shell string (refused: shell interpolation over an operator value is an injection surface for no gain); an in-repo HTTP client (refused: a network dependency in the emission path)
D7 | 2026-12-07 | decision | — | design (S11/AC8) | planning-obligations O17 | **Auto-reconstruct at `session_start`, latched once per extension instance**, only when telemetry is enabled, `telemetry.autoReconstruct` is not `false`, and the ledger carries zero data rows. It merges into the JSONL and the ledger through the #624 merge (dedup by session id) and reports a failure instead of throwing; it never commits (the teardown commit owns that). | a daemon/background job (refused: a second process outside the session's lifetime, and #727 already owns committing); reconstructing on every start (refused: the empty-ledger condition is the ask)
D8 | 2026-12-07 | decision | — | design (S5: "Export telemetry reading/filtering functions from @gtrabanco/agentic-workflow") | planning-obligations O11 | **The crate gains `main` + `exports`**: `.` → `./src/telemetry/index.mjs`, `./src/*` → `./src/*` (keeps the 20+ deep imports the pi package and the docs already use resolvable, PE-005), `./package.json` → itself. No existing import path changes. | a new package for the library (refused: the ask names this package); no `exports` and a `main` only (refused: `main` alone does not make a bare specifier resolve under `type: module` for a consumer that imports the subpaths a subpath-less package hides)
```

## Assumptions

| id | date | assumption | correctable |
|---|---|---|---|
| A1 | 2026-12-06 | PR detection tries the offline methods first (branch-name patterns, then `gh` when the project has it); a network-less project gets an absent PR, never a guessed zero or a hung session | closed by D4 (2026-12-07): offline only — no `gh` call in the hot path |

## Reviewer brief

| Asked | Resolution |
|---|---|
| none — every question was settled by the tracked issue, the owner comment or the chat turns (receipts in the SPEC's Specs section) | — |
