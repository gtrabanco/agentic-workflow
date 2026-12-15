# Research — 953 preset-doc-index-embedder-seam

The question the design must answer with evidence: **which channel carries the
injected transport from the preset (in the pi host process) to the crate (in
the spawned runner child)?** INV-012 is the constraint — the write path runs in
the child, so the donation must cross a process boundary.

## Established facts (verified 2026-12-14, receipts in planning-evidence.md)

- The child inherits the pi host's full environment: both spawn sites pass no
  `env` option (`packages/pi-agentic-workflow/src/extension/workflow-tools.ts:186-206`
  `spawn(program, argv, {cwd, stdio, timeout})`;
  `packages/pi-agentic-workflow/src/extension/aw-index-command.ts:131-139`
  `spawnSync(program, argv, {cwd, encoding, timeout, maxBuffer})`).
- The preset's extension runs in the pi host at load
  (`packages/pi-nan-agentic-workflow/src/extension.ts`) and can therefore set
  `process.env` entries the child later inherits.
- The crate already resolves provider knobs through a fixed precedence:
  CLI > env (`AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*`) > config `index.json` >
  shipped defaults (`embeddings.mjs` `DIRECT_ENV`/`PACING_ENV`; `config.mjs`).
- The `index.json` `provider` block is open — unknown keys are left alone —
  but it is committed, shared data (`config.mjs:204-208`).
- `nanEmbedRaw` passes `fetchImpl`/`signal` through; `nanRequest` rethrows
  non-AbortError errors intact and reads `options.timeoutMs` (planning-evidence
  PE3–PE5) — so a preset-side `fetchImpl` can wrap the real fetch with
  `AbortSignal.timeout(fetchTimeoutMs)` and throw the crate's machine-readable
  error shape for non-ok responses, both without touching the provider package.

## Options

### A — Env-named transport module (env channel)

The preset's extension sets
`AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT=<absolute path to its compiled
transport module>` in the host's `process.env` at load; the spawned runner
child inherits it; the crate's seam, when the variable is present, dynamically
imports the path, validates the module against the seam contract, and calls its
factory with the resolved `{embedCfg, pacing}` instead of constructing the
generic client. Absent, the generic client resolves exactly as today.

- **For:** slots into the established `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*`
  precedence family as one more env-resolved knob; no committed bytes are
  machine-specific (env is per-session); the preset computes its own absolute
  path from `import.meta.url` at load — no resolution fragility; works for
  every spawn route (the `/aw-index` tool *and* a direct `runner doc --sync`
  run by the operator in the same environment); nothing in the crate names a
  vendor — the variable name and the contract are generic.
- **Against:** an env var naming code is an unusual pattern and must be
  documented loudly; exporting it in a shell imports whatever that path
  exports — but that is the seam's explicit, opt-in contract (the same trust
  level `NODE_OPTIONS` already has), and the crate validates the module's
  shape before use.

### B — Config-named transport (`index.json provider.transport`)

The open provider block would accept a `transport` specifier today; the crate
imports it.

- **For:** discoverable in the committed config; survives process restarts
  without the host.
- **Against:** a committed file naming executable code is machine-specific
  (an absolute path breaks for teammates/CI) or resolution-fragile (a bare
  package specifier resolves from the child's cwd — the preset lives in pi's
  node_modules, not the project's); the existing donation channel writes
  *data* blocks and its idempotency rule ("a second run writes nothing")
  breaks when the written path varies per install; a teammate inherits the
  code reference silently — a supply-chain surface the committed-config
  posture should not open.

### C — Argv flag through the `/aw-index` spawn (`--embedder <module>`)

The extension appends the flag when it builds the runner argv.

- **For:** explicit at the call site.
- **Against:** couples `aw-index-command.ts` (and the workflow-tools spawn
  seam) to the embeddings surface — a cross-surface dependency the extension
  layer does not have today; the flag lands in logs/telemetry; only the
  `/aw-index` route benefits, while a direct `runner doc --sync` in a terminal
  would not carry it — the env channel serves both with one mechanism.

## Verdict

**Option A** — the env-named transport module. It is the only option that
crosses INV-012's boundary through a mechanism the two packages already share
(the child's inherited environment), keeps the crate's precedence story intact,
stays vendor-neutral by construction, and serves both spawn routes. The
resolution order becomes: injected transport (env) > configured generic client
> keyword-only. B and C are recorded as refused with their reasons.

#911 compatibility note (a design input for that unit, not a commitment here):
the sibling variable `AGENTIC_WORKFLOW_DOC_RERANK_TRANSPORT` under the same
module contract is the natural extension when the read-funnel seam lands.
