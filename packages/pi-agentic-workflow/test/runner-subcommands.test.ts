// runner-subcommands.test.ts — the subcommand leaf `agentic_workflow_run`'s
// retrieval document is built from (issue #794, finding F1).
//
// The description names every subcommand the paired crate's published registry
// carries, and registering the door may not pay that registry's module graph to
// learn the names: `help.mjs` pulls ~30 modules (19 of them `ceremony/*`) to
// export a list, 46–110 ms cold in every pi session, while the text is consumed
// only at deferred-search time (F1, review cycle 1). The extension therefore
// imports `src/extension/runner-subcommands.generated.ts` — a leaf projected from
// the live registry by `scripts/runner-subcommands.mjs` — and this suite is the
// pin between the two: a registry that grows without a regenerated leaf goes red
// here naming the subcommands the leaf is missing, and a hand-edited leaf goes
// red too, because its bytes must be exactly the generator's own output.
//
// test-obligation: protects=packages/pi-agentic-workflow/src/extension/runner-subcommands.generated.ts,packages/pi-agentic-workflow/scripts/runner-subcommands.mjs obligations=contract,distribution-contract

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PKG_DIR = join(dirname(fileURLToPath(import.meta.url)), "..");
const LEAF = join(PKG_DIR, "src", "extension", "runner-subcommands.generated.ts");

const { loadPublishedNames, renderLeaf } = await import("../scripts/runner-subcommands.mjs");
const published = await loadPublishedNames();

async function leafNames() {
  const { PUBLISHED_RUNNER_SUBCOMMANDS } = await import(
    "../dist/extension/runner-subcommands.generated.js"
  );
  return [...PUBLISHED_RUNNER_SUBCOMMANDS];
}

test("the leaf names exactly the subcommands the published registry carries", async () => {
  const leaf = await leafNames();
  const absent = published.filter((name: string) => !(leaf as string[]).includes(name));
  const extra = leaf.filter((name: string) => !(published as readonly string[]).includes(name));
  assert.deepEqual(
    { absent, extra },
    { absent: [], extra: [] },
    `the leaf carries ${leaf.length} of the registry's ${published.length} subcommands;`
      + ` regenerate it with \`bun scripts/runner-subcommands.mjs\``,
  );
});

test("the leaf is the generator's own output, never a hand edit", async () => {
  const committed = readFileSync(LEAF, "utf8");
  assert.equal(
    committed,
    renderLeaf(published),
    "the committed leaf differs from the generator's rendering — run `bun scripts/runner-subcommands.mjs`",
  );
});

test("the leaf is sorted and unique, so a registry change diffs one line per name", async () => {
  const leaf = await leafNames();
  assert.ok(leaf.length > 0, "the leaf is never empty");
  assert.deepEqual(leaf, [...new Set(leaf)].sort(), "sorted and unique: one placement per name");
});

// The cost this fixes lives in the *built* extension: a runtime resolve of the
// registry's module path is what re-grows the graph, so the build output must
// not name it. The check is textual on purpose — it sees exactly the artifact a
// session loads, and the leaf makes a dynamic spelling of the same path
// unnecessary rather than merely absent.
test("the built extension never names the registry module it replaced", () => {
  const built = readFileSync(join(PKG_DIR, "dist", "extension", "workflow-tools.js"), "utf8");
  assert.doesNotMatch(
    built,
    /runner\/help\.mjs/u,
    "registration reads the projected leaf; the registry's module graph stays out of the session",
  );
});
