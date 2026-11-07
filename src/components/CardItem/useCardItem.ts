import { useActionState, useState } from "react";
import { type FormState, updateCardAction } from "@/app/actions";

const INITIAL_STATE: FormState = { error: null };

type UseCardItemResult = {
  /** 編集モードか */
  editing: boolean;
  /** 編集モードに切り替える */
  startEditing: () => void;
  /** 編集をやめて表示モードに戻る */
  cancelEditing: () => void;
  /** 直近の保存結果（エラーメッセージ） */
  state: FormState;
  /** 編集フォームの `<form action>` に渡す保存アクション */
  formAction: (formData: FormData) => void;
  /** 保存中か */
  pending: boolean;
};

/**
 * カードの表示/編集モードと、編集内容の保存を管理する。保存に成功すると表示モードに戻る。
 * @returns モード・切り替え関数・保存アクションと状態
 */
export function useCardItem(): UseCardItemResult {
  const [editing, setEditing] = useState(false);
  const [state, formAction, pending] = useActionState(
    async (prev: FormState, formData: FormData) => {
      const result = await updateCardAction(prev, formData);
      if (result.error === null) setEditing(false);
      return result;
    },
    INITIAL_STATE,
  );

  return {
    editing,
    startEditing: () => setEditing(true),
    cancelEditing: () => setEditing(false),
    state,
    formAction,
    pending,
  };
}
