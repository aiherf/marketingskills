#!/usr/bin/env node
/**
 * Sync generated repository metadata with its canonical version sources.
 *
 * Usage:
 *   node .github/scripts/sync-skills.js
 *   node .github/scripts/sync-skills.js --check
 *
 * The newest release entry in VERSIONS.md is the plugin release version.
 * Each SKILL.md metadata.version is that individual skill's version.
 */

const fs = require("fs");
const path = require("path");

const ROOT_DIR = path.resolve(__dirname, "../..");
const SKILLS_DIR = path.join(ROOT_DIR, "skills");
const PLUGIN_FILE = ".claude-plugin/plugin.json";
const MARKETPLACE_FILE = ".claude-plugin/marketplace.json";
const VERSIONS_FILE = "VERSIONS.md";
const README_FILE = "README.md";
const CHINESE_README_FILE = "README.zh-CN.md";
const CHINESE_TRANSLATIONS_FILE =
  ".github/data/skill-descriptions.zh-CN.json";
const START_MARKER = "<!-- SKILLS:START -->";
const END_MARKER = "<!-- SKILLS:END -->";
const SYNC_COMMAND = "node .github/scripts/sync-skills.js";
const SEMVER_PATTERN = /^\d+\.\d+\.\d+$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function absolutePath(relativePath) {
  return path.join(ROOT_DIR, relativePath);
}

function parseScalar(value) {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }
  return value;
}

/** Parse the small YAML subset used in skill frontmatter. */
function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};

  const frontmatter = {};
  let currentSection = null;

  for (const line of match[1].split(/\r?\n/)) {
    if (!line.trim() || line.trimStart().startsWith("#")) continue;

    const indent = line.match(/^\s*/)[0].length;
    const trimmed = line.trim();
    const colonIndex = trimmed.indexOf(":");
    if (colonIndex === -1) continue;

    const key = trimmed.slice(0, colonIndex).trim();
    const value = trimmed.slice(colonIndex + 1).trim();

    if (indent === 0) {
      if (value === "") {
        frontmatter[key] = {};
        currentSection = key;
      } else {
        frontmatter[key] = parseScalar(value);
        currentSection = null;
      }
    } else if (currentSection) {
      frontmatter[currentSection][key] = parseScalar(value);
    }
  }

  return frontmatter;
}

/** Read and validate the canonical skill set. */
function getSkillsWithMetadata() {
  if (!fs.existsSync(SKILLS_DIR)) {
    throw new Error("skills/ directory does not exist");
  }

  const errors = [];
  const skills = fs
    .readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((entry) => {
      if (!entry.isDirectory()) return false;
      return fs.existsSync(path.join(SKILLS_DIR, entry.name, "SKILL.md"));
    })
    .map((entry) => {
      const relativeSkillFile = `skills/${entry.name}/SKILL.md`;
      const content = fs.readFileSync(absolutePath(relativeSkillFile), "utf8");
      const frontmatter = parseFrontmatter(content);

      if (!frontmatter.name) {
        errors.push(`${relativeSkillFile}: missing frontmatter name`);
      } else if (frontmatter.name !== entry.name) {
        errors.push(
          `${relativeSkillFile}: frontmatter name "${frontmatter.name}" must match directory "${entry.name}"`,
        );
      }
      if (!frontmatter.description) {
        errors.push(`${relativeSkillFile}: missing frontmatter description`);
      }
      const version = frontmatter.metadata && frontmatter.metadata.version;
      if (!SEMVER_PATTERN.test(version || "")) {
        errors.push(
          `${relativeSkillFile}: metadata.version must be semantic versioning`,
        );
      }

      return {
        dir: entry.name,
        name: frontmatter.name || entry.name,
        description: frontmatter.description || "",
        version: version || "",
      };
    })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

  const duplicateNames = skills
    .map((skill) => skill.name)
    .filter((name, index, names) => names.indexOf(name) !== index);
  if (duplicateNames.length > 0) {
    errors.push(`duplicate skill names: ${[...new Set(duplicateNames)].join(", ")}`);
  }
  if (skills.length === 0) {
    errors.push("skills/ does not contain any SKILL.md files");
  }
  if (errors.length > 0) {
    throw new Error(`Invalid skill metadata:\n- ${errors.join("\n- ")}`);
  }

  return skills;
}

