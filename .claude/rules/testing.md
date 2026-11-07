---
paths:
  - "tests/**"
  - "e2e/**"
---

# Testing rules

- Every acceptance criterion of a task gets an E2E test in `e2e/`. Name tests by behaviour and
  append the issue number when there is one: `test("deletes a card (#7)", ...)`.
- E2E tests act like a user (clicks and typing through the UI), not by calling Server Actions or
  the DB directly, and they assert what the user sees.
- Use the helpers in `e2e/helpers.ts`: `gotoBoard()` (waits for hydration), `column()`, `card()`,
  `addCard()`, `uniqueTitle()`. Tests share one database per run, so always use unique titles
  and never assume a column is empty unless the test created that state.
- Prefer role/label locators (`getByRole`, `getByLabel`) over CSS selectors or test ids.
- Unit tests (Vitest) cover `src/lib/**` with an in-memory database: `new DatabaseSync(":memory:")`.
- Never skip, focus, delete or weaken an existing test to get green. If a test is wrong, say why
  in the commit message and fix it.
