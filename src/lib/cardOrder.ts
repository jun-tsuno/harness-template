/**
 * ID の並びから `movingId` を取り除き、`beforeId` の直前（`null` なら末尾）に挿入した新しい並びを返す。
 */
export function reorderIds(ids: number[], movingId: number, beforeId: number | null): number[] {
  if (!ids.includes(movingId) || movingId === beforeId) return ids;
  const rest = ids.filter((id) => id !== movingId);
  const index = beforeId === null ? -1 : rest.indexOf(beforeId);
  if (index === -1) return [...rest, movingId];
  return [...rest.slice(0, index), movingId, ...rest.slice(index)];
}

/**
 * ドロップ位置（ドラッグ中のカードを含む並びでの挿入位置）を、移動先の直後にあるカードの ID に変換する。並びが変わらない場合は `undefined` を返す。
 */
export function beforeIdForDrop(
  ids: number[],
  movingId: number,
  dropIndex: number,
): number | null | undefined {
  const from = ids.indexOf(movingId);
  if (from === -1 || dropIndex === from || dropIndex === from + 1) return undefined;
  return ids[dropIndex] ?? null;
}