/** Require one human-maintained Chinese description per canonical skill. */
function getChineseTranslations(skills) {
  const { value: translations } = parseJsonFile(CHINESE_TRANSLATIONS_FILE);

  if (!translations || Array.isArray(translations) || typeof translations !== "object") {
    throw new Error(`${CHINESE_TRANSLATIONS_FILE} must contain a JSON object`);
  }

  const skillNames = skills.map((skill) => skill.name);
  const skillNameSet = new Set(skillNames);
  const translationNames = Object.keys(translations);
  const missing = skillNames.filter(
    (name) =>
      typeof translations[name] !== "string" || translations[name].trim() === "",
  );
  const stale = translationNames.filter((name) => !skillNameSet.has(name)).sort();
  const errors = [];

  if (missing.length > 0) {
    errors.push(`missing Chinese translations: ${missing.join(", ")}`);
  }
  if (stale.length > 0) {
    errors.push(`translations without a matching skill: ${stale.join(", ")}`);
  }
  if (errors.length > 0) {
    throw new Error(
      `${CHINESE_TRANSLATIONS_FILE} is out of sync:\n- ${errors.join("\n- ")}\n` +
        "Add or rename the human-written translation, then run the sync command.",
    );
  }

  return translations;
}

function parseJsonFile(relativePath) {
  const content = fs.readFileSync(absolutePath(relativePath), "utf8");
  try {
    return { content, value: JSON.parse(content) };
  } catch (error) {
    throw new Error(`${relativePath}: invalid JSON (${error.message})`);
  }
}

function serializeJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function updateSkillCount(description, count, relativePath) {
  if (/\b\d+ marketing skills\b/i.test(description)) {
    return description.replace(
      /\b\d+ marketing skills\b/i,
      `${count} marketing skills`,
    );
  }
  if (/^marketing skills\b/i.test(description)) {
    return description.replace(
      /^marketing skills\b/i,
      `${count} marketing skills`,
    );
  }

  throw new Error(
    `${relativePath}: plugin description has no "marketing skills" phrase`,
  );
}

