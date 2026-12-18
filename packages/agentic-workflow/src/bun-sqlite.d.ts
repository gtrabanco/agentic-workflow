// src/bun-sqlite.d.ts
// The surface this crate consumes from Bun's built-in `bun:sqlite` module.
//
// `@types/bun` is not a dependency of this crate and the runtime ships its
// types separately from `@types/node`; a bare `bun:sqlite` import would be an
// unresolved module under `tsc --strict`. This declaration names exactly what
// the doc retrieval adapter and its callers reach for (open, exec, prepare),
// so the type gate checks the call sites without adding a dependency.
//
// Same shape as `packages/pi-nan-agentic-workflow/src/pi-nan-provider.d.ts`:
// a local projection of a dependency the tree consumes but does not own.

declare module "bun:sqlite" {
  /** One prepared statement: run, read a row, or read every row. */
  export interface Statement {
    run(...params: unknown[]): { changes: number; lastInsertRowid: number | bigint };
    get(...params: unknown[]): Record<string, unknown> | null;
    all(...params: unknown[]): Record<string, unknown>[];
  }

  /** The database handle: open a file or `:memory:`, exec raw SQL, prepare. */
  export class Database {
    constructor(path: string, options?: { readonly?: boolean; create?: boolean; readwrite?: boolean });
    exec(sql: string): this;
    prepare(sql: string): Statement;
    query(sql: string): Statement;
    close(): void;
  }
}
