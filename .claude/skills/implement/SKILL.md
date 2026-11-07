---
name: implement
description: Implement a change from a GitHub issue number or a free-text request - understand it, agree on acceptance criteria, write E2E tests first, implement, verify, have the evaluator check it, commit, and record any lessons learned. Use when asked to implement an issue, a feature, or a bug fix.
argument-hint: "<issue number like #12 | what to build>"
---

# Implement: $ARGUMENTS

## 1. Understand the task
1. If `$ARGUMENTS` is an issue number (`#12` or `12`), read the issue and its comments with the
   GitHub tools you have (GitHub MCP `issue_read`, or `gh issue view <n> --comments`).
   Otherwise the request text is the task.
2. Re-read `harness/lessons.md` items that touch the area you're about to change.
3. Write down **acceptance criteria**: 2-6 concrete, user-observable checks ("click X, see Y").
   For larger or vague tasks, ask the `planner` subagent to draft them. If something essential is
   ambiguous, ask the user before coding instead of guessing.

## 2. Prepare
1. `git status` must be clean (or you know why it isn't).
2. `bash harness/init.sh`, then `pnpm test:e2e`: make sure the current state is green **before**
   you change anything, so later failures are yours.

## 3. Test first, then implement
- Add E2E tests in `e2e/` that cover every acceptance criterion through the UI. Name them by the
  behaviour; for issues, append the number: `test("shows a placeholder in empty columns (#12)")`.
  Run them and watch them fail.
- Implement the change. Add Vitest unit tests for new logic in `src/lib/`.

## 4. Verify
- `pnpm verify` and `pnpm test:e2e` must pass.
- Spawn the `evaluator` subagent with the task and your acceptance criteria. If it returns FAIL,
  fix the problems and ask again. Never weaken a test to satisfy it.

## 5. Finish
1. Commit: `feat: <summary> (#<issue>)`, or `fix: ...`. Use `Closes #<n>` in the body if the
   change fully resolves the issue.
2. **Lessons**: did the user correct you, did a hook block you for a reason worth remembering,
   or did you lose time to a non-obvious gotcha? Record each with `/learn` (same commit or a
   follow-up `chore(lessons): ...` commit). If nothing new was learned, say so.
3. Leave `git status` clean and summarise: what changed, how it was verified, lessons recorded.
