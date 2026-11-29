import { useState } from "react";

/** 列ヘッダーの表示モード */
type ColumnMode = "view" | "renaming" | "confirmingDelete";

type UseBoardColumnResult = {
  /** 現在の表示モード */
  mode: ColumnMode;
  /** タイトル変更フォームを開く */
  startRenaming: () => void;
  /** 削除の確認 UI を開く */
  startDeleting: () => void;
  /** 通常表示に戻る（保存の完了・キャンセルの両方で使う） */
  backToView: () => void;
};

/**
 * 列の表示・タイトル変更・削除確認のモードを管理する。
 */
export function useBoardColumn(): UseBoardColumnResult {
  const [mode, setMode] = useState<ColumnMode>("view");
  return {
    mode,
    startRenaming: () => setMode("renaming"),
    startDeleting: () => setMode("confirmingDelete"),
    backToView: () => setMode("view"),
  };
}
