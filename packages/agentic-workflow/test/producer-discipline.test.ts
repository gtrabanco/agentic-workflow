#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/signalone/index.ts,packages/agentic-workflow/src/gate-receipt/index.ts,packages/agentic-workflow/src/review-receipt/index.ts,packages/agentic-workflow/src/repair-receipt/index.ts,packages/agentic-workflow/src/audit-pr-gate/index.ts packages/agentic-workflow/test/producer-discipline.test.ts obligations=contract,boundary,convention

/**
 * producer-discipline.test.ts — the decision-model discipline gate (issue
 * #444, unit `444-decision-substrate`, task P4, S6).
 *
 * A decision model is a **signal, never authority**: the gate, receipt and
 * verdict producers of this crate stay deterministic. This suite is the hard
 * rule that keeps it so — a single scan of the crate's producer source that
 * fails closed on any path from a gate, receipt or verdict producer into the
 * decision-model adapter (`packages/agentic-workflow/src/signalone/`).
 *
 * Three rules, each a named refusal:
 *
 *   D1 — no gate/receipt/verdict producer imports the adapter module (any
 *        spelling of the module path), nor its own `signal` dispatch entry;
 *   D2 — no gate/receipt/verdict producer reaches the adapter's one network
 *        call (`SystemOneClient`, `systemOneUrl`, `signalone`) or restates the
 *        audit-log path, so a producer cannot take the door around the import;
 *   D3 — the adapter itself never consults the deterministic verdict surfaces
 *        (`gate-receipt`, `review-receipt`, `repair-receipt`) — the signal
 *        never reads authority back.
 *
 * A fourth rule keeps the gate from going vacuous:
 *
 *   D4 — every declared producer surface exists in the tree, and the discipline
 *        scan reads the real files (a producer list that drifted away from the
 *        source would name nothing).
 *
 * `scanDiscipline` is pure over a `{files, texts}` model, so the injected red
 * run below judges the same code the live repository does instead of asserting
 * a copy of the rule: an injected import into a real producer is refused by
 * name, and the live tree passes.
 *
 * Run: `bun test packages/agentic-workflow/test/producer-discipline.test.ts`
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

/** The adapter's home inside the crate — the one module family a producer may
 *  never import (S6). A producer path is any file outside this directory. */
const ADAPTER_DIR = "packages/agentic-workflow/src/signalone/";

/**
 * The declared gate, receipt and verdict producers: the deterministic surfaces
 * whose output a change, a gate run or a review verdict is read from. Each one
 * carries the reason it must stay model-free.
 */
interface ProducerSurface {
  file: string;
  why: string;
}

const PRODUCERS: ProducerSurface[] = [
  { file: "packages/agentic-workflow/src/gate-receipt/index.ts", why: "the machine gate receipt (gate-receipt@1)" },
  { file: "packages/agentic-workflow/src/review-receipt/index.ts", why: "the review receipt (review-receipt@1)" },
  { file: "packages/agentic-workflow/src/repair-receipt/index.ts", why: "the red-gate repair receipt" },
  { file: "packages/agentic-workflow/src/audit-pr-gate/index.ts", why: "the PR merge gate's verdict" },
  { file: "packages/agentic-workflow/src/adversarial-verdict/index.ts", why: "the adversarial verdict surface" },
  { file: "packages/agentic-workflow/src/verify/Verify.ts", why: "the verification verdict (Verify.ts)" },
  { file: "packages/agentic-workflow/src/runner/sensors/phase-lint.ts", why: "the phase-lint PASS/BLOCKED verdict" },
  { file: "packages/agentic-workflow/src/runner/sensors/diff-guard.ts", why: "the diff-size gate" },
  { file: "packages/agentic-workflow/src/runner/sensors/workflow-status.ts", why: "the workflow-status sensor envelope" },
  { file: "packages/agentic-workflow/src/runner/sensors/pre-execution-snapshot.ts", why: "the pre-execution snapshot gate" },
];

