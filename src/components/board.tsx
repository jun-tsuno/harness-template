import type { Column } from "@/lib/types";
import { ColumnView } from "./column-view";

export function Board({ columns }: { columns: Column[] }) {
  return (
    <div className="board">
      {columns.map((column, index) => (
        <ColumnView
          key={column.id}
          column={column}
          isFirst={index === 0}
          isLast={index === columns.length - 1}
        />
      ))}
    </div>
  );
}
