// One sample that each rule must flag and one close relative that it must leave alone.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { type Config, lintText } from "../src/lint.ts";
import { RULES } from "../src/rules.ts";

const config: Config = { allowedFonts: [], disabledRules: [], ignore: [], base: "." };
const run = (file: string, text: string, options = config) => lintText(file, text, options);
const times = (n: number, line: (i: number) => string): string => Array.from({ length: n }, (_, i) => line(i)).join("\n");

type Sample = [file: string, text: string];
const SAMPLES: Record<string, { bad: Sample[]; good: Sample[] }> = {
  "overused-font": {
    bad: [["a.css", 'body { font-family: "Inter", sans-serif }'], ["a.css", "body { font: 400 16px/1.5 Roboto, sans-serif }"], ["a.css", ":root { --font-sans: Inter, sans-serif }"]],
    good: [["a.css", "body { font-family: Figtree, Arial, sans-serif }"], ["a.css", '@font-face { font-family: "Inter"; src: url(a.woff2) }'], ["a.css", "/* body { font-family: Inter } */"]],
  },
  "purple-gradient": {
    bad: [["a.css", ".a { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) }"], ["a.css", ".a { background: linear-gradient(oklch(0.5 0.2 295), oklch(0.6 0.2 260)) }"], ["a.jsx", '<div className="bg-gradient-to-r from-purple-500 to-pink-500" />']],
    good: [["a.css", ".a { background: linear-gradient(#7c2d12, #f59e0b) }"], ["a.css", ".a { background: linear-gradient(#764ba2, transparent) }"], ["a.jsx", '<div className="from-purple-500 to-orange-400" />']],
  },
  "gradient-text": {
    bad: [["a.css", ".a { -webkit-background-clip: text; color: transparent }"], ["a.jsx", '<b className={cn("bg-clip-text", "text-transparent")} />']],
    good: [["a.css", ".a { background-clip: padding-box; color: transparent }"]],
  },
  "default-indigo": { bad: [["a.css", ".a { color: #4F46E5 }"], ["a.html", '<a class="hover:bg-indigo-600">x</a>']], good: [["a.css", ".a { color: #4f46e0 }"], ["a.html", '<a class="bg-indigo-50">x</a>']] },
  "glow-shadow": { bad: [["a.css", ".a { box-shadow: 0 0 40px rgba(168, 85, 247, 0.5) }"]], good: [["a.css", ".a { box-shadow: 0 8px 24px rgb(0 0 0 / 0.1) }"], ["a.css", ".a { box-shadow: 0 0 0 3px #2563eb }"]] },
  "side-stripe": { bad: [["a.css", ".a { border-left: 4px solid #2563eb; border-radius: 8px }"]], good: [["a.css", "blockquote { border-left: 4px solid #ccc }"], ["a.css", ".a { border-left: 1px solid #ccc; border-radius: 8px }"]] },
  "oversized-radius": { bad: [["a.css", times(4, (i) => `.a${i} { border-radius: 1.5rem }`)]], good: [["a.css", times(6, (i) => `.a${i} { border-radius: 999px }`)], ["a.css", times(3, (i) => `.a${i} { border-radius: 24px }`)]] },
  "centered-everything": { bad: [["a.html", times(6, () => '<p class="text-center">x</p>')]], good: [["a.html", times(5, () => '<p style="text-align: center">x</p>')]] },
  "too-many-font-sizes": { bad: [["a.css", times(9, (i) => `.a${i} { font-size: ${12 + i}px }`)]], good: [["a.css", times(12, (i) => `.a${i} { font-size: ${12 + (i % 6) * 4}px }`)]] },
  "tiny-text": { bad: [["a.css", ".a { font-size: 0.6875rem }"], ["a.jsx", "<p style={{ fontSize: 10 }} />"], ["a.jsx", '<p className="text-[11px]" />']], good: [["a.css", ".a { font-size: 12px }"], ["a.css", ".a { font-size: 0 }"], ["a.css", ".a { font-size: 0.8em }"]] },
  "emoji-in-heading": { bad: [["a.html", "<h2><span>\u{1F680}</span> Launch</h2>"]], good: [["a.html", "<h2>Acme™ 2 × 3 → 6</h2><p>\u{1F680}</p>"]] },
  "placeholder-copy": { bad: [["a.html", "<p>Lorem ipsum dolor</p>"]], good: [["a.html", "<!-- lorem ipsum --><p>Text</p>"]] },
  "dead-link": { bad: [["a.html", '<a href="#">x</a>'], ["a.jsx", '<Link href={"#"}>x</Link>']], good: [["a.html", '<a href="#price">x</a>'], ["a.jsx", "<a href={url}>x</a>"]] },
  "heading-skip": { bad: [["a.html", "<h1>a</h1><h3>b</h3>"]], good: [["a.html", "<h1>a</h1><h2>b</h2><h3>c</h3><h2>d</h2>"], ["a.jsx", "<h3>Card</h3>"]] },
  "img-missing-alt": { bad: [["a.html", "<img src=a.png>"], ["a.jsx", "const a = b => <img src={b > 1 ? x : y} />"]], good: [["a.html", '<img src="a.png" alt>'], ["a.jsx", "<img {...props} />"], ["a.vue", '<template><img :src="a" :alt="b"></template>']] },
  "focus-removed": {
    bad: [["a.css", ".btn { outline: none }"], ["a.css", ".btn { outline: 0 } .field:focus-visible { outline: 2px solid }"], ["a.jsx", '<button className="outline-none">x</button>']],
    good: [["a.scss", ".btn { outline: none; &:focus-visible { box-shadow: 0 0 0 2px #000 } }"], ["a.css", ".btn:focus:not(:focus-visible) { outline: none }"], ["a.css", ".btn { outline: none } :focus-visible { outline: 2px solid }"], ["a.jsx", '<button className="outline-none focus-visible:ring-2">x</button>']],
  },
  "zoom-locked": { bad: [["a.html", '<meta name="viewport" content="width=device-width, maximum-scale=1">']], good: [["a.html", '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1.5">']] },
  "transition-all": { bad: [["a.css", ".a { transition: all .2s }"], ["a.svelte", '<p class="md:transition-all">x</p>']], good: [["a.css", ".a { transition: opacity .2s, var(--small-fall) }"]] },
  "endless-motion": { bad: [["a.css", ".a { animation: spin 1s infinite }"], ["a.jsx", '<i className="animate-pulse" />']], good: [["a.css", ".a { animation: spin 1s infinite } @media (prefers-reduced-motion: reduce) { .a { animation: none } }"], ["a.jsx", '<i className="motion-safe:animate-pulse" />']] },
  "z-index-race": { bad: [["a.css", ".a { z-index: 9999 !important }"], ["a.jsx", "<p style={{ zIndex: 1000 }} />"], ["a.jsx", '<p className="z-[9999]" />']], good: [["a.css", ".a { z-index: 30 }"]] },
};

