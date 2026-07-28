import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

export const RESULT_SCHEMA_VERSION = 1;
export const EVAL_SCHEMA_PATH = "evals/evals.schema.json";
export const EVAL_FILE_SUFFIX = "evals/evals.json";

const SKILL_NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function jsonType(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  if (Number.isInteger(value)) return "integer";
  return typeof value === "object" ? "object" : typeof value;
}

function addError(errors, file, pointer, code, message) {
  errors.push({ file, path: pointer, code, message });
}

function validateSchemaNode(value, schema, context, pointer = "$") {
  const { errors, file } = context;
  const actualType = jsonType(value);

  if (schema.type) {
    const allowedTypes = Array.isArray(schema.type) ? schema.type : [schema.type];
    const matches = allowedTypes.some((type) => {
      if (type === "number") return actualType === "number" || actualType === "integer";
      return actualType === type;
    });
    if (!matches) {
      addError(
        errors,
        file,
        pointer,
        "schema.type",
        `expected ${allowedTypes.join(" or ")}, got ${actualType}`,
      );
      return;
    }
  }

  if (actualType === "object") {
    const properties = schema.properties ?? {};
    for (const required of schema.required ?? []) {
      if (!Object.hasOwn(value, required)) {
        addError(errors, file, pointer, "schema.required", `missing required property '${required}'`);
      }
    }
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(value)) {
        if (!Object.hasOwn(properties, key)) {
          addError(errors, file, `${pointer}.${key}`, "schema.additional_property", "unexpected property");
        }
      }
    }
    for (const [key, propertySchema] of Object.entries(properties)) {
      if (Object.hasOwn(value, key)) {
        validateSchemaNode(value[key], propertySchema, context, `${pointer}.${key}`);
      }
    }
  }

  if (actualType === "array") {
    if (schema.minItems !== undefined && value.length < schema.minItems) {
      addError(errors, file, pointer, "schema.min_items", `expected at least ${schema.minItems} item(s)`);
    }
    if (schema.uniqueItems) {
      const seen = new Set();
      value.forEach((item, index) => {
        const serialized = JSON.stringify(item);
        if (seen.has(serialized)) {
          addError(errors, file, `${pointer}[${index}]`, "schema.unique_items", "duplicate array item");
        }
        seen.add(serialized);
      });
    }
    if (schema.items) {
      value.forEach((item, index) => {
        validateSchemaNode(item, schema.items, context, `${pointer}[${index}]`);
      });
    }
  }

  if (actualType === "string") {
    if (schema.minLength !== undefined && value.length < schema.minLength) {
      addError(errors, file, pointer, "schema.min_length", `expected at least ${schema.minLength} character(s)`);
    }
    if (schema.maxLength !== undefined && value.length > schema.maxLength) {
      addError(errors, file, pointer, "schema.max_length", `expected at most ${schema.maxLength} character(s)`);
    }
    if (schema.pattern && !(new RegExp(schema.pattern).test(value))) {
      addError(errors, file, pointer, "schema.pattern", `value does not match ${schema.pattern}`);
    }
  }

  if ((actualType === "integer" || actualType === "number") && schema.minimum !== undefined) {
    if (value < schema.minimum) {
      addError(errors, file, pointer, "schema.minimum", `expected a value >= ${schema.minimum}`);
    }
  }
}

export function listSkillNames(repoRoot) {
  const skillsDir = path.join(repoRoot, "skills");
  if (!fs.existsSync(skillsDir)) return [];
  return fs.readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && SKILL_NAME_PATTERN.test(entry.name))
    .filter((entry) => fs.existsSync(path.join(skillsDir, entry.name, "SKILL.md")))
    .map((entry) => entry.name)
    .sort();
}

export function listEvalFiles(repoRoot) {
  return listSkillNames(repoRoot)
    .map((skillName) => path.join("skills", skillName, EVAL_FILE_SUFFIX))
    .filter((relativePath) => fs.existsSync(path.join(repoRoot, relativePath)));
}

