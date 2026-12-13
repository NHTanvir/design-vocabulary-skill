---
name: harden
summary: Make the design hold with real data, slow networks and failures.
---
# Harden

## Use when

The screen looks right with sample data and nobody has tried anything else. Harden changes behaviour at the limits. It does not change the look of the normal case.

## Checklist

1. Try each text with nothing, one character and 200 characters without a space. Decide per field: wrap, or cut with a way to see the rest.
2. Try each list with 0, 1 and 1,000 items. Zero items need a sentence and the next action. Many items need paging or a limit.
3. Design the four states of each request: waiting, empty, failed and partly loaded. Show a waiting state only when it takes longer than about 300ms.
4. Keep what the person typed when a request fails. Say what failed, and offer to try again.
5. Stop double submits: mark the button as busy, keep its width, and make the server ignore repeats.
6. Try longer languages with about 40% more text, and a right-to-left one. Use logical properties such as `margin-inline-start`.
7. Reserve space for images with `width` and `height` or `aspect-ratio`, and style the case where the file is missing.
8. Format dates, numbers and money with `Intl` in the person's language.

## Anti-patterns

- `overflow: hidden` on a container to hide a layout bug. It also cuts focus rings and text.
- One message, "Something went wrong", for each failure.
- A full-page spinner when only one panel is loading.

## Before and after

```css
/* before */
.row { display: flex; height: 48px; }
.row .name { white-space: nowrap; }
```

```css
/* after: long names wrap, the action stays visible */
.row { display: flex; gap: 1rem; min-height: 3rem; align-items: center; }
.row .name { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.row .action { flex: none; }
```

## Done when

- You tried the long, empty and single-item cases and named the data you used.
- With the network off, each action ends in a message that says what to do next, and no input is lost.
- At 320px and at 200% zoom, all content and all actions can be reached.
- The normal case looks the same as before.
