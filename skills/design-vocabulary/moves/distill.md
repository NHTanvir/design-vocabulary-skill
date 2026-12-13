---
name: distill
summary: Remove what does not help the main task of the screen.
---
# Distill

## Use when

People hesitate, scroll past or ask where to click. The screen has many panels, options or repeated messages. Distill deletes and merges. It is not a restyle.

## Checklist

1. Write one sentence: "On this screen, [who] wants to [do what]."
2. Mark each element as needed for that sentence, needed by some people, or not needed.
3. Remove the third group. Before you delete a feature or legal text, ask the user.
4. Move the second group one step away: a details element, a menu or a settings page. Name the way in by its content, such as "Shipping options", not "More".
5. Say each thing once. A heading, a subtitle and a first sentence with the same message become one line.
6. Remove boxes around single items. Space and a heading already group them.
7. Pick a good default for each choice that most people make the same way, and show the choice only as a way to change it.

## Anti-patterns

- Hiding the main action in a menu to get a cleaner picture.
- Replacing labels with icons. That removes words but adds guessing.
- Removing prices, limits or error details because they look busy.

## Before and after

```html
<!-- before -->
<h2>Features</h2>
<p>Explore our features</p>
<p>Here are the features that help you export your data.</p>
<button>Export CSV</button> <button>Export JSON</button> <button>Export XML</button> <button>Settings</button>
```

```html
<!-- after -->
<h2>Export your data</h2>
<button type="button">Export CSV</button>
<details>
  <summary>Other formats</summary>
  <button type="button">Export JSON</button>
  <button type="button">Export XML</button>
</details>
```

## Done when

- Each remaining element supports the sentence from step 1, or sits one step away.
- The main action is visible without scrolling on a 375 by 667 screen.
- No two texts on the screen say the same thing.
- You listed every removed feature or text for the user.