/** An import of the adapter module: any quote style, any relative spelling. */
const ADAPTER_IMPORT = /(?:from|import)\s*\(?\s*["'][^"']*signalone(?:\/[^"']*)?["']/u;

/** The adapter's unreachable-from-a-producer names: the client class, its URL
 *  builder, and the audit-log path a producer would have to write to bypass
 *  the CLI. */
const ADAPTER_SURFACE = /\b(?:SystemOneClient|systemOneUrl|SIGNAL_RESULT_CONTRACT|DECISION_AUDIT_LOG_REL|signal-result@1)\b/u;

/** The deterministic verdict surfaces the adapter itself may not import. */
const AUTHORITY_SURFACE = /from\s+["'][^"']*(?:gate-receipt|review-receipt|repair-receipt)[^"']*["']/u;

/** The `signal` dispatch entry in the shipped command table — a producer is a
 *  deterministic command and never dispatches the adapter. */
const SIGNAL_DISPATCH = /\bsignal\s*:\s*lazy\(/u;

interface DisciplineFinding {
  code: string;
  file: string;
  detail: string;
}

interface DisciplineModel {
  producers: ProducerSurface[];
  /** Every scanned file (crate source, repository-relative) and its text. */
  targets: string[];
  texts: Map<string, string>;
  /** The adapter's own files, judged by D3 alone. */
  adapter: string[];
}

/** Every non-test TypeScript source under `packages/agentic-workflow/src`. */
function scanTargets(root: string): string[] {
  const targets: string[] = [];
  const walk = (dir: string): void => {
    const abs = path.join(root, dir);
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(abs, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      const rel = `${dir}/${entry.name}`;
      if (entry.isDirectory()) walk(rel);
      else if (/\.[cm]?ts$/u.test(entry.name) && !/\.test\.[cm]?ts$/u.test(entry.name)) targets.push(rel);
    }
  };
  walk("packages/agentic-workflow/src");
  return targets;
}

function adapterFiles(targets: string[]): string[] {
  return targets.filter((file) => file.startsWith(ADAPTER_DIR));
}

/**
 * Run D1–D4 over a model of the tree. Pure: the live case builds the model
 * from disk, the injected red case mutates it.
 */
export function scanDiscipline(model: DisciplineModel): DisciplineFinding[] {
  const findings: DisciplineFinding[] = [];
  const read = (file: string): string => model.texts.get(file) ?? "";
  const present = new Set(model.targets);

  // D4 — a declared producer surface that left the tree is named, so a
  // producer list that drifted away from the source cannot go quiet.
  for (const producer of model.producers) {
    if (!present.has(producer.file)) {
      findings.push({ code: "missing-producer-surface", file: producer.file, detail: `the declared producer surface is not in the scanned tree (${producer.why})` });
    }
  }
  const producerFiles = new Set(model.producers.map((producer) => producer.file));

  if (model.adapter.length === 0 && model.targets.length > 0) {
    findings.push({ code: "missing-adapter", file: ADAPTER_DIR, detail: "the adapter directory is not in the scanned tree — the gate would be vacuous" });
  }

  // D1/D2 — a gate, receipt or verdict producer never reaches the adapter.
  for (const file of model.targets) {
    if (!producerFiles.has(file)) continue;
    if (file.startsWith(ADAPTER_DIR)) continue;
    const text = read(file);
    const importHit = ADAPTER_IMPORT.exec(text);
    if (importHit !== null) {
      findings.push({
        code: "producer-imports-adapter",
        file,
        detail: `D1: a gate/receipt/verdict producer imports the decision-model adapter: ${importHit[0]}`,
      });
    }
    const surfaceHit = ADAPTER_SURFACE.exec(text);
    if (surfaceHit !== null) {
      findings.push({
        code: "producer-reaches-adapter",
        file,
        detail: `D2: a gate/receipt/verdict producer names the adapter's network surface: ${surfaceHit[0]}`,
      });
    }
    const dispatchHit = SIGNAL_DISPATCH.exec(text);
    if (dispatchHit !== null && file.endsWith("runner-commands.ts")) {
      findings.push({
        code: "producer-dispatches-signal",
        file,
        detail: `D2: the command table dispatches the adapter from a producer surface: ${dispatchHit[0]}`,
      });
    }
  }

  // D3 — the adapter never reads the deterministic authority surfaces back.
  for (const file of model.adapter) {
    const text = read(file);
    const authority = AUTHORITY_SURFACE.exec(text);
    if (authority !== null) {
      findings.push({
        code: "adapter-reads-authority",
        file,
        detail: `D3: the decision-model adapter imports a deterministic verdict surface: ${authority[0]}`,
      });
    }
  }

  return findings;
}

/** The live model: every crate source file's text, read once. */
function liveModel(): DisciplineModel {
  const targets = scanTargets(repoRoot);
  const texts = new Map<string, string>(targets.map((file) => [file, fs.readFileSync(path.join(repoRoot, file), "utf8")]));
  return { producers: PRODUCERS, targets, texts, adapter: adapterFiles(targets) };
}

/* ------------------------------------------------------------------- cases */

test("#444 D1–D4: the live repository satisfies the decision-model discipline gate", () => {
  const findings = scanDiscipline(liveModel());
  assert.deepEqual(
    findings,
    [],
    `the decision-model discipline gate is broken:\n${findings.map((finding) => `${finding.code} ${finding.file}: ${finding.detail}`).join("\n")}`,
  );
});

test("#444 D4: the gate is not vacuous — every declared producer surface exists and the adapter is scanned", () => {
  const model = liveModel();
  assert.ok(model.producers.length >= 8, `the producer list declares the gate/receipt/verdict surfaces (${model.producers.length})`);
  for (const producer of model.producers) {
    assert.ok(model.targets.includes(producer.file), `${producer.file} is scanned`);
    assert.ok(model.texts.get(producer.file)!.length > 0, `${producer.file} is readable`);
  }
  assert.ok(model.adapter.length > 0, "the adapter's own files are scanned by D3");
  for (const file of model.adapter) assert.ok(file.startsWith(ADAPTER_DIR), `${file} lives under the adapter directory`);
});

test("#444 D1 injected disagreement: a gate/receipt/verdict producer that imports the adapter fails by name", () => {
  const model = liveModel();
  const producer = model.producers[0].file;
  const text = model.texts.get(producer)!;
  model.texts.set(producer, `import { main as signalMain } from "../signalone/index.ts";\n${text}`);
  const findings = scanDiscipline(model);
  assert.ok(
    findings.some((finding) => finding.code === "producer-imports-adapter" && finding.file === producer),
    `a producer import of the adapter is refused: ${JSON.stringify(findings)}`,
  );
});

test("#444 D2 injected disagreement: a producer reaching the adapter's network surface fails even without an import", () => {
  const model = liveModel();
  const producer = model.producers[1].file;
  const text = model.texts.get(producer)!;
  model.texts.set(producer, `${text}\nexport const leaked = "signal-result@1";\n`);
  const findings = scanDiscipline(model);
  assert.ok(
    findings.some((finding) => finding.code === "producer-reaches-adapter" && finding.file === producer),
    `a producer naming the adapter surface is refused without an import line: ${JSON.stringify(findings)}`,
  );
});

test("#444 D3 injected disagreement: the adapter importing a deterministic verdict surface is refused", () => {
  const model = liveModel();
  const adapter = model.adapter[0];
  const text = model.texts.get(adapter)!;
  model.texts.set(adapter, `import { verifyGateReceipt } from "../gate-receipt/index.ts";\n${text}`);
  const findings = scanDiscipline(model);
  assert.ok(
    findings.some((finding) => finding.code === "adapter-reads-authority" && finding.file === adapter),
    `an adapter reading authority back is refused: ${JSON.stringify(findings)}`,
  );
});

test("#444 D4 injected disagreement: a withdrawn producer surface is named, never silently dropped", () => {
  const model = liveModel();
  const withdrawn = model.producers[0];
  model.targets = model.targets.filter((file) => file !== withdrawn.file);
  model.texts.delete(withdrawn.file);
  const findings = scanDiscipline(model);
  assert.deepEqual(
    findings.map((finding): [string, string] => [finding.code, finding.file]),
    [["missing-producer-surface", withdrawn.file]],
    "the surfaces the gate lost are named, and nothing else is invented",
  );
});
