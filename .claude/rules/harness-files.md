---
paths:
  - "harness/**"
  - ".claude/**"
---

# Harness file rules

- `harness/lessons.md` is the project memory, loaded into every session through `CLAUDE.md`.
  Change it only through `/learn` with the Edit tool (Bash writes to it are blocked by a hook).
  Never delete or weaken a lesson without the user's approval; retire it with
  `status: retired (<reason>)` instead. `pnpm harness:check` validates the format.
- `harness/init.sh`: keep it idempotent. If you change how the app starts, update it in the same
  commit.
- `.claude/hooks/*.sh`: after changing a hook, update `scripts/test-hooks.sh` and run
  `pnpm harness:test-hooks`.
- Markdown with YAML frontmatter (skills, agents, rules) must start with `---` on line 1 followed
  directly by the YAML keys. Biome is configured to skip `*.md`; don't run other formatters on them.
