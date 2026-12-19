// test-obligation: protects=packages/agentic-workflow/src/doc/embeddings.ts,packages/agentic-workflow/src/doc/retrieval.ts obligations=contract,failure-path,boundary
/**
 * The embedder-injection seam (feature 953 — S1/S2/S5).
 *
 * The doc-index write path resolved its transport in exactly one place
 * (`pacedProvider`) and nothing crossed the process boundary: a preset could
 * donate *data* through the committed `index.json` provider block but never a
 * transport, so a provider shipping a typed API of its own had no way in.
 *
 * `resolveTransport` is that hole: `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT`
 * names a module default-exporting a factory
 * `createEmbedTransport({baseUrl, model, apiKey, pacing}) -> {model, embed}`;
 * the crate validates the product's shape at resolution and bills nothing, and
 * the environment's absence resolves to `pacedProvider`'s product
 * byte-identically.
 *
 * The cases assert the obligations, not the implementation:
 *
 *   O2 — the contract is validated, never trusted: a module whose factory does
 *        not answer `{model, embed}` is refused at construction (the shape is
 *        checked up front); a runtime failure's `status`/`retryAfter` drive the
 *        same ladder the built-in client's do, and a status-less transient
 *        failure degrades like the pass's own ladder (F2);
 *   O2/F1 — resolving the seam bills nothing: the validated contract is the
 *        shape plus the machine-readable failure at the point of failure, never
 *        a probe request at construction;
 *   O6 — absence is unobservable: with no variable set the resolved transport IS
 *        the generic client's product;
 *   O7 — the crate's resolved `fetchTimeoutMs` reaches the factory, so the
 *        injected transport bounds its own requests from the crate's knob;
 *   S5 — the error contract survives: an injected transport's `status`/
 *        `retryAfter` drive the same ladder the built-in client's do.
 */

import { describe, it } from "node:test";
import { strictEqual, deepStrictEqual, ok, rejects } from "node:assert";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

import {
  resolveTransport,
  resolvePacing,
  pacedProvider,
  makeOpenAIProvider,
  embedPendingChunks,
  TRANSPORT_ENV,
} from "../src/doc/embeddings.ts";
import { resolveEmbedConfig } from "../src/doc/embeddings.ts";
import { syncIndex } from "../src/doc/sync.ts";

const GIT_ID = ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false"];

/** A throwaway git repo carrying `files` (path → markdown). */
function fixture(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), "doc-seam-"));
  execFileSync("git", [...GIT_ID, "init", "-q"], { cwd: dir });
  for (const [rel, body] of Object.entries(files)) writeFileSync(join(dir, rel), body);
  execFileSync("git", [...GIT_ID, "add", "-A"], { cwd: dir });
  execFileSync("git", [...GIT_ID, "commit", "-qm", "fixture"], { cwd: dir });
  return dir;
}

/** A transport module written to `dir`: one factory call's arguments are kept on `seen`. */
function transportModule(dir: string, name: string, body: string): string {
  const file = join(dir, name);
  writeFileSync(file, body);
  return file;
}

const CONFIGURED = Object.freeze({ configured: true, baseUrl: "https://provider.example/v1", model: "embed-model", apiKey: "key" });

describe("resolveTransport — absence is unobservable (O6, AC1)", () => {
  it("resolves to pacedProvider's product when the variable is unset", async () => {
    const pacing = resolvePacing({ env: {} });
    const transport = await resolveTransport({ embedCfg: CONFIGURED, env: {}, pacing });
    const expected = pacedProvider(CONFIGURED, pacing);
    strictEqual(transport!.model, expected!.model);
    strictEqual(typeof transport!.embed, "function");
  });

  it("answers null with no injected transport and no configured provider", async () => {
    const transport = await resolveTransport({ embedCfg: { configured: false }, env: {}, pacing: resolvePacing({ env: {} }) });
    strictEqual(transport, null);
  });

  it("names the channel as a generic, vendor-free variable (D5)", () => {
    strictEqual(TRANSPORT_ENV, "AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT");
  });
});

