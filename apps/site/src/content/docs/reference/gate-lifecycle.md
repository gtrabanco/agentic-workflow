---
title: Gate and receipt lifecycle
description: "How a gate run becomes a receipt an evidence row cites."
---

A gate is a command that either passes or refuses. A receipt is the record a
gate run leaves behind. An evidence row is a line in the unit doc's `## Log`
`E` lines that cites a receipt.

## The lifecycle

```mermaid
flowchart TD
  C[change] --> G[gate run]
  G -->|exit 0| R[pass receipt]
  G -->|exit != 0| F[GATE REJECTION]
  R --> E[evidence row]
  F --> P[repair the code it judges]
  P --> C
  E --> V[review receipt]
  V --> M[merge gate]
```

## Reading a refusal

A gate refusal is a typed line, not a sentence:

```text
GATE REJECTION — <gate-id> · <reason>
```

It names the gate and its reason code. The repair is always to the code the
gate judges — never to the assertion it asserts (IR3: a failing test is
repaired by the code it judges).

## Where receipts live

| Receipt | Produced by | Consumed by |
|---|---|---|
| Gate receipt | `agentic-workflow gate-receipt run` | the evidence row |
| Evidence row | the phase's `E` line | the unit doc's `## Log` |
| Review receipt | `agentic-workflow review-receipt verify` | the merge gate |

The local gate runs every check in one inventory: `bun scripts/local-gate.ts`.
A green run is the same command CI runs, byte for byte.
