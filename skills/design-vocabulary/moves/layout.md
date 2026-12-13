---
name: layout
summary: Show what belongs together through position and space.
---
# Layout

## Use when

Things do not line up, spacing looks random, or the page is a stack of identical centred sections. Layout moves things. It does not change their colour or wording.

## Checklist

1. List the groups on the screen and rank them. Position and size follow this order, top and start first.
2. Use one spacing scale, for example 4, 8, 12, 16, 24, 32, 48, 64, 96. Replace values between the steps.
3. Make the space between groups at least twice the space inside a group.
4. Reduce the number of vertical edges. Text, buttons and images in one column share the same start edge.
5. Choose the form from the content: a table to compare, a list to scan, a grid only for equal things that people browse.
6. Let the items differ when their importance differs: one wide feature and two small ones, not three equal cards.
7. Align text to the start. Centre only short, single messages such as an empty state.
8. Use `gap` on the parent in place of margins on the children, and `minmax()` or wrapping in place of fixed widths.

## Anti-patterns

- An icon, a title and two lines of text, three times in a row, for content that is not parallel.
- A card inside a card. The inner one becomes a heading with space around it.
- The same section pattern four times: centred title, centred subtitle, grid.

## Before and after

```css
/* before */
.features { display: flex; text-align: center; }
.features > div { width: 33%; padding: 20px; margin: 10px; border: 1px solid #ddd; }
```

```css
/* after: the first feature matters most */
.features { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(16rem, 100%), 1fr)); gap: 2rem; }
.features > :first-child { grid-column: 1 / -1; padding-block-end: 2rem; border-block-end: 1px solid var(--border); }
```

## Done when

- Each margin, padding and gap in the changed files is a step of one scale.
- The space between groups is at least twice the space inside them.
- At 320, 768 and 1440px there is no horizontal scrollbar and no overlap.
- The reading order in the HTML is the same as the visual order.
