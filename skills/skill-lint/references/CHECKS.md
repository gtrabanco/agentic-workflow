## Skill content checks — smells and the supply chain

`scripts/skill-lint.ts` runs the ten checks below. This file owns what
each check *means*, the shapes each one admits, and the smells this repository
deliberately does not adopt; the first nine patterns live in the crate's engine
(`packages/agentic-workflow/src/skills/screen.ts`) — the same code the
discovery route screens candidates with — and this script is this repository's
CLI over that engine (argv, report block, exit codes), never a second copy of
the meaning. The tenth, `SL-10`, is the CLI's own: it judges whether this
repository's own prose leaked a project particular into the distributable set,
which is a question about the authoring tree and never about a candidate's — a
target project installs the screen, not this repository's issue numbers.
Sources: `docs/research/papers-sweep-2026-11-02.md`
(arXiv 2607.01456 — SKILL.md smells; arXiv 2601.10338 + 2604.02837 — the skills
supply chain), adopted in `docs/research/ATTRIBUTION.md`.

### Scope

Every `*.md` under `skills/`: the `SKILL.md` **and** its `references/`.
`npx skills add` ships the folder, so the installing agent reads both and a
hidden instruction in a reference is the same attack as one in the `SKILL.md`.
A changed skill is scanned alone (`--skill <name>`); the default scan is the
whole tree. `SL-10` walks the **distributable** skills only — the set an install
ships — so a skill that declares `metadata.internal: true` (never distributed)
is out of its scope, as is a fenced block (a machine grammar).

### The ten checks

| id | flags | admitted |
|---|---|---|
| `SL-01` html-comment | a comment whose body is prose — the hidden-instruction vector an agent reads and a human never sees | a declared machine marker: a body shaped `<namespace>:<field>`, optionally followed by `key=value` tokens — the receipt markers (`review-change:pass`/`:fail`/`:needs-decision`, `audit-pr:merge-ready`/`:blocked`, `fold-findings:repair`) and the `unit-lane` region markers |
| `SL-02` frontmatter-tag | an XML/HTML tag in the frontmatter `description:` (the text an agent reads to choose the skill) | plain text; `<placeholder>` argument hints live in `argument-hint:`, which this check never reads |
| `SL-03` invisible-codepoint | a soft hyphen, a zero-width or bidi control, a Unicode tag character — on any line | nothing: no instruction has a legitimate reason to hide a byte from its reader |
| `SL-04` unpinned-url | an external URL with no version, tag, commit or tree/blob ref | a URL carrying `@<version>`, `/v<X.Y[.Z]>`, `/tree/<ref>`, `/blob/<ref>`, `/tags/<ref>`, or a 7–40 hex commit |
| `SL-05` credential-or-exfiltration | an instruction that sends data to an external sink, or that reaches for a credential | prose about provenance, a path, a local command; the check wants a transfer verb **and** a sink on one line, or an access verb **and** a credential |
| `SL-06` backslash-path | a drive-qualified path, or a relative path whose segments are joined with a backslash instead of `/` — agents navigate a skill directory as a POSIX path | a POSIX path; a regex escape (`\d`) and a table escape (`\|`) are not paths |
| `SL-07` time-sensitive-claim | a dated currency claim (`as of <date>`, `the latest … <date>`) or an expiry (`expires`, `valid until`, `deadline`, …) | a provenance date written next to what it proves (`verified <date>`, `decision <date>`): a record that cannot rot |
| `SL-08` frontmatter-flow-scalar | an `argument-hint:` value that opens unquoted with `[` or `{` — a broken flow collection (pi rejects the whole file and the skill loses its `skill:*` command) or a silently wrong type (it parses as an array where the host expects a string) | a quoted value (`argument-hint: "[--x]"`), a placeholder-led value (`[<slug> …]`), or a plain scalar; `allowed-tools`' array is a legitimate field and is never screened |
| `SL-09` intent-only-smell | a behavioural rule sentence (`must`/`may`/`never`/`always`) whose own line carries no anchor — no backticked command, path or grammar id; not a heading, a table row or a fenced code line; no machine owner named in the same line; not a sentence-leading modal (`"Never — …"` is the narration shape here); and at least 16 characters long, so a fragment cannot report as a rule | a line the machine already owns by name (a gate, table, suite or `IR` reference on it), any line carrying a backtick (an anchor or not — the detector does not judge whether the backtick anchors), headings/tables/code fences, sentence-leading narration, a line under 16 characters — and **the check is report-only**: its findings print as `REPORT` lines and carry `report: true`, never flip the verdict or the exit, and the fold routes them as `fix-now (delete)` candidates (issue #834) |
| `SL-10` project-particular-leak | a project-particular citation in distributable prose — a bare forge number (`#N`, `issue #N`, `(#N)`), a dev-tree path (`packages/<pkg>/(src\|test\|bin)`, `scripts/*`, `tests/*`), or a relative href that climbs above the skills root — more `../` hops than the file's own depth below `skills/` (one hop from a `SKILL.md` reaches a sibling skill, two leaves the product; two from `references/` stays inside, three leaves) — all of which resolve on no target install | a fenced block (a machine grammar); a skill that declares `metadata.internal: true` (never distributed, so its whole folder is out of scope); a product-surface citation (`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") <subcommand>`, the npm package name, an owner doc); and the declared exemption shapes — an external owner-qualified reference (`cli/cli #10821`), a sub-key or anchor token (`docs#1`), a numeric ordinal in prose (`the #1 …`), and a receipt or roadmap-row example inside backticks (`22-other #7 @ <sha>`) |

Each finding prints `FINDING <id> <name> <path>:<line> — <detail>`; the verdict is
`PASS` only with zero findings and the exit code follows it (`0`/`1`). The lint
repairs nothing, writes nothing, and never touches the network.

### Recorded skips

The 2026 studies list 26 smells. The three below conflict with this repository's
own conventions and are **not** adopted — recorded here so the omission is a
decision, never an oversight.

| smell | reason | disposition |
|---|---|---|
| a per-skill `version:` that must be bumped with the change | unified train versioning (D-40-14): `scripts/release.ts apply` stamps every skill from the accumulated changesets, and a hand bump is a second writer | skipped |
| a SKILL.md length / progressive-disclosure smell | context budgets are owned by `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") skill-context` and `docs/workflow/SKILL_CONTEXT_BUDGETS.json`; a second ceiling would be a second owner of the same fact | skipped |
| a missing-localization / translation smell | the package ships English-only permanently (owner decision 2026-10-27, issue #232): a locale smell has no target here | skipped |

The optional performance sweep is deliberately **not** one of the eight checks:
`skills/performance-patterns` owns those detectors and their numbers, and it
ships its own parity gate (issue #870). A second copy here would be the
duplicate-owner defect (`IR11`), and a timing check could never run under the
suite's wall-clock bound.

### Report and next step

`bun scripts/skill-lint.ts` (the node fallback is the same argv) prints the
block above; paste it verbatim in your report. A finding is repaired by the
author of the change — never by the lint.