function parseVersionsDocument(content) {
  const recentChangesIndex = content.indexOf("\n## Recent Changes");
  if (recentChangesIndex === -1) {
    throw new Error(`${VERSIONS_FILE}: missing Recent Changes section`);
  }

  const releaseMatch = content
    .slice(recentChangesIndex)
    .match(/^###\s+(\d+\.\d+\.\d+)\s+\((\d{4}-\d{2}-\d{2})\)\s*$/m);
  if (!releaseMatch) {
    throw new Error(
      `${VERSIONS_FILE}: latest semantic release needs a YYYY-MM-DD date`,
    );
  }

  const tableStart = content.indexOf("| Skill | Version | Last Updated |");
  const tableEnd = content.indexOf("\n\n## Recent Changes", tableStart);
  if (tableStart === -1 || tableEnd === -1) {
    throw new Error(`${VERSIONS_FILE}: missing skill versions table`);
  }

  const rows = new Map();
  const tableLines = content.slice(tableStart, tableEnd).split(/\r?\n/);
  for (const line of tableLines.slice(2)) {
    const match = line.match(
      /^\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|$/,
    );
    if (!match) continue;

    const [, name, version, lastUpdated] = match;
    if (rows.has(name)) {
      throw new Error(`${VERSIONS_FILE}: duplicate row for ${name}`);
    }
    if (!SEMVER_PATTERN.test(version)) {
      throw new Error(`${VERSIONS_FILE}: invalid version for ${name}: ${version}`);
    }
    if (!DATE_PATTERN.test(lastUpdated)) {
      throw new Error(`${VERSIONS_FILE}: invalid Last Updated date for ${name}`);
    }
    rows.set(name, { version, lastUpdated });
  }

  return {
    releaseVersion: releaseMatch[1],
    releaseDate: releaseMatch[2],
    rows,
    tableStart,
    tableEnd,
  };
}

function updateLatestReleaseCount(content, count) {
  const recentChangesIndex = content.indexOf("\n## Recent Changes");
  const changes = content.slice(recentChangesIndex);
  const firstRelease = /^###\s+\d+\.\d+\.\d+[^\n]*$/m.exec(changes);
  if (!firstRelease) {
    throw new Error(`${VERSIONS_FILE}: missing latest release section`);
  }

  const sectionStart = recentChangesIndex + firstRelease.index;
  const remainingChanges = content.slice(
    sectionStart + firstRelease[0].length,
  );
  const nextRelease = /^###\s+\d+\.\d+\.\d+[^\n]*$/m.exec(remainingChanges);
  const sectionEnd = nextRelease
    ? sectionStart + firstRelease[0].length + nextRelease.index
    : content.length;
  const section = content.slice(sectionStart, sectionEnd);
  const countPattern = /^([ \t]*(?:-[ \t]*)?)(?:\*\*)?Total skills:[ \t]*\d+(?:[ \t]*\(unchanged\))?\.?(?:\*\*)?[ \t]*$/mi;
  const newSection = countPattern.test(section)
    ? section.replace(countPattern, `$1Total skills: ${count}`)
    : `${section.trimEnd()}\n- Total skills: ${count}\n\n`;

  return content.slice(0, sectionStart) + newSection + content.slice(sectionEnd);
}

function getVersionsResult(skills) {
  const content = fs.readFileSync(absolutePath(VERSIONS_FILE), "utf8");
  const parsed = parseVersionsDocument(content);
  const table = [
    "| Skill | Version | Last Updated |",
    "|-------|---------|--------------|",
    ...skills.map((skill) => {
      const existing = parsed.rows.get(skill.name);
      const lastUpdated =
        existing && existing.version === skill.version
          ? existing.lastUpdated
          : parsed.releaseDate;
      return `| ${skill.name} | ${skill.version} | ${lastUpdated} |`;
    }),
  ].join("\n");

  let newContent =
    content.slice(0, parsed.tableStart) +
    table +
    content.slice(parsed.tableEnd);
  const summaryPattern = /^Current versions of all(?: \d+)? skills\./m;
  if (!summaryPattern.test(newContent)) {
    throw new Error(`${VERSIONS_FILE}: missing skill count summary`);
  }
  newContent = newContent.replace(
    summaryPattern,
    `Current versions of all ${skills.length} skills.`,
  );
  newContent = updateLatestReleaseCount(newContent, skills.length);

  return {
    releaseVersion: parsed.releaseVersion,
    result: { content, newContent },
  };
}

function truncateDescription(description, maxLength = 120) {
  if (description.length <= maxLength) return description;

  const truncated = description.slice(0, maxLength);
  const lastSpace = truncated.lastIndexOf(" ");
  return `${truncated.slice(0, lastSpace > 0 ? lastSpace : maxLength)}...`;
}

function escapeTableCell(value) {
  return value.replace(/\r?\n/g, " ").replace(/\|/g, "\\|");
}

function generateSkillsTable(skills, { descriptionHeader, getDescription }) {
  const separator = "-".repeat(descriptionHeader.length + 2);
  const header = `| Skill | ${descriptionHeader} |\n|-------|${separator}|`;
  const rows = skills.map((skill) => {
    const link = `[${skill.name}](skills/${skill.dir}/)`;
    return `| ${link} | ${escapeTableCell(getDescription(skill))} |`;
  });

  return [header, ...rows].join("\n");
}

function findMarker(content, marker, fromIndex, relativePath) {
  const index = content.indexOf(marker, fromIndex);
  if (index === -1) {
    throw new Error(`${relativePath}: missing stable marker ${marker}`);
  }
  if (content.indexOf(marker, index + marker.length) !== -1) {
    throw new Error(`${relativePath}: marker ${marker} must appear exactly once`);
  }
  return index;
}

function replaceGeneratedSection(relativePath, table) {
  const filePath = absolutePath(relativePath);
  const content = fs.readFileSync(filePath, "utf8");
  const startIndex = findMarker(content, START_MARKER, 0, relativePath);
  const bodyStart = startIndex + START_MARKER.length;
  const endIndex = findMarker(content, END_MARKER, bodyStart, relativePath);

  if (endIndex < bodyStart) {
    throw new Error(`${relativePath}: skill list markers are in the wrong order`);
  }

  const generatedSection = `\n${table}\n`;
  const newContent =
    content.slice(0, bodyStart) + generatedSection + content.slice(endIndex);
  const currentSection = content.slice(bodyStart, endIndex);

  return { content, newContent, currentSection };
}

function parseSkillRows(section) {
  const rows = [];
  const rowPattern = /^\| \[([^\]]+)\]\(([^)]+)\) \|/gm;
  let match;
  while ((match = rowPattern.exec(section)) !== null) {
    rows.push({ name: match[1], link: match[2] });
  }
  return rows;
}

function describeReadmeDrift(result, skills) {
  const rows = parseSkillRows(result.currentSection);
  const expectedNames = skills.map((skill) => skill.name);
  const actualNames = rows.map((row) => row.name);
  const issues = [];

  if (rows.length !== skills.length) {
    issues.push(`count is ${rows.length}, expected ${skills.length}`);
  }

  const missing = expectedNames.filter((name) => !actualNames.includes(name));
  const unexpected = actualNames.filter((name) => !expectedNames.includes(name));
  if (missing.length > 0) issues.push(`missing names: ${missing.join(", ")}`);
  if (unexpected.length > 0) {
    issues.push(`unexpected names: ${unexpected.join(", ")}`);
  }
  if (
    missing.length === 0 &&
    unexpected.length === 0 &&
    actualNames.join("\n") !== expectedNames.join("\n")
  ) {
    issues.push("skill order is not canonical");
  }

  const badLinks = rows
    .filter((row) => row.link !== `skills/${row.name}/`)
    .map((row) => `${row.name} -> ${row.link}`);
  if (badLinks.length > 0) issues.push(`invalid links: ${badLinks.join(", ")}`);
  if (issues.length === 0) issues.push("generated descriptions or formatting differ");

  return issues.join("; ");
}

