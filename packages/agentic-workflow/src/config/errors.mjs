// errors.mjs — the typed refusal the config layer raises (issue #427).
//
// The class lives in its own module because two owners raise it: the API
// (`get`/`set`/`reset`/`init` turn a refusal into the CLI's `CONFIG REFUSAL`)
// and the writer (`store.mjs` refuses bytes that do not parse, issue #915 S3).
// `api.mjs` re-exports it, so the published surface keeps one name.

export class ConfigError extends Error {
  constructor(code, message, issues = []) {
    super(message);
    this.code = code;
    this.issues = issues;
  }
}
