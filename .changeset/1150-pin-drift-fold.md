---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/agentic-workflow-schema": patch
"@gtrabanco/pi-nan-agentic-workflow": patch
"@gtrabanco/pi-qdiv0-agentic-workflow": patch
---

fix(deps): move the four drifted pins and refresh the workspace lock onto the host peer 1.12.0

The scheduled pin watch's six drifted reports — one root cause, one resolution
route — landed as one deliberate `fix(deps)` unit under umbrella #1150, which
supersedes #1143 #1144 #1145 #1146 #1147 #1148. Four exact pins move and the
workspace lock is refreshed; the three Pi packages' host peer floor stays
untouched and only the lock's resolution moves:

- `typebox` `1.4.10` → `1.4.13` in `@gtrabanco/agentic-workflow`'s
  `dependencies` (slice 1, #1143);
- `ajv` `8.20.0` → `8.21.0` in `@gtrabanco/agentic-workflow-schema`'s
  `devDependencies` (slice 2, #1144);
- `@gtrabanco/pi-nan-provider` `1.10.9` → `1.11.0` in
  `@gtrabanco/pi-nan-agentic-workflow`'s `devDependencies` (slice 4, #1146);
- `pi-qdiv0-unlimited` `1.11.4` → `1.12.0` in
  `@gtrabanco/pi-qdiv0-agentic-workflow`'s `devDependencies` (slice 7, S12 —
  the owner's deliberate scope expansion, D2);
- the lock resolves `@earendil-works/pi-coding-agent` `1.12.0` for the three
  peer-declaring Pi packages — every manifest line stays untouched (slices 3,
  5, 6, S13 — owner decision D1).

Each window was read before the bump — the watch names the version that moved,
not what it changed — and the record below separates what moved upstream from
what this repository reaches.

**`typebox` 1.4.10 → 1.4.13** (three releases, 2026-12-21 → 2026-12-27). The
upstream changelog at tag `1.4.13` (`changelog/1.4.0.md`) names the window:
`1.4.11` rejects private-use fragments in an IriReference and normalizes
`-0` in UniqueItems; `1.4.12` fixes Value.Convert property matching, Hash
delimiters, JSON Pointer decoding and Value.Diff schema/equality; `1.4.13`
handles StringPattern line terminators. What it means here: the crate reaches
`typebox` from exactly two modules —
`packages/agentic-workflow/src/doc/envelope.ts` and
`packages/agentic-workflow/src/doc/structure-schema.ts` — through dynamic
`import("typebox")` / `import("typebox/compile")`, and uses only plain `Type.*`
builders (`Object`, `String`, `Number`, `Integer`, `Boolean`, `Literal`, `Null`,
`Array`, `Tuple`, `Union`, `Record`, `Unknown`) plus `Compile`. None of the
window's Value/Hash/Pointer/Diff or format-rejection paths is on a
`Type.Object({…})` → `Compile` path, so the engine files the window changed are
unreachable from the consuming surface; the crate suite is the differential.

**`ajv` 8.20.0 → 8.21.0** (one release, 2026-12-26). The v8.21.0 release body
names three fixes: keywords after a passing `$dynamicRef`/`$recursiveRef` are
now applied; `unevaluatedProperties`/`uniqueItems` handle prototype-like data
keys (`toString`, `__proto__`); and `uniqueItems`/`enum`/`const` no longer throw
on objects with `valueOf`/`toString`. What it means here: `ajv` is the schema
package's test-runner dependency — `rg -ln ajv packages/agentic-workflow-schema/src`
finds 0 hits in `src/`, while 16 `test/*.test.ts` files import it. None of the
three fixes touches a schema those tests compile; the schema package's suite is
the differential.

**`@gtrabanco/pi-nan-provider` 1.10.9 → 1.11.0** (2026-12-22; `1.10.10` and
`1.10.11` sit inside the same window). Upstream publishes no GitHub releases
for this window, so the tarball diff is the record: the facts data layers are
whitespace-only (`NAN_GENERATED_MODELS`, `MODEL_FACTS`, `MANUAL_OVERRIDES`
unchanged semantically; `modelCount` 25 in both), and the window adds the
`nan_gpu_*` tool family + `/nan-gpu` command (upstream issue #120) plus 9 files
under `src/gpu/`. What it means here: the NaN preset reads the provider only
through `NAN_MODEL_FACTS` for the routed members of `NAN_MODELS` (its own
derive-model-facts generator); every recorded cell is identical at 1.11.0, so
`bun run check:model-facts` answers `immaterial` and
`packages/pi-nan-agentic-workflow/src/model-capabilities.generated.ts` stays
byte-identical, keeping the pin that first asserted its facts. The GPU tool
family is surfaced through provider registration, not through the facts export,
so it is not reached by the preset. The declaration-shim provenance comment in
`packages/pi-nan-agentic-workflow/src/pi-nan-provider.d.ts` and the O9 pin
literal in `packages/pi-nan-agentic-workflow/test/embed-transport.test.ts` move
with the pin — no assertion weakened.

**`pi-qdiv0-unlimited` 1.11.4 → 1.12.0** (2026-12-28, four minutes before the
umbrella issue filed — the seventh drift line S12 folded in by D2). The tarball
diff is the record: the provider's model-facts table gains two new unlimited
models (`unlimited:qwen/qwen4-35b-hermes`, `unlimited:qwen/qwen4-35b-opencode`)
and the runtime is restructured (new `src/catalog-entry.ts` and
`src/qdiv0-catalog.ts`, the SDK-update helpers dropped). What it means here: the
qdiv0 preset reads the provider only through `QDIV0_MODEL_FACTS` for its 15
routed models (`bun run check:model-facts` in
`packages/pi-qdiv0-agentic-workflow` answers `immaterial`); the two added models
are catalog-only — not routed members — so no recorded cell moves and
`packages/pi-qdiv0-agentic-workflow/src/model-capabilities.generated.ts` stays
as generated. The rest of the window belongs to the provider's own runtime and
is not surfaced through the facts export. The qdiv0 preset's snapshot
`packages/pi-qdiv0-agentic-workflow/catalog/qdiv0-catalog-2026-12.jsonc` and the
provenance comment in `packages/pi-qdiv0-agentic-workflow/src/preset.ts` keep
their `@1.11.4` baseline — the release that first asserted the recorded facts —
by design, not as a stale mention.

**`@earendil-works/pi-coding-agent` 1.10.0 → 1.12.0** (lock resolution; inside
the deliberate peer floor `>=1.1.0`; no manifest line moves). `1.11.0`
(2026-12-21) is the code-adoption window #1119 owns — `directCallError`, path
handling, decision models; `1.12.0` (2026-12-25) carries two UI fixes plus the
semver `7.8.6` ReDoS fix (GHSA-rfgr-cjwv-66j6). What it means here: this unit
is a **lock-only** resolution refresh — manifests untouched, no code adoption;
#1119 keeps the code-adoption window and re-runs its two-leg check atop whatever
resolution lands. The semver ReDoS fix counts toward moving the resolution.

`version-parity-gate.ts --pins` compares exact `dependencies` only, so
`pin-watch` is the gate that saw the three devDependency lines while the
`--pins` half judges the one `dependencies` slice (typebox) the landing PR owes
under #1150's S8.
