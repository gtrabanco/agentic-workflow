---
"@gtrabanco/pi-agentic-workflow": patch
---

fix(routing): explicit routes beat a profile demotion; demotion governance (issue #1032)

A flow profile demotion dropped every candidate before the demoted profile,
including an explicit user per-command route such as
`commands["log-session"].model`: the command silently ran on the fallback
profile instead of probing the route the user declared. Explicit per-command
routes are now always probed and win over the demotion; only inherited
profile-default and preset-contributed routes are reordered, and a failed
explicit route falls back without thrashing the profile switch.

The recorded demotion is now visible in the settings console merged view (profile
and expiry), clearable from its menu, and `profileFallback.persist: false` keeps
it in memory for the session only instead of writing the global state file.

Closes #1032
