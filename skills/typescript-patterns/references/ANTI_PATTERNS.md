# Anti-patterns and migrations (patterns P19–P24)

> Companion to `skills/typescript-patterns/SKILL.md`. This page owns the two machine blocks the suite reads (the rule table and the
> compile-time rules), the migration guide and the six "after" patterns. Every `materialized:`
> state names a detector this repository actually runs, and the suite refuses a
> state token it cannot resolve, so a rule with no instrument cannot enter the
> table by prose alone.

## The rule table

```text
anti-pattern-rules@1
id | pattern | detection-rule | severity | state
R1 | union type with >100 members | AST scan of type aliases | Warning | manual: a type's price is not decidable from its bytes; bench-costly.ts measures the shape instead (P23)
R2 | conditional type nested >3 levels | depth analysis of type expressions | Warning | manual: no offline byte check separates depth 3 from depth 4 without a parser, so the reference states the rule and the review reads it
R3 | recursive type without a base case | cycle detection in type graph | Error | materialized:suite:recursion
R4 | as any usage | direct pattern match | Warning | materialized:suite:as-any-budget
R5 | missing import type for type-only imports | import statement inspection | Info | materialized:bun-check:verbatimModuleSyntax
R6 | enum usage (incompatible with type stripping) | enum declaration detection | Error | materialized:bun-check:erasableSyntaxOnly
R7 | parameter properties (not erasable) | constructor parameter inspection | Error | materialized:bun-check:erasableSyntaxOnly
R8 | value namespaces (not erasable) | namespace declaration check | Error | materialized:bun-check:erasableSyntaxOnly
```

**What each state means.** The `state` cell is `<kind>` or `<kind>:<token>`:
`materialized:bun-check:<flag>` is enforced by that flag in
all three TypeScript packages' `tsconfig.json`, read by the tree's shipped
checker (`bun check`, the D9 zero-typescript state — the tree no longer installs
a `typescript` package). `materialized:suite:recursion`
is the `recursion.ts` fixture, refused with `TS5114`. `materialized:
suite:as-any-budget` is the pinned count: exactly two sites, both in
`packages/agentic-workflow-schema/src/index.ts` — a third one reds the suite
instead of entering the tree quietly. `manual:` rows name the reason no offline
check decides them, which is an answer, never a deferral.

## The compile-time rules

```text
compile-time-rules@1
id | rule | guidance
C1 | giant union types (>100 members) | a union over ~100 members pays per member at every instantiation; use a keyed record (P23) or a discriminated union (P13)
C2 | complex conditional types in generic constraints | a constraint is instantiated per call site; keep the constraint shallow and move the branch into a named type
C3 | deep recursive type computations | carry an explicit depth bound (P10, P21) and state it in the type's own parameters
C4 | project references for large codebases | a referenced project compiles once and is consumed as declarations, so an unchanged project is not re-checked
C5 | explicit exports | a wildcard export pulls the whole module graph into the declaration file; export the names
C6 | avoid global type declarations | a global declaration is visible to every file, so it lengthens every check; keep types module-scoped and import them
```

C1's measurement, from this repository's own fixture pair:

```text
4-member keyed record   → queries 40, files 59
200-member key union    → queries 309, files 59
```

Reproduce it with `bun test tests/typescript-patterns.test.ts`. The counters
repeat byte for byte; the wall-clock times do not, which is why the suite asserts
the counters and only prints the times (`PE-009`). `queries` and `files` are the
`bun check --timing` counters the zero-typescript tree ships (fix 1042, D9); the
former `Instantiations`/`Types` counters retired with the pinned `tsc` that
printed them, and the ordering they measured — the two-hundred-member union
costs more than the four-member record — is what the suite still asserts.

## The migration guide

### M1 — Enum to an `as const` object

Rule: `P19`. Detector: `R6` (`erasableSyntaxOnly`).

An `enum` emits runtime code, so a type-stripping runtime cannot execute the
file. The object form is erasable, gives the same member access and yields a
union type for the same name.

Before:

```ts
enum Level { Low, High }
const level: Level = Level.Low;
```

After:

```ts
const Level = { Low: "low", High: "high" } as const;
type Level = (typeof Level)[keyof typeof Level];
const level: Level = Level.Low;
```

