---
name: verify
description: Run the full verification suite (typecheck, lint, unit tests, lessons file check, hook self-test, E2E) and report a pass/fail summary. Use before committing or when asked whether the project is healthy.
allowed-tools: Bash(pnpm verify) Bash(pnpm test:e2e) Bash(pnpm harness:test-hooks) Bash(git status)
---

Run these in order and stop at the first failure:

1. `pnpm verify` (typecheck, lint, unit tests, `harness/lessons.md` format)
2. `pnpm harness:test-hooks`
3. `pnpm test:e2e`

Report a short table: check | result | key failure lines. For a failure, quote the first relevant
error and name the file:line to look at. Don't fix anything unless the user asked you to.
