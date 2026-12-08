# Pre-spec 2026-12-07-859-cli-extension-registry

```text
pre-spec@1
id: 2026-12-07-859-cli-extension-registry
request: "feat(cli): an extensible command surface — extensions register runner subcommands as plugins, and the crate ships a declared library API (issue #859) + owner steer 1: 'We need a universal strategy that makes available any current subcommand extensibility and future possible subcommands that currently doesn't exists' + owner steer 2: 'The extensibility should be also versioned and typesafe for js/ts'"
shape: feature
elicitor: glm
implementer: glm
same-family: solo authoring session — one family ran the whole lane, no second family available
questions: none — every row below is answered by the request, the tree or the docs; the remaining shape questions are design-tier (descriptor home, consent route, types residency, pi-tool scope) and belong to DESIGN.md's batched ask, not here
```

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | three actors: (a) a project installer/operator who declares an extension in `.agentic-workflow/` and runs it as a runner subcommand; (b) a JS/TS companion-package author who imports the crate's public library API at the pinned train version — typed for TypeScript (real declaration files) and readable for plain JS (JSDoc), versioned at the train; (c) the tool surfaces that consume registered commands — #802's deferred-tool factory and the pi `agentic_workflow_run` registry | request | issue #859 body, items 1–2 and "Proposed shape" 1–6; owner's two steer turns |
| non-goals | bounded: no network transport / server / plugin process; no model-in-loop extension; no widening of published closed vocabularies; not the runner-server | request | issue #859 §Non-goals |
| observation | a demo extension run through the standard envelope, a name-collision refusal, a consent-gated inert state, a malformed-extension declared degradation, a `run`-through from the deferred-tool factory, byte-identical shipped receipts with/without extensions, and the version-parity gate re-pinned green after the exports map lands | request | issue #859 §Acceptance criteria 1–6 |
| lane-collision | real, partially: the parallel PR #862 (fix #858, branch fix/858-retire-cli-command-shims) deletes the scripts/ shim class and re-points every consumer through the crate's runner resolver; this unit registers new subcommands beside the shipped table and must compose with the resolver-route world 858 produces (extensions discover against the project root, never against a checkout-local script path). Files both units touch: packages/agentic-workflow/bin/agentic-workflow.mjs, packages/agentic-workflow/README.md, package.json — batch-scheduler must order them | repository | rg 858 packages/agentic-workflow/bin/agentic-workflow.mjs |
| reversibility | yes — reverting the branch's own diff restores the frozen dispatch table, the deep imports and the bin; nothing the unit writes is store, forge or schema-published state except the exports map, which reverts with package.json | repository | packages/agentic-workflow/package.json |

## Universal-strategy note (owner steer)

The owner's first steer names the failure both declared gaps share with the tree: the bin's
usage string enumerates the subcommands as a hand-written literal
(`packages/agentic-workflow/bin/agentic-workflow.mjs:702`) beside the frozen
`RUNNER_COMMANDS` table — a *future shipped* subcommand costs an edit in three places
(table, literal, pi registry) and an *extension* costs a crate change. The universal
answer the design step must ratify: **one dispatch-resolution seam** that the shipped
table and extension registrations compose through, so today's subcommands, tomorrow's
shipped ones and project-declared ones resolve from the same route, and every derived
rendering (bin usage, help output, the pi run tool's subcommand vocabulary) is
generated from it, never hand-listed.

## The versioned + typesafe steer

The extension contract carries an explicit version; unknown versions refuse typed
(the shipped dispatch fail-closed bar). The crate's library surface is published
typed for both languages: TypeScript resolves real declaration files through the
exports map's `types` conditions; plain JS keeps the same contract readable (JSDoc).
The schema package — TS, already publishing `dist/index.d.ts` and JSON Schemas
through its own exports map — is the observed precedent for both halves.