test("every rule has samples", () => assert.deepEqual(Object.keys(SAMPLES), RULES.map((r) => r.id)));

for (const [rule, { bad, good }] of Object.entries(SAMPLES)) {
  test(rule, () => {
    for (const [file, text] of bad) assert.ok(run(file, text).some((f) => f.rule === rule), `should be flagged: ${text}`);
    for (const [file, text] of good) assert.deepEqual(run(file, text).filter((f) => f.rule === rule), [], `should pass: ${text}`);
  });
}

test("every rule has one fix section, and there are no others", () => {
  const text = readFileSync(join(import.meta.dirname, "../skills/design-vocabulary/reference/slop-tells.md"), "utf8");
  const sections = [...text.matchAll(/^## (.+)\n\n\*\*Why:\*\* .+\n\n\*\*Fix:\*\* /gm)].map((m) => m[1]);
  assert.deepEqual(sections, RULES.map((r) => r.id));
});

test("line numbers survive comments, scripts and style blocks", () => {
  const html = '<!-- one\ntwo -->\n<script>\nconst a = "<img>";\n</script>\n<style>\n/* x\n*/ .a { z-index: 999 }\n</style>\n<img src="a">\n';
  assert.deepEqual(run("a.html", html).map((f) => [f.line, f.rule]), [[8, "z-index-race"], [10, "img-missing-alt"]]);
});

test("URLs, strings and interpolation do not confuse the CSS scanner", () => {
  const scss = '.a { background: url(data:image/png;base64,AAAA); content: "}"; #{$side}: 1px; // it\'s\n z-index: 1000; }\n.b { transition: all 1s }';
  assert.deepEqual(run("a.scss", scss).map((f) => [f.line, f.rule]), [[2, "z-index-race"], [3, "transition-all"]]);
});

test("JSX: tags inside attributes are read, generics and comparisons are not tags", () => {
  const jsx = 'const a = useState<string>(""); if (a <b && c> d) {}\n<Card icon={<img src="x" />} onClick={() => a > 1}>\n  <a href="#">x</a>\n</Card>';
  assert.deepEqual(run("a.tsx", jsx).map((f) => [f.line, f.rule]), [[2, "img-missing-alt"], [3, "dead-link"]]);
});

test("broken input does not crash or hang", () => {
  for (const text of ["<", "<a", '<a href="', "<a b={", "<style>", "a{b:", "}}}}", "{".repeat(50_000), "<a ".repeat(50_000), "<a b={".repeat(2_000), "<h1>".repeat(5_000)]) {
    const start = performance.now();
    for (const file of ["a.css", "a.scss", "a.html", "a.jsx", "a.vue"]) run(file, text);
    assert.ok(performance.now() - start < 5000, `slow: ${text.slice(0, 10)}`);
  }
});

test("allowedFonts and disabledRules silence findings", () => {
  const css = "body { font-family: Inter; z-index: 999 }";
  assert.deepEqual(run("a.css", css, { ...config, allowedFonts: ["inter"], disabledRules: ["z-index-race"] }), []);
});

test("disable comments work for the next line or the file, and stale ones are reported on request", () => {
  const css = "/* design-vocab-disable-next-line z-index-race, transition-all -- the widget needs it */\n.a { z-index: 999 }\n.b { z-index: 999 }\n/* design-vocab-disable-file tiny-text */\n.c { font-size: 9px }";
  assert.deepEqual(run("a.css", css).map((f) => [f.line, f.rule]), [[3, "z-index-race"]]);
  assert.deepEqual(lintText("a.css", css, config, true).map((f) => [f.line, f.rule]), [[1, "unused-disable"], [3, "z-index-race"]]);
  assert.deepEqual(run("a.html", "<!--design-vocab-disable-next-line dead-link-->\n<a href='#'>x</a>"), []);
});
