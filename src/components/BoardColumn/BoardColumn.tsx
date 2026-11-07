import { AddCardForm } from "@/components/AddCardForm/AddCardForm";
import { CardItem } from "@/components/CardItem/CardItem";
import type { Column } from "@/lib/types";

type BoardColumnProps = {
  /** 表示する列とそのカード */
  column: Column;
  /** 左端の列か（左移動ボタンを無効化する） */
  isFirst: boolean;
  /** 右端の列か（右移動ボタンを無効化する） */
  isLast: boolean;
};

/**
 * 1つの列（見出し・件数・カード一覧・追加フォーム）を表示する。
 * @param props.column 表示する列
 * @param props.isFirst 左端の列か
 * @param props.isLast 右端の列か
 */
export function BoardColumn({ column, isFirst, isLast }: BoardColumnProps) {
  const headingId = `column-heading-${column.id}`;
  return (
    <section
      className="w-72 shrink-0 rounded-lg bg-slate-200 p-3"
      aria-labelledby={headingId}
      data-testid="column"
    >
      <header className="flex items-center justify-between">
        <h2 id={headingId} className="text-base font-semibold">
          {column.title}
        </h2>
        <span className="text-sm text-slate-600" data-testid="card-count">
          {column.cards.length}
        </span>
      </header>
      <ul className="my-3 flex flex-col gap-2">
        {column.cards.map((card) => (
          <li key={card.id}>
            <CardItem card={card} canMoveLeft={!isFirst} canMoveRight={!isLast} />
          </li>
        ))}
      </ul>
      <AddCardForm columnId={column.id} columnTitle={column.title} />
    </section>
  );
}
