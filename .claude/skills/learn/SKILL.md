---
name: learn
description: Record a lasting prohibition, requirement or gotcha in the project memory (harness/lessons.md), which CLAUDE.md loads into every future session. Use when the user corrects you or states a standing rule, when a hook blocked you for a reason worth remembering, or after losing time to a non-obvious pitfall.
argument-hint: "<the rule or what went wrong>"
---

# Record a lesson: $ARGUMENTS

1. Read `harness/lessons.md`.
2. Decide whether this deserves a lesson:
   - **Yes**: it should apply to future sessions (a standing preference, a prohibition, a pitfall
     in this codebase or toolchain).
   - **No**: a one-off instruction for the current task, or something already obvious from the
     code. Tell the user you're not recording it and why.
3. If an existing lesson covers it, **update that entry** (sharpen the rule, extend `why`) instead
   of adding a duplicate. If it contradicts an active lesson, ask the user which one wins and set
   the loser to `status: retired (<reason>)`.
4. Otherwise append a new entry at the end with the next id, using the Edit tool:

   ```
   ## L<NNN>: <imperative rule, one line, specific>
   - type: prohibition | requirement | gotcha
   - why: <what went wrong or why it matters, one or two sentences>
   - source: <user correction | hook block | issue #N | discovered> (<YYYY-MM-DD>)
   - status: active
   ```

   Write the rule so that a future session with no context can follow it: name the command, file
   or API, and say what to do instead.
5. `pnpm harness:check` must pass (the post-edit hook also runs it).
6. If the lesson is stable and tied to specific files, suggest promoting it to a path-scoped rule
   in `.claude/rules/` (then set `status: promoted -> <path>`). If the lesson is something that
   must never happen, suggest enforcing it with a hook as well.
7. Tell the user which entry you added or changed.
