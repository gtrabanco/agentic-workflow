/**
 * doctor.cli.test.mjs — the `doctor` subcommand's surface (issue #537 S2).
 *
 * Everything asserted here is at the CLI boundary: the fixed block, the JSON
 * envelope, the exit-code mapping and the read-only invariant (a scratch tree is
 * byte-identical after a run). The probes are the real ones — this suite runs
 * against a scratch root so no project file of this repository is read.
 *
 * Every case that spawns the bin carries `{ timeout: 30_000 }` — one spawn
 * costs ~2.7s on this host (the doctor's real probes; `serena --version` alone
 * is seconds on a cold interpreter), so a two-spawn case crosses bun's 5s
 * default under a plain `bun test <file>` run. The package suite already runs
 * with `--timeout=30000`; the per-test budget makes the file's own declared
 * check command exit 0 under any runner (measured 2026-11-15).
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { CHECK_PROBES } from "../src/doctor/checks.ts";
import { DOCTOR_CHECK_STATUSES } from "../src/doctor/vocabulary.ts";

const BIN = fileURLToPath(new URL("../bin/agentic-workflow.ts", import.meta.url));

function run(...args: string[]): { status: number | null; stdout: string; stderr: string } {
  const result = spawnSync(process.execPath, [BIN, ...args], { encoding: "utf8" });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

/** The same spawn with an explicit cwd and env — the carriers agree only over one root. */
function runIn({ cwd, env = process.env }: { cwd: string; env?: NodeJS.ProcessEnv }, ...args: string[]): { status: number | null; stdout: string; stderr: string } {
  const result = spawnSync(process.execPath, [BIN, ...args], { encoding: "utf8", cwd, env });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

/** The environment without a PI WEB session: the relay row's deterministic floor. */
function withoutPiWeb(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  delete env.PI_WEB_SESSION;
  delete env.PI_WEB_SESSIOND_SOCKET;
  delete env.PI_WEB_SESSIOND_PORT;
  delete env.PI_WEB_DATA_DIR;
  return env;
}

/** Every file under `root` with its bytes, so a write of any kind shows up. */
function snapshot(root: string): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (dir: string, prefix: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const absolute = path.join(dir, entry.name);
      const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        out[`${relative}/`] = "<dir>";
        walk(absolute, relative);
      } else if (entry.isFile()) {
        out[relative] = readFileSync(absolute, "utf8");
      } else if (entry.isSymbolicLink()) {
        out[relative] = "<link>";
      }
    }
  };
  walk(root, "");
  return out;
}

function scratchProject() {
  const root = mkdtempSync(path.join(tmpdir(), "doctor-cli-"));
  writeFileSync(path.join(root, "README.md"), "# a target project\n");
  mkdirSync(path.join(root, "src"), { recursive: true });
  writeFileSync(path.join(root, "src", "index.js"), "export const x = 1;\n");
  return root;
}

