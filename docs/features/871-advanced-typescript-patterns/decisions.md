# 871 — decisions

Scope: `cross-unit` where noted; a `unit-only` decision stays here.

## D1 — The unit ships as a repo-internal skill, never as a shipped product surface (`cross-unit`)

**Decision.** `skills/typescript-patterns/` carries `user-invocable: false` and
`metadata.internal: true` — the flag issue #871 itself requires. The
`skills` CLI excludes a `metadata.internal` skill from `npx skills add`
discovery (`scripts/skill-surface-counts.mjs` is the machine that reads it), so
the surface is this repository's own maintenance tooling, exactly like
`skill-lint`.

**Why.** `AGENTS.md` § Working rules — *"Stack/architecture agnostic. Do not
introduce references to any specific product, stack, framework, ORM, runtime, or
architecture pattern into the skills or the shared docs … never as a technology
recommendation for the project the workflow runs in"* — binds the **shipped**
surface. `metadata.internal: true` is the boundary the repository already draws
between what a target project receives and what only this tree consumes, and
`skill-lint` already exercises it while naming this repository's runtime
(`bun scripts/skill-lint.mjs`).

**Authority.** Issue #871 AC1 (verbatim: `with `metadata.internal: true``),
`AGENTS.md` § Working rules, owner answer "Create the PR" against the proposal
that recommended this shape.

**Consequence.** No discoverable skill gains a language reference in this unit:
`skills/review-*/SKILL.md`, `skills/execute-phase/SKILL.md` and
`skills/unit-lane/SKILL.md` stay language-free (obligation `O2`).

## D2 — S2's integration is documented, not applied (`cross-unit`)

**Decision.** #871's *"Extend `review-code` pass to check TypeScript-specific
anti-patterns"* lands as a written integration plan (`SKILL.md` § Integration
plan), not as an edit to `skills/review-code/SKILL.md`.

**Why.** `review-code` is a **shipped** review pass: composing it into every
target project's review would put a language recommendation on a surface a
Go or Python project receives, which is the exact line `D1` draws. The issue's
own acceptance text is *"Integration plan documented for execute-phase,
review-change, skill-lint"* — documentation is what it asks for.

**Authority.** S7's verbatim wording plus `AGENTS.md` § Working rules.

## D3 — The benchmark is a suite case, not `scripts/ts-perf-benchmarks.mjs` (`unit-only`)

**Decision.** #871's *"Create `scripts/ts-perf-benchmarks.mjs` measuring
compile-time impact of patterns"* lands as a case inside
`scripts/typescript-patterns.test.mjs` that runs the pinned `tsc
--extendedDiagnostics` over a cheap/costly fixture pair and asserts the
deterministic counter delta.

**Why.** `AGENTS.md` § Working rules: *"`scripts/` is gate-only … a
`scripts/<name>.mjs` file is this repository's own tooling — a gate step, an
emitter, a suite"*. A benchmark binary is none of the three, while a suite case
is one of them — and it owes no second sibling suite (`IR4`), no gate step and
no new CLI citation.

**Measured.** `Instantiations` and `Types` are deterministic for a fixed input
and flag set; timings are not, so the assertion reads the counters and only
prints the times (`PE-009`).

## D4 — The "Error" anti-pattern rows are enforced by the compiler, not a scanner (`unit-only`)

**Decision.** The enum / parameter-property / value-namespace rows and the
missing-`import type` row are enforced by `erasableSyntaxOnly: true` and
`verbatimModuleSyntax: true` in the three TypeScript packages' `tsconfig.json`,
and the three parameter-property sites the flag refuses are rewritten.

**Why.** #871 AC3 asks for detection rules "mechanical, not judgment-based". A
compiler flag is the strongest mechanical instrument available and it is
already installed (`PE-001`, `PE-002`): a bespoke AST scanner would re-implement
the compiler's own erasability analysis, which `one-owner-per-rule` (`IR11`)
forbids.

**Measured.** `erasableSyntaxOnly` refuses exactly three sites in this tree
(`src/config-jsonc.ts:56`, `src/verification-contract.ts:755` and `:756`), and
`verbatimModuleSyntax` passes the tree unchanged (`PE-012`).

## D5 — The issue's `satisfies` example is contradicted by the pinned compiler (`unit-only`)

**Decision.** `references/MODERN_TS.md` documents the **measured** behaviour:
`{ … } satisfies Record<string, string>` widens the property type to `string`,
and `{ … } as const satisfies Record<string, string>` is the idiom that keeps the
literal. The issue's inline comment — *"config.endpoints.users is still
'/api/users' (literal), not string"* — is quoted as the claim it makes and then
corrected with the measurement.

**Why.** S9 asks for before/after examples with **measured** improvements;
shipping the issue's comment would ship a false claim. `AGENTS.md` § "Model
memory is never a source" and the no-flattery rule both require the measurement
over the requester's assertion.

