import type { Card, Column } from "@/lib/types";

/**
 * 検索語を比較用に正規化する（前後の空白を除き、小文字にそろえる）。
 */
export function normalizeQuery(query: string): string {
  return query.trim().toLocaleLowerCase();
}

/**
 * カードのタイトルか説明に検索語が含まれるかを、大文字・小文字を区別せずに判定する。
 */
export function cardMatches(card: Card, query: string): boolean {
  const normalized = normalizeQuery(query);
  if (normalized === "") return true;
  return (
    card.title.toLocaleLowerCase().includes(normalized) ||
    card.description.toLocaleLowerCase().includes(normalized)
  );
}

/**
 * 各列のカードを検索語で絞り込む。列はマッチするカードがなくても残す。
 */
export function filterColumns(columns: Column[], query: string): Column[] {
  if (normalizeQuery(query) === "") return columns;
  return columns.map((column) => ({
    ...column,
    cards: column.cards.filter((card) => cardMatches(card, query)),
  }));
}
