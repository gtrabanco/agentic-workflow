---
title: Reading receipts and gates
description: "How to read a gate refusal, a receipt and an evidence row."
---

A gate either passes or refuses. Everything you need to trust a change is in
the receipts: what ran, what it said, and which commit it ran against.

## What a gate run tells you

A gate run exits `0` on pass and non-zero on refusal. A refusal is a typed
line — the gate's id and a reason code — not a paragraph:

```text
GATE REJECTION — <gate-id> · <reason>
```

The reason code tells you what to fix. The repair is to the code the gate
judges, never to the assertion.

## Reading an evidence row

Each completed phase writes a row in the unit doc's `## Log`:

- the command that ran and its exit code,
- what it printed — counts, the verdict, the receipt path,
- the commit the run corresponds to.

Rerun the command from the row rather than trusting the prose. A row the tree
cannot reproduce is a stale row.

## The local gate

```bash
bun scripts/local-gate.ts
```

runs every check in the same inventory CI runs, in the same order, with
independent steps in a bounded worker pool. The gate is local-first: what you
run before pushing is byte-for-byte the command CI runs.

## Where receipts live

| Receipt | Produced by | Consumed by |
|---|---|---|
| Gate receipt | `agentic-workflow gate-receipt run` | the evidence row |
| Evidence row | the phase's `E` line | the unit doc's `## Log` |
| Review receipt | `agentic-workflow review-receipt verify` | the merge gate |

See [Gate and receipt lifecycle](/reference/gate-lifecycle/) for the diagram.
