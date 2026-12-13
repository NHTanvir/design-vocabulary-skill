#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { runHook } from "./hook.ts";
import { apply, plan } from "./install.ts";
import { type Finding, findFiles, lintFiles, loadConfig, UserError } from "./lint.ts";
import { RULES } from "./rules.ts";

const HELP = `design-vocab: an offline linter for generic-looking CSS, HTML and JSX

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

const warn = (text: string): void => console.error(`design-vocab: ${text}`);
// File names can hold control characters, which a terminal or a CI log would act on.
const clean = (text: string): string => text.replace(/[\u0000-\u001f\u007f-\u009f]/g, "?");
const toText = ({ file, line, rule, message }: Finding): string => `${clean(file)}:${line}  ${rule}  ${clean(message)}`;
const escape = (text: string): string => text.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
const toGithub = ({ file, line, rule, message }: Finding): string =>
  `::warning file=${escape(file).replace(/:/g, "%3A").replace(/,/g, "%2C")},line=${line},title=${rule}::${escape(message)}`;

function noExtra(args: string[]): void {
  if (args.length) throw new UserError(`unexpected argument "${args[0]}"`);
}

function lint(args: string[]): number {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true,
    options: { json: { type: "boolean" }, github: { type: "boolean" }, config: { type: "string" }, "report-unused-disables": { type: "boolean" } },
  });
  if (!positionals.length) throw new UserError("lint needs at least one file or folder");
  if (values.json && values.github) throw new UserError("use --json or --github, not both");
  const config = loadConfig(process.cwd(), values.config);
  const files = findFiles(positionals, config, warn);
  const findings = lintFiles(files, config, warn, values["report-unused-disables"]);
  if (values.json) console.log(JSON.stringify({ files: files.length, findings }, null, 2));
  else {
    for (const finding of findings) console.log(values.github ? toGithub(finding) : toText(finding));
    const count = (n: number, word: string): string => `${n} ${word}${n === 1 ? "" : "s"}`;
    if (!values.github) console.log(`${findings.length ? "\n" : ""}${count(findings.length, "finding")} in ${count(files.length, "UI file")}`);
  }
  return findings.length ? 2 : 0;
}

function install(args: string[]): number {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true,
    options: { dir: { type: "string", default: join(".claude", "skills") }, yes: { type: "boolean" }, force: { type: "boolean", default: false } },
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
  else console.log(`\n${apply(steps)} file(s) written.`);
  return 0;
}

function hook(args: string[]): number {
  noExtra(args);
  const findings = runHook(readFileSync(0, "utf8"), process.cwd());
  if (!findings.length) return 0;
  // Claude Code shows stderr to the agent when a PostToolUse hook exits with 2.
  console.error(`${findings.map(toText).join("\n")}\nThe fix for each rule is in reference/slop-tells.md of the design-vocabulary skill.`);
  return 2;
}

function main([command, ...args]: string[]): number {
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
  warn((error as Error).message);
  process.exitCode = 1;
}
