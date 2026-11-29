"use client";

import { AddColumnForm } from "@/components/AddColumnForm/AddColumnForm";
import { BoardColumn } from "@/components/BoardColumn/BoardColumn";
import type { Column } from "@/lib/types";
import { useBoard } from "./useBoard";

type BoardProps = {
  /** 表示する列。カードを含み、配列の順に左から並ぶ。 */
  columns: Column[];
};

/**
 * カンバンボード全体・カードを絞り込む検索入力欄・列の追加フォームを表示する。データは呼び出し元のサーバーコンポーネントで取得して渡す。
 */
export function Board({ columns }: BoardProps) {
  const { query, setQuery, visibleColumns, totalCardCounts } = useBoard(columns);

  return (
    <div className="flex flex-col gap-4">
      <search>
        <input
          type="search"
          aria-label="カードを検索"
          placeholder="タイトル・説明で検索"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="w-full max-w-sm rounded border border-slate-300 bg-white px-2 py-1 text-sm"
        />
      </search>
      <div className="flex items-start gap-4 overflow-x-auto">
        {visibleColumns.map((column, index) => (
          <BoardColumn
            key={column.id}
            column={column}
            totalCardCount={totalCardCounts[column.id] ?? 0}
            isFirst={index === 0}
            isLast={index === visibleColumns.length - 1}
          />
        ))}
        <AddColumnForm />
      </div>
    </div>
  );
}
