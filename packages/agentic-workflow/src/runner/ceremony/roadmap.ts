/**
 * roadmap.ts — ceremony `roadmap` module (issue #352 P4): the work list as a
 * checked surface.
 *
 * The writer is the crate's `Roadmap` service — this module never re-implements
 * a row. It adds what the service does not know: which table a unit belongs to
 * (a `###` feature row or a `## Fixes` row), the closed status vocabulary, and a
 * `settle` that promotes only what the row itself already evidences as merged.
 *
 * Exit contract (unchanged from #338): 0 success, 1 usage error, 2 ceremonial
 * block. JSON on stdout, always.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gitRoot } from "../root.ts";
import { out, fail, block, onlyFlags, parseFlags, resolveUnit, listUnits, git } from "../lib.ts";
import { rowUpsert, fixRowUpsert, rowRemove, fixRowRemove, issueKeyInCell, isComposedDoneStatus } from "../../edit/Roadmap.ts";
import { ROADMAP_DOCUMENT, ROADMAP_FEATURES_HEADING, ROADMAP_FIXES_HEADING, roadmapSection, roadmapTableRows } from "../../index-document.mjs";

/** The closed status vocabulary a row's cell opens with. The fixes table's
 * legend owns the meaning of `pending`: registered, not triaged; `planned` is
 * registered and triaged (the legend cites this closed set — IR11). */
export const ROADMAP_STATUSES = Object.freeze(["idea", "defined", "planned", "pending", "in-progress", "done", "declined"]);

/** A header cell folded for comparison (emphasis and case dropped). */
const headerWord = (cell: unknown): string => String(cell ?? "").replace(/[`*_]/gu, "").trim().toLowerCase();

/** One normalized roadmap row: its slug and status cell. */
interface StatusRow {
  slug: string;
  status: unknown;
}

/**
 * The data rows of one roadmap table, normalized to `{ slug, status }`.
 *
 * `roadmapTableRows` answers arrays (not objects) and keeps the header row.
 * The old reader used `row.status ?? row[3]`, which is always `undefined` on an
 * array — every row was bucketed under the `?? "idea"` fallback (issue #921).
 * Read the column positions from the table's own header, so a consumer-shaped
 * table keeps its own layout; fall back to the canonical positions when no
 * header is present.
 */
function statusRows(rows: string[][], kind: string): StatusRow[] {
  const first = rows[0] ?? [];
  const statusAt = first.findIndex((cell) => headerWord(cell) === "status");
  const slugAt = first.findIndex((cell) => (kind === "fix"
    ? ["topic", "summary", "title", "slug"]
    : ["slug", "topic", "summary", "title"]).includes(headerWord(cell)));
  const keyed = statusAt !== -1 && slugAt !== -1;
  const header = keyed && (kind === "fix"
    ? ["issue", "issues", "#"].includes(headerWord(first[0]))
    : headerWord(first[0]) === "nn");
  return rows.slice(header ? 1 : 0).map((row) => ({
    slug: String(row[keyed ? slugAt : 1] ?? row[2] ?? "").replace(/[`*]/gu, "").trim(),
    status: row[keyed ? statusAt : 2] ?? "",
  }));
}

/** The project's index: the worktree enclosing the caller, never the crate's own. */
const roadmapPath = (): string => join(gitRoot(process.cwd()), ROADMAP_DOCUMENT);

const table = (): { text: string; features: string[][]; fixes: string[][] } => {
  const text = readFileSync(roadmapPath(), "utf8");
  return {
    text,
    features: roadmapTableRows(roadmapSection(text, ROADMAP_FEATURES_HEADING) as string, "feature") as string[][],
    fixes: roadmapTableRows(roadmapSection(text, ROADMAP_FIXES_HEADING) as string, "fix") as string[][],
  };
};

/** Write the roadmap back, leaving every byte the caller did not change. */
const write = (text: string): void => writeFileSync(roadmapPath(), text);

