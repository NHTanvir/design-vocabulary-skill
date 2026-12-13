---
name: motion
summary: Use movement to explain a change, and nothing else.
---
# Motion

## Use when

A state change is hard to follow: a panel appears from nowhere, a list changes order, or a click has no visible answer. If nothing changes on the screen, it needs no motion.

## Checklist

1. Write down what each animation explains: where something came from, what changed, or that the click worked. Drop the ones without an answer.
2. Keep it short: 100 to 150ms for hover and press, 150 to 250ms for menus and tooltips, 250 to 400ms for panels and dialogs.
3. Make leaving faster than arriving, at about two thirds of the time.
4. Start fast and slow down for things that arrive, with `ease-out`. Keep `linear` for progress and rotation.
5. Animate `transform` and `opacity`. Changing `width`, `height`, `top` or `margin` makes the browser lay out the page again on each frame.
6. Move things a short way, 4 to 16px, from the side where they belong. A menu grows from its button.
7. Never make people wait: the interface accepts input while something moves, and a second click reverses the movement.
8. Add `prefers-reduced-motion: reduce`. Replace movement with a short fade or an instant change, and keep the information.

## Anti-patterns

- Each section fading up while the page scrolls.
- Pulsing, floating or bouncing decoration that never stops.
- Animating something that people use dozens of times a day, such as a keyboard shortcut or a command menu.

## Before and after

```css
/* before */
.menu { transition: all 0.5s ease-in; }
.menu[hidden] { display: block; opacity: 0; height: 0; }
```

```css
/* after */
.menu { transform-origin: top left; transition: opacity 120ms ease-out, transform 120ms ease-out; }
.menu[data-open] { transition-duration: 180ms; }
.menu:not([data-open]) { opacity: 0; transform: translateY(-4px); visibility: hidden; transition: opacity 120ms ease-out, transform 120ms ease-out, visibility 0s 120ms; }
@media (prefers-reduced-motion: reduce) { .menu { transform: none !important; } }
```

## Done when

- Each animation has a purpose that you can write in one short sentence.
- No duration in the changed files is above 400ms, apart from progress indicators.
- With reduced motion switched on, nothing slides, scales or loops, and every state is still reachable.
- Opening and closing something ten times quickly leaves it in the right state.
