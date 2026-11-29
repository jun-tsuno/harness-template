import { expect, type Locator, type Page, test } from "@playwright/test";
import { addCard, card, column, gotoBoard, uniqueTitle } from "./helpers";

test.beforeEach(async ({ page }) => {
  await gotoBoard(page);
});

/**
 * ボード上部の検索入力欄を取得する。
 */
function searchBox(page: Page): Locator {
  return page.getByRole("searchbox", { name: "カードを検索" });
}

/**
 * カードの編集フォームから説明を設定する。
 */
async function setDescription(page: Page, title: string, description: string): Promise<void> {
  await card(page, title).getByRole("button", { name: "編集" }).click();
  const editor = page.getByRole("article", { name: `${title}を編集中` });
  await editor.getByLabel("説明").fill(description);
  await editor.getByRole("button", { name: "保存" }).click();
  await expect(card(page, title)).toContainText(description);
}

test("ボード上部に検索入力欄がある (#5)", async ({ page }) => {
  const input = searchBox(page);
  await expect(input).toBeVisible();
  const inputBox = await input.boundingBox();
  const boardBox = await column(page, "To Do").boundingBox();
  expect(inputBox?.y).toBeLessThan(boardBox?.y ?? 0);
});

test("入力した文字にタイトルがマッチするカードだけが表示される (#5)", async ({ page }) => {
  const keyword = uniqueTitle("needle");
  const match = `${keyword} hit`;
  const other = uniqueTitle("haystack");
  await addCard(page, "To Do", match);
  await addCard(page, "To Do", other);

  await searchBox(page).fill(keyword.toUpperCase());

  await expect(card(page, match)).toBeVisible();
  await expect(card(page, other)).toHaveCount(0);
});

test("入力した文字に説明がマッチするカードも表示される (#5)", async ({ page }) => {
  const title = uniqueTitle("desc");
  const keyword = uniqueTitle("secret-note");
  const other = uniqueTitle("plain");
  await addCard(page, "To Do", title);
  await addCard(page, "To Do", other);
  await setDescription(page, title, `メモ: ${keyword}`);

  await searchBox(page).fill(keyword);

  await expect(card(page, title)).toBeVisible();
  await expect(card(page, other)).toHaveCount(0);
});

test("マッチするカードがない列も列自体は表示されたまま (#5)", async ({ page }) => {
  const title = uniqueTitle("only-todo");
  const inProgressCard = uniqueTitle("in-progress");
  await addCard(page, "To Do", title);
  await addCard(page, "In Progress", inProgressCard);

  await searchBox(page).fill(title);

  for (const name of ["To Do", "In Progress", "Done"]) {
    await expect(column(page, name)).toBeVisible();
  }
  await expect(card(column(page, "To Do"), title)).toBeVisible();
  await expect(column(page, "In Progress").getByRole("article")).toHaveCount(0);
  await expect(column(page, "Done").getByRole("article")).toHaveCount(0);
});

test("入力をクリアすると全カードが再表示される (#5)", async ({ page }) => {
  const first = uniqueTitle("clear-a");
  const second = uniqueTitle("clear-b");
  await addCard(page, "To Do", first);
  await addCard(page, "In Progress", second);

  const input = searchBox(page);
  await input.fill(first);
  await expect(card(page, second)).toHaveCount(0);

  await input.fill("");

  await expect(card(page, first)).toBeVisible();
  await expect(card(page, second)).toBeVisible();
});

test("検索中は列の件数バッジが表示中のカード枚数になる (#5)", async ({ page }) => {
  const keyword = uniqueTitle("count-filter");
  await addCard(page, "To Do", `${keyword} a`);
  await addCard(page, "To Do", `${keyword} b`);
  await addCard(page, "To Do", uniqueTitle("count-other"));

  const todoCount = column(page, "To Do").getByTestId("card-count");
  const doneCount = column(page, "Done").getByTestId("card-count");
  const todoTotal = await todoCount.textContent();
  const doneTotal = await doneCount.textContent();

  const input = searchBox(page);
  await input.fill(keyword);
  await expect(todoCount).toHaveText("2");
  await expect(doneCount).toHaveText("0");

  await input.fill("");
  await expect(todoCount).toHaveText(todoTotal ?? "");
  await expect(doneCount).toHaveText(doneTotal ?? "");
});