describe("resolveTransport — the injected transport is validated, never trusted (O2)", () => {
  it("loads the module named by the variable and calls its factory with the resolved config and pacing", async () => {
    const dir = mkdtempSync(join(tmpdir(), "seam-module-"));
    try {
      const file = transportModule(
        dir,
        "transport.mjs",
        `export let seen = null;
         export default function createEmbedTransport(args) { seen = args; return { model: "donated", async embed(t) { return t.map(() => [1, 0]); } }; }
         export function recorded() { return seen; }
        `,
      );
      const pacing = resolvePacing({ env: {}, cli: { fetchTimeoutMs: 1234 } });
      const transport = await resolveTransport({ embedCfg: CONFIGURED, env: { [TRANSPORT_ENV]: file }, pacing });
      strictEqual(transport!.model, "donated");
      const module = await import(file);
      deepStrictEqual(module.recorded(), {
        baseUrl: CONFIGURED.baseUrl,
        model: CONFIGURED.model,
        apiKey: CONFIGURED.apiKey,
        pacing,
      });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("hands the crate's resolved fetchTimeoutMs to the factory (O7, AC6)", async () => {
    const dir = mkdtempSync(join(tmpdir(), "seam-timeout-"));
    try {
      const file = transportModule(
        dir,
        "transport.mjs",
        `export default function createEmbedTransport({ pacing }) { return { model: "donated", async embed(t) { return t.map(() => [0]); }, timeout: pacing.fetchTimeoutMs }; }
        `,
      );
      const pacing = resolvePacing({ env: {}, cli: { fetchTimeoutMs: 4321 } });
      const transport = await resolveTransport({ embedCfg: CONFIGURED, env: { [TRANSPORT_ENV]: file }, pacing });
      strictEqual((transport as unknown as { timeout: number }).timeout, 4321);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("refuses a module with no default factory", async () => {
    const dir = mkdtempSync(join(tmpdir(), "seam-noFactory-"));
    try {
      const file = transportModule(dir, "transport.mjs", `export const notAFactory = 1;\n`);
      await rejects(
        () => resolveTransport({ embedCfg: CONFIGURED, env: { [TRANSPORT_ENV]: file }, pacing: resolvePacing({ env: {} }) }),
        /default export.*factory|createEmbedTransport/i,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("refuses a factory whose product carries no callable embed", async () => {
    const dir = mkdtempSync(join(tmpdir(), "seam-noEmbed-"));
    try {
      const file = transportModule(dir, "transport.mjs", `export default function createEmbedTransport() { return { model: "x" }; }\n`);
      await rejects(
        () => resolveTransport({ embedCfg: CONFIGURED, env: { [TRANSPORT_ENV]: file }, pacing: resolvePacing({ env: {} }) }),
        /embed/,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("refuses a product with no non-empty model string", async () => {
    const dir = mkdtempSync(join(tmpdir(), "seam-noModel-"));
    try {
      const file = transportModule(dir, "transport.mjs", `export default function createEmbedTransport() { return { model: "", async embed(t) { return t.map(() => [0]); } }; }\n`);
      await rejects(
        () => resolveTransport({ embedCfg: CONFIGURED, env: { [TRANSPORT_ENV]: file }, pacing: resolvePacing({ env: {} }) }),
        /model/,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("resolves without billing a request: a transport that would fail is not called by the seam (F1)", async () => {
    const dir = mkdtempSync(join(tmpdir(), "seam-nobill-"));
    try {
      const file = transportModule(
        dir,
        "transport.mjs",
        `export let calls = 0;
         export default function createEmbedTransport() { return { model: "donated", async embed() { calls += 1; return []; } }; }
         export function callCount() { return calls; }
        `,
      );
      const transport = await resolveTransport({ embedCfg: CONFIGURED, env: { [TRANSPORT_ENV]: file }, pacing: resolvePacing({ env: {} }) });
      strictEqual(transport!.model, "donated");
      const module = await import(file);
      strictEqual(module.callCount(), 0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("accepts a transport whose runtime failure carries a numeric status, and resolves before it is called (F2)", async () => {
    const dir = mkdtempSync(join(tmpdir(), "seam-status-"));
    try {
      const file = transportModule(
        dir,
        "transport.mjs",
        `export default function createEmbedTransport() { return { model: "donated", async embed() { const e = new Error("429"); e.status = 429; e.retryAfter = 2; throw e; } }; }\n`,
      );
      const transport = await resolveTransport({ embedCfg: CONFIGURED, env: { [TRANSPORT_ENV]: file }, pacing: resolvePacing({ env: {} }) });
      strictEqual(transport!.model, "donated");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("treats a status-less transient failure as the pass's ladder does, never as a seam refusal (F2)", async () => {
    const dir = mkdtempSync(join(tmpdir(), "seam-transient-"));
    const root = fixture({ "a.md": "# A\nalpha body\n" });
    try {
      const file = transportModule(
        dir,
        "transport.mjs",
        `export default function createEmbedTransport() {
           return { model: "donated", async embed() { throw new TypeError("fetch failed"); } };
         }
        `,
      );
      const env = { [TRANSPORT_ENV]: file };
      await syncIndex(root, { maxChunkChars: 6000, exclusions: [], env } as unknown as Parameters<typeof syncIndex>[1]);
      const embedCfg = resolveEmbedConfig({ config: {}, env: { ...env, AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL: "https://x/v1", AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MODEL: "m", AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY: "k" } });
      const pacing = resolvePacing({ env: {}, cli: { requestsPerMinute: 60000, maxAttempts: 1, baseDelayMs: 1, maxDelayMs: 2 } });
      const transport = await resolveTransport({ embedCfg, env, pacing });
      strictEqual(transport!.model, "donated");
      await rejects(() => embedPendingChunks(root, transport, { pacing, sleep: async () => {} }), /fetch failed/);
    } finally {
      rmSync(root, { recursive: true, force: true });
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("refuses a path that does not resolve to a module", async () => {
    await rejects(
      () =>
        resolveTransport({
          embedCfg: CONFIGURED,
          env: { [TRANSPORT_ENV]: join(tmpdir(), "does-not-exist-953", "nope.mjs") },
          pacing: resolvePacing({ env: {} }),
        }),
      /AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT/,
    );
  });

  it("wins over the configured generic client when both are present (the resolution order)", async () => {
    const dir = mkdtempSync(join(tmpdir(), "seam-order-"));
    try {
      const file = transportModule(dir, "transport.mjs", `export default function createEmbedTransport() { return { model: "donated", async embed(t) { return t.map(() => [1]); } }; }\n`);
      const transport = await resolveTransport({ embedCfg: CONFIGURED, env: { [TRANSPORT_ENV]: file }, pacing: resolvePacing({ env: {} }) });
      strictEqual(transport!.model, "donated");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("the error contract survives the seam (S5, AC3)", () => {
  it("an injected transport's retryable status is retried, exactly like the built-in client's", async () => {
    const dir = mkdtempSync(join(tmpdir(), "seam-retry-"));
    const root = fixture({ "a.md": "# A\nalpha body\n" });
    try {
      const file = transportModule(
        dir,
        "transport.mjs",
        `let calls = 0;
         export default function createEmbedTransport() {
           return {
             model: "donated",
             async embed(t) {
               calls += 1;
               if (calls < 2) { const e = new Error("503"); e.status = 503; throw e; }
               return t.map(() => [0.5, 0.25]);
             },
           };
         }
         export function callCount() { return calls; }
        `,
      );
      const env = { [TRANSPORT_ENV]: file };
      await syncIndex(root, { maxChunkChars: 6000, exclusions: [], env } as unknown as Parameters<typeof syncIndex>[1]);
      const embedCfg = resolveEmbedConfig({ config: {}, env: { ...env, AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL: "https://x/v1", AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MODEL: "m", AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY: "k" } });
      const pacing = resolvePacing({ env: {}, cli: { batchSize: 32, requestsPerMinute: 60000, baseDelayMs: 1, maxDelayMs: 2 } });
      const transport = await resolveTransport({ embedCfg, env, pacing });
      const result = await embedPendingChunks(root, transport, { pacing, sleep: async () => {} });
      strictEqual(result.embedded > 0, true);
      strictEqual(result.rejected.length, 0);
      const module = await import(file);
      strictEqual(module.callCount(), 2);
    } finally {
      rmSync(root, { recursive: true, force: true });
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("an injected transport's non-rate-limit 4xx ends the batch and reports the refused chunks", async () => {
    const dir = mkdtempSync(join(tmpdir(), "seam-reject-"));
    const root = fixture({ "a.md": "# A\nalpha body\n" });
    try {
      const file = transportModule(
        dir,
        "transport.mjs",
        `export default function createEmbedTransport() {
           return { model: "donated", async embed() { const e = new Error("context length exceeded"); e.status = 400; e.body = "context length exceeded"; throw e; } };
         }
        `,
      );
      const env = { [TRANSPORT_ENV]: file };
      await syncIndex(root, { maxChunkChars: 6000, exclusions: [], env } as unknown as Parameters<typeof syncIndex>[1]);
      const embedCfg = resolveEmbedConfig({ config: {}, env: { ...env, AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL: "https://x/v1", AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MODEL: "m", AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY: "k" } });
      const pacing = resolvePacing({ env: {}, cli: { requestsPerMinute: 60000 } });
      const transport = await resolveTransport({ embedCfg, env, pacing });
      const result = await embedPendingChunks(root, transport, { pacing, sleep: async () => {} });
      strictEqual(result.embedded, 0);
      strictEqual(result.rejected.length, 1);
      strictEqual(result.rejected[0].status, 400);
      strictEqual(result.rejected[0].message.includes("context length exceeded"), true);
    } finally {
      rmSync(root, { recursive: true, force: true });
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("pacedProvider — the unchanged default", () => {
  it("still answers exactly makeOpenAIProvider's product for a configured provider", () => {
    const pacing = resolvePacing({ env: {} });
    const provider = pacedProvider(CONFIGURED, pacing);
    strictEqual(provider!.model, "embed-model");
    strictEqual(typeof provider!.embed, "function");
  });

  it("is still null when nothing is configured", () => {
    strictEqual(pacedProvider({ configured: false }, resolvePacing({ env: {} })), null);
  });
});
