"use client";

import { Button } from "@/components/Button/Button";
import type { Column } from "@/lib/types";
import { useColumnRenameForm } from "./useColumnRenameForm";

type ColumnRenameFormProps = {
  /** 名前を変更する列 */
  column: Column;
  /** 保存に成功したときに呼ばれる */
  onDone: () => void;
  /** キャンセル時に呼ばれる */
  onCancel: () => void;
};

/**
 * 列のタイトルを変更するフォーム。保存状態は `useColumnRenameForm` が持ち、開き直すたびに初期化される。
 */
export function ColumnRenameForm({ column, onDone, onCancel }: ColumnRenameFormProps) {
  const { state, formAction, pending } = useColumnRenameForm(onDone);

  return (
    <form action={formAction} className="flex flex-col gap-1.5">
      <input type="hidden" name="id" value={column.id} />
      <label className="flex flex-col text-xs">
        列のタイトル
        <input
          name="title"
          defaultValue={column.title}
          autoComplete="off"
          className="rounded border border-slate-300 bg-white px-2 py-1 text-sm"
        />
      </label>
      {state.error && (
        <p role="alert" className="text-xs text-red-700">
          {state.error}
        </p>
      )}
      <div className="flex gap-1">
        <Button type="submit" disabled={pending}>
          保存
        </Button>
        <Button onClick={onCancel}>キャンセル</Button>
      </div>
    </form>
  );
}
