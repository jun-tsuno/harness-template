import { DatabaseSync } from "node:sqlite";
import { beforeEach, describe, expect, it } from "vitest";
import {
  createCard,
  createColumn,
  DEFAULT_COLUMNS,
  deleteCard,
  deleteColumn,
  getBoard,
  migrate,
  moveCard,
  renameColumn,
  reorderCard,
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

describe("createColumn", () => {
  it("列をボードの右端に追加する", () => {
    const created = createColumn(db, "Review");
    const board = getBoard(db);
    expect(board.map((c) => c.title)).toEqual([...DEFAULT_COLUMNS, "Review"]);
    expect(board.at(-1)).toMatchObject({ id: created.id, title: "Review", cards: [] });
  });

  it("追加した列にカードを作成できる", () => {
    const created = createColumn(db, "Review");
    createCard(db, { columnId: created.id, title: "A", description: "" });
    expect(
      getBoard(db)
        .at(-1)
        ?.cards.map((c) => c.title),
    ).toEqual(["A"]);
  });
});

describe("renameColumn", () => {
  it("列のタイトルを変更する", () => {
    expect(renameColumn(db, columnId(0), "Backlog")).toBe(true);
    expect(getBoard(db)[0]?.title).toBe("Backlog");
  });

  it("存在しない列には false を返す", () => {
    expect(renameColumn(db, 999, "x")).toBe(false);
  });
});

describe("deleteColumn", () => {
  it("列と中のカードを削除し、他の列は残す", () => {
    const removedId = columnId(0);
    createCard(db, { columnId: removedId, title: "gone", description: "" });
    createCard(db, { columnId: columnId(1), title: "kept", description: "" });

    expect(deleteColumn(db, removedId)).toBe(true);

    const board = getBoard(db);
    expect(board.map((c) => c.title)).toEqual(["In Progress", "Done"]);
    expect(board.flatMap((c) => c.cards.map((card) => card.title))).toEqual(["kept"]);
    const orphan = db
      .prepare("SELECT COUNT(*) AS count FROM cards WHERE column_id = ?")
      .get(removedId) as { count: number };
    expect(orphan.count).toBe(0);
  });

  it("存在しない列には false を返す", () => {
    expect(deleteColumn(db, 999)).toBe(false);
  });

  it("削除した列の隣同士でカードを移動できる", () => {
    deleteColumn(db, columnId(1));
    const card = createCard(db, { columnId: columnId(0), title: "A", description: "" });
    expect(moveCard(db, card.id, "right")?.columnId).toBe(columnId(1));
  });
});

describe("reorderCard", () => {
  /** 列内のカードのタイトルを表示順で返す */
  function titlesOf(index: number): string[] {
    return getBoard(db)[index]?.cards.map((c) => c.title) ?? [];
  }

  it("同じ列内で指定したカードの直前へ移動し、リロード相当の再取得でも順序が保たれる", () => {
    const [a, , c] = ["A", "B", "C"].map((title) =>
      createCard(db, { columnId: columnId(0), title, description: "" }),
    );
    if (!a || !c) throw new Error("カードを作成できませんでした");
    reorderCard(db, c.id, a.id);
    expect(titlesOf(0)).toEqual(["C", "A", "B"]);
    reorderCard(db, c.id, null);
    expect(titlesOf(0)).toEqual(["A", "B", "C"]);
  });

  it("別の列のカードを移動先に指定しても何もしない", () => {
    const a = createCard(db, { columnId: columnId(0), title: "A", description: "" });
    createCard(db, { columnId: columnId(0), title: "B", description: "" });
    const other = createCard(db, { columnId: columnId(1), title: "X", description: "" });
    reorderCard(db, a.id, other.id);
    expect(titlesOf(0)).toEqual(["A", "B"]);
    expect(titlesOf(1)).toEqual(["X"]);
  });

  it("存在しないカードは null を返す", () => {
    expect(reorderCard(db, 999, null)).toBeNull();
  });
});

describe("カードの優先度", () => {
  it("指定がなければ中で作成し、指定すればその優先度で作成する", () => {
    expect(createCard(db, { columnId: columnId(0), title: "A", description: "" }).priority).toBe(
      "medium",
    );
    expect(
      createCard(db, { columnId: columnId(0), title: "B", description: "", priority: "high" })
        .priority,
    ).toBe("high");
  });

  it("更新で優先度を変更でき、省略すれば現在の値を保つ", () => {
    const card = createCard(db, {
      columnId: columnId(0),
      title: "A",
      description: "",
      priority: "low",
    });
    expect(updateCard(db, card.id, { title: "A", description: "" })?.priority).toBe("low");
    expect(
      updateCard(db, card.id, { title: "A", description: "", priority: "high" })?.priority,
    ).toBe("high");
  });

  it("優先度列のない既存の DB に列を追加し、既存カードを中にする", () => {
    const legacy = new DatabaseSync(":memory:");
    legacy.exec(`
      CREATE TABLE columns (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, position INTEGER NOT NULL);
      CREATE TABLE cards (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        column_id INTEGER NOT NULL REFERENCES columns(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        position INTEGER NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      INSERT INTO columns (title, position) VALUES ('To Do', 0);
      INSERT INTO cards (column_id, title, position) VALUES (1, 'old', 0);
    `);
    migrate(legacy);
    migrate(legacy);
    expect(getBoard(legacy)[0]?.cards[0]?.priority).toBe("medium");
  });

  it("不正な優先度は DB が拒否する", () => {
    const card = createCard(db, { columnId: columnId(0), title: "A", description: "" });
    expect(() =>
      db.prepare("UPDATE cards SET priority = 'urgent' WHERE id = ?").run(card.id),
    ).toThrow();
  });
});
