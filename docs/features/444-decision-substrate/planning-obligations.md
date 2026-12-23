# planning-obligations.md — 444 decision-substrate

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 (issue #444, "Config-optional") | Absent `decisions` section ⇒ zero behavior change | P4/P8 | P4 | crate | byte-identity suite green | E-row: suite command + exit 0 | planned |
| O2 | S7/owner req 8 | `decisions` present + all consumer flags off ⇒ still byte-identical | P4 | P4 | crate | byte-identity suite (off-flags case) green | E-row | planned |
| O3 | S6 | Gate/receipt/verdict producers never import/call `decide` | P4 | P4 | crate | discipline suite green (with injected-fault red run recorded) | E-row naming the red run | planned |
| O4 | S2 | `decide` emits typed result: verdict + probabilities + provenance (endpoint, model, template id, model version, latency, digest) | P3 | P3 | crate | producer-signalone.test.ts typed-result cases green | E-row | planned |
| O5 | S5/ND4 | Degradation matrix: unreachable, timeout, malformed, below-threshold — each lands on its documented fallback and is recorded (confidence cascade for criteria consumers before human question) | P3 | P3 | crate | producer-signalone.test.ts degradation cases green (one per cause + cascade + recording) | E-row | planned |
| O6 | S8 | Decision audit log: every decide call recorded as JSONL via #504 (timestamp, template id, model+version, state digest, question, probabilities, chosen option, confidence vs threshold, fallback) — no secrets | P3 | P3 | crate | producer-signalone.test.ts audit-schema cases green; secret-scan stays green | E-row | planned |
| O7 | S4/ND2/ND3 | Provider-neutral formula `{base_url, model, auth_env_var}`; serial queue ≤1 in flight; 429→~1s retry; timeout; ≤64 questions | P3 | P3 | crate | producer-signalone.test.ts client cases green | E-row | planned |
| O8 | S3/INV-016 | Templates are validated data (strict, unknown keys rejected; closed vocabularies, closed option sets, declared threshold + escalation target) | P3/P6 | P3/P6 | crate + schema | template-validation cases green; `runner decide explain triage-route` exits 0 | E-row | planned |
| O9 | owner req 7 | Per-consumer switches (`consumers.<name>`: on/off/shadow) with the control unit the consumer | P2 | P2 | schema + crate | config schema cases green; decide refuses an unenabled consumer (recorded signal) | E-row | planned |
| O10 | ND1/IR1 | Wire contract + section schema live only in the schema package; crate/package/skills cite, never restate | all | P1/P2 | schema | schema suite green; rg shows no duplicate constant in crate | E-row | planned |
| O11 | Stack-agnostic rule | Skills name no provider/model/vendor; consumption seams live in package/crate layers | all | P5/P6 | pi pkg + templates | rg over skills/ for provider ids → 0 hits | E-row | planned |
| O12 | ND7 | Decision traffic only during a workflow step's execution (the CLI is invoked by a consumer surface; no daemon/watcher) | P3 | P3 | crate | decide is a pull CLI (no listener); describe in README | E-row | planned |
| O13 | S9 pilot rules | Shadow compare records provenance, never prompts; enforcement stays off | P6 | P6 | crate | shadow harness cases green; no consumer skill modified | E-row | planned |
| O14 | IR13 | No secret-shaped value enters the tree; decision log carries no auth material | all | P3 | crate | secret-scan suite green | E-row | planned |
| O15 | Roadmap/docs currency rule | Docs ship with the unit; roadmap row advances; generated projection re-emitted | P7/P9 | P7/P9 | lane | `runner docs-generate --check` exits 0; roadmap-settle exits 0 at close | E-row | planned |
