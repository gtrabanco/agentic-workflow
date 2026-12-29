/**
 * The what's-new page, generated from the `.changeset/` corpus (S9, AC10).
 *
 * The changeset corpus is the only source: one entry per changeset file, its
 * release level per package and its own subject line. Nothing here is typed
 * by hand — a hand-maintained changelog would be a second copy of the train's
 * intent and could only drift.
 */

import { writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { readChangesets } from "./catalog.mjs";

const escape = (value) => String(value ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();

/**
 * The corpus is the `.changeset/` files: every entry's own first line (its
 * subject) is the change's identity, and the body is trimmed to its opening
 * paragraph so the page stays a readable train summary instead of the whole
 * corpus inline. The changeset file remains the source of truth.
 */

const MAX_BODY_LINES = 6;

/** One changeset entry: subject, the releases it moves and its opening body. */
const renderEntry = (entry) => {
  const releases = Object.entries(entry.releases)
    .map(([name, level]) => `\`${name}\` ${level}`)
    .join(" · ");
  const lines = [`### ${escape(entry.subject)}`, ""];
  if (releases) lines.push(`**Releases:** ${releases}`, "");
  if (entry.body) {
    const excerpt = entry.body.split(/\r?\n\s*\r?\n/)[0].split(/\r?\n/).slice(0, MAX_BODY_LINES);
    lines.push(excerpt.join("\n"), "");
    if (entry.body.split(/\r?\n/).length > MAX_BODY_LINES) lines.push("_… the rest is in the changeset file._", "");
  }
  return lines;
};

/**
 * A stable fingerprint of the current changeset corpus (its file names and
 * subjects, in order). The bell compares its last visit against this stamp —
 * a build-time constant stored only in the browser's localStorage, never a
 * clock and never sent anywhere.
 *
 * @param {string} [root]
 * @returns {string} a short hex fingerprint
 */
export function corpusStamp(root, ref = null) {
  const corpus = readChangesets(root, ref)
    .map((entry) => `${entry.name}\n${entry.subject}`)
    .join("\n");
  return createHash("sha256").update(corpus).digest("hex").slice(0, 12);
}

/**
 * Render the what's-new page from the changeset corpus and write it into the
 * content tree. Returns the path written.
 */
export function emitWhatsNew({ root, docsRoot, ref = null }) {
  const changesets = readChangesets(root, ref);
  const lines = [
    "---",
    'title: "What\'s new"',
    'description: "The release train rendered from the changeset corpus: one entry per pending change, zero hand-maintenance."',
    "editUrl: false",
    "---",
    "",
    `> Generated from the \`.changeset/\` corpus at build time${ref ? ` (ref \`${ref}\`)` : " (working tree)"}. The changeset files are the only source — a hand-maintained entry would be a second copy of the train's intent.`,
    "",
    `${changesets.length} pending change${changesets.length === 1 ? "" : "s"} in the corpus.`,
    "",
    ...changesets.flatMap(renderEntry),
  ];
  const file = join(docsRoot, "whats-new.md");
  writeFileSync(file, lines.join("\n"), "utf8");
  return file;
}
