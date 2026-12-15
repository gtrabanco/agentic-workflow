---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
---

fix(ci): the delivery-conditions sweep stops inventing conditions, CI reads the committed bun pin, the journal PR names its token

`packages/agentic-workflow/src/delivery-conditions/index.mjs` stops a citation at the clause boundary: a comma, sentence punctuation, a closing parenthesis or a newline ends it (the live `#752` sentence `waits for, and #444…` no longer cites `#444`), and a phrase a negation precedes (`not covered by PR #689` on `#710`) is no longer a delivery condition. A `MERGED` state reads as `CLOSED` so a delivered pull request judges satisfied. The comment scan drops `--state all`, which `gh search issues` rejects (valid values are `open|closed`), so the scan stops degrading on every live sweep. `skills/triage-issue/references/ISSUE_PROCESS.md` states both rules where the phrasings live.

Every workflow's `oven-sh/setup-bun` step reads `bun-version-file: .bun-version` instead of hardcoding `1.4.0`: bun 1.4.0 applies the tsconfig `paths` mapping at runtime, which crashed the `cut-prerelease` publish gate on `@gtrabanco/pi-nan-provider`'s type declaration, while the committed pin `1.4.4` resolves the real package. The weekly journal workflow authenticates its PR create/merge with the optional `JOURNAL_PR_TOKEN` secret (falling back to `github.token`) so the `journal-carrier` pull_request check can run instead of GitHub's 0-job startup failure for `GITHUB_TOKEN`-created events, and `docs/workflow/SETUP.md` stops restating the stale `1.4.0` literal.
