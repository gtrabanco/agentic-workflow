---
"@gtrabanco/agentic-workflow": patch
---

fix(single-repo-leaks): pack the `template/` scaffold into the crate so the shipped census answers on consumer installs (issue #996)

The shipped `single-repo-leaks` census resolved the product root by looking for
a `template/` scaffold and refused `product-root-missing` when none existed — a
consumer install of the crate never carried one because the scaffold lives at
the repository root, outside the package directory. The crate now stages the
canonical `template/` tree at pack time (the pi package's `bundle-skills.mjs`
pattern: gitignored build output, wiped and rebuilt, removed by `postpack`) and
ships it through `files[]`, so the census answers on a real install instead of
refusing.
