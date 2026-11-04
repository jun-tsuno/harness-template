# Kanban harness demo

A Next.js 16 + TypeScript kanban app that exists to exercise a Claude Code **harness**: the
instructions, hooks, permissions, subagents and state files that let an agent build the app one
verified feature at a time across many sessions. See `docs/harness.md` for the design.

@AGENTS.md

## Commands (pnpm only — never npm or yarn)

| Command                   | What it does                                                           |
| ------------------------- | ---------------------------------------------------------------------- |
| `bash harness/init.sh`    | Install deps if needed, start dev server on :3000, smoke-test          |
| `pnpm verify`             | typecheck + biome lint + Vitest + feature list check (fast, run often) |
| `pnpm test:e2e`           | Playwright E2E on :3100 with a fresh `data/e2e.db`                     |
| `pnpm harness:test-hooks` | Self-test of the hook scripts                                          |
| `pnpm format`             | biome format + safe fixes                                              |

## Layout

- `src/app/` — `page.tsx` (Server Component), `actions.ts` (Server Actions), `layout.tsx`
- `src/components/` — UI; client components only where interaction needs state
- `src/lib/` — `board-repository.ts` (SQL, pure functions), `db.ts` (connection), `validation.ts`
- `tests/unit/` — Vitest; `e2e/` — Playwright (one `Fxxx:` test per feature)
- `harness/` — `feature_list.json`, `claude-progress.txt`, `init.sh`
- `.claude/` — settings, hooks, rules (path-scoped), skills, agents

## Session routine (every session)

1. **Get bearings**: the SessionStart hook prints git state, feature status and the last progress
   entry. Read them. Run `bash harness/init.sh`, then `pnpm test:e2e` to catch regressions first.
2. **One feature only**: the highest-priority failing feature in `harness/feature_list.json`
   (or the one the user named). Don't start a second feature in the same session.
3. **Test first**: write `test("<id>: ...")` in `e2e/` covering every step; then implement.
4. **Verify**: `pnpm verify` and `pnpm test:e2e` green, then ask the `evaluator` subagent.
   Only a PASS lets you flip `passes` to `true`.
5. **Hand off**: commit (`feat(<id>): ...`), append to `harness/claude-progress.txt`, and leave
   `git status` clean.

`/next-feature` runs this routine. `/plan-features <idea>` adds features via the `planner` agent.
`/verify` runs every check and reports.

## Hard rules

- In `harness/feature_list.json` change **only** `passes`, only after verification. Hooks enforce
  this, and a passing feature needs an `Fxxx:` E2E test.
- Never skip, focus or delete tests to get green; never `--no-verify`, force-push or `reset --hard`.
- Don't call a feature done because unit tests pass. Done means a user can do it in the browser.
- No `alert`/`confirm`/`prompt` — use in-page UI.
- If something is unclear or blocked, record it in the progress log instead of guessing.
