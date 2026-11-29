import { useActionState, useState } from "react";
import { type FormState, renameColumnAction } from "@/app/actions";

const INITIAL_STATE: FormState = { error: null };

/** 列ヘッダーの表示モード */
type ColumnMode = "view" | "renaming" | "confirmingDelete";

type UseBoardColumnResult = {
  /** 現在の表示モード */
  mode: ColumnMode;
  /** タイトル変更フォームを開く */
  startRenaming: () => void;
  /** 削除の確認 UI を開く */
  startDeleting: () => void;
  /** 変更・削除をやめて通常表示に戻る */
  cancel: () => void;
  /** 直近のタイトル変更の結果（エラーメッセージ） */
  renameState: FormState;
  /** タイトル変更フォームの `<form action>` に渡す保存アクション */
  renameAction: (formData: FormData) => void;
  /** タイトル変更を保存中か */
  renamePending: boolean;
};

/**
 * 列の表示・タイトル変更・削除確認のモードと、タイトル変更の保存を管理する。保存に成功すると通常表示に戻る。
 */
export function useBoardColumn(): UseBoardColumnResult {
  const [mode, setMode] = useState<ColumnMode>("view");
  const [renameState, renameAction, renamePending] = useActionState(
    async (prev: FormState, formData: FormData) => {
      const result = await renameColumnAction(prev, formData);
      if (result.error === null) setMode("view");
      return result;
    },
    INITIAL_STATE,
  );

  return {
    mode,
    startRenaming: () => setMode("renaming"),
    startDeleting: () => setMode("confirmingDelete"),
    cancel: () => setMode("view"),
    renameState,
    renameAction,
    renamePending,
  };
}
