// The lint rules. Each one returns the places where a file shows the pattern.
// Every id has a section with the reason and the fix in skills/design-vocabulary/reference/slop-tells.md.
import { families } from "./color.ts";
import type { Block, Decl, Source } from "./source.ts";

export interface Hit { offset: number; message: string }
export interface Options { allowedFonts: string[] }
export interface Rule { id: string; summary: string; check(source: Source, options: Options): Hit[] }

/** 16px per rem, the browser default. Other units depend on context, so they give undefined. */
function px(value: string): number | undefined {
  const m = /^(-?(?:\d+\.?\d*|\.\d+))(px|rem)?$/.exec(value.trim());
  if (!m || (!m[2] && Number(m[1]) !== 0)) return undefined;
  return Number(m[1]) * (m[2] === "rem" ? 16 : 1);
}
const decls = (source: Source, ...props: string[]): (Decl & { block: Block })[] =>
  source.blocks.flatMap((block) => block.decls.filter((d) => props.includes(d.prop)).map((d) => ({ ...d, block })));

/** `md:hover:!z-[9999]` becomes `z-[9999]`. */
const utility = (name: string): string => name.replace(/^(?:[^[\]:]+(?:\[[^\]]*\])?:|\[[^\]]*\]:)+/, "").replace(/^!/, "");

function classHits(source: Source, pattern: RegExp, message: (name: string) => string): Hit[] {
  return source.classes.flatMap(({ names, offset }) =>
    names.filter((n) => pattern.test(utility(n))).slice(0, 1).map((n) => ({ offset, message: message(n) })));
}
/** For patterns that only matter when they repeat: one finding at the first place. */
const repeated = (hits: Hit[], min: number, message: (count: number) => string): Hit[] => {
  const first = hits.toSorted((a, b) => a.offset - b.offset)[0];
  return first && hits.length >= min ? [{ offset: first.offset, message: message(hits.length) }] : [];
};
const plain = (hits: { offset: number }[]): Hit[] => hits.map(({ offset }) => ({ offset, message: "" }));
const tagText = (source: Source, index: number): string => {
  const tag = source.tags[index];
  const close = source.tags.slice(index + 1, index + 100).find((t) => t.closing && t.name === tag?.name);
  return tag && close ? source.text.slice(tag.end, close.offset).replace(/<[^<>]*>/g, " ") : "";
};
const headings = (source: Source) =>
  source.tags.flatMap((tag, index) => (!tag.closing && /^h[1-6]$/i.test(tag.name) ? [{ tag, index, level: Number(tag.name[1]) }] : []));

