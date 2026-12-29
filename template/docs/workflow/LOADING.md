# Loading ladder — what a session reads, and in what order

The documentation tree is not flat: a session reads its guide on every turn, a
reference only when its step runs, and an audit almost never. This page owns that
ordering, the balance rule behind it, the stable-first/volatile-last order a
prefix cache punishes when ignored, and the host byte ceiling every always-loaded
guide is measured against.

## The ladder

```text
loading-ladder@1
# tier order is the reading order: a session descends only as far as its task needs
tier | what loads | when | members
0-always | the guide: identity, precedence, the laws, the working rules, the documentation map | every turn of every session, before any action | AGENTS.md, the host guide's scaffold twin (template/AGENTS.md) for a target project
1-on-demand | the one owner a task names, plus the reference its step cites | once per task, when the step runs | docs/workflow/*.md, skills/*/references/*.md, the unit doc and its ledgers
2-rarely | the corpus a sweep or an audit reads, and history | on a measured trigger: a product audit, a forensic read, a resumed session | the project's audit, research, design and passive trees, docs/features/*, docs/fix/*, docs/LOGS.md
```

Tier membership is not an accident of where a file lives: a doc is tier 0 only if
**every** session needs it before acting, tier 1 if the task's owner *names* it,
and tier 2 if only a trigger reaches it. The guide's documentation map is the
tier-1 index: a doc that appears nowhere in it is a tier-2 candidate by
construction.

## The balance rule

Always-loaded content is the **minimum** every session needs to act correctly:
identity, precedence, the inviolable laws, the working rules, and the map that
points at everything else. Nothing else earns tier 0 — the test is measured
read-frequency, never a feeling that a rule "should" be loaded. A rule that a
session must obey on *every* turn belongs in the guide (`AGENTS.md`); everything
else earns its place by being read when its task runs.

## Per-file ordering: stable first, volatile last

A prompt cache keeps a **prefix**. When any byte of a file changes, everything
after that byte is re-read; everything before it is not. Within any file a session
loads whole, order the regions by how often they change: identity and laws first,
prose that moves with a unit's findings next, volatile machine blocks last.

## Host byte ceilings

A truncating host cuts the whole `AGENTS.md` chain (global + per-folder files
summed) at a fixed byte count, silently. The measured fact is recorded below with
its provenance; the runner's `guide-bytes` command enforces the same ceiling.

```text
host-byte-ceilings@1
# owner: packages/agentic-workflow/src/guide-bytes/index.ts (HOST_BYTE_CEILINGS)
host | version | measured | ceiling_bytes | behavior | provenance
codex | 0.167.0 | 2026-11-08 | 32768 | silent truncation of the whole AGENTS.md chain (global + per-folder summed) | devexpert.io context-engineering experiment (2026-11), measured line-by-line; upstream warning merged 2026-11-04 fixes the notice, not the cut; arXiv 2602.11988
```

### Keep an always-loaded guide under the ceiling

- Run `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") guide-bytes --root <dir> [--guide <path>]... [--json]` after any
  guide edit; the command prints one row per measured guide and exits 1 when a
  guide is `over` and 2 when one is missing or unreadable.
- A guide that fits whole-file is measured whole-file. A guide whose
  transfer-relevant core fits but whose on-disk tail does not declares
  `<!-- host-byte-split: … -->` once: the bytes ahead of the marker are the
  transfer prefix the guard measures, and everything after it is read on demand
  by path (a truncating host keeps only the prefix).
- A guide that overflows its ceiling moves sections to referenced docs under
  `docs/` linked with when-to-read lines instead of growing. The scaffold's own
  guide is a map: `template/AGENTS.md` points at
  `docs/workflow/WORKFLOW_CONVENTIONS.md` and this page.
