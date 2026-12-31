import type { DatabaseSync } from "node:sqlite";
import { reorderIds } from "./cardOrder";
import {
  type Card,
  type CardPriority,
  type Column,
  DEFAULT_CARD_PRIORITY,
  type MoveDirection,
} from "./types";

/** 初期作成する列のタイトル（左から順） */
export const DEFAULT_COLUMNS = ["To Do", "In Progress", "Done"] as const;

type ColumnRow = { id: number; title: string; position: number };
type CardRow = {
  id: number;
  column_id: number;
  title: string;
  description: string;
  priority: CardPriority;
  position: number;
  created_at: string;
};

/**
 * テーブルとインデックスを作成する。何度実行しても安全。
 */
export function migrate(db: DatabaseSync): void {
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS columns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      position INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS cards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      column_id INTEGER NOT NULL REFERENCES columns(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      position INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_cards_column ON cards(column_id, position);
  `);
  addColumnIfMissing(
    db,
    "cards",
    "priority",
    "TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low'))",
  );
}

/**
 * テーブルに列がなければ追加する（既存の DB を壊さずにスキーマを広げるため）。
 */
function addColumnIfMissing(
  db: DatabaseSync,
  table: string,
  name: string,
  definition: string,
): void {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (columns.some((column) => column.name === name)) return;
  db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${definition}`);
}

/**
 * 列が1つもなければ既定の列を作成する。
 */
export function seedDefaultColumns(db: DatabaseSync): void {
  const row = db.prepare("SELECT COUNT(*) AS count FROM columns").get() as { count: number };
  if (row.count > 0) return;
  const insert = db.prepare("INSERT INTO columns (title, position) VALUES (?, ?)");
  DEFAULT_COLUMNS.forEach((title, index) => {
    insert.run(title, index);
  });
}

/**
 * DB の行をドメインの `Card` に変換する。
 */
function toCard(row: CardRow): Card {
  return {
    id: row.id,
    columnId: row.column_id,
    title: row.title,
    description: row.description,
    priority: row.priority,
    position: row.position,
    createdAt: row.created_at,
  };
}

/**
 * ボード全体（列とカード）を取得する。
 */
export function getBoard(db: DatabaseSync): Column[] {
  const columns = db
    .prepare("SELECT id, title, position FROM columns ORDER BY position, id")
    .all() as ColumnRow[];
  const cards = db
    .prepare(
      "SELECT id, column_id, title, description, priority, position, created_at FROM cards ORDER BY position, id",
    )
    .all() as CardRow[];

  return columns.map((column) => ({
    ...column,
    cards: cards.filter((card) => card.column_id === column.id).map(toCard),
  }));
}

/**
 * 列の末尾に追加するときの position を返す。
 */
function nextPosition(db: DatabaseSync, columnId: number): number {
  const row = db
    .prepare("SELECT COALESCE(MAX(position), -1) + 1 AS next FROM cards WHERE column_id = ?")
    .get(columnId) as { next: number };
  return row.next;
}

/**
 * 列が存在するかを返す。
 */
function columnExists(db: DatabaseSync, columnId: number): boolean {
  return db.prepare("SELECT 1 FROM columns WHERE id = ?").get(columnId) !== undefined;
}

/**
 * カードを1件取得する。
 */
export function getCard(db: DatabaseSync, id: number): Card | null {
  const row = db
    .prepare(
      "SELECT id, column_id, title, description, priority, position, created_at FROM cards WHERE id = ?",
    )
    .get(id) as CardRow | undefined;
  return row ? toCard(row) : null;
}

/**
 * 列の末尾にカードを作成する。列が存在しない場合は例外を投げる。
 */
