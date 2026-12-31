"use client";

import type { DragEvent } from "react";
import { deleteCardAction, moveCardAction } from "@/app/actions";
import { Button } from "@/components/Button/Button";
import { CardEditForm } from "@/components/CardEditForm/CardEditForm";
import { PriorityBadge } from "@/components/PriorityBadge/PriorityBadge";
import type { Card } from "@/lib/types";
import { useCardItem } from "./useCardItem";

/** カードをドラッグ可能にするために要素へ渡す属性 */
export type CardDragProps = {
  /** ドラッグ可能か */
  draggable: true;
  /** ドラッグ開始時の処理 */
  onDragStart: (event: DragEvent<HTMLElement>) => void;
  /** ドラッグ終了時（ドロップ・キャンセルとも）の処理 */
  onDragEnd: () => void;
};

type CardItemProps = {
  /** 表示するカード */
  card: Card;
  /** 左の列へ移動できるか */
  canMoveLeft: boolean;
  /** 右の列へ移動できるか */
  canMoveRight: boolean;
  /** 列内で並べ替えるためのドラッグ用の属性（編集中は使わない） */
  dragProps?: CardDragProps;
};

/**
 * カード1枚を表示する。編集・移動・削除の操作とドラッグでの並べ替えを持ち、モード管理は `useCardItem` が行う。
 */
export function CardItem({ card, canMoveLeft, canMoveRight, dragProps }: CardItemProps) {
  const { editing, startEditing, cancelEditing, state, formAction, pending } = useCardItem();

  if (editing) {
    return (
      <CardEditForm
        card={card}
        state={state}
        formAction={formAction}
        pending={pending}
        onCancel={cancelEditing}
      />
    );
  }

  return (
    <article
      className="cursor-grab rounded-md border border-slate-300 bg-white p-2 active:cursor-grabbing"
      aria-label={card.title}
      data-testid="card"
      {...dragProps}
    >
      <div className="mb-1 flex items-start justify-between gap-2">
        <h3 className="text-sm font-semibold">{card.title}</h3>
        <PriorityBadge priority={card.priority} />
      </div>
      {card.description && (
        <p className="mb-2 whitespace-pre-wrap text-xs text-slate-600">{card.description}</p>
      )}
      <div className="flex flex-wrap gap-1">
        <form action={moveCardAction}>
          <input type="hidden" name="id" value={card.id} />
          <input type="hidden" name="direction" value="left" />
          <Button type="submit" disabled={!canMoveLeft} aria-label="左の列へ移動">
            ←
          </Button>
        </form>
        <form action={moveCardAction}>
          <input type="hidden" name="id" value={card.id} />
          <input type="hidden" name="direction" value="right" />
          <Button type="submit" disabled={!canMoveRight} aria-label="右の列へ移動">
            →
          </Button>
        </form>
        <Button onClick={startEditing}>編集</Button>
        <form action={deleteCardAction}>
          <input type="hidden" name="id" value={card.id} />
          <Button type="submit" variant="danger">
            削除
          </Button>
        </form>
      </div>
    </article>
  );
}