test("`doctor --json` prints the doctor@1 envelope with one row per documented surface", { timeout: 30_000 }, () => {
  const root = scratchProject();
  try {
    const result = run("doctor", "--json", "--root", root);
    assert.ok(result.stdout, `the command prints its envelope (stderr: ${result.stderr})`);
    const envelope = JSON.parse(result.stdout);
    assert.equal(envelope.contract, "doctor@1");
    assert.equal(envelope.rows.length, CHECK_PROBES.length);
    assert.deepEqual(envelope.rows.map((row: { id: string }) => row.id), CHECK_PROBES.map((probe) => probe.id));
    for (const row of envelope.rows as Array<{ id: string; status: string }>) {
      assert.ok(DOCTOR_CHECK_STATUSES.includes(row.status), `${row.id}: ${row.status} is published`);
      assert.equal(Object.hasOwn(row, "__proto__"), false, "no row carries a prototype key of its own");
    }
    assert.equal(typeof envelope.exitCode, "number");
    assert.equal(result.status, envelope.exitCode, "the process exit code is the envelope's");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the exit code is the required-surface rule, recomputed from the rows", { timeout: 30_000 }, () => {
  const root = scratchProject();
  try {
    const envelope = JSON.parse(run("doctor", "--json", "--root", root).stdout);
    const broken = envelope.rows.filter((row: { requirement: string; status: string }) => row.requirement === "required" && !["ok", "not-applicable"].includes(row.status));
    assert.equal(envelope.exitCode, broken.length > 0 ? 1 : 0, `required rows: ${broken.map((row: { id: string }) => row.id).join(", ") || "none broken"}`);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("`doctor` writes nothing: the scratch tree is byte-identical after the run", { timeout: 30_000 }, () => {
  const root = scratchProject();
  try {
    const before = snapshot(root);
    run("doctor", "--root", root);
    run("doctor", "--json", "--root", root);
    assert.deepEqual(snapshot(root), before, "the checker never writes");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the human block is the fixed one: header, one labelled line per row, verdict", { timeout: 30_000 }, () => {
  const root = scratchProject();
  try {
    const result = run("doctor", "--root", root);
    const lines = result.stdout.split("\n").filter(Boolean);
    assert.match(lines[0], /^DOCTOR — tool doctor \(doctor@1\) · \d+ surfaces/u);
    const rowLines = lines.filter((line) => /^(ok|MISS|MISMATCH|UNARMED|UNREACHABLE|N\/A)\s{2,}/u.test(line));
    assert.equal(rowLines.length, CHECK_PROBES.length, "one labelled line per surface");
    assert.match(lines.at(-2)!, /^SUMMARY — ok \d+ · missing \d+ · mismatch \d+ · unarmed \d+ · unreachable \d+ · n\/a \d+ · advisories \d+$/u);
    assert.match(lines.at(-1)!, /^VERDICT: (PASS|ATTENTION)/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("an unknown flag is a refusal naming the usage, exit 2", { timeout: 30_000 }, () => {
  const root = scratchProject();
  try {
    const result = run("doctor", "--root", root, "--nope");
    assert.equal(result.status, 2);
    assert.match(result.stderr, /DOCTOR REFUSAL — /u);
    assert.equal(result.stdout, "", "a refusal prints no envelope");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the bin dispatches both subcommands and the usage line names them", async () => {
  // The usage line is generated from the registry's composed name set (issue
  // #859 AC7); the assertion reads the same machine home the generator reads.
  const { composedHelpNames } = await import("../src/runner/help.ts");
  const tokens = composedHelpNames();
  assert.ok(tokens.includes("doctor"), "the usage line dispatches doctor");
  assert.ok(tokens.includes("setup"), "the usage line dispatches setup");
  assert.ok(statSync(BIN).isFile());
});

/* --------------------------------------------------- one row, on demand (705) */

test("--check narrows the envelope to one row and keeps the exit contract", { timeout: 30_000 }, () => {
  const root = scratchProject();
  try {
    const result = runIn({ cwd: root, env: withoutPiWeb() }, "doctor", "--check", "relay", "--json");
    assert.equal(result.status, 0, result.stderr);
    const envelope = JSON.parse(result.stdout);
    assert.equal(envelope.rows.length, 1, "one row, never the whole inventory");
    assert.equal(envelope.rows[0].id, "relay");
    assert.equal(envelope.inventory.rows, CHECK_PROBES.length, "the inventory's size stays the documented population");
    assert.equal(envelope.inventory.check, "relay", "the envelope says which id it was narrowed to");
    assert.equal(result.status, envelope.exitCode, "the exit code is the narrowed envelope's own");
    const sum =
      envelope.summary.ok +
      envelope.summary.missing +
      envelope.summary.mismatch +
      envelope.summary.unarmed +
      envelope.summary.unreachable +
      envelope.summary.notApplicable;
    assert.equal(sum, 1, "the summary counts the one row");
    assert.ok(envelope.summary.advisories <= 1);

    const block = runIn({ cwd: root, env: withoutPiWeb() }, "doctor", "--check", "relay");
    const lines = block.stdout.split("\n").filter(Boolean);
    assert.match(lines[0], /^DOCTOR — tool doctor \(doctor@1\) · 1 surface · /u);
    assert.equal(lines.filter((line) => /^(ok|MISS|MISMATCH|UNARMED|UNREACHABLE|N\/A)\s{2,}/u.test(line)).length, 1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("an unknown --check id refuses with the documented ids", { timeout: 30_000 }, () => {
  const root = scratchProject();
  try {
    const result = run("doctor", "--check", "nope", "--root", root);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /DOCTOR REFUSAL — /u);
    assert.match(result.stderr, /relay/u, "the refusal prints the documented ids it will accept");
    assert.equal(result.stdout, "", "a refusal prints no envelope");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("setup-env --doctor and doctor --json print the same relay row", { timeout: 30_000 }, () => {
  const root = scratchProject();
  try {
    const env = withoutPiWeb();
    const doctor = JSON.parse(runIn({ cwd: root, env }, "doctor", "--json").stdout).rows.find((row: { id: string }) => row.id === "relay");
    const carrier = JSON.parse(runIn({ cwd: root, env }, "setup-env", "--doctor", "--json").stdout).rows.find((row: { id: string }) => row.id === "relay");
    assert.ok(doctor, "doctor prints the relay row");
    assert.deepEqual(carrier, doctor, "one checker, two carriers: the row is byte-identical");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
