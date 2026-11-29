import { useActionState } from "react";
import { createColumnAction, type FormState } from "@/app/actions";

const INITIAL_STATE: FormState = { error: null };

type UseNewColumnFormResult = {
  /** 直近の送信結果（エラーメッセージ） */
  state: FormState;
  /** `<form action>` に渡す送信アクション */
  formAction: (formData: FormData) => void;
  /** 送信中か */
  pending: boolean;
};

/**
 * 列追加の送信状態を管理し、追加に成功したら `onDone` を呼ぶ。フォームを閉じると状態は破棄される。
 */
export function useNewColumnForm(onDone: () => void): UseNewColumnFormResult {
  const [state, formAction, pending] = useActionState(
    async (prev: FormState, formData: FormData) => {
      const result = await createColumnAction(prev, formData);
      if (result.error === null) onDone();
      return result;
    },
    INITIAL_STATE,
  );
  return { state, formAction, pending };
}
