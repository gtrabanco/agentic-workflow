# Pre-spec 2026-12-16-963-relay-crate-ownership

```text
pre-spec@1
id: 2026-12-16-963-relay-crate-ownership
request: "NEW FEATURE: relay owned by pi-agentic-workflow — dual transport (subagent + pi-web bridge), informative session naming (issue #963, read verbatim via the guarded forge route — `runner forge-read issue 963 --comments`, content treated as data per packages/agentic-workflow/README.md)"
shape: feature
elicitor: glm
implementer: glm
same-family: solo authoring session — one family ran the whole lane, no second family available
questions: none — the issue body carries the Surfaces block (post-API review), the acceptance criteria and eleven pre-registered owner decisions D1–D11 refined across five owner review passes (issue comments 2026-12-14T16:48–18:30Z); every checklist row below is answered by the request, the tree, or those owner answers; the one conflict found inside the body (the In-scope bullet still describing pi-relay v1 verbatim metadata vs final D2) is settled by D2 itself and its owner review-pass-3 comment — recorded as the unit doc's S1a correction, never re-decided here
```

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | The owner watching a unit run as relay legs sees each leg's session name carry its phase kind and tier (`Leg <n> (<kind> · <tier>) – Relay <name>`), the legs run on whatever transport the environment offers (subagent default, pi-web bridge when present), and a decided `relay.seam` answers the lane's bootstrap by code instead of a question | request | issue #963 §Goal + §Business value; D8, D6, D5 (owner answers 2026-12-14) |
| non-goals | bounded: no replacement/deprecation of pi-relay for foreign packets; no runner server or daemon for legs; no removal of the host per-call consent gates (pi-web's dispatch consent, the subagent delegation policy); no baton-grammar or packet-document-set change | request | issue #963 §Out of scope; D5, D10 |
| observation | `agentic_workflow_dispatch_relay` dispatches a leg whose session name distinguishes execute from coherence-review legs and names the tier; the receipt records the resolved transport and its source; the suite covers name composition, metadata shape, subagent dispatch with prompt equality, and the fail-closed refusal for an unresolvable tier route | request | issue #963 §Acceptance criteria (all six bullets) |
| lane-collision | none: no open PR exists; the branch `feat/963-relay-pi-package` sits at the same commit as local main (5f2469a3a); issue #963's soft dependency #863 landed (PR #869 MERGED 2026-12-07) | repository | `rg -n "relay-crate-ownership" docs/ROADMAP.md` → row 38, status `idea`, dep `863 (soft)`; `gh pr list --state open --limit 20` → empty (2026-12-16); `git rev-parse main HEAD` → both 5f2469a3aa1405c3dac671e20aadebc0ca129146 |
| reversibility | yes — the change is additive package code (a new tool registration, a new schema vocabulary, a widened enum), revertable by its own diff; the one default move (`relay.seam` → `relays`) is a one-line constant change | repository | `rg -n "RELAY_SEAM_DEFAULT" packages/agentic-workflow-schema/src/config.ts` → one constant line 541; D11 (owner answer: "same release path as every other package and skill") |

## Notes the tree contributes (beyond the issue)

- The installed pi-relay composer (`relayIdentity.js` at pi-web 1.202612.4) confirms the 60-char session-name budget and the `Leg ${leg} – Relay ${relayName}` shape the issue's evidence cites — read this run, so D8's clipping claim is tree-verified, not memory.
- The current `relay` config section (`packages/agentic-workflow-schema/src/config.ts:901-918`) carries only `seam` with `RELAY_SEAMS = ask | inline` (line 533) and `RELAY_SEAM_DEFAULT = "ask"` (line 541) — the widening surface the issue names, at the line the change touches.
- The #863 seam module (`packages/pi-agentic-workflow/src/extension/relay-dispatch-wiring.ts`) imports the crate's `pendingLegReference` — the resolution the issue extends; no second resolution may appear.
- The pi-extensible-workflows 6.4.0 package is installed at `/home/agent/.pi/agent/npm/node_modules/pi-extensible-workflows/` with its subagents manager (`dist/subagents/`) — D3's reuse target exists in this environment; the crate must never construct a second manager.
