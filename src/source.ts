// Turns one UI file into CSS blocks, tags and class lists that the rules can read.
// This is a small tolerant scanner, not a full parser: broken input gives fewer results, never a crash.
import { extname } from "node:path";

export interface Decl { prop: string; value: string; offset: number }
export interface Block { selectors: string[]; at: string; decls: Decl[]; offset: number }
export interface Attr { value: string; offset: number; literal: boolean }
export interface Tag { name: string; closing: boolean; attrs: Map<string, Attr>; spread: boolean; offset: number; end: number }
export interface ClassList { names: string[]; offset: number }
export interface Source { file: string; text: string; blocks: Block[]; tags: Tag[]; classes: ClassList[] }

const CSS = [".css", ".scss"];
const JSX = [".jsx", ".tsx"];
export const EXTENSIONS = [...CSS, ".html", ".htm", ...JSX, ".vue", ".svelte", ".astro"];
export const isUiFile = (file: string): boolean => EXTENSIONS.includes(extname(file).toLowerCase());

const spaces = (text: string): string => text.replace(/[^\n]/g, " ");

/** Replaces everything from `open` to `close` with spaces, so that offsets and line numbers stay right. */
function blank(text: string, open: string, close: string): string {
  let out = "";
  let at = 0;
  for (;;) {
    const start = text.indexOf(open, at);
    const end = start < 0 ? -1 : text.indexOf(close, start + open.length);
    if (end < 0) return out + text.slice(at);
    out += text.slice(at, start) + spaces(text.slice(start, end + close.length));
    at = end + close.length;
  }
}

/** Returns the index after the bracket that closes the one at `start`. Skips strings. */
function closing(text: string, start: number): number {
  const limit = Math.min(text.length, start + 20_000);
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

/** Combines a nested selector with its parents, the way SCSS and CSS nesting do. */
function nest(parents: string[], own: string[]): string[] {
  if (parents.length === 0) return own;
  return parents.flatMap((p) => own.map((s) => (s.includes("&") ? s.replaceAll("&", p) : `${p} ${s}`))).slice(0, 64);
}

export function parseCss(css: string, base = 0, root: string[] = []): Block[] {
  const blocks: Block[] = [];
  const stack: Block[] = root.length ? [{ selectors: root, at: "", decls: [], offset: base }] : [];
  blocks.push(...stack);
  let start = 0;
  let parens = 0;
  const declare = (end: number): void => {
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
      const block: Block = {
        selectors: isAt ? (parent?.selectors ?? []) : nest(parent?.selectors ?? [], prelude.split(",").map((s) => s.trim())),
        at: [parent?.at, isAt ? prelude : ""].filter(Boolean).join(" "),
        decls: [],
        offset: base + start + Math.max(0, css.slice(start, i).search(/\S/)),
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

function parseTags(text: string, base = 0, depth = 0): Tag[] {
  const tags: Tag[] = [];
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
    const tag: Tag = { name: found[0], closing: isClosing, attrs: new Map(), spread: false, offset: base + offset, end: 0 };
    while (i < text.length && text[i] !== ">" && text[i] !== "<") {
      const c = text[i] ?? "";
      if (c === "{") {
        const end = closing(text, i);
        const inner = text.slice(i + 1, end - 1).trim();
        if (inner.startsWith("...")) tag.spread = true;
        else if (/^\w+$/.test(inner)) tag.attrs.set(inner.toLowerCase(), { value: inner, offset: base + i, literal: false });
        i = end;
        continue;
      }
      const key = /[^\s=<>/{}"']+/y;
      key.lastIndex = i;
      const match = key.exec(text);
      if (!match) { i++; continue; }
      const at = base + i;
      i = key.lastIndex;
      const equals = /\s*=\s*/y;
      equals.lastIndex = i;
      // `:alt`, `v-bind:alt` and `bind:alt` hold code; the rules look for the plain name.
      const plain = match[0].replace(/^(?:v-bind:|bind:|:)/, "").toLowerCase();
      if (!equals.exec(text)) {
        tag.attrs.set(plain, { value: "", offset: at, literal: true });
        continue;
      }
      i = equals.lastIndex;
      const quote = text[i];
      let end: number;
      let value: string;
      if (quote === '"' || quote === "'") {
        end = text.indexOf(quote, i + 1);
        if (end < 0) return tags;
        value = text.slice(i + 1, end++);
      } else if (quote === "{") {
        end = closing(text, i);
        value = text.slice(i + 1, end - 1);
        if (depth < 8 && value.includes("<")) tags.push(...parseTags(value, base + i + 1, depth + 1));
      } else {
        end = i + Math.max(text.slice(i, i + 2000).search(/[\s>]|$/), 0);
        value = text.slice(i, end);
      }
      const literal = quote !== "{" && plain === match[0].toLowerCase();
      tag.attrs.set(plain, { value, offset: base + i + (quote === '"' || quote === "'" || quote === "{" ? 1 : 0), literal });
      i = end;
    }
    tag.end = base + i + 1;
    tags.push(tag);
  }
  return tags.sort((a, b) => a.offset - b.offset);
}

const strings = (code: string): string =>
  [...code.matchAll(/"([^"]*)"|'([^']*)'|`([^`]*)`/g)].map((m) => m[1] ?? m[2] ?? (m[3] ?? "").replace(/\$\{[^}]*\}/g, " ")).join(" ");

const UNITLESS = ["z-index", "opacity", "line-height", "font-weight", "flex", "order", "scale"];

function jsxStyle(tag: Tag, attr: Attr): Block {
  const decls: Decl[] = [];
  for (const m of attr.value.matchAll(/["']?([A-Za-z-]+)["']?\s*:\s*(?:"([^"]*)"|'([^']*)'|(-?[\d.]+))/g)) {
    const prop = (m[1] ?? "").replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    const number = m[4] && !UNITLESS.includes(prop) ? `${m[4]}px` : m[4];
    decls.push({ prop, value: m[2] ?? m[3] ?? number ?? "", offset: attr.offset + m.index });
  }
  return { selectors: [tag.name], at: "", decls, offset: attr.offset };
}

export function parse(file: string, raw: string): Source {
  const ext = extname(file).toLowerCase();
  const blocks: Block[] = [];
  const inCss = (css: string): string => {
    const clean = blank(css, "/*", "*/");
    return ext === ".scss" ? clean.replace(/(^|\s)\/\/.*$/gm, spaces) : clean;
  };
  if (CSS.includes(ext)) {
    const text = inCss(raw);
    return { file, text, blocks: parseCss(text), tags: [], classes: [] };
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
      // A JSX style element holds its CSS in a template string: {`...`}
      if (name === "style") blocks.push(...parseCss(inCss(inner.replace(/^\s*\{\s*`|`\s*\}\s*$/g, spaces)), from));
      text = text.slice(0, from) + spaces(inner) + text.slice(end);
      open.lastIndex = end;
    }
  }
  const tags = parseTags(text);
  const classes: ClassList[] = [];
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
