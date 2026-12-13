/**
 * merges.mjs — the merge library the file-class git merge drivers run on
 * (issue #498, layer 2; the telemetry class is issue #630). Pure functions over
 * strings: no git, no filesystem, no network — the driver entry
 * (`src/writer/shared-merge.mjs`) owns the git mechanics, this module owns the
 * semantics.
 *
 * Three merges:
 *
 *   - `unionTableRows(base, ours, theirs, keyFn)` — mechanical union of a
 *     Markdown table document by row key, scoped per table block (a block is
 *     a consecutive run of `|`-led lines; its identity is its header line).
 *     One side's edit wins when the other side never touched the row; both
 *     sides editing the same row differently is a real conflict (FF-4) that
 *     answers conflict markers, never a silent resolution. Non-table lines
 *     are carried through byte for byte (ours' prose, byte-identical).
 *   - `unionAppendOnly(base, ours, theirs, keyOf)` — the append-only line
 *     union the telemetry JSONL store merges by (issue #630 S5): each side
 *     must be an append-only extension of the base, both sides' new lines
 *     union, and an identical line lands once. A side that is not such an
 *     extension refuses closed — an append never rewrites a committed line.
 *   - `structuralJsonMerge(base, ours, theirs)` — recursive union by JSON key
 *     (decision D3): one side's change wins when the other side never touched
 *     the key; both sides setting the same leaf differently is a conflict
 *     naming the path.
 *
 * Every answer is `{ ok: true, content }` or
 * `{ ok: false, reason, ... }` — a refusal is a value, never a throw. A
 * structural refusal (`invalid-document`) never guesses: a side whose table
 * headers or JSON shape changed is for a human, not for a driver.
 */

/** The cell splitter a Markdown table row uses: a pipe that is not escaped. */
const CELL_SPLIT = /(?<!\\)\|/;

/**
 * The trimmed cells of one Markdown table row, cells only. The ledger's own
 * reader and the telemetry row key both read cells this way, so a row means
 * the same thing to the writer and to the merge (one grammar, one splitter).
 */
export function tableCells(line) {
  const body = String(line).trim().replace(/^\|/, "").replace(/\|$/, "");
  return body.split(CELL_SPLIT).map((cell) => cell.trim());
}

/** Row key: a leading numeric first cell — the roadmap Features table. */
export function numericRowKey(line) {
  const m = /^\|\s*(\d+)\s*\|/.exec(line);
  return m ? m[1] : null;
}

