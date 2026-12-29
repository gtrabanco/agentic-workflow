/**
 * Runtime SQLite adapter for the `doc` retrieval index (unit 65, D7).
 *
 * The runner crate is bun-only (unit 1011, S2): the compiled binary carries one
 * sqlite implementation, `bun:sqlite`, so the adapter answers `{ db, kind }`
 * and every caller keeps reading the database the same way. The second
 * runtime's leg is deleted with the dual-runtime contract (IR6).
 *
 * `bun:sqlite` is imported **lazily** inside `openDatabase` (fix 1149, D3): the
 * bundled JS payload a js-mode platform package ships (one self-contained file
 * staged at `bin/cli.mjs`) is loaded by the published launcher under whatever
 * runtime started it — a top-level `bun:sqlite` import would make every
 * command unreachable under plain node, while a lazy import keeps `--help`
 * and the other sqlite-free commands serving and fails only when a command
 * that needs the index opens it.
 */

import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

import type { Database } from "bun:sqlite";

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
  const { Database: RuntimeDatabase } = await import("bun:sqlite");
  return { db: new RuntimeDatabase(path), kind: "bun" };
}
