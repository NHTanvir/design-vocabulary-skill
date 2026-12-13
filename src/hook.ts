// The optional Claude Code hook. It reads one changed UI file inside the repository and writes nothing.
import { existsSync, realpathSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { type Finding, findFiles, isInside, lintFiles, loadConfig, UserError } from "./lint.ts";
import { isUiFile } from "./source.ts";

function repoRoot(from: string): string | undefined {
  for (let dir = resolve(from); ; dir = dirname(dir)) {
    if (existsSync(join(dir, ".git"))) return dir;
    if (dirname(dir) === dir) return undefined;
  }
}

/** Takes the hook's JSON input. Returns no findings for anything that is not a UI file of the current repository. */
export function runHook(input: string, cwd: string): Finding[] {
  let data: { cwd?: unknown; tool_input?: { file_path?: unknown } } | null;
  try {
    data = JSON.parse(input);
  } catch {
    throw new UserError("The hook expects the JSON input of a Claude Code PostToolUse hook on stdin");
  }
  const path = data?.tool_input?.file_path;
  if (typeof path !== "string" || !isUiFile(path)) return [];
  const start = typeof data?.cwd === "string" && existsSync(data.cwd) ? data.cwd : cwd;
  const root = repoRoot(realpathSync(start));
  const file = resolve(start, path);
  if (!root || !statSync(file, { throwIfNoEntry: false })?.isFile()) return [];
  const real = realpathSync(file);
  if (!isInside(root, real) || !isUiFile(real) || relative(root, real).split(/[\\/]/).includes("node_modules")) return [];
  const config = loadConfig(root);
  return lintFiles(findFiles([real], config, () => {}), config, () => {}).map((f) => ({ ...f, file: relative(root, real) }));
}
