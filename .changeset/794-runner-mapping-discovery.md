---
"@gtrabanco/pi-agentic-workflow": patch
---

fix(794): make the pi runner mapping's discovery recipe work sandboxed-searchably

`agentic_workflow_run`'s description — the BM25 retrieval document a deferred
`searchTools` call matches — ran as family summaries, so most runner
subcommands were unnamed: `searchTools('batch-scheduler', { namespace:
'agentic-workflow' })` and the rest of the repro matrix returned `[]`, and
sessions improvised onto an authoring working copy instead of the tool.

The enumeration is now derived, not hand-listed: `runnerRunSpec` renders the
subcommand line from `PUBLISHED_RUNNER_SUBCOMMANDS`, the leaf
`packages/pi-agentic-workflow/src/extension/runner-subcommands.generated.ts`
that `packages/pi-agentic-workflow/scripts/runner-subcommands.mjs` projects at
build time from the pinned `@gtrabanco/agentic-workflow` pair's published
`HELP_NAMES`, so registering the door reads a constant instead of loading the
registry's module graph. Drift is red, never silent: a registry subcommand the
description fails to name trips the new `runner-description-parity.test.mjs`,
and a leaf not regenerated after a crate bump trips
`runner-subcommands --check` in the package suite. The `help <subcommand>`
pointer and the family index stay pinned by their existing suites.

The injected `runner-mapping@1` `discovery` block is rewritten in `RUNNER.md`
(its one owner): routing the by-name codemode call of `agentic_workflow_run`
first, and describing the `tool_search` fallback honestly — its matches are
just terms present in a tool's document, so a query should name the
subcommand or a paraphrase of words that document carries. The block's context
ceiling at the manifest was re-fixed from 132 to 194 est tokens.

Verified: the pi package suite green (parity red-first then green), injection
suite 8/8 over the rebuilt bundle, the S3 repro matrix probes hitting
`agentic_workflow_run` against the built surface, and the live-canary rows
carried on the PR as pending-owner verification (cut + publish is an owner
credential act).
