import { expect, test } from "@playwright/test";
import { addCard, card, column, gotoBoard, uniqueTitle } from "./helpers";

test.beforeEach(async ({ page }) => {
  await gotoBoard(page);
});

test("既定の列が表示される", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1, name: "Kanban" })).toBeVisible();
  for (const title of ["To Do", "In Progress", "Done"]) {
    await expect(column(page, title)).toBeVisible();
  }
});

test("列にカードを追加できる", async ({ page }) => {
  const title = uniqueTitle("add");
  await addCard(page, "To Do", title);
  await expect(card(column(page, "In Progress"), title)).toHaveCount(0);
});

test("空のカードタイトルは追加できない", async ({ page }) => {
  const todo = column(page, "To Do");
  await todo.getByRole("button", { name: "追加" }).click();
  await expect(todo.getByRole("alert")).toHaveText("タイトルを入力してください");
});

test("カードのタイトルと説明を編集できる", async ({ page }) => {
  const title = uniqueTitle("edit");
  const created = await addCard(page, "To Do", title);
  await created.getByRole("button", { name: "編集" }).click();

  const editor = page.getByRole("article", { name: `${title}を編集中` });
  await editor.getByLabel("タイトル").fill(`${title} updated`);
  await editor.getByLabel("説明").fill("details");
  await editor.getByRole("button", { name: "保存" }).click();

  const updated = card(page, `${title} updated`);
  await expect(updated).toBeVisible();
  await expect(updated).toContainText("details");
});

test("カードを削除できる", async ({ page }) => {
  const title = uniqueTitle("delete");
  const created = await addCard(page, "To Do", title);
  await created.getByRole("button", { name: "削除" }).click();
  await expect(card(page, title)).toHaveCount(0);
});

test("カードを列の間で移動できる", async ({ page }) => {
  const title = uniqueTitle("move");
  const created = await addCard(page, "To Do", title);
  await expect(created.getByRole("button", { name: "左の列へ移動" })).toBeDisabled();

  await created.getByRole("button", { name: "右の列へ移動" }).click();
  const inProgress = card(column(page, "In Progress"), title);
  await expect(inProgress).toBeVisible();

  await inProgress.getByRole("button", { name: "右の列へ移動" }).click();
  const done = card(column(page, "Done"), title);
  await expect(done).toBeVisible();
  await expect(done.getByRole("button", { name: "右の列へ移動" })).toBeDisabled();

  await done.getByRole("button", { name: "左の列へ移動" }).click();
  await expect(card(column(page, "In Progress"), title)).toBeVisible();
});

test("リロードしてもカードが残る", async ({ page }) => {
  const title = uniqueTitle("persist");
  await addCard(page, "To Do", title);
  await gotoBoard(page);
  await expect(card(column(page, "To Do"), title)).toBeVisible();
});

test("列ごとのカード枚数が表示される", async ({ page }) => {
  const todo = column(page, "To Do");
  const countBadge = todo.getByTestId("card-count");
  const before = Number(await countBadge.textContent());
  await addCard(page, "To Do", uniqueTitle("count"));
  await expect(countBadge).toHaveText(String(before + 1));
});
