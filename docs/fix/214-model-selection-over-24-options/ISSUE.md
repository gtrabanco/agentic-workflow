---
title: Settings crash when model list exceeds 24 options — need provider-first two-step selection
labels: bug, ui, pi-agentic-workflow
---

## Summary

When `/agentic-workflow-settings` is opened and Pi's live model registry holds
more than **24 models**, the model selection dialog fails with the error:

```
Settings could not be opened: A select dialog must not offer more than 24 options
```

This happens in any operation that requires choosing a model: command override,
default route, bulk apply, etc.

## Root cause

In `src/settings/console.ts`, the function `pickModelEntry()` passes the entire
model list directly to `deps.ui.select()`:

```typescript
// line 269
answer = await deps.ui.select(prompts.modelPicked(target), [...deps.models, TYPED]);
```

Pi has a hard limit of **24 options** per select dialog. When the model registry
(with all registered providers and models) exceeds that number, the call fails.

The same problem exists for command selection in `pickCommand()` (line
363) and `pickCommandsMulti()` (line 382).

## Current behavior

1. The user opens `/agentic-workflow-settings`.
2. Selects "Set a command override" or any option that requests a model.
3. Pi shows the error and **does not allow continuing** — the settings console
   becomes unusable.

## Expected behavior

When the model list exceeds 24 options, selection must be split into
**two steps**:

1. **Step 1** — Show the unique providers (extracted from `provider/modelId`),
   always ≤ 24 because Pi's provider registry is small.
2. **Step 2** — After choosing a provider, show only that provider's models.

If the list is ≤ 24, the single-step flow stays unchanged.

The "Type another reference…" button stays as the last option in every
dialog.

## Affected files

- `packages/pi-agentic-workflow/src/settings/console.ts` — functions
  `pickModelEntry()`, `pickCommand()`, `pickCommandsMulti()`
- `packages/pi-agentic-workflow/test/settings-console.test.mjs` — new tests

## Tests

- Test with > 24 models → first dialog shows providers, second shows the
  chosen provider's models.
- Test with ≤ 24 models → single-step flow preserved.
- Test with > 24 commands → command selector bounded too.
- All existing tests must keep passing (no regression).