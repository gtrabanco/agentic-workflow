---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
---

doc-provenance: internal — no user-facing outcome for a consumer of the workflow; the docs website's header chrome, installer pin and first-step copy are the site's own rendered surface, and the gate gains one named check that target projects do not run

fix(site): the header's controls get breathing room, real dropdowns and pinned installers — the four owner-reported site defects

The docs website's header chrome (unit
`docs/fix/local-site-header-install-fixes/SPEC.md`, owner-reported in session)
repairs: the right group's zero-gap spacing and the bell glyph's ring-paint
(Rapide ships `gap: 0`), plus the two selectors' native popup becoming a real
site-styled dropdown — a `popovertarget` button, a `role="listbox"` panel in
the site palette anchored under the trigger, the APG keyboard contract, and
the native `<select>` kept as the no-JS fallback (inert and hidden when the
Popover API runs). The Pi installer line stops floating: the wizard's island
and `rehype-launcher-pin` (one added installer token) pin every install
command to the version its docs tree documents, `site-doctor`'s new
`install-pin` check refuses a floating installer by file:line, and the
first-unit path names `/init-workspace` as the optional charter step on every
built tree (en + es).
