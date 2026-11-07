import { useActionState } from "react";
import { createCardAction, type FormState } from "@/app/actions";

const INITIAL_STATE: FormState = { error: null };

type UseAddCardFormResult = {
  /** 直近の送信結果（エラーメッセージ） */
  state: FormState;
  /** `<form action>` に渡す送信アクション */
  formAction: (formData: FormData) => void;
  /** 送信中か */
  pending: boolean;
};

/**
 * カード追加フォームの送信状態を管理する。
 * @returns 送信結果・送信アクション・送信中フラグ
 */
export function useAddCardForm(): UseAddCardFormResult {
  const [state, formAction, pending] = useActionState(createCardAction, INITIAL_STATE);
  return { state, formAction, pending };
}
