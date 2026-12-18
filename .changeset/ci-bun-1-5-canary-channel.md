---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
---

ci(ci): bun canary channel in CI until the 1.5.0 pin ships stable

`.bun-version` pins 1.5.0 as the compile floor (unit 1011), but 1.5.0 is not yet
published as a stable release, so `bun-version-file: .bun-version` 404s the
publish gate (run #87). Every setup-bun step installs `bun-version: canary`
until then; the suites pinning the `bun-version-file` contract move with the
change. Revert to `bun-version-file: .bun-version` when the stable ships.
