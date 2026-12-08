---
"@gtrabanco/agentic-workflow": minor
---

feat(859): the universal dispatch seam — extensions register runner subcommands through one composed registry

`src/runner/registry.mjs` composes the shipped `RUNNER_COMMANDS` table with consent-gated extension registrations behind one dispatch door: shipped names and handlers keep their exact order and identity, a registration appends after them, and a name collision (with the shipped table or with an earlier registration) is a typed `REGISTRY REFUSAL —` naming both owners, shipped first. The registration spec is `{ source, name, command, help }` — the help row rides the same call, so every rendered surface sees what dispatches. The bin's hand-written usage literal is superseded by the generated line (`composedHelpNames().join("|")` from `help.mjs`'s composed namespace), the same machine home the pi package's build-time leaf already projects; the crate README's usage row is the pinned authored copy, and the parity suite holds it equal to the bin's observed output token-for-token. Without registrations the composed answer is the shipped table in shipped order, so shipped-command receipts stay byte-identical.

---

**Leg 1 (Task P1)** — the seam itself: `src/runner/registry.mjs` (compose + `registerRunnerCommand` + typed refusals + `resolveRunnerRegistry`/`runRunnerCommand`), the shipped table moved verbatim to `src/runner/runner-commands.mjs`, `help.mjs`'s extension-row overlay with `registerHelpEntry`/`helpRow`/`composedHelpNames`, `cli.mjs` becoming the stable re-export facade, and the bin/README derivation above. Red-first suite `test/runner.registry.test.mjs` (committed alone at `80219c211`), parity suites re-pointed to the composed truth (assertions at least as strong: README parity is now held against observed output, not source text).

**Follow-up legs (P2–P6)** add the consent-gated extension registry (discovery, descriptors, contract versions), the crate's `exports` map, the demo extension with the deferred-tool factory composition, the contract ownership in the crate README, and the full-gate verification.