function validateFixturePath(repoRoot, skillName, fixture, errors, evalFile, pointer) {
  if (fixture !== fixture.trim()) {
    addError(errors, evalFile, pointer, "assertion.files_trimmed", "fixture path must not have outer whitespace");
    return;
  }
  if (fixture.includes("\\")) {
    addError(errors, evalFile, pointer, "assertion.files_posix", "fixture path must use forward slashes");
    return;
  }
  if (path.isAbsolute(fixture) || path.win32.isAbsolute(fixture)) {
    addError(errors, evalFile, pointer, "assertion.files_relative", "fixture path must be relative to the skill directory");
    return;
  }
  const segments = fixture.split("/");
  if (segments.some((segment) => segment === "" || segment === "." || segment === "..")) {
    addError(errors, evalFile, pointer, "assertion.files_safe_path", "fixture path must not contain empty, '.' or '..' segments");
    return;
  }

  const skillRoot = path.resolve(repoRoot, "skills", skillName);
  const resolved = path.resolve(skillRoot, fixture);
  if (resolved === skillRoot || !resolved.startsWith(`${skillRoot}${path.sep}`)) {
    addError(errors, evalFile, pointer, "assertion.files_safe_path", "fixture path escapes the skill directory");
    return;
  }
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
    addError(errors, evalFile, pointer, "assertion.files_exists", `fixture does not exist: ${fixture}`);
    return;
  }
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(fs.readFileSync(resolved));
  } catch {
    addError(errors, evalFile, pointer, "assertion.files_utf8", "fixture must be valid UTF-8 text");
  }
}

function validateDocumentAssertions(document, repoRoot, evalFile, errors) {
  const skillName = path.dirname(path.dirname(evalFile)).split(path.sep).at(-1);
  if (document.skill_name !== undefined && document.skill_name !== skillName) {
    addError(
      errors,
      evalFile,
      "$.skill_name",
      "assertion.skill_name_matches_directory",
      `expected '${skillName}', got '${document.skill_name}'`,
    );
  }

  if (!Array.isArray(document.evals)) return;
  const seenIds = new Set();
  document.evals.forEach((evalCase, caseIndex) => {
    if (!evalCase || typeof evalCase !== "object" || Array.isArray(evalCase)) return;
    const casePointer = `$.evals[${caseIndex}]`;

    if (Number.isInteger(evalCase.id)) {
      if (seenIds.has(evalCase.id)) {
        addError(errors, evalFile, `${casePointer}.id`, "assertion.id_unique", `duplicate id ${evalCase.id}`);
      }
      seenIds.add(evalCase.id);
      if (evalCase.id !== caseIndex + 1) {
        addError(
          errors,
          evalFile,
          `${casePointer}.id`,
          "assertion.id_sequence",
          `expected id ${caseIndex + 1} at this position, got ${evalCase.id}`,
        );
      }
    }

    for (const field of ["prompt", "expected_output"]) {
      if (typeof evalCase[field] === "string" && evalCase[field] !== evalCase[field].trim()) {
        addError(errors, evalFile, `${casePointer}.${field}`, `assertion.${field}_trimmed`, `${field} must not have outer whitespace`);
      }
    }

    if (Array.isArray(evalCase.assertions)) {
      const normalizedAssertions = new Set();
      evalCase.assertions.forEach((assertion, assertionIndex) => {
        if (typeof assertion !== "string") return;
        const pointer = `${casePointer}.assertions[${assertionIndex}]`;
        if (assertion !== assertion.trim()) {
          addError(errors, evalFile, pointer, "assertion.assertion_trimmed", "assertion must not have outer whitespace");
        }
        const normalized = assertion.trim().toLocaleLowerCase("en-US");
        if (normalizedAssertions.has(normalized)) {
          addError(errors, evalFile, pointer, "assertion.assertion_unique", "assertions must be unique after trim and case folding");
        }
        normalizedAssertions.add(normalized);
      });
    }

    if (Array.isArray(evalCase.files)) {
      const normalizedFiles = new Set();
      evalCase.files.forEach((fixture, fixtureIndex) => {
        if (typeof fixture !== "string") return;
        const pointer = `${casePointer}.files[${fixtureIndex}]`;
        const normalized = fixture.trim();
        if (normalizedFiles.has(normalized)) {
          addError(errors, evalFile, pointer, "assertion.files_unique", "fixture paths must be unique after trimming");
        }
        normalizedFiles.add(normalized);
        validateFixturePath(repoRoot, skillName, fixture, errors, evalFile, pointer);
      });
    }
  });
}

