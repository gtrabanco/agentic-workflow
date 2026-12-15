// src/pi-nan-provider.d.ts
// The surface this package consumes from the pinned provider dependency.
//
// `@gtrabanco/pi-nan-provider@1.10.2` ships TS source and no declarations, so a
// bare import would pull the provider's own sources into this package's
// `tsc` run — and their type errors are not this package's to fix. This
// declaration names exactly what the preset's embed transport calls, so the
// build checks the call site (the option names, the payload's `data` rows)
// without compiling a third-party package (INV-003/INV-011, S4).

declare module "@gtrabanco/pi-nan-provider" {
  /** One `POST /embeddings` call's request options. */
  export interface NanEmbedParams {
    input: string | string[];
    encoding_format?: "float" | "base64";
  }

  export interface NanToolOptions {
    /** Injected transport (this package's suite owns it): defaults to fetch. */
    fetchImpl?: typeof fetch;
    signal?: AbortSignal;
  }

  /** One embedding row of the parsed response. */
  export interface NanEmbedRow {
    embedding: number[];
  }

  export interface NanEmbedRawResponse {
    data?: NanEmbedRow[];
    usage?: { prompt_tokens?: number };
  }

  /** `POST /embeddings` returning the parsed payload. */
  export function nanEmbedRaw(
    params: NanEmbedParams & NanToolOptions,
  ): Promise<NanEmbedRawResponse>;
}
