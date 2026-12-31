import { CARD_PRIORITY_LABELS, type CardPriority } from "@/lib/types";

/** 優先度ごとのバッジの色（Tailwind クラス） */
const BADGE_CLASSES: Record<CardPriority, string> = {
  high: "bg-red-100 text-red-800 border-red-300",
  medium: "bg-amber-100 text-amber-800 border-amber-300",
  low: "bg-sky-100 text-sky-800 border-sky-300",
};

type PriorityBadgeProps = {
  /** 表示する優先度 */
  priority: CardPriority;
};

/**
 * カードの優先度を色付きのバッジで表示する。
 */
export function PriorityBadge({ priority }: PriorityBadgeProps) {
  return (
    <span
      className={`inline-block rounded border px-1.5 text-xs font-semibold ${BADGE_CLASSES[priority]}`}
    >
      <span className="sr-only">優先度: </span>
      {CARD_PRIORITY_LABELS[priority]}
    </span>
  );
}
