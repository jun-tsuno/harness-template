import { useActionState, useState } from "react";
import { createColumnAction, type FormState } from "@/app/actions";

const INITIAL_STATE: FormState = { error: null };

type UseAddColumnFormResult = {
  /** 入力フォームを開いているか */
  open: boolean;
  /** 入力フォームを開く */
  openForm: () => void;
  /** 入力フォームを閉じる */
  closeForm: () => void;
  /** 直近の送信結果（エラーメッセージ） */
  state: FormState;
  /** `<form action>` に渡す送信アクション */
  formAction: (formData: FormData) => void;
  /** 送信中か */
  pending: boolean;
};

/**
 * 列追加フォームの開閉と送信状態を管理する。追加に成功するとフォームを閉じる。
 */
export function useAddColumnForm(): UseAddColumnFormResult {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(
    async (prev: FormState, formData: FormData) => {
      const result = await createColumnAction(prev, formData);
      if (result.error === null) setOpen(false);
      return result;
    },
    INITIAL_STATE,
  );

  return {
    open,
    openForm: () => setOpen(true),
    closeForm: () => setOpen(false),
    state,
    formAction,
    pending,
  };
}
