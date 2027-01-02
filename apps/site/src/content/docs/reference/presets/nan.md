---
title: Presets — NaN
description: "The NaN companion preset: the five cost-posture profiles it ships, the default balanced posture, and the embed and rerank profiles it registers for the doc index."
---

[`@gtrabanco/pi-nan-agentic-workflow`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/pi-nan-agentic-workflow/README.md)
is the optional NaN.builders preset for the main pi package
(`@gtrabanco/pi-agentic-workflow`). The main package ships provider-neutral;
installing this companion beside it — with **no config change** — restores
NaN-aware routing: the built-in `nan` profiles appear in the resolution chain
and the tiers below apply.

**This page carries the posture and selection surface only.** The ladder rungs,
tariffs, rate limits and residency detail live on the package README and its
recorded catalog snapshot — the site page cites that owner, never a third copy.

## Install

```sh
pi install @gtrabanco/pi-nan-agentic-workflow
```

Install it from a Pi session; the main package is a prerequisite. The package
is pure data plus one registration entry: on load it registers the preset into
the main package's provider-preset seam.

## The five postures

The preset ships five **named profiles** — five answers to "how much should
model quality cost me?". Select one, or a fallback list, with the generic
`presetProfile` config key:

```json
{ "presetProfile": "nan:balanced" }
```

| Profile | Posture |
|---|---|
| `nan:balanced` | **the default** — the measured implementer, the owner's planner and an independent reviewer, every chain falling back to the no-counter models |
| `nan:quality` | stronger rungs for judgment, the measured implementer for execution |
| `nan:economy` | the cheapest credit rungs, the same chains trimmed |
| `nan:max` | cost-no-object — the best model on a unit you want the best model on, never a default |
| `nan:no-credits-continue-working` | the zero-credit posture — keeps the workflow alive on the models that never consume credits when the credit pool is empty |

An **ordered array** is the interesting one: first entry = most preferred. When a
profile's route is unusable the next entry is probed, so a list rides down the
catalog as capacity runs out:

```json
{ "presetProfile": ["nan:quality", "nan:balanced", "nan:economy", "nan:no-credits-continue-working"] }
```

- Every companion profile carries its provider namespace, so the companion
  packages install together without a name collision. The bare chain entry `nan`
  resolves the preset's default (`nan:balanced`), and each named entry travels
  as `nan.<profile>` in the chain.
- Unknown names are skipped; if a selection names nothing the catalog carries,
  the default posture is used — a typo never silently drops NaN out of the chain.
- **Your own profiles win.** Declare a profile under the same chain name in
  `profiles` and your definition replaces the preset's entirely.
- `tierRouting` still applies, independent of which posture is selected;
  `tierRouting: false` restores the selected profile's exact published ladder.

## What the companion also wires

- **The doc-index embedding profile** — installing this package with
  `NAN_API_KEY` present resolves the profile for the retrieval index at session
  load, with no `/agentic-workflow-settings` visit, no `/aw-index` run and no
  `index.json` written. The three `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` variables
  are exported into the session process, so `doc --sync`, `doc --query` and the
  `doc_search` tool resolve the provider env-only. A `provider` block you wrote
  always wins and withholds the default wholesale; no key changes nothing.
- **The embed transport** — `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT` names
  this package's `nanEmbedRaw`-backed transport when it installs, so the runner
  child inherits it. An explicit value you set yourself is never overwritten.
- **The rerank profile** — NaN's rerank model is registered for the retrieval
  funnel's donor ([#911](https://github.com/gtrabanco/agentic-workflow/issues/911)):
  `model`/`path`/`top_n`/`pool`/`pacing`, additive and optional to the preset.
- **Phase batching** — the model half of "how much of a unit one context holds",
  shipped **off** and failing closed to one phase per turn.

## Where the detail lives

- The ladder rungs per task class, the tariff and rate-limit currency, the
  data-residency split and the re-probe conditions are owned by
  [`packages/pi-nan-agentic-workflow/README.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/pi-nan-agentic-workflow/README.md)
  and its catalog snapshot
  [`catalog/nan-catalog-2026-12.jsonc`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/pi-nan-agentic-workflow/catalog/nan-catalog-2026-12.jsonc).
- The main package's profile resolution, `presetProfile` key and the settings
  console: [`packages/pi-agentic-workflow/README.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/pi-agentic-workflow/README.md).

## Where to go next

- [Presets — QDiv0](/reference/presets/qdiv0/) — the sibling preset.
- [Doc index](/reference/doc-index/) — the retrieval surface the embedding
  profile feeds.
- [Configuration](/reference/config/) — the unified config and its sections.
