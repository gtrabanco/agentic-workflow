# Distributable GitHub Actions

Reusable composite actions shipping with the repository. Each subdirectory is
one action, addressed by its path in the `uses:` form:

```yaml
uses: gtrabanco/agentic-workflow/actions/journal@<tag>
```

## actions/journal

The headless journal fragment writer (issue #471): a CI-driven agent run with no
operator declares what it did, and the action turns that declaration into one
conforming journal fragment under the project's fragment carrier
(`.agentic-workflow/journal/`). No model, no token, no forge call in the write
path; the project's own aggregation step remains the only journal writer.

The project must have opted into the fragment carrier first — an absent carrier
is a refusal, never a silent install. The calling job checks out the repo,
declares `permissions: contents: write`, and pushes the fragment itself.

Inputs, outputs and the refusal vocabulary are documented in
[`packages/agentic-workflow/README.md`](../../packages/agentic-workflow/README.md)
under `journal headless` (`journal-headless-grammar@1`).

Files:

- `action.yml` — the composite action surface (inputs, outputs, one step).
- `headless.mjs` — the adapter: run environment → crate argv, invoking the
  crate's own runner resolution and writer; it composes nothing itself.
