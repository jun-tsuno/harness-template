import { type DragEvent, startTransition, useOptimistic, useState } from "react";
import { reorderCardAction } from "@/app/actions";
import type { CardDragProps } from "@/components/CardItem/CardItem";
import { beforeIdForDrop, reorderIds } from "@/lib/cardOrder";
import type { Card } from "@/lib/types";

/** 列ヘッダーの表示モード */
type ColumnMode = "view" | "renaming" | "confirmingDelete";

/** ドロップ先の候補になる要素へ渡す属性 */
type DropTargetProps = {
  /** ドラッグ中の要素が上にあるときの処理 */
  onDragOver: (event: DragEvent<HTMLElement>) => void;
};

/** カード一覧（ul）へ渡す属性 */
type CardListProps = DropTargetProps & {
  /** ドラッグ中の要素が一覧の外へ出たときの処理 */
  onDragLeave: (event: DragEvent<HTMLElement>) => void;
  /** ドロップ時の処理 */
  onDrop: (event: DragEvent<HTMLElement>) => void;
};

type UseBoardColumnResult = {
  /** 現在の表示モード */
  mode: ColumnMode;
  /** タイトル変更フォームを開く */
  startRenaming: () => void;
  /** 削除の確認 UI を開く */
  startDeleting: () => void;
  /** 通常表示に戻る（保存の完了・キャンセルの両方で使う） */
  backToView: () => void;
  /** 表示するカード（並べ替えの保存中は並べ替え後の順） */
  cards: Card[];
  /** ドラッグ中のカードの ID */
  draggingCardId: number | null;
  /** プレースホルダーを表示する位置（カード一覧での挿入位置） */
  dropIndex: number | null;
  /** 直近の並べ替えの保存に失敗したときのメッセージ */
  reorderError: string | null;
  /** カードをドラッグ可能にする属性を返す */
  cardDragProps: (cardId: number) => CardDragProps;
  /** カードの li に渡す、ドロップ位置を決める属性を返す */
  cardDropProps: (index: number) => DropTargetProps;
  /** プレースホルダーに渡す属性 */
  placeholderProps: DropTargetProps;
  /** カード一覧に渡す属性 */
  listProps: CardListProps;
};

/**
 * 列の表示・タイトル変更・削除確認のモードと、列内のカードのドラッグ&ドロップによる並べ替えを管理する。
 */
export function useBoardColumn(cards: Card[]): UseBoardColumnResult {
  const [mode, setMode] = useState<ColumnMode>("view");
  const [draggingCardId, setDraggingCardId] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [reorderError, setReorderError] = useState<string | null>(null);
  const [optimisticCards, applyOrder] = useOptimistic(cards, (state, order: number[]) =>
    order.flatMap((id) => state.filter((card) => card.id === id)),
  );

  const endDrag = () => {
    setDraggingCardId(null);
    setDropIndex(null);
  };

  // この列で始まったドラッグのときだけドロップを受け付ける（別の列のカードは並べ替えない）
  const allowDrop = (event: DragEvent<HTMLElement>): boolean => {
    if (draggingCardId === null) return false;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    return true;
  };

  const drop = (event: DragEvent<HTMLElement>) => {
    if (!allowDrop(event)) return;
    const movingId = draggingCardId;
    const index = dropIndex;
    endDrag();
    if (movingId === null || index === null) return;

    const ids = optimisticCards.map((card) => card.id);
    const beforeCardId = beforeIdForDrop(ids, movingId, index);
    if (beforeCardId === undefined) return;

    const formData = new FormData();
    formData.set("id", String(movingId));
    formData.set("beforeCardId", beforeCardId === null ? "" : String(beforeCardId));
    startTransition(async () => {
      applyOrder(reorderIds(ids, movingId, beforeCardId));
      // 失敗した場合、トランジションの終了とともに並び順は元に戻るので、理由だけを表示する
      const result = await reorderCardAction(formData);
      setReorderError(result.error);
    });
  };

  return {
    mode,
    startRenaming: () => setMode("renaming"),
    startDeleting: () => setMode("confirmingDelete"),
    backToView: () => setMode("view"),
    cards: optimisticCards,
    draggingCardId,
    dropIndex,
    reorderError,
    cardDragProps: (cardId) => ({
      draggable: true,
      onDragStart: (event) => {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", String(cardId));
        setDraggingCardId(cardId);
        setReorderError(null);
      },
      onDragEnd: endDrag,
    }),
    cardDropProps: (index) => ({
      onDragOver: (event) => {
        if (!allowDrop(event)) return;
        // カードの上半分なら前に、下半分なら後ろに入れる
        const rect = event.currentTarget.getBoundingClientRect();
        setDropIndex(event.clientY < rect.top + rect.height / 2 ? index : index + 1);
      },
    }),
    placeholderProps: { onDragOver: allowDrop },
    listProps: {
      onDragOver: allowDrop,
      onDragLeave: (event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && event.currentTarget.contains(next)) return;
        setDropIndex(null);
      },
      onDrop: drop,
    },
  };
}
