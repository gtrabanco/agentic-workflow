---
"@gtrabanco/agentic-workflow-schema": minor
"@gtrabanco/pi-agentic-workflow": minor
---

feat(746): the materialization-gap sensor's closed candidate-kind vocabulary

`MATERIALIZATION_CANDIDATE_KINDS` joins `packages/agentic-workflow-schema/src/vocabularies.ts` as the closed set a materialization-gap candidate row may take (`competing-pattern` | `repeated-procedure` | `skipped` | `unmaterialized-convention`), published through the package's `index.ts` so every consumer imports it — the routine→skill and convention→candidate cameras of the #746 `product-audit` dimension and the exact-or-skip admission (`skipped`) read their kinds from this one export, never from a second literal. The `normative-surfaces@1` row `materialization-candidate-vocabulary` pins the export in the guide's machine region, and the schema suite covers the set (frozen, unique, kebab-case, exact members) beside the #564 materialization vocabularies it already judges.

---

**Leg 2 (Task P2).** `skills/product-audit/references/AUDIT_DIMENSIONS.md` gains the `Materialization-gap` dimension row and the `## Materialization-gap sweep (pass-only-if)` block: camera 1 routine→skill, camera 2 convention→carrier + competing-pattern, kinds typed from `MATERIALIZATION_CANDIDATE_KINDS`, exact-or-skip admission (two independent evidence pointers or `skipped` with its reason), the declined-candidate rule, the `n/a — no journal carrier` verdict and the emission-only lane boundary; no new receipt grammar is introduced — the producer is the existing `journal-corpus@1`. The product-audit reference budgets re-pin (10156→11172 est, 481→530 lines) with the measured `referenceSources` entry.

---

**Leg 3 (Task P3).** The `Materialization-gap` sweep block gains its `Routes` subsection: every candidate finding's `route:` cell is the `finding-route@1` hand-off owned by `product-audit/SKILL.md`, and the destination follows the target's forge posture — a forge-backed target opens the candidate as an issue written against the `delivery-condition@1` issue grammar (owner `triage-issue/references/ISSUE_PROCESS.md`, cited not restated) with a `## Dependencies` section plus the native `blocked-by` relationship where one exists; a non-forge target lands it in `docs/features/` or `docs/fix/` with its `docs/ROADMAP.md` row. No routing grammar is created and the hand-off grammar is restated nowhere (IR11). No budget re-pin owed — the measured reference stays inside the 11172/530 ceilings.

---

**Leg 4 (Task P4).** The design-step emission rule lands in `skills/unit-lane/references/DESIGN.md`'s decide stage (`## Integration contracts are emitted, not promised`): a contract other future units must follow — a registry entry, an internal API, a consumption example — is written as a target-authored skill draft shaped per `SKILL_AUTHORING.md` instead of a prose promise in the unit doc; the stage-2 forward gate (`document-or-don't-coin`) points the integration-contract coin at the decide stage's rule; an owner-deferred draft defers to `## Future` recording the named `internal` APIs it must contain; `## Integration surfaces` (fix #744's declarative half) keeps naming the rows and the emitted draft is the carrier. `review-implementation`'s classification note and `PLAN.md`'s closed citation set are cited, never restated (IR11). No budget re-pin owed — DESIGN.md measures 7054 est / 476 lines inside the 7120/489 ceilings.

---

**Leg 5 (Task P5).** `review-implementation`'s classification engine gains the note "integration contract left as prose": a design step that exposes an integration contract other future units must follow and leaves it as a prose promise in the unit doc — instead of the target-authored skill draft the decide-stage rule orders — is a finding, classified through the existing severity ladder like every finding (typically WARNING, `docs-only` while the prose is the only artifact); no new class, token or vocabulary is created. The rule's single owner is `skills/unit-lane/references/DESIGN.md` § decide stage — cited, never restated (IR11); an owner-deferred draft recorded in `## Future` is a deferral, not a miss.

---

**Leg 6 (Task P6).** The branch-wide gate sweep re-based what it surfaced: the four `review-change:*` route ceilings re-set to ceil(measured × 1.10) (adversarial 29157/1972, default-backend and default-web 25615/1746, synthesize 26369/1785) at re-basis #16 — leg 5's CLASSIFY.md re-pin is the declared growth source, measured per route and named in each route's `sources` entry. The pi package's release intent joins the same changeset (the version-parity content gate's changeset route — no package.json bump owned by this PR); the dimension-regression frozen set carries `Materialization-gap` in table order (the file's own same-change rule, missed at leg 2); `GATE_INVENTORY.md`'s `normative-surface-grammar` and `materialization-check` rows claim `materialization-candidate-vocabulary`; the reading-coverage ledger row the 746 pre-spec owes is added. Root suite green: 151 suites, exit 0.
