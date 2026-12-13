// Runs the committed bundle the way an agent does, in temporary folders.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { type TestContext, test } from "node:test";

const skill = join(import.meta.dirname, "../skills/design-vocabulary");
const bundle = join(skill, "scripts/design-vocab.mjs");

function folder(t: TestContext, files: Record<string, string> = {}): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "design-vocab-")));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  return dir;
}
function run(cwd: string, args: string[], input = "", script = bundle) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [script, ...args], { cwd, input, encoding: "utf8" });
  return { status, stdout, stderr };
}
const BAD = ".a { z-index: 9999 }\n";

test("lint: 0 for clean, 2 for findings, 1 for a missing path or wrong use", (t) => {
  const dir = folder(t, { "ok.css": ".a { color: red }", "bad.css": BAD, "note.txt": "x" });
  assert.deepEqual(run(dir, ["lint", "ok.css"]), { status: 0, stdout: "0 findings in 1 UI file\n", stderr: "" });
  const bad = run(dir, ["lint", "."]);
  assert.equal(bad.status, 2);
  assert.match(bad.stdout, /^bad\.css:1 {2}z-index-race {2}.+\n\n1 finding in 2 UI files\n$/);
  for (const args of [["lint", "gone.css"], ["lint"], ["lint", "--nope"], ["nope"], [], ["rules", "x"]]) {
    const { status, stdout, stderr } = run(dir, args);
    assert.equal(status, 1, args.join(" "));
    assert.equal(stdout, "");
    assert.match(stderr, /^design-vocab: /);
  }
  assert.match(run(dir, ["lint", "note.txt"]).stderr, /skipped note\.txt/);
});

test("lint: JSON and GitHub output, with awkward file names escaped", (t) => {
  const dir = folder(t, { "a,b%.css": BAD });
  const json = JSON.parse(run(dir, ["lint", "--json", "."]).stdout);
  assert.deepEqual([json.files, json.findings[0].file, json.findings[0].line, json.findings[0].rule], [1, "a,b%.css", 1, "z-index-race"]);
  assert.match(run(dir, ["lint", "--github", "."]).stdout, /^::warning file=a%2Cb%25\.css,line=1,title=z-index-race::z-index 9999/);
});

test("lint: folders skip dependencies, hidden folders, minified files, symlinks and ignored paths", (t) => {
  const dir = folder(t, { "node_modules/x/a.css": BAD, ".next/a.css": BAD, "a.min.css": BAD, "old/a.css": BAD, "new/a.css": BAD, ".design-vocab.json": '{"ignore":["old"]}' });
  symlinkSync(join(dir, "new"), join(dir, "link"), "junction");
  assert.deepEqual(JSON.parse(run(dir, ["lint", "--json", "."]).stdout).findings.map((f: { file: string }) => f.file), [join("new", "a.css")]);
});

test("a wrong config is an error, not a silent pass", (t) => {
  const dir = folder(t, { "a.css": BAD });
  for (const [text, message] of [["{", /Cannot read the config/], ['{"fonts":[]}', /unknown key "fonts"/], ['{"disabledRules":["x"]}', /unknown rule "x"/], ['{"ignore":"old"}', /list of strings/]] as const) {
    writeFileSync(join(dir, ".design-vocab.json"), text);
    const { status, stderr } = run(dir, ["lint", "a.css"]);
    assert.equal(status, 1);
    assert.match(stderr, message);
  }
});

test("install: shows the files and writes nothing without --yes", (t) => {
  const dir = folder(t);
  const { status, stdout } = run(dir, ["install"]);
  assert.equal(status, 0);
  assert.ok(stdout.includes(`create  ${join(".claude", "skills", "design-vocabulary", "SKILL.md")}`));
  assert.match(stdout, /Nothing was written/);
  assert.deepEqual(readdirSync(dir), []);
});

test("install: the copy is complete and its own linter runs", (t) => {
  const dir = folder(t, { "a.css": BAD });
  assert.equal(run(dir, ["install", "--yes", "--dir", "skills"]).status, 0);
  const copy = join(dir, "skills/design-vocabulary");
  assert.deepEqual(readdirSync(copy, { recursive: true }).sort(), readdirSync(skill, { recursive: true }).sort());
  assert.equal(run(dir, ["lint", "a.css"], "", join(copy, "scripts/design-vocab.mjs")).status, 2);
  assert.match(run(dir, ["install", "--yes", "--dir", "skills"]).stdout, /\n0 file\(s\) written/);
});

