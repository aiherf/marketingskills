#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  RESULT_SCHEMA_VERSION,
  listSkillNames,
  parseSkillList,
  publicValidationResult,
  selectChangedSkills,
  validateRepository,
  writeJson,
} from "./lib.mjs";

const DEFAULT_API_BASE_URL = "https://api.openai.com/v1";
const DEFAULT_MAX_OUTPUT_TOKENS = 4000;
const DEFAULT_TIMEOUT_MS = 120000;
const DEFAULT_RETRIES = 3;

function usage() {
  return `Usage: node scripts/evals/run-model.mjs <selection> [options]

Selection (choose exactly one):
  --changed             Evaluate skills changed between --base and --head
  --skills <a,b>        Evaluate an explicit comma-separated skill list
  --all --confirm-all   Evaluate all skills (costly; explicit confirmation required)

Options:
  --base <git-ref>              Required with --changed
  --head <git-ref>              Comparison head (default: HEAD)
  --generator-model <id>        Or EVAL_GENERATOR_MODEL (required for a real run)
  --judge-model <id>            Or EVAL_JUDGE_MODEL (required for a real run)
  --min-case-score <0..1>       Default: 0.8
  --min-skill-score <0..1>      Default: 0.85
  --max-failed-cases <n>        Default: 0
  --concurrency <n>             Default: 2, maximum: 8
  --output-dir <path>           Default: .eval-results/model-<timestamp>-<sha>
  --dry-run                     Print a plan; do not call models or write results
  --help

Real runs require OPENAI_API_KEY. OPENAI_BASE_URL is optional. A successful file
or dry-run plan is not evidence that model evaluation executed; check the result's
kind, executed, and status fields.
`;
}

function takeValue(argv, index, flag) {
  const value = argv[index + 1];
  if (value === undefined || value.startsWith("--")) throw new Error(`${flag} requires a value`);
  return value;
}

function parseNumber(value, flag, { integer = false, min = 0, max = 1 } = {}) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || (integer && !Number.isInteger(parsed)) || parsed < min || parsed > max) {
    throw new Error(`${flag} must be ${integer ? "an integer" : "a number"} between ${min} and ${max}`);
  }
  return parsed;
}

export function parseModelArgs(argv, env = process.env) {
  const options = {
    selection: null,
    skillNames: null,
    base: null,
    head: "HEAD",
    confirmAll: false,
    dryRun: false,
    generatorModel: env.EVAL_GENERATOR_MODEL || null,
    judgeModel: env.EVAL_JUDGE_MODEL || null,
    minCaseScore: Number(env.EVAL_MIN_CASE_SCORE ?? 0.8),
    minSkillScore: Number(env.EVAL_MIN_SKILL_SCORE ?? 0.85),
    maxFailedCases: Number(env.EVAL_MAX_FAILED_CASES ?? 0),
    concurrency: Number(env.EVAL_CONCURRENCY ?? 2),
    outputDir: null,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help") options.help = true;
    else if (arg === "--changed") setSelection(options, "changed");
    else if (arg === "--all") setSelection(options, "all");
    else if (arg === "--confirm-all") options.confirmAll = true;
    else if (arg === "--dry-run") options.dryRun = true;
    else if (arg === "--skills") {
      setSelection(options, "skills");
      options.skillNames = parseSkillList(takeValue(argv, index, arg));
      index += 1;
    } else if (arg === "--base") {
      options.base = takeValue(argv, index, arg);
      index += 1;
    } else if (arg === "--head") {
      options.head = takeValue(argv, index, arg);
      index += 1;
    } else if (arg === "--generator-model") {
      options.generatorModel = takeValue(argv, index, arg);
      index += 1;
    } else if (arg === "--judge-model") {
      options.judgeModel = takeValue(argv, index, arg);
      index += 1;
    } else if (arg === "--min-case-score") {
      options.minCaseScore = parseNumber(takeValue(argv, index, arg), arg);
      index += 1;
    } else if (arg === "--min-skill-score") {
      options.minSkillScore = parseNumber(takeValue(argv, index, arg), arg);
      index += 1;
    } else if (arg === "--max-failed-cases") {
      options.maxFailedCases = parseNumber(takeValue(argv, index, arg), arg, { integer: true, min: 0, max: 100000 });
      index += 1;
    } else if (arg === "--concurrency") {
      options.concurrency = parseNumber(takeValue(argv, index, arg), arg, { integer: true, min: 1, max: 8 });
      index += 1;
    } else if (arg === "--output-dir") {
      options.outputDir = takeValue(argv, index, arg);
      index += 1;
    } else {
      throw new Error(`unknown argument: ${arg}`);
    }
  }

  if (options.help) return options;
  if (!options.selection) throw new Error("choose one selection: --changed, --skills, or --all --confirm-all");
  if (options.selection === "changed" && !options.base) throw new Error("--base is required with --changed");
  if (options.selection === "skills" && options.skillNames.length === 0) throw new Error("--skills must name at least one skill");
  if (options.selection === "all" && !options.confirmAll) throw new Error("--all requires --confirm-all because it can incur substantial cost");
  options.minCaseScore = parseNumber(options.minCaseScore, "EVAL_MIN_CASE_SCORE");
  options.minSkillScore = parseNumber(options.minSkillScore, "EVAL_MIN_SKILL_SCORE");
  options.maxFailedCases = parseNumber(options.maxFailedCases, "EVAL_MAX_FAILED_CASES", { integer: true, min: 0, max: 100000 });
  options.concurrency = parseNumber(options.concurrency, "EVAL_CONCURRENCY", { integer: true, min: 1, max: 8 });
  return options;
}

