import { useMemo, useState } from "react";
import { filterColumns } from "@/lib/cardFilter";
import type { Column } from "@/lib/types";

type UseBoardResult = {
  /** 検索入力欄の値 */
  query: string;
  /** 検索入力欄の値を更新する */
  setQuery: (query: string) => void;
  /** 検索語で絞り込んだ列（列自体はすべて残る） */
  visibleColumns: Column[];
};

/**
 * ボードの検索語を管理し、検索語にマッチするカードだけを含む列を返す。
 */
export function useBoard(columns: Column[]): UseBoardResult {
  const [query, setQuery] = useState("");
  const visibleColumns = useMemo(() => filterColumns(columns, query), [columns, query]);
  return { query, setQuery, visibleColumns };
}
