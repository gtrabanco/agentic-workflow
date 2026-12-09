---
"@gtrabanco/agentic-workflow": patch
---

fix(runner): a report past the pipe buffer reaches the reader whole

`process.exit()` discards a stdout write a pipe is still draining, so every answer larger than the 64 KiB buffer arrived truncated: `ceremony roadmap read` on this repository gave 65536 bytes under `node` against 219982 to a file, and the same short answer under `bun` on some runs. The bin now writes stdout synchronously before any exit, which covers every command — the three shared emitters and the modules that write their own report — instead of twenty-five separate repairs; a closed read end (`EPIPE`) ends the write rather than throwing. `packages/agentic-workflow/test/runner.exit-drain.test.mjs` pins the whole-answer property through a real pipe.
