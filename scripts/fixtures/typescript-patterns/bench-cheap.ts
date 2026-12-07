// The measurement pair's cheap half — P24's "after": a keyed record over a
// four-member key set. The suite compares this file's `Instantiations` counter
// with bench-costly.ts's and asserts the delta (PE-009).
type Keys = "a" | "b" | "c" | "d";
export type Shape = { [K in Keys]: { readonly key: K } };
export const shape: Shape = {
  a: { key: "a" },
  b: { key: "b" },
  c: { key: "c" },
  d: { key: "d" },
};
