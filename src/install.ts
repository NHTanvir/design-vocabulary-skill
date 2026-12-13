// Copies the skill folder into a project. Shows the plan first and writes only with --yes.
import { copyFileSync, globSync, lstatSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { UserError } from "./lint.ts";

export interface Step { action: "create" | "same" | "replace" | "keep"; path: string; from: string }

/** The skill folder: one level up from the bundle, or inside skills/ when the TypeScript source runs. */
export function skillFolder(): string {
  const here = import.meta.dirname;
  const found = [join(here, ".."), join(here, "../skills/design-vocabulary")].find((dir) => statSync(join(dir, "SKILL.md"), { throwIfNoEntry: false }));
  if (!found) throw new UserError("The skill files are missing next to this script");
  return resolve(found);
}

export function plan(target: string, force: boolean, source = skillFolder()): Step[] {
  const root = join(target, "design-vocabulary");
  return globSync("**/*", { cwd: source }).filter((f) => statSync(join(source, f)).isFile()).sort().map((file): Step => {
    const from = join(source, file);
    const path = join(root, file);
    // A symlink below the target could send a write somewhere else.
    for (let part = path; part.length >= root.length; part = dirname(part)) {
      const stat = lstatSync(part, { throwIfNoEntry: false });
      if (stat?.isSymbolicLink()) throw new UserError(`${part} is a symlink. Remove it, or choose another folder with --dir`);
      if (stat && (part === path ? !stat.isFile() : !stat.isDirectory())) throw new UserError(`${part} is in the way`);
    }
    const existing = statSync(path, { throwIfNoEntry: false });
    if (!existing) return { action: "create", path, from };
    if (readFileSync(path).equals(readFileSync(from))) return { action: "same", path, from };
    return { action: force ? "replace" : "keep", path, from };
  });
}

export function apply(steps: Step[]): number {
  const writes = steps.filter((s) => s.action === "create" || s.action === "replace");
  for (const { path, from } of writes) {
    mkdirSync(dirname(path), { recursive: true });
    copyFileSync(from, path);
  }
  return writes.length;
}
