---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
"@gtrabanco/pi-nan-agentic-workflow": patch
---

fix(deps): move the typebox and NaN provider pins and refresh the lock onto typescript 7.1.2

The scheduled pin watch's six drifted reports — one root cause, one resolution
route — landed as one deliberate `fix(deps)` unit under umbrella #1102, which
supersedes #1096 #1097 #1098 #1099 #1100 #1101. Two exact pins move and the
workspace lock is refreshed inside the deliberate partial pin `7`:

- `typebox` `1.4.9` → `1.4.10` in `@gtrabanco/agentic-workflow`'s
  `dependencies` (slice 1, #1096);
- `@gtrabanco/pi-nan-provider` `1.10.2` → `1.10.9` in
  `@gtrabanco/pi-nan-agentic-workflow`'s `devDependencies` (slice 5, #1100);
- the lock resolves `typescript` `7.1.2` for the four importers that carry the
  partial pin `7` — every manifest line stays untouched (slices 2–4, 6,
  #1097 #1098 #1099 #1101).

Each window was read before the bump — the watch names the version that moved,
not what it changed — and the record below separates what moved upstream from
what this repository reaches.

**`typebox` 1.4.9 → 1.4.10** (one release, 2026-12-17). Eight files moved in
the tarball: the schema engine's `if`, `not`, `unevaluatedItems` and `schema`
modules, the `date_time` format (the RFC 9557 suffix format is deleted), and the
manifest; the rest of the window is test-suite material (the upstream changelog
at tag `1.4.10`: "General Test Suite Specification Updates"). What it means
here: the crate reaches `typebox` from exactly two modules —
`packages/agentic-workflow/src/doc/envelope.ts` and
`packages/agentic-workflow/src/doc/structure-schema.ts` — through dynamic
`import("typebox")` / `import("typebox/compile")`, and uses only plain `Type.*`
builders (`Object`, `String`, `Number`, `Integer`, `Boolean`, `Literal`, `Null`,
`Array`, `Tuple`, `Union`, `Record`, `Unknown`) plus `Compile`. None of the
window's `if`/`not`/`unevaluated*` compositions or the deleted date-time suffix
format is on a `Type.Object({…})` → `Compile` path, so the engine files the
window changed are unreachable from the consuming surface; the crate suite and
the schema package's suite are the differential.

**`typescript` 7.0.2 → 7.1.2** (lock resolution, 2026-12-17 — inside the
deliberate partial pin `7`; no `7.1.0`/`7.1.1` stable exists between `7.0.2`
and it). The reach is compile-time only in all four packages: the `.d.ts` delta
is what a strict typecheck either accepts or refuses, so each package's `tsc`
step in its own suite is the differential. The manifests stay untouched — the
spec remains the deliberate range `7` and only the lock's resolved minor moves.

**`@gtrabanco/pi-nan-provider` 1.10.2 → 1.10.9** (2026-12-20). Upstream
publishes no GitHub releases for this window, so the tarball diff is the
record: 31 files differ, plus new provider skills, `src/admission.ts`,
`src/feedback-command.ts`, `src/feedback-flow.ts` and the release scripts. The
file that matters is `src/model-facts-core.ts`: it adds the `openai-responses`
tool-calling value and the issue #110 note (the chat entry's
`toolsRequireEffortNone` pin), and the provider's own model-facts table re-measures
`gpt-6.1-terra` from `responses-only` to `openai-tools-reasoning-only` and adds
the four `-responses` twins (`modelCount` 21 → 25). What it means here: the NaN
preset reads the provider only through `NAN_MODEL_FACTS` for the routed members
of `NAN_MODELS` (the preset's own derive-model-facts generator), and every one of those 18
recorded cells is identical at 1.10.9 — `gpt-6.1-terra` is not a routed member
and the four `-responses` twins are catalog-only. `bun run check:model-facts`
therefore answers `immaterial` and
`packages/pi-nan-agentic-workflow/src/model-capabilities.generated.ts` stays
byte-identical, keeping the pin `1.10.2` that first asserted its facts. The
preset's snapshot `catalog/nan-catalog-2026-12.jsonc` already records the
window's terra row (`openai-tools-reasoning-only`) and the catalog-only GPT
rows, so `test/catalog-parity.test.ts` stays the arbiter and needs no edit. The
rest of the window — admission, feedback flows, the JSONL sink, the state
directory, the openai-compat sanitizer, the provider factory — belongs to the
provider's own runtime and is not surfaced through the facts export.

The `typescript` window is **not** immaterial in one measurable way: 7.1.2
re-codes the recursion refusal from `TS2589` to `TS5114` and moves the
`--extendedDiagnostics` counters the typescript-patterns suite pins literally
(Instantiations 2046/2211 → 2423/2587, Types 6342/6881 → 7091/7619 over the
same fixture pair). The skill's measured claims and the suite's literals were
re-measured against the new compiler — the obligation unchanged, no assertion
weakened — per feature 871's own Future note ("re-measure the version matrix
against the next pinned TypeScript at every train bump").

`version-parity-gate.ts --pins` compares exact `dependencies` only, so
`pin-watch` is the gate that saw the five devDependency/partial-pin lines while
the `--pins` half judges the one `dependencies` slice (typebox) the landing PR
owes under #1102's S8.
