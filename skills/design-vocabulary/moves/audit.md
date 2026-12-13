---
name: audit
summary: Measure a page against fixed limits and report each failure.
---
# Audit

## Use when

A release is close, or the user asks if the page is accessible, consistent or ready. Audit uses limits that two people would measure the same way. For opinions about the design, use [critique](critique.md). Change nothing while you audit.

## Checklist

1. Run the linter of this skill on the whole UI folder with `--json` and keep the output.
2. Contrast: normal text 4.5 to 1. Large text (24px, or 18.66px bold) and the edges of controls 3 to 1.
3. Keyboard: reach and use each control with Tab, Enter, Space and the arrow keys. The focus is visible, follows the reading order and returns after a dialog closes.
4. Names: each input has a label, each icon button a name, each image an `alt`. The headings form an outline without gaps.
5. Pointer size: targets are at least 24 by 24 CSS pixels. Aim for 44 by 44 on touch screens.
6. Narrow and zoomed: no loss of content and no sideways scrolling at a width of 320px and at 400% zoom on a 1280px wide window.
7. Motion: with `prefers-reduced-motion: reduce`, nothing large moves or loops.
8. Tokens: count the colours, font sizes and radii that are not tokens.

## Anti-patterns

- Reporting "accessible" after an automatic check. Tools find only a part of the problems.
- Guessing a contrast ratio from colour names. Calculate it, or mark it as not measured.
- Fixing things during the audit, so that nobody can tell what was wrong.

## Before and after

```text
before: Contrast could be improved in some places.

after:  P1  Contrast 2.5:1, needs 4.5:1
        #9ca3af on #ffffff, .hint in src/form.css:31
        People with low vision cannot read the password rules.
        Fix: use --ink-muted (#4b5563, 7.6:1).
```

## Done when

- Each checklist item has a result: passed, failed with a place, or not tested with the reason.
- Each failure has a measured value next to the limit.
- Failures are sorted with the severity scale in [../reference/critique-rubric.md](../reference/critique-rubric.md).
- No file was changed.
