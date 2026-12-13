---
name: bolder
summary: Give a timid design one clear point of emphasis.
---
# Bolder

## Use when

Everything on the screen has a similar size, weight and colour, and a visitor cannot say what matters most. If the screen is already loud, use [distill](distill.md) or [quieter](quieter.md): more volume will not help.

## Checklist

1. Write down the one thing that the screen must get across. If there are two, ask the user to choose.
2. Make that element at least 2.5 times the size of body text. A step from 24px to 28px does not read as a decision.
3. Pair the extremes: a heavy or very large headline with regular 16 to 18px text. Remove the sizes in between from that section.
4. Give the headline the space of one more line above and below, so that size is not the only signal.
5. Use the accent colour on one solid area, such as a full-width band or the main button, and remove it from small decorations.
6. Break the symmetry once: start the headline at the left edge, let one image run to the page edge, or use columns of 2 to 1.
7. Reduce one neighbour for each thing you made stronger.

## Anti-patterns

- Adding gradients, glows or animation in place of a size or weight decision.
- Making every heading on the page bigger. Emphasis is a difference, so this cancels itself.
- Setting whole paragraphs in bold or in capitals.

## Before and after

```css
/* before */
.hero h1 { font-size: 2rem; font-weight: 600; text-align: center; }
.hero p { font-size: 1.25rem; font-weight: 500; text-align: center; }
```

```css
/* after */
.hero h1 { font-size: clamp(2.75rem, 1.5rem + 5vw, 5rem); font-weight: 800; line-height: 1.02; letter-spacing: -0.02em; max-width: 14ch; }
.hero p { font-size: 1.125rem; font-weight: 400; max-width: 52ch; }
```

## Done when

- In a blurred or 25% zoom screenshot, one element stands out, and it is the one from step 1.
- The largest text is at least 2.5 times the body size on a desktop width.
- The headline fits a 320px wide screen without a horizontal scrollbar or a cut word.
- No colour was added that is not a project token.
