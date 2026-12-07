// P1 — basic conditional type.
// A conditional distributes over a naked type parameter: `T extends U ? X : Y`.
type IsString<T> = T extends string ? true : false;
declare const p1a: IsString<"x">;
declare const p1b: IsString<1>;
export const p1: [true, false] = [p1a, p1b];

// P2 — distributive conditional over a union.
// A naked parameter distributes across the union's members, one instantiation each.
type Boxed<T> = T extends unknown ? { value: T } : never;
declare const p2: [Boxed<"a">, Boxed<"a" | "b">];
export const p2shape: ["a", "a" | "b"] = [p2[0].value, p2[1].value];

// P3 — `infer` extraction: pull a member out of a type without naming it twice.
type ElementOf<T> = T extends readonly (infer E)[] ? E : never;
declare const p3: ElementOf<readonly [1, 2]>;
export const p3value: 1 | 2 = p3;

// P4 — tail-recursive accumulator.
// A tail-position recursion is not charged against the instantiation depth limit.
type Repeat<T, N extends number, Acc extends readonly T[] = []> =
  Acc["length"] extends N ? Acc : Repeat<T, N, readonly [...Acc, T]>;
declare const p4: Repeat<"x", 40>;
export const p4length: 40 = p4.length;

// P5 — mapped type over `keyof`.
type Mapped<T> = { [K in keyof T]: T[K] };
declare const p5: Mapped<{ id: string }>;
export const p5id: string = p5.id;

// P6 — key remapping with the `as` clause.
type Getters<T> = { [K in keyof T & string as `get${Capitalize<K>}`]: () => T[K] };
declare const p6: Getters<{ id: string }>;
export const p6id: string = p6.getId();

// P7 — modifier propagation: `readonly` added, optionality removed by `-?`.
type Frozen<T> = { readonly [K in keyof T]-?: T[K] };
declare const p7: Frozen<{ id?: string }>;
export const p7id: string = p7.id;

// P8 — template-literal keys.
type Handlers = { [K in `on${"Click" | "Hover"}`]: () => void };
declare const p8: Handlers;
export const p8both: [() => void, () => void] = [p8.onClick, p8.onHover];

// P9 — depth-limited recursive value type.
type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };
declare const p9: JsonValue;
export const p9doc: JsonValue = { a: [1, "x", null], b: { c: true } };

// P10 — bounded deep-readonly, with the depth spelled out.
type Prev = [never, 0, 1, 2, 3, 4, 5];
type DeepReadonly<T, D extends number = 5> =
  D extends 0 ? T : { readonly [K in keyof T]: DeepReadonly<T[K], Prev[D]> };
declare const p10: DeepReadonly<{ a: { b: { c: string } } }>;
export const p10c: string = p10.a.b.c;

// P11 — built-in utility composition instead of a hand-rolled equivalent.
interface User { id: string; name: string; email: string }
declare const p11patch: Partial<Pick<User, "name" | "email">>;
declare const p11public: Omit<User, "email">;
declare function p11record(ids: readonly ("a" | "b")[]): Record<"a" | "b", string>;
export const p11: [typeof p11patch, typeof p11public, typeof p11record] = [p11patch, p11public, p11record];

// P12 — the advanced built-ins: Awaited, ReturnType, Parameters, InstanceType.
declare function loader(): Promise<{ id: string }>;
declare function accept(a: string, b: number): void;
class Store {}
declare const p12: [Awaited<ReturnType<typeof loader>>, Parameters<typeof accept>, InstanceType<typeof Store>];
export const p12id: string = p12[0].id;
export const p12args: [string, number] = p12[1];

// P13 — discriminated union narrowing, the alternative to a giant union.
type Event = { kind: "add"; n: number } | { kind: "remove"; id: string };
export function p13(event: Event): number | string {
  return event.kind === "add" ? event.n : event.id;
}

