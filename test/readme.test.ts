// The README shows real output and the full rule list.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { RULES } from "../src/rules.ts";

const root = join(import.meta.dirname, "..");
const readme = readFileSync(join(root, "README.md"), "utf8");

test("the example output in the README is current", () => {
  const args = ["skills/design-vocabulary/scripts/design-vocab.mjs", "lint", "examples/landing.html"];
  assert.ok(readme.includes(spawnSync(process.execPath, args, { cwd: root, encoding: "utf8" }).stdout));
});

test("the README lists every rule with its summary", () => {
  for (const { id, summary } of RULES) assert.ok(readme.includes(`#${id}) | ${summary} |`), id);
});
