# BRIEF.md — 1011-aot-runner-binary · reviewer brief

Restates the design+plan questions and their resolutions so a reviewer never re-derives them. Authoritative record: `decisions.md` (D1–D5), `sources.md` (INV/CLAIM rows).

| Asked | Resolution |
|---|---|
| Q1 — distribution model for the 8-target binaries | D1, human-owner: GitHub Release assets + SHA-256 sidecars (optionalDependency platform packages discarded). Carried by P5's release workflow. |
| Q2 — `runner resolve` fallback | D2, human-owner: keep the package-installer fallback, binary first in the candidate order (installed-binary-only discarded). Carried by P6's runner-set@1/runner-bin re-pin. |
| Q3 — hook-installers in compiled mode | D3, human-owner: `process.execPath` self-invocation (--asset embedding discarded). Carried by P2. |
| Q4 — trim declare-vs-prove | D4, human-owner: trust the trim analyzer; no explicit remove list (explicit remove discarded; AC2's receipt gate is the correction path). Carried by P4's compile config. |
| Q5 — bun ≥1.5.0 floor pin | D5, human-owner: release workflow pins bun 1.5.x; dev-install compile hook refuses below the floor with an install hint; engines stays `bun >=1.4` (engines bump discarded). Carried by P4 + P5. |

Objective-alignment: `charter state` read both slots `absent` (exit 1) — recorded as the skip's reason (INV-012), not re-asked.

Retirements (plan-time tasks with negative-capability pins): node gate legs, `portability-subset.json`, the 4 `test:node` scripts, the pi bun→node spawn resolution + `runtime.test.mjs`, `node:sqlite` branch + `runtimeName()`, argv-resolve main-detection (#1015). P3 and P2 carry the pins and sweep greps; before/after reference counts recorded in the phases' `## Log` lines.
