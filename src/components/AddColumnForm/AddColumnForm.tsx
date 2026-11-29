"use client";

import { Button } from "@/components/Button/Button";
import { NewColumnForm } from "@/components/NewColumnForm/NewColumnForm";
import { useAddColumnForm } from "./useAddColumnForm";

/**
 * 「列を追加」ボタンと、クリックで開く列タイトルの入力フォームを表示する。
 */
export function AddColumnForm() {
  const { open, openForm, closeForm } = useAddColumnForm();

  if (!open) {
    return (
      <Button onClick={openForm} className="w-72 shrink-0 py-2 text-sm">
        列を追加
      </Button>
    );
  }
  return <NewColumnForm onDone={closeForm} onCancel={closeForm} />;
}