The numeric form (`Low, High` → `0, 1`) is the one loss: an `as const` object
carries strings. Prefer strings — a numeric enum's members are interchangeable
with any number, which is the unsafety the migration removes.

### M2 — Assertion to `satisfies` plus a guard

Rule: `P14`, `P15`. Detector: `R4` (the `as any` budget) and review.

`as T` tells the compiler to stop checking. `satisfies T` checks the same shape
without silencing the result, and a type guard is what narrows a value whose
shape is only known at runtime.

Before:

```ts
const config = load() as { contract: string };
export const id = (value as any).contract;
```

After:

```ts
const config = load() satisfies { contract: string };
const contract = (value: unknown): string =>
  typeof value === "object" && value !== null && typeof (value as { contract?: unknown }).contract === "string"
    ? ((value as { contract: string }).contract)
    : "unreadable";
```

### M3 — Deep recursion to a bounded transform

Rule: `P21`. Detector: `R3` (the `recursion.ts` fixture, `TS5114`).

An unbounded recursion compiles until the compiler meets the shape that eagerly
expands it, then fails with `TS5114: Instantiations of type 'Recurse' appear
infinitely circular.` (TypeScript 7.1.2 re-coded the refusal; 7.0.2 answered
`TS2589: Type instantiation is excessively deep and possibly infinite`). A depth
parameter makes the bound explicit and the cost predictable.

Before:

```ts
type Recurse<T> = T extends unknown ? Recurse<[T]> : never; // TS5114
```

After:

```ts
type Unfold<T extends readonly unknown[], Limit extends number> =
  T["length"] extends Limit ? T : Unfold<readonly [...T, T["length"]], Limit>;
type Sixty = Unfold<readonly [], 60>; // compiles: the bound is the termination proof
```

Both halves are fixtures: `recursion.ts` is refused, `patterns.ts`'s `P21`
compiles. A rule whose "before" does not reproduce is a false gate, which is why
the table's `Error` severity for `R3` names the reproducing shape and not "any
recursive type" (`PE-008`, `D6`).

## The patterns

### P19 — An `as const` object instead of an enum

Erasable, string-valued, and the derived union (`(typeof S)[keyof typeof S]`) is
a real type. Member access is unchanged, so the migration is mechanical (M1).

**Cost.** None: the object is one runtime constant, the union is free.

### P20 — Explicit readonly fields instead of a parameter property

`constructor(private readonly text: string)` is not erasable (`R7`). Declare the
field and assign in the body: the compile result is identical and the class
survives type stripping.

**Cost.** Two lines per field. Nothing at runtime.

### P21 — Bounded recursion instead of an unbounded walk

Carry the limit as a type parameter and stop on `T["length"] extends Limit`. The
bound is visible at the call site, which is the whole point: the reader knows
where the instantiation ends (M3).

**Cost.** One instantiation per step, capped by the bound.

### P22 — A branded type instead of a bare string

`type UserId = string & { readonly __brand: "UserId" }` makes two string-shaped
identifiers incompatible without a runtime wrapper. The brand is erased, so the
value is still a string at runtime.

**Cost.** Zero runtime, one intersection per use. The single assertion
(`raw as UserId`) belongs at the boundary that validated the string.

### P23 — A keyed record instead of a hundred-member union

`Record<Keys, Node>` compiles once per key set; a union of a hundred key literals
is re-instantiated by every distributive type that touches it. The measurement
above (C1) is the delta on this repository's compiler.

**Cost.** The key set becomes data (a `const` array or an object), so the
exhaustiveness check moves from the union to the record's key type.

### P24 — A narrowed `unknown` instead of an `as any` escape

`as any` disables checking on the whole expression and its result. `unknown`
plus a `typeof` guard keeps the check and narrows only what was verified —
`p24read` in the fixture is the shape: refuse the non-object, test the property,
then name the type.

**Cost.** One branch per property. It is the only form of the three that keeps
the compiler's help after the boundary.

## The `as any` budget

The tree carries exactly two `as any` sites, both in
`packages/agentic-workflow-schema/src/index.ts` (`:2664`, `:2903`). They are the
declared budget, not a licence: the suite pins the count and the file, so a third
site is a red suite. Rewriting them is a separate unit — this one neither
blesses them silently nor treats a clean-tree claim it cannot make.
