import type { DatabaseSync } from "node:sqlite";
import type { Card, Column, MoveDirection } from "./types";

/** 初期作成する列のタイトル（左から順） */
export const DEFAULT_COLUMNS = ["To Do", "In Progress", "Done"] as const;

type ColumnRow = { id: number; title: string; position: number };
type CardRow = {
  id: number;
  column_id: number;
  title: string;
  description: string;
  position: number;
  created_at: string;
};

/**
 * テーブルとインデックスを作成する。何度実行しても安全。
 * @param db SQLite 接続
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
}

/**
 * 列が1つもなければ既定の列を作成する。
 * @param db SQLite 接続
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
 * @param row cards テーブルの行
 * @returns カード
 */
function toCard(row: CardRow): Card {
  return {
    id: row.id,
    columnId: row.column_id,
    title: row.title,
    description: row.description,
    position: row.position,
    createdAt: row.created_at,
  };
}

/**
 * ボード全体（列とカード）を取得する。
 * @param db SQLite 接続
 * @returns 位置順に並んだ列。各列のカードも位置順
 */
export function getBoard(db: DatabaseSync): Column[] {
  const columns = db
    .prepare("SELECT id, title, position FROM columns ORDER BY position, id")
    .all() as ColumnRow[];
  const cards = db
    .prepare(
      "SELECT id, column_id, title, description, position, created_at FROM cards ORDER BY position, id",
    )
    .all() as CardRow[];

  return columns.map((column) => ({
    ...column,
    cards: cards.filter((card) => card.column_id === column.id).map(toCard),
  }));
}

/**
 * 列の末尾に追加するときの position を返す。
 * @param db SQLite 接続
 * @param columnId 列 ID
 * @returns 次の position
 */
function nextPosition(db: DatabaseSync, columnId: number): number {
  const row = db
    .prepare("SELECT COALESCE(MAX(position), -1) + 1 AS next FROM cards WHERE column_id = ?")
    .get(columnId) as { next: number };
  return row.next;
}

/**
 * 列が存在するかを返す。
 * @param db SQLite 接続
 * @param columnId 列 ID
 * @returns 存在すれば `true`
 */
function columnExists(db: DatabaseSync, columnId: number): boolean {
  return db.prepare("SELECT 1 FROM columns WHERE id = ?").get(columnId) !== undefined;
}

/**
 * カードを1件取得する。
 * @param db SQLite 接続
 * @param id カード ID
 * @returns カード。なければ `null`
 */
export function getCard(db: DatabaseSync, id: number): Card | null {
  const row = db
    .prepare(
      "SELECT id, column_id, title, description, position, created_at FROM cards WHERE id = ?",
    )
    .get(id) as CardRow | undefined;
  return row ? toCard(row) : null;
}

/**
 * 列の末尾にカードを作成する。
 * @param db SQLite 接続
 * @param input 列 ID・タイトル・説明
 * @returns 作成したカード
 * @throws 列が存在しない場合
 */
export function createCard(
  db: DatabaseSync,
  input: { columnId: number; title: string; description: string },
): Card {
  if (!columnExists(db, input.columnId)) {
    throw new Error(`Column ${input.columnId} not found`);
  }
  const result = db
    .prepare("INSERT INTO cards (column_id, title, description, position) VALUES (?, ?, ?, ?)")
    .run(input.columnId, input.title, input.description, nextPosition(db, input.columnId));
  const card = getCard(db, Number(result.lastInsertRowid));
  if (!card) throw new Error("Failed to create card");
  return card;
}

/**
 * カードのタイトルと説明を更新する。
 * @param db SQLite 接続
 * @param id カード ID
 * @param input 新しいタイトルと説明
 * @returns 更新後のカード。なければ `null`
 */
export function updateCard(
  db: DatabaseSync,
  id: number,
  input: { title: string; description: string },
): Card | null {
  db.prepare("UPDATE cards SET title = ?, description = ? WHERE id = ?").run(
    input.title,
    input.description,
    id,
  );
  return getCard(db, id);
}

/**
 * カードを削除する。
 * @param db SQLite 接続
 * @param id カード ID
 * @returns 削除したら `true`
 */
export function deleteCard(db: DatabaseSync, id: number): boolean {
  const result = db.prepare("DELETE FROM cards WHERE id = ?").run(id);
  return Number(result.changes) > 0;
}

/**
 * カードを隣の列へ移動し、移動先の末尾に置く。端の列を越える移動は何もしない。
 * @param db SQLite 接続
 * @param id カード ID
 * @param direction 移動方向
 * @returns 移動後のカード。なければ `null`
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
