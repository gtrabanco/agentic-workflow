// errors.ts — the typed refusal the config layer raises (issue #427).
//
// The class lives in its own module because two owners raise it: the API
// (`get`/`set`/`reset`/`init` turn a refusal into the CLI's `CONFIG REFUSAL`)
// and the writer (`store.ts` refuses bytes that do not parse, issue #915 S3).
// `api.ts` re-exports it, so the published surface keeps one name.

/** One validation issue carried by a config refusal: `{path, message}`. */
export interface ConfigIssue {
  path: string;
  message: string;
}

export class ConfigError extends Error {
  code: string;
  issues: unknown[];

  constructor(code: string, message: string, issues: unknown[] = []) {
    super(message);
    this.code = code;
    this.issues = issues;
  }
}
