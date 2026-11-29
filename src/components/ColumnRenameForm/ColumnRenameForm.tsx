import type { FormState } from "@/app/actions";
import { Button } from "@/components/Button/Button";
import type { Column } from "@/lib/types";

type ColumnRenameFormProps = {
  /** 名前を変更する列 */
  column: Column;
  /** 直近の保存結果 */
  state: FormState;
  /** 保存アクション */
  formAction: (formData: FormData) => void;
  /** 保存中か */
  pending: boolean;
  /** キャンセル時に呼ばれる */
  onCancel: () => void;
};

/**
 * 列のタイトルを変更するフォーム（表示のみ。状態は親から受け取る）。
 */
export function ColumnRenameForm({
  column,
  state,
  formAction,
  pending,
  onCancel,
}: ColumnRenameFormProps) {
  return (
    <form action={formAction} className="flex flex-col gap-1.5">
      <input type="hidden" name="id" value={column.id} />
      <label className="flex flex-col text-xs">
        列のタイトル
        <input
          name="title"
          defaultValue={column.title}
          autoComplete="off"
          className="rounded border border-slate-300 bg-white px-2 py-1 text-sm"
        />
      </label>
      {state.error && (
        <p role="alert" className="text-xs text-red-700">
          {state.error}
        </p>
      )}
      <div className="flex gap-1">
        <Button type="submit" disabled={pending}>
          保存
        </Button>
        <Button onClick={onCancel}>キャンセル</Button>
      </div>
    </form>
  );
}
