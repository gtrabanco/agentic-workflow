// runner-description-parity.test.ts — agentic_workflow_run's retrieval
// document names every subcommand the published registry carries (issue #794,
// AC1; unit 794-runner-mapping-discovery P1, red-first).
//
// The tool's `description` is the BM25 document a deferred-tool search matches:
// `searchTools('<subcommand>', { namespace: 'agentic-workflow' })` hits only if
// the subcommand's own name is present in the text. Splitting the registry into
// family summaries meant most subcommands were unnamed and the rest starved —
// sessions then improvised onto the dev working copy. This suite binds the
// pairing the other direction: the paired crate's `HELP_REGISTRY` is the
// published superset, and every key it publishes must appear in the retrieval
// document. A subcommand added to the dispatch table without landing in the
// description is a red suite, never a silent miss.
//
// Red-first contract (issue #794 plan P1): this suite lands observed failing
// against the current families-only description, naming the absent
// subcommands; the derivation in `runnerRunSpec` (plan P2) turns it green.

// test-obligation: protects=packages/pi-agentic-workflow/src/extension/workflow-tools.ts obligations=contract,distribution-contract

import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
/** The paired crate is a pinned dependency; its registry is the published truth. */
const helpModule = await import(
  pathToFileURL(require.resolve("@gtrabanco/agentic-workflow/runner/help")).href
);

const FAMILIES = ["editing", "sensor", "guard", "lane", "forge", "knowledge", "tooling"];

async function loadModule() {
  return import("../dist/extension/workflow-tools.js");
}

function runnerDoor(tools: Array<{ name: string; description: string; exposure?: string; annotations?: { readOnlyHint?: boolean } }>) {
  const run = tools.find((tool) => tool.name === "agentic_workflow_run");
  assert.ok(run, "the generic runner door exists");
  return run;
}

test("the runner door's retrieval document names every subcommand the published registry carries", async () => {
  const { HELP_NAMES } = helpModule as unknown as { HELP_NAMES: string[] };
  assert.ok(HELP_NAMES.length >= 79, `the registry publishes ${HELP_NAMES.length} subcommands`);
  const { createWorkflowTools } = (await loadModule()) as unknown as { createWorkflowTools: () => Array<{ name: string; description: string; exposure?: string; annotations?: { readOnlyHint?: boolean } }> };
  const door = runnerDoor(createWorkflowTools());
  const absent = HELP_NAMES.filter((name) => {
    const pattern = new RegExp(`\\b${name}\\b`, "u");
    return !pattern.test(door.description);
  });
  assert.deepEqual(
    absent,
    [],
    `the retrieval document names ${HELP_NAMES.length - absent.length} of ${HELP_NAMES.length}`
      + ` registry subcommands; absent: ${absent.join(", ")}`,
  );
});

test("the retrieval document keeps the `help <subcommand>` pointer and the family index", async () => {
  const { createWorkflowTools } = (await loadModule()) as unknown as { createWorkflowTools: () => Array<{ name: string; description: string; exposure?: string; annotations?: { readOnlyHint?: boolean } }> };
  const door = runnerDoor(createWorkflowTools());
  assert.match(door.description, /help <subcommand>/u, "the door points at the CLI's own registry for exact ops and flags");
  for (const family of FAMILIES) {
    assert.match(door.description, new RegExp(`\\b${family}\\b`, "u"), `the document still names the \`${family}\` family`);
  }
});

test("the door stays a deferred, read-only tool", async () => {
  const { createWorkflowTools } = (await loadModule()) as unknown as { createWorkflowTools: () => Array<{ name: string; description: string; exposure?: string; annotations?: { readOnlyHint?: boolean } }> };
  const door = runnerDoor(createWorkflowTools());
  assert.equal(door.exposure, "deferred", "enumeration rides the existing description, not a new declared surface");
  assert.equal(door.annotations?.readOnlyHint, true, "the door stays read-only");
});
