# Planning obligations — 1045-typescript-crate-conversion

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 (owner comment 7829402373) | zero first-party JS remains in the six surfaces | P1–P16 | the census re-run per phase | executor | frontier census → 0 | Evidence row per phase census | planned |
| O2 | S2 | strict: true everywhere converted; no `any` w/o decision row | P3–P16 | tsconfig + conversion edits | executor | `bun check` per package exits 0 | typecheck gate output | planned |
| O3 | S3/D2 | the tsc gate replaces "no build step"; claims rewritten exactly where named | P3 | gate wiring + claim rewrites | executor | local-gate typecheck covers the crate; rg receipts | gate output + rg counts | planned |
| O4 | S8 | behaviour held: receipts, exit codes, envelopes unchanged | all | per-phase suite runs | executor | suites green both runtimes | E-lines per phase | planned |
| O5 | S8/INV-010 | consumer imports keep resolving through every phase | P8, P9, P13 | exports re-point rides the moving commit | executor | pi pkg + action suites green | suite outputs | planned |
| O6 | S4 (D2) | the binary's compile path becomes real AOT (or the recorded measured fallback) | P17 | compile argv + support probe | executor | build:compile exit 0 + probe record | build output + probe row | planned |
| O7 | S4/S5 (D5) | benchmark methodology = 1011's interleaved user-CPU harness, committed and reproducible | P2, P18, P20 | bench-aot harness + runs | executor | committed suite + three runs' tables | bench table rows | planned |
| O8 | S5 | benchmark published (docs/research doc) + announced in PR + CHANGELOG headline numbers | P18–P21 | doc + changelog entry | executor | roadmap-settle exit 0; CHANGELOG carries numbers | doc path + CHANGELOG diff | planned |
| O9 | S6 (IR3) | no test deleted as a conversion side effect; deletions only through Deletion authority with cited ground | P10–P16, P20 | audit table + deletion route | executor | audit table committed; zero silent deletions | audit doc rows | planned |
| O10 | S7 | classifier routes never authorizes; clef-2 designated; ≤4 concurrent; fail-closed keep | P20 | classifier pass | executor | classifier table with keep defaults recorded | audit doc classifier column | planned |
| O11 | S1/D1 | single roadmap row for 1045 | P1, P21 | duplicate removed then settle | executor | docs-generate --check exit 0 | gate output | planned |
| O12 | D7 | red-first pairing grammar = .ts↔.test.ts after P11, never broken mid-unit | P11 | grammar update | executor | red-first + structural suites green | suite outputs | planned |
