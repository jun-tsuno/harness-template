---

paths:

- "src/**"

---

# App code rules

- **Server/client boundary**: `node:sqlite` and `src/lib/db.ts` are server-only. Import them only
  from Server Components (`src/app/page.tsx`) or Server Actions (`src/app/actions.ts`). Client
  components (`"use client"`) talk to the server through Server Actions only.
- **Layering**: SQL lives in `src/lib/board-repository.ts` as pure functions that take a
  `DatabaseSync`. Keep them free of Next.js imports so Vitest can test them with `:memory:`.
- **Validation**: every Server Action validates `FormData` (see `src/lib/validation.ts`) and returns
  a user-facing Japanese error via `FormState` instead of throwing.
- **Schema changes**: extend `migrate()` with idempotent statements (`CREATE TABLE IF NOT EXISTS`,
  guarded `ALTER TABLE`). Existing local databases must keep working.
- **Accessible names are an API**: E2E tests select by role + name (`region "To Do"`,
  `article "<card title>"`, button `"編集"`). Don't rename them casually; when you must, update the
  tests in the same commit.
- **No native dialogs**: never use `alert()`, `confirm()` or `prompt()`. Browser automation can't
  see them reliably — build in-page confirmation UI instead.
- Next.js 16 differs from older versions. Check `node_modules/next/dist/docs/` before using an API
  you are not sure about.
