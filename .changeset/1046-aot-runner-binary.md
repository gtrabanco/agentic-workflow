---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
---

fix(runner): compile the runner binary AOT — the shipped build was JIT (#1046)

Unit 1011's compile contract emitted `bun build --compile --trim`, which
produces a JIT executable: the startup parses the ~965-module bundle, which
is why the unit's benchmark lost to plain `bun run` (oven-sh/bun#51085).
Measured on this crate (linux x64, `config list`, medians over 75 interleaved
runs): the JIT build starts in 322 ms while `--aot` starts in 41 ms (~7.8x)
and is 17% smaller (75.5 vs 91.2 MB).

- `compileArgv` emits `--aot` for the host target; a `--target` argument
  drops it, because bun refuses to cross-compile AOT.
- The release matrix rows declare `aot`, `runner` and `reason`: the two
  glibc linux rows and the darwin rows compile AOT on native runners; the
  windows rows and both musl rows keep the JIT cross-compile (no native musl
  runner exists on GitHub), each naming why in `reason`.
- `publish.yml` runs each row on `matrix.row.runner` instead of
  `<os>-latest`, so the AOT targets compile on their native platform.
- RUNNER.md re-pins the compiled-binary prose to the real argv.