// P14 — `satisfies`: validate a shape without annotating it away.
// Measured (PE-004): the property widens to the target's primitive, so this keeps
// the key set, not the literals.
const p14routes = { users: "/api/users", posts: "/api/posts" } satisfies Record<string, string>;
export const p14keys: ["users", "posts"] = ["users", "posts"];
export const p14value: string = p14routes.users;

// P15 — `as const satisfies`: keep the literals *and* validate the shape (PE-005).
const p15routes = { users: "/api/users", posts: "/api/posts" } as const satisfies Record<string, string>;
export const p15value: "/api/users" = p15routes.users;

// P16 — `const` type parameter (TS 5.0+): the tuple of literals survives the call.
declare function tupleOf<const T extends readonly string[]>(...values: T): T;
export const p16: readonly ["users", "posts"] = tupleOf("users", "posts");

// P17 — inferred type predicate (TS 5.5+): no written `v is string`.
export const p17 = (values: readonly (string | number)[]): string[] =>
  values.filter((value) => typeof value === "string");

// P18 — `using` (TS 5.2+, needs the `esnext.disposable` lib — PE-007).
declare const acquire: () => { readonly id: string; [Symbol.dispose](): void };
export function p18(): string {
  using handle = acquire();
  return handle.id;
}

// P19 — an `as const` object plus a derived union in place of an `enum`.
const Status = { Active: "active", Retired: "retired" } as const;
export type Status = (typeof Status)[keyof typeof Status];
export const p19: Status = Status.Active;

// P20 — explicit readonly fields in place of a constructor parameter property.
export class Reader {
  private readonly text: string;

  constructor(text: string) {
    this.text = text;
  }

  size(): number {
    return this.text.length;
  }
}

// P21 — bounded recursion: an explicit limit instead of an unbounded walk.
type Unfold<T extends readonly unknown[], Limit extends number> =
  T["length"] extends Limit ? T : Unfold<readonly [...T, T["length"]], Limit>;
declare const p21: Unfold<readonly [], 60>;
export const p21length: 60 = p21.length;

// P22 — branded nominal type instead of a bare-string soup.
type Brand<T, B extends string> = T & { readonly __brand: B };
export type UserId = Brand<string, "UserId">;
declare const raw: string;
export const p22: UserId = raw as UserId;

// P23 — a keyed record instead of a union of a hundred members.
declare function p23(keys: readonly ("a" | "b")[]): Record<"a" | "b", number>;
export const p23record: Record<"a" | "b", number> = p23(["a", "b"]);

// P24 — narrow `unknown` into the declared shape instead of escaping with `as any`.
export function p24read(raw: unknown): { readonly contract: string } {
  if (typeof raw !== "object" || raw === null) return { contract: "unreadable" };
  const candidate = raw as { readonly contract?: unknown };
  return { contract: typeof candidate.contract === "string" ? candidate.contract : "unreadable" };
}

// ── The before halves of the documented pairs (AC9), and the PE-004/PE-005 pins ──
// The equality pin: both directions must hold, so a semantics change on either
// side of the satisfies pair reds the suite instead of drifting under prose.
type Eq<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
export const p14widen: Eq<typeof p14routes.users, string> = true;
export const p15literal: Eq<typeof p15routes.users, "/api/users"> = true;

// M2 before — an assertion stops the check and `as any` escapes it entirely.
declare function m2load(): unknown;
declare const m2value: unknown;
const m2config = m2load() as { readonly contract: string };
export const m2id: string = (m2value as any).contract;
export const m2contract: string = m2config.contract;

// P14 before — the annotation erases the key set: `unknownKey` is legal on it.
const p14before: Record<string, string> = { users: "/api/users", posts: "/api/posts" };
export const p14beforeKeys: string = p14before.unknownKey;

// P15 before — bare `satisfies` widens the property to `string` (PE-004).
const p15before = { users: "/api/users" } satisfies Record<string, string>;
export const p15beforeWidened: Eq<typeof p15before.users, string> = true;
