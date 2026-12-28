// config-extension.test.ts — the pi section's published descriptor (issue #427).
//
// The CLI discovers `agentic-workflow.config.json`; this suite pins it to the
// module the extension actually validates with, so a schema edit cannot ship a
// descriptor that disagrees with the runtime.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { PI_CONFIG_EXTENSION } from "@gtrabanco/pi-core/config/extension";

test("the committed descriptor is byte-equal to the module's published section", () => {
  const committed = JSON.parse(readFileSync(new URL("../../pi-agentic-workflow/agentic-workflow.config.json", import.meta.url), "utf8"));
  assert.deepEqual(committed, PI_CONFIG_EXTENSION);
});

test("the section is package-specific and names its own file", () => {
  assert.equal(PI_CONFIG_EXTENSION.contract, "config-extension@1");
  assert.equal(PI_CONFIG_EXTENSION.key, "pi");
  assert.equal(PI_CONFIG_EXTENSION.file, "pi-agentic-workflow", "the canonical identity is the stem (#740 S4)");
  assert.equal(PI_CONFIG_EXTENSION.schema.additionalProperties, false);
  assert.equal((PI_CONFIG_EXTENSION.defaults.default as Record<string, unknown>).model, "inherit");
});

// Issue #1124 S3: the published descriptor advertises the same entry grammar
// the runtime validator accepts — the provider-namespaced `provider:profile`
// spelling — or a companion's `nan:balanced` selection is refused by the CLI's
// descriptor while the package accepts it.
test("the presetProfile descriptor pattern accepts the provider-namespaced spelling", () => {
  const preset = (PI_CONFIG_EXTENSION.schema.properties as Record<string, any>).presetProfile;
  const entryPatterns = [preset.anyOf[0].pattern, preset.anyOf[1].items.pattern];
  for (const pattern of entryPatterns) {
    const compiled = new RegExp(pattern, "u");
    assert.ok(compiled.test("nan:balanced"), `the descriptor pattern ${pattern} accepts a namespaced entry`);
    assert.ok(compiled.test("qdiv0:unlimited"), "and the other companion's spelling");
    assert.ok(!compiled.test("nan:balanced:extra"), "one namespace colon, never two");
    assert.ok(!compiled.test("nan:bad name"), "the profile segment keeps the slug shape");
  }
});
