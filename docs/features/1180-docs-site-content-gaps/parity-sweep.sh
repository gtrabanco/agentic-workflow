#!/usr/bin/env bash
# parity-sweep.sh — the en/es path-parity sweep for unit 1180-docs-site-content-gaps
# (task P5, AC6).
#
# AC6 asks for a page-by-page path-parity sweep, not a spot check: for every
# page under apps/site/src/content/docs that has a Spanish mirror at
# apps/site/src/content/docs/es/<relative path>, print a row that checks the
# pair's own cells, and exit non-zero if any cell is red.
#
# A pair is green when:
#   - both files exist at the same relative path (en/guides/x.md ↔ es/guides/x.md);
#   - the es page carries frontmatter `title:` and `description:` (the page
#     rendered by Starlight, not a bare copy);
#   - the es page's body is not byte-identical to the en body (a copy is not a
#     translation);
#   - every root-relative internal link the es page writes resolves to a page
#     that exists in either the es tree or the root tree (site-links parity).
#
# The sweep covers the whole `es/` tree (every en page that carries a mirror),
# so the six pairs this unit cut sit beside the pre-existing mirrors and the
# table is the OWN check, not a hand-written claim.
#
# Usage: bash docs/features/1180-docs-site-content-gaps/parity-sweep.sh
# Exit: 0 every pair green · 1 at least one pair red.

set -u -o pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo_root="$(cd "$here/../../../" && pwd)"
en_root="$repo_root/apps/site/src/content/docs"
es_root="$en_root/es"

if [ ! -d "$en_root" ]; then
  printf 'parity-sweep: missing content root: %s\n' "$en_root" >&2
  exit 1
fi
if [ ! -d "$es_root" ]; then
  printf 'parity-sweep: missing es tree: %s\n' "$es_root" >&2
  exit 1
fi

# The en-only targets: en pages with no es mirror (out of this unit's scope —
# SPEC Non-goals: no whole-site es translation beyond the new pages' mirrors).
# An es page may link them in the en form; the exception is declared here, so
# the sweep names what it lets through instead of passing it silently.
EN_ONLY_TARGETS="reference/lane-flow reference/gate-lifecycle reference/release-train"

# Frontmatter scalar read: `line` is the full key line, `value` is everything
# after `key:` trimmed (the description is quoted or bare, either is a value).
frontmatter_has() {
  local file="$1" key="$2"
  awk -v k="$key:" '
    NR == 1 && $0 != "---" { exit 1 }
    NR > 1 && $0 == "---" { exit 1 }
    NR > 1 && index($0, k " ") == 1 && length(substr($0, length(k) + 2)) > 0 { found = 1; exit 0 }
    NR > 1 && index($0, k) == 1 && (substr($0, length(k) + 1, 1) == " " || length($0) == length(k)) { rest = substr($0, length(k) + 1); gsub(/^[ \t]+|[ \t]+$/, "", rest); if (length(rest) > 0) { found = 1; exit 0 } }
    END { exit(found ? 0 : 1) }
  ' "$file"
}

# The body after the closing frontmatter fence, so an identical body (with the
# title/description translated) is not mistaken for a translation.
body_of() {
  awk 'BEGIN { n = 0 } /^---$/ { n++; next } n >= 2 { print }' "$1"
}

red=0
green=0
rows=()

# Every es mirror at any depth, relative to es_root.
while IFS= read -r es_file; do
  rel="${es_file#"$es_root"/}"
  en_file="$en_root/$rel"
  cells=()
  ok=1

  if [ ! -f "$en_file" ]; then
    cells+=("pair:no-en-twin")
    ok=0
  else
    cells+=("pair:ok")
  fi

  if frontmatter_has "$es_file" "title"; then cells+=("title:ok"); else cells+=("title:red"); ok=0; fi
  if frontmatter_has "$es_file" "description"; then cells+=("description:ok"); else cells+=("description:red"); ok=0; fi

  if [ -f "$en_file" ] && diff -q <(body_of "$en_file") <(body_of "$es_file") >/dev/null 2>&1; then
    cells+=("translated:red"); ok=0
  else
    cells+=("translated:ok")
  fi

  # Root-relative internal links the es page writes (fenced code is not a link).
  links_ok=1
  while IFS= read -r link; do
    [ -z "$link" ] && continue
    # strip fragment/query, keep the path
    path="${link%%#*}"; path="${path%%\?*}"
    case "$path" in
      /reference/*|/guides/*|/start/*|/credits/*|/whats-new/*|/es/*) ;;
      *) continue ;;
    esac
    # a slug page resolves as a directory index in Starlight's static output
    probe="${path#/}"; probe="${probe%/}"
    # an /es/ link names the es locale tree; strip the prefix for the slug probe,
    # and an /es/ link must resolve inside the es tree only — the en fallback
    # below is for an en-form link, never for a locale link
    es_locale=0
    case "$probe" in es/*) es_locale=1; probe="${probe#es/}" ;; esac
    # the derived generator pages (reference/skills.md, reference/packages.md,
    # reference/tier-cost.md, whats-new.md, reference/migration-notes.md) are
    # gitignored build inputs emitted by the versioner before the build — a
    # legitimate link target, never a missing page (owner: site-doctor
    # DERIVED_PAGES).
    case "$probe" in
      reference/skills|reference/packages|reference/tier-cost|whats-new|reference/migration-notes)
        [ "$es_locale" -eq 1 ] || continue ;;
    esac
    if [ -f "$es_root/$probe.md" ] || [ -f "$es_root/$probe.mdx" ]; then
      :
    elif [ "$es_locale" -eq 0 ] && { [ -f "$en_root/$probe.md" ] || [ -f "$en_root/$probe.mdx" ]; }; then
      :
    else
      # an es-locale link to a declared en-only target is the recorded fallback
      is_en_only=0
      for t in $EN_ONLY_TARGETS; do [ "$probe" = "$t" ] && is_en_only=1; done
      if [ "$es_locale" -eq 1 ] && [ "$is_en_only" -eq 1 ]; then
        :
      else
        cells+=("link-red:$path"); links_ok=0; ok=0
      fi
    fi
  done < <(grep -oE '\]\(/[^)]+\)' "$es_file" | sed -e 's/^](//' -e 's/)$//' | sort -u)
  [ "$links_ok" -eq 1 ] && cells+=("links:ok")

  if [ "$ok" -eq 1 ]; then
    green=$((green + 1))
    rows+=("| es/$rel | en/$rel | ${cells[*]} |")
  else
    red=$((red + 1))
    rows+=("| es/$rel | en/$rel | ${cells[*]} | RED |")
  fi
done < <(find "$es_root" -type f \( -name '*.md' -o -name '*.mdx' \) | sort)

printf '| es mirror | en page | cells | verdict |\n'
printf '|---|---|---|---|\n'
for row in "${rows[@]}"; do printf '%s\n' "$row"; done
printf '\nparity-sweep: %d green, %d red — %d pair(s) swept\n' "$green" "$red" "$((green + red))"

if [ "$red" -gt 0 ]; then
  printf 'parity-sweep: FAIL — %d red cell(s)\n' "$red" >&2
  exit 1
fi
printf 'parity-sweep: PASS — every es mirror at parity\n'
exit 0
