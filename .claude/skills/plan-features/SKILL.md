---

name: plan-features
description: Turn a short product idea into new end-to-end testable features appended to harness/feature_list.json, using the planner subagent. Use when the user wants to add a batch of features or extend the spec.
argument-hint: "<idea in 1-4 sentences>"
disable-model-invocation: true
---

1. Spawn the `planner` subagent with the idea: `$ARGUMENTS`. It returns a JSON array of features.
2. Check every proposed feature:
   - it is observable from the UI and can be verified with a Playwright test;
   - its `steps` are concrete (what to click/type, what the user should see);
   - it does not duplicate or contradict an existing feature.
3. Assign ids continuing from the highest existing id, set `passes: false`, and **append** them to
   the end of `features` in `harness/feature_list.json` with the Edit tool. Never modify existing
   entries.
4. Run `pnpm harness:check`, then commit: `chore(harness): plan <n> features for <topic>`.
5. Append a progress entry that lists the new ids.
