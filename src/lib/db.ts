import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { migrate, seedDefaultColumns } from "./board-repository";

const globalForDb = globalThis as unknown as { __kanbanDb?: DatabaseSync };

/** Returns the process-wide SQLite connection. Server-side only. */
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
