---
title: Presets — QDiv0
description: "The QDiv0 companion preset: its two cost-posture profiles, the default balanced posture, and the free unlimited chain that survives an empty credit pool."
---

[`@gtrabanco/pi-qdiv0-agentic-workflow`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/pi-qdiv0-agentic-workflow/README.md)
is the optional QDivZero preset for the main pi package
(`@gtrabanco/pi-agentic-workflow`). The main package ships provider-neutral;
installing this companion beside it — with **no config change** — restores
QDivZero-aware routing: the built-in `qdiv0` profiles appear in the resolution
chain and the tiers below apply.

**This page carries the posture and selection surface only.** The ladder rungs,
tariffs, rate limits and Clef 2 detail live on the package README and its
recorded catalog snapshot — the site page cites that owner, never a third copy.

## Install

```sh
pi install @gtrabanco/pi-qdiv0-agentic-workflow
# plus the provider that serves the qdiv0 models:
pi install pi-qdiv0-unlimited
```

Install it from a Pi session; the main package is a prerequisite. The package
is pure data plus one registration entry: on load it registers the preset into
the main package's provider-preset seam, and donates the Clef 2 decision
profile into the #444 decision substrate (shadow-first, nothing activates
without your `QDIV0_API_KEY`).

## The two postures

The preset ships two **named profiles** — two answers to "how much should model
quality cost me?". Select one, or a fallback list, with the generic
`presetProfile` config key:

```json
{ "presetProfile": "qdiv0:balanced" }
```

| Profile | Posture |
|---|---|
| `qdiv0:balanced` | **the default** — the measured DeepSeek flash executor, the free GLM head as planner and reviewer, every chain ending on a no-counter model |
| `qdiv0:unlimited` | the zero-credit chain — pure no-counter chains on every row, nothing here can 402 |

An **ordered array** is the interesting one: first entry = most preferred. When a
profile's route is unusable the next entry is probed, so a list rides down the
catalog as credits run out:

```json
{ "presetProfile": ["qdiv0:balanced", "qdiv0:unlimited"] }
```

- Every companion profile carries its provider namespace, so append a companion
  without a profile-name collision. The bare chain entry `qdiv0` resolves the
  preset's default (`qdiv0:balanced`), and each named entry travels as
  `qdiv0.<profile>` in the chain.
- Unknown names are skipped; if a selection names nothing the catalog carries,
  the default posture is used — a typo never silently drops QDivZero out of the
  chain.
- **Your own profiles win.** Declare a profile under the same chain name in
  `profiles` (e.g. `"qdiv0:balanced"`) and your definition replaces the preset's
  entirely.
- `tierRouting` still applies, independent of which posture is selected;
  `tierRouting: false` restores the selected profile's exact published ladder.

## What the companion also wires

- **The AI-Credits pool** is one shared balance: every credit rung draws from it
  and 402s together once it is drained. The `qdiv0:unlimited` posture is the
  zero-credit floor that keeps the workflow alive when the pool is empty.
- **The decision model — Clef 2** — the package donates the Clef 2 entry to the
  #444 decision substrate: `{ base_url, model: "public:clef-2", auth_env_var:
  "QDIV0_API_KEY" }`. The auth field is an env-var NAME, never key material; the
  consumer switches default to `shadow`, never `on`. It reaches `signal run`
  over the env channel when `QDIV0_API_KEY` is set, and an operator-configured
  `decisions.provider` always wins.
- **Phase batching** — the same policy the companion family carries, shipped
  **off** and failing closed to one phase per turn on every fact it cannot read.

## Where the detail lives

- The ladder rungs, the AI-Credits tariff, the darkening pool killers and the
  re-probe conditions are owned by
  [`packages/pi-qdiv0-agentic-workflow/README.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/pi-qdiv0-agentic-workflow/README.md)
  and its catalog snapshot
  [`catalog/qdiv0-catalog-2026-12.jsonc`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/pi-qdiv0-agentic-workflow/catalog/qdiv0-catalog-2026-12.jsonc).
- The main package's profile resolution, `presetProfile` key and the settings
  console: [`packages/pi-agentic-workflow/README.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/pi-agentic-workflow/README.md).

## Where to go next

- [Presets — NaN](/reference/presets/nan/) — the sibling preset.
- [Doc index](/reference/doc-index/) — the retrieval surface the companion
  family feeds.
- [Configuration](/reference/config/) — the unified config and its sections.
