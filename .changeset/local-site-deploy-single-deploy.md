---
"@gtrabanco/agentic-workflow": patch
---

doc-provenance: internal — no user-facing outcome for a consumer of the workflow; the docs-site's CI triggers and deploy route changed (one deploy on main, build-only PR check, tags trigger deleted)

ci(802): one deploy route on main, build-only PR check, real-inputs paths filter

Reshapes `.github/workflows/site-deploy.yml` (unit
`docs/fix/local-site-deploy-single-deploy/SPEC.md`): every PR touching a site
input now gets a build + site-gate check only; publishing happens through one
route — push to `main` and manual dispatch — with a single `wrangler@4 deploy`
of the assembled tree (stable + canary + archive; `/latest/` keeps aliasing to
the stable tree). The `tags: v*` trigger is redundant (the stable cut rotates
`versions.json` inside its release pull request, so that merge is the deploy's
own trigger) and is deleted, closing with it the every-PR preview step whose
`--branch` flag wrangler 4 has never accepted on `deploy`. The paths filter is
the site's real input set, so CI runs no site build on worktrees the site does
not render. A post-checkout tag fetch closes the merge-vs-tag race the
release-commit rotation opens.
