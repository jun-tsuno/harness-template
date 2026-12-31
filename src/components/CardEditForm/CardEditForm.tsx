import type { FormState } from "@/app/actions";
import { Button } from "@/components/Button/Button";
import { PrioritySelect } from "@/components/PrioritySelect/PrioritySelect";
import type { Card } from "@/lib/types";

type CardEditFormProps = {
  /** 編集対象のカード */
  card: Card;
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
 * カードのタイトル・説明・優先度を編集するフォーム（表示のみ。状態は親から受け取る）。
 * @param props.card 編集対象のカード
 * @param props.state 直近の保存結果
 * @param props.formAction 保存アクション
 * @param props.pending 保存中か
 * @param props.onCancel キャンセル時のコールバック
 */
export function CardEditForm({ card, state, formAction, pending, onCancel }: CardEditFormProps) {
  return (
    <article
      className="rounded-md border border-slate-300 bg-white p-2"
      aria-label={`${card.title}を編集中`}
    >
      <form action={formAction} className="flex flex-col gap-1.5">
        <input type="hidden" name="id" value={card.id} />
        <label className="flex flex-col text-xs">
          タイトル
          <input
            name="title"
            defaultValue={card.title}
            autoComplete="off"
            className="rounded border border-slate-300 px-2 py-1 text-sm"
          />
        </label>
        <label className="flex flex-col text-xs">
          説明
          <textarea
            name="description"
            defaultValue={card.description}
            rows={3}
            className="rounded border border-slate-300 px-2 py-1 text-sm"
          />
        </label>
        <div className="flex flex-col text-xs">
          <label htmlFor={`edit-card-priority-${card.id}`}>優先度</label>
          <PrioritySelect id={`edit-card-priority-${card.id}`} defaultValue={card.priority} />
        </div>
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
    </article>
  );
}
