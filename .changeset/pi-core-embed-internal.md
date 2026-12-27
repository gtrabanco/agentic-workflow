---
"@gtrabanco/pi-agentic-workflow": minor
"@gtrabanco/pi-nan-agentic-workflow": minor
"@gtrabanco/pi-core": minor
---

pi-core becomes an internal package: every host package that needs it embeds it at build time via bun build, and it is no longer published. The pi package and the NaN companion stop depending on/peering at @gtrabanco/pi-core (the peer range that survived the unified train and resolved a stale stable core in the canary), and the release train now fails closed on any non-exact reference to a workspace package before a cut.
