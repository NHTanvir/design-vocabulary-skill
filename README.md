# design-vocabulary-skill — offline anti-slop design skill for coding agents

[![CI](https://github.com/NHTanvir/design-vocabulary-skill/actions/workflows/ci.yml/badge.svg)](https://github.com/NHTanvir/design-vocabulary-skill/actions/workflows/ci.yml)
[![Node 22.18+](https://img.shields.io/badge/node-22.18%2B-3c873a)](https://nodejs.org/)
[![MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

Twelve design verbs that a coding agent can apply, such as "bolder", "distill" or "harden", and a linter with 20 rules for the patterns that make a page look generated. For people who let an agent write their interface and want to give it clear design direction. It has no telemetry, no downloads and no runtime dependencies.

## Install

```sh
npx skills add NHTanvir/design-vocabulary-skill
```

Or copy `skills/design-vocabulary/` into `.claude/skills/`. The linter is one file inside that folder and needs Node 22.18 or later.

The skill can also copy itself into a project. It shows the list first and writes only with `--yes`:

```sh
npx github:NHTanvir/design-vocabulary-skill install
npx github:NHTanvir/design-vocabulary-skill install --yes
```

If a file there differs from this version, nothing is written until you add `--force`.

## Use

Ask your agent for a move by its name: "Make the pricing page quieter", "Harden the order table", "Critique the onboarding".

| Move | What it does |
| --- | --- |
| [bolder](skills/design-vocabulary/moves/bolder.md) | Gives a timid design one clear point of emphasis |
| [quieter](skills/design-vocabulary/moves/quieter.md) | Lowers the volume and keeps the character |
| [distill](skills/design-vocabulary/moves/distill.md) | Removes what does not help the main task |
| [colorize](skills/design-vocabulary/moves/colorize.md) | Gives each colour a job |
| [typeset](skills/design-vocabulary/moves/typeset.md) | Makes text readable and gives it an order |
| [layout](skills/design-vocabulary/moves/layout.md) | Groups through position and space |
| [motion](skills/design-vocabulary/moves/motion.md) | Uses movement to explain a change |
| [polish](skills/design-vocabulary/moves/polish.md) | Removes small inconsistencies |
| [harden](skills/design-vocabulary/moves/harden.md) | Holds with real data, slow networks and failures |
| [clarify](skills/design-vocabulary/moves/clarify.md) | Rewrites interface text |
| [critique](skills/design-vocabulary/moves/critique.md) | Judges the design and ranks at most five problems |
| [audit](skills/design-vocabulary/moves/audit.md) | Measures against fixed limits and reports failures |

Each card has a checklist, mistakes to avoid, one example, and a "Done when" list that the agent can check.

### The linter

The skill runs it on the files it changed. You can run it yourself, here on [examples/landing.html](examples/landing.html):

```console
$ node skills/design-vocabulary/scripts/design-vocab.mjs lint examples/landing.html
examples/landing.html:5  zoom-locked  The page cannot be zoomed. Remove user-scalable and maximum-scale
examples/landing.html:8  overused-font  "inter" is the first font. Pick a typeface for this product, or add it to allowedFonts when it is the brand font
examples/landing.html:9  purple-gradient  Purple, blue and pink gradient. Use one flat colour from the project's palette
examples/landing.html:10  default-indigo  Stock indigo or violet as the accent (1 place). Use the accent token of this product
examples/landing.html:10  side-stripe  Coloured side stripe on a rounded box. Show status with an icon and a word, or drop the stripe
examples/landing.html:10  transition-all  The transition covers every property, layout included. Name the properties that change
examples/landing.html:11  focus-removed  The focus outline is removed. Add a visible :focus-visible style for the same element
examples/landing.html:12  tiny-text  Text at 10px is hard to read. Use 12px or more for labels and 16px for body text
examples/landing.html:12  endless-motion  This animation never stops and ignores prefers-reduced-motion. Let it end, or switch it off in that media query
examples/landing.html:18  emoji-in-heading  "🚀" in a heading. Remove it, or use an icon from the project's icon set
examples/landing.html:18  heading-skip  h3 follows h1. Use h2 and set its size in CSS
examples/landing.html:19  dead-link  This link goes nowhere. Add the address, or use a button when it starts an action
examples/landing.html:20  img-missing-alt  No alt attribute. Describe what the image adds, or write alt="" when it is decoration

13 findings in 1 UI file
```

| Command or option | What it does |
| --- | --- |
| `lint <path...>` | Checks files and folders |
| `lint --json` | Prints the findings as JSON |
| `lint --github` | Prints GitHub Actions warnings |
| `lint --config <file>` | Uses this config in place of `./.design-vocab.json` |
| `lint --report-unused-disables` | Also reports disable comments that match nothing |
| `rules` | Lists the rules |
| `install` | Shows which skill files would be copied. `--dir` sets the folder, `--yes` copies, `--force` replaces changed files |
| `hook` | Checks the file named in a Claude Code hook input |

Exit codes: 0 no findings, 2 findings, 1 wrong use or unreadable input. Findings use 2 because Claude Code passes the output of a hook to the agent for that code.

### Rules

Each rule has a reason and a fix in [slop-tells.md](skills/design-vocabulary/reference/slop-tells.md).

| Rule | What it finds |
| --- | --- |
| [`overused-font`](skills/design-vocabulary/reference/slop-tells.md#overused-font) | The default typeface of generated pages is the first choice |
| [`purple-gradient`](skills/design-vocabulary/reference/slop-tells.md#purple-gradient) | A gradient made only of purple, blue and pink |
| [`gradient-text`](skills/design-vocabulary/reference/slop-tells.md#gradient-text) | Text filled with a gradient |
| [`default-indigo`](skills/design-vocabulary/reference/slop-tells.md#default-indigo) | The stock Tailwind indigo or violet is the accent colour |
| [`glow-shadow`](skills/design-vocabulary/reference/slop-tells.md#glow-shadow) | A coloured glow around an element |
| [`side-stripe`](skills/design-vocabulary/reference/slop-tells.md#side-stripe) | A rounded card with a thick coloured stripe on one side |
| [`oversized-radius`](skills/design-vocabulary/reference/slop-tells.md#oversized-radius) | Corner radius of 20px or more in four places or more |
| [`centered-everything`](skills/design-vocabulary/reference/slop-tells.md#centered-everything) | Centred text in six places or more |
| [`too-many-font-sizes`](skills/design-vocabulary/reference/slop-tells.md#too-many-font-sizes) | More than eight font sizes in one file |
| [`tiny-text`](skills/design-vocabulary/reference/slop-tells.md#tiny-text) | Text smaller than 12px |
| [`emoji-in-heading`](skills/design-vocabulary/reference/slop-tells.md#emoji-in-heading) | Emoji inside a heading |
| [`placeholder-copy`](skills/design-vocabulary/reference/slop-tells.md#placeholder-copy) | Lorem ipsum left in the page |
| [`dead-link`](skills/design-vocabulary/reference/slop-tells.md#dead-link) | A link that goes nowhere |
| [`heading-skip`](skills/design-vocabulary/reference/slop-tells.md#heading-skip) | A heading level is skipped |
| [`img-missing-alt`](skills/design-vocabulary/reference/slop-tells.md#img-missing-alt) | An image without an alt attribute |
| [`focus-removed`](skills/design-vocabulary/reference/slop-tells.md#focus-removed) | The focus outline is removed and nothing replaces it |
| [`zoom-locked`](skills/design-vocabulary/reference/slop-tells.md#zoom-locked) | The viewport tag stops people from zooming |
| [`transition-all`](skills/design-vocabulary/reference/slop-tells.md#transition-all) | A transition on every property |
| [`endless-motion`](skills/design-vocabulary/reference/slop-tells.md#endless-motion) | A looping animation without a reduced-motion alternative |
| [`z-index-race`](skills/design-vocabulary/reference/slop-tells.md#z-index-race) | A z-index of 999 or more |

The linter reads `.css`, `.scss`, `.html`, `.htm`, `.jsx`, `.tsx`, `.vue`, `.svelte` and `.astro` files. It skips `node_modules`, build folders, hidden folders, minified files, symlinks and files above 1 MB.

### Configuration

Put `.design-vocab.json` in the project root. All keys are optional:

```json
{
  "allowedFonts": ["Inter"],
  "disabledRules": ["heading-skip"],
  "ignore": ["public/legacy"]
}
```

To keep one finding on purpose, add a comment on the line above it. `design-vocab-disable-file` does the same for the whole file:

```css
/* design-vocab-disable-next-line z-index-race -- the chat widget uses 99999 */
```

### Optional hook

To check each edit in Claude Code, add this to `.claude/settings.json`. Nothing installs it for you:

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          { "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR/.claude/skills/design-vocabulary/scripts/design-vocab.mjs\" hook" }
        ]
      }
    ]
  }
}
```

The hook looks at the one file that was edited. It does nothing when the file has another extension, is outside the Git repository, or when there is no repository. It never writes a file.

## When to use something else

[impeccable](https://github.com/pbakaus/impeccable) covers more: live variants in the browser, checks on a rendered page such as contrast, more rules and installers for many agents. Use it when you want those. Use this skill when you want a small set of files that you can read from start to end, keep in your repository and run without a network.

## Questions

### How do I stop Claude Code from using Inter and purple gradients?

Install the skill and write your typefaces and colours into a `DESIGN.md` in the project root. The skill has a [template](skills/design-vocabulary/assets/DESIGN.md) for it. The rules `overused-font` and `purple-gradient` then catch the cases that still get through.

### Why does my AI-built landing page look generic?

Often because nobody made the decisions: typeface, accent colour, what matters most on the page. The agent fills the gaps with the most common choice. Run `critique` to find the gaps, then one or two moves to fill them.

### How do I lint CSS and JSX for AI slop in CI?

Commit the skill folder and run `node .claude/skills/design-vocabulary/scripts/design-vocab.mjs lint --github src`. The step fails with exit code 2 when there are findings, and GitHub shows them next to the changed lines.

### Can I use a design skill without telemetry?

Yes. This one has no network code at all, and a test checks the bundle for it.

## Limits

- The rules read source text. They do not open a page, so they cannot measure contrast, real sizes or overlaps.
- Classes are read from `class` and `className`, including strings inside expressions. Styles from CSS-in-JS libraries, Less and Sass variables or mixins are not resolved.
- `focus-removed`, `heading-skip` and `endless-motion` look at one file. If the matching style is in another file, they can report something that is fine.
- A finding is an opinion about a common pattern, not proof that a person or a model wrote the page.
- The moves were not compared in a study with an agent that has no skill. The tests check their format, links and examples.
- Tested on Linux with Node 22 and 24. Windows and macOS are not tested.

## Contributing

```sh
npm ci --ignore-scripts
npm run check
```

`check` runs the type check, builds the bundle in `skills/design-vocabulary/scripts/` and runs the tests. Commit the bundle with your change. A new rule needs samples in `test/rules.test.ts` and a section in `slop-tells.md`. There are twelve moves, and the plan is to keep it at twelve.

## License

[MIT](LICENSE)
