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
5. **Check parity** — `agentic-workflow version-parity-gate --content` refuses a
   tree where a shipped version disagrees with the train. The gate is newer
   than the published stable release at this docs tree: at the stable tag you
   get the CLI's own refusal —

   ```text
   EDIT REFUSAL — Unknown service: version-parity-gate — this install is
   @gtrabanco/agentic-workflow@5.0.0; a service added after that version is not
   in it. Check the pin in the `runner-contract` skill's references/RUNNER.md,
   or set AGENTIC_WORKFLOW_RUNNER to a crate that carries the service.
   ```

   — and the repair is the canary line where the service ships today:
   `bunx -y @gtrabanco/agentic-workflow@canary version-parity-gate --content`.

## What the gates check

| Gate | Refuses when |
|---|---|
| Changeset lint | a changeset intent is malformed |
| Version parity | a package row is missing or a version disagrees |
| Docs currency | a changed surface's README kept superseded prose |

## The release train

```mermaid
flowchart TD
  C[changeset intent] --> R[release cut]
  R --> V[version-parity gate]
  V --> P[publish]
  P --> N[changelog row]
```

See [Release train](/reference/release-train/) for the full diagram and the
parity law.
