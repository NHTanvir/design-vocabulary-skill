---
name: colorize
summary: Add colour that carries meaning to a grey or generic design.
---
# Colorize

## Use when

The design is all neutral and feels unfinished, or it uses stock framework colours that say nothing about the product. If there is already a lot of colour without order, use [quieter](quieter.md) first.

## Checklist

1. Start from something real: the logo, product photos, packaging or the place where people use the product. Ask for a brand colour before you choose one.
2. Give each colour a job and a token name: `--accent` for actions, `--surface` for backgrounds, `--danger` for errors. A colour without a job goes out.
3. Use one accent. Add a second one only when a second job exists, such as a chart series.
4. Tint the neutrals slightly towards the accent hue, with a chroma of about 0.005 to 0.02 in `oklch()`. Grey next to a strong colour otherwise looks like another palette.
5. Keep green, amber and red for status. If the brand colour is one of them, add an icon and a word to each status.
6. Measure contrast for each pair of text and background: 4.5 to 1 for normal text, 3 to 1 for large text, icons and input borders.
7. Set the dark theme separately. Use a lighter, less saturated accent on dark surfaces.

## Anti-patterns

- Purple to blue gradients as a stand-in for a brand.
- A different pastel for each card in a row when the colours mean nothing.
- Colour as the only difference between two states, such as a red and a green dot.

## Before and after

```css
/* before */
.button { background: #6366f1; }
.page { background: #ffffff; color: #6b7280; }
```

```css
/* after: a garden shop, hue from its own label */
:root { --accent: oklch(0.45 0.11 150); --surface: oklch(0.985 0.008 150); --ink: oklch(0.25 0.02 150); }
.button { background: var(--accent); color: var(--surface); }
.page { background: var(--surface); color: var(--ink); }
```

## Done when

- Each colour in the changed files is a token, and you can name its job in two or three words.
- You measured the text pairs in both themes, and the ratios meet step 6.
- The screen still makes sense in greyscale.
- The accent shows up on actions and on at most one other kind of element.
