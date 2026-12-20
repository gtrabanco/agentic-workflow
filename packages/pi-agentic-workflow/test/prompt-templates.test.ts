// test-obligation: protects=packages/pi-agentic-workflow/prompts obligations=contract,distribution-contract,convention

/**
 * prompt-templates.test.mjs — the minimal authoring mode ships as two prompt
 * templates (issue #890 S2).
 *
 * The mode existed only in the owner's host prompt directory, so a fresh clone,
 * a contributor and a target project inherited nothing from it. Shipping them as
 * package resources makes three claims checkable here, and each one has a
 * failure the host produces silently:
 *
 *   - **the reader accepts them.** The host parses a prompt template's
 *     frontmatter with YAML, so an unquoted `[a, b]` `argument-hint:` is a flow
 *     sequence and the whole template is rejected — the #726 class this
 *     repository already paid for once in skills/.
 *   - **the manifest ships them.** A resource root the `pi` manifest does not
 *     declare is an install that never sees the command, and a root missing
 *     from `files` is declared but absent from the tarball.
 *   - **the contract survives an edit.** The issue names the frozen halves as
 *     the templates' source of truth (the apply shape's ledger freeze and
 *     correction bounds; the review shape's read-only limits and its receipt),
 *     so a rewrite that drops them is a defect, not a wording preference.
 *   - **the hint and the body agree.** The host substitutes only the
 *     placeholders the body carries, so a slot the frontmatter declares and
 *     the body never reads is an argument the caller passes and the prompt
 *     drops silently — the hint is the command's interface, not decoration.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { parse as parseYaml } from "yaml";

const PKG_DIR = resolve(import.meta.dirname, "..");
const PROMPTS = join(PKG_DIR, "prompts");
const MANIFEST = JSON.parse(readFileSync(join(PKG_DIR, "package.json"), "utf8"));

/** The two renamed commands the owner decision promotes, in the order it names them. */
const EXPECTED = ["aw-apply", "aw-review"];

/** The host's own extraction: strip a BOM, normalize newlines, take the first fence. */
export function frontmatterOf(text: string): string | null {
  const normalized = text.replace(/^\uFEFF/u, "").replace(/\r\n/gu, "\n").replace(/\r/gu, "\n");
  if (!normalized.startsWith("---")) return null;
  const end = normalized.indexOf("\n---", 3);
  return end === -1 ? null : normalized.slice(4, end);
}

const read = (name: string) => readFileSync(join(PROMPTS, `${name}.md`), "utf8");
const templates = () => readdirSync(PROMPTS).filter((file) => file.endsWith(".md")).map((file) => file.slice(0, -3)).sort();

test("S2: the package ships exactly the two templates the issue names", () => {
  assert.deepEqual(templates(), [...EXPECTED].sort(), "a stray prompt file is a command nobody documented");
});

