#!/usr/bin/env node

import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import {
  parseSkillList,
  publicValidationResult,
  validateRepository,
  writeJson,
} from "./lib.mjs";

function usage() {
  return `Usage: node scripts/evals/validate.mjs [options]

Deterministically validates eval JSON and assertions. This command does not call
a model and does not count as a model evaluation.

Options:
  --skills <a,b>       Validate only named skills (default: every skill)
  --format <human|json>
  --output <file>      Also write the machine-readable result to a file
  --help
`;
}

export function parseValidateArgs(argv) {
  const options = { format: "human", output: null, skillNames: null };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help") options.help = true;
    else if (arg === "--skills") options.skillNames = parseSkillList(argv[++index]);
    else if (arg === "--format") options.format = argv[++index];
    else if (arg === "--output") options.output = argv[++index];
    else throw new Error(`unknown argument: ${arg}`);
  }
  if (!new Set(["human", "json"]).has(options.format)) {
    throw new Error("--format must be 'human' or 'json'");
  }
  return options;
}

function printHuman(result) {
  const label = result.status === "passed" ? "PASSED" : "FAILED";
  console.log(
    `Static eval validation ${label}: ${result.files_checked} files, `
      + `${result.cases_checked} cases, ${result.assertions_checked} assertions, `
      + `${result.fixtures_checked} fixtures.`,
  );
  for (const error of result.errors) {
    console.error(`${error.file} ${error.path} [${error.code}] ${error.message}`);
  }
  console.log("Model evaluation executed: no");
}

export function main(argv = process.argv.slice(2), repoRoot = process.cwd()) {
  let options;
  try {
    options = parseValidateArgs(argv);
  } catch (error) {
    console.error(error.message);
    console.error(usage());
    return 2;
  }
  if (options.help) {
    console.log(usage());
    return 0;
  }

  const result = publicValidationResult(validateRepository(repoRoot, options));
  if (options.output) writeJson(path.resolve(repoRoot, options.output), result);
  if (options.format === "json") console.log(JSON.stringify(result, null, 2));
  else printHuman(result);
  return result.status === "passed" ? 0 : 1;
}

const isEntrypoint = process.argv[1]
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntrypoint) process.exitCode = main();