function getPluginResult(skillCount, releaseVersion) {
  const { content, value: plugin } = parseJsonFile(PLUGIN_FILE);
  if (typeof plugin.name !== "string" || typeof plugin.description !== "string") {
    throw new Error(`${PLUGIN_FILE}: missing name or description`);
  }

  plugin.version = releaseVersion;
  plugin.description = updateSkillCount(
    plugin.description,
    skillCount,
    PLUGIN_FILE,
  );

  return {
    plugin,
    result: { content, newContent: serializeJson(plugin) },
  };
}

function getMarketplaceResult(skills, canonicalPlugin, releaseVersion) {
  const { content, value: marketplace } = parseJsonFile(MARKETPLACE_FILE);
  const plugin =
    marketplace.plugins &&
    marketplace.plugins.find(
      (candidate) => candidate.name === canonicalPlugin.name,
    );
  if (!marketplace.metadata || !plugin || typeof plugin.description !== "string") {
    throw new Error(
      `${MARKETPLACE_FILE}: missing metadata or plugin ${canonicalPlugin.name}`,
    );
  }

  marketplace.metadata.version = releaseVersion;
  marketplace.metadata.description = canonicalPlugin.description;
  plugin.description = updateSkillCount(
    plugin.description,
    skills.length,
    MARKETPLACE_FILE,
  );
  delete plugin.skills;

  return {
    content,
    newContent: serializeJson(marketplace),
  };
}

function writeIfChanged(relativePath, result) {
  if (result.content === result.newContent) return false;
  fs.writeFileSync(absolutePath(relativePath), result.newContent);
  return true;
}

function parseArguments() {
  const args = process.argv.slice(2);
  if (args.includes("--help")) {
    console.log(`Usage: ${SYNC_COMMAND} [--check]`);
    process.exit(0);
  }
  const unknown = args.filter((arg) => arg !== "--check");
  if (unknown.length > 0) {
    throw new Error(`Unknown argument: ${unknown.join(", ")}`);
  }
  return { check: args.includes("--check") };
}

function main() {
  const { check } = parseArguments();
  const skills = getSkillsWithMetadata();
  const translations = getChineseTranslations(skills);
  const versions = getVersionsResult(skills);
  const plugin = getPluginResult(skills.length, versions.releaseVersion);
  const englishTable = generateSkillsTable(skills, {
    descriptionHeader: "Description",
    getDescription: (skill) => truncateDescription(skill.description),
  });
  const chineseTable = generateSkillsTable(skills, {
    descriptionHeader: "说明",
    getDescription: (skill) => translations[skill.name],
  });

  // Build every result before writing so a validation error cannot cause a partial sync.
  const results = [
    {
      relativePath: PLUGIN_FILE,
      result: plugin.result,
    },
    {
      relativePath: MARKETPLACE_FILE,
      result: getMarketplaceResult(
        skills,
        plugin.plugin,
        versions.releaseVersion,
      ),
    },
    {
      relativePath: VERSIONS_FILE,
      result: versions.result,
    },
    {
      relativePath: README_FILE,
      result: replaceGeneratedSection(README_FILE, englishTable),
      isReadme: true,
    },
    {
      relativePath: CHINESE_README_FILE,
      result: replaceGeneratedSection(CHINESE_README_FILE, chineseTable),
      isReadme: true,
    },
  ];

  if (check) {
    const drift = results.filter(({ result }) => result.content !== result.newContent);
    if (drift.length > 0) {
      const details = drift.map(({ relativePath, result, isReadme }) => {
        const reason = isReadme
          ? describeReadmeDrift(result, skills)
          : "release version, skill count, or generated metadata differ";
        return `${relativePath}: ${reason}`;
      });
      throw new Error(
        `Generated skill metadata is out of sync:\n- ${details.join("\n- ")}\n` +
          `Run \`${SYNC_COMMAND}\` and commit the result.`,
      );
    }
    console.log(
      `Verified release ${versions.releaseVersion} and ${skills.length} skills: names, links, count, order, and Chinese translations are in sync`,
    );
    return;
  }

  const updated = results
    .filter(({ relativePath, result }) => writeIfChanged(relativePath, result))
    .map(({ relativePath }) => relativePath);

  if (updated.length === 0) {
    console.log(`Everything is already in sync (${skills.length} skills)`);
    return;
  }

  for (const relativePath of updated) {
    console.log(`Updated ${relativePath}`);
  }
  console.log(`Synced ${skills.length} skills`);
}

try {
  main();
} catch (error) {
  console.error(`ERROR: ${error.message}`);
  process.exitCode = 1;
}
