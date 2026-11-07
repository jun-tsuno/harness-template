import { BoardColumn } from "@/components/BoardColumn/BoardColumn";
import type { Column } from "@/lib/types";

type BoardProps = {
  /** 表示する列。カードを含み、配列の順に左から並ぶ。 */
  columns: Column[];
};

/**
 * カンバンボード全体を表示する。データは呼び出し元のサーバーコンポーネントで取得して渡す。
 * @param props.columns 表示する列
 */
export function Board({ columns }: BoardProps) {
  return (
    <div className="flex items-start gap-4 overflow-x-auto">
      {columns.map((column, index) => (
        <BoardColumn
          key={column.id}
          column={column}
          isFirst={index === 0}
          isLast={index === columns.length - 1}
        />
      ))}
    </div>
  );
}
