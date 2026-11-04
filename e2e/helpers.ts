import { expect, type Locator, type Page } from "@playwright/test";

/** Opens the board and waits until React has hydrated it. */
export async function gotoBoard(page: Page): Promise<void> {
  await page.goto("/");
  await page.locator('html[data-hydrated="true"]').waitFor({ state: "attached" });
}

export function column(page: Page, title: string): Locator {
  return page.getByRole("region", { name: title, exact: true });
}

export function card(scope: Page | Locator, title: string): Locator {
  return scope.getByRole("article", { name: title, exact: true });
}

/** Unique title so tests don't depend on each other's leftover data. */
export function uniqueTitle(prefix: string): string {
  return `${prefix} ${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}

export async function addCard(page: Page, columnTitle: string, title: string): Promise<Locator> {
  const target = column(page, columnTitle);
  await target.getByLabel(`${columnTitle}に追加するカードのタイトル`).fill(title);
  await target.getByRole("button", { name: "追加" }).click();
  const created = card(target, title);
  await expect(created).toBeVisible();
  return created;
}
