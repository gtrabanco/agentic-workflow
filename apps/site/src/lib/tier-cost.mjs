/**
 * The tier-cost render (S13): the table is consumed from the existing
 * `tier-cost` normative surface, never a copy.
 *
 * `docs/workflow/TIER_COST.md` declares the grammar (`tier-cost@2`), and the
 * `tier-cost-ledger` row of `rendered-facts@1` pins the document it lives in.
 * The page renders that grammar's columns — so the site shows the same shape
 * the telemetry reader reads — and states where the doc lives rather than
 * restating a value it could drift from.
 */

import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { readTierCostGrammar } from "./catalog.mjs";

const escape = (value) => String(value ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();

/** Write the tier-cost page from the grammar block's column list. */
export function emitTierCostPage({ root, docsRoot, ref = null }) {
  const { id, rows } = readTierCostGrammar(root, ref);
  const lines = [
    "---",
    'title: "Tier-cost ledger"',
    'description: "The measured acceptance for the risk tiers: the ledger\'s grammar, consumed from docs/workflow/TIER_COST.md."',
    "editUrl: false",
    "---",
    "",
    `> Consumed from the \`tier-cost\` normative surface at build time${ref ? ` (ref \`${ref}\`)` : " (working tree)"} — the grammar block in \`docs/workflow/TIER_COST.md\`, never a copy. A new column is a versioned grammar change there; this page follows the block's column list.`,
    "",
    `The ledger declares the \`${id}\` grammar with these columns:`,
    "",
    "| Column | Shape | What it holds |",
    "|---|---|---|",
    ...rows.map((row) => `| \`${row.column}\` | ${escape(row.shape)} | ${escape(row.what ?? "")} |`),
    "",
    "The measured rows themselves live in the ledger document; this page renders the grammar the reader reads, not its data.",
    "",
  ];
  const file = join(docsRoot, "reference/tier-cost.md");
  writeFileSync(file, lines.join("\n"), "utf8");
  return file;
}
