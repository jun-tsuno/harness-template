"use client";

import { Button } from "@/components/Button/Button";
import { PrioritySelect } from "@/components/PrioritySelect/PrioritySelect";
import { DEFAULT_CARD_PRIORITY } from "@/lib/types";
import { useAddCardForm } from "./useAddCardForm";

type AddCardFormProps = {
  /** 追加先の列 ID */
  columnId: number;
  /** 追加先の列名（入力欄のラベルに使う） */
  columnTitle: string;
};

/**
 * 列の末尾に優先度付きでカードを追加するフォーム。送信状態は `useAddCardForm` が管理する。
 * @param props.columnId 追加先の列 ID
 * @param props.columnTitle 追加先の列名
 */
export function AddCardForm({ columnId, columnTitle }: AddCardFormProps) {
  const { state, formAction, pending } = useAddCardForm();
  const inputId = `new-card-${columnId}`;
  const priorityId = `new-card-priority-${columnId}`;

  return (
    <form action={formAction} className="flex flex-wrap gap-1">
      <input type="hidden" name="columnId" value={columnId} />
      <label className="sr-only" htmlFor={inputId}>
        {columnTitle}に追加するカードのタイトル
      </label>
      <input
        id={inputId}
        name="title"
        placeholder="カードを追加"
        autoComplete="off"
        className="min-w-0 flex-1 rounded border border-slate-300 bg-white px-2 py-1 text-sm"
      />
      <label className="sr-only" htmlFor={priorityId}>
        {columnTitle}に追加するカードの優先度
      </label>
      <PrioritySelect id={priorityId} defaultValue={DEFAULT_CARD_PRIORITY} />
      <Button type="submit" disabled={pending}>
        追加
      </Button>
      {state.error && (
        <p role="alert" className="mt-1 basis-full text-xs text-red-700">
          {state.error}
        </p>
      )}
    </form>
  );
}
