import { describe, expect, it } from "vitest";
import { cardMatches, filterColumns } from "@/lib/cardFilter";
import type { Card, Column } from "@/lib/types";

/**
 * テスト用のカードを作る。
 */
function makeCard(id: number, title: string, description = ""): Card {
  return { id, columnId: 1, title, description, priority: "medium", position: id, createdAt: "" };
}

const columns: Column[] = [
  {
    id: 1,
    title: "To Do",
    position: 0,
    cards: [makeCard(1, "Buy milk"), makeCard(2, "Write report", "quarterly SALES")],
  },
  { id: 2, title: "Done", position: 1, cards: [makeCard(3, "Fix bug")] },
];

describe("cardMatches", () => {
  it("タイトルに大文字小文字を区別せずマッチする", () => {
    expect(cardMatches(makeCard(1, "Buy Milk"), "milk")).toBe(true);
  });

  it("説明にマッチする", () => {
    expect(cardMatches(makeCard(1, "x", "quarterly sales"), "SALES")).toBe(true);
  });

  it("空白だけの検索語はすべてのカードにマッチする", () => {
    expect(cardMatches(makeCard(1, "x"), "   ")).toBe(true);
  });

  it("タイトルにも説明にもマッチしないカードは除外する", () => {
    expect(cardMatches(makeCard(1, "Buy milk", "store"), "report")).toBe(false);
  });
});

describe("filterColumns", () => {
  it("検索語が空なら列をそのまま返す", () => {
    expect(filterColumns(columns, "")).toBe(columns);
  });

  it("カードを絞り込んでもすべての列を残す", () => {
    const result = filterColumns(columns, "sales");
    expect(result.map((c) => c.title)).toEqual(["To Do", "Done"]);
    expect(result[0]?.cards.map((c) => c.id)).toEqual([2]);
    expect(result[1]?.cards).toEqual([]);
  });

  it("検索語の前後の空白を無視する", () => {
    expect(filterColumns(columns, "  bug ")[1]?.cards.map((c) => c.id)).toEqual([3]);
  });
});