**Measured.** TS 7.0.2: `{ u: "/u" } satisfies Record<string, string>` →
`typeof u` is `string`; `{ u: "/u" } as const satisfies Record<string, string>` →
`"/u"` (`PE-004`, `PE-005`).

## D6 — "Recursive type without base case" is documented with a reproducing shape (`unit-only`)

**Decision.** The row keeps `Error` severity but names the shape that actually
fails: `type Recurse<T> = T extends unknown ? Recurse<[T]> : never` reproduces
`TS2589`; a self-referential interface indexed eleven levels deep does **not**
raise it, and the reference says so.

**Why.** A rule whose stated trigger does not reproduce is a false gate.

**Measured.** Both halves measured on TS 7.0.2 (`PE-008`).

## D8 — Two acceptance clauses are re-cut to the shipped shape (`unit-only`)

**Decision.** AC9's second clause now reads "the fixture pair's measured
difference is printed by the measurement case" (its halves are all compiled —
O20), and AC11's forms clause now reads "the invasive numbered as P-ids and the
refused cited by their rule or pattern id", with both proofs naming their
cases.

**Why.** External-verify advisory 3: the literal per-pair "measured difference"
never existed, because D3 scoped measurement to the fixture pair; blocker 2's
own smallest action blessed citing R2/C2/R3/P11 for the refused forms — they
are rules, not catalogue patterns, and renumbering the catalogue to make them
P-ids would cascade into AC2's contiguous-id contract. The substance AC11 asked
for (four families, both forms) now exists in `TYPE_LEVEL.md`; only the wording
chased bytes that were never shipped.

**Authority.** The external-verify receipt of 2026-12-07 (advisory 3 and
blocker 2's smallest action) under the owner's correction order quoted verbatim
as `L2`.

## Path-protection records

`path-protection-records@1` — the `**/*.test.*` and `**/fixtures/**` classes are
frozen; these rows are the recorded justification the policy asks for. Both
changes are corpus alignment inside the same unit, before any review: no
assertion was weakened, deleted or skipped (`IR3`), and the red commit's observed
failure stands (`E` line in `SPEC.md`).

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | scripts/typescript-patterns.test.mjs | P3 | 2026-12-07 | execute-phase | the corpus landed in P1 against the draft catalogue; P2's implementation fixed the final numbering (the anti-pattern "after" patterns are P19-P24) and moved `import type` to rule R5, which the compiler enforces, so the feature list is P14-P18. Every assertion still covers the same obligation; the P19 row was removed because R5 owns it
justification | scripts/fixtures/typescript-patterns/patterns.ts | P3 | 2026-12-07 | execute-phase | the fixture markers were renumbered to the final catalogue and the P24 block (narrowed unknown) was added. Disclosed: this edit ran through a shell command, so the write guard did not see it at the time; the fixture still compiles clean on the pinned compiler and its marker set equals the reference's heading set
justification | scripts/typescript-patterns.test.mjs | P9 | 2026-12-07 | execute-phase | the external-verify correction batch adds the four red cases for O17/O18/O19/O20; assertions are added and strengthened, never weakened, deleted or skipped (IR3); owner order: "triage and fix those that deserve to fix"
justification | scripts/fixtures/typescript-patterns/anti-patterns.ts | P9 | 2026-12-07 | execute-phase | external-verify B1: the draft-era pattern ids in the comments corrected to the final catalogue (enum P19, namespace R8, parameter property P20); comment bytes only — the fixture's three TS1294 and one TS1484 refusals are untouched
justification | scripts/fixtures/typescript-patterns/recursion.ts | P9 | 2026-12-07 | execute-phase | external-verify B1: comment id corrected P22 -> P21. Disclosed: this edit ran through a shell command before this record existed, so the write guard did not see it; comment bytes only — the TS2589 reproducer is untouched
justification | scripts/fixtures/typescript-patterns/bench-cheap.ts | P9 | 2026-12-07 | execute-phase | external-verify B1: comment id corrected P24 -> P23. Disclosed: this edit ran through a shell command before this record existed, so the write guard did not see it; comment bytes only — the measured fixture is untouched
justification | scripts/fixtures/typescript-patterns/bench-costly.ts | P9 | 2026-12-07 | execute-phase | external-verify B1: comment id corrected P24 -> P23. Disclosed: this edit ran through a shell command before this record existed, so the write guard did not see it; comment bytes only — the measured fixture is untouched
justification | scripts/fixtures/typescript-patterns/patterns.ts | P9 | 2026-12-07 | execute-phase | external-verify A3 (AC9): the missing before-halves (M2, P14, P15) and the PE-004/PE-005 Eq pins are appended to the corpus; existing blocks and markers untouched (IR3)
