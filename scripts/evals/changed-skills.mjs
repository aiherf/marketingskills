#!/usr/bin/env node

import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { RESULT_SCHEMA_VERSION, selectChangedSkills, writeJson } from "./lib.mjs";

function usage() {
  return `Usage: node scripts/evals/changed-skills.mjs --base <git-ref> [options]

Options:
  --head <git-ref>     Comparison head (default: HEAD)
  --output <file>      Also write the selection as JSON
  --help
`;
}

export function parseChangedArgs(argv) {
  const options = { base: null, head: "HEAD", output: null };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help") options.help = true;
    else if (arg === "--base") options.base = argv[++index];
    else if (arg === "--head") options.head = argv[++index];
    else if (arg === "--output") options.output = argv[++index];
    else throw new Error(`unknown argument: ${arg}`);
  }
  if (!options.help && !options.base) throw new Error("--base is required");
  return options;
}

export function main(argv = process.argv.slice(2), repoRoot = process.cwd()) {
  let options;
  try {
    options = parseChangedArgs(argv);
  } catch (error) {
    console.error(error.message);
    console.error(usage());
    return 2;
  }
  if (options.help) {
    console.log(usage());
    return 0;
  }

  try {
    const selection = selectChangedSkills(repoRoot, options.base, options.head);
    const result = {
      schema_version: RESULT_SCHEMA_VERSION,
      kind: "changed_skill_selection",
      status: "passed",
      model_evaluation_executed: false,
      base: options.base,
      head: options.head,
      ...selection,
    };
    if (options.output) writeJson(path.resolve(repoRoot, options.output), result);
    console.log(JSON.stringify(result, null, 2));
    return 0;
  } catch (error) {
    console.error(error.message);
    return 2;
  }
}

const isEntrypoint = process.argv[1]
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntrypoint) process.exitCode = main();