export function createCard(
  db: DatabaseSync,
  input: { columnId: number; title: string; description: string; priority?: CardPriority },
): Card {
  if (!columnExists(db, input.columnId)) {
    throw new Error(`Column ${input.columnId} not found`);
  }
  const result = db
    .prepare(
      "INSERT INTO cards (column_id, title, description, priority, position) VALUES (?, ?, ?, ?, ?)",
    )
    .run(
      input.columnId,
      input.title,
      input.description,
      input.priority ?? DEFAULT_CARD_PRIORITY,
      nextPosition(db, input.columnId),
    );
  const card = getCard(db, Number(result.lastInsertRowid));
  if (!card) throw new Error("Failed to create card");
  return card;
}

/**
 * カードのタイトル・説明・優先度を更新する。優先度を省略した場合は現在の値を保つ。
 */
export function updateCard(
  db: DatabaseSync,
  id: number,
  input: { title: string; description: string; priority?: CardPriority },
): Card | null {
  db.prepare(
    "UPDATE cards SET title = ?, description = ?, priority = COALESCE(?, priority) WHERE id = ?",
  ).run(input.title, input.description, input.priority ?? null, id);
  return getCard(db, id);
}

/**
 * カードを削除する。
 */
export function deleteCard(db: DatabaseSync, id: number): boolean {
  const result = db.prepare("DELETE FROM cards WHERE id = ?").run(id);
  return Number(result.changes) > 0;
}

/**
 * カードを隣の列へ移動し、移動先の末尾に置く。端の列を越える移動は何もしない。
 */
export function moveCard(db: DatabaseSync, id: number, direction: MoveDirection): Card | null {
  const card = getCard(db, id);
  if (!card) return null;

  const columns = db.prepare("SELECT id FROM columns ORDER BY position, id").all() as {
    id: number;
  }[];
  const index = columns.findIndex((column) => column.id === card.columnId);
  const target = columns[direction === "left" ? index - 1 : index + 1];
  if (!target) return card;

  db.prepare("UPDATE cards SET column_id = ?, position = ? WHERE id = ?").run(
    target.id,
    nextPosition(db, target.id),
    id,
  );
  return getCard(db, id);
}

/**
 * カードを同じ列内で `beforeCardId` の直前（`null` なら末尾）へ移動し、列内の position を詰め直す。別の列のカードを指定した場合は何もしない。
 */
export function reorderCard(
  db: DatabaseSync,
  id: number,
  beforeCardId: number | null,
): Card | null {
  const card = getCard(db, id);
  if (!card) return null;

  const ids = (
    db
      .prepare("SELECT id FROM cards WHERE column_id = ? ORDER BY position, id")
      .all(card.columnId) as { id: number }[]
  ).map((row) => row.id);
  if (beforeCardId !== null && !ids.includes(beforeCardId)) return card;

  const update = db.prepare("UPDATE cards SET position = ? WHERE id = ?");
  db.exec("BEGIN");
  try {
    reorderIds(ids, id, beforeCardId).forEach((cardId, index) => {
      update.run(index, cardId);
    });
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return getCard(db, id);
}

/**
 * ボードの右端に列を作成する。
 */
export function createColumn(db: DatabaseSync, title: string): Column {
  const row = db.prepare("SELECT COALESCE(MAX(position), -1) + 1 AS next FROM columns").get() as {
    next: number;
  };
  const result = db
    .prepare("INSERT INTO columns (title, position) VALUES (?, ?)")
    .run(title, row.next);
  return { id: Number(result.lastInsertRowid), title, position: row.next, cards: [] };
}

/**
 * 列のタイトルを変更する。列が存在しなければ `false` を返す。
 */
export function renameColumn(db: DatabaseSync, id: number, title: string): boolean {
  const result = db.prepare("UPDATE columns SET title = ? WHERE id = ?").run(title, id);
  return Number(result.changes) > 0;
}

/**
 * 列と、その列に含まれるカードを削除する。列が存在しなければ `false` を返す。
 */
export function deleteColumn(db: DatabaseSync, id: number): boolean {
  db.exec("BEGIN");
  try {
    db.prepare("DELETE FROM cards WHERE column_id = ?").run(id);
    const result = db.prepare("DELETE FROM columns WHERE id = ?").run(id);
    db.exec("COMMIT");
    return Number(result.changes) > 0;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