test("install: a changed file stops everything until --force", (t) => {
  const dir = folder(t, { "skills/design-vocabulary/SKILL.md": "mine" });
  const file = join(dir, "skills/design-vocabulary/SKILL.md");
  const stopped = run(dir, ["install", "--yes", "--dir", "skills"]);
  assert.equal(stopped.status, 1);
  assert.match(stopped.stdout, /changed .*SKILL\.md/);
  assert.equal(readFileSync(file, "utf8"), "mine");
  assert.ok(!existsSync(join(dir, "skills/design-vocabulary/moves")));
  assert.equal(run(dir, ["install", "--force", "--dir", "skills"]).status, 0);
  assert.equal(readFileSync(file, "utf8"), "mine", "--force alone only shows the plan");
  assert.equal(run(dir, ["install", "--yes", "--force", "--dir", "skills"]).status, 0);
  assert.notEqual(readFileSync(file, "utf8"), "mine");
});

test("install: does not write through a symlink", (t) => {
  const dir = folder(t, { "skills/design-vocabulary/x": "", "other/x": "" });
  symlinkSync(join(dir, "other"), join(dir, "skills/design-vocabulary/moves"), "junction");
  const { status, stderr } = run(dir, ["install", "--yes", "--force", "--dir", "skills"]);
  assert.equal(status, 1);
  assert.match(stderr, /is a symlink/);
  assert.deepEqual(readdirSync(join(dir, "other")), ["x"]);
});

const event = (cwd: string, file: string): string => JSON.stringify({ hook_event_name: "PostToolUse", tool_name: "Edit", cwd, tool_input: { file_path: file } });
const SILENT = { status: 0, stdout: "", stderr: "" };

test("hook: reports a UI file in the repository and writes nothing", (t) => {
  const dir = folder(t, { ".git/HEAD": "", "src/a.css": BAD, "src/ok.css": ".a { z-index: 1 }" });
  const { status, stdout, stderr } = run(dir, ["hook"], event(join(dir, "src"), join(dir, "src/a.css")));
  assert.deepEqual([status, stdout], [2, ""]);
  assert.ok(stderr.startsWith(`${join("src", "a.css")}:1  z-index-race`));
  assert.deepEqual(run(dir, ["hook"], event(dir, join(dir, "src/ok.css"))), SILENT);
  assert.deepEqual(readdirSync(dir, { recursive: true }).sort(), [".git", join(".git", "HEAD"), "src", join("src", "a.css"), join("src", "ok.css")].sort());
});

test("hook: stays silent for everything else", (t) => {
  const outside = folder(t, { "a.css": BAD });
  const dir = folder(t, { ".git/HEAD": "", "a.py": BAD, "a.css": BAD, "node_modules/a.css": BAD, "old/a.css": BAD, ".design-vocab.json": '{"ignore":["old"]}' });
  symlinkSync(outside, join(dir, "link"), "junction");
  const cases = { "other extension": "a.py", "outside the repo": join(outside, "a.css"), "dot-dot path": join("..", outside.split(/[\\/]/).at(-1) ?? "", "a.css"), "symlink to the outside": "link/a.css", dependency: "node_modules/a.css", ignored: "old/a.css", "deleted file": "gone.css" };
  for (const [name, file] of Object.entries(cases)) assert.deepEqual(run(dir, ["hook"], event(dir, file)), SILENT, name);
  assert.deepEqual(run(outside, ["hook"], event(outside, join(outside, "a.css"))), SILENT, "no repository");
  for (const input of ["null", "{}", '{"tool_input":{}}', '{"tool_input":null}']) assert.deepEqual(run(dir, ["hook"], input), SILENT, input);
  assert.equal(run(dir, ["hook"], "not json").status, 1);
});

test("the bundle has no network code and starts no other program", () => {
  const code = readFileSync(bundle, "utf8");
  assert.deepEqual([...new Set([...code.matchAll(/from "([^"]+)"/g)].map((m) => m[1]))].sort(), ["node:fs", "node:path", "node:util"]);
  assert.doesNotMatch(code, /\bfetch\(|WebSocket|\bimport\(|\brequire\(|\beval\(/);
});

test("the skill folder works when it is copied by hand", (t) => {
  const dir = folder(t, { "a.css": BAD });
  cpSync(skill, join(dir, "s"), { recursive: true });
  assert.equal(run(dir, ["rules"], "", join(dir, "s/scripts/design-vocab.mjs")).stdout.trim().split("\n").length, 20);
});
