---

name: next-feature
description: Run one coding-agent session of the harness loop - get bearings, pick the highest-priority failing feature from harness/feature_list.json, implement it, verify it end-to-end, have the evaluator check it, then commit and log progress. Use when asked to continue development or work on the next feature.
argument-hint: "[feature-id]"
---

# One feature per session

Work on exactly **one** feature. If `$ARGUMENTS` names a feature id, use it; otherwise pick the
failing feature with the lowest `priority` number (ties: lowest id).

## 1. Get your bearings

1. `pwd`, `git status`, `git log --oneline -n 10`
2. Read the last entries of `harness/claude-progress.txt`.
3. Read `harness/feature_list.json` and choose the feature.
4. `bash harness/init.sh` — installs deps, starts the dev server, smoke-tests the board.
5. `pnpm test:e2e` — confirm the already-passing features still pass **before** you change
   anything. If something is broken, fix that first and note it in the progress log.

## 2. Implement

- Read the relevant code and the rules in `.claude/rules/`.
- Write the E2E test `test("<id>: ...")` in `e2e/` covering every step of the feature.
  Watch it fail first.
- Implement the feature. Add unit tests for new logic in `src/lib/`.

## 3. Verify

- `pnpm verify` (typecheck, lint, unit tests, feature list check) and `pnpm test:e2e` must pass.
- Spawn the `evaluator` subagent with the feature id. It is read-only and skeptical; if it returns
  FAIL, fix the issues and ask it again. Don't argue with it — make the evidence better.

## 4. Record

1. Flip `passes` to `true` for this feature only, using the Edit tool.
2. Commit with a descriptive message: `feat(<id>): <description>`.
3. Append a session entry to `harness/claude-progress.txt` (format in its header) and commit it
   (or include it in the same commit).
4. Leave the tree clean: `git status` shows nothing to commit.

If you run out of time or get stuck, don't flip `passes`. Commit working partial progress (tests
green), and write a `result: in-progress` or `blocked` entry that says exactly where to resume.