/** Row key: the issue number inside a leading `[#N](url)` link — the Fixes table. */
export function issueRowKey(line) {
  const m = /^\|\s*\[#(\d+)\]/.exec(line);
  return m ? m[1] : null;
}

/**
 * Row key: the row's last cell — the `source` column of both `tier-cost@N`
 * grammars (issue #630 D2). One row per session is the ledger's own contract,
 * so the provenance string every row carries is the identity two branches'
 * appends can be unioned and deduplicated by. A row with fewer than two cells
 * is not a samples row and is never keyed.
 */
export function telemetryRowKey(line) {
  const cells = tableCells(line);
  return cells.length < 2 ? null : cells.at(-1);
}

const SEP_RE = /^\s*\|[-: |]+\|?\s*$/;

/**
 * The git conflict markers a failed merge can leave mid-document. A poisoned
 * merge base (issue #926: the repaired side staged, the index's stage-1 entry
 * still carrying the markers) splits one table into fragments the run-based
 * parser would read as several headerless blocks — which `blockMap` refuses
 * as `duplicate table header ""` before the row union ever runs. A marker
 * line inside a `|`-led run is never a table boundary: the run's fragments
 * stay one block.
 */
const CONFLICT_MARKER_RE = /^(<{7}|={7}|>{7})/m;

/**
 * Parse the table blocks of one document. A block is a run of consecutive
 * `|`-led lines, with conflict markers (a poisoned base's) treated as
 * continuation inside the run: when the run's second line is a separator
 * rule the block is a table and its identity is the header line; otherwise
 * the run is headerless rows and its identity is the empty header — keyed
 * rows still union, and a side without such rows reads as an empty table,
 * never a structure change. Marker-adjacent runs whose only difference is
 * the marker group the same table: `continueRuns` re-keys a headerless run
 * onto the nearest earlier run's header when a marker separates them.
 * Answers
 * `{ ok, blocks: [{ header, headerIndex, start, end, rows: [{ index, line, key }] }] }`.
 */
function parseTableBlocks(text, keyFn) {
  const lines = text.split("\n");
  const blocks = [];
  let index = 0;
  while (index < lines.length) {
    if (!lines[index].startsWith("|")) {
      index += 1;
      continue;
    }
    const start = index;
    let header = "";
    let rowsStart = start;
    index += 1;
    if (index < lines.length && SEP_RE.test(lines[index])) {
      header = lines[start];
      rowsStart = start + 2;
      index += 1;
    }
    const rows = [];
    for (let r = rowsStart; r < index; r += 1) {
      const key = keyFn(lines[r]);
      rows.push({ index: r, line: lines[r], key });
    }
    while (index < lines.length && (lines[index].startsWith("|") || CONFLICT_MARKER_RE.test(lines[index]))) {
      if (CONFLICT_MARKER_RE.test(lines[index])) {
        index += 1;
        continue;
      }
      const key = keyFn(lines[index]);
      rows.push({ index, line: lines[index], key });
      index += 1;
    }
    blocks.push({ header, headerIndex: start, start, end: index - 1, rows });
  }
  return { ok: true, blocks, lines };
}

/**
 * `blockMap(blocks, side, poisoned)` — the per-header row maps the union reads.
 * A poisoned base (issue #926) carries the failed merge's two variants of the
 * same row, so one key can appear twice under one header: that ambiguity is
 * recorded (`ambiguous`), never refused — the sides' agreement decides the row
 * in the union, and a disagreement is the conflict the poison came from. An
 * unpoisoned base, ours or theirs keeps the closed refusal: a duplicated key
 * there is a malformed document, not an ambiguity.
 */
function blockMap(blocks, side, poisoned = false) {
  const map = new Map();
  for (const block of blocks) {
    if (map.has(block.header)) {
      return { ok: false, reason: "invalid-document", detail: `${side}: duplicate table header "${block.header}"` };
    }
    const rows = new Map();
    const ambiguous = new Set();
    for (const row of block.rows) {
      if (row.key === null) continue; // not a keyed row — never merged
      if (rows.has(row.key)) {
        if (poisoned && side === "base") {
          ambiguous.add(row.key);
          continue;
        }
        return { ok: false, reason: "invalid-document", detail: `${side}: duplicate key ${row.key} under "${block.header}"` };
      }
      rows.set(row.key, row);
    }
    map.set(block.header, { block, rows, ambiguous });
  }
  return { ok: true, map };
}

function sameSide(a, b) {
  if (a === null || b === null) return a === null && b === null;
  return a.line === b.line;
}

/**
 * unionTableRows(base, ours, theirs, keyFn) — the row-union merge.
 * `keyFn` is `numericRowKey` (roadmap Features table) or `issueRowKey`
 * (the Fixes table). Answers `{ ok, content }`, a conflict
 * (`{ ok: false, reason: "conflict", conflicts, content }` with conflict
 * markers written into the content) or `invalid-document`.
 */
export function unionTableRows(base, ours, theirs, keyFn) {
  const basePoisoned = typeof base === "string" && CONFLICT_MARKER_RE.test(base);
  const parsedBase = parseTableBlocks(unpoisonBase(base), keyFn);
  const parsedOurs = parseTableBlocks(ours, keyFn);
  const parsedTheirs = parseTableBlocks(theirs, keyFn);
  const mapBase = blockMap(parsedBase.blocks, "base", basePoisoned);
  if (!mapBase.ok) return mapBase;
  const mapOurs = blockMap(parsedOurs.blocks, "ours");
  if (!mapOurs.ok) return mapOurs;
  const mapTheirs = blockMap(parsedTheirs.blocks, "theirs");
  if (!mapTheirs.ok) return mapTheirs;

  // Table structure must agree across sides: a header gained or lost (a
  // column added, a table renamed) is a decision for a human. Headerless
  // fragments (the empty header) are exempt — a side without them reads as an
  // empty table, not a structure change. A poisoned base is exempt too: the
  // markers stripped below leave the base's own structure, which both repaired
  // sides already agree with.
  const headers = new Set([...mapBase.map.keys(), ...mapOurs.map.keys(), ...mapTheirs.map.keys()]);
  for (const header of headers) {
    if (header === "") continue;
    if (!mapBase.map.has(header) || !mapOurs.map.has(header) || !mapTheirs.map.has(header)) {
      return { ok: false, reason: "invalid-document", detail: `table structure changed for "${header}" — a human resolves it` };
    }
  }

  const lines = [...parsedOurs.lines];
  const conflicts = [];
  /** Insertions waiting to land at the end of their block, in theirs' order. */
  const insertions = new Map();

  for (const header of headers) {
    const { block: blockOurs, rows: rowsOurs } = mapOurs.map.get(header) ?? { block: null, rows: new Map() };
    const rowsBase = mapBase.map.get(header)?.rows ?? new Map();
    const baseAmbiguous = mapBase.map.get(header)?.ambiguous;
    const rowsTheirs = mapTheirs.map.get(header)?.rows ?? new Map();
    const keys = new Set([...rowsBase.keys(), ...rowsOurs.keys(), ...rowsTheirs.keys()]);
    const blockInsertions = [];

    for (const key of keys) {
      const inBase = rowsBase.get(key) ?? null;
      const inOurs = rowsOurs.get(key) ?? null;
      const inTheirs = rowsTheirs.get(key) ?? null;

      let desired;
      if (baseAmbiguous?.has(key)) {
        // The poison made the base's own row ambiguous (the failed merge's
        // two variants): the repaired sides' agreement decides — agreement
        // unions their resolution, disagreement is the real conflict the
        // poison came from, surfaced for the human again.
        desired = sameSide(inOurs, inTheirs) ? inOurs : undefined;
      } else if (sameSide(inOurs, inTheirs)) {
        desired = inOurs;
      } else if (sameSide(inOurs, inBase)) {
        desired = inTheirs; // ours never touched it — theirs' edit/deletion wins
      } else if (sameSide(inTheirs, inBase)) {
        desired = inOurs; // theirs never touched it — ours' edit/deletion wins
      } else {
        desired = undefined; // both sides changed the same row differently
      }

      if (desired === undefined) {
        conflicts.push({
          key,
          table: header,
          ours: inOurs?.line ?? null,
          theirs: inTheirs?.line ?? null,
          base: inBase?.line ?? null,
        });
        continue;
      }

      if (desired === null) {
        // Deleted (or never present) on the winning side: drop ours' row.
        if (inOurs) lines[inOurs.index] = null;
        continue;
      }
      if (inOurs) {
        lines[inOurs.index] = desired.line;
      } else {
        blockInsertions.push(desired.line);
      }
    }
    if (blockInsertions.length > 0) {
      const end = blockOurs ? blockOurs.end : lines.length - 1;
      insertions.set(end, [...(insertions.get(end) ?? []), ...blockInsertions]);
    }
  }

  // Apply removals, then conflict markers, then insertions — in one pass so
  // line indices stay stable.
  if (conflicts.length > 0) {
    for (const conflict of conflicts) {
      const inOurs = mapOurs.map.get(conflict.table).rows.get(conflict.key) ?? null;
      const markers = [
        "<<<<<<< ours",
        conflict.ours ?? "",
        "=======",
        conflict.theirs ?? "",
        ">>>>>>> theirs",
      ];
      if (inOurs) {
        lines[inOurs.index] = markers.join("\n");
      } else {
        const block = mapOurs.map.get(conflict.table)?.block;
        const end = block ? block.end : lines.length - 1;
        insertions.set(end, [...(insertions.get(end) ?? []), markers.join("\n")]);
      }
    }
  }

  const offsets = [...insertions.keys()].sort((a, b) => a - b);
  let out = [];
  let cursor = 0;
  for (const offset of offsets) {
    while (cursor <= offset) {
      if (lines[cursor] !== null) out.push(lines[cursor]);
      cursor += 1;
    }
    out.push(...insertions.get(offset));
  }
  for (; cursor < lines.length; cursor += 1) {
    if (lines[cursor] !== null) out.push(lines[cursor]);
  }
  if (conflicts.length > 0) {
    return { ok: false, reason: "conflict", conflicts, content: out.join("\n") };
  }
  return { ok: true, content: out.join("\n") };
}

/** The non-empty lines of a file, without its single trailing newline. */
function appendLines(text) {
  const value = typeof text === "string" ? text : "";
  if (value === "") return [];
  const body = value.endsWith("\n") ? value.slice(0, -1) : value;
  return body === "" ? [] : body.split("\n");
}

/**
 * The poisoned-base demotion (issue #926): `unionTableRows` reads the base
 * only for its rows, never writes it, so a failed first merge's leftover
 * markers — which a repaired `ours`/`theirs` no longer carries — are dropped
 * before parsing. Ours' bytes are the merged result's carrier, exactly as
 * before; this touches only the in-memory base copy.
 */
function unpoisonBase(base) {
  return typeof base === "string" && CONFLICT_MARKER_RE.test(base)
    ? base
        .split("\n")
        .filter((line) => !CONFLICT_MARKER_RE.test(line))
        .join("\n")
    : base;
}

/**
 * unionAppendOnly(base, ours, theirs, keyOf) — the append-only line union
 * (issue #630 S5).
 *
 * The telemetry JSONL store grows by one `O_APPEND` per line, so a merge is the
 * union of what each side appended: the base's lines are a prefix of both
 * sides (anything else means a committed line was edited, reordered or dropped,
 * which an append can never do), the lines beyond the base union, and an
 * identical line — the same `keyOf` — lands once. The result always extends
 * `ours` byte for byte, which is what lets the driver append the delta instead
 * of rewriting the file.
 *
 * `keyOf` defaults to the line itself; the telemetry class passes the sample's
 * canonical identity so a re-serialized twin still deduplicates.
 */
export function unionAppendOnly(base, ours, theirs, keyOf = (line) => line) {
  const baseLines = appendLines(base);
  const oursLines = appendLines(ours);
  const theirsLines = appendLines(theirs);

  const extendsBase = (lines) => lines.length >= baseLines.length && baseLines.every((line, index) => lines[index] === line);
  const trailing = typeof ours === "string" && (ours === "" || ours.endsWith("\n"));

  if (!extendsBase(oursLines)) {
    return { ok: false, reason: "not-append-only", side: "ours", detail: "the ours side is not an append-only extension of the base" };
  }
  if (!extendsBase(theirsLines)) {
    return {
      ok: false,
      reason: "not-append-only",
      side: "theirs",
      conflicts: [{ key: "line", detail: "the incoming side edited, reordered or dropped a committed line" }],
      content: ours,
    };
  }

  const seen = new Set([...baseLines, ...oursLines].map(keyOf));
  const appended = [];
  for (const line of theirsLines.slice(baseLines.length)) {
    const key = keyOf(line);
    if (seen.has(key)) continue;
    seen.add(key);
    appended.push(line);
  }
  const content = appended.length === 0 ? ours : [...oursLines, ...appended].join("\n") + (trailing ? "\n" : "");
  return { ok: true, content };
}

function canonical(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(",")}}`;
}

function deepEqual(a, b) {
  return canonical(a) === canonical(b);
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function mergeNode(base, ours, theirs, path, conflicts) {
  if (deepEqual(ours, theirs)) return ours;
  if (deepEqual(ours, base)) return theirs;
  if (deepEqual(theirs, base)) return ours;
  if (isPlainObject(base) && isPlainObject(ours) && isPlainObject(theirs)) {
    const merged = { ...ours };
    for (const key of new Set([...Object.keys(base), ...Object.keys(ours), ...Object.keys(theirs)])) {
      merged[key] = mergeNode(base[key] ?? null, ours[key] ?? null, theirs[key] ?? null, path ? `${path}.${key}` : key, conflicts);
    }
    return merged;
  }
  conflicts.push(path || "(root)");
  return ours;
}

/**
 * structuralJsonMerge(base, ours, theirs) — recursive union by JSON key
 * (decision D3). Answers `{ ok, content }` with a two-space render, or a
 * conflict naming every differing path, or `invalid-document` for a
 * side that does not parse.
 */
export function structuralJsonMerge(base, ours, theirs) {
  let b, o, t;
  try {
    b = JSON.parse(base);
    o = JSON.parse(ours);
    t = JSON.parse(theirs);
  } catch (error) {
    return { ok: false, reason: "invalid-document", detail: `a side does not parse as JSON — ${error.message}` };
  }
  const conflicts = [];
  const merged = mergeNode(b, o, t, "", conflicts);
  if (conflicts.length > 0) {
    return { ok: false, reason: "conflict", conflicts, content: ours };
  }
  return { ok: true, content: `${JSON.stringify(merged, null, 2)}\n` };
}

/**
 * unionLogEntries(base, ours, theirs) — the journal-entry union merge for
 * `docs/LOGS.md` (the `logs` file class): issue #498's scope reinforcement
 * (owner comment 2026-11-10T00:22), delivered with the shared-writer layer.
 *
 * The journal contract the algorithm relies on (`scripts/log-immutability.mjs`
 * enforces it at push time): `docs/LOGS.md` only ever grows by appends at EOF,
 * and one entry is one `## …` heading plus its body. The entry identity is the
 * exact heading line — deliberately not a timestamp grammar, because the real
 * journal carries heterogeneous stamps (full `YYYY-MM-DDTHH:MM:SSZ` from the
 * fragment writers, date-only and minute-precision entries from hand-written
 * sessions) and even a handful of legitimately repeated headings. The stamps
 * are still monotonic, which is what makes the union deterministic:
 *
 * - fast paths first: identical sides merge to themselves, a one-sided change
 *   is the changed side verbatim — bytes are never re-rendered;
 * - otherwise each side must be an **append-only extension of the base** — the
 *   base's block sequence (identities and bytes) appears as a strict prefix.
 *   A side that edited, reordered or dropped a committed entry is not an
 *   append: it refuses closed (`invalid-document`) for the human, never a
 *   silent rewrite;
 * - the new blocks past the base prefix are the union: the same identity with
 *   the same bytes deduplicates once; distinct identities are all kept,
 *   ordered by their stamp — normalized (`date-only` reads as midnight, full
 *   stamps keep their time), unparseable stamps order last — with ours before
 *   theirs on a tie; the same identity appended with different bodies, or one
 *   side appending a duplicate of the other's conflicting variant, is a real
 *   conflict written with markers into the content, never silently resolved;
 * - the prose before the first entry follows the standard three-way rule.
 *
 * Answers `{ ok: true, content }`, `{ ok: false, reason: "conflict", conflicts,
 * content }` with real conflict markers, or `{ ok: false, reason:
 * "invalid-document", detail }`.
 */
