// Names the hue family of the colours in a CSS value. The rules only need "is this purple", not exact colour math.
export type Family = "gray" | "blue" | "purple" | "pink" | "other";

const NAMED: Record<string, Family> = {
  purple: "purple", violet: "purple", indigo: "purple", blueviolet: "purple", darkviolet: "purple", mediumpurple: "purple",
  rebeccapurple: "purple", slateblue: "purple", blue: "blue", royalblue: "blue", dodgerblue: "blue", cornflowerblue: "blue",
  pink: "pink", hotpink: "pink", deeppink: "pink", magenta: "pink", fuchsia: "pink", black: "gray", white: "gray", gray: "gray",
  transparent: "gray", red: "other", orange: "other", yellow: "other", green: "other", teal: "other", gold: "other", tomato: "other",
};
const COLOR = new RegExp(`#[0-9a-f]{3,8}\\b|\\b(?:rgba?|hsla?|oklch)\\([^()]*\\)|\\b(?:${Object.keys(NAMED).join("|")})\\b`, "gi");

function family(hue: number, colorful: boolean, [blue, purple, pink, end]: [number, number, number, number]): Family {
  const h = ((hue % 360) + 360) % 360;
  if (!colorful) return "gray";
  if (h < blue || h >= end) return "other";
  return h < purple ? "blue" : h < pink ? "purple" : "pink";
}
const HSL: [number, number, number, number] = [200, 235, 310, 345];
const OKLCH: [number, number, number, number] = [235, 275, 325, 362];

function fromRgb(r: number, g: number, b: number): Family {
  const max = Math.max(r, g, b);
  const range = max - Math.min(r, g, b);
  const raw = range === 0 ? 0 : max === r ? (g - b) / range : max === g ? 2 + (b - r) / range : 4 + (r - g) / range;
  return family(raw * 60, range > 40, HSL);
}

function familyOf(color: string): Family {
  const text = color.toLowerCase();
  if (text.startsWith("#")) {
    const hex = text.length < 6 ? [...text.slice(1, 4)].map((c) => c + c).join("") : text.slice(1, 7);
    return fromRgb(Number.parseInt(hex.slice(0, 2), 16), Number.parseInt(hex.slice(2, 4), 16), Number.parseInt(hex.slice(4, 6), 16));
  }
  const [a = 0, b = 0, c = 0] = [...text.matchAll(/-?[\d.]+/g)].map(Number);
  if (text.startsWith("rgb")) return fromRgb(a, b, c);
  if (text.startsWith("hsl")) return family(a, b > 20, HSL);
  if (text.startsWith("oklch")) return family(c, b > 0.05, OKLCH);
  return NAMED[text] ?? "other";
}

export const families = (value: string): Family[] => (value.match(COLOR) ?? []).map(familyOf);
