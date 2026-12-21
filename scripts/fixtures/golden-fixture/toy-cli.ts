#!/usr/bin/env node
// toy-cli — the committed golden fixture's in-memory record CLI
// Scoped to the fixture subtree only: an in-memory record list + the
// export-csv command (unit 1001-csv-export-command).
//
// One invocation, many commands: the record list lives in memory for the
// process, so commands chain positionally and accumulate:
//   toy-cli add a add b list export-csv out.csv
import { writeFileSync } from "node:fs";

const records: Array<{ value: string }> = [];

function csvEscape(value: string): string {
  return /[",\n\r]/.test(value) ? `"${String(value).replace(/"/g, '""')}"` : String(value);
}

const argv = process.argv.slice(2);
if (argv.length === 0) {
  console.error("usage: toy-cli <add <value>|list|export-csv <path>>...");
  process.exit(1);
}

let i = 0;
while (i < argv.length) {
  const command = argv[i++];
  if (command === "add") {
    const value = argv[i++];
    if (value === undefined) { console.error("usage: toy-cli add <value>"); process.exit(1); }
    records.push({ value });
  } else if (command === "list") {
    for (const r of records) console.log(r.value);
  } else if (command === "export-csv") {
    const path = argv[i++];
    if (path === undefined) { console.error("usage: toy-cli export-csv <path>"); process.exit(1); }
    const lines = ["value", ...records.map((r) => csvEscape(r.value))];
    writeFileSync(path, lines.join("\n") + "\n");
  } else {
    console.error("usage: toy-cli <add <value>|list|export-csv <path>>...");
    process.exit(1);
  }
}
