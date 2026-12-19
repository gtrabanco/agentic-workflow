#!/usr/bin/env node
/**
 * corpus-measure-worker.mjs — one slice of a corpus sweep, on its own thread.
 *
 * The parent hands a slice of `{ key, commit }` and gets the same counters the
 * reader answers with in the calling thread: this module owns nothing but the
 * loop and one session across it, and it measures through the check's own
 * exported entry so both legs cannot disagree about what a measurement is.
 *
 * One message out — the whole slice — so no correlation id is needed and a
 * worker that dies mid-slice is a rejected promise the parent falls back from.
 */

import { parentPort, workerData } from "node:worker_threads";

import { createMeasureSession } from "./corpus-delta-check.mjs";

const { root, tasks } = workerData;

try {
  const session = createMeasureSession(root);
  const results = tasks.map((task) => ({ key: task.key, commit: task.commit, counts: session.at(task.commit) }));
  parentPort.postMessage({ results });
} catch (error) {
  parentPort.postMessage({ error: String(error?.message ?? error) });
}
