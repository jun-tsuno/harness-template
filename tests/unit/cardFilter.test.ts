import { describe, expect, it } from "vitest";
import { cardMatches, filterColumns } from "@/lib/cardFilter";
import type { Card, Column } from "@/lib/types";

/**
 * テスト用のカードを作る。
 */
function makeCard(id: number, title: string, description = ""): Card {
  return { id, columnId: 1, title, description, position: id, createdAt: "" };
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
  it("matches title case-insensitively", () => {
    expect(cardMatches(makeCard(1, "Buy Milk"), "milk")).toBe(true);
  });

  it("matches description", () => {
    expect(cardMatches(makeCard(1, "x", "quarterly sales"), "SALES")).toBe(true);
  });

  it("treats a blank query as matching everything", () => {
    expect(cardMatches(makeCard(1, "x"), "   ")).toBe(true);
  });

  it("rejects cards that match neither title nor description", () => {
    expect(cardMatches(makeCard(1, "Buy milk", "store"), "report")).toBe(false);
  });
});

describe("filterColumns", () => {
  it("returns the columns unchanged for an empty query", () => {
    expect(filterColumns(columns, "")).toBe(columns);
  });

  it("keeps every column while filtering their cards", () => {
    const result = filterColumns(columns, "sales");
    expect(result.map((c) => c.title)).toEqual(["To Do", "Done"]);
    expect(result[0]?.cards.map((c) => c.id)).toEqual([2]);
    expect(result[1]?.cards).toEqual([]);
  });

  it("trims surrounding whitespace in the query", () => {
    expect(filterColumns(columns, "  bug ")[1]?.cards.map((c) => c.id)).toEqual([3]);
  });
});
