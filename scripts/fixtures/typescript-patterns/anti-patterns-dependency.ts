// The value and the type the anti-pattern fixture imports from: one `export`
// keyword carries both, so a type-only import may not name it without `type`.
export type Helper = { readonly id: string };
export const helper = 1;
