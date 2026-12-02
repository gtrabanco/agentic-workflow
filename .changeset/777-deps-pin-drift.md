---
"@gtrabanco/pi-agentic-workflow": patch
"@gtrabanco/pi-nan-agentic-workflow": patch
---

fix(deps): bump four drifted pins across the pi and nan packages

The scheduled pin watch's drift, filed as four issues and landed as one
deliberate `fix(deps)` unit (#777, #778, #779, #780): `@types/node` `26.6.6` →
`26.6.11` in both packages, `yaml` `2.9.0` → `2.9.1` in the pi package, and
`@gtrabanco/pi-nan-provider` `1.6.1` → `1.7.2` in the NaN preset. The workspace
lock rides the same change.

All four pins are `devDependencies`: the compile-time typings, a test-only YAML
parser, and the preset's model-facts source. Each window was read before the
bump — the watch names the version that moved, not what it changed — and the
record below separates what moved upstream from what this repository reaches.

**`@types/node` 26.6.6 → 26.6.11** (five releases, 2026-11-24 → 2026-11-26).
93 files in both tarballs, 0 added, 0 removed, **9 content-changed**: seven
declaration files plus the manifest and the readme. Upstream publishes no
per-version GitHub releases for this package (its `releases` endpoint answers a
single 2019 entry), so the tarball diff is the record:

- `assert.d.ts` and `assert/strict.d.ts` — the `message` parameter accepts
  `string` again everywhere it had narrowed to `Error | AssertMessageFunction`.
- `crypto.d.ts` — `subtle.generateKey`/`importKey` take `readonly KeyUsage[]`.
- `test.d.ts` — the stream's diagnostics gain a `failed` counter.
- `url.d.ts` — `URL` and `URLSearchParams` declare the `toString()` they always
  had at runtime.
- `util.d.ts` — `formatWithOptions`'s `stream` option also accepts a readable
  stream.
- `web-globals/encoding.d.ts` — the `TextDecoder`/`TextEncoder` globals become
  conditional on a DOM host declaring `onmessage`.

What it means here: `@types/node` is a compile-time dependency of both packages'
`tsc` step and of nothing else. Every one of those changes widens a parameter or
adds a member; a widened parameter type cannot refuse an argument a narrower one
accepted, so no call site this repository compiles can start failing. Both
packages' suites run `tsc` before their tests, which is the check that says so.

**`yaml` 2.9.0 → 2.9.1** (one release). 234 files in both tarballs, 0 added, 0
removed, **5 content-changed**: `dist/compose/resolve-flow-scalar.js` (line
unfolding during quoted and plain scalar parsing, upstream #714),
`dist/nodes/Alias.js` (recursive merge aliases are limited instead of expanded
without bound, upstream #685 and #713), their two browser builds, and the
manifest.

What it means here: the tree reaches `yaml` from exactly one module, a test —
`packages/pi-agentic-workflow/test/argument-hint-frontmatter.test.mjs` calls
`parse()` on a skill's frontmatter. That corpus carries no recursive `<<` merge
key and no multi-line flow scalar, so neither rewritten path is on it; the
suite that consumes it is unchanged and green.

**`@gtrabanco/pi-nan-provider` 1.6.1 → 1.7.2** (three releases; `1.7.0` and
`1.7.1` were never published). 37 → 38 files, 0 removed, **1 added**
(`src/http-attempts.ts`) and **13 changed**, upstream publishes no GitHub
releases for the window, so the tarball diff is again the record. The one that
matters here is the file that did not change: `src/model-facts.ts` and its
`src/model-facts-core.ts` are byte-identical, so the exported model-facts
catalog — the only provider surface this package reads — did not move. The
provider's own generated catalog moved one cell this preset does not record
(a model's `open_weights` flag and its `limit.input`, with `limit.context`
unchanged), which is exactly the case the generator's materiality rule answers
with "immaterial": `packages/pi-nan-agentic-workflow/src/model-capabilities.generated.ts`
stays byte-identical and keeps naming `1.6.1`, the release that first asserted
its facts. The rest of the window — the attribution opt-out env, the HTTP
attempt tap, the pi 1.7 image options, the tool-call id repair — belongs to the
provider's own runtime and is not surfaced through the facts export.

Every pin bumped here is a `devDependency`, and `version-parity-gate.mjs
--pins` compares exact `dependencies` only — which is why `pin-watch` is the
gate that saw these four and the PR-time half would not have. Recorded for the
owner; it is a gate behaviour change and belongs to its own unit.
