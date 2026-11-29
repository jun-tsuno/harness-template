import { useState } from "react";

type UseAddColumnFormResult = {
  /** 入力フォームを開いているか */
  open: boolean;
  /** 入力フォームを開く */
  openForm: () => void;
  /** 入力フォームを閉じる（追加の完了・キャンセルの両方で使う） */
  closeForm: () => void;
};

/**
 * 列追加フォームの開閉を管理する。
 */
export function useAddColumnForm(): UseAddColumnFormResult {
  const [open, setOpen] = useState(false);
  return { open, openForm: () => setOpen(true), closeForm: () => setOpen(false) };
}
