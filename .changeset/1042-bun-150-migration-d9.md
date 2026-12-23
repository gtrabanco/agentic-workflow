---
"@gtrabanco/agentic-workflow-schema": patch
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
"@gtrabanco/pi-nan-agentic-workflow": patch
---

fix(build): migrate emit to the shared bun emitter (`scripts/package-build.ts`) and remove the `typescript` devDependency (issue #1042 D9)

The Bun 1.5.0 migration audit's owner-adopted D9 slice lands the
zero-TypeScript-toolchain state: the emit emitter ships inside Bun, so the
`typescript` devDependency — ~31 MB unpacked with its native binary, never
imported as a library — leaves all four packages and the lockfile.

- Every emit leg (`build` in the four packages, the schema generators' pre-legs,
  the gate's suite pre-legs and compat legs) runs through the shared emit owner
  `scripts/package-build.ts` — `bun build --no-bundle --root src --dts
  --entry-naming '[dir]/[name].[ext]'` with every src module as an entry — with
  the dist shape parity tsc produced (schema 28/28, pi 75/75, pi-nan 9/9, crate
  207/208; d.ts byte-identical, js differs only by comment stripping — the
  accepted-diff is recorded in the unit doc's decisions).
- Every diagnostics leg becomes `bun check` / `bun check -p` (already the gate's
  R8 form), including the pi-compat guard's temp legs, whose npm graph never
  carried `typescript` transitively.
- `scripts/serena-activation-check.ts` type-checks the staged copy with
  `bun check -p` instead of the hardcoded `node_modules/typescript/bin/tsc`.
- `tests/typescript-patterns.test.ts` and the `typescript-patterns` skill's
  Step 0 re-base their compiler source onto the tool surface the tree keeps;
  every diagnostic-code assertion is preserved (IR3).
- Policy: emit becomes bun-only (precedent: the runner binary, #1011); the crate
  and schema builds are no longer runnable on bare node. D10 (TypeScript 7.1.2
  re-pin) is moot — `bun check` already targets TS 7.1 semantics and nothing is
  left to bump.

- The pi extension commits each telemetry row at the boundary that wrote it:
  `agent_settled` emits the per-run sample and commits the machine-ledger class
  alone when a row was written (the final flush does the same when it writes
  one), removing the once-per-session commit latch so every written row is
  carried and a host that never tears down no longer leaves the row dirty.

- The npm-installed CLI ships a launcher (`dist/bin/agentic-workflow.js`, emitted from
  `bin/launcher.ts`) that executes the compiled AOT binary from the matching optional platform
  package (`@gtrabanco/agentic-workflow-<os>-<arch>[-musl]`, selected by npm `os`/`cpu`/`libc`
  so only the host package downloads) and falls back to the emitted pure-JS CLI
  (`dist/bin/agentic-workflow-cli.js`) when that optional package is absent. The eight platform
  packages are published by the release workflow in both channels; the superseded `.ts` bin
  leaves `exports`/`files` (IR6) while the TypeScript source stays repo-only for bun dev and tests.

Automated writed using a AI
