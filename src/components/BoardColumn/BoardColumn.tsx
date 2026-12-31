"use client";

import { AddCardForm } from "@/components/AddCardForm/AddCardForm";
import { Button } from "@/components/Button/Button";
import { CardItem } from "@/components/CardItem/CardItem";
import { ColumnDeleteConfirm } from "@/components/ColumnDeleteConfirm/ColumnDeleteConfirm";
import { ColumnRenameForm } from "@/components/ColumnRenameForm/ColumnRenameForm";
import type { Column } from "@/lib/types";
import { useBoardColumn } from "./useBoardColumn";

type BoardColumnProps = {
  /** 表示する列とそのカード（検索で絞り込み済み） */
  column: Column;
  /** 列に含まれるカードの総数（検索で絞り込む前の枚数。削除の確認に使う） */
  totalCardCount: number;
  /** 左端の列か（左移動ボタンを無効化する） */
  isFirst: boolean;
  /** 右端の列か（右移動ボタンを無効化する） */
  isLast: boolean;
};

/**
 * 1つの列（見出し・件数・列の操作・カード一覧・追加フォーム）を表示する。モード管理と列内のドラッグ&ドロップによる並べ替えは `useBoardColumn` が行う。
 */
export function BoardColumn({ column, totalCardCount, isFirst, isLast }: BoardColumnProps) {
  const {
    mode,
    startRenaming,
    startDeleting,
    backToView,
    cards,
    draggingCardId,
    dropIndex,
    reorderError,
    cardDragProps,
    cardDropProps,
    placeholderProps,
    listProps,
  } = useBoardColumn(column.cards);
  const placeholder = (
    <li
      key="drop-placeholder"
      aria-label="カードのドロップ先"
      className="h-12 rounded-md border-2 border-dashed border-slate-400 bg-slate-100"
      {...placeholderProps}
    />
  );

  return (
    <section
      className="w-72 shrink-0 rounded-lg bg-slate-200 p-3"
      aria-label={column.title}
      data-testid="column"
    >
      {mode === "renaming" ? (
        <ColumnRenameForm column={column} onDone={backToView} onCancel={backToView} />
      ) : (
        <header className="flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <h2 className="break-all text-base font-semibold">{column.title}</h2>
            <span className="text-sm text-slate-600" data-testid="card-count">
              {column.cards.length}
            </span>
          </div>
          <div className="flex gap-1">
            <Button onClick={startRenaming}>列名を変更</Button>
            <Button variant="danger" onClick={startDeleting}>
              列を削除
            </Button>
          </div>
        </header>
      )}
      {mode === "confirmingDelete" && (
        <ColumnDeleteConfirm column={column} cardCount={totalCardCount} onCancel={backToView} />
      )}
      {reorderError && (
        <p role="alert" className="mt-2 text-xs text-red-700">
          {reorderError}
        </p>
      )}
      <ul className="my-3 flex min-h-4 flex-col gap-2" {...listProps}>
        {cards.flatMap((card, index) => [
          dropIndex === index && placeholder,
          <li
            key={card.id}
            className={draggingCardId === card.id ? "opacity-40" : undefined}
            {...cardDropProps(index)}
          >
            <CardItem
              card={card}
              canMoveLeft={!isFirst}
              canMoveRight={!isLast}
              dragProps={cardDragProps(card.id)}
            />
          </li>,
        ])}
        {dropIndex === cards.length && placeholder}
      </ul>
      <AddCardForm columnId={column.id} columnTitle={column.title} />
    </section>
  );
}
