import { CARD_PRIORITIES, CARD_PRIORITY_LABELS, type CardPriority } from "@/lib/types";

type PrioritySelectProps = {
  /** select 要素の id（ラベルとの関連付けに使う） */
  id?: string;
  /** 初期値 */
  defaultValue: CardPriority;
};

/**
 * 優先度（高・中・低）を選ぶセレクトボックス。フォームには `priority` という名前で送信する。
 */
export function PrioritySelect({ id, defaultValue }: PrioritySelectProps) {
  return (
    <select
      id={id}
      name="priority"
      defaultValue={defaultValue}
      className="rounded border border-slate-300 bg-white px-1 py-1 text-sm"
    >
      {CARD_PRIORITIES.map((priority) => (
        <option key={priority} value={priority}>
          {CARD_PRIORITY_LABELS[priority]}
        </option>
      ))}
    </select>
  );
}
