---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
---

fix(ci): every setup-bun step installs the pinned stable line (`latest`)

Bun 1.5.0 shipped stable (2026-12), so the temporary `bun-version: canary`
channel — installed while the pin had no published stable (run #87's 404) —
expired. The floating channel then moved underneath a cut: the 2026-12-29
canary build (1.5.1) dropped the linux-aarch64 native target and the cut
failed `compile bun-linux-arm64` (run 52587245738). Every setup-bun step now
installs `bun-version: latest` — the newest stable line, 1.5.0 today, the
same version the committed `.bun-version` floor names — and the two suites
that pin the channel move with the change. Supersedes
`ci-bun-1-5-canary-channel` (removed).
