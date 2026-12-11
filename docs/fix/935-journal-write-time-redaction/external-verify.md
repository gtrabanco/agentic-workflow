# External verify — fix/935-journal-write-time-redaction

```
EXTERNAL VERIFY — base: 86cdfeac664c48e824509187715c96650c0ea9e0 · head: a33f740e83129db5f2bf310daa34214daea8f46d
Blockers: 0
Advisories: 2 —
  1. packages/agentic-workflow/src/credential-shapes/index.mjs:98 (ASSIGNMENT, quoted branch) — a quoted payload that
     itself contains `;` (e.g. secret: "aa;bb") keeps the `;` (payload stops at punctuation only on the bare branch);
     the exact grammar the shipped scanner carries (template/.agentic-workflow/hooks/secret-scan.mjs:156, same
     character class, 12-char floor), so the two transposed surfaces agree byte-for-byte — scanner-identical, not a
     divergence. Reproduced with a quoted JSON api_key (composed at runtime: the same 15-char letter+digit run the
     suite's composer builds) → redacted; "x; y secret=z; w" → the second counted.
  2. The bare `key` name redacts only when the payload clears the scanner's 8-character + entropy floor
     (BARE_KEY_ASSIGNMENT), narrower than S4's verbatim `(?i)…|key` half; the module header and AC5's rationale declare
     this trade (protect prose readability; a bare `key=value` is ordinary prose), so it is a documented narrowing,
     silently dropping nothing.
Known: 0 — (the over-redaction of English "the secret: …" phrasing is declared in the module header and exercised by
  the suite's benign controls; standing by design, not a defect this change introduced, so it is not recounted here).
Sibling sweep: clean — no surviving page asserts the old "no filter / write-time redaction absent" truth; the only
  "no filter"/"no redaction" strings are the unit SPEC's own verbatim issue text (S2 / Log L1) and the new module
  narrating the fix; both carriers, the skill, and both README grammar rows state the new policy.
Completeness: S1–S8 all resolved (P1–P5, each with its (Implements:) link and a validator re-run green here);
  Obligations O1–O11 all `verified` — validators re-run at this head: journal.redact.test.mjs 32/0, the three
  journal regression suites 120/0, README `^redaction \|` = 2, log-session redact lines = 1, carriers 3/3,
  secret-scan gate id 1 line, scanner diff empty, changeset lint ok, unit-doc validate ok, phase-lint PASS,
  journal aggregate --check ok.
Spot check: bun test packages/agentic-workflow/test/journal.redact.test.mjs → 32 pass / 0 fail, matching E9's
  reported 32/0 → match.
Verdict: VERIFIED
```

## Base-vs-head reproducer evidence

Run in `mktemp -d` (cloned scratch, network unused, removed after; the live tree was
never mutated — no commit, no push, no branch, no forge call):

- **Base `origin/main`:** `journal write --kind narrative --summary '… ADMIN_PASSWORD=<the issue's composed
  reproducer value> …'`
  → exit 0, fragment bytes carry the literal value (1 occurrence), receipt has no `redactions` row.
- **Head `a33f740e`:** the same write → exit 0, fragment bytes carry
  `ADMIN_PASSWORD=[redacted]` (0 occurrences), receipt names
  `"redactions":[{"kind":"credential-assignment","count":1}]`.
- The change-caused class (S1/S4/S6) is closed; no adjacent behaviour the reproducer touched
  regressed (branch `detached` head, credential-free write byte-identical suite case green).

## Derived probes (S4's own wording, not the shipped corpus)

Case-insensitive `PassWoRd=qW12erTy`, bare `key:Kd83jR2mX0pQz7`, quoted JSON
`"api_key": "…"`, identifier-tail `PROD_CLIENT_SECRET=…`, multi-line `PASSWD=hunter2`,
`export db_passwd="…"`, empty `DB_PASSWORD=`, non-credential `FOO=bar`, interpolation
`SECRET=${{ … }}`, benign `key=value` — all matched the declared contract (one-shape,
key-name kept, `[redacted]`).

Date: 2026-12-11 — read-only verification run; no corrections applied (none needed).

---

## Disposition (2026-12-11, correction batch applied)

Both advisories were repaired in the CLI's redaction owner on this branch
(red-first: `58e5e10a3` red → `eb7d92fb9` green; E12 in the unit SPEC):

- **AV1 (payload through `;`)** — fixed: the assignment grammar's payload run
  no longer stops at `;`, so `password=z;w` lands `password=[redacted]` whole.
  Declared divergence from the scanner (a journal quotes a command; the
  scanner judges a repo line).
- **AV2 (bare `key` floor)** — fixed: the bare `key` name follows the writer's
  3-character floor with a letter+digit guard instead of the scanner's
  8-char + entropy bar, so `key=abc123` is redacted while `key=value`,
  placeholders, interpolations and quoted prose stay byte-identical.
  Declared divergence, declared in the module header, the README's `redaction`
  rows and both carrier documents.

Validators at `eb7d92fb9`: `journal.redact.test.mjs` 37/0 (5 new AV tests),
the five journal regression suites 158/0, the crate suite 104 PASS,
`local-gate --skip-network --jobs 2` PASS (18 steps, 518s).
