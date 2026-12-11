// src/settings/store.ts
// The real filesystem behind the settings console's save (SPEC S4, AC10).
//
// Synchronous, like the loader: these are two small JSON files, and a read that
// could not block would make the console's "what is in effect right now" view
// race the dispatcher. Config is written 0600 with its parent created, because
// the project scope's `.pi/` may not exist yet in a fresh clone.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

import { parseJsonc } from "@gtrabanco/agentic-workflow-schema";

/** `null` when the file is absent, which the console reads as "nothing configured here". */
export function readConfigFile(path: string): string | null {
  try {
    return readFileSync(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export function writeConfigFile(path: string, text: string): void {
  // The console validates the draft before it asks to save (issue #521 S7); this
  // is the writer's own promise (issue #915 S3): a text that does not parse never
  // reaches disk, so no surface can leave behind a file every later read refuses.
  const parsed = parseJsonc(text);
  if (!parsed.ok) {
    throw new Error(
      `refusing to write ${path}: the text does not parse (line ${parsed.error.line}:${parsed.error.column}: ${parsed.error.message})`,
    );
  }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text, { mode: 0o600 });
}
