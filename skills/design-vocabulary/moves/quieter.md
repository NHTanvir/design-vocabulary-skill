---
name: quieter
summary: Lower the volume of a loud design and keep its character.
---
# Quieter

## Use when

Several elements compete for attention, or the user calls the page heavy, flashy or tiring. Quieter keeps the elements and lowers their strength. If there are simply too many of them, start with [distill](distill.md).

## Checklist

1. List everything that asks for attention: saturated fills, bold text, shadows, gradients, badges, motion. Keep the two strongest and lower the rest.
2. Keep the accent at full strength for actions. Give large backgrounds a near-neutral version of the same hue.
3. Give each box one way to stand apart: a border, or a shadow, or a fill. Remove the other two.
4. Use two font weights per screen, for example 400 and 600.
5. Turn secondary buttons into outline or text buttons, so that each view has one filled button.
6. Remove animation that plays without a user action.
7. Check contrast again after each lighter colour. Quiet text still needs a ratio of 4.5 to 1.

## Anti-patterns

- Light grey text as the way to make things calm. It makes them hard to read.
- Lowering `opacity` on a whole group, which fades text and icons with it.
- Removing the one element that made the design recognisable.

## Before and after

```css
/* before */
.card { background: #fff4d6; border: 2px solid #f0a500; box-shadow: 0 12px 40px rgb(240 165 0 / 0.4); font-weight: 700; }
```

```css
/* after */
.card { background: var(--surface); border: 1px solid var(--border); font-weight: 400; }
.card h3 { font-weight: 600; }
```

## Done when

- Each view has at most one filled accent button.
- No box uses a border, a shadow and a tinted fill together.
- Body text is at least 4.5 to 1 against its background, and you measured it.
- All information that was there before is still there.
