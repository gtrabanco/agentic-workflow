---
title: Architecture
description: "The repository, the runner and the host agent: how the pieces fit together."
---

agentic-workflow ships three things and nothing else:

- **`skills/`** — the workflow skills, one `SKILL.md` per step.
- **`packages/`** — the companion npm packages: the runner crate and the host
  adapters that wire the workflow into an agent host.
- **`template/`** — the exportable documentation scaffold a target project
  copies.

## The three pieces

```mermaid
flowchart TB
  subgraph repo["Repository"]
    S[skills/ — the workflow skills]
    P[packages/ — runner crate + host adapters]
    T[template/ — the exportable scaffold]
  end
  H[Host agent] -->|reads| S
  S -->|calls the runner| R[runner CLI]
  R -->|reads the unit doc| U[unit doc SPEC.md]
  R -->|runs the gates| G[local gate]
  G -->|writes a receipt| E[evidence row]
  T -->|copied into| P
```

## What runs where

| Surface | Lives in | Consumed by |
|---|---|---|
| Skills | `skills/<name>/SKILL.md` | the host agent |
| Runner CLI | `packages/agentic-workflow` | the skills and the gate |
| Host adapters | `packages/pi-*`, `packages/pi-core` | Pi and other hosts |
| Scaffold | `template/` | a target project |

The **site** you are reading is `apps/site` — a fourth namespace, the
documentation website. It consumes the repository's doc sources at build time
and adds no runtime dependency to any package.
