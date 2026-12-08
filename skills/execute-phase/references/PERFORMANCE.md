# Performance quick reference

The executor's short form. The evidence, the measured table and the folklore
corrections are owned by `skills/performance-patterns/references/PATTERNS.md`;
the detectors by `references/RULES.md`. This page carries the decisions a phase
needs at hand, never a second copy of the data.

## Before changing a hot path

| Check | Pass only if |
|---|---|
| Measured | a named bench case produced the number, with the project's benchmark command — no case fits, so nothing is measured yet |
| Outside the band | the ratio is beyond ±5 %; inside it the verdict is `within-noise` and the change is not an optimisation |
| Runtime named | the number belongs to the runtime the phase runs (`bun`, `node`), because the two disagree on several patterns |
| Structural | the change alters the structure (a `Set`, an early-stopping iterator, a memo), not the punctuation of a loop |
| Re-measured | the case ran again after the change, and the row quoting the old number was rewritten in the same commit |

Any "no" → the phase keeps the code and records why. A diff that "optimises"
without a case is a finding, not an improvement.

## The five decisions that cover most diffs

| Situation | Decision |
|---|---|
| repeated membership test over a collection | `Set.has`, built once, when the collection outgrows a handful of entries |
| a large array summed or scanned in a hot loop | indexed `for`; `forEach` when the body is the point and the array is small |
| a pipeline that keeps a bounded prefix | iterator helpers + `take` — the work after the bound never happens |
| a pure function called repeatedly with the same arguments | memoize it (the largest measured win in the catalogue) |
| string assembly in a loop | keep `+=` unless a measurement says otherwise — `push` + `join` measured slower here |

## Rules that are folklore (measured, and wrong here)

- "the Buffer read is 2× faster" — the UTF-8 form won on both engines for this
  repository's sample file; measure the file in front of you.
- "cache `obj.prop` in a local" — no reliable difference; do it only when it
  reads better.
- "dynamic properties destroy the hidden class" — no reliable penalty at 40 000
  objects; prefer one literal for readability, not for speed.
- "`16x` for `forEach`" — true on V8 at 200 000 elements, false on JSC, and inside
  the noise band at 200. A multiple without its size is a rumour.

## TypeScript files

| If the file… | Then |
|---|---|
| is type-only `.ts` and nothing publishes its types | run it directly; no build step |
| publishes declarations (`declaration: true`) | build with `tsc`; stripping cannot emit `.d.ts` |
| uses `enum`, parameter properties or a value namespace | it will not run stripped — migrate the syntax or build |
| imports a sibling relatively | keep the `.ts` extension (or set `rewriteRelativeImportExtensions`) |

## The sweep

A project that declares a benchmark command runs it here. Where the project ships
its own measured catalogue — this repository's `performance-patterns` skill does —
the catalogue's parity check and its advisory sweep are the commands, and both
are read from that skill, never restated in this page.

A scan hit is a prompt to measure. Acting on it without a measurement is the
defect this page exists to prevent.
