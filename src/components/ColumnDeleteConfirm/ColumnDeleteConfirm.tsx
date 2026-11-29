import { deleteColumnAction } from "@/app/actions";
import { Button } from "@/components/Button/Button";
import type { Column } from "@/lib/types";

type ColumnDeleteConfirmProps = {
  /** 削除する列 */
  column: Column;
  /** 列に含まれるカードの総数（検索で絞り込む前の枚数） */
  cardCount: number;
  /** キャンセル時に呼ばれる */
  onCancel: () => void;
};

/**
 * 列の削除を確定する画面内の確認 UI（表示のみ）。中のカードも消えることを伝える。
 */
export function ColumnDeleteConfirm({ column, cardCount, onCancel }: ColumnDeleteConfirmProps) {
  return (
    <fieldset className="mt-2 rounded-md border border-red-300 bg-red-50 p-2">
      <legend className="float-left mb-2 w-full text-xs text-red-800">
        {cardCount > 0
          ? `この列と中のカード${cardCount}枚を削除しますか？`
          : "この列を削除しますか？"}
      </legend>
      <div className="clear-both flex gap-1">
        <form action={deleteColumnAction}>
          <input type="hidden" name="id" value={column.id} />
          <Button type="submit" variant="danger">
            削除する
          </Button>
        </form>
        <Button onClick={onCancel}>キャンセル</Button>
      </div>
    </fieldset>
  );
}
