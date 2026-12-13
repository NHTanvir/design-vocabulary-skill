---
name: design-vocabulary
description: Twelve design verbs for UI work (bolder, quieter, distill, colorize, typeset, layout, motion, polish, harden, clarify, critique, audit) and an offline linter for generic-looking CSS, HTML and JSX. Use when the user asks for one of these changes, says that a page looks bland, loud, cluttered, generic or AI-generated, or wants a design review before shipping.
---
# Design vocabulary

Each verb is one move with a checklist and a test for "done". Load one card, apply it, check it. Do not load all twelve.

## 1. Pick the move

| The user says | Move | Changes |
| --- | --- | --- |
| "bland", "safe", "no impact" | [bolder](moves/bolder.md) | Contrast between the main thing and the rest |
| "too much", "loud", "tiring" | [quieter](moves/quieter.md) | Strength of colour, weight and effects |
| "cluttered", "confusing", "too many options" | [distill](moves/distill.md) | Number of elements |
| "grey", "cold", "needs our brand" | [colorize](moves/colorize.md) | Jobs that colours have |
| "the text looks off", "hard to read" | [typeset](moves/typeset.md) | Fonts, sizes, line length |
| "messy", "nothing lines up", "all the same cards" | [layout](moves/layout.md) | Grouping, alignment, space |
| "static", "jumpy", "animate this" | [motion](moves/motion.md) | What moves, when and for how long |
| "almost there", "make it feel finished" | [polish](moves/polish.md) | Small inconsistencies |
| "what if the name is long", "make it production-ready" | [harden](moves/harden.md) | Behaviour with real data and errors |
| "nobody understands this", "fix the wording" | [clarify](moves/clarify.md) | Words |
| "what do you think", "review the design" | [critique](moves/critique.md) | Nothing: it reports on the design |
| "is it accessible", "check before release" | [audit](moves/audit.md) | Nothing: it reports measured defects |

When the request fits two moves, take the one that removes something first: distill before bolder, layout before polish. When it fits none, ask which result the user wants.

## 2. Read the project first

1. Look for `DESIGN.md` in the project root. It names the audience, fonts, colours and density. If it is missing, work from the existing tokens and styles. Offer [assets/DESIGN.md](assets/DESIGN.md) as a template, but do not add it unasked.
2. Find the tokens in use: CSS custom properties, the Tailwind theme, or the values that repeat.
3. Note what must stay: brand colours, component library, text that legal or the user wrote.

The project's decisions win over a card. If `DESIGN.md` asks for centred text, centre the text.

## 3. Apply the move

Change only what the checklist of the card covers, in the files that the request covers. Report other problems instead of fixing them. Never invent numbers, quotes or customers to fill a layout.

## 4. Check the result

Run the linter that comes with this skill on the files you changed. It needs Node 22.18 or later and no network. Replace `SKILL` with the folder of this file:

```sh
node SKILL/scripts/design-vocab.mjs lint src/page.css src/Hero.jsx
```

Exit code 0 means no findings, 2 means findings, 1 means that it could not run. For each finding, read the section with the same name in [reference/slop-tells.md](reference/slop-tells.md), then fix it or keep it on purpose:

```css
/* design-vocab-disable-next-line z-index-race -- the chat widget uses 99999 */
```

Then go through "Done when" on the card. If you could not check a line, for example because you cannot open the page, say so.

## 5. Report

Name the move, list what changed and why in one line each, and list what you left alone.
