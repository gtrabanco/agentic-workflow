---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/agentic-workflow-schema": patch
---

fix(tests): the section locator reuses one parse per distinct source, and the preflight bound is re-measured

Two load-fragile measurements blocked every push from a shared box (the same
class issue #882 records on a different suite), both with all assertions
passing inside the red:

- `doc.structure.test.mjs` crossed its 360 s suite wall because the run parsed
  every tracked document three to four times: `sectionsWithIds` and
  `scanChunks` (and `buildDocIndex` in the next case) each re-parse the same
  bytes through `listSections`. The module now keeps a bounded ring of parsed
  ASTs keyed by the source string, so a repeated pass over one document pays
  extraction only; the returned descriptors stay fresh per call, so a caller
  that mutates them (like `sectionsWithIds` writing `.id`) cannot poison
  another caller. The suite now measures ~35–40 s on a quiet box instead of
  242 s, and stays inside its wall under load. The `doc index` artifact is
  byte-identical against the base module.
- `verification-preflight.test.mjs`'s `REFUSAL_BOUND_MS` was an absolute 50 ms
  measured on a quiet dev box; the loaded push gate measured 61–84 ms with the
  refusal contract holding. The bound is re-measured to 250 ms with its
  provenance in the constant's comment; the payload-independence contract is
  unchanged — the 200,000-command and 10,000-command refusals must still
  answer inside the one bound.
