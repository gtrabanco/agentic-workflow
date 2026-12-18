/**
 * Canonical envelope for the `doc` retrieval entry point (unit 65, D3).
 *
 * Under `--json-only` stdout carries exactly one JSON document:
 *   {ok, command, results[], degradations[], store}
 * with the frozen key order above and result rows
 *   {path, section, lines, score, meta}
 * in that order. `lines` is a 1-based inclusive [start, end] pair (D5).
 * No timestamps anywhere (AC2/AC12): the envelope is byte-stable for an
 * unchanged corpus and answer.
 *
 * `degradations[]` is a CLOSED vocabulary frozen here and asserted by test:
 *   unavailable-sqlite-<runtime>        (runtime ∈ {node, bun})
 *   unavailable-embeddings-not-configured
 *   unavailable-embeddings-<cause>      (kebab-case cause; `lease-held` when another pass
 *                                        owns the store's pending set, issue #718 S5)
 *   embeddings-request-rejected         (the provider refused the request: 4xx, not a rate limit)
 *   embeddings-model-mismatch           (AC18 fails closed)
 *   chunk-too-large                     (D20: a chunk body was truncated to fit the limit)
 * An unknown value is rejected at construction time — it fails, never ships.
 *
 * The enumerated set is published by the schema package
 * (`DOC_DEGRADATIONS`, `src/doc-envelope.ts`) and pinned to this close by
 * `test/doc.degradations.test.mjs`; the two families above stay open there on
 * purpose. `embeddings-request-rejected` carries no `unavailable-` prefix
 * because the layer is up and refused the *request* (fix #540 S3): the batch's
 * chunks were skipped and the provider's status/body rides in the envelope's
 * `store.rejected`.
 *
 * Exit codes (D3): 0 success including degraded · 1 usage/IO · 2 path
 * refusal (edit services only).
 */

// Lazy TypeBox import — typebox is only loaded when validateEnvelope is called.
// The bin/hook path that builds envelopes (buildEnvelope, buildResultRow)
// never calls validateEnvelope, so the cold path stays typebox-free.

let _Type: typeof import("typebox").Type | null = null;
let _Compile: typeof import("typebox/compile").Compile | null = null;

async function ensureTypes(): Promise<{ Type: typeof import("typebox").Type; Compile: typeof import("typebox/compile").Compile }> {
  if (_Type === null) {
    const mod = await import("typebox");
    _Type = mod.Type;
    const compileMod = await import("typebox/compile");
    _Compile = compileMod.Compile;
  }
  return { Type: _Type!, Compile: _Compile! };
}

let _ResultRowSchema: ReturnType<typeof import("typebox").Type.Object> | null = null;
let _EnvelopeSchema: ReturnType<typeof import("typebox").Type.Object> | null = null;

async function ensureSchemas(): Promise<{ _ResultRowSchema: ReturnType<typeof import("typebox").Type.Object>; _EnvelopeSchema: ReturnType<typeof import("typebox").Type.Object> }> {
  if (_ResultRowSchema === null) {
    const { Type, Compile } = await ensureTypes();
    _ResultRowSchema = Type.Object({
      path: Type.String(),
      section: Type.Union([Type.String(), Type.Null()]),
      lines: Type.Tuple([Type.Integer({ minimum: 1 }), Type.Integer({ minimum: 1 })]),
      score: Type.Number(),
      meta: Type.Record(Type.String(), Type.Unknown()),
    });
    _EnvelopeSchema = Type.Object({
      ok: Type.Boolean(),
      command: Type.Union(DOC_COMMANDS.map((c) => Type.Literal(c))),
      results: Type.Array(_ResultRowSchema),
      degradations: Type.Array(Type.String()),
      store: Type.Union([Type.Null(), Type.Record(Type.String(), Type.Unknown())]),
    });
  }
  return { _ResultRowSchema: _ResultRowSchema!, _EnvelopeSchema: _EnvelopeSchema! };
}

export const DOC_COMMANDS: string[] = ["sync", "query", "status", "rebuild"];

const DEGRADATION_PATTERNS = [
  /^unavailable-sqlite-(node|bun)$/,
  /^unavailable-embeddings-not-configured$/,
  /^unavailable-embeddings-[a-z0-9]+(?:-[a-z0-9]+)*$/,
  /^embeddings-request-rejected$/,
  /^embeddings-model-mismatch$/,
  /^chunk-too-large$/,
];

/** True only for values in the closed degradation vocabulary (D3). */
export function degradationIsKnown(degradation: string): boolean {
  return DEGRADATION_PATTERNS.some((re) => re.test(degradation));
}


let _compiled: ReturnType<typeof import("typebox/compile").Compile> | null = null;

async function getCompiled(): Promise<ReturnType<typeof import("typebox/compile").Compile>> {
  if (_compiled === null) {
    await ensureSchemas();
    const { Compile } = await ensureTypes();
    _compiled = Compile(_EnvelopeSchema!);
  }
  return _compiled!;
}

/** TypeBox validation of a full envelope. Returns `{ok, errors[]}`. */
export async function validateEnvelope(value: unknown): Promise<{ ok: boolean; errors: string[] }> {
  const Compiled = await getCompiled();
  const ok = Compiled.Check(value);
  const errors = ok
    ? []
    : [...Compiled.Errors(value)].map((e) => {
        const entry = e as { path?: string; message?: string };
        return `${entry.path || "/"}: ${entry.message}`;
      });
  return { ok, errors };
}

/** One result row: path, section scope, 1-based line span, score and metadata. */
export interface ResultRow {
  path: string;
  section: string | null;
  lines: [number, number];
  score: number;
  meta: Record<string, unknown>;
}

/** The input to `buildEnvelope`: everything but the frozen key order. */
export interface EnvelopeInput {
  command: string;
  results?: ResultRow[];
  degradations?: string[];
  store?: Record<string, unknown> | null;
  ok?: boolean;
}

/** The canonical envelope, keys in the frozen order. */
export interface DocEnvelope {
  ok: boolean;
  command: string;
  results: ResultRow[];
  degradations: string[];
  store: Record<string, unknown> | null;
}

/** The input to `buildResultRow`: everything but the frozen key order. */
export interface ResultRowInput {
  path: string;
  section?: string | null;
  lines: [number, number] | number[];
  score: number;
  meta?: Record<string, unknown>;
}

/**
 * Build the canonical envelope. Key order is the contract — constructed as a
 * literal in the frozen order. Unknown commands and unknown degradations
 * throw (fail closed, D3).
 */
export function buildEnvelope({ command, results = [], degradations = [], store = null, ok = true }: EnvelopeInput): DocEnvelope {
  if (!DOC_COMMANDS.includes(command)) {
    throw new Error(`usage: unknown doc command "${command}" (expected one of ${DOC_COMMANDS.join("|")})`);
  }
  for (const d of degradations) {
    if (!degradationIsKnown(d)) {
      throw new Error(`unknown degradation "${d}" — the vocabulary is closed (D3)`);
    }
  }
  return { ok, command, results, degradations: [...degradations], store };
}

/** Build one result row in the frozen key order. */
export function buildResultRow({ path, section = null, lines, score, meta = {} }: ResultRowInput): ResultRow {
  return { path, section, lines: [lines[0], lines[1]], score, meta };
}