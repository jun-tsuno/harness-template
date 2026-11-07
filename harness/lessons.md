# Lessons learned

Prohibitions and requirements learned in past sessions. `CLAUDE.md` imports this file, so it is
loaded into every session. **Follow every lesson here.** If one conflicts with a request, say so
before acting.

How to maintain this file (details: `/learn`):

- Add an entry when the user corrects you, a hook blocks you for a reason worth remembering, or
  you find a non-obvious gotcha that cost time. One lesson per entry, imperative, specific.
- Edit only with the Edit tool. Never delete a lesson without the user's approval; to retire one,
  set `status: retired` and say why.
- Keep the file under 200 lines. When a lesson is stable and tied to specific files, promote it to
  `.claude/rules/*.md` and mark it `status: promoted -> <rule file>`.

Entry format:

```
## L<NNN>: <imperative rule>
- type: prohibition | requirement | gotcha
- why: <what went wrong or why it matters>
- source: <user correction | hook block | issue #N | discovered> (<YYYY-MM-DD>)
- status: active | retired (<reason>) | promoted -> <path>
```

---

## L001: Use http://localhost (not 127.0.0.1) for the dev server in E2E and browser checks
- type: gotcha
- why: Next.js 16 blocks dev resources (/_next/*) for non-localhost origins, so the page never hydrates and every click silently does nothing.
- source: discovered (2026-11-04)
- status: active

## L002: Do not reset the E2E database in Playwright globalSetup
- type: prohibition
- why: Playwright starts webServer before globalSetup; deleting the DB under a running server makes every write fail. Reset it inside the webServer command (scripts/reset-e2e-db.mjs).
- source: discovered (2026-11-04)
- status: active

## L003: Wait for hydration (gotoBoard / html[data-hydrated="true"]) before interacting in E2E
- type: requirement
- why: Clicking before React hydrates either does nothing (client handlers) or double-submits forms.
- source: discovered (2026-11-04)
- status: active

## L004: Commit AGENTS.md as next dev writes it; do not delete or edit it
- type: prohibition
- why: next dev regenerates it on every run, so removing it only leaves a dirty tree. CLAUDE.md imports it.
- source: discovered (2026-11-04)
- status: active

## L005: After `biome migrate`, check that linter rules are still enabled
- type: gotcha
- why: Migrating `"recommended": true` produced `"preset": "none"`, which silently disabled all lint rules.
- source: discovered (2026-11-04)
- status: active

## L006: Use pnpm for every package operation; never npm or yarn
- type: requirement
- why: The project is pinned to pnpm (packageManager, pnpm-lock.yaml); other clients create conflicting lockfiles.
- source: user correction (2026-11-04)
- status: active

## L007: Never run Biome (or any formatter) on Markdown files with YAML frontmatter
- type: prohibition
- why: Biome's Markdown formatter inserted blank lines after `---` and turned `paths:` into a list, silently breaking every skill, agent and rule. biome.json now excludes `*.md`, and `pnpm harness:check` validates frontmatter.
- source: discovered (2026-11-07)
- status: active