for (const name of EXPECTED) {
  test(`S2: /${name} parses through the host reader`, () => {
    const block = frontmatterOf(read(name));
    assert.notEqual(block, null, `${name}: no frontmatter fence`);
    const meta = parseYaml(block!);
    assert.equal(typeof meta.description, "string", `${name}: description is the completion text and must be a string`);
    assert.ok(meta.description.trim().length > 20, `${name}: the description must say what the command is for`);
    // The failure the host produces is silence: a flow sequence rejects the file.
    assert.equal(typeof meta["argument-hint"], "string", `${name}: argument-hint must be a YAML string, never a sequence`);
    assert.match(meta["argument-hint"], /[[<]/u, `${name}: the hint names its arguments`);
  });

  test(`S2: /${name} consumes its invocation arguments`, () => {
    // The apply template takes the whole line; the review template takes its
    // arguments positionally. Either way a template that substitutes nothing
    // silently drops what the caller typed, which is the failure this reads.
    assert.match(
      read(name),
      /\$(?:ARGUMENTS\b|@\b|[1-9]\b|\{[1-9@]:)/u,
      `${name}: the template must consume the invocation's arguments`,
    );
  });
}

test("S2: the manifest declares the resource root and the tarball carries it", () => {
  assert.deepEqual(MANIFEST.pi?.prompts, ["./prompts/*.md"], "pi.prompts is the resource root the host loads");
  assert.ok(
    (MANIFEST.files ?? []).includes("prompts"),
    "a resource root missing from `files` is declared but never packed",
  );
});

test("S2: the apply shape keeps its frozen ledger and its correction bounds", () => {
  const text = read("aw-apply");
  for (const heading of [
    "## 5. Freeze the planning ledgers before the first line of code",
    "## 6. Implement test-first, differential, in slices",
    "## 8. Verify like a writer, hand off like one",
    "## 9. Correction bounds (hard)",
  ]) {
    assert.ok(text.includes(heading), `the apply contract lost "${heading}"`);
  }
});

test("S2: the apply shape writes state through the runners that own it", () => {
  // The independent obligation this pins is the state-write rule the delivered
  // units exercised (the 916/928/929 corrections, the 926 row-remove writer): a
  // roadmap row moves through the writers with their own guards (CAS
  // expectation, key-preserve), a row removal goes through
  // `ceremony roadmap row-remove`, a journal correction goes through
  // --supersedes, and a consumed ledger is validated by the strict reader the
  // moment it is written — never hand-edited prose anywhere.
  const text = read("aw-apply");
  for (const marker of [
    "roadmap row-upsert",
    "roadmap fixrow",
    "--expect",
    "key-cell rule",
    "row-remove",
    "journal write --supersedes",
    "unit-doc validate",
    "ceremony tier classify",
  ]) {
    assert.ok(text.includes(marker), `the apply contract lost the state-write marker "${marker}"`);
  }
});

test("S2: both commands reach the CLI through the resolved pin, never a spelled launcher", () => {
  // The independent obligation this pins is the invocation route (owner:
  // skills/runner-contract/references/RUNNER.md): the commands bootstrap the
  // universal CLI through `runner resolve` run at the canary tag, run every
  // command at the exact pin the answer carries, and re-resolve when the pin,
  // the shell or the override changes. A template that spells a bare launcher,
  // a hard-coded version or `latest` re-opens the drift the runner contract
  // exists to remove; a template that spells a local worktree bin only works
  // in the authoring checkout.
  for (const name of EXPECTED) {
    const text = read(name);
    assert.match(
      text,
      /bunx @gtrabanco\/agentic-workflow@canary runner resolve --json/u,
      `${name}: the bootstrap resolve is missing`,
    );
    assert.match(
      text,
      /exact pin the (?:answer|resolve) (?:carries|answered)/u,
      `${name}: the run-at-the-answered-pin rule is missing`,
    );
    assert.match(
      text,
      /re-resolve/u,
      `${name}: the re-resolve rule is missing`,
    );
    for (const banned of [
      /`agentic-workflow `/u,
      /@latest\b/u,
      /packages\/agentic-workflow\/bin\//u,
    ]) {
      assert.doesNotMatch(
        text.replace(/^---[\s\S]*?---\n/u, ""),
        banned,
        `${name}: the template spells a launcher the runner contract retired`,
      );
    }
  }
});

test("S2: the review shape keeps its read-only limits and its receipt", () => {
  const text = read("aw-review");
  for (const marker of [
    "strictly read-only",
    "no `git commit`, no `git push`",
    "EXTERNAL VERIFY — base:",
    "Blocker** = a change-caused defect",
  ]) {
    assert.ok(text.includes(marker), `the review contract lost "${marker}"`);
  }
});

test("S2: the review verdict filters what the record already owns", () => {
  // The independent obligation this pins is the noise rule the delivered
  // units paid for: the duplicate Fixes row was re-reported as an advisory by
  // three consecutive receipts, and lane-only or owner-state gaps kept
  // surfacing as ceremony findings on a mode that never runs the lane. A
  // defect the unit's own record already carries (a prior receipt, the fix
  // index, known-issues, the timeout allowlist, or the issues those records
  // name) is counted once on a Known: line and never re-reported; the
  // verdict judges the mode's own contract, never what only the lane
  // produces; and a recorded count is validated by the claim it carries,
  // never recomputed with another denominator.
  const text = read("aw-review");
  for (const marker of [
    "already recorded",
    "Known:",
    "worsened",
    "the mode's own contract",
    "never recomputed",
  ]) {
    assert.ok(text.includes(marker), `the review contract lost the noise-rule marker "${marker}"`);
  }
});

test("S2: the portable prompts name their source of truth (owner decision 2026-12-11)", () => {
  // The independent obligation this pins is the second-copy rule (IR11): the
  // templates are the portable, ceremony-free projection of a contract whose
  // owner lives in the repository's own skills tree, and a session in another
  // repository cannot reach that owner. A second copy is allowed exactly
  // there — where the consumer cannot reach the owner — and it must say whose
  // it is: the source, the owning skill file, and the projection's scope (the
  // routing targets exist only in the owner repository).
  for (const name of EXPECTED) {
    const text = read(name);
    assert.match(
      text,
      new RegExp(
        "Source of truth: gtrabanco/agentic-workflow · `skills/" + name + "/SKILL.md`",
        "u",
      ),
      `${name}: the source-of-truth citation is missing`,
    );
    assert.match(
      text,
      /portable, ceremony-free projection/u,
      `${name}: the projection scope is missing`,
    );
    assert.match(
      text,
      /executes locally only/u,
      `${name}: the local-only routing statement is missing`,
    );
    assert.match(
      text,
      /the owner skill is reachable and takes precedence/u,
      `${name}: the owner-precedence rule is missing — a session in the owner repository must follow the skill, not this projection`,
    );
  }
});

test("S2: every slot the argument-hint declares is substituted by the body", () => {
  // The independent obligation this pins is the host's substitution contract
  // (docs/prompt-templates.md): `$N`/`${N:-…}` insert an argument, and nothing
  // else carries one into the prompt. A slot the frontmatter declares and the
  // body never reads is therefore an argument the caller passes and the
  // expansion silently drops — the external-verify B1 class.
  for (const name of EXPECTED) {
    const text = read(name);
    const hint = String(parseYaml(frontmatterOf(text)!)["argument-hint"]);
    const slots = [...hint.matchAll(/<[^>]+>|\[[^\]]+\]/gu)].length;
    const body = text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/u, "");
    // `$ARGUMENTS`/`$@` insert every argument, so they cover every declared slot.
    if (/\$(?:ARGUMENTS\b|@)/u.test(body)) continue;
    for (let slot = 1; slot <= slots; slot += 1) {
      assert.match(
        body,
        new RegExp(String.raw`\$\{${slot}[:-]|\$${slot}\b`, "u"),
        `${name}: the hint declares slot ${slot} but the body never substitutes it — the caller's argument would be dropped silently`,
      );
    }
  }
});
