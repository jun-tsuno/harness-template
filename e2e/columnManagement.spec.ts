import { expect, type Page, test } from "@playwright/test";
import { addCard, addColumn, card, column, deleteColumn, gotoBoard, uniqueTitle } from "./helpers";

/** 既定の列（後片付けで残す列） */
const DEFAULT_COLUMN_TITLES = ["To Do", "In Progress", "Done"];

test.beforeEach(async ({ page }) => {
  await gotoBoard(page);
});

// テストが途中で失敗しても列が残らないよう、既定以外の列を UI から削除する（残ると既定の列が端である前提の他テストが壊れる）
test.afterEach(async ({ page }) => {
  await gotoBoard(page);
  const titles = await page
    .getByRole("region")
    .evaluateAll((regions) => regions.map((region) => region.getAttribute("aria-label") ?? ""));
  for (const title of titles.filter((t) => !DEFAULT_COLUMN_TITLES.includes(t))) {
    await deleteColumn(page, title);
  }
});

/**
 * ページがリロードされていないことを確かめるための印を body に付ける。
 */
async function markPage(page: Page): Promise<void> {
  await page.evaluate(() => {
    document.body.dataset.noReloadMarker = "set";
  });
}

/**
 * `markPage` で付けた印が残っている（＝リロードされていない）かを返す。
 */
async function isSamePage(page: Page): Promise<boolean> {
  return page.evaluate(() => document.body.dataset.noReloadMarker === "set");
}

test("列を追加ボタンからタイトルを入力して列を追加できる (#1)", async ({ page }) => {
  const title = uniqueTitle("new-column");
  const created = await addColumn(page, title);

  await addCard(page, title, uniqueTitle("card-in-new-column"));
  await gotoBoard(page);
  await expect(created).toBeVisible();
});

test("空の列タイトルでは列を追加できない (#1)", async ({ page }) => {
  await page.getByRole("button", { name: "列を追加", exact: true }).click();
  const form = page.getByRole("form", { name: "列を追加" });
  await form.getByRole("button", { name: "追加", exact: true }).click();
  await expect(form.getByRole("alert")).toHaveText("列のタイトルを入力してください");
});

test("列のタイトルを変更できる (#1)", async ({ page }) => {
  const title = uniqueTitle("rename-before");
  const renamed = uniqueTitle("rename-after");
  const target = await addColumn(page, title);

  await target.getByRole("button", { name: "列名を変更", exact: true }).click();
  await target.getByLabel("列のタイトル").fill(renamed);
  await target.getByRole("button", { name: "保存", exact: true }).click();

  await expect(column(page, renamed)).toBeVisible();
  await expect(column(page, title)).toHaveCount(0);
  await gotoBoard(page);
  await expect(column(page, renamed)).toBeVisible();
});

test("列のタイトル変更をキャンセルすると元のタイトルのまま (#1)", async ({ page }) => {
  const title = uniqueTitle("rename-cancel");
  const target = await addColumn(page, title);

  await target.getByRole("button", { name: "列名を変更", exact: true }).click();
  await target.getByLabel("列のタイトル").fill("変更しない");
  await target.getByRole("button", { name: "キャンセル", exact: true }).click();

  await expect(column(page, title)).toBeVisible();
  await expect(column(page, "変更しない")).toHaveCount(0);
});

test("列を削除すると中のカードも削除される (#1)", async ({ page }) => {
  const title = uniqueTitle("delete-column");
  const cardTitle = uniqueTitle("card-in-deleted-column");
  await addColumn(page, title);
  await addCard(page, title, cardTitle);

  await deleteColumn(page, title);

  await expect(card(page, cardTitle)).toHaveCount(0);
  await gotoBoard(page);
  await expect(column(page, title)).toHaveCount(0);
  await expect(card(page, cardTitle)).toHaveCount(0);
});

test("列の削除を確認画面でキャンセルすると列が残る (#1)", async ({ page }) => {
  const title = uniqueTitle("delete-cancel");
  const target = await addColumn(page, title);

  await target.getByRole("button", { name: "列を削除", exact: true }).click();
  await target.getByRole("button", { name: "キャンセル", exact: true }).click();

  await expect(column(page, title)).toBeVisible();
});

test("列の追加・リネーム・削除がページをリロードせずに反映される (#1)", async ({ page }) => {
  const title = uniqueTitle("no-reload");
  const renamed = uniqueTitle("no-reload-renamed");
  await markPage(page);

  const target = await addColumn(page, title);
  await target.getByRole("button", { name: "列名を変更", exact: true }).click();
  await target.getByLabel("列のタイトル").fill(renamed);
  await target.getByRole("button", { name: "保存", exact: true }).click();
  await expect(column(page, renamed)).toBeVisible();
  await deleteColumn(page, renamed);

  expect(await isSamePage(page)).toBe(true);
});

test("エラーを出した後に列の追加フォームを開き直すと前回のエラーは消えている (#1)", async ({
  page,
}) => {
  const openButton = page.getByRole("button", { name: "列を追加", exact: true });
  await openButton.click();
  const form = page.getByRole("form", { name: "列を追加" });
  await form.getByRole("button", { name: "追加", exact: true }).click();
  await expect(form.getByRole("alert")).toBeVisible();

  await form.getByRole("button", { name: "キャンセル", exact: true }).click();
  await openButton.click();

  await expect(page.getByLabel("新しい列のタイトル")).toBeVisible();
  await expect(form.getByRole("alert")).toHaveCount(0);
});

test("エラーを出した後に列名の変更フォームを開き直すと前回のエラーは消えている (#1)", async ({
  page,
}) => {
  const title = uniqueTitle("rename-error-reset");
  const target = await addColumn(page, title);

  await target.getByRole("button", { name: "列名を変更", exact: true }).click();
  await target.getByLabel("列のタイトル").fill("");
  await target.getByRole("button", { name: "保存", exact: true }).click();
  await expect(target.getByRole("alert")).toHaveText("列のタイトルを入力してください");

  await target.getByRole("button", { name: "キャンセル", exact: true }).click();
  await target.getByRole("button", { name: "列名を変更", exact: true }).click();

  await expect(target.getByLabel("列のタイトル")).toHaveValue(title);
  await expect(target.getByRole("alert")).toHaveCount(0);
});
