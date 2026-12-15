// test-obligation: protects=packages/pi-nan-agentic-workflow/src/embed-transport.ts,packages/pi-nan-agentic-workflow/src/extension.ts obligations=contract,failure-path,distribution-contract
// embed-transport.test.mjs — the NaN preset's donation into the crate's
// embedder-injection seam (feature 953, P3).
//
// The crate's write path resolves its transport through one hole
// (`packages/agentic-workflow/src/doc/embeddings.mjs` `resolveTransport`): an
// env-named module whose default export is a factory
// `createEmbedTransport({baseUrl, model, apiKey, pacing}) -> {model, embed}`.
// This package fills that hole with a `nanEmbedRaw`-backed transport — and the
// donation is only useful if the crate accepts it, so these cases assert the
// seam's contract from the donor's side:
//
//   O3 — the preset supplies a `nanEmbedRaw`-backed transport through the seam:
//        the transport embeds through the provider's typed call and answers the
//        crate's `{model, embed}` shape;
//   O10 — the preset-side transport throws the machine-readable shape for a
//        non-ok upstream response (`status`, `retryAfter` when named, bounded
//        body excerpt), so the contract survives `nanRequest`'s own rewriting;
//   O9 — the provider pin stays 1.10.1: the transport consumes the published
//        surface, never a fork;
//   donation — the extension sets the seam's env var at load to its compiled
//        transport module, and an operator's own value is never overwritten;
//   timeout — the crate's resolved `fetchTimeoutMs` bounds the transport's own
//        request (AC6), because `nanEmbedRaw` takes no timeout option.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isAbsolute } from "node:path";

import createEmbedTransport, {
  EMBED_TRANSPORT_ENV,
  embedTransportModulePath,
} from "../dist/embed-transport.js";
import extension from "../dist/extension.js";

/** A Response carrying a body the crate would excerpt, and the headers it reads. */
function response(body, status, headers = {}) {
  return new Response(typeof body === "string" ? body : JSON.stringify(body), {
    status,
    statusText: status === 200 ? "OK" : `E${status}`,
    headers: { "content-type": "application/json", ...headers },
  });
}