export function unionLogEntries(base, ours, theirs) {
  if (ours === theirs) return { ok: true, content: ours };
  const parsed = {};
  for (const [name, text] of [["base", base], ["ours", ours], ["theirs", theirs]]) {
    parsed[name] = parseLogDocument(text);
  }
  const baseIds = parsed.base.blocks.map((block) => block.heading);
  for (const name of ["ours", "theirs"]) {
    const side = parsed[name];
    const extended = side.blocks.length >= baseIds.length &&
      baseIds.every((heading, index) => side.blocks[index].heading === heading && side.blocks[index].text === parsed.base.blocks[index].text);
    if (!extended) {
      return {
        ok: false,
        reason: "invalid-document",
        detail: `${name} side is not an append-only extension of the base journal (an entry was edited, reordered or deleted) — a human resolves it`,
      };
    }
  }

  const conflicts = [];

  // Preamble: three-way like any shared prefix of prose.
  let preambleLines;
  if (equalLines(parsed.ours.preamble, parsed.theirs.preamble)) preambleLines = parsed.ours.preamble;
  else if (equalLines(parsed.ours.preamble, parsed.base.preamble)) preambleLines = parsed.theirs.preamble;
  else if (equalLines(parsed.theirs.preamble, parsed.base.preamble)) preambleLines = parsed.ours.preamble;
  else {
    conflicts.push({
      key: "preamble",
      ours: parsed.ours.preamble.join("\n"),
      theirs: parsed.theirs.preamble.join("\n"),
    });
    preambleLines = [
      "<<<<<<< ours (log preamble)",
      ...parsed.ours.preamble,
      "=======",
      ...parsed.theirs.preamble,
      ">>>>>>> theirs",
    ];
  }

  const tailOurs = parsed.ours.blocks.slice(baseIds.length);
  const tailTheirs = parsed.theirs.blocks.slice(baseIds.length);
  const tailBlocks = mergeLogTails(tailOurs, tailTheirs, conflicts);

  const lines = [
    ...preambleLines,
    ...parsed.base.blocks.flatMap((block) => block.lines),
    ...tailBlocks.flatMap((block) => block),
  ];
  const content = `${lines.join("\n")}\n`;
  if (conflicts.length > 0) return { ok: false, reason: "conflict", conflicts, content };
  return { ok: true, content };
}

