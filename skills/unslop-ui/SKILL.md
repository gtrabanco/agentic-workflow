---
name: unslop-ui
user-invocable: false
version: 1.0.0
description: Find and fix the 50 habits that make an interface look AI-generated - decoration without meaning, beige pages and default fonts, wordy or hyped copy, vague errors, too many competing buttons and badges, uneven alignment, spacing and corners, screens that don't match each other, layout shift, needless toasts and fade-ins, half-clickable rows, stacked dialogs, mismatched loading states. Use when building, reviewing, restyling or cleaning up any screen, or when the user says a UI looks generic, sloppy, templated, cluttered, misaligned, inconsistent or "AI-made", or asks to unslop it. For motion use the animation skills; this one is about what is on the screen. Vendored: applies to this repository's web surface only.
metadata:
  internal: true
---
<!-- Vendored copy — provenance manifest (the AGENTS.md vendoring rule):
     source URL:  https://github.com/una/unslop-ui
     author:      Una Kravets (@una), whose skill builds on gokhan's video
                  series "How to unslop your UI"
     copied from: skills/unslop-ui/SKILL.md @ upstream HEAD
     version:     body copied verbatim 2026-12-30 (no upstream release tags exist);
                  the frontmatter carries one added field pair the vendoring rule
                  requires here (user-invocable: false · metadata.internal: true,
                  same contract as aw-apply) and the description's trailing scope
                  sentence ("Vendored: applies to this repository's web surface
                  only"), so it triggers on no target project.
     license:     MIT — LICENSE at the source repository root.
     An upstream refresh re-runs the copy and renews this manifest, never a
     body edit. -->

# Unslop UI

50 things that make an interface look AI-generated, and how to fix them. Based on gokhan's video series "How to unslop your UI" (x.com/gkurttech).

If something on the screen isn't useful, remove it. Keep the rest consistent, and make it fit the product.

## How to run it

1. **Look before reading code.** Open every screen at the widths people really use, in light and dark. Include the states nobody screenshots: empty, loading, filtered to nothing, one item, very long names, a failed save, a form with an error. Then put the main screens side by side: some faults only show between screens.
2. **Measure, don't eyeball.** Read element positions from the page (`getBoundingClientRect`) and list left edges, right edges and the gaps between neighbours. List corner radii too. Uneven spacing shows up as numbers that should match and don't.
3. **Go through the five groups below in order.** Deleting comes first, so you don't align something you are about to remove.
4. **Take a second pass that only deletes.** With the first fixes in, ask of each remaining element: would anyone miss it? Remove what no one would.
5. **Check again** in the same widths and states, and confirm nothing useful went missing. Removing text from the screen must not remove a control's accessible name.
6. **Report** what changed, by screen, and name anything you left alone on purpose.

**What the user chose wins.** If they asked for a color, a font, a layout or a wording, or picked it from options, keep it and mention the conflict instead of overriding it. Never remove information or a feature just to look cleaner. If a fix would, propose it.

## 1. Decoration

| # | The tell | Do this | Leave it when |
| --- | --- | --- | --- |
| 1 | A colored stripe down the left of rows or cards | Drop it. Separate with space or a quiet fill | The color is a real key, like a calendar's own colors |
| 2 | Gradients, glows and colored shadows on cards, text or buttons | One flat color | It is a mask that hints at more to scroll |
| 3 | Emoji standing in for icons | One set of line icons, same size and stroke | The person typed the emoji |
| 4 | A sparkle icon on anything a model does | Name the action in words, no icon | Never |
| 5 | Pulsing "live" dots on things that aren't live | Show one only on what is happening right now | It reflects real state that updates |
| 6 | Different colors for icons, tags or subtitles just for variety | Neutral by default. Color means one thing: selected, urgent, wrong | The color itself is the data |
| 7 | Boxes inside boxes, and a border around every group | Group with space and a heading. At most one line between groups | A dense table needs its rules |
| 8 | Illustrated or generated stand-ins where a photo belongs | A real photo, or a plain empty space that offers to add one | Never invent a picture of a real thing |
| 9 | An arrow after the words on a button | Just the words | A chevron on a row that opens something, or ↗ on a link that leaves the app |
| 10 | Grid lines or dots behind a page or a hero | A plain background | The grid is a tool, as on a drawing canvas or a chart |
| 11 | 01, 02, 03 beside things that have no order | Drop the numbers | They are real steps, done in that order |
| 12 | A cream page, serif headings and a terracotta button, whatever the product is | Take the colors and type from the subject itself | It is the brand's own look |
| 13 | The font and icons every generator starts with, unchanged (often Inter and Lucide) | A typeface that suits the subject, and icons as heavy as its strokes | The app should feel native to its platform, so it uses the system font |

## 2. Words

| # | The tell | Do this | Leave it when |
| --- | --- | --- | --- |
| 14 | A helper line under every title and field that repeats the label | Delete it | It answers something people really get wrong |
| 15 | Slogans as headings ("Room to breathe") | Name the thing: Storage, Backups, Files | It is a marketing headline, and even then be plain |
| 16 | Hype words: supercharge, elevate, seamless, effortless, cutting-edge | Say what it does and stop | Never |
| 17 | A small pill or tracked capitals above the heading | Delete it | Never |
| 18 | Buttons called Submit, OK or Confirm | Verb plus object: Send invite, Archive class | Cancel and Close already say what they do |
| 19 | Pilcrows, section signs, dashes and trailing dots used for style | Plain punctuation, or two sentences | A range like 34–36, or a minus sign |
| 20 | Stats nobody measured ("6,836+ happy customers") | Show real content, or nothing | The number comes from data you can point to |
| 21 | The same kind of value written several ways: dates, money, units | One format for each kind, everywhere | The original wording is a quote |
| 22 | "Oops! Something went wrong" | Say what happened, mark the thing at fault, and make the button the way out: "This photo is over 10 MB", Choose another photo | The cause is unknown. Then say what is safe: "Not saved. Your text is still here" |
| 23 | The system's words on screen: device IDs, error codes, "Initiate sync" | The words people use themselves: "Hallway lamp", "Update now" | The readers are experts and the term is theirs |
| 24 | "Good morning, Sam!" and a line about what is happening today | Start with the content, under a heading that says what is there: "3 orders to pack" | Never |

<!-- The checklist's Hierarchy/Alignment/Behavior tables, the quick-searches and the
     report format live beside this file: references/CHECKLIST.md. The budget split
     owns that move, not an upstream edit — read the reference in full when the pass
     runs. Read the checklist's second half — the Hierarchy/Alignment/Behavior tables, the
quick-searches and the report format — at [references/CHECKLIST.md](references/CHECKLIST.md)
when the pass runs. -->
