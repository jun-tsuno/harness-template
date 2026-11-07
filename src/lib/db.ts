import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { migrate, seedDefaultColumns } from "./board-repository";

const globalForDb = globalThis as unknown as { __kanbanDb?: DatabaseSync };

/**
 * プロセス共通の SQLite 接続を返す（サーバー専用）。初回呼び出し時にマイグレーションと初期列の作成を行う。
 * 保存先は環境変数 `DATABASE_PATH`（既定 `data/kanban.db`）。
 * @returns SQLite 接続
 */
export function getDb(): DatabaseSync {
  if (globalForDb.__kanbanDb) return globalForDb.__kanbanDb;

  const path = resolve(
    /* turbopackIgnore: true */ process.cwd(),
    process.env.DATABASE_PATH ?? "data/kanban.db",
  );
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  migrate(db);
  seedDefaultColumns(db);
  globalForDb.__kanbanDb = db;
  return db;
}
