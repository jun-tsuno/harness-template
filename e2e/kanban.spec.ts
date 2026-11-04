import { expect, test } from "@playwright/test";
import { addCard, card, column, gotoBoard, uniqueTitle } from "./helpers";

test.beforeEach(async ({ page }) => {
  await gotoBoard(page);
});

test("F001: shows the default columns", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1, name: "Kanban" })).toBeVisible();
  for (const title of ["To Do", "In Progress", "Done"]) {
    await expect(column(page, title)).toBeVisible();
  }
});

test("F002: adds a card to a column", async ({ page }) => {
  const title = uniqueTitle("add");
  await addCard(page, "To Do", title);
  await expect(card(column(page, "In Progress"), title)).toHaveCount(0);
});

test("F003: rejects an empty card title", async ({ page }) => {
  const todo = column(page, "To Do");
  await todo.getByRole("button", { name: "追加" }).click();
  await expect(todo.getByRole("alert")).toHaveText("タイトルを入力してください");
});

test("F004: edits a card's title and description", async ({ page }) => {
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

test("F005: deletes a card", async ({ page }) => {
  const title = uniqueTitle("delete");
  const created = await addCard(page, "To Do", title);
  await created.getByRole("button", { name: "削除" }).click();
  await expect(card(page, title)).toHaveCount(0);
});

test("F006: moves a card between columns", async ({ page }) => {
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

test("F007: persists cards across reloads", async ({ page }) => {
  const title = uniqueTitle("persist");
  await addCard(page, "To Do", title);
  await gotoBoard(page);
  await expect(card(column(page, "To Do"), title)).toBeVisible();
});

test("F008: shows the card count per column", async ({ page }) => {
  const todo = column(page, "To Do");
  const countBadge = todo.getByTestId("card-count");
  const before = Number(await countBadge.textContent());
  await addCard(page, "To Do", uniqueTitle("count"));
  await expect(countBadge).toHaveText(String(before + 1));
});
