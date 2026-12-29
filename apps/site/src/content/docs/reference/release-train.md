---
title: Release train
description: "How a changeset intent becomes a published version."
---

Every change that ships a package carries a **changeset intent**: one file
under `.changeset/` naming the packages it moves and the bump kind. The train
collects those intents at cut time and moves the packages together.

## The train

```mermaid
flowchart TD
  C[change with a .changeset intent] --> R[release cut]
  R --> V[version-parity gate]
  V --> P[publish]
  P --> N[CHANGELOG row]
  N --> W[what's new page]
```

## The version-parity law

The skills and the packages carry one train version. `agentic-workflow
version-parity-gate --content` refuses a tree where a package row is missing or
a shipped version disagrees, so a cut cannot leave a stale parity behind. The
service ships on the canary line first, and the command below pins the version
this docs tree documents: `bunx -y
@gtrabanco/agentic-workflow@latest version-parity-gate --content` from a
shell.

## What a release cut does

1. **Reads** the `.changeset/` corpus.
2. **Moves** the pinned versions of the packages the intents name.
3. **Publishes** them through the channel each package declares.
4. **Writes** a changelog row and updates the parity surfaces.

## Where you see it on the site

The what's-new page renders the train's changelog rows per version from the
changeset corpus — zero hand-maintenance, the corpus is the only source.
