"use client";

import { Button } from "@/components/Button/Button";
import { useNewColumnForm } from "./useNewColumnForm";

type NewColumnFormProps = {
  /** 追加に成功したときに呼ばれる */
  onDone: () => void;
  /** キャンセル時に呼ばれる */
  onCancel: () => void;
};

/**
 * 新しい列のタイトルを入力するフォーム。送信状態は `useNewColumnForm` が持ち、開き直すたびに初期化される。
 */
export function NewColumnForm({ onDone, onCancel }: NewColumnFormProps) {
  const { state, formAction, pending } = useNewColumnForm(onDone);

  return (
    <form
      action={formAction}
      aria-label="列を追加"
      className="flex w-72 shrink-0 flex-wrap gap-1 rounded-lg bg-slate-200 p-3"
    >
      <label className="sr-only" htmlFor="new-column-title">
        新しい列のタイトル
      </label>
      <input
        id="new-column-title"
        name="title"
        placeholder="列のタイトル"
        autoComplete="off"
        // biome-ignore lint/a11y/noAutofocus: 「列を追加」を押した直後に入力できるようにする
        autoFocus
        className="min-w-0 flex-1 rounded border border-slate-300 bg-white px-2 py-1 text-sm"
      />
      <Button type="submit" disabled={pending}>
        追加
      </Button>
      <Button onClick={onCancel}>キャンセル</Button>
      {state.error && (
        <p role="alert" className="mt-1 basis-full text-xs text-red-700">
          {state.error}
        </p>
      )}
    </form>
  );
}
