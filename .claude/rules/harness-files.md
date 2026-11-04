---

paths:

- "harness/**"

---

# Harness file rules

- `harness/feature_list.json`: you may ONLY change `passes` from `false` to `true`, after the
  feature's E2E test passes and the evaluator subagent returned PASS. Never edit `id`, `category`,
  `priority`, `description` or `steps`, never delete or reorder features. New features are appended
  through `/plan-features`. Edit it with the Edit tool (Bash writes are blocked by a hook).
- `harness/claude-progress.txt`: append one entry per session at the bottom using the format in the
  file header. Never rewrite earlier entries.
- `harness/init.sh`: keep it idempotent. If you change how the app starts, update it in the same
  commit.
