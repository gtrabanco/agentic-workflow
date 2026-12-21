# Charter — 1045-typescript-crate-conversion

Goal: execute unit [1045-typescript-crate-conversion](../../../docs/features/1045-typescript-crate-conversion/SPEC.md) — convert the first-party JavaScript frontier (~769 .mjs files / ~257k LOC: crate src+bin+tests, scripts/, tests/, all packages' test suites, 13 strays) to strict TypeScript, then measure and improve runtime with the #1011 AOT benchmark harness.

Finish line: the unit doc's `## Acceptance criteria` (AC1–AC8, hash `39dc04f8cb06565fce97f2565140fcd21bf3744d6143670679d26a3c319fcd12` at triage) all evidenced in the unit doc.

Scope boundaries: the unit doc's `## Non-goals` (referenced, not restated). The plan (21 phases + release settle) is the unit doc's `## Tasks` — the only step list; a leg runs exactly one `P<n>` per the router's cursor.
