#!/usr/bin/env node

// src/cli.ts
import { readFileSync as readFileSync3 } from "node:fs";
import { join as join4 } from "node:path";
import { parseArgs } from "node:util";

// src/hook.ts
import { existsSync as existsSync2, realpathSync, statSync as statSync2 } from "node:fs";
import { dirname as dirname2, join as join2, relative as relative2, resolve as resolve2 } from "node:path";

// src/lint.ts
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";

// src/color.ts
var NAMED = {
  purple: "purple",
  violet: "purple",
  indigo: "purple",
  blueviolet: "purple",
  darkviolet: "purple",
  mediumpurple: "purple",
  rebeccapurple: "purple",
  slateblue: "purple",
  blue: "blue",
  royalblue: "blue",
  dodgerblue: "blue",
  cornflowerblue: "blue",
  pink: "pink",
  hotpink: "pink",
  deeppink: "pink",
  magenta: "pink",
  fuchsia: "pink",
  black: "gray",
  white: "gray",
  gray: "gray",
  transparent: "gray",
  red: "other",
  orange: "other",
  yellow: "other",
  green: "other",
  teal: "other",
  gold: "other",
  tomato: "other"
};
var COLOR = new RegExp(`#[0-9a-f]{3,8}\\b|\\b(?:rgba?|hsla?|oklch)\\([^()]*\\)|\\b(?:${Object.keys(NAMED).join("|")})\\b`, "gi");
function family(hue, colorful, [blue, purple, pink, end]) {
  const h = (hue % 360 + 360) % 360;
  if (!colorful) return "gray";
  if (h < blue || h >= end) return "other";
  return h < purple ? "blue" : h < pink ? "purple" : "pink";
}
var HSL = [200, 235, 310, 345];
var OKLCH = [235, 275, 325, 362];
function fromRgb(r, g, b) {
  const max = Math.max(r, g, b);
  const range = max - Math.min(r, g, b);
  const raw = range === 0 ? 0 : max === r ? (g - b) / range : max === g ? 2 + (b - r) / range : 4 + (r - g) / range;
  return family(raw * 60, range > 40, HSL);
}
function familyOf(color) {
  const text = color.toLowerCase();
  if (text.startsWith("#")) {
    const hex = text.length < 6 ? [...text.slice(1, 4)].map((c2) => c2 + c2).join("") : text.slice(1, 7);
    return fromRgb(Number.parseInt(hex.slice(0, 2), 16), Number.parseInt(hex.slice(2, 4), 16), Number.parseInt(hex.slice(4, 6), 16));
  }
  const [a = 0, b = 0, c = 0] = [...text.matchAll(/-?[\d.]+/g)].map(Number);
  if (text.startsWith("rgb")) return fromRgb(a, b, c);
  if (text.startsWith("hsl")) return family(a, b > 20, HSL);
  if (text.startsWith("oklch")) return family(c, b > 0.05, OKLCH);
  return NAMED[text] ?? "other";
}
var families = (value) => (value.match(COLOR) ?? []).map(familyOf);

