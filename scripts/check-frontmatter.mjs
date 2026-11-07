#!/usr/bin/env node
// Validates YAML frontmatter of Claude Code config Markdown (skills, agents, rules, commands).
// A broken frontmatter is silently ignored by Claude Code, so check it explicitly:
//  - line 1 is exactly "---" and line 2 is a "key: value" line (no blank line)
//  - the block is closed by "---"
//  - required keys: skills -> name, description; agents -> name, description; rules -> paths
// Exit 0 = OK, exit 1 = problems.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const REQUIRED = [
  [/^\.claude\/skills\/[^/]+\/SKILL\.md$/, ["name", "description"]],
  [/^\.claude\/agents\/[^/]+\.md$/, ["name", "description"]],
  [/^\.claude\/rules\/[^/]+\.md$/, ["paths"]],
  [/^\.claude\/commands\/[^/]+\.md$/, ["description"]],
];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const errors = [];
const files = walk(".claude").filter((path) => path.endsWith(".md"));
for (const file of files) {
  const required = REQUIRED.find(([pattern]) => pattern.test(file))?.[1];
  if (!required) continue;
  const lines = readFileSync(file, "utf8").split("\n");
  if (lines[0] !== "---" || !/^[\w-]+:/.test(lines[1] ?? "")) {
    errors.push(`${file}: frontmatter must start with "---" on line 1 followed by "key: value"`);
    continue;
  }
  const end = lines.indexOf("---", 1);
  if (end === -1) {
    errors.push(`${file}: frontmatter is not closed with "---"`);
    continue;
  }
  const keys = lines
    .slice(1, end)
    .map((line) => /^([\w-]+):/.exec(line)?.[1])
    .filter(Boolean);
  for (const key of required) {
    if (!keys.includes(key)) errors.push(`${file}: missing "${key}" in frontmatter`);
  }
}

if (errors.length > 0) {
  console.error(`frontmatter check failed (${errors.length}):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}
console.log(`frontmatter OK: ${files.length} files`);
