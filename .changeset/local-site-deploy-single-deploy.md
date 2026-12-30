---
"@gtrabanco/agentic-workflow": patch
---

doc-provenance: internal — no user-facing outcome for a consumer of the workflow; the docs-site's CI triggers and deploy route changed (one deploy on main, build-only PR check, tags trigger deleted)

ci(802): site CI runs only on push to main, no PR trigger

Narrows `.github/workflows/site-deploy.yml` further: the `pull_request`
trigger is deleted (the root gate already checks the site build; a PR runs
no site CI at all) and `.changeset/**` is dropped from the `paths` filter
(changesets feed the what's-new corpus but do not affect rendering).
Publishing stays one route — push to `main` or manual dispatch — with a
single `wrangler@4 deploy` of the assembled tree (stable + canary + archive;
`/latest/` keeps aliasing to the stable tree). The `tags: v*` trigger is
redundant (the stable cut rotates `versions.json` inside its release pull
request, so that merge is the deploy's own trigger) and is deleted. The
paths filter is the site's real non-changeset input set, so CI runs no site
build on pushes the site does not render. A post-checkout tag fetch closes
the merge-vs-tag race the release-commit rotation opens.
