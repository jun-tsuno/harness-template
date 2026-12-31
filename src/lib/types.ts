/** カードの優先度（高・中・低） */
export type CardPriority = "high" | "medium" | "low";

/** 選択肢として並べる順の優先度一覧 */
export const CARD_PRIORITIES: readonly CardPriority[] = ["high", "medium", "low"];

/** 優先度の未指定時に使う既定値 */
export const DEFAULT_CARD_PRIORITY: CardPriority = "medium";

/** 優先度ごとの表示名 */
export const CARD_PRIORITY_LABELS: Record<CardPriority, string> = {
  high: "高",
  medium: "中",
  low: "低",
};

/** カード */
export type Card = {
  id: number;
  columnId: number;
  title: string;
  description: string;
  /** 優先度 */
  priority: CardPriority;
  position: number;
  createdAt: string;
};

/** 列（含まれるカードを持つ） */
export type Column = {
  id: number;
  title: string;
  position: number;
  cards: Card[];
};

/** カードの移動方向 */
export type MoveDirection = "left" | "right";
