---
"@gtrabanco/agentic-workflow": patch
---

fix(release): publish a per-row payload mode — AOT binaries, JS payloads, and the AOT-cross flip (#1149)

A non-native release row now publishes a runnable JS payload instead of a
JIT cross-compile that loses to the JS build.

- The release matrix carries one closed payload mode per row (`aot | jit |
  js`): the four native rows are `aot`, the non-native rows are `js` until a
  recorded beats-JS receipt licenses `jit`.
- `scripts/bench-aot.ts` gains a `js` arm (node over the emitted CLI) and a
  beats-JS verdict, so the receipt is measurable in one harness.
- `scripts/release-binary.ts` stages a js row's payload at `bin/cli.mjs` as a
  self-contained bundle (`bundleJsPayload`) and refuses a non-js row on that
  route; `stage-all` respects the mode.
- The launcher resolves platform binary → platform `bin/cli.mjs` via
  `process.execPath` → the crate's own JS fallback.
- `src/doc/sqlite.ts` imports `bun:sqlite` lazily so the bundled JS payload
  serves `--help` and the sqlite-free commands under plain node.
- `publish.yml` branches the stable matrix per mode: js rows skip the compile
  and stage the bundled payload as the release asset + sidecar.
