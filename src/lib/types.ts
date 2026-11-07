/** カード */
export type Card = {
  id: number;
  columnId: number;
  title: string;
  description: string;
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
