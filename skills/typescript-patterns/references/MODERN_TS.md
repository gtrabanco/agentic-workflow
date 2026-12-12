# Modern TypeScript (patterns P14–P18)

> Companion to `skills/typescript-patterns/SKILL.md`. Each entry states the
> feature, the version floor it needs, and the measured behaviour on the pinned
> compiler (`TypeScript 7.0.2`, `PE-001`). The floor says the oldest compiler
> that accepts the syntax; the measurement says what this repository's compiler
> actually does with it, which is not always what the feature's headline claims
> (`PE-004`).
>
> The fixture that compiles every pattern below is
> `scripts/fixtures/typescript-patterns/patterns.ts`; a feature whose fixture
> stops compiling reds the suite.
>
> **Baseline: TS 5.5+.** Every floor below is at most 5.5, so a project on
> TS 5.5 or newer meets every documented feature without an exception; an older
> compiler meets the features whose floors it passes (S17, with `PE-014` keeping
> the re-measure open).

### P14 — `satisfies` validates without annotating

Version floor: TS 4.9

`const routes = { users: "/api/users" } satisfies Record<string, string>` checks
the shape at the declaration site while keeping the object's own key set — an
annotation (`: Record<string, string>`) would widen the key set to every string.

**Measured caveat (`PE-004`).** `satisfies` supplies a *contextual type*, so a
property whose target is the wider primitive also **widens**:
`routes.users` is `string`, not `"/api/users"`. The feature's common one-line
summary ("keeps the literal") is true only of the key set. When the literals
matter, use `P15`.

```ts
// Before — the annotation erases the key set.
const before: Record<string, string> = { users: "/api/users", posts: "/api/posts" };
before.unknownKey; // no error: any string is a key
// After — the shape is validated, the keys survive.
const after = { users: "/api/users", posts: "/api/posts" } satisfies Record<string, string>;
after.unknownKey; // TS2339: the key does not exist
```

### P15 — `as const satisfies` keeps the literals *and* validates

Version floor: TS 4.9

`as const` freezes the literal types; `satisfies` then validates the frozen shape.
Measured (`PE-005`): `{ users: "/api/users" } as const satisfies Record<string, string>`
answers the property as `"/api/users"`, and the shape check still refuses a
non-string member.

```ts
// Before — widened, so a route constant cannot be used where a literal is required.
const url = { users: "/api/users" } satisfies Record<string, string>;
route(url.users); // string, not "/api/users"
// After
const uurl = { users: "/api/users" } as const satisfies Record<string, string>;
route(uurl.users); // "/api/users"
```

**Rule.** A literal that later serves as a key, a route or a discriminant is
`as const satisfies`; a shape that only needs validating is bare `satisfies`.

### P16 — `const` type parameters infer literals at the call site

Version floor: TS 5.0

`function tupleOf<const T extends readonly string[]>(...values: T): T` infers the
tuple of literals instead of `string[]`, without the caller writing `as const`.
The result is a **readonly** tuple — a mutable annotation is a `TS4104` refusal,
which is the feature working as designed.

**Cost.** None at runtime; the type parameter only changes inference. Use it on
builders and route tables, never to paper over a signature the caller should
have annotated.

### P17 — Inferred type predicates

Version floor: TS 5.5

`values.filter((value) => typeof value === "string")` answers `string[]` with no
written `value is string` (`PE-006`). The inference reads the body's own
narrowing operations — `typeof`, `instanceof`, `in`, and comparison against a
literal.

**Bound.** A compound test the compiler cannot express as a predicate (a shape
check across several properties) still needs the written annotation; the feature
removes boilerplate, it does not replace every guard.

### P18 — `using` declarations

Version floor: TS 5.2

`using handle = acquire()` disposes at the end of the enclosing scope, in reverse
order, including on an exception path. The binding needs a `[Symbol.dispose]`
method on the value.

**Measured caveat (`PE-007`).** The compile needs the `esnext.disposable` library
(or `esnext`). Without it the failure is `TS2318 Cannot find global type
'Disposable'` plus `TS2550` on `Symbol.dispose` — a configuration error that
reads like a language error, so check `lib` first when `using` is refused.

```jsonc
// tsconfig.json — the library entry the feature needs.
{ "compilerOptions": { "lib": ["es2022", "esnext.disposable"] } }
```

**Rule.** Prefer `using` to a `try/finally` whose only body is the cleanup: the
scope becomes the lifetime, and a forgotten `finally` stops being possible.
