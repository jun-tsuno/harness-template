export type Card = {
  id: number;
  columnId: number;
  title: string;
  description: string;
  position: number;
  createdAt: string;
};

export type Column = {
  id: number;
  title: string;
  position: number;
  cards: Card[];
};

export type MoveDirection = "left" | "right";
