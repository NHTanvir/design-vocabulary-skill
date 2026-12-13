---
name: clarify
summary: Rewrite interface text so that people know what it means and what happens next.
---
# Clarify

## Use when

People misread a label, ask what a button does, or stop at an error. Clarify changes words, and the layout only where the new words need it.

## Checklist

1. Start buttons with a verb and name the object: "Delete project", "Send invoice". Avoid "Submit", "OK" and "Yes".
2. Put the result first in each text. People read the first two or three words of a line and skip the rest.
3. Write errors in three parts: what happened, why if you know it, and what to do now.
4. Use one word per thing on the whole screen. Do not switch between "project", "workspace" and "site".
5. Say the limit before the mistake: "PDF, up to 10 MB" next to the upload field, not after the upload.
6. Replace inside words with the words that customers use in support messages or reviews.
7. Keep labels visible above their fields. A placeholder disappears when typing starts.
8. Cut empty adjectives: "seamless", "powerful", "easily". If the sentence then says nothing, delete it.

## Anti-patterns

- Jokes or "Oops!" in an error. The person has just lost time.
- Making up facts, numbers or time limits to sound specific. Ask, or leave them out.
- Explaining a confusing control in a tooltip. Rename the control.

## Before and after

```html
<!-- before -->
<p>Oops! Invalid input.</p>
<button>Submit</button>
```

```html
<!-- after -->
<p id="vat-error">This VAT number has 8 digits. German VAT numbers have 9. Check the number on your invoice.</p>
<button type="button">Save VAT number</button>
```

## Done when

- Each button makes sense when you read it alone, without the text around it.
- Each error tells the person what to do next.
- A search for the old word finds no place where the same thing still has another name.
- The text contains no fact that you could not find in the code or get from the user.
