/**
 * The crate's SHA-256 adapter (unit 1011, S2).
 *
 * The compiled runner answers its own digests: a static `node:crypto`
 * `createHash` is a literal module edge the bundler keeps, where the schema
 * package's duck-typed built-in lookup is invisible to the trim analyzer. The
 * published schema package keeps that lookup for browser consumers (AC21) —
 * this adapter is the crate's, never a replacement.
 */

import { createHash } from "node:crypto";

/** Lowercase 64-hex SHA-256 of UTF-8 text, computed without awaiting. */
export function sha256HexSync(data: unknown): string {
  return createHash("sha256").update(String(data), "utf8").digest("hex");
}
