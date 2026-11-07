#!/usr/bin/env node
// Validates harness/lessons.md (the project memory imported by CLAUDE.md).
//  - every entry is "## L<NNN>: <rule>" followed by type / why / source / status lines
//  - ids are unique; type and status use the allowed values
//  - the file stays under MAX_LINES so it stays cheap to load into every session
// Exit 0 = OK, exit 1 = problems (printed to stderr).
import { readFileSync } from "node:fs";

const FILE = "harness/lessons.md";
const MAX_LINES = 200;
const TYPES = ["prohibition", "requirement", "gotcha"];
const FIELDS = ["type", "why", "source", "status"];

const text = readFileSync(FILE, "utf8");
const lines = text.split("\n");
const errors = [];

if (lines.length > MAX_LINES) {
  errors.push(
    `${lines.length} lines > ${MAX_LINES}: consolidate lessons or promote stable ones to .claude/rules/`,
  );
}

// Entries start after the first horizontal rule; everything above it is the header/format docs.
const body = text.slice(text.indexOf("\n---\n") + 1);
const blocks = body.split(/^(?=## )/m).filter((block) => block.startsWith("## "));
const ids = new Set();
let active = 0;

for (const block of blocks) {
  const heading = block.split("\n")[0];
  const match = /^## (L\d{3,}): (\S.*)$/.exec(heading);
  if (!match) {
    errors.push(`bad heading "${heading}" (expected "## L<NNN>: <rule>")`);
    continue;
  }
  const [, id] = match;
  if (ids.has(id)) errors.push(`${id}: duplicate id`);
  ids.add(id);

  const fields = Object.fromEntries(
    [...block.matchAll(/^- (\w+): (.+)$/gm)].map(([, key, value]) => [key, value.trim()]),
  );
  for (const field of FIELDS) {
    if (!fields[field]) errors.push(`${id}: missing "- ${field}: ..."`);
  }
  if (fields.type && !TYPES.includes(fields.type)) {
    errors.push(`${id}: type must be one of ${TYPES.join(" | ")}`);
  }
  if (fields.status && !/^(active|retired \(.+\)|promoted -> \S+)$/.test(fields.status)) {
    errors.push(`${id}: status must be "active", "retired (<reason>)" or "promoted -> <path>"`);
  }
  if (fields.source && !/\(\d{4}-\d{2}-\d{2}\)$/.test(fields.source)) {
    errors.push(`${id}: source must end with a date, e.g. "user correction (2026-11-07)"`);
  }
  if (fields.status === "active") active += 1;
}

if (errors.length > 0) {
  console.error(`${FILE} check failed (${errors.length}):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}
console.log(`lessons OK: ${active} active / ${blocks.length} total, ${lines.length} lines`);