/** `base`'s committed blocks pass through verbatim; the new tail is the union. */
function mergeLogTails(tailOurs, tailTheirs, conflicts) {
  const counts = new Map();
  for (const block of tailOurs) bump(counts, block.heading, "ours");
  for (const block of tailTheirs) bump(counts, block.heading, "theirs");
  const pairs = [];
  for (const [heading, count] of counts) {
    const oursRuns = tailOurs.filter((block) => block.heading === heading);
    const theirsRuns = tailTheirs.filter((block) => block.heading === heading);
    const shared = Math.min(oursRuns.length, theirsRuns.length);
    for (let index = 0; index < shared; index += 1) {
      if (oursRuns[index].text === theirsRuns[index].text) {
        pairs.push({ entry: oursRuns[index], kind: "shared" });
      } else {
        conflicts.push({ key: heading, ours: oursRuns[index].text, theirs: theirsRuns[index].text });
        pairs.push({
          entry: {
            heading,
            lines: [
              `<<<<<<< ours (log entry ${heading.replace(/^## /u, "")})`,
              ...oursRuns[index].lines,
              "=======",
              ...theirsRuns[index].lines,
              ">>>>>>> theirs",
            ],
            text: "",
          },
          kind: "conflict",
        });
      }
    }
    for (const block of oursRuns.slice(shared)) pairs.push({ entry: block, kind: "ours" });
    for (const block of theirsRuns.slice(shared)) pairs.push({ entry: block, kind: "theirs" });
  }
  // Stamp order over the NEW entries only — the base's order is untouchable.
  // ours entries lead on a stamp tie, so the order is deterministic.
  return pairs
    .map((pair, index) => ({ ...pair, index, key: stampOrderKey(pair.entry.heading) }))
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
    .map((pair) => pair.entry.lines);
}