export function validateRepository(repoRoot, options = {}) {
  const schemaFile = path.join(repoRoot, EVAL_SCHEMA_PATH);
  const errors = [];
  let schema;
  try {
    schema = JSON.parse(fs.readFileSync(schemaFile, "utf8"));
  } catch (error) {
    addError(errors, EVAL_SCHEMA_PATH, "$", "schema.invalid", error.message);
    return buildValidationResult([], errors);
  }

  const allSkills = listSkillNames(repoRoot);
  const requestedSkills = options.skillNames ? [...new Set(options.skillNames)].sort() : allSkills;
  const documents = [];

  for (const skillName of requestedSkills) {
    if (!allSkills.includes(skillName)) {
      addError(errors, `skills/${skillName}`, "$", "assertion.skill_exists", `unknown skill '${skillName}'`);
      continue;
    }
    const relativeFile = path.join("skills", skillName, EVAL_FILE_SUFFIX);
    const absoluteFile = path.join(repoRoot, relativeFile);
    if (!fs.existsSync(absoluteFile)) {
      addError(errors, relativeFile, "$", "assertion.eval_file_exists", `missing ${EVAL_FILE_SUFFIX}`);
      continue;
    }

    let document;
    try {
      document = JSON.parse(fs.readFileSync(absoluteFile, "utf8"));
    } catch (error) {
      addError(errors, relativeFile, "$", "schema.invalid_json", error.message);
      continue;
    }

    validateSchemaNode(document, schema, { errors, file: relativeFile });
    validateDocumentAssertions(document, repoRoot, relativeFile, errors);
    documents.push({ skillName, relativeFile, document });
  }

  return buildValidationResult(documents, errors);
}

function buildValidationResult(documents, errors) {
  const evalCases = documents.flatMap(({ document }) => Array.isArray(document.evals) ? document.evals : []);
  const assertions = evalCases.flatMap((evalCase) => Array.isArray(evalCase.assertions) ? evalCase.assertions : []);
  const fixtures = evalCases.flatMap((evalCase) => Array.isArray(evalCase.files) ? evalCase.files : []);
  return {
    schema_version: RESULT_SCHEMA_VERSION,
    kind: "static_validation",
    status: errors.length === 0 ? "passed" : "failed",
    executed: true,
    files_checked: documents.length,
    cases_checked: evalCases.length,
    assertions_checked: assertions.length,
    fixtures_checked: fixtures.length,
    errors,
    documents,
  };
}

export function parseSkillList(value) {
  if (!value) return [];
  const skills = value.split(",").map((item) => item.trim()).filter(Boolean);
  const invalid = skills.filter((skill) => !SKILL_NAME_PATTERN.test(skill));
  if (invalid.length > 0) throw new Error(`invalid skill name(s): ${invalid.join(", ")}`);
  return [...new Set(skills)].sort();
}

export function changedSkillNames(repoRoot, base, head = "HEAD") {
  if (!base) throw new Error("--base is required with --changed");
  let output;
  try {
    output = execFileSync(
      "git",
      ["diff", "--name-only", "--diff-filter=ACMR", base, head, "--", "skills"],
      { cwd: repoRoot, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
    );
  } catch (error) {
    const details = error.stderr?.trim() || error.message;
    throw new Error(`unable to diff ${base}..${head}: ${details}`);
  }
  return changedSkillsFromPaths(output.split("\n"));
}

export function changedSkillsFromPaths(paths) {
  const skills = new Set();
  for (const filePath of paths) {
    const normalized = filePath.trim().replaceAll("\\", "/");
    const match = /^skills\/([a-z0-9]+(?:-[a-z0-9]+)*)(?:\/|$)/.exec(normalized);
    if (match) skills.add(match[1]);
  }
  return [...skills].sort();
}

export function selectChangedSkills(repoRoot, base, head = "HEAD") {
  const changed = changedSkillNames(repoRoot, base, head);
  const available = new Set(listEvalFiles(repoRoot).map((file) => file.split(path.sep)[1]));
  return {
    changed,
    selected: changed.filter((skill) => available.has(skill)),
    without_evals: changed.filter((skill) => !available.has(skill)),
  };
}

export function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

export function publicValidationResult(result) {
  const { documents: _documents, ...publicResult } = result;
  return publicResult;
}
