import { expect, type Locator, type Page, test } from "@playwright/test";
import { addCard, card, column, gotoBoard, uniqueTitle } from "./helpers";

/**
 * 優先度を選んで列にカードを追加し、表示されるまで待つ。
 */
async function addCardWithPriority(
  page: Page,
  columnTitle: string,
  title: string,
  priority: "高" | "中" | "低",
): Promise<Locator> {
  const target = column(page, columnTitle);
  await target.getByLabel(`${columnTitle}に追加するカードのタイトル`).fill(title);
  await target
    .getByLabel(`${columnTitle}に追加するカードの優先度`)
    .selectOption({ label: priority });
  await target.getByRole("button", { name: "追加" }).click();
  const created = card(target, title);
  await expect(created).toBeVisible();
  return created;
}

/**
 * カード内の優先度バッジを取得する。
 */
function priorityBadge(scope: Locator, label: string): Locator {
  return scope.getByText(`優先度: ${label}`, { exact: true });
}

test("カード追加時に優先度を選ぶとバッジが表示される (#4)", async ({ page }) => {
  await gotoBoard(page);
  const title = uniqueTitle("優先度高");
  const created = await addCardWithPriority(page, "To Do", title, "高");
  await expect(priorityBadge(created, "高")).toBeVisible();
});

test("優先度を選ばずに追加したカードは中になる (#4)", async ({ page }) => {
  await gotoBoard(page);
  const created = await addCard(page, "To Do", uniqueTitle("優先度既定"));
  await expect(priorityBadge(created, "中")).toBeVisible();
});

test("カードの優先度を編集で変更できる (#4)", async ({ page }) => {
  await gotoBoard(page);
  const title = uniqueTitle("優先度編集");
  const created = await addCardWithPriority(page, "To Do", title, "低");
  await expect(priorityBadge(created, "低")).toBeVisible();

  await created.getByRole("button", { name: "編集" }).click();
  const form = page.getByRole("article", { name: `${title}を編集中` });
  await expect(form.getByLabel("優先度")).toHaveValue("low");
  await form.getByLabel("優先度").selectOption({ label: "高" });
  await form.getByRole("button", { name: "保存" }).click();

  const updated = card(page, title);
  await expect(priorityBadge(updated, "高")).toBeVisible();
  await expect(priorityBadge(updated, "低")).toHaveCount(0);
});

test("優先度ごとにバッジの色が異なる (#4)", async ({ page }) => {
  await gotoBoard(page);
  const colors: string[] = [];
  for (const label of ["高", "中", "低"] as const) {
    const created = await addCardWithPriority(page, "To Do", uniqueTitle(`色${label}`), label);
    const badge = priorityBadge(created, label);
    await expect(badge).toBeVisible();
    colors.push(await badge.evaluate((el) => getComputedStyle(el).backgroundColor));
  }
  expect(new Set(colors).size).toBe(3);
});

test("リロードしても優先度が維持される (#4)", async ({ page }) => {
  await gotoBoard(page);
  const title = uniqueTitle("優先度永続");
  await addCardWithPriority(page, "To Do", title, "高");

  await gotoBoard(page);
  await expect(priorityBadge(card(column(page, "To Do"), title), "高")).toBeVisible();
});
