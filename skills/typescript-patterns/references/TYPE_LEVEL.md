# Type-level programming (patterns P1–P13)

> Companion to `skills/typescript-patterns/SKILL.md`. Every pattern here has a
> compiled block in `scripts/fixtures/typescript-patterns/patterns.ts` — the
> fixture is the proof, this page is the reasoning. Every claim was measured on
> the pinned compiler (TypeScript 7.0.2, `PE-001`), never carried from memory.

## Conditional types

✅ Invasive — P1–P4: a basic conditional, a distributive one over a union, an
`infer` extraction and a tail-recursive accumulator, each with its cost note
below.
❌ Deeply nested conditionals (>3 levels) — break the nesting into named
components (rule R2 of the anti-pattern table); conditionals in hot paths — a
constraint is instantiated per call site, so keep it shallow and move the
branch into a named type (rule C2).

### P1 — Basic conditional type

`T extends U ? X : Y` is the base form. It reads as a question about
assignability, not equality: `IsString<"x">` is `true`, and any `T` assignable to
`string` answers `true`.

**Cost.** One instantiation per query, cached per `(T, U)` pair. Cheap, and the
right first tool for a boolean or a two-way branch.

### P2 — Distributive conditional over a union

A **naked** type parameter distributes: `Boxed<"a" | "b">` becomes
`{ value: "a" } | { value: "b" }` — one instantiation per member.

**Cost.** Linear in the union's size. Wrap the parameter in a tuple
(`[T] extends [U]`) to stop distribution when the union is meant to be checked as
a whole.

### P3 — `infer` extraction

`T extends readonly (infer E)[] ? E : never` names the member instead of
restating the type. It is the readable alternative to a chain of indexed access
types.

**Cost.** One instantiation. Prefer it to `T[number]` when the container may be a
tuple, where `[number]` is wider than intended.

### P4 — Tail-recursive accumulator

Accumulate in a defaulted type parameter and recurse in **tail position**
(`Acc["length"] extends N ? Acc : Repeat<T, N, readonly [...Acc, T]>`): the
compiler reuses the frame, so the depth limit is not charged. The fixture walks
to 40 elements.

**Cost.** Linear, but with a constant far below a non-tail recursion of the same
depth. This is the pattern behind every "tuple of length N" helper.

## Mapped types

✅ Invasive — P5–P8: identity maps over `keyof`, key remapping with the `as`
clause (TS 4.1+), modifier propagation and template-literal keys, each with its
cost note below.
❌ Overly complex mappings — prefer the built-in utility types: a hand-written
mapping that outgrows its source is the shadow copy `P11` and the skill's
second rule refuse.

### P5 — Mapped type over `keyof`

`{ [K in keyof T]: T[K] }` is the identity map and the base of every transform.
If a hand-written mapping names more than three keys, it is a mapped type that
has not been written yet.

**Cost.** One instantiation per key, so it is linear in the *key count*, not the
value's size.

### P6 — Key remapping with `as`

`{ [K in keyof T & string as `get${Capitalize<K>}`]: () => T[K] }` renames while
mapping. The `& string` is not decoration: a `keyof T` that includes a symbol or
number cannot enter a template literal.

**Cost.** Same as P5 plus the string manipulation, which is linear in the key
length.

### P7 — Modifier propagation

`readonly` adds immutability; `-?` removes optionality; `?` adds it back. The
modifier is part of the mapping, so the transform states the intent instead of
relying on what the source type happened to carry.

**Cost.** Free — modifiers are flags on the mapped member, not new types.

### P8 — Template-literal keys

`{ [K in `on${"Click" | "Hover"}`]: () => void }` generates the key set from a
union of literals. Reach for it when a naming convention is the contract.

**Cost.** The key space is the product of the literal unions, so two unions of
ten generate a hundred members. That is `P23`'s problem in disguise.

## Recursive types

✅ Invasive — P9–P10: a data-shaped recursive value type that terminates on its
own shape, and a bounded deep transform whose explicit depth is the termination
proof, each with its cost note below.
❌ Unbounded recursion and recursive types without termination guarantees — R3
reproduces the refusal as `TS2589` from `recursion.ts`; carry an explicit bound
(`P10`, `P21`) instead.

### P9 — Depth-limited recursive value type

A recursive value type (`JsonValue`) terminates because the recursion passes
through an array or an object — the recursion is data-shaped, not type-shaped.
The depth limit is the runtime's, not the compiler's.

**Cost.** Declaration only; no instantiation until a value uses it.

### P10 — Bounded deep transform

`DeepReadonly<T, D>` carries an explicit depth (`Prev` is the step-down table) and
stops at `0`. The bound is the difference between a transform that compiles in
milliseconds and one that instantiates until the compiler gives up (`P21`).

**Cost.** Multiplicative in depth × member count. Measure before raising the
default.

## Utility type composition

✅ Invasive — P11–P12: the built-ins (`Partial`, `Pick`, `Omit`, …) composed,
and the advanced derivations (`Awaited`, `ReturnType`, `Parameters`,
`InstanceType`), each with its cost note below.
❌ Reimplementing built-ins — always prefer the standard library: a
hand-written equivalent is a shadow copy that drifts (`P11`).

### P11 — Built-in utility composition

`Partial`, `Required`, `Readonly`, `Record`, `Pick`, `Omit`, `Exclude`, `Extract`
compose: `Partial<Pick<User, "name" | "email">>` is a patch type with no
hand-written members.

**Cost.** Each built-in is a mapped or conditional type; composing two is two
instantiations. Re-implementing one is a shadow copy of the standard library —
refused (`S11`, the issue's own `❌ Reimplementing built-ins` row).

### P12 — The advanced built-ins

`Awaited<ReturnType<F>>`, `Parameters<F>`, `ThisParameterType<F>`,
`InstanceType<C>` derive a type from a value instead of restating it. A signature
change then moves both sides at once.

**Cost.** One instantiation each. `ReturnType` on an overloaded function answers
the last overload — the one case where the built-in surprises.

## Discriminated union narrowing

### P13 — Discriminated union narrowing

A union of `{ kind: "add" } | { kind: "remove" }` narrows by tag, so the switch
that handles it is exhaustive-checkable (`never` in the default branch). This is
the replacement for the giant union of `P23`: the tag is the identity, and the
member set stays small.

**Cost.** No instantiation; the cost avoided is the one `P23` measures.
