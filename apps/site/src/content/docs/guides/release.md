---
title: Cutting a release
description: "How a unit's change becomes a published version through the release train."
---

A release moves the packages together. Every change that ships a package
carries a changeset intent under `.changeset/`; the release cut reads that
corpus and moves the versions the intents name.

## The steps

1. **Add a changeset intent** — one file per change naming the packages it
   moves and the bump kind.
2. **Open a PR** with the intent. The PR carries a changeset; lint and parity
   gates read it.
3. **Merge** once the review receipt is current.
4. **Cut the release** — the train reads the `.changeset/` corpus, moves the
   pinned versions and publishes.
5. **Check parity** — `runner version-parity-gate --content` refuses a tree
   where a shipped version disagrees with the train.

## What the gates check

| Gate | Refuses when |
|---|---|
| Changeset lint | a changeset intent is malformed |
| Version parity | a package row is missing or a version disagrees |
| Docs currency | a changed surface's README kept superseded prose |

## The release train

```mermaid
flowchart LR
  C[changeset intent] --> R[release cut]
  R --> V[version-parity gate]
  V --> P[publish]
  P --> N[changelog row]
```

See [Release train](/reference/release-train/) for the full diagram and the
parity law.
