---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
"@gtrabanco/pi-nan-agentic-workflow": patch
---

fix(deps): bump drifted pins and refresh the Pi host lock (issue #989)

The scheduled pin watch's six consolidated drift alerts (#981–#986), landed as
one deliberate `fix(deps)` unit: each exact pin moves to the registry's latest,
the workspace lock rides the same commit, the Pi host peer resolution catches up
to the host unit #905 already verified, and the generated capability record is
re-derived at the new provider pin.

## The windows (S3) — what changed, and what reaches these packages

**`typebox` 1.4.8 → 1.4.9** — upstream publishes no GitHub release notes for this
window (the `releases` API answers `[]`), so the effect is read from the two npm
tarballs: 0 added, 0 removed, **3 content-changed** — `build/guard/guard.mjs`
(the multiple-of check's floating-point tolerance rewritten around
`Number.EPSILON` and exact integer modulo), `build/schema/resolve/resolve.mjs`
(the absolute `$id` equality check now compares `CanonicalHref`s), and
`package.json`. **What matters here: nothing.** The crate loads `typebox` lazily
from `packages/agentic-workflow/src/doc/envelope.mjs` and `packages/agentic-workflow/src/doc/structure-schema.mjs`, uses only the
`Type` builders plus `typebox/compile`, and declares no `$ref`/`$id`/format or
modulo guard; neither changed build file is reached. The bump keeps pin parity.

**`@types/node` 26.6.11 → 26.6.12** — DefinitelyTyped publishes no per-version
GitHub release notes (its `releases` endpoint carries only the 2019 `0.1.450`
entry), so the effect is read the same way: 0 added, 0 removed, **3
content-changed** — `module.d.ts` (`SourceMapPayload.sources` and
`sourcesContent` become `Array<string | null>`), `package.json`, `README.md`.
**What matters here: a widening only** — a nullable array element cannot refuse
an argument a wider-previous `string[]` accepted, and `@types/node` is a
compile-time-only `devDependency` of both Pi packages (`tsc` runs against it;
no runtime import changes). Both package suites and the compile step stay green.

**`@earendil-works/pi-coding-agent` 1.8.0 → 1.10.0 (peer lock refresh)** — the
host is a peer that enters through bun's peer auto-install, never a manifest
pin, and the committed lock had fallen behind the 1.10.0 host the delta method
already verified. **The range was closed by unit #905**: the installed
`CHANGELOG.md` entries for 1.9.0, 1.9.1 and 1.10.0 were read together, both
`tsc --noEmit` legs came back clean, the README's single dated baseline is
`Also verified against Pi 1.10.0 (2026-12-12)`, the event citation
`pi-event-reliability@1` names `@earendil-works/pi-coding-agent@1.10.0` with
the re-counted 41-event catalogue, and the adopt/dismiss/route verdicts live in
unit #905. **What matters here:** this unit only advances the lock resolution to
that verified host and re-runs the method's four checks; the peer floor stays
`>=1.1.0` and no manifest peer line changes. The lock update moves the Pi family
(`pi-coding-agent`, `pi-agent-core`, `pi-ai`, `pi-codemode`, `pi-mcp`,
`pi-schema`, `pi-telemetry`, `pi-tui`) to 1.10.0 with no other transitive pin
moving.

**`@gtrabanco/pi-nan-provider` 1.10.1 → 1.10.2** — upstream publishes no GitHub
release objects for this window (the `releases` API answers `[]`), so the window
is read from the two npm tarballs: 0 added, 0 removed, **11 content-changed** —
the package metadata/READMEs and the provider's own `manual-overrides.ts`, `model-facts.ts`,
`models.generated.ts`, `fetch-models.ts`, `model-facts-core.ts`,
`openai-compat-sanitizer.ts` and `provider-factory.ts` (the 2026-12-14 `live-models` addendum: the
`function_calling_endpoints` and `supports_mid_conversation_system` wire fields,
`qwen3.8-max`'s `max_tokens` semantics, the Claude trio's structured-output
flags, and the responses-only tool surface). **What reaches this preset: the
recorded provenance only** — four recorded cells move: `glm5.4`,
`claude-opus-5-5`, `claude-haiku-5-5` and `claude-sonnet-5-5`
`provenance.tool_harness` go `docs-99` → `live-models`; no recorded value cell
moves (`context_window`, `tool_harness`, `cache_posture` are byte-identical).
The provider is a `devDependency` reached only by `bun run derive:model-facts`
(no `src/` file imports it at runtime); the generator re-derives
`packages/pi-nan-agentic-workflow/src/model-capabilities.generated.ts` as a material re-cut and records `1.10.2`
as the release that first asserted the cells.

The package versions themselves move on the release train from this intent; no
`version:` field or package `CHANGELOG.md` row is hand-edited here.

Closes #989
