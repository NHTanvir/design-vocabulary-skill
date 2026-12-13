---
name: typeset
summary: Make text readable and give it a clear order through type alone.
---
# Typeset

## Use when

Text looks generic, cramped or uneven, or headings and body text are hard to tell apart. Words stay the same here. To change the words, use [clarify](clarify.md).

## Checklist

1. Keep the project's typeface if it has one. Otherwise pick one that suits the subject and give the reason in one sentence. One family with two weights is enough for most products.
2. Set a scale of five or six sizes with a constant ratio: about 1.2 for dense apps, 1.25 to 1.333 for reading and marketing pages. Map every text to a step.
3. Body text is 16px or more. Labels and captions are 12px or more.
4. Limit the line length of running text to between 45 and 75 characters, for example with `max-width: 65ch`.
5. Line height goes down as size goes up: about 1.5 to 1.6 for body text, 1.1 to 1.25 for headings.
6. Put a heading closer to the text below it than to the text above it, at a ratio of at least 1 to 2.
7. Use `font-variant-numeric: tabular-nums` for numbers in columns, and align them to the end.
8. Use `text-wrap: balance` on headings. Never use manual line breaks to shape them.

## Anti-patterns

- Two similar sans-serif fonts together. Use one, or a pair with a visible difference.
- Capitals or wide letter spacing on anything longer than a short label.
- Grey, small and light together. One of them is enough to say "secondary".

## Before and after

```css
/* before */
body { font-family: Inter, sans-serif; font-size: 14px; line-height: 1.5; }
h2 { font-size: 18px; margin: 16px 0; line-height: 1.5; }
```

```css
/* after */
body { font-family: "Source Serif 4", Georgia, serif; font-size: 1rem; line-height: 1.55; }
article p { max-width: 65ch; }
h2 { font-size: 1.563rem; line-height: 1.2; margin: 2.5rem 0 0.75rem; text-wrap: balance; }
```

## Done when

- The changed files use six font sizes or fewer, and each one is a step of the scale.
- No line of running text is longer than 75 characters at a 1440px width.
- With colour removed, you can still tell title, section heading, body text and caption apart.
- At 200% text size, nothing is cut off or overlaps.
