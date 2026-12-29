# Obligations — 1152-site-runner-invocation-fixes

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| OB-1 | S1 | No page teaches the symbolic `runner <service>` as a shell command; the in-pi mapping keeps exactly one named mention | P3 | P3 | execute-phase | `rg -n "\brunner (setup-env\|elicitation\|unit-route\|unit-doc\|review-receipt\|gate-receipt\|version-parity-gate)" apps/site/src/content apps/site/src/components` finds only the install.md mention | the rg output in the unit doc's Log | verified |
| OB-2 | S1 | The gate refuses a future page that re-ships the symbolic form | P2 | P2 | execute-phase | `bun test tests/site-doctor.test.ts` exits 0 with the two runner-commands cases | the suite's pass line in the Log | verified |
| OB-3 | S3 | Seven committed Spanish pages serve real Spanish text with sidebar rows intact | P5 | P5 | execute-phase | the built /es/ headings spot-check; `bun scripts/site-doctor.mjs` site-coverage resolves | the spot-check lines in the Log | verified |
| OB-4 | S2 | No changed page ships a diagram whose rendered width forces label shrink below readability | P4 | P4 | execute-phase | viewBox width check on the four changed pages | the viewBox table in the Log | verified |
| OB-5 | S1 | The stable tree's release page teaches the canary-only service with the real refusal, not an invented form | P3 | P3 | execute-phase | the built /docs/guides/release/ carries the refusal quote | the build spot line in the Log | verified |