// src/rules.ts
function px(value) {
  const m = /^(-?(?:\d+\.?\d*|\.\d+))(px|rem)?$/.exec(value.trim());
  if (!m || !m[2] && Number(m[1]) !== 0) return void 0;
  return Number(m[1]) * (m[2] === "rem" ? 16 : 1);
}
var decls = (source, ...props) => source.blocks.flatMap((block) => block.decls.filter((d) => props.includes(d.prop)).map((d) => ({ ...d, block })));
var utility = (name) => name.replace(/^(?:[^[\]:]+(?:\[[^\]]*\])?:|\[[^\]]*\]:)+/, "").replace(/^!/, "");
function classHits(source, pattern, message) {
  return source.classes.flatMap(({ names, offset }) => names.filter((n) => pattern.test(utility(n))).slice(0, 1).map((n) => ({ offset, message: message(n) })));
}
var repeated = (hits, min, message) => {
  const first = hits.toSorted((a, b) => a.offset - b.offset)[0];
  return first && hits.length >= min ? [{ offset: first.offset, message: message(hits.length) }] : [];
};
var plain = (hits) => hits.map(({ offset }) => ({ offset, message: "" }));
var tagText = (source, index) => {
  const tag = source.tags[index];
  const close = source.tags.slice(index + 1, index + 100).find((t) => t.closing && t.name === tag?.name);
  return tag && close ? source.text.slice(tag.end, close.offset).replace(/<[^<>]*>/g, " ") : "";
};
var headings = (source) => source.tags.flatMap((tag, index) => !tag.closing && /^h[1-6]$/i.test(tag.name) ? [{ tag, index, level: Number(tag.name[1]) }] : []);
var OVERUSED = ["inter", "roboto", "arial", "open sans", "poppins"];
var fontName = (name) => name.trim().replace(/^["']|["']$/g, "").toLowerCase();
var subject = (selector) => (selector.split(/[\s>+~]+/).at(-1) ?? "").replace(/::?[\w-]+(?:\([^)]*\))?/g, "").match(/[.#]?[\w-]+|\[[^\]]*\]/g) ?? [];
function hasFocusStyle(source, block) {
  return source.blocks.some((other) => {
    const visible = other.decls.some(({ prop, value }) => /^(?:outline(?:-style)?|box-shadow|border(?:-color|-bottom|-width)?|background(?:-color)?)$/.test(prop) && !/^(?:none|0|0px|transparent)$/.test(value));
    return visible && other.selectors.some((s) => {
      if (!/:focus(?:-visible|-within)?\b/.test(s)) return false;
      const tokens = subject(s);
      return tokens.every((t) => /^\w/.test(t)) || block.selectors.every((own) => tokens.every((t) => subject(own).includes(t)));
    });
  });
}
var RULES = [
  {
    id: "overused-font",
    summary: "The default typeface of generated pages is the first choice",
    check(source, { allowedFonts }) {
      const allowed = allowedFonts.map(fontName);
      const seen = /* @__PURE__ */ new Set();
      return source.blocks.filter((b) => !b.at.includes("@font-face")).flatMap((b) => b.decls).flatMap(({ prop, value, offset }) => {
        if (!/^(?:font-family|font|--font(?:-.+)?|\$font(?:-.+)?)$/.test(prop)) return [];
        const first = fontName((prop === "font" ? value.replace(/^.*?[\d.]+(?:px|r?em|%)(?:\s*\/\s*[\w.]+)?\s+/, "") : value).split(",")[0] ?? "");
        if (!OVERUSED.includes(first) || allowed.includes(first) || seen.has(first)) return [];
        seen.add(first);
        return [{ offset, message: `"${first}" is the first font. Pick a typeface for this product, or add it to allowedFonts when it is the brand font` }];
      });
    }
  },
  {
    id: "purple-gradient",
    summary: "A gradient made only of purple, blue and pink",
    check(source) {
      const message = "Purple, blue and pink gradient. Use one flat colour from the project's palette";
      const css = source.blocks.flatMap((b) => b.decls).filter(({ value }) => {
        if (!/gradient\(/i.test(value)) return false;
        const colors = families(value).filter((f) => f !== "gray");
        return colors.length > 1 && colors.includes("purple") && !colors.includes("other");
      });
      const tailwind = source.classes.filter(({ names }) => {
        const stops = names.map(utility).flatMap((n) => /^(?:from|via|to)-([a-z]+)-\d+/.exec(n)?.[1] ?? []);
        return stops.length > 1 && stops.some((s) => /^(?:purple|violet|indigo)$/.test(s)) && stops.every((s) => /^(?:purple|violet|indigo|blue|sky|pink|fuchsia)$/.test(s));
      });
      return [...css, ...tailwind].map(({ offset }) => ({ offset, message }));
    }
  },
  {
    id: "gradient-text",
    summary: "Text filled with a gradient",
    check(source) {
      const message = "Gradient text. Use a solid colour and let size or weight carry the emphasis";
      const css = source.blocks.flatMap((b) => {
        const clip = b.decls.find((d) => /^(?:-webkit-)?background-clip$/.test(d.prop) && d.value === "text");
        const clear = b.decls.some((d) => /^(?:color|-webkit-text-fill-color)$/.test(d.prop) && d.value === "transparent");
        return clip && clear ? [clip] : [];
      });
      const tailwind = source.classes.filter(({ names }) => ["bg-clip-text", "text-transparent"].every((n) => names.map(utility).includes(n)));
      return [...css, ...tailwind].map(({ offset }) => ({ offset, message }));
    }
  },
  {
    id: "default-indigo",
    summary: "The stock Tailwind indigo or violet is the accent colour",
    check(source) {
      const css = source.blocks.flatMap((b) => b.decls).filter((d) => !/gradient\(/.test(d.value) && /#(?:6366f1|4f46e5|8b5cf6|7c3aed)\b/i.test(d.value));
      const tailwind = classHits(source, /^(?:bg|text|border|ring)-(?:indigo|violet)-[567]00\b/, () => "");
      return repeated([...plain(css), ...tailwind], 1, (n) => `Stock indigo or violet as the accent (${n} ${n === 1 ? "place" : "places"}). Use the accent token of this product`);
    }
  },
  {
    id: "glow-shadow",
    summary: "A coloured glow around an element",
    check: (source) => decls(source, "box-shadow").filter(({ value }) => value.split(/,(?![^(]*\))/).some((layer) => {
      const [x, y, blur = 0] = layer.replace(/#[\da-f]+|\w+\([^)]*\)/gi, " ").split(/\s+/).flatMap((part) => px(part) ?? []);
      return x === 0 && y === 0 && blur >= 16 && families(layer).some((f) => f !== "gray");
    })).map(({ offset }) => ({ offset, message: "Coloured glow. Use a neutral shadow with a vertical offset, or a border" }))
  },
  {
    id: "side-stripe",
    summary: "A rounded card with a thick coloured stripe on one side",
    check: (source) => source.blocks.flatMap((b) => {
      const stripe = b.decls.find((d) => /^border-(?:left|right|inline-start|inline-end)$/.test(d.prop) && (px(d.value.split(/\s+/)[0] ?? "") ?? 0) >= 3 && !/transparent/.test(d.value));
      const rounded = b.decls.some((d) => d.prop === "border-radius" && !/^0\w*$/.test(d.value));
      return stripe && rounded ? [{ offset: stripe.offset, message: "Coloured side stripe on a rounded box. Show status with an icon and a word, or drop the stripe" }] : [];
    })
  },
  {
    id: "oversized-radius",
    summary: "Corner radius of 20px or more in four places or more",
    check(source) {
      const css = decls(source, "border-radius").filter(({ value }) => {
        const r = px(value) ?? 0;
        return r >= 20 && r < 100;
      });
      return repeated(
        [...plain(css), ...classHits(source, /^rounded-(?:3xl|4xl|\[(?:2\dpx|[3-9]\dpx|[2-5](?:\.\d+)?rem)\])$/, () => "")],
        4,
        (n) => `Corner radius of 20px or more in ${n} places. Keep it for one kind of element and scale the others down`
      );
    }
  },
  {
    id: "centered-everything",
    summary: "Centred text in six places or more",
    check: (source) => repeated(
      [...plain(decls(source, "text-align").filter((d) => d.value === "center")), ...classHits(source, /^text-center$/, () => "")],
      6,
      (n) => `Centred text in ${n} places. Align text to the start and centre only short, single messages`
    )
  },
  {
    id: "too-many-font-sizes",
    summary: "More than eight font sizes in one file",
    check(source) {
      const css = decls(source, "font-size").filter(({ value, block }) => px(value) !== void 0 && !block.at.includes("@media"));
      const tailwind = source.classes.flatMap(({ names, offset }) => names.map(utility).flatMap((n) => {
        const value = /^text-\[([\d.]+(?:px|rem))\]$/.exec(n)?.[1];
        return value ? [{ value, offset }] : [];
      }));
      const all = [...css, ...tailwind];
      const sizes = new Set(all.map((d) => px(d.value)));
      return sizes.size > 8 ? repeated(plain(all), 1, () => `${sizes.size} different font sizes. Reduce them to a scale of five or six steps`) : [];
    }
  },
  {
    id: "tiny-text",
    summary: "Text smaller than 12px",
    check: (source) => [
      ...decls(source, "font-size").flatMap(({ value, offset }) => {
        const s = px(value);
        return s && s < 12 ? [{ offset, value }] : [];
      }),
      ...source.classes.flatMap(({ names, offset }) => names.map(utility).flatMap((n) => {
        const value = /^text-\[([\d.]+(?:px|rem))\]$/.exec(n)?.[1];
        return value && (px(value) ?? 12) < 12 ? [{ offset, value }] : [];
      }))
    ].map(({ offset, value }) => ({ offset, message: `Text at ${value} is hard to read. Use 12px or more for labels and 16px for body text` }))
  },
  {
    id: "emoji-in-heading",
    summary: "Emoji inside a heading",
    check: (source) => headings(source).flatMap(({ tag, index }) => {
      const emoji = new RegExp("\\p{Emoji_Presentation}|\\p{Extended_Pictographic}\uFE0F", "u").exec(tagText(source, index))?.[0];
      return emoji ? [{ offset: tag.offset, message: `"${emoji}" in a heading. Remove it, or use an icon from the project's icon set` }] : [];
    })
  },
  {
    id: "placeholder-copy",
    summary: "Lorem ipsum left in the page",
    check: (source) => [...source.text.matchAll(/\blorem\s+ipsum\b/gi)].map((m) => ({ offset: m.index, message: "Lorem ipsum. Write the real text, or remove the element until there is some" }))
  },
  {
    id: "dead-link",
    summary: "A link that goes nowhere",
    check: (source) => source.tags.flatMap((tag) => {
      const href = tag.attrs.get("href");
      const value = href?.value.trim().replace(/^["']|["']$/g, "");
      return /^(?:a|A|Link)$/.test(tag.name) && href && (value === "#" || value === "" && href.literal || value?.startsWith("javascript:")) ? [{ offset: tag.offset, message: "This link goes nowhere. Add the address, or use a button when it starts an action" }] : [];
    })
  },
  {
    id: "heading-skip",
    summary: "A heading level is skipped",
    check: (source) => headings(source).flatMap(({ tag, level }, i, all) => {
      const before = all[i - 1]?.level;
      return before && level > before + 1 ? [{ offset: tag.offset, message: `h${level} follows h${before}. Use h${before + 1} and set its size in CSS` }] : [];
    })
  },
  {
    id: "img-missing-alt",
    summary: "An image without an alt attribute",
    check: (source) => source.tags.filter((t) => !t.closing && (t.name === "img" || t.name === "Image" && t.attrs.has("src")) && !t.attrs.has("alt") && !t.spread).map(({ offset }) => ({ offset, message: 'No alt attribute. Describe what the image adds, or write alt="" when it is decoration' }))
  },
  {
    id: "focus-removed",
    summary: "The focus outline is removed and nothing replaces it",
    check(source) {
      const message = "The focus outline is removed. Add a visible :focus-visible style for the same element";
      const css = decls(source, "outline", "outline-style").filter(({ value, block }) => /^(?:none|0|0px)$/.test(value) && !block.selectors.every((s) => /:not\(:focus-visible\)/.test(s)) && !hasFocusStyle(source, block));
      const tailwind = source.classes.filter(({ names }) => names.some((n) => /^(?:outline-none|outline-hidden)$/.test(utility(n))) && !names.some((n) => /focus(?:-visible|-within)?:/.test(n) && /^(?:ring|outline|border|bg|shadow|underline)/.test(utility(n)) && !/^(?:outline-none|outline-hidden|ring-0)$/.test(utility(n))));
      return [...css, ...tailwind].map(({ offset }) => ({ offset, message }));
    }
  },
  {
    id: "zoom-locked",
    summary: "The viewport tag stops people from zooming",
    check: (source) => source.tags.flatMap((tag) => {
      const content = tag.attrs.get("content")?.value ?? "";
      return tag.name.toLowerCase() === "meta" && tag.attrs.get("name")?.value === "viewport" && /user-scalable\s*=\s*(?:no|0)|maximum-scale\s*=\s*1(?:\.0*)?(?![\d.])/.test(content) ? [{ offset: tag.offset, message: "The page cannot be zoomed. Remove user-scalable and maximum-scale" }] : [];
    })
  },
  {
    id: "transition-all",
    summary: "A transition on every property",
    check: (source) => [
      ...decls(source, "transition", "transition-property").filter(({ value }) => /(?:^|[\s,])all\b/.test(value)),
      ...classHits(source, /^transition-all$/, () => "")
    ].map(({ offset }) => ({ offset, message: "The transition covers every property, layout included. Name the properties that change" }))
  },
  {
    id: "endless-motion",
    summary: "A looping animation without a reduced-motion alternative",
    check(source) {
      const message = "This animation never stops and ignores prefers-reduced-motion. Let it end, or switch it off in that media query";
      const css = /prefers-reduced-motion/.test(source.blocks.map((b) => b.at).join(" ")) ? [] : decls(source, "animation", "animation-iteration-count").filter(({ value }) => /\binfinite\b/.test(value));
      const tailwind = source.classes.filter(({ names }) => names.some((n) => /^animate-(?:bounce|pulse|ping)$/.test(utility(n)) && !n.includes("motion-safe:")) && !names.some((n) => n.includes("motion-reduce:")));
      return [...css, ...tailwind].map(({ offset }) => ({ offset, message }));
    }
  },
  {
    id: "z-index-race",
    summary: "A z-index of 999 or more",
    check: (source) => [
      ...decls(source, "z-index").filter(({ value }) => Number(value) >= 999).map(({ offset, value }) => ({ offset, value })),
      ...source.classes.flatMap(({ names, offset }) => names.map(utility).flatMap((n) => {
        const v = /^z-\[?(\d+)\]?$/.exec(n)?.[1];
        return v && Number(v) >= 999 ? [{ offset, value: v }] : [];
      }))
    ].map(({ offset, value }) => ({ offset, message: `z-index ${value}. Use a named scale with a few steps, or isolation: isolate on the parent` }))
  }
];

// src/source.ts
import { extname } from "node:path";
var CSS = [".css", ".scss"];
var JSX = [".jsx", ".tsx"];
var EXTENSIONS = [...CSS, ".html", ".htm", ...JSX, ".vue", ".svelte", ".astro"];
var isUiFile = (file) => EXTENSIONS.includes(extname(file).toLowerCase());
var spaces = (text) => text.replace(/[^\n]/g, " ");
function blank(text, open, close) {
  let out = "";
  let at = 0;
  for (; ; ) {
    const start = text.indexOf(open, at);
    const end = start < 0 ? -1 : text.indexOf(close, start + open.length);
    if (end < 0) return out + text.slice(at);
    out += text.slice(at, start) + spaces(text.slice(start, end + close.length));
    at = end + close.length;
  }
}
function closing(text, start) {
  const limit = Math.min(text.length, start + 2e4);
  let depth = 0;
  for (let i = start; i < limit; i++) {
    const c = text[i];
    if (c === '"' || c === "'" || c === "`") {
      const end = text.indexOf(c, i + 1);
      if (end < 0 || end >= limit) return limit;
      i = end;
    } else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return i + 1;
  }
  return limit;
}
function nest(parents, own) {
  if (parents.length === 0) return own;
  return parents.flatMap((p) => own.map((s) => s.includes("&") ? s.replaceAll("&", p) : `${p} ${s}`)).slice(0, 64);
}
function parseCss(css, base = 0, root = []) {
  const blocks = [];
  const stack = root.length ? [{ selectors: root, at: "", decls: [], offset: base }] : [];
  blocks.push(...stack);
  let start = 0;
  let parens = 0;
  const declare = (end) => {
    const piece = css.slice(start, end);
    const colon = piece.indexOf(":");
    const prop = piece.slice(0, Math.max(colon, 0)).trim().toLowerCase();
    const block = stack.at(-1);
    if (!block || !/^[$\w-]+$/.test(prop)) return;
    const value = piece.slice(colon + 1).replace(/!important/i, "").trim();
    if (value) block.decls.push({ prop, value, offset: base + start + piece.search(/\S/) });
  };
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (c === '"' || c === "'") {
      const end = css.indexOf(c, i + 1);
      if (end > 0) i = end;
    } else if (c === "(") parens++;
    else if (c === ")") parens = Math.max(0, parens - 1);
    else if (c === "#" && css[i + 1] === "{") i = closing(css, i + 1) - 1;
    else if (c === "{") {
      const prelude = css.slice(start, i).trim();
      const parent = stack.at(-1);
      const isAt = prelude.startsWith("@");
      const block = {
        selectors: isAt ? parent?.selectors ?? [] : nest(parent?.selectors ?? [], prelude.split(",").map((s) => s.trim())),
        at: [parent?.at, isAt ? prelude : ""].filter(Boolean).join(" "),
        decls: [],
        offset: base + start + Math.max(0, css.slice(start, i).search(/\S/))
      };
      blocks.push(block);
      stack.push(block);
      start = i + 1;
      parens = 0;
    } else if (c === "}") {
      declare(i);
      stack.pop();
      start = i + 1;
      parens = 0;
    } else if (c === ";" && parens === 0) {
      declare(i);
      start = i + 1;
    }
  }
  declare(css.length);
  return blocks;
}
function parseTags(text, base = 0, depth = 0) {
  const tags = [];
  let i = 0;
  while ((i = text.indexOf("<", i)) >= 0) {
    const offset = i++;
    const isClosing = text[i] === "/";
    if (isClosing) i++;
    const name = /[A-Za-z][\w.:-]*/y;
    name.lastIndex = i;
    const found = name.exec(text);
    if (!found) continue;
    i = name.lastIndex;
    const tag = { name: found[0], closing: isClosing, attrs: /* @__PURE__ */ new Map(), spread: false, offset: base + offset, end: 0 };
    while (i < text.length && text[i] !== ">" && text[i] !== "<") {
      const c = text[i] ?? "";
      if (c === "{") {
        const end2 = closing(text, i);
        const inner = text.slice(i + 1, end2 - 1).trim();
        if (inner.startsWith("...")) tag.spread = true;
        else if (/^\w+$/.test(inner)) tag.attrs.set(inner.toLowerCase(), { value: inner, offset: base + i, literal: false });
        i = end2;
        continue;
      }
      const key = /[^\s=<>/{}"']+/y;
      key.lastIndex = i;
      const match = key.exec(text);
      if (!match) {
        i++;
        continue;
      }
      const at = base + i;
      i = key.lastIndex;
      const equals = /\s*=\s*/y;
      equals.lastIndex = i;
      const plain2 = match[0].replace(/^(?:v-bind:|bind:|:)/, "").toLowerCase();
      if (!equals.exec(text)) {
        tag.attrs.set(plain2, { value: "", offset: at, literal: true });
        continue;
      }
      i = equals.lastIndex;
      const quote = text[i];
      let end;
      let value;
      if (quote === '"' || quote === "'") {
        end = text.indexOf(quote, i + 1);
        if (end < 0) return tags;
        value = text.slice(i + 1, end++);
      } else if (quote === "{") {
        end = closing(text, i);
        value = text.slice(i + 1, end - 1);
        if (depth < 8 && value.includes("<")) tags.push(...parseTags(value, base + i + 1, depth + 1));
      } else {
        end = i + Math.max(text.slice(i, i + 2e3).search(/[\s>]|$/), 0);
        value = text.slice(i, end);
      }
      const literal = quote !== "{" && plain2 === match[0].toLowerCase();
      tag.attrs.set(plain2, { value, offset: base + i + (quote === '"' || quote === "'" || quote === "{" ? 1 : 0), literal });
      i = end;
    }
    tag.end = base + i + 1;
    tags.push(tag);
  }
  return tags.sort((a, b) => a.offset - b.offset);
}
var strings = (code) => [...code.matchAll(/"([^"]*)"|'([^']*)'|`([^`]*)`/g)].map((m) => m[1] ?? m[2] ?? (m[3] ?? "").replace(/\$\{[^}]*\}/g, " ")).join(" ");
var UNITLESS = ["z-index", "opacity", "line-height", "font-weight", "flex", "order", "scale"];
function jsxStyle(tag, attr) {
  const decls2 = [];
  for (const m of attr.value.matchAll(/["']?([A-Za-z-]+)["']?\s*:\s*(?:"([^"]*)"|'([^']*)'|(-?[\d.]+))/g)) {
    const prop = (m[1] ?? "").replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    const number = m[4] && !UNITLESS.includes(prop) ? `${m[4]}px` : m[4];
    decls2.push({ prop, value: m[2] ?? m[3] ?? number ?? "", offset: attr.offset + m.index });
  }
  return { selectors: [tag.name], at: "", decls: decls2, offset: attr.offset };
}
function parse(file, raw) {
  const ext = extname(file).toLowerCase();
  const blocks = [];
  const inCss = (css) => {
    const clean2 = blank(css, "/*", "*/");
    return ext === ".scss" ? clean2.replace(/(^|\s)\/\/.*$/gm, spaces) : clean2;
  };
  if (CSS.includes(ext)) {
    const text2 = inCss(raw);
    return { file, text: text2, blocks: parseCss(text2), tags: [], classes: [] };
  }
  let text = blank(raw, "<!--", "-->");
  if (JSX.includes(ext)) text = blank(text, "/*", "*/").replace(/(^|\s)\/\/.*$/gm, spaces);
  if (ext === ".astro") text = text.replace(/^---\n[\s\S]*?\n---/, spaces);
  for (const name of ["style", "script"]) {
    const open = new RegExp(`<${name}\\b[^>]*>`, "gi");
    for (let m = open.exec(text); m; m = open.exec(text)) {
      const from = open.lastIndex;
      const rest = text.slice(from).search(new RegExp(`</${name}`, "i"));
      const end = rest < 0 ? -1 : from + rest;
      if (end < 0) break;
      const inner = text.slice(from, end);
      if (name === "style") blocks.push(...parseCss(inCss(inner.replace(/^\s*\{\s*`|`\s*\}\s*$/g, spaces)), from));
      text = text.slice(0, from) + spaces(inner) + text.slice(end);
      open.lastIndex = end;
    }
  }
  const tags = parseTags(text);
  const classes = [];
  for (const tag of tags) {
    const style = tag.attrs.get("style");
    if (style?.literal) blocks.push(...parseCss(style.value, style.offset, [tag.name]));
    else if (style) blocks.push(jsxStyle(tag, style));
    const names = ["class", "classname"].flatMap((key) => {
      const attr = tag.attrs.get(key);
      return attr ? (attr.literal ? attr.value : strings(attr.value)).split(/\s+/).filter(Boolean) : [];
    });
    if (names.length) classes.push({ names, offset: (tag.attrs.get("class") ?? tag.attrs.get("classname"))?.offset ?? tag.offset });
  }
  return { file, text, blocks, tags, classes };
}

// src/lint.ts
var UserError = class extends Error {
};
var CONFIG_NAME = ".design-vocab.json";
var MAX_BYTES = 1e6;
var SKIP_DIRS = /* @__PURE__ */ new Set(["node_modules", "dist", "build", "out", "coverage", "vendor"]);
var ids = new Set(RULES.map((r) => r.id));
function loadConfig(base, path) {
  const config = { allowedFonts: [], disabledRules: [], ignore: [], base };
  const file = path ?? join(base, CONFIG_NAME);
  if (!path && !existsSync(file)) return config;
  let data;
  try {
    data = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    throw new UserError(`Cannot read the config ${file}: ${error.message}`);
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) throw new UserError(`${file} must hold a JSON object`);
  for (const [key, value] of Object.entries(data)) {
    if (key !== "allowedFonts" && key !== "disabledRules" && key !== "ignore") throw new UserError(`${file}: unknown key "${key}". Known keys: allowedFonts, disabledRules, ignore`);
    if (!Array.isArray(value) || !value.every((v) => typeof v === "string")) throw new UserError(`${file}: "${key}" must be a list of strings`);
    config[key] = value;
  }
  const unknown = config.disabledRules.find((id) => !ids.has(id));
  if (unknown) throw new UserError(`${file}: unknown rule "${unknown}". Run the rules command for the list`);
  return { ...config, base: dirname(resolve(file)) };
}
var isInside = (folder, path) => {
  const rel = relative(folder, path);
  return rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
};
function lintText(file, raw, config, reportUnused = false) {
  const source = parse(file, raw);
  const starts = [0];
  for (let i = raw.indexOf("\n"); i >= 0; i = raw.indexOf("\n", i + 1)) starts.push(i + 1);
  const lineOf = (offset) => {
    let low = 0;
    let high = starts.length;
    while (high - low > 1) {
      const middle = low + high >> 1;
      if ((starts[middle] ?? 0) <= offset) low = middle;
      else high = middle;
    }
    return low + 1;
  };
  const disables = [...raw.matchAll(/design-vocab-disable-(next-line|file)[ \t]+([a-z-]+(?:[ \t]*,[ \t]*[a-z-]+)*)/g)].flatMap((m) => (m[2] ?? "").split(",").map((rule) => ({ rule: rule.trim().replace(/-+$/, ""), line: lineOf(m.index), whole: m[1] === "file", used: false })));
  const findings = [];
  for (const rule of RULES) {
    if (config.disabledRules.includes(rule.id)) continue;
    for (const { offset, message } of rule.check(source, config)) {
      const line = lineOf(offset);
      const off = disables.find((d) => d.rule === rule.id && (d.whole || d.line + 1 === line));
      if (off) off.used = true;
      else findings.push({ file, line, rule: rule.id, message });
    }
  }
  if (reportUnused) {
    for (const d of disables.filter((x) => !x.used)) {
      findings.push({ file, line: d.line, rule: "unused-disable", message: `This comment disables "${d.rule}", but ${ids.has(d.rule) ? "there is no such finding here" : "there is no such rule"}` });
    }
  }
  return findings.sort((a, b) => a.line - b.line);
}
function findFiles(paths, config, warn2) {
  const found = /* @__PURE__ */ new Set();
  const ignored = (path) => config.ignore.some((entry) => isInside(resolve(config.base, entry), resolve(path)));
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) {
      const path = join(dir, entry.name);
      if (ignored(path)) continue;
      if (entry.isDirectory() && !entry.name.startsWith(".") && !SKIP_DIRS.has(entry.name)) walk(path);
      else if (entry.isFile() && isUiFile(path) && !/\.min\.\w+$/.test(path)) found.add(path);
    }
  };
  for (const path of paths) {
    const stat = statSync(path, { throwIfNoEntry: false });
    if (!stat) throw new UserError(`${path} does not exist`);
    if (stat.isDirectory()) walk(path);
    else if (!isUiFile(path)) warn2(`skipped ${path}: not a UI file`);
    else if (!ignored(path)) found.add(path);
  }
  return [...found];
}
function lintFiles(files, config, warn2, reportUnused = false) {
  return files.flatMap((file) => {
    if (statSync(file).size > MAX_BYTES) {
      warn2(`skipped ${file}: larger than 1 MB`);
      return [];
    }
    return lintText(file, readFileSync(file, "utf8"), config, reportUnused);
  });
}

// src/hook.ts
function repoRoot(from) {
  for (let dir = resolve2(from); ; dir = dirname2(dir)) {
    if (existsSync2(join2(dir, ".git"))) return dir;
    if (dirname2(dir) === dir) return void 0;
  }
}
function runHook(input, cwd) {
  let data;
  try {
    data = JSON.parse(input);
  } catch {
    throw new UserError("The hook expects the JSON input of a Claude Code PostToolUse hook on stdin");
  }
  const path = data?.tool_input?.file_path;
  if (typeof path !== "string" || !isUiFile(path)) return [];
  const start = typeof data?.cwd === "string" && existsSync2(data.cwd) ? data.cwd : cwd;
  const root = repoRoot(realpathSync(start));
  const file = resolve2(start, path);
  if (!root || !statSync2(file, { throwIfNoEntry: false })?.isFile()) return [];
  const real = realpathSync(file);
  if (!isInside(root, real) || !isUiFile(real) || relative2(root, real).split(/[\\/]/).includes("node_modules")) return [];
  const config = loadConfig(root);
  return lintFiles(findFiles([real], config, () => {
  }), config, () => {
  }).map((f) => ({ ...f, file: relative2(root, real) }));
}

// src/install.ts
import { copyFileSync, globSync, lstatSync, mkdirSync, readFileSync as readFileSync2, statSync as statSync3 } from "node:fs";
import { dirname as dirname3, join as join3, resolve as resolve3 } from "node:path";
function skillFolder() {
  const here = import.meta.dirname;
  const found = [join3(here, ".."), join3(here, "../skills/design-vocabulary")].find((dir) => statSync3(join3(dir, "SKILL.md"), { throwIfNoEntry: false }));
  if (!found) throw new UserError("The skill files are missing next to this script");
  return resolve3(found);
}
function plan(target, force, source = skillFolder()) {
  const root = join3(target, "design-vocabulary");
  return globSync("**/*", { cwd: source }).filter((f) => statSync3(join3(source, f)).isFile()).sort().map((file) => {
    const from = join3(source, file);
    const path = join3(root, file);
    for (let part = path; part.length >= root.length; part = dirname3(part)) {
      const stat = lstatSync(part, { throwIfNoEntry: false });
      if (stat?.isSymbolicLink()) throw new UserError(`${part} is a symlink. Remove it, or choose another folder with --dir`);
      if (stat && (part === path ? !stat.isFile() : !stat.isDirectory())) throw new UserError(`${part} is in the way`);
    }
    const existing = statSync3(path, { throwIfNoEntry: false });
    if (!existing) return { action: "create", path, from };
    if (readFileSync2(path).equals(readFileSync2(from))) return { action: "same", path, from };
    return { action: force ? "replace" : "keep", path, from };
  });
}
function apply(steps) {
  const writes = steps.filter((s) => s.action === "create" || s.action === "replace");
  for (const { path, from } of writes) {
    mkdirSync(dirname3(path), { recursive: true });
    copyFileSync(from, path);
  }
  return writes.length;
}

// src/cli.ts
var HELP = `design-vocab: an offline linter for generic-looking CSS, HTML and JSX

  design-vocab lint <path...>   check files and folders
      --json                    print the findings as JSON
      --github                  print GitHub Actions warnings
      --config <file>           use this config instead of ./.design-vocab.json
      --report-unused-disables  also report disable comments that match nothing
  design-vocab rules            list the rules
  design-vocab install          show which skill files would be copied
      --dir <folder>            the skills folder (default: .claude/skills)
      --yes                     copy them
      --force                   also replace files that differ
  design-vocab hook             check the file named in a Claude Code hook input (stdin)

Exit codes: 0 no findings, 2 findings, 1 wrong use or unreadable input.`;
var warn = (text) => console.error(`design-vocab: ${text}`);
var clean = (text) => text.replace(/[\u0000-\u001f\u007f-\u009f]/g, "?");
var toText = ({ file, line, rule, message }) => `${clean(file)}:${line}  ${rule}  ${clean(message)}`;
var escape = (text) => text.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
var toGithub = ({ file, line, rule, message }) => `::warning file=${escape(file).replace(/:/g, "%3A").replace(/,/g, "%2C")},line=${line},title=${rule}::${escape(message)}`;
function noExtra(args) {
  if (args.length) throw new UserError(`unexpected argument "${args[0]}"`);
}
function lint(args) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: { json: { type: "boolean" }, github: { type: "boolean" }, config: { type: "string" }, "report-unused-disables": { type: "boolean" } }
  });
  if (!positionals.length) throw new UserError("lint needs at least one file or folder");
  if (values.json && values.github) throw new UserError("use --json or --github, not both");
  const config = loadConfig(process.cwd(), values.config);
  const files = findFiles(positionals, config, warn);
  const findings = lintFiles(files, config, warn, values["report-unused-disables"]);
  if (values.json) console.log(JSON.stringify({ files: files.length, findings }, null, 2));
  else {
    for (const finding of findings) console.log(values.github ? toGithub(finding) : toText(finding));
    const count = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
    if (!values.github) console.log(`${findings.length ? "\n" : ""}${count(findings.length, "finding")} in ${count(files.length, "UI file")}`);
  }
  return findings.length ? 2 : 0;
}
function install(args) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: { dir: { type: "string", default: join4(".claude", "skills") }, yes: { type: "boolean" }, force: { type: "boolean", default: false } }
  });
  noExtra(positionals);
  const steps = plan(values.dir, values.force);
  for (const { action, path } of steps) console.log(`${(action === "keep" ? "changed" : action).padEnd(8)}${path}`);
  const kept = steps.filter((s) => s.action === "keep").length;
  if (kept) {
    warn(`${kept} file(s) differ from this version, so nothing was written. Use --force to replace them`);
    return 1;
  }
  if (!values.yes) console.log("\nNothing was written. Run again with --yes to copy these files.");
  else console.log(`
${apply(steps)} file(s) written.`);
  return 0;
}
function hook(args) {
  noExtra(args);
  const findings = runHook(readFileSync3(0, "utf8"), process.cwd());
  if (!findings.length) return 0;
  console.error(`${findings.map(toText).join("\n")}
The fix for each rule is in reference/slop-tells.md of the design-vocabulary skill.`);
  return 2;
}
function main([command, ...args]) {
  if (command === "lint") return lint(args);
  if (command === "install") return install(args);
  if (command === "hook") return hook(args);
  if (command === "rules") {
    noExtra(args);
    for (const { id, summary } of RULES) console.log(`${id.padEnd(22)}${summary}`);
    return 0;
  }
  if (command === "--help" || command === "-h" || command === "help") {
    console.log(HELP);
    return 0;
  }
  throw new UserError(command ? `unknown command "${command}". See --help` : "a command is missing. See --help");
}
try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  warn(error.message);
  process.exitCode = 1;
}
