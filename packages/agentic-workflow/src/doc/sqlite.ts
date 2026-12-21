/**
 * Runtime SQLite adapter for the `doc` retrieval index (unit 65, D7).
 *
 * The runner crate is bun-only (unit 1011, S2): the compiled binary carries one
 * sqlite implementation, `bun:sqlite`, so the adapter answers `{ db, kind }`
 * and every caller keeps reading the database the same way. The second
 * runtime's leg is deleted with the dual-runtime contract (IR6).
 */

import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

import { Database } from "bun:sqlite";

/** The runtime's SQLite handle, tagged with the implementation that owns it. */
export interface OpenDatabase {
  db: Database;
  kind: "bun";
}

/**
 * Open (creating if needed) the SQLite database at `path`. For `:memory:` no
 * directory creation happens. Returns `{ db, kind }` where `kind` is `"bun"`
 * and `db` is the raw runtime database handle.
 */
export async function openDatabase(path: string): Promise<OpenDatabase> {
  if (path !== ":memory:") {
    mkdirSync(dirname(path), { recursive: true });
  }
  return { db: new Database(path), kind: "bun" };
}
