import { DatabaseSync } from "node:sqlite";
import { beforeEach, describe, expect, it } from "vitest";
import {
  createCard,
  DEFAULT_COLUMNS,
  deleteCard,
  getBoard,
  migrate,
  moveCard,
  seedDefaultColumns,
  updateCard,
} from "@/lib/boardRepository";

let db: DatabaseSync;

function columnId(index: number): number {
  const column = getBoard(db)[index];
  if (!column) throw new Error(`no column at ${index}`);
  return column.id;
}

beforeEach(() => {
  db = new DatabaseSync(":memory:");
  migrate(db);
  seedDefaultColumns(db);
});

describe("seedDefaultColumns", () => {
  it("既定の列を一度だけ作成する", () => {
    seedDefaultColumns(db);
    expect(getBoard(db).map((c) => c.title)).toEqual([...DEFAULT_COLUMNS]);
  });
});

describe("createCard", () => {
  it("カードを列の末尾に追加する", () => {
    const first = createCard(db, { columnId: columnId(0), title: "A", description: "" });
    const second = createCard(db, { columnId: columnId(0), title: "B", description: "memo" });
    expect(second.position).toBeGreaterThan(first.position);
    expect(getBoard(db)[0]?.cards.map((c) => c.title)).toEqual(["A", "B"]);
  });

  it("存在しない列には例外を投げる", () => {
    expect(() => createCard(db, { columnId: 999, title: "x", description: "" })).toThrow();
  });
});

describe("updateCard", () => {
  it("タイトルと説明を更新する", () => {
    const card = createCard(db, { columnId: columnId(0), title: "A", description: "" });
    expect(updateCard(db, card.id, { title: "A2", description: "d" })).toMatchObject({
      title: "A2",
      description: "d",
    });
  });

  it("存在しないカードには null を返す", () => {
    expect(updateCard(db, 999, { title: "x", description: "" })).toBeNull();
  });
});

describe("deleteCard", () => {
  it("カードを削除する", () => {
    const card = createCard(db, { columnId: columnId(0), title: "A", description: "" });
    expect(deleteCard(db, card.id)).toBe(true);
    expect(deleteCard(db, card.id)).toBe(false);
    expect(getBoard(db)[0]?.cards).toHaveLength(0);
  });
});

describe("moveCard", () => {
  it("カードを隣の列へ左右に移動する", () => {
    const card = createCard(db, { columnId: columnId(0), title: "A", description: "" });
    expect(moveCard(db, card.id, "right")?.columnId).toBe(columnId(1));
    expect(moveCard(db, card.id, "right")?.columnId).toBe(columnId(2));
    expect(moveCard(db, card.id, "left")?.columnId).toBe(columnId(1));
  });

  it("ボードの端では何もしない", () => {
    const card = createCard(db, { columnId: columnId(0), title: "A", description: "" });
    expect(moveCard(db, card.id, "left")?.columnId).toBe(columnId(0));
  });

  it("移動したカードを移動先の列の末尾に置く", () => {
    createCard(db, { columnId: columnId(1), title: "existing", description: "" });
    const card = createCard(db, { columnId: columnId(0), title: "moved", description: "" });
    moveCard(db, card.id, "right");
    expect(getBoard(db)[1]?.cards.map((c) => c.title)).toEqual(["existing", "moved"]);
  });

  it("存在しないカードには null を返す", () => {
    expect(moveCard(db, 999, "right")).toBeNull();
  });
});