/** The provider's own env, restored around a case so one case never leaks into the next. */
function withEnv(values, fn) {
  const saved = new Map();
  for (const [name, value] of Object.entries(values)) {
    saved.set(name, process.env[name]);
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
  const restore = () => {
    for (const [name, value] of saved) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  };
  try {
    const result = fn();
    if (result && typeof result.then === "function") return result.finally(restore);
    return result;
  } catch (error) {
    restore();
    throw error;
  }
}

const PACING = Object.freeze({ fetchTimeoutMs: 2500 });

test("O3: the transport is a factory answering the crate's {model, embed} shape", () => {
  const transport = createEmbedTransport({
    baseUrl: "https://api.nan.builders/v1",
    model: "qwen3-embedding",
    apiKey: "k",
    pacing: PACING,
  });
  assert.equal(transport.model, "qwen3-embedding");
  assert.equal(typeof transport.embed, "function");
});

test("O3: embed sends the batch through nanEmbedRaw and returns the vectors in order", async () => {
  const seen = [];
  const fetchImpl = async (url, init) => {
    seen.push({ url, init });
    return response({ data: [{ embedding: [0.1, 0.2] }, { embedding: [0.3, 0.4] }] }, 200);
  };
  const transport = createEmbedTransport({ model: "donated", pacing: PACING, fetchImpl });
  const vectors = await withEnv({ NAN_API_KEY: "sk-test" }, () => transport.embed(["first", "second"]));
  assert.deepEqual(vectors, [[0.1, 0.2], [0.3, 0.4]]);
  assert.equal(seen.length, 1, "one POST per batch — batch/pacing/backoff stay in the crate");
  assert.match(`${seen[0].url}`, /\/embeddings$/u);
  assert.deepEqual(JSON.parse(seen[0].init.body), { model: "qwen3-embedding", input: ["first", "second"] });
});

test("O10: a non-ok upstream maps to the machine-readable error shape the ladder branches on", async () => {
  const fetchImpl = async () => response("too many requests — slow down", 429, { "retry-after": "7" });
  const transport = createEmbedTransport({ model: "donated", pacing: PACING, fetchImpl });
  await withEnv({ NAN_API_KEY: "sk-test" }, async () => {
    await assert.rejects(
      () => transport.embed(["x"]),
      (error) => {
        assert.equal(error.status, 429);
        assert.equal(error.retryAfter, 7);
        assert.ok(error.body.includes("slow down"), "the bounded body excerpt reaches the operator");
        return true;
      },
    );
  });
});

test("O10: a non-rate-limit 4xx carries its status so rejection containment owns it", async () => {
  const fetchImpl = async () => response("Context length exceeded for model", 400);
  const transport = createEmbedTransport({ model: "donated", pacing: PACING, fetchImpl });
  await withEnv({ NAN_API_KEY: "sk-test" }, async () => {
    await assert.rejects(
      () => transport.embed(["x"]),
      (error) => {
        assert.equal(error.status, 400);
        assert.equal(error.retryAfter, undefined, "the provider named no retry-after");
        assert.ok(error.body.includes("Context length exceeded"));
        return true;
      },
    );
  });
});

test("O10: a status-less failure keeps no invented status — a transport failure stays retryable", async () => {
  const fetchImpl = async () => {
    throw new Error("socket hang up");
  };
  const transport = createEmbedTransport({ model: "donated", pacing: PACING, fetchImpl });
  await withEnv({ NAN_API_KEY: "sk-test" }, async () => {
    await assert.rejects(
      () => transport.embed(["x"]),
      (error) => {
        assert.equal(error.status, undefined);
        return true;
      },
    );
  });
});

test("O10: the provider's own auth refusal (no key) surfaces as a refusal, never a silent pass", async () => {
  const fetchImpl = async () => response({ data: [] }, 200);
  const transport = createEmbedTransport({ model: "donated", pacing: PACING, fetchImpl });
  await withEnv({ NAN_API_KEY: undefined }, async () => {
    await assert.rejects(() => transport.embed(["x"]), /NAN_API_KEY/u);
  });
});

test("timeout (AC6): the crate's resolved fetchTimeoutMs bounds the transport's own request", async () => {
  // nanEmbedRaw takes no timeout option: a call that never answers holds the
  // pass open unless the transport bounds the fetch itself. The signal the
  // transport passes must abort within a bound derived from fetchTimeoutMs.
  let seenSignal = null;
  const fetchImpl = (url, init) => {
    seenSignal = init?.signal ?? null;
    // A real fetch rejects when its signal aborts; a stub that never answers
    // models the stalled socket AC6 names.
    return new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => {
        reject(Object.assign(new Error("aborted"), { name: "AbortError" }));
      });
    });
  };
  const transport = createEmbedTransport({ model: "donated", pacing: { fetchTimeoutMs: 40 }, fetchImpl });
  await withEnv({ NAN_API_KEY: "sk-test" }, async () => {
    const started = Date.now();
    await assert.rejects(
      () => transport.embed(["x"]),
      (error) => {
        assert.equal(error.status, undefined, "a timeout is a status-less transport failure: retryable");
        return true;
      },
    );
    assert.ok(Date.now() - started < 2000, "the request aborted instead of holding the pass open");
    assert.ok(seenSignal, "the transport applied its own abort signal");
  });
});

test("timeout (AC6): a request that answers inside the bound is not aborted", async () => {
  const fetchImpl = async () => response({ data: [{ embedding: [1] }] }, 200);
  const transport = createEmbedTransport({ model: "donated", pacing: PACING, fetchImpl });
  await withEnv({ NAN_API_KEY: "sk-test" }, async () => {
    assert.deepEqual(await transport.embed(["x"]), [[1]]);
  });
});

test("donation: the module path the extension publishes is the crate's published variable name", () => {
  assert.equal(EMBED_TRANSPORT_ENV, "AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT");
  const expected = embedTransportModulePath();
  assert.ok(isAbsolute(expected), "an absolute path, so the runner child resolves it from any cwd");
  assert.match(expected, /embed-transport\.js$/u, "the module named is the compiled dist module");
  // It is a real file on disk — the crate dynamic-imports exactly this path.
  const source = readFileSync(expected, "utf8");
  assert.match(source, /export default/u, "the module publishes a default factory the seam reads");
});

test("donation: the extension never overwrites an operator's own transport value", () => {
  const before = process.env.AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT;
  try {
    process.env.AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT = "/operator/chosen/transport.mjs";
    extension({});
    assert.equal(process.env.AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT, "/operator/chosen/transport.mjs");
  } finally {
    if (before === undefined) delete process.env.AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT;
    else process.env.AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT = before;
  }
});

test("donation: loading the extension publishes the transport's absolute path when none is set", () => {
  const before = process.env.AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT;
  try {
    delete process.env.AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT;
    extension({});
    const donated = process.env.AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT;
    assert.ok(donated, "the extension sets the seam's variable at load");
    assert.match(donated, /embed-transport\.js$/u);
    assert.ok(isAbsolute(donated), "an absolute path, so the runner child resolves it from any cwd");
  } finally {
    if (before === undefined) delete process.env.AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT;
    else process.env.AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT = before;
  }
});

test("O9: the provider pin stays 1.10.1 — the transport consumes the published surface", () => {
  const manifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.equal(manifest.devDependencies["@gtrabanco/pi-nan-provider"], "1.10.1");
});