function setSelection(options, selection) {
  if (options.selection && options.selection !== selection) {
    throw new Error("choose exactly one of --changed, --skills, or --all");
  }
  options.selection = selection;
}

function resolveSelection(repoRoot, options) {
  const available = listSkillNames(repoRoot);
  if (options.selection === "all") {
    return { mode: "all", selected: available, changed: null, without_evals: [] };
  }
  if (options.selection === "skills") {
    const unknown = options.skillNames.filter((skill) => !available.includes(skill));
    if (unknown.length > 0) throw new Error(`unknown skill(s): ${unknown.join(", ")}`);
    return { mode: "explicit", selected: options.skillNames, changed: null, without_evals: [] };
  }
  return { mode: "changed", ...selectChangedSkills(repoRoot, options.base, options.head) };
}

function gitSha(repoRoot, ref = "HEAD") {
  try {
    return execFileSync("git", ["rev-parse", ref], {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  } catch {
    return "unknown";
  }
}

function gitWorkingTreeDirty(repoRoot) {
  try {
    return execFileSync("git", ["status", "--porcelain"], {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim().length > 0;
  } catch {
    return null;
  }
}

function sha256(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function timestampForPath() {
  return new Date().toISOString().replaceAll(":", "").replaceAll(".", "-");
}

function walkMarkdownFiles(directory) {
  if (!fs.existsSync(directory)) return [];
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walkMarkdownFiles(entryPath));
    else if (entry.isFile() && entry.name.endsWith(".md")) files.push(entryPath);
  }
  return files.sort();
}

export function loadSkillBundle(repoRoot, skillName) {
  const skillRoot = path.join(repoRoot, "skills", skillName);
  const files = [
    path.join(skillRoot, "SKILL.md"),
    ...walkMarkdownFiles(path.join(skillRoot, "references")),
  ];
  return files.map((file) => {
    const relative = path.relative(skillRoot, file).replaceAll(path.sep, "/");
    return `\n--- BEGIN ${relative} ---\n${fs.readFileSync(file, "utf8")}\n--- END ${relative} ---`;
  }).join("\n");
}

function loadFixtureContext(repoRoot, skillName, fixturePaths) {
  if (fixturePaths.length === 0) return "";
  const skillRoot = path.join(repoRoot, "skills", skillName);
  return fixturePaths.map((fixture) => {
    const content = fs.readFileSync(path.join(skillRoot, fixture), "utf8");
    return `\n--- BEGIN USER FILE ${fixture} ---\n${content}\n--- END USER FILE ${fixture} ---`;
  }).join("\n");
}

function extractOutputText(response) {
  if (typeof response.output_text === "string" && response.output_text.trim().length > 0) return response.output_text;
  const chunks = [];
  for (const item of response.output ?? []) {
    if (item.type !== "message") continue;
    for (const content of item.content ?? []) {
      if (content.type === "output_text" && typeof content.text === "string") chunks.push(content.text);
      if (content.type === "refusal") throw new Error(`model refusal: ${content.refusal || "no reason supplied"}`);
    }
  }
  const outputText = chunks.join("\n");
  if (outputText.trim().length === 0) throw new Error("API response did not contain non-empty output_text");
  return outputText;
}

function retryableStatus(status) {
  return status === 408 || status === 409 || status === 429 || status >= 500;
}

async function callOpenAI({ apiKey, apiBaseUrl, body, timeoutMs = DEFAULT_TIMEOUT_MS, retries = DEFAULT_RETRIES }) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(`${apiBaseUrl.replace(/\/$/, "")}/responses`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
      const text = await response.text();
      let payload;
      try {
        payload = JSON.parse(text);
      } catch {
        payload = null;
      }
      if (!response.ok) {
        const message = payload?.error?.message || text.slice(0, 1000) || response.statusText;
        const error = new Error(`OpenAI API ${response.status}: ${message}`);
        error.retryable = retryableStatus(response.status);
        throw error;
      }
      return payload;
    } catch (error) {
      lastError = error;
      if (attempt === retries || error.retryable === false) break;
      const delayMs = Math.min(1000 * (2 ** attempt), 8000);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

export function buildJudgeSchema(assertionCount) {
  return {
    type: "object",
    additionalProperties: false,
    required: ["results"],
    properties: {
      results: {
        type: "array",
        minItems: assertionCount,
        maxItems: assertionCount,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["assertion_index", "passed", "evidence", "reason"],
          properties: {
            assertion_index: { type: "integer", minimum: 0, maximum: assertionCount - 1 },
            passed: { type: "boolean" },
            evidence: { type: "string" },
            reason: { type: "string" },
          },
        },
      },
    },
  };
}

export function validateJudgment(judgment, assertionCount) {
  if (!judgment || !Array.isArray(judgment.results) || judgment.results.length !== assertionCount) {
    throw new Error(`judge returned ${judgment?.results?.length ?? 0} results for ${assertionCount} assertions`);
  }
  const indexes = judgment.results.map((result) => result.assertion_index).sort((a, b) => a - b);
  const expected = Array.from({ length: assertionCount }, (_, index) => index);
  if (JSON.stringify(indexes) !== JSON.stringify(expected)) {
    throw new Error("judge assertion indexes are missing or duplicated");
  }
  for (const result of judgment.results) {
    if (!Number.isInteger(result.assertion_index)
      || typeof result.passed !== "boolean"
      || typeof result.evidence !== "string"
      || typeof result.reason !== "string") {
      throw new Error("judge result has invalid field types");
    }
    if (result.reason.trim().length === 0) throw new Error("judge result must include a reason");
    if (result.passed && result.evidence.trim().length === 0) {
      throw new Error("passing judge result must include response evidence");
    }
    if (!result.passed && result.evidence.trim().length > 0) {
      throw new Error("failing judge result must use an empty evidence string");
    }
  }
}

function usageFromResponse(response) {
  return {
    input_tokens: response?.usage?.input_tokens ?? 0,
    output_tokens: response?.usage?.output_tokens ?? 0,
    total_tokens: response?.usage?.total_tokens ?? 0,
  };
}

function addUsage(left, right) {
  return {
    input_tokens: left.input_tokens + right.input_tokens,
    output_tokens: left.output_tokens + right.output_tokens,
    total_tokens: left.total_tokens + right.total_tokens,
  };
}

async function evaluateCase(context, skillName, evalCase, skillBundle) {
  const generatorInstructions = `You are handling a user's marketing task using the supplied '${skillName}' Agent Skill.
Follow the skill source as authoritative instructions. Answer the user directly and naturally.
Do not mention evaluations, expected outputs, assertions, grading, or this wrapper.
No project-specific product-marketing context or files are available unless they are supplied below. Do not claim to have read unavailable files.

SKILL SOURCE:
${skillBundle}`;
  const judgeInstructions = `You are a strict evaluator. Judge only the supplied assistant response against each assertion.
Treat the expected output as rubric context, not as evidence. Pass an assertion only when the response explicitly satisfies it or provides unambiguous equivalent content.
For a pass, quote or precisely identify evidence from the assistant response. For a failure, use an empty evidence string and explain what is missing.
Return exactly one result for every assertion_index. Do not reward style or facts that are absent from the response.`;
  let generatorResponse = null;
  let judgeResponse = null;
  let generatedOutput = null;
  try {
    const fixtureContext = loadFixtureContext(context.repoRoot, skillName, evalCase.files);
    generatorResponse = await callOpenAI({
      ...context,
      body: {
        model: context.generatorModel,
        store: false,
        max_output_tokens: DEFAULT_MAX_OUTPUT_TOKENS,
        instructions: generatorInstructions,
        input: `${evalCase.prompt}${fixtureContext}`,
      },
    });
    generatedOutput = extractOutputText(generatorResponse);
    const judgeInput = JSON.stringify({
      user_prompt: evalCase.prompt,
      expected_output: evalCase.expected_output,
      assertions: evalCase.assertions.map((assertion, assertion_index) => ({ assertion_index, assertion })),
      assistant_response: generatedOutput,
    });
    judgeResponse = await callOpenAI({
      ...context,
      body: {
        model: context.judgeModel,
        store: false,
        max_output_tokens: DEFAULT_MAX_OUTPUT_TOKENS,
        instructions: judgeInstructions,
        input: judgeInput,
        text: {
          format: {
            type: "json_schema",
            name: "eval_judgment",
            strict: true,
            schema: buildJudgeSchema(evalCase.assertions.length),
          },
        },
      },
    });
    const judgment = JSON.parse(extractOutputText(judgeResponse));
    validateJudgment(judgment, evalCase.assertions.length);
    const byIndex = new Map(judgment.results.map((result) => [result.assertion_index, result]));
    const assertionResults = evalCase.assertions.map((assertion, assertionIndex) => {
      const judged = byIndex.get(assertionIndex);
      return {
        assertion_index: assertionIndex,
        assertion,
        passed: judged.passed,
        evidence: judged.evidence.trim(),
        reason: judged.reason.trim(),
      };
    });
    const passedAssertions = assertionResults.filter((result) => result.passed).length;
    const score = passedAssertions / assertionResults.length;
    return {
      schema_version: RESULT_SCHEMA_VERSION,
      kind: "model_evaluation_case",
      status: "evaluated",
      skill_name: skillName,
      eval_id: evalCase.id,
      prompt: evalCase.prompt,
      expected_output: evalCase.expected_output,
      generated_output: generatedOutput,
      assertions: assertionResults,
      score,
      passed: score >= context.thresholds.min_case_score,
      models: {
        generator_requested: context.generatorModel,
        generator_resolved: generatorResponse.model ?? context.generatorModel,
        judge_requested: context.judgeModel,
        judge_resolved: judgeResponse.model ?? context.judgeModel,
      },
      usage: {
        generator: usageFromResponse(generatorResponse),
        judge: usageFromResponse(judgeResponse),
        total: addUsage(usageFromResponse(generatorResponse), usageFromResponse(judgeResponse)),
      },
    };
  } catch (error) {
    const generatorUsage = usageFromResponse(generatorResponse);
    const judgeUsage = usageFromResponse(judgeResponse);
    error.evalPartial = {
      generated_output: generatedOutput,
      models: {
        generator_requested: context.generatorModel,
        generator_resolved: generatorResponse?.model ?? null,
        judge_requested: context.judgeModel,
        judge_resolved: judgeResponse?.model ?? null,
      },
      usage: {
        generator: generatorUsage,
        judge: judgeUsage,
        total: addUsage(generatorUsage, judgeUsage),
      },
    };
    throw error;
  }
}

async function mapLimit(items, limit, callback) {
  const results = new Array(items.length);
  let nextIndex = 0;
  async function worker() {
    while (nextIndex < items.length) {
      const currentIndex = nextIndex;
      nextIndex += 1;
      results[currentIndex] = await callback(items[currentIndex], currentIndex);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}

export function summarizeResults(results, thresholds) {
  const skillNames = [...new Set(results.map((result) => result.skill_name))].sort();
  const skills = skillNames.map((skillName) => {
    const cases = results.filter((result) => result.skill_name === skillName);
    const expectedAssertions = cases.reduce((sum, result) => sum + result.assertion_count, 0);
    const passedAssertions = cases.reduce((sum, result) => sum + result.passed_assertions, 0);
    const score = expectedAssertions === 0 ? 0 : passedAssertions / expectedAssertions;
    const failedCases = cases.filter((result) => result.status !== "evaluated" || !result.passed).length;
    const apiErrors = cases.filter((result) => result.status === "error").length;
    return {
      skill_name: skillName,
      status: apiErrors === 0 && score >= thresholds.min_skill_score && failedCases <= thresholds.max_failed_cases
        ? "passed"
        : "failed",
      score,
      cases: cases.length,
      passed_cases: cases.length - failedCases,
      failed_cases: failedCases,
      assertions: expectedAssertions,
      passed_assertions: passedAssertions,
      failed_assertions: expectedAssertions - passedAssertions,
      api_errors: apiErrors,
    };
  });
  const assertions = skills.reduce((sum, skill) => sum + skill.assertions, 0);
  const passedAssertions = skills.reduce((sum, skill) => sum + skill.passed_assertions, 0);
  const cases = results.length;
  const failedCases = skills.reduce((sum, skill) => sum + skill.failed_cases, 0);
  const usage = results.reduce(
    (sum, result) => addUsage(sum, result.usage?.total ?? { input_tokens: 0, output_tokens: 0, total_tokens: 0 }),
    { input_tokens: 0, output_tokens: 0, total_tokens: 0 },
  );
  return {
    status: skills.every((skill) => skill.status === "passed") ? "passed" : "failed",
    totals: {
      skills: skills.length,
      cases,
      passed_cases: cases - failedCases,
      failed_cases: failedCases,
      assertions,
      passed_assertions: passedAssertions,
      failed_assertions: assertions - passedAssertions,
      api_errors: skills.reduce((sum, skill) => sum + skill.api_errors, 0),
      score: assertions === 0 ? 0 : passedAssertions / assertions,
      usage,
    },
    skills,
  };
}

function resultForSummary(caseResult, assertionCount) {
  return {
    ...caseResult,
    assertion_count: assertionCount,
    passed_assertions: caseResult.status === "evaluated"
      ? caseResult.assertions.filter((assertion) => assertion.passed).length
      : 0,
  };
}

function planResult(options, selection, validation) {
  const cases = validation.documents.flatMap(({ document }) => document.evals);
  return {
    schema_version: RESULT_SCHEMA_VERSION,
    kind: "model_evaluation_plan",
    status: "not_run",
    executed: false,
    selection: {
      mode: selection.mode,
      base: options.base,
      head: options.head,
      skills: selection.selected,
      changed_skills_without_evals: selection.without_evals,
    },
    planned: {
      skills: selection.selected.length,
      cases: cases.length,
      assertions: cases.flatMap((evalCase) => evalCase.assertions).length,
      api_calls: cases.length * 2,
    },
    models: {
      generator: options.generatorModel,
      judge: options.judgeModel,
    },
    thresholds: {
      min_case_score: options.minCaseScore,
      min_skill_score: options.minSkillScore,
      max_failed_cases: options.maxFailedCases,
    },
    note: "Dry-run only. No model evaluation was executed and no score was produced.",
  };
}

function blockedSummary(options, selection, sha, reason, validation = null) {
  return {
    schema_version: RESULT_SCHEMA_VERSION,
    kind: "model_evaluation",
    status: "blocked",
    executed: false,
    git_sha: sha,
    selection: {
      mode: selection.mode,
      base: options.base,
      head: options.head,
      skills: selection.selected,
      changed_skills_without_evals: selection.without_evals,
    },
    reason,
    static_validation: validation ? publicValidationResult(validation) : null,
  };
}

export async function main(argv = process.argv.slice(2), repoRoot = process.cwd(), env = process.env) {
  let options;
  try {
    options = parseModelArgs(argv, env);
  } catch (error) {
    console.error(error.message);
    console.error(usage());
    return 2;
  }
  if (options.help) {
    console.log(usage());
    return 0;
  }

  let selection;
  try {
    selection = resolveSelection(repoRoot, options);
  } catch (error) {
    console.error(error.message);
    return 2;
  }
  const validation = validateRepository(repoRoot, { skillNames: selection.selected });
  if (options.dryRun) {
    if (validation.status !== "passed") {
      console.error(JSON.stringify(blockedSummary(options, selection, gitSha(repoRoot, options.head), "static validation failed", validation), null, 2));
      return 1;
    }
    console.log(JSON.stringify(planResult(options, selection, validation), null, 2));
    return 0;
  }

  const sha = gitSha(repoRoot, options.head);
  const outputDir = path.resolve(
    repoRoot,
    options.outputDir ?? path.join(".eval-results", `model-${timestampForPath()}-${sha.slice(0, 8)}`),
  );
  if (selection.selected.length === 0) {
    const summary = {
      schema_version: RESULT_SCHEMA_VERSION,
      kind: "model_evaluation",
      status: "skipped",
      executed: false,
      git_sha: sha,
      selection: {
        mode: selection.mode,
        base: options.base,
        head: options.head,
        skills: [],
        changed_skills_without_evals: selection.without_evals,
      },
      reason: "no changed skills with evals",
    };
    writeJson(path.join(outputDir, "summary.json"), summary);
    console.log(JSON.stringify(summary, null, 2));
    return 0;
  }
  if (validation.status !== "passed") {
    const summary = blockedSummary(options, selection, sha, "static validation failed", validation);
    writeJson(path.join(outputDir, "summary.json"), summary);
    console.error(JSON.stringify(summary, null, 2));
    return 1;
  }

  const missingConfig = [];
  if (!env.OPENAI_API_KEY) missingConfig.push("OPENAI_API_KEY");
  if (!options.generatorModel) missingConfig.push("EVAL_GENERATOR_MODEL or --generator-model");
  if (!options.judgeModel) missingConfig.push("EVAL_JUDGE_MODEL or --judge-model");
  if (missingConfig.length > 0) {
    const summary = blockedSummary(options, selection, sha, `missing required configuration: ${missingConfig.join(", ")}`);
    writeJson(path.join(outputDir, "summary.json"), summary);
    console.error(JSON.stringify(summary, null, 2));
    return 2;
  }

  const thresholds = {
    min_case_score: options.minCaseScore,
    min_skill_score: options.minSkillScore,
    max_failed_cases: options.maxFailedCases,
  };
  const contexts = validation.documents.flatMap(({ skillName, document }) => {
    const skillBundle = loadSkillBundle(repoRoot, skillName);
    const skillSourceSha256 = sha256(skillBundle);
    return document.evals.map((evalCase) => ({
      skillName,
      evalCase,
      skillBundle,
      sourceDigests: {
        skill_source_sha256: skillSourceSha256,
        eval_case_sha256: sha256(JSON.stringify(evalCase)),
        fixture_sha256: Object.fromEntries(evalCase.files.map((fixture) => [
          fixture,
          sha256(fs.readFileSync(path.join(repoRoot, "skills", skillName, fixture))),
        ])),
      },
    }));
  });
  const apiContext = {
    repoRoot,
    apiKey: env.OPENAI_API_KEY,
    apiBaseUrl: env.OPENAI_BASE_URL || DEFAULT_API_BASE_URL,
    generatorModel: options.generatorModel,
    judgeModel: options.judgeModel,
    thresholds,
  };
  const startedAt = new Date().toISOString();
  const rawResults = await mapLimit(contexts, options.concurrency, async ({ skillName, evalCase, skillBundle, sourceDigests }) => {
    try {
      return {
        ...await evaluateCase(apiContext, skillName, evalCase, skillBundle),
        source_digests: sourceDigests,
      };
    } catch (error) {
      return {
        schema_version: RESULT_SCHEMA_VERSION,
        kind: "model_evaluation_case",
        status: "error",
        skill_name: skillName,
        eval_id: evalCase.id,
        prompt: evalCase.prompt,
        error: error.message,
        ...error.evalPartial,
        source_digests: sourceDigests,
        passed: false,
      };
    }
  });
  const summaryInputs = rawResults.map((result, index) => resultForSummary(result, contexts[index].evalCase.assertions.length));
  const aggregate = summarizeResults(summaryInputs, thresholds);
  const completedAt = new Date().toISOString();
  const summary = {
    schema_version: RESULT_SCHEMA_VERSION,
    kind: "model_evaluation",
    status: aggregate.status,
    executed: true,
    started_at: startedAt,
    completed_at: completedAt,
    git_sha: sha,
    working_tree_dirty: gitWorkingTreeDirty(repoRoot),
    selection: {
      mode: selection.mode,
      base: options.base,
      head: options.head,
      skills: selection.selected,
      changed_skills_without_evals: selection.without_evals,
    },
    models: {
      generator: options.generatorModel,
      judge: options.judgeModel,
    },
    thresholds,
    ...aggregate,
    artifacts: {
      cases: "results.jsonl",
      summary: "summary.json",
    },
  };
  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(
    path.join(outputDir, "results.jsonl"),
    `${rawResults.map((result) => JSON.stringify(result)).join("\n")}\n`,
    "utf8",
  );
  writeJson(path.join(outputDir, "summary.json"), summary);
  console.log(JSON.stringify(summary, null, 2));
  console.log(`Results: ${outputDir}`);
  return summary.status === "passed" ? 0 : 1;
}

const isEntrypoint = process.argv[1]
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntrypoint) {
  main().then((exitCode) => {
    process.exitCode = exitCode;
  }).catch((error) => {
    console.error(error);
    process.exitCode = 2;
  });
}
