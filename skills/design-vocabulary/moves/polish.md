---
name: polish
summary: Remove the small inconsistencies that make a finished design look unfinished.
---
# Polish

## Use when

The structure, words and colours are agreed and the feature works. Polish comes last. If you want to move a section or rewrite a heading, use [layout](layout.md) or [clarify](clarify.md) first.

## Checklist

1. Collect the values in use for radius, border, shadow, spacing and icon size. Merge near-duplicates, such as 6px and 8px, into one token.
2. Nest corners correctly: inner radius = outer radius minus the padding between them, and not below 0.
3. Line up icons and text on their optical centre. Give icons in one row the same size and stroke width.
4. Give every control all its states: default, hover, focus-visible, active, disabled and, where it waits, loading.
5. Keep the size fixed when the state changes. Reserve the border and the space for the spinner from the start.
6. Use real typographic characters: … for an ellipsis, × for dimensions, and the quotation marks of the page language.
7. Let hover styles apply only where hovering exists, with `@media (hover: hover)`.
8. Check the page edges: favicon, title, scrollbar shift when a dialog opens, last item without a trailing divider.

## Anti-patterns

- New effects. Polish removes differences and adds no decoration.
- One-off values to make one screen look right. Fix the token or the component.
- Changing components outside the request without telling the user.

## Before and after

```css
/* before */
.card { border-radius: 12px; padding: 8px; }
.card img { border-radius: 12px; }
.card button:hover { border: 1px solid #333; }
```

```css
/* after */
.card { --radius: 12px; --pad: 8px; border-radius: var(--radius); padding: var(--pad); }
.card img { border-radius: calc(var(--radius) - var(--pad)); }
.card button { border: 1px solid transparent; }
.card button:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
@media (hover: hover) { .card button:hover { border-color: var(--border-strong); } }
```

## Done when

- Radius, border and shadow values in the changed files are all tokens.
- You went through each control with the Tab key and saw the focus on each one.
- Nothing moves by even a pixel when a control changes between its states.
- A second look at the same screen gives no new item for the list.
