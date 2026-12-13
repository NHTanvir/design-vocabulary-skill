// Finds UI files, runs the rules on them and applies the config and the disable comments.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { RULES } from "./rules.ts";
import { isUiFile, parse } from "./source.ts";

export interface Finding { file: string; line: number; rule: string; message: string }
export interface Config { allowedFonts: string[]; disabledRules: string[]; ignore: string[]; base: string }
export class UserError extends Error {}

export const CONFIG_NAME = ".design-vocab.json";
const MAX_BYTES = 1_000_000;
const SKIP_DIRS = new Set(["node_modules", "dist", "build", "out", "coverage", "vendor"]);
const ids = new Set(RULES.map((r) => r.id));

/** Reads the config at `path`, or `.design-vocab.json` in `base` when there is one. */
export function loadConfig(base: string, path?: string): Config {
  const config: Config = { allowedFonts: [], disabledRules: [], ignore: [], base };
  const file = path ?? join(base, CONFIG_NAME);
  if (!path && !existsSync(file)) return config;
  let data: unknown;
  try {
    data = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    throw new UserError(`Cannot read the config ${file}: ${(error as Error).message}`);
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

export const isInside = (folder: string, path: string): boolean => {
  const rel = relative(folder, path);
  return rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
};

export function lintText(file: string, raw: string, config: Config, reportUnused = false): Finding[] {
  const source = parse(file, raw);
  const starts = [0];
  for (let i = raw.indexOf("\n"); i >= 0; i = raw.indexOf("\n", i + 1)) starts.push(i + 1);
  const lineOf = (offset: number): number => {
    let low = 0;
    let high = starts.length;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if ((starts[middle] ?? 0) <= offset) low = middle; else high = middle;
    }
    return low + 1;
  };
  const disables = [...raw.matchAll(/design-vocab-disable-(next-line|file)[ \t]+([a-z-]+(?:[ \t]*,[ \t]*[a-z-]+)*)/g)].flatMap((m) =>
    (m[2] ?? "").split(",").map((rule) => ({ rule: rule.trim().replace(/-+$/, ""), line: lineOf(m.index), whole: m[1] === "file", used: false })));
  const findings: Finding[] = [];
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

/** Expands folders. Skips dependencies, build output, hidden folders, minified files and symlinks. */
export function findFiles(paths: string[], config: Config, warn: (text: string) => void): string[] {
  const found = new Set<string>();
  const ignored = (path: string): boolean => config.ignore.some((entry) => isInside(resolve(config.base, entry), resolve(path)));
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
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
    else if (!isUiFile(path)) warn(`skipped ${path}: not a UI file`);
    else if (!ignored(path)) found.add(path);
  }
  return [...found];
}

export function lintFiles(files: string[], config: Config, warn: (text: string) => void, reportUnused = false): Finding[] {
  return files.flatMap((file) => {
    if (statSync(file).size > MAX_BYTES) {
      warn(`skipped ${file}: larger than 1 MB`);
      return [];
    }
    return lintText(file, readFileSync(file, "utf8"), config, reportUnused);
  });
}
