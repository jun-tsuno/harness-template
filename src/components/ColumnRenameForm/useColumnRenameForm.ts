import { useActionState } from "react";
import { type FormState, renameColumnAction } from "@/app/actions";

const INITIAL_STATE: FormState = { error: null };

type UseColumnRenameFormResult = {
  /** 直近の保存結果（エラーメッセージ） */
  state: FormState;
  /** `<form action>` に渡す保存アクション */
  formAction: (formData: FormData) => void;
  /** 保存中か */
  pending: boolean;
};

/**
 * 列タイトルの保存状態を管理し、保存に成功したら `onDone` を呼ぶ。フォームを閉じると状態は破棄される。
 */
export function useColumnRenameForm(onDone: () => void): UseColumnRenameFormResult {
  const [state, formAction, pending] = useActionState(
    async (prev: FormState, formData: FormData) => {
      const result = await renameColumnAction(prev, formData);
      if (result.error === null) onDone();
      return result;
    },
    INITIAL_STATE,
  );
  return { state, formAction, pending };
}
