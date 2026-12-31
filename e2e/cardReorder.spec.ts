import { expect, type Locator, type Page, test } from "@playwright/test";
import { addCard, card, column, gotoBoard, uniqueTitle } from "./helpers";

test.beforeEach(async ({ page }) => {
  await gotoBoard(page);
});

/**
 * 列に表示されているカードのうち、指定したタイトルのものだけを表示順で返す（他のテストのカードは無視する）。
 */
async function orderOf(scope: Locator, titles: string[]): Promise<string[]> {
  const labels = await scope
    .getByRole("article")
    .evaluateAll((articles) => articles.map((article) => article.getAttribute("aria-label") ?? ""));
  return labels.filter((label) => titles.includes(label));
}

/** ドロップする位置（対象カードの上半分か下半分か） */
type Half = "top" | "bottom";

/**
 * 対象カードの上半分または下半分にあたる y 座標を返す。
 */
async function yOf(target: Locator, half: Half): Promise<{ x: number; y: number }> {
  const box = await target.boundingBox();
  if (!box) throw new Error("ドロップ先のカードが見えません");
  return { x: box.x + box.width / 2, y: half === "top" ? box.y + 4 : box.y + box.height - 4 };
}

/**
 * カードをつかみ、対象カードの上半分または下半分まで動かす（ボタンを離さない）。
 */
async function dragOver(
  page: Page,
  source: Locator,
  target: Locator,
  half: Half = "top",
): Promise<void> {
  // 画面の端だとプレースホルダーの挿入で対象カードが画面外へ押し出されるため、中央へスクロールする
  await target.evaluate((element) => element.scrollIntoView({ block: "center" }));
  const from = await source.getByRole("heading").boundingBox();
  if (!from) throw new Error("ドラッグ元のカードが見えません");
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  const to = await yOf(target, half);
  await page.mouse.move(to.x, to.y, { steps: 10 });
  // プレースホルダーが挿入されてレイアウトがずれても、ドロップ位置が対象カードの指定した側に留まるよう再度動かす
  const settled = await yOf(target, half);
  await page.mouse.move(settled.x, settled.y, { steps: 2 });
}

/**
 * To Do 列に3枚のカードを追加し、タイトルを追加順で返す。
 */
async function addThreeCards(page: Page): Promise<[string, string, string]> {
  const titles: [string, string, string] = [
    uniqueTitle("reorder A"),
    uniqueTitle("reorder B"),
    uniqueTitle("reorder C"),
  ];
  for (const title of titles) {
    await addCard(page, "To Do", title);
  }
  return titles;
}

test("同じ列内でカードをドラッグして任意の位置に移動できる (#2)", async ({ page }) => {
  const [a, b, c] = await addThreeCards(page);
  const todo = column(page, "To Do");
  await expect.poll(() => orderOf(todo, [a, b, c])).toEqual([a, b, c]);

  await dragOver(page, card(todo, c), card(todo, a));
  await page.mouse.up();

  await expect.poll(() => orderOf(todo, [a, b, c])).toEqual([c, a, b]);
});

test("並べ替えた順序がリロード後も維持される (#2)", async ({ page }) => {
  const [a, b, c] = await addThreeCards(page);
  const todo = column(page, "To Do");

  await dragOver(page, card(todo, a), card(todo, c));
  await page.mouse.up();
  await expect.poll(() => orderOf(todo, [a, b, c])).toEqual([b, a, c]);

  // 保存の完了を待ってからリロードする
  await page.waitForLoadState("networkidle");
  await gotoBoard(page);
  await expect.poll(() => orderOf(column(page, "To Do"), [a, b, c])).toEqual([b, a, c]);
});

test("ドラッグ中はドロップ先にプレースホルダーが表示される (#2)", async ({ page }) => {
  const [a, , c] = await addThreeCards(page);
  const todo = column(page, "To Do");
  const placeholder = todo.getByRole("listitem", { name: "カードのドロップ先" });
  await expect(placeholder).toHaveCount(0);

  await dragOver(page, card(todo, c), card(todo, a));
  await expect(placeholder).toBeVisible();

  await page.mouse.up();
  await expect(placeholder).toHaveCount(0);
});

test("別の列へドロップしてもカードは移動しない (#2)", async ({ page }) => {
  const [a] = await addThreeCards(page);
  const other = await addCard(page, "In Progress", uniqueTitle("reorder other"));
  const todo = column(page, "To Do");

  await dragOver(page, card(todo, a), other);
  await expect(
    column(page, "In Progress").getByRole("listitem", { name: "カードのドロップ先" }),
  ).toHaveCount(0);
  await page.mouse.up();

  await page.waitForLoadState("networkidle");
  await gotoBoard(page);
  await expect(card(column(page, "To Do"), a)).toBeVisible();
  await expect(card(column(page, "In Progress"), a)).toHaveCount(0);
});

test("別のカードの下半分にドロップすると、そのカードの直後に移動する (#2)", async ({ page }) => {
  const [a, b, c] = await addThreeCards(page);
  const todo = column(page, "To Do");

  await dragOver(page, card(todo, a), card(todo, b), "bottom");
  await page.mouse.up();
  await expect.poll(() => orderOf(todo, [a, b, c])).toEqual([b, a, c]);

  // 最後のカードの下半分に落とすと末尾へ移動する
  await dragOver(page, card(todo, b), card(todo, c), "bottom");
  await page.mouse.up();
  await expect.poll(() => orderOf(todo, [a, b, c])).toEqual([a, c, b]);

  await page.waitForLoadState("networkidle");
  await gotoBoard(page);
  await expect.poll(() => orderOf(column(page, "To Do"), [a, b, c])).toEqual([a, c, b]);
});

test("ドラッグをキャンセルするとプレースホルダーが消え、順序も変わらない (#2)", async ({
  page,
}) => {
  const [a, b, c] = await addThreeCards(page);
  const todo = column(page, "To Do");
  const placeholder = todo.getByRole("listitem", { name: "カードのドロップ先" });

  await dragOver(page, card(todo, c), card(todo, a));
  await expect(placeholder).toBeVisible();
  await page.keyboard.press("Escape");
  await page.mouse.up();

  await expect(placeholder).toHaveCount(0);
  await expect.poll(() => orderOf(todo, [a, b, c])).toEqual([a, b, c]);
  await gotoBoard(page);
  await expect.poll(() => orderOf(column(page, "To Do"), [a, b, c])).toEqual([a, b, c]);
});

test("並べ替えの保存に失敗するとエラーが表示され、順序が元に戻る (#2)", async ({
  page,
  context,
}) => {
  const [a, b, c] = await addThreeCards(page);
  const todo = column(page, "To Do");

  // 別のタブでカード C を削除し、元のタブには古い表示が残っている状態にする
  const other = await context.newPage();
  await gotoBoard(other);
  await card(column(other, "To Do"), c).getByRole("button", { name: "削除", exact: true }).click();
  await expect(card(other, c)).toHaveCount(0);
  await other.close();

  await dragOver(page, card(todo, c), card(todo, a));
  await page.mouse.up();

  await expect(todo.getByRole("alert")).toHaveText("カードが見つかりません");
  await expect.poll(() => orderOf(todo, [a, b, c])).toEqual([a, b, c]);
});
