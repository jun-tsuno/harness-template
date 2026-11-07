# Kanban harness demo

A Next.js 16 + TypeScript kanban app that exists to exercise a Claude Code **harness**: the
instructions, hooks, permissions, subagents and project memory that let an agent implement
issues safely and get better across sessions. See `docs/harness.md` for the design.

@AGENTS.md

## Project memory (read first, follow always)

Lessons learned in earlier sessions — prohibitions, requirements and gotchas. They are hard rules.
When the user corrects you or you learn something future sessions need, record it with `/learn`.

@harness/lessons.md

## Commands (pnpm only)

| Command | What it does |
|---|---|
| `bash harness/init.sh` | Install deps if needed, start dev server on :3000, smoke-test |
| `pnpm verify` | typecheck + biome lint + Vitest + harness checks (fast, run often) |
| `pnpm test:e2e` | Playwright E2E on :3100 with a fresh `data/e2e.db` |
| `pnpm harness:test-hooks` | Self-test of the hook scripts |
| `pnpm format` | biome format + safe fixes (skips Markdown) |

## Layout

- `src/app/` — `page.tsx` (Server Component), `actions.ts` (Server Actions), `layout.tsx`
- `src/components/` — UI; client components only where interaction needs state
- `src/lib/` — `board-repository.ts` (SQL, pure functions), `db.ts` (connection), `validation.ts`
- `tests/unit/` — Vitest; `e2e/` — Playwright
- `harness/` — `lessons.md` (project memory), `init.sh`
- `.claude/` — settings, hooks, rules (path-scoped), skills, agents

## Workflow

Tasks come from a GitHub issue or the user's prompt — not from files in this repo.
`/implement <#issue | request>` runs the whole routine:

1. **Understand**: read the issue/request and write user-observable acceptance criteria
   (use the `planner` subagent for big or vague tasks). Ask when something essential is unclear.
2. **Baseline**: `bash harness/init.sh` and `pnpm test:e2e` are green before you change anything.
3. **Test first**: E2E tests for every acceptance criterion, then the implementation.
4. **Verify**: `pnpm verify` + `pnpm test:e2e` green, then the `evaluator` subagent must PASS.
5. **Finish**: commit (`feat: ... (#N)`), record new lessons with `/learn`, leave `git status` clean.

`/verify` runs every check and reports.

## Hard rules

- Never skip, focus or delete tests to get green; never `--no-verify`, force-push or `reset --hard`.
- Done means a user can do it in the browser, not that unit tests pass.
- No `alert`/`confirm`/`prompt` — use in-page UI.
- Edit `harness/lessons.md` only via `/learn`; never drop a lesson without the user's approval.
