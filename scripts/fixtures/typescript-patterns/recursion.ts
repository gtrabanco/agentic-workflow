// P21 before — the recursion shape that actually raises TS5114 (TypeScript
// 7.1.2's code for an infinitely-circular instantiation; 7.0.2 answered
// TS2589). The suite compiles this file expecting that code, because a
// self-referential interface indexed deeply does NOT raise it (PE-008) and a
// rule that names the wrong trigger is a false gate.
type Recurse<T> = T extends unknown ? Recurse<[T]> : never;
export type Boom = Recurse<1>;
