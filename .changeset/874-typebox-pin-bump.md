---
"@gtrabanco/agentic-workflow": patch
---

fix(deps): typebox 1.4.7 → 1.4.8 (issue #874)

The scheduled pin watch's drift, filed as issue #874 and landed as one
deliberate `fix(deps)` unit: the crate's `typebox` pin moves `1.4.7` →
`1.4.8` (the registry's latest), the workspace lock rides the same change,
and the release intent records the notes window the watch named but did not
read.

## The window (S4) — what changed, and what reaches this crate

Upstream publishes **no GitHub release notes** for this window (the `releases`
API answers `[]`; tag `1.4.8` exists but has no release entry), so the effect
is read from the two npm tarballs: 1,419 files in both, **0 added, 0 removed,
2 content-changed** — `build/format/url.mjs` and `package.json` (the version
number).

- **`IsUrl` fast path:** a new regex pre-filter for strings ≤ 1024 chars
  (`/^https?:\/\/(?:[a-z\d]+(?:-[a-z\d]+)*\.)+[a-z]{2,}(?::\d{1,4})?(?:[#/?]|$)/i`)
  short-circuits `URL.canParse` for the common case; `URL.canParse` still
  decides the fallback. This is an optimization, not a semantic change — the
  acceptance set is unchanged.
- **`package.json`:** the version number.

**What matters here: nothing.** The crate loads `typebox` lazily from two
modules and uses only the `Type` builders plus `typebox/compile`; it declares
no `format` keyword, no `$ref`, `$id`, `$dynamicRef`, `$dynamicAnchor`,
`$defs` or `definitions` in `src/` or `test/` (rg → 0 hits). The bump keeps
pin parity; it is not a semantic choice — and the crate's own suite proves it
on the bumped runtime.

The crate's `typebox` surface stays the `Type` builders plus `typebox/compile`;
reaching for `$ref`/`$dynamicRef` helpers would put the one part of the library
1.4.8 rewrote into this crate's load path.

Closes #874