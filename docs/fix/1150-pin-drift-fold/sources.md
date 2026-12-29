# sources — 1150-pin-drift-fold

Tier-0 receipts for the unit's external claims (owner: unit-lane DESIGN.md §Provenance).

| # | received | when | where |
|---|---|---|---|
| SR1 | typebox `1.4.13` published 2026-12-27T08:56:28Z; window 1.4.11 (2026-12-21T23:01Z), 1.4.12 (2026-12-22T10:35Z), 1.4.13 (2026-12-27T08:56Z) | 2026-12-29 | `npm view typebox time --json` |
| SR2 | ajv `8.21.0` published 2026-12-26T17:40:46Z (v8.21.0 release body: `$dynamicRef`/`$recursiveRef` keywords applied, prototype-like data keys in `unevaluatedProperties`/`uniqueItems`, `valueOf`/`toString` no-throw in `uniqueItems`/`enum`/`const`) | 2026-12-29 | `npm view ajv time --json`; GitHub releases API ajv-validator/ajv |
| SR3 | `@gtrabanco/pi-nan-provider` `1.11.0` published 2026-12-22T20:45:56Z; 1.10.10 (2026-12-21T19:49Z), 1.10.11 (2026-12-22T19:19Z) in between; tarball diff 1.10.9→1.11.0: facts layers whitespace-only, +9 files under `src/gpu/`, GPU tools + `/nan-gpu` command (upstream issue #120) | 2026-12-29 | `npm view @gtrabanco/pi-nan-provider time --json`; `npm pack` both versions, `diff -rq` |
| SR4 | `@earendil-works/pi-coding-agent` `1.11.0` published 2026-12-21T22:24Z, `1.12.0` published 2026-12-25T18:51Z; 1.11.0 = the code-adoption window #1119 owns (directCallError, path handling, decision models); 1.12.0 = two UI fixes + semver 7.8.6 ReDoS fix (GHSA-rfgr-cjwv-66j6) | 2026-12-29 | GitHub releases API earendil-works/pi; `pi --version` = 1.12.0 installed locally |
| SR5 | typebox changelog `changelog/1.4.0.md` at tag 1.4.13: 1.4.11 IriReference private-use fragment rejection + UniqueItems −0 normalization; 1.4.12 Value.Convert property matching, Hash delimiters, JSON Pointer decode, Value.Diff schema/equality fixes; 1.4.13 StringPattern line terminators | 2026-12-29 | raw.githubusercontent.com/sinclairzx81/typebox/1.4.13/changelog/1.4.0.md |
| SR6 | `pi-qdiv0-unlimited` `1.12.0` published 2026-12-28T18:59:03Z; `1.11.4` 2026-12-25; the umbrella issue filed 2026-12-28T19:03:25Z | 2026-12-29 | registry.npmjs.org/pi-qdiv0-unlimited `time`; issue #1150 createdAt |
| SR7 | `ajv` reached from `packages/agentic-workflow-schema`'s tests only (16 test files import it; `src/` carries 0 hits) | 2026-12-29 | `rg -ln ajv packages/agentic-workflow-schema/src` → empty |
