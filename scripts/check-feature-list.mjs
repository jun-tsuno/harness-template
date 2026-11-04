#!/usr/bin/env node
// Validates harness/feature_list.json.
//  1. Schema: every feature has id/category/priority/description/steps/passes.
//  2. Immutability: compared with the committed version (git HEAD), existing features may only
//     change `passes`. Features may be appended but never removed or reordered.
//  3. Evidence: every feature with `passes: true` has an E2E test titled "<id>: ..." in e2e/.
// Exit 0 = OK, exit 1 = violations (printed to stderr).
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const FILE = "harness/feature_list.json";
const IMMUTABLE = ["id", "category", "priority", "description", "steps"];
const errors = [];

function load(text, label) {
  try {
    const data = JSON.parse(text);
    if (!Array.isArray(data.features)) throw new Error("`features` must be an array");
    return data.features;
  } catch (error) {
    errors.push(`${label}: invalid JSON (${error.message})`);
    return null;
  }
}

const current = load(readFileSync(FILE, "utf8"), FILE);

if (current) {
  const ids = new Set();
  for (const [index, f] of current.entries()) {
    const where = `features[${index}]${f?.id ? ` (${f.id})` : ""}`;
    if (typeof f.id !== "string" || !/^F\d{3,}$/.test(f.id)) errors.push(`${where}: bad id`);
    if (ids.has(f.id)) errors.push(`${where}: duplicate id`);
    ids.add(f.id);
    if (typeof f.category !== "string" || !f.category) errors.push(`${where}: missing category`);
    if (!Number.isInteger(f.priority)) errors.push(`${where}: priority must be an integer`);
    if (typeof f.description !== "string" || !f.description)
      errors.push(`${where}: missing description`);
    if (
      !Array.isArray(f.steps) ||
      f.steps.length === 0 ||
      f.steps.some((s) => typeof s !== "string")
    )
      errors.push(`${where}: steps must be a non-empty string array`);
    if (typeof f.passes !== "boolean") errors.push(`${where}: passes must be boolean`);
  }

  // Immutability against HEAD (skipped when the file is not committed yet).
  let committedText = null;
  try {
    committedText = execFileSync("git", ["show", `HEAD:${FILE}`], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    committedText = null;
  }
  const committed = committedText ? load(committedText, `HEAD:${FILE}`) : null;
  if (committed) {
    committed.forEach((before, index) => {
      const after = current[index];
      if (!after || after.id !== before.id) {
        errors.push(`${before.id}: removed or reordered (features may only be appended)`);
        return;
      }
      for (const key of IMMUTABLE) {
        if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) {
          errors.push(`${before.id}: "${key}" changed — only "passes" may be edited`);
        }
      }
    });
  }

  // Evidence: passing features need an E2E test named after their id.
  const specs = readdirSync("e2e")
    .filter((name) => name.endsWith(".spec.ts"))
    .map((name) => readFileSync(join("e2e", name), "utf8"))
    .join("\n");
  for (const f of current.filter((feature) => feature.passes === true)) {
    const pattern = new RegExp(`test\\(\\s*["'\`]${f.id}:`);
    if (!pattern.test(specs)) {
      errors.push(`${f.id}: passes=true but no E2E test titled "${f.id}: ..." exists in e2e/`);
    }
  }
}

if (errors.length > 0) {
  console.error(`feature_list check failed (${errors.length}):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}
const passing = current.filter((f) => f.passes).length;
console.log(`feature_list OK: ${passing}/${current.length} passing`);
