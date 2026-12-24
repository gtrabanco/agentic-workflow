---
"@gtrabanco/pi-agentic-workflow": patch
---

fix(hooks): the pre-push hook must not forward git argv into secret-scan

git's `pre-push` invocation passes positional arguments (`origin <url>`) into
the hook; `secret-scan.ts` accepts only flags and exits 2 (usage) on a bare
`origin`, so every hook armed from the template's install snippet refused every
real push before scanning anything. The scanner resolves the push range itself
(`@{upstream}` merge-base, then `origin/main`, then the whole tracked tree), so
the hook drops argv entirely. The install snippet, the runner's header comment
and the init-workspace bootstrap route no longer recipe the forwarding.
