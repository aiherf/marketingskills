import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  buildJudgeSchema,
  main,
  parseModelArgs,
  summarizeResults,
  validateJudgment,
} from "./run-model.mjs";

const schemaSource = fs.readFileSync(
  new URL("../../evals/evals.schema.json", import.meta.url),
  "utf8",
);

test("requires explicit confirmation for an all-skills model run", () => {
  assert.throws(() => parseModelArgs(["--all"], {}), /--confirm-all/);
  assert.equal(parseModelArgs(["--all", "--confirm-all"], {}).selection, "all");
});

test("dry-run parsing does not require API credentials or models", () => {
  const options = parseModelArgs(["--skills", "cro", "--dry-run"], {});
  assert.equal(options.dryRun, true);
  assert.equal(options.generatorModel, null);
  assert.deepEqual(options.skillNames, ["cro"]);
});

test("judge schema fixes result length and judgment requires every index", () => {
  const schema = buildJudgeSchema(3);
  assert.equal(schema.properties.results.minItems, 3);
  assert.equal(schema.properties.results.maxItems, 3);
  const result = (assertion_index) => ({
    assertion_index,
    passed: true,
    evidence: "Quoted response evidence",
    reason: "The response satisfies the assertion.",
  });
  assert.doesNotThrow(() => validateJudgment({
    results: [
      result(2),
      result(0),
      result(1),
    ],
  }, 3));
  assert.throws(() => validateJudgment({
    results: [
      result(0),
      result(0),
      result(2),
    ],
  }, 3), /missing or duplicated/);
  assert.throws(() => validateJudgment({ results: [{ ...result(0), evidence: "" }] }, 1), /must include response evidence/);
});

test("skill thresholds fail low-scoring cases and API errors", () => {
  const thresholds = { min_case_score: 0.8, min_skill_score: 0.85, max_failed_cases: 0 };
  const aggregate = summarizeResults([
    {
      skill_name: "cro",
      status: "evaluated",
      passed: true,
      assertion_count: 5,
      passed_assertions: 5,
      usage: { total: { input_tokens: 10, output_tokens: 5, total_tokens: 15 } },
    },
    {
      skill_name: "cro",
      status: "error",
      passed: false,
      assertion_count: 5,
      passed_assertions: 0,
      usage: { total: { input_tokens: 0, output_tokens: 0, total_tokens: 0 } },
    },
  ], thresholds);
  assert.equal(aggregate.status, "failed");
  assert.equal(aggregate.skills[0].api_errors, 1);
  assert.equal(aggregate.totals.score, 0.5);
});

test("model runner executes generation and judging before writing a passing result", async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "marketing-model-evals-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, "evals"), { recursive: true });
  fs.writeFileSync(path.join(root, "evals", "evals.schema.json"), schemaSource);
  fs.mkdirSync(path.join(root, "skills", "demo", "evals"), { recursive: true });
  fs.writeFileSync(
    path.join(root, "skills", "demo", "SKILL.md"),
    "---\nname: demo\ndescription: Demo skill\n---\n\nAnswer with a concrete recommendation.\n",
  );
  fs.writeFileSync(
    path.join(root, "skills", "demo", "evals", "evals.json"),
    JSON.stringify({
      skill_name: "demo",
      evals: [
        {
          id: 1,
          prompt: "What should we do?",
          expected_output: "Should make a concrete recommendation.",
          assertions: ["Makes a concrete recommendation"],
          files: [],
        },
      ],
    }),
  );

  const requests = [];
  const server = http.createServer((request, response) => {
    let body = "";
    request.setEncoding("utf8");
    request.on("data", (chunk) => { body += chunk; });
    request.on("end", () => {
      requests.push(JSON.parse(body));
      const isJudge = requests.length === 2;
      const outputText = isJudge
        ? JSON.stringify({
          results: [
            {
              assertion_index: 0,
              passed: true,
              evidence: "Use a focused onboarding checklist.",
              reason: "The response makes a concrete recommendation.",
            },
          ],
        })
        : "Use a focused onboarding checklist.";
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(JSON.stringify({
        model: isJudge ? "judge-resolved" : "generator-resolved",
        output: [
          { type: "message", content: [{ type: "output_text", text: outputText }] },
        ],
        usage: { input_tokens: 10, output_tokens: 5, total_tokens: 15 },
      }));
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());

  const address = server.address();
  const outputDir = path.join(root, "results");
  const originalLog = console.log;
  const originalError = console.error;
  console.log = () => {};
  console.error = () => {};
  let exitCode;
  try {
    exitCode = await main(
      ["--skills", "demo", "--output-dir", outputDir],
      root,
      {
        OPENAI_API_KEY: "test-key",
        OPENAI_BASE_URL: `http://127.0.0.1:${address.port}`,
        EVAL_GENERATOR_MODEL: "generator-requested",
        EVAL_JUDGE_MODEL: "judge-requested",
      },
    );
  } finally {
    console.log = originalLog;
    console.error = originalError;
  }

  assert.equal(exitCode, 0);
  assert.equal(requests.length, 2);
  assert.equal(requests[0].model, "generator-requested");
  assert.ok(!requests[0].instructions.includes("Should make a concrete recommendation."));
  assert.match(requests[1].input, /Should make a concrete recommendation/);
  const summary = JSON.parse(fs.readFileSync(path.join(outputDir, "summary.json"), "utf8"));
  assert.equal(summary.kind, "model_evaluation");
  assert.equal(summary.executed, true);
  assert.equal(summary.status, "passed");
  assert.equal(summary.totals.assertions, 1);
  const caseResult = JSON.parse(fs.readFileSync(path.join(outputDir, "results.jsonl"), "utf8").trim());
  assert.equal(caseResult.status, "evaluated");
  assert.equal(caseResult.models.generator_resolved, "generator-resolved");
  assert.equal(caseResult.assertions[0].passed, true);
});
