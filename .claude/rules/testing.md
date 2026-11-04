---

paths:

- "tests/**"
- "e2e/**"

---

# Testing rules

- **One E2E test per feature, named by id**: `test("F009: <what the user sees>", ...)`.
  `scripts/check-feature-list.mjs` refuses `passes: true` without such a test.
- The E2E test must exercise every item in the feature's `steps`, as a user would (clicks and
  typing through the UI), not by calling Server Actions or the DB directly.
- Use the helpers in `e2e/helpers.ts`: `gotoBoard()` (waits for hydration), `column()`, `card()`,
  `addCard()`, `uniqueTitle()`. Tests share one database per run, so always use unique titles
  and never assume a column is empty unless the test created that state.
- Prefer role/label locators (`getByRole`, `getByLabel`) over CSS selectors or test ids.
- Unit tests (Vitest) cover `src/lib/**` with an in-memory database: `new DatabaseSync(":memory:")`.
- Never skip, focus, delete or weaken an existing test to get green. If a test is wrong, say why
  in the commit message and fix it.
