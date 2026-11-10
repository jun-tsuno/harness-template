import { expect, type Locator, type Page } from "@playwright/test";

/**
 * ボードを開き、React のハイドレーション完了を待つ（前にクリックするとハンドラが動かないか、フォームが二重送信される）。
 * @param page Playwright のページ
 */
export async function gotoBoard(page: Page): Promise<void> {
  await page.goto("/");
  await page.locator('html[data-hydrated="true"]').waitFor({ state: "attached" });
}

/**
 * 列（region）をタイトルで取得する。
 * @param page Playwright のページ
 * @param title 列のタイトル（例: "To Do"）
 * @returns 列の Locator
 */
export function column(page: Page, title: string): Locator {
  return page.getByRole("region", { name: title, exact: true });
}

/**
 * カード（article）をタイトルで取得する。
 * @param scope 探索範囲（ページまたは列）
 * @param title カードのタイトル
 * @returns カードの Locator
 */
export function card(scope: Page | Locator, title: string): Locator {
  return scope.getByRole("article", { name: title, exact: true });
}

/**
 * テスト間でデータが衝突しないよう、一意なタイトルを作る。
 * @param prefix タイトルの接頭辞
 * @returns 一意なタイトル
 */
export function uniqueTitle(prefix: string): string {
  return `${prefix} ${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}

/**
 * 列の追加フォームからカードを追加し、表示されるまで待つ。
 * @param page Playwright のページ
 * @param columnTitle 追加先の列のタイトル
 * @param title カードのタイトル
 * @returns 追加されたカードの Locator
 */
export async function addCard(page: Page, columnTitle: string, title: string): Promise<Locator> {
  const target = column(page, columnTitle);
  await target.getByLabel(`${columnTitle}に追加するカードのタイトル`).fill(title);
  await target.getByRole("button", { name: "追加" }).click();
  const created = card(target, title);
  await expect(created).toBeVisible();
  return created;
}
