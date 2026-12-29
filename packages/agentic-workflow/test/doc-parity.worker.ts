/**
 * doc-parity.worker.ts — one slice of the owner-parity corpus sweep, on its own
 * thread (test-local support module of `doc.structure.test.ts`'s S11 case).
 *
 * The heading-parity case compares `docops.sectionsWithIds` against
 * `scanChunks` on every tracked markdown document. Both passes are driven by
 * the same `mdast-util-from-markdown` parse, which is pure CPU — on the
 * repository corpus (~2,250 files, ~34 MB, `docs/LOGS.md` alone is 4 MB) a
 * single thread measured 109–169 s under gate-pool load, past every bound that
 * is not "make the wall bigger". The sweep is embarrassingly parallel per file
 * and the comparison is deterministic per file, so the work moves to
 * `node:worker_threads`: the parent hands each worker a slice of the corpus,
 * the worker runs the same parsers and the same per-file comparison, and one
 * message carries the slice's rows back (the `scripts/corpus-measure-worker.ts`
 * shape). A runtime that cannot start a worker measures in the calling thread
 * — same rows, only the wall clock changes.
 *
 * Nothing here duplicates the product: the worker imports the same
 * `src/doc/docops.ts` and `src/doc/chunks.ts` the case asserted against
 * serially, so the parity property under test is byte-for-byte the same one —
 * only its wall clock is optimised. The per-file comparison lives in
 * `compareDocParity`, exported for the parent's serial fallback; the worker
 * entry guards on `parentPort`, so importing this module from the parent
 * thread has no side effect.
 */

import { parentPort, workerData } from "node:worker_threads";

import { sectionsWithIds } from "../src/doc/docops.ts";
import { scanChunks } from "../src/doc/chunks.ts";

/** One corpus file handed to a worker slice. */
export interface ParityFile {
  relative: string;
  content: string;
}

/** One file's parity verdict: the rows the S11 case aggregates. */
export interface ParityRow {
  relative: string;
  paired: number;
  artifacts: string[];
  swallowed: string[];
  drifted: string[];
}

/**
 * The per-file comparison the S11 heading-parity case asserts. Both directions:
 * a chunk heading the markdown tree does not have (`artifacts`), and a section
 * the chunker never produced (`swallowed`) — with id drift (`drifted`) between
 * the paired remainder. One scanner means neither can happen.
 */
export function compareDocParity({ relative, content }: ParityFile): ParityRow {
  const sections = sectionsWithIds(content, relative);
  const chunks = scanChunks(content, relative).chunks.filter((chunk) => chunk.section !== null);
  const sectionLines = new Set(sections.map((section) => section.lines[0]));
  const byLine = new Map(chunks.map((chunk) => [chunk.lines[0], chunk.id]));
  const artifacts: string[] = [];
  const swallowed: string[] = [];
  const drifted: string[] = [];
  let paired = 0;
  for (const chunk of chunks) {
    if (!sectionLines.has(chunk.lines[0])) artifacts.push(`${relative}:${chunk.lines[0]}`);
  }
  for (const section of sections) {
    const chunkId = byLine.get(section.lines[0]);
    if (chunkId === undefined) {
      swallowed.push(`${relative}:${section.lines[0]}`);
      continue;
    }
    paired += 1;
    if (chunkId !== section.id) drifted.push(`${relative}:${section.lines[0]} chunk=${chunkId} index=${section.id}`);
  }
  return { relative, paired, artifacts, swallowed, drifted };
}

/** The parent hands one slice; the answer is one message with the same rows a
 *  serial sweep would have produced, in slice order. The `workerData` destructure
 *  is guarded so importing the module from the parent thread (its fallback path)
 *  has no side effect. */
const data = workerData as { files?: ParityFile[] } | null;

if (parentPort !== null && data !== null && Array.isArray(data.files)) {
  try {
    parentPort.postMessage({ rows: data.files.map(compareDocParity) });
  } catch (error) {
    parentPort.postMessage({ error: String((error as { message?: string } | null)?.message ?? error) });
  }
}
