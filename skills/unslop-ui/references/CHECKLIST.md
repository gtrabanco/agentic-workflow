# The unslop checklist — Hierarchy, Alignment, Behavior

<!-- Vendored copy — provenance manifest (the AGENTS.md vendoring rule):
     source URL:  https://github.com/una/unslop-ui
     author:      Una Kravets (@una), whose skill builds on gokhan's video series
     copied from: skills/unslop-ui/SKILL.md @ upstream HEAD (same upstream commit as the SKILL.md half)
     version:     body copied verbatim 2026-12-30 (no upstream release tags exist)
     license:     MIT — LICENSE at the source repository root
     Sections 3-5, the quick-searches and the report format, verbatim; the
     split exists only to fit the skill-context budget manifest. -->

## 3. Hierarchy

## 3. Hierarchy

| # | The tell | Do this | Leave it when |
| --- | --- | --- | --- |
| 25 | Several filled buttons competing in one view | One filled button for the main action. The rest quiet | - |
| 26 | A status badge on every row | Badge only the exceptions. Normal needs no label | People scan for that status all day |
| 27 | A new font size for every element | Three or four sizes. Use weight and color for the rest | Inputs on phones stay at 16px or more, or iOS zooms in |
| 28 | Stats, filters and metadata nobody asked for | Second pass: delete until the main content comes first | The filter is how people find things |
| 29 | One setting is a switch, the next a checkbox, the next a menu | One component for one kind of job | The choices really differ |
| 30 | Placement that ignores how good apps do it, like a total far from the pay button | Look at three real apps that do this job, then follow what they share | - |
| 31 | A page of evenly sized text, with nothing to look at first | One strong anchor made from real content: a photo, a map, a chart, the number people came for | Lists, settings and forms, where people scan for one row |
| 32 | A "Quick actions" box far from the things it changes | Put each control on the row it changes | It acts on the whole page, or on several chosen items |
| 33 | A long list of famous brands by name, each with its own Connect button | A grid of their official logos, where each logo is the button. Keep the name for screen readers and on hover | The logo isn't widely known. Then show the name too |

## 4. Alignment

| # | The tell | Do this | Leave it when |
| --- | --- | --- | --- |
| 34 | Left edges, field widths and buttons that are 1 to 8px apart | One left edge and one right edge per column. Zero difference, measured | - |
| 35 | Content that gets wider or narrower from page to page | The same width and side margins on every page and tab | - |
| 36 | Gaps that vary for no reason | Pick a short scale (4, 8, 12, 16, 24, 32). Same relationship, same gap | - |
| 37 | Screens that look like different apps: one title centered and the next not, other button shapes, other row heights | Same title size and place, same rows, same button shape and place, same use of capitals | - |
| 38 | Numbers in a column that start at the left, so the decimal points wander | Align right, same number of decimals, `font-variant-numeric: tabular-nums` | The number is a name, like a phone or order number |
| 39 | A rounded card holding pictures and buttons with unrelated corners | Inner radius = outer radius minus the gap between them, the same for everything at that level | The gap is wider than the outer radius. Then use one small radius |
| 40 | Facts strung on one line with dots, bars or slashes | Give each fact its own column or line. Put the one people compare, like the price, at the right edge | Breadcrumbs, dates and fractions |
| 41 | Text wrapped into a narrow strip because a wide control sits beside it | Give the text the width. Use a smaller control, such as a menu, or move it below | - |
| 42 | The same gap everywhere, so a label is as close to the field above as to its own | Three distances: small inside a pair, medium between items, large between groups, such as 8, 16 and 32 | - |

Watch for the usual causes: an empty wrapper that still takes part in a flex or grid `gap`, a `min-height` kept for something hidden, paddings from two parents adding up, and optical extras such as a 2px inset on text under a picture.

## 5. Behavior

| # | The tell | Do this | Leave it when |
| --- | --- | --- | --- |
| 43 | Only a small "View" link or the picture is clickable | The whole row or card opens it, with other controls inside still working on their own | - |
| 44 | Rows that give no sign they can be clicked | A quiet fill under the pointer, across the full row. Only for devices that hover | - |
| 45 | A dialog that opens another dialog | Do the step in place, inside the first one. For risky actions use undo or hold, not "Are you sure?" | - |
| 46 | Things that move when a picture, button or message arrives | Reserve the final size when it is sure to come. When it may never come, take no space at all | - |
| 47 | A spinner, then blocks, then bars, then content. Or "Nothing here" shown before loading ends | One placeholder in the shape of the real content, then the content. Show the empty state only after loading | - |
| 48 | A "Success!" message for something people just saw happen | Nothing. The switch that moved is the message | The result is out of sight, can be undone, or failed |
| 49 | Every section fading or sliding in on scroll | Show it at once | The motion answers something the person did |
| 50 | Filters, search and tabs that are lost on reload and can't be shared | Keep them in the address, read them back on load, and make Back work | There is no address, as in a native app: remember the last view instead. Never put private text in an address |

Also in the videos' spirit: a scrollbar should be thin, quiet and never push content sideways (`scrollbar-width: thin`, `scrollbar-gutter: stable`).

## Quick searches

Starting points, not proof. Check each hit on the screen.

| Looking for | Search for |
| --- | --- |
| Stripes | `border-left:`, `border-inline-start`, `border-l-` |
| Gradients and glows | `linear-gradient`, `radial-gradient`, `bg-gradient`, `background-clip: text`, `blur-3xl` |
| Grid backgrounds | `background-size` next to a gradient with `1px, transparent 1px` |
| Beige and default looks | `#F4F1EA`, `#FAF7F2`, `#D97757`, a serif on headings only, `Inter`, `lucide` |
| Too many sizes | every distinct `font-size`, then count them |
| Unrelated corners | every distinct `border-radius`, `rounded-`, then compare parent and child |
| Capitals | `text-transform: uppercase`, `letter-spacing: .1em`, `tracking-wide` |
| Characters as icons | `✓ ✕ × ★ → ✨ •` inside markup or strings |
| Separators | `·`, `•` or a spaced `\|` or `/` in strings, `.join(' · ')` |
| False steps | `01`, `02`, `padStart(2` near an index |
| Vague buttons | `>Submit<`, `>OK<`, `>Confirm<`, `'Submit'` |
| Vague errors | `Something went wrong`, `Oops`, `try again later` |
| Greetings | `Good morning`, `Welcome back` |
| Needless messages | `toast.success(`, `Success!`, `successfully` |
| Fade-ins | `whileInView`, `IntersectionObserver`, `data-aos`, `fade-in-up` |
| Loose numbers | amounts in tables without `tabular-nums` and right alignment |
| Stacked dialogs | every place that opens a dialog, and what may already be open there |
| Missing hover | clickable elements with no `:hover` rule inside `@media (hover: hover)` |
| Lost filters | filter state that never reaches `URLSearchParams`, `history.replaceState` or the router |
| Mixed units | `yd` and `yards`, `min` and `minutes`, `toLocaleDateString` options that differ |

## Report format

- **Fixed:** screen, what was wrong in a few words, what it is now.
- **Left alone:** what, and why (the user chose it, or it carries meaning).
- **Not checked:** real devices, or states you could not reach.
