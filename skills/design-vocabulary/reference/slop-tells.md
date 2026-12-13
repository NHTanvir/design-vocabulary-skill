# Lint rules: reason and fix

One section for each rule id. A finding is a reason to look again, not proof of a mistake. To keep a pattern on purpose, put `design-vocab-disable-next-line RULE -- reason` in a comment on the line above it.

## overused-font

**Why:** Inter, Roboto, Open Sans, Poppins and Arial are what generated pages use when nobody chose a typeface. They are good fonts, but they say nothing about this product.

**Fix:** Look for a brand font in the project first. If there is none, propose one that suits the subject, with a reason. If one of these five is the brand font, add it to `allowedFonts` in `.design-vocab.json`.

## purple-gradient

**Why:** A gradient from purple to blue or pink is the stock picture of "modern tech", so visitors have seen it on many unrelated pages.

**Fix:** Use one flat colour with a job. If the hero then looks empty, the content is missing: show the product. Do not swap the gradient for one in another hue.

## gradient-text

**Why:** The contrast changes from letter to letter, and the letters can disappear in forced-colours mode or in print.

**Fix:** Set one solid colour. For emphasis, change the size or the weight, or shorten the headline.

## default-indigo

**Why:** These are the stock indigo and violet values of Tailwind CSS. They usually mean that the accent was never chosen.

**Fix:** Take the accent from the logo or `DESIGN.md`, store it in one token and use the token. See the colorize move.

## glow-shadow

**Why:** A coloured blur without an offset imitates a neon light. It shows no depth, and it makes normal boxes look like alerts.

**Fix:** For depth, use a neutral shadow that falls down, such as `0 1px 2px rgb(0 0 0 / 0.12)`. For emphasis, use a border or a solid fill. For focus, use `outline`.

## side-stripe

**Why:** A thick coloured line on one side of a rounded box is a common decoration of generated cards. On rounded corners it also bends into an odd shape.

**Fix:** If the colour means something, show it with an icon and a word. If it means nothing, remove it. For a quotation, keep the line and remove the box.

## oversized-radius

**Why:** When cards, buttons, inputs and images all have corners of 20px or more, nothing has its own shape, and the corners take space from small elements.

**Fix:** Keep the large radius for one kind of element. Use a small one, 4 to 8px, for controls. Nested corners follow inner = outer minus padding.

## centered-everything

**Why:** Centred lines start at a new place each time, so they are slow to scan, and sections look alike.

**Fix:** Align text to the start. Centre one short message at a time, such as an empty state or a dialog title.

## too-many-font-sizes

**Why:** Sizes that differ by one or two pixels look like mistakes and hide the order of the text.

**Fix:** List the sizes, pick five or six steps, and map each size to the nearest step. See the typeset move. Sizes inside media queries are not counted.

## tiny-text

**Why:** Many people cannot read text below 12px comfortably, above all on a phone in bright light.

**Fix:** Use 12px or more for labels and 16px for body text. If it does not fit, shorten the text or give it more space.

## emoji-in-heading

**Why:** Emoji look different on each system, screen readers speak their names aloud, and they give a serious page a careless tone.

**Fix:** Remove it. If the picture helps people to scan, use an icon from the project's icon set and hide it from screen readers with `aria-hidden="true"`.

## placeholder-copy

**Why:** Sample text hides that nobody knows yet what the section should say, and it can reach production.

**Fix:** Write the real text from facts in the project. If there are none, remove the element and tell the user what is missing.

## dead-link

**Why:** `href="#"` jumps to the top of the page, and the visitor learns that links here may not work.

**Fix:** Add the real address. If the element starts an action, use `<button type="button">`. If the page does not exist yet, leave the link out.

## heading-skip

**Why:** Screen reader users move through a page by its headings. A gap makes them look for a section that is not there.

**Fix:** Choose the level by structure and set the size in CSS. The rule looks at one file, so check the page when headings come from several components.

## img-missing-alt

**Why:** Without `alt`, some screen readers read out the file name.

**Fix:** Write what the image adds to the page in this place. Use `alt=""` when it is decoration, or when the text next to it says the same.

## focus-removed

**Why:** People who use a keyboard cannot see where they are.

**Fix:** Add a style for the same element: `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }`. With it, the outline does not show for most mouse clicks.

## zoom-locked

**Why:** `user-scalable=no` and `maximum-scale=1` take zoom away from people who need it to read.

**Fix:** Use `width=device-width, initial-scale=1` and nothing else. If iOS zooms in on inputs, set the font size of the inputs to 16px.

## transition-all

**Why:** Properties that you did not plan to animate move as well, for example the height when text changes, and layout changes are slow to animate.

**Fix:** Name the properties: `transition: background-color 120ms ease-out, transform 120ms ease-out`.

## endless-motion

**Why:** Movement that never stops pulls the eye away from reading, and it can make people with a vestibular disorder feel ill.

**Fix:** Let it play once or remove it. Keep loops for real progress, and switch them off or replace them in `@media (prefers-reduced-motion: reduce)`. In Tailwind CSS, use the `motion-safe:` variant.

## z-index-race

**Why:** A value like 9999 answers another large value, and the next person writes 99999.

**Fix:** Define a few steps as tokens, such as dropdown 10, dialog 20, message 30. Use `isolation: isolate` on a component so that its layers stay inside it.
