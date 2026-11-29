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
 * 1つの列（見出し・件数・列の操作・カード一覧・追加フォーム）を表示する。モード管理は `useBoardColumn` が行う。
 */
export function BoardColumn({ column, totalCardCount, isFirst, isLast }: BoardColumnProps) {
  const { mode, startRenaming, startDeleting, cancel, renameState, renameAction, renamePending } =
    useBoardColumn();

  return (
    <section
      className="w-72 shrink-0 rounded-lg bg-slate-200 p-3"
      aria-label={column.title}
      data-testid="column"
    >
      {mode === "renaming" ? (
        <ColumnRenameForm
          column={column}
          state={renameState}
          formAction={renameAction}
          pending={renamePending}
          onCancel={cancel}
        />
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
        <ColumnDeleteConfirm column={column} cardCount={totalCardCount} onCancel={cancel} />
      )}
      <ul className="my-3 flex flex-col gap-2">
        {column.cards.map((card) => (
          <li key={card.id}>
            <CardItem card={card} canMoveLeft={!isFirst} canMoveRight={!isLast} />
          </li>
        ))}
      </ul>
      <AddCardForm columnId={column.id} columnTitle={column.title} />
    </section>
  );
}
