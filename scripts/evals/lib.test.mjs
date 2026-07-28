import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  changedSkillsFromPaths,
  publicValidationResult,
  validateRepository,
} from "./lib.mjs";

const schemaSource = fs.readFileSync(
  new URL("../../evals/evals.schema.json", import.meta.url),
  "utf8",
);

function createRepo(document, fixtureFiles = []) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "marketing-evals-"));
  fs.mkdirSync(path.join(root, "evals"), { recursive: true });
  fs.writeFileSync(path.join(root, "evals", "evals.schema.json"), schemaSource);
  fs.mkdirSync(path.join(root, "skills", "demo", "evals"), { recursive: true });
  fs.writeFileSync(path.join(root, "skills", "demo", "SKILL.md"), "---\nname: demo\ndescription: Demo\n---\n");
  fs.writeFileSync(
    path.join(root, "skills", "demo", "evals", "evals.json"),
    JSON.stringify(document, null, 2),
  );
  for (const fixture of fixtureFiles) {
    const fixturePath = path.join(root, "skills", "demo", fixture);
    fs.mkdirSync(path.dirname(fixturePath), { recursive: true });
    fs.writeFileSync(fixturePath, "fixture");
  }
  return root;
}

function validDocument() {
  return {
    skill_name: "demo",
    evals: [
      {
        id: 1,
        prompt: "Help with this realistic task",
        expected_output: "Should provide a concrete result.",
        assertions: ["Provides a concrete result"],
        files: ["evals/fixtures/input.txt"],
      },
    ],
  };
}

test("accepts a valid eval document and fixture", (t) => {
  const root = createRepo(validDocument(), ["evals/fixtures/input.txt"]);
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const result = publicValidationResult(validateRepository(root));
  assert.equal(result.status, "passed");
  assert.deepEqual(
    [result.files_checked, result.cases_checked, result.assertions_checked, result.fixtures_checked],
    [1, 1, 1, 1],
  );
});

test("rejects schema drift, duplicate ids, and normalized duplicate assertions", (t) => {
  const document = validDocument();
  document.extra = true;
  document.evals.push({
    ...document.evals[0],
    id: 1,
    assertions: ["Provides a concrete result", " provides a concrete result "],
    files: [],
  });
  const root = createRepo(document, ["evals/fixtures/input.txt"]);
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const codes = validateRepository(root).errors.map((error) => error.code);
  assert.ok(codes.includes("schema.additional_property"));
  assert.ok(codes.includes("assertion.id_unique"));
  assert.ok(codes.includes("assertion.id_sequence"));
  assert.ok(codes.includes("assertion.assertion_trimmed"));
  assert.ok(codes.includes("assertion.assertion_unique"));
});

test("rejects mismatched skill names and unsafe or missing fixtures", (t) => {
  const document = validDocument();
  document.skill_name = "other";
  document.evals[0].files = ["../secret.txt", "evals/fixtures/missing.txt"];
  const root = createRepo(document);
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const codes = validateRepository(root).errors.map((error) => error.code);
  assert.ok(codes.includes("assertion.skill_name_matches_directory"));
  assert.ok(codes.includes("assertion.files_safe_path"));
  assert.ok(codes.includes("assertion.files_exists"));
});

test("extracts and sorts changed skill names from repository paths", () => {
  assert.deepEqual(
    changedSkillsFromPaths([
      "README.md",
      "skills/pricing/SKILL.md",
      "skills/cro/evals/evals.json",
      "skills/pricing/references/framework.md",
      "skills/not_valid/SKILL.md",
    ]),
    ["cro", "pricing"],
  );
});