function bump(counts, key, side) {
  counts.set(key, (counts.get(key)?.[side] ?? 0) + 1);
  return counts;
}

/**
 * Sort key for a heading's stamp, normalized: full ISO stamps keep their time,
 * date-only stamps read as midnight, minute stamps gain `:00`, and anything
 * else orders last. Variance in the real journal's shapes must not change the
 * order the appends landed in.
 */
function stampOrderKey(heading) {
  const full = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z)\b/.exec(heading);
  if (full) return full[1];
  const minute = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})Z?\b/.exec(heading);
  if (minute) return `${minute[1]}:00Z`;
  const day = /^(\d{4}-\d{2}-\d{2})\b/.exec(heading);
  if (day) return `${day[1]}T00:00:00Z`;
  return `\uFFFF${heading}`;
}

function equalLines(a, b) {
  return a.length === b.length && a.every((line, index) => line === b[index]);
}

/**
 * One parsed side: `{ preamble: string[], blocks: [{ heading, lines, text }] }`.
 * A block runs from its `##` heading through the last line before the next `##`
 * heading; everything before the first heading is the preamble. No grammar is
 * imposed on the heading here — the append-only structural check is what
 * refuses a journal that shape drifts in.
 */
function parseLogDocument(text) {
  const lines = text.split("\n");
  const firstHeading = lines.findIndex((line) => line.startsWith("## "));
  if (firstHeading === -1) return { preamble: lines, blocks: [] };
  const blocks = [];
  let current = null;
  for (let index = firstHeading; index < lines.length; index += 1) {
    if (lines[index].startsWith("## ")) {
      current = { heading: lines[index], lines: [] };
      blocks.push(current);
    }
    if (current) current.lines.push(lines[index]);
    else if (index >= firstHeading) {
      // Unreachable by construction; kept as a guard for future refactors.
      current = { heading: "", lines: [lines[index]] };
      blocks.push(current);
    }
  }
  for (const block of blocks) block.text = block.lines.join("\n");
  return { preamble: lines.slice(0, firstHeading), blocks };
}
