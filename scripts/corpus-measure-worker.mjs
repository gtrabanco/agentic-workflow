#!/usr/bin/env node
/**
 * corpus-measure-worker.mjs — worker thread for parallel corpus measurement.
 * Measures one commit's docs tree and returns the counters.
 */

import { parentPort, workerData } from "node:worker_threads";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { buildCorpus } from "../packages/agentic-workflow/src/findings-corpus/index.mjs";

const GIT_MAX_BUFFER = 64 * 1024 * 1024;

function resolveCommit(root, ref) {
  const result = spawnSync("git", ["-C", root, "rev-parse", "--verify", "--quiet", `${ref}^{commit}`], {
    encoding: "utf8",
    maxBuffer: GIT_MAX_BUFFER,
  });
  return result.status === 0 ? result.stdout.replace(/\n$/, "") : null;
}

function docsTreeOf(root, sha) {
  const result = spawnSync("git", ["-C", root, "rev-parse", `${sha}:docs`], {
    encoding: "utf8",
    maxBuffer: GIT_MAX_BUFFER,
  });
  return result.status === 0 ? result.stdout.replace(/\n$/, "") : null;
}

function counters(corpus) {
  return {
    findings: corpus.findings.length,
    reviewMarks: corpus.reviewMarks,
  };
}

const { root, sha } = workerData;
const resolved = resolveCommit(root, sha);
if (resolved === null) {
  parentPort.postMessage({ error: `${sha} does not resolve to a commit` });
  process.exit(1);
}

if (docsTreeOf(root, resolved) === null) {
  parentPort.postMessage({ findings: 0, reviewMarks: 0 });
  process.exit(0);
}

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "corpus-delta-archive-"));
try {
  const archive = spawnSync("bash", ["-c", `git -C "$0" archive "$1" docs | tar -x -C "$2"`, root, resolved, dir], {
    encoding: "utf8",
    maxBuffer: GIT_MAX_BUFFER,
  });
  if (archive.status !== 0) {
    parentPort.postMessage({ 
      error: `git archive ${resolved} failed (${archive.status}): ${(archive.stderr || archive.stdout || "").trim()}` 
    });
    process.exit(1);
  }
  const corpus = buildCorpus(dir, { resolveFold: () => null });
  parentPort.postMessage(counters(corpus));
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}