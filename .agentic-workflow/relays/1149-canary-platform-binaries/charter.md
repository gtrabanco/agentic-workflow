# Charter — 1149-canary-platform-binaries

Goal: deliver unit `docs/fix/1149-canary-platform-binaries/SPEC.md` — the canary
/stable release paths publish per-row **payload modes** (`aot | jit | js`):
AOT binaries on the native rows, the JS build as the platform payload on the
non-native rows (a `jit` payload only ever with a recorded beats-JS receipt),
the eight platform packages keep publishing, the launcher resolves
platform-binary → platform-JS → crate JS fallback, and the AOT-cross flip is a
measured probe that turns `js` rows to `aot` the day bun compiles AOT across
targets.

The finish line is the unit doc's **Acceptance criteria** section (AC1–AC6),
hashed at triage (`ac-hash: 6880700a944099b080491f9fded31bf58ff343e2866bca9431f60d694854e9b8`
frontmatter): https://github.com/gtrabanco/agentic-workflow/issues/1149

Scope boundaries, requirements, tasks, gates and evidence live in the unit doc
(`## Non-goals`, `## Tasks` P1–P7, `## Triaged steps`, `## Log`) — never here.
Owner decisions recorded so far: `docs/fix/1149-canary-platform-binaries/decisions.md`
(D1–D4: payload-mode vocabulary closed with the beats-JS receipt rule — the
1042-D12 standing JIT cross-compile for win/musl is superseded; probe-measured
flip, never a version pin; js rows stage the already-emitted
`dist/bin/agentic-workflow-cli.js` as `bin/cli.mjs`; relay legs chosen).