const OVERUSED = ["inter", "roboto", "arial", "open sans", "poppins"];
const fontName = (name: string): string => name.trim().replace(/^["']|["']$/g, "").toLowerCase();

/** The simple selectors of the last compound without pseudo-classes: `.nav a.link:hover` gives [`a`, `.link`]. */
const subject = (selector: string): string[] =>
  (selector.split(/[\s>+~]+/).at(-1) ?? "").replace(/::?[\w-]+(?:\([^)]*\))?/g, "").match(/[.#]?[\w-]+|\[[^\]]*\]/g) ?? [];

function hasFocusStyle(source: Source, block: Block): boolean {
  return source.blocks.some((other) => {
    const visible = other.decls.some(({ prop, value }) =>
      /^(?:outline(?:-style)?|box-shadow|border(?:-color|-bottom|-width)?|background(?:-color)?)$/.test(prop) && !/^(?:none|0|0px|transparent)$/.test(value));
    return visible && other.selectors.some((s) => {
      if (!/:focus(?:-visible|-within)?\b/.test(s)) return false;
      const tokens = subject(s);
      // An element or global focus style can cover any class, so it counts for all.
      return tokens.every((t) => /^\w/.test(t)) || block.selectors.every((own) => tokens.every((t) => subject(own).includes(t)));
    });
  });
}

export const RULES: Rule[] = [
  {
    id: "overused-font", summary: "The default typeface of generated pages is the first choice",
    check(source, { allowedFonts }) {
      const allowed = allowedFonts.map(fontName);
      const seen = new Set<string>();
      return source.blocks.filter((b) => !b.at.includes("@font-face")).flatMap((b) => b.decls).flatMap(({ prop, value, offset }) => {
        if (!/^(?:font-family|font|--font(?:-.+)?|\$font(?:-.+)?)$/.test(prop)) return [];
        const first = fontName((prop === "font" ? value.replace(/^.*?[\d.]+(?:px|r?em|%)(?:\s*\/\s*[\w.]+)?\s+/, "") : value).split(",")[0] ?? "");
        if (!OVERUSED.includes(first) || allowed.includes(first) || seen.has(first)) return [];
        seen.add(first);
        return [{ offset, message: `"${first}" is the first font. Pick a typeface for this product, or add it to allowedFonts when it is the brand font` }];
      });
    },
  },
  {
    id: "purple-gradient", summary: "A gradient made only of purple, blue and pink",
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
    },
  },
  {
    id: "gradient-text", summary: "Text filled with a gradient",
    check(source) {
      const message = "Gradient text. Use a solid colour and let size or weight carry the emphasis";
      const css = source.blocks.flatMap((b) => {
        const clip = b.decls.find((d) => /^(?:-webkit-)?background-clip$/.test(d.prop) && d.value === "text");
        const clear = b.decls.some((d) => /^(?:color|-webkit-text-fill-color)$/.test(d.prop) && d.value === "transparent");
        return clip && clear ? [clip] : [];
      });
      const tailwind = source.classes.filter(({ names }) => ["bg-clip-text", "text-transparent"].every((n) => names.map(utility).includes(n)));
      return [...css, ...tailwind].map(({ offset }) => ({ offset, message }));
    },
  },
  {
    id: "default-indigo", summary: "The stock Tailwind indigo or violet is the accent colour",
    check(source) {
      const css = source.blocks.flatMap((b) => b.decls).filter((d) => !/gradient\(/.test(d.value) && /#(?:6366f1|4f46e5|8b5cf6|7c3aed)\b/i.test(d.value));
      const tailwind = classHits(source, /^(?:bg|text|border|ring)-(?:indigo|violet)-[567]00\b/, () => "");
      return repeated([...plain(css), ...tailwind], 1, (n) => `Stock indigo or violet as the accent (${n} ${n === 1 ? "place" : "places"}). Use the accent token of this product`);
    },
  },
  {
    id: "glow-shadow", summary: "A coloured glow around an element",
    check: (source) => decls(source, "box-shadow").filter(({ value }) =>
      value.split(/,(?![^(]*\))/).some((layer) => {
        const [x, y, blur = 0] = layer.replace(/#[\da-f]+|\w+\([^)]*\)/gi, " ").split(/\s+/).flatMap((part) => px(part) ?? []);
        return x === 0 && y === 0 && blur >= 16 && families(layer).some((f) => f !== "gray");
      })).map(({ offset }) => ({ offset, message: "Coloured glow. Use a neutral shadow with a vertical offset, or a border" })),
  },
  {
    id: "side-stripe", summary: "A rounded card with a thick coloured stripe on one side",
    check: (source) => source.blocks.flatMap((b) => {
      const stripe = b.decls.find((d) => /^border-(?:left|right|inline-start|inline-end)$/.test(d.prop) && (px(d.value.split(/\s+/)[0] ?? "") ?? 0) >= 3 && !/transparent/.test(d.value));
      const rounded = b.decls.some((d) => d.prop === "border-radius" && !/^0\w*$/.test(d.value));
      return stripe && rounded ? [{ offset: stripe.offset, message: "Coloured side stripe on a rounded box. Show status with an icon and a word, or drop the stripe" }] : [];
    }),
  },
  {
    id: "oversized-radius", summary: "Corner radius of 20px or more in four places or more",
    check(source) {
      const css = decls(source, "border-radius").filter(({ value }) => { const r = px(value) ?? 0; return r >= 20 && r < 100; });
      return repeated([...plain(css), ...classHits(source, /^rounded-(?:3xl|4xl|\[(?:2\dpx|[3-9]\dpx|[2-5](?:\.\d+)?rem)\])$/, () => "")], 4,
        (n) => `Corner radius of 20px or more in ${n} places. Keep it for one kind of element and scale the others down`);
    },
  },
  {
    id: "centered-everything", summary: "Centred text in six places or more",
    check: (source) => repeated([...plain(decls(source, "text-align").filter((d) => d.value === "center")), ...classHits(source, /^text-center$/, () => "")], 6,
      (n) => `Centred text in ${n} places. Align text to the start and centre only short, single messages`),
  },
  {
    id: "too-many-font-sizes", summary: "More than eight font sizes in one file",
    check(source) {
      const css = decls(source, "font-size").filter(({ value, block }) => px(value) !== undefined && !block.at.includes("@media"));
      const tailwind = source.classes.flatMap(({ names, offset }) => names.map(utility).flatMap((n) => {
        const value = /^text-\[([\d.]+(?:px|rem))\]$/.exec(n)?.[1];
        return value ? [{ value, offset }] : [];
      }));
      const all = [...css, ...tailwind];
      const sizes = new Set(all.map((d) => px(d.value)));
      return sizes.size > 8 ? repeated(plain(all), 1, () => `${sizes.size} different font sizes. Reduce them to a scale of five or six steps`) : [];
    },
  },
  {
    id: "tiny-text", summary: "Text smaller than 12px",
    check: (source) => [
      ...decls(source, "font-size").flatMap(({ value, offset }) => { const s = px(value); return s && s < 12 ? [{ offset, value }] : []; }),
      ...source.classes.flatMap(({ names, offset }) => names.map(utility).flatMap((n) => {
        const value = /^text-\[([\d.]+(?:px|rem))\]$/.exec(n)?.[1];
        return value && (px(value) ?? 12) < 12 ? [{ offset, value }] : [];
      })),
    ].map(({ offset, value }) => ({ offset, message: `Text at ${value} is hard to read. Use 12px or more for labels and 16px for body text` })),
  },
  {
    id: "emoji-in-heading", summary: "Emoji inside a heading",
    check: (source) => headings(source).flatMap(({ tag, index }) => {
      const emoji = /\p{Emoji_Presentation}|\p{Extended_Pictographic}️/u.exec(tagText(source, index))?.[0];
      return emoji ? [{ offset: tag.offset, message: `"${emoji}" in a heading. Remove it, or use an icon from the project's icon set` }] : [];
    }),
  },
  {
    id: "placeholder-copy", summary: "Lorem ipsum left in the page",
    check: (source) => [...source.text.matchAll(/\blorem\s+ipsum\b/gi)].map((m) => ({ offset: m.index, message: "Lorem ipsum. Write the real text, or remove the element until there is some" })),
  },
  {
    id: "dead-link", summary: "A link that goes nowhere",
    check: (source) => source.tags.flatMap((tag) => {
      const href = tag.attrs.get("href");
      const value = href?.value.trim().replace(/^["']|["']$/g, "");
      return /^(?:a|A|Link)$/.test(tag.name) && href && (value === "#" || (value === "" && href.literal) || value?.startsWith("javascript:"))
        ? [{ offset: tag.offset, message: "This link goes nowhere. Add the address, or use a button when it starts an action" }] : [];
    }),
  },
  {
    id: "heading-skip", summary: "A heading level is skipped",
    check: (source) => headings(source).flatMap(({ tag, level }, i, all) => {
      const before = all[i - 1]?.level;
      return before && level > before + 1 ? [{ offset: tag.offset, message: `h${level} follows h${before}. Use h${before + 1} and set its size in CSS` }] : [];
    }),
  },
  {
    id: "img-missing-alt", summary: "An image without an alt attribute",
    check: (source) => source.tags.filter((t) => !t.closing && (t.name === "img" || (t.name === "Image" && t.attrs.has("src"))) && !t.attrs.has("alt") && !t.spread)
      .map(({ offset }) => ({ offset, message: 'No alt attribute. Describe what the image adds, or write alt="" when it is decoration' })),
  },
  {
    id: "focus-removed", summary: "The focus outline is removed and nothing replaces it",
    check(source) {
      const message = "The focus outline is removed. Add a visible :focus-visible style for the same element";
      const css = decls(source, "outline", "outline-style").filter(({ value, block }) =>
        /^(?:none|0|0px)$/.test(value) && !block.selectors.every((s) => /:not\(:focus-visible\)/.test(s)) && !hasFocusStyle(source, block));
      const tailwind = source.classes.filter(({ names }) =>
        names.some((n) => /^(?:outline-none|outline-hidden)$/.test(utility(n))) &&
        !names.some((n) => /focus(?:-visible|-within)?:/.test(n) && /^(?:ring|outline|border|bg|shadow|underline)/.test(utility(n)) && !/^(?:outline-none|outline-hidden|ring-0)$/.test(utility(n))));
      return [...css, ...tailwind].map(({ offset }) => ({ offset, message }));
    },
  },
  {
    id: "zoom-locked", summary: "The viewport tag stops people from zooming",
    check: (source) => source.tags.flatMap((tag) => {
      const content = tag.attrs.get("content")?.value ?? "";
      return tag.name.toLowerCase() === "meta" && tag.attrs.get("name")?.value === "viewport" && /user-scalable\s*=\s*(?:no|0)|maximum-scale\s*=\s*1(?:\.0*)?(?![\d.])/.test(content)
        ? [{ offset: tag.offset, message: "The page cannot be zoomed. Remove user-scalable and maximum-scale" }] : [];
    }),
  },
  {
    id: "transition-all", summary: "A transition on every property",
    check: (source) => [
      ...decls(source, "transition", "transition-property").filter(({ value }) => /(?:^|[\s,])all\b/.test(value)),
      ...classHits(source, /^transition-all$/, () => ""),
    ].map(({ offset }) => ({ offset, message: "The transition covers every property, layout included. Name the properties that change" })),
  },
  {
    id: "endless-motion", summary: "A looping animation without a reduced-motion alternative",
    check(source) {
      const message = "This animation never stops and ignores prefers-reduced-motion. Let it end, or switch it off in that media query";
      const css = /prefers-reduced-motion/.test(source.blocks.map((b) => b.at).join(" ")) ? []
        : decls(source, "animation", "animation-iteration-count").filter(({ value }) => /\binfinite\b/.test(value));
      const tailwind = source.classes.filter(({ names }) => names.some((n) => /^animate-(?:bounce|pulse|ping)$/.test(utility(n)) && !n.includes("motion-safe:")) && !names.some((n) => n.includes("motion-reduce:")));
      return [...css, ...tailwind].map(({ offset }) => ({ offset, message }));
    },
  },
  {
    id: "z-index-race", summary: "A z-index of 999 or more",
    check: (source) => [
      ...decls(source, "z-index").filter(({ value }) => Number(value) >= 999).map(({ offset, value }) => ({ offset, value })),
      ...source.classes.flatMap(({ names, offset }) => names.map(utility).flatMap((n) => { const v = /^z-\[?(\d+)\]?$/.exec(n)?.[1]; return v && Number(v) >= 999 ? [{ offset, value: v }] : []; })),
    ].map(({ offset, value }) => ({ offset, message: `z-index ${value}. Use a named scale with a few steps, or isolation: isolate on the parent` })),
  },
];
