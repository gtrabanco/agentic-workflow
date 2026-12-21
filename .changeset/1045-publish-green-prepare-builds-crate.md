---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
---

fix(1045): green publish — pi prepare builds the crate before its own tsc

The pi-publish job's `prepare` only compiled `agentic-workflow-schema`, so on a
fresh checkout tsc resolved the crate's subpath exports through the sources
(`src/*.ts` — the `import` condition) and TS5097 fired on every `.ts`-extension
import. `build:deps` now wins the crate's `dist/` declarations first, so the
pi package's tsc resolves every `@gtrabanco/agentic-workflow/*` import through
the `types` condition. The crate's `tsconfig.json` declares
`allowImportingTsExtensions` (it is noEmit-only) so its typecheck holds outside
the workspace, and the three `noUnusedLocals` orphans the strict pass left
behind in `journal/entry.ts`, `journal/driver.ts` and
`telemetry/reconstruct.ts` are removed.

The crate rides the same changeset: its fixes are the three `noUnusedLocals`
orphans and the typecheck-only `allowImportingTsExtensions` declaration — no
runtime behaviour change.
