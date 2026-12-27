# Planning obligations — 1124-qdiv0-preset-package

> One row per normative behaviour, compatibility invariant, affected use case,
> and required failure state. Shape owned by
> `skills/pre-execution-review/references/LEDGERS.md`. Before the unit ships,
> every row is `verified` (or an evidenced `n/a`).

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O-1 | issue #1124 § Acceptance criteria AC1 | both-registered distinct chain entries; `["nan:balanced","qdiv0:no-credits-continue-working"]` yields exactly those two postures | P1 | P1, P3 | pi-core seam + qdiv0 package | `bun test packages/pi-core/test/provider-presets.test.ts` exits 0 | test rows pinning the exact two-posture resolution | planned |
| O-2 | issue § AC2 | no bare nan profile name survives in the nan package's src/tests/README; docs + console carry the colon spelling | P2, P4 | P2, P4 | nan package | rg census over the package → only `nan:`-prefixed or non-profile matches | census output in the phase's evidence | verified |
| O-3 | issue § AC2 + schema fact E-2 | the new grammar accepts `provider:profile` and only that shape; `COMMAND_NAME` consumers (commands, model-route keys, user profile keys) stay strict | P1 | P1 | pi-core schema | `bun test packages/pi-core/test/config-schema-preset-profile.test.ts` exits 0 incl. refusal rows | accepted + refused fixtures in the suite | verified |
| O-4 | issue § AC3 | provider-prefixed selection resolves without double prefix; unknown selection falls back to the preset's default entry (legacy behavior pinned) | P1 | P1 | pi-core seam | same suite, fallback rows | test rows | verified |
| O-5 | issue § AC4 + non-negotiables | every shipped qdiv0 rung is a no-counter id or the measured flash class; tariff source + date in the catalog snapshot; balanced profile ≤2,000 cr/unit conservatively | P3 | P3 | qdiv0 package | catalog-parity test + ladder-rule tests | snapshot dates in the data + suite rows | planned |
| O-6 | #942 rules, verbatim | every chain ends no-counter; thinking declared never inherited; reviewer/planner family decorrelation (adapted: Qwen rows reject `minimal`/`max`) | P3 | P3 | qdiv0 package | ladder-rule test rows | suite rows per rule | planned |
| O-7 | issue § AC5 + #444 | decision donation: valid #444 entry, `auth_env_var` NAME only, consumer switches default `shadow`, activation requires the owner's credential | P3 | P3 | qdiv0 package + pi-core seam | donation test rows (registry reflects data only; nothing activates) | suite rows | planned |
| O-8 | provider neutrality (charter/negotiables) | `vendor-neutral.test.ts` green; no vendor name in pi-core/pi-agentic-workflow src | P5 | P5 | pi-core + host | `bun test packages/pi-core/test/vendor-neutral.test.ts` exits 0 | gate output in evidence | planned |
| O-9 | issue § AC6 | release-train job chained `needs: [pi-publish]`, test-gated, provenance publish, canary dist-tag promotion — mirroring nan-publish; workflow pinned by suite | P4 | P4 | repo workflows | `bun test tests/release-workflows.test.ts` exits 0 | suite rows | planned |
| O-10 | rendered-facts@1 | package-count prose rows match the 14-member tree; generated projection refreshed | P4 | P4 | rendered counts owner | rendered-facts sweep + `docs-generate --check` exits 0 | sweep output | planned |
| O-11 | IR6 + migration rule | superseded bare names deleted in the same change; `docs/workflow/MIGRATION.md` carries the user-facing rename note (shadow-profile keys) | P2, P4 | P2, P4 | nan package + docs | migration note present; rg census clean | note diff + census | verified |
| O-12 | fail-closed non-negotiable | with no qdiv0 credential, the preset contributes nothing but its data; registration of an unusable profile is refused loudly at load | P3 | P3 | qdiv0 package | registration-refusal + no-credential test rows | suite rows | planned |
