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
} from "@/lib/board-repository";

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
  it("creates the default columns once", () => {
    seedDefaultColumns(db);
    expect(getBoard(db).map((c) => c.title)).toEqual([...DEFAULT_COLUMNS]);
  });
});

describe("createCard", () => {
  it("appends cards to the end of a column", () => {
    const first = createCard(db, { columnId: columnId(0), title: "A", description: "" });
    const second = createCard(db, { columnId: columnId(0), title: "B", description: "memo" });
    expect(second.position).toBeGreaterThan(first.position);
    expect(getBoard(db)[0]?.cards.map((c) => c.title)).toEqual(["A", "B"]);
  });

  it("throws for an unknown column", () => {
    expect(() => createCard(db, { columnId: 999, title: "x", description: "" })).toThrow();
  });
});

describe("updateCard", () => {
  it("updates title and description", () => {
    const card = createCard(db, { columnId: columnId(0), title: "A", description: "" });
    expect(updateCard(db, card.id, { title: "A2", description: "d" })).toMatchObject({
      title: "A2",
      description: "d",
    });
  });

  it("returns null for an unknown card", () => {
    expect(updateCard(db, 999, { title: "x", description: "" })).toBeNull();
  });
});

describe("deleteCard", () => {
  it("removes the card", () => {
    const card = createCard(db, { columnId: columnId(0), title: "A", description: "" });
    expect(deleteCard(db, card.id)).toBe(true);
    expect(deleteCard(db, card.id)).toBe(false);
    expect(getBoard(db)[0]?.cards).toHaveLength(0);
  });
});

describe("moveCard", () => {
  it("moves a card right and left between adjacent columns", () => {
    const card = createCard(db, { columnId: columnId(0), title: "A", description: "" });
    expect(moveCard(db, card.id, "right")?.columnId).toBe(columnId(1));
    expect(moveCard(db, card.id, "right")?.columnId).toBe(columnId(2));
    expect(moveCard(db, card.id, "left")?.columnId).toBe(columnId(1));
  });

  it("is a no-op at the board edges", () => {
    const card = createCard(db, { columnId: columnId(0), title: "A", description: "" });
    expect(moveCard(db, card.id, "left")?.columnId).toBe(columnId(0));
  });

  it("appends the moved card to the end of the target column", () => {
    createCard(db, { columnId: columnId(1), title: "existing", description: "" });
    const card = createCard(db, { columnId: columnId(0), title: "moved", description: "" });
    moveCard(db, card.id, "right");
    expect(getBoard(db)[1]?.cards.map((c) => c.title)).toEqual(["existing", "moved"]);
  });

  it("returns null for an unknown card", () => {
    expect(moveCard(db, 999, "right")).toBeNull();
  });
});
