# Baton — 963-relay-crate-ownership

State: Active
Legs: 1 → 2
Location: branch `feat/963-relay-pi-package` @ ab63831b0 (local; not pushed)
Phase: P2
Progress: P1 is complete and committed — `RELAY_SEAMS` is now `ask | inline | relays | never` with `RELAY_SEAM_DEFAULT = "relays"`, `RELAY_TRANSPORTS` (`auto | subagent | pi-web`) + `RELAY_TRANSPORT_DEFAULT` + `normalizeRelayTransport` are published from `packages/agentic-workflow-schema/src/config.ts` and re-exported through `src/index.ts`, the `relay` config section carries the `transport` key beside `seam`, `config.schema.json` is regenerated, and `.changeset/963-relay-crate-ownership.md` declares `@gtrabanco/agentic-workflow-schema: minor` (red-first: suite commit bbce80aa6 observed failing on the missing export, implementation e4119f69e observed green). Leg 1 also wrote the unit doc's E11–E13 rows and the `## Next` block (ab63831b0).
Evidence: `docs/features/963-relay-crate-ownership/SPEC.md` · its `## Log` E1–E13 lines, never copied here
Gaps: P2–P8 unexecuted. Two reds are known and owned, never new findings: `packages/agentic-workflow/test/relay-route.test.mjs` has 4 failures in its old two-value seam contract (the P3 re-pin: the `SEAM` regex at `:97` and the `absent = ask` assertions at `:116`, `:135`, `:152`, `:160`, `:278`), and `packages/agentic-workflow/test/doc.structure.test.mjs`'s `owner parity (S11) > classifies the same headings as the markdown tree, on every tracked document` case timed out under the 120s suite bound before this leg touched P1 — pre-existing, recorded so a gate run's red is not mistaken for P1's. The review leg (coherence review, attempt 1 of 3) follows the last phase's leg.
Checks: schema `bun run test` exit 0 (1228 pass / 0 fail, 66 files) · pi package `bun run test` exit 0 (1360 pass / 0 fail, 111 files) · `bun scripts/lint-changeset.mjs .changeset/963-relay-crate-ownership.md` exit 0 (`ok`) · `runner unit-doc 963-relay-crate-ownership validate` exit 0 (`ok: true, violations: []`) · `runner phase-lint docs/features/963-relay-crate-ownership/SPEC.md` exit 0 (PASS, fingerprint unchanged) · `runner test-impact --base 43f3afeab` → `targeted`, 9 suites, 8 green (the 9th is the pi `bun run test` leg)
Review: pending
Blockers: none
