/**
 * retrieval.d.mts — the type projection of `retrieval.mjs`, the doc-index
 * operation runner (issue #859 P3; embedded callers hand their own feedback
 * through `ctx.feedback`, issue #424).
 *
 * Same rule as every twin: a projection of what the module exports, compared
 * against the module by `test/runner.exports.test.mjs`, never a second
 * contract.
 */

/** The canonical answer envelope one doc operation resolves with. */
export interface DocOpResult {
  [key: string]: unknown;
}

/**
 * Run one retrieval operation. `grammar` is `parseDocArgs`' output;
 * `ctx.rootDir` is the project root the store and config resolve against
 * (default cwd); `ctx.embedder` overrides the resolved provider; absent
 * `ctx.feedback` keeps every call silent (issue #424). The engines are async,
 * so the answer is canonical even when embedded.
 */
export declare function runDocOp(grammar: object, ctx?: object): Promise<DocOpResult>;