export function roadmap(op: string, argv: string[]): unknown {
  switch (op) {
    case "read": {
      const flags = parseFlags(argv, [], []);
      onlyFlags(flags, []);
      const { features, fixes } = table();
      out({ features, fixes });
    }
    case "list": {
      const flags = parseFlags(argv, [], []);
      onlyFlags(flags, []);
      const { features, fixes } = table();
      const byStatus: Record<string, string[]> = Object.fromEntries((ROADMAP_STATUSES as readonly string[]).map((status) => [status, []]));
      const rows = [
        ...statusRows(features, "feature"),
        ...statusRows(fixes, "fix"),
      ];
      for (const row of rows) {
        const cell = String(row.status ?? "").trim();
        const status = (ROADMAP_STATUSES as readonly string[]).find((value) => cell.startsWith(value)) ?? "idea";
        byStatus[status].push(row.slug);
      }
      out({ "by-status": byStatus });
    }
    case "row-upsert": {
      const flags = parseFlags(argv, ["slug", "status", "depends-on", "summary", "issue", "expect"], ["slug", "status"]);
      onlyFlags(flags, ["status", "depends-on", "summary", "issue", "expect"]);
      const statusCell = String(flags.status);
      // The bare closed token is the vocabulary; the composed `done · [#N](url)`
      // settle form is the one decorated cell the checker demands and the writer
      // must therefore express (issue #926, IR11).
      if (!(ROADMAP_STATUSES as readonly string[]).includes(statusCell) && !isComposedDoneStatus(statusCell)) {
        fail("bad-status", { status: flags.status, allowed: ROADMAP_STATUSES });
      }
      const unit = resolveUnit(String(flags.slug));
      const nn = /^(\d+)/u.exec(String(flags.slug))?.[1];
      if (nn === undefined) fail("bad-slug", { slug: flags.slug, expected: "<nn>-<topic>" });
      // The flag list above is the union of both arms; each arm honours only
      // its own subset — an option is either honoured or an error, never
      // silently swallowed (`onlyFlags`, lib.ts). The fix arm has no
      // depends-on semantics and the feature arm has no issue key
      // (external-verify run 2, B2).
      onlyFlags(flags, unit.type === "fix" ? ["status", "summary", "issue", "expect"] : ["status", "depends-on", "summary", "expect"]);
      if (flags.expect === true) fail("missing-flag", { flag: "--expect" });
      const expected = flags.expect;
      // Both writers take the roadmap's *path* and write it themselves —
      // `writeShared` splices the one row and every other byte is carried through
      // — and re-read it to validate the row they left. Handing them the document
      // instead (issue #684) opened the whole body as a filename, and writing
      // their receipt back afterwards would have written a second time.
      let receipt: { ok: boolean };
      try {
        receipt = unit.type === "fix"
          ? fixRowUpsert(roadmapPath(), {
            issue: (flags.issue ?? nn) as string | number | null | undefined,
            // The row's key link is its identity (issue #925): a url this route
            // derives from the unit's own number is a declaration the operator
            // never made, and handing it to the writer on an update is what
            // silently repointed an existing row. The route therefore declares
            // the create's base only — an update keeps the row's own cell.
            url: undefined,
            keyLinkBase: "https://github.com/gtrabanco/agentic-workflow/issues",
            topic: String(flags.slug).replace(/^\d+-/u, ""),
            status: statusCell,
            notes: flags.summary as string | undefined,
            expected: expected as string | undefined,
          })
          : rowUpsert(roadmapPath(), {
            nn,
            slug: String(flags.slug).replace(/^\d+-/u, ""),
            status: statusCell,
            dependsOn: flags["depends-on"] as string | undefined,
            description: flags.summary as string | undefined,
            expected: expected as string | undefined,
          });
      } catch (err) {
        const error = err as { name?: string; reason?: string; message?: string };
        if (error?.name === "WriterError") block({ check: "row-upsert", reason: error.reason, detail: error.message });
        throw error;
      }
      out({ upserted: receipt.ok, slug: flags.slug, status: flags.status, sha: git(["hash-object", roadmapPath()]) });
    }
    case "row-remove": {
      const flags = parseFlags(argv, ["slug", "issue", "expect"], ["slug"]);
      onlyFlags(flags, ["issue", "expect"]);
      const unit = resolveUnit(String(flags.slug));
      const nn = /^(\d+)/u.exec(String(flags.slug))?.[1];
      if (nn === undefined) fail("bad-slug", { slug: flags.slug, expected: "<nn>-<topic>" });
      // The flag union is per-arm narrowed like row-upsert: a fix unit keys by
      // its issue number and a feature unit by NN only.
      onlyFlags(flags, unit.type === "fix" ? ["issue", "expect"] : ["expect"]);
      if (flags.expect === true) fail("missing-flag", { flag: "--expect" });
      const expected = flags.expect;
      let receipt: { ok: boolean };
      try {
        receipt = unit.type === "fix"
          ? fixRowRemove(roadmapPath(), { issue: (flags.issue ?? nn) as string | number | undefined, expected: expected as string | undefined })
          : rowRemove(roadmapPath(), { nn, expected: expected as string | undefined });
      } catch (err) {
        const error = err as { name?: string; reason?: string; message?: string };
        if (error?.name === "WriterError") block({ check: "row-remove", reason: error.reason, detail: error.message });
        throw error;
      }
      out({ removed: receipt.ok, slug: flags.slug, sha: git(["hash-object", roadmapPath()]) });
    }
    case "settle": {
      const flags = parseFlags(argv, [], []);
      onlyFlags(flags, []);
      const { features, fixes } = table();
      const settled: Array<{ nn: unknown; slug: string; pr: string }> = [];
      let next: string = readFileSync(roadmapPath(), "utf8");
      // Rows arrive as string arrays; the named properties are the object-shaped
      // reader's form and stay undefined on them — the index fallbacks are the
      // live path (issue #921's reader is `statusRows`, this is its old shape).
      for (const row of [...features, ...fixes] as Array<string[] & { status?: unknown; summary?: unknown; nn?: unknown; slug?: unknown; dependsOn?: unknown }>) {
        const cell = String(row.status ?? row[3] ?? "");
        const url = /https:\/\/github\.com\/[^/]+\/[^/]+\/pull\/(\d+)/u.exec(String(row.summary ?? row[4] ?? ""));
        if (url === null || !cell.startsWith("in-progress")) continue;
        const nn = row.nn ?? row[1];
        const slug = String(row.slug ?? row[2]);
        next = rowUpsert(next, { nn: nn as string, slug, status: `done · [#${url[1]}](${url[0]})`, dependsOn: String(row.dependsOn ?? row[5] ?? "—"), description: String(row.summary ?? row[4] ?? ""), expected: undefined }) as unknown as string;
        settled.push({ nn, slug, pr: url[0] });
      }
      if (settled.length > 0) write(typeof next === "string" ? next : (next as unknown as { text: string }).text);
      out({ settled: settled.length, rows: settled });
    }
    case "check": {
      const flags = parseFlags(argv, ["slug"], ["slug"]);
      onlyFlags(flags, []);
      const unit = resolveUnit(String(flags.slug));
      const nn = /^(\d+)/u.exec(String(flags.slug))?.[1];
      const { features, fixes } = table();
      const rows = unit.type === "fix" ? fixes : features;
      // The key is the row's first cell — `[#895](url)` in `## Fixes`, the bare NN in
      // `## Features` — and it goes through the fixes writer's own locator, so a
      // read and a write can never disagree about which row an issue names.
      const keyOf = (entry: string[]): string | null => issueKeyInCell(String(entry[0] ?? ""));
      const row = rows.find((entry) => keyOf(entry) === nn);
      if (row === undefined) block({ check: "row-missing", slug: flags.slug, nn });
      out({ slug: flags.slug, nn, row });
    }
    default:
      fail("unknown-op", { object: "roadmap", op, ops: ["read", "list", "row-upsert", "row-remove", "settle", "check"] });
  }
}
