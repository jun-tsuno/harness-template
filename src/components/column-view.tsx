import type { Column } from "@/lib/types";
import { AddCardForm } from "./add-card-form";
import { CardItem } from "./card-item";

type Props = { column: Column; isFirst: boolean; isLast: boolean };

export function ColumnView({ column, isFirst, isLast }: Props) {
  const headingId = `column-heading-${column.id}`;
  return (
    <section className="column" aria-labelledby={headingId} data-testid="column">
      <header className="column-header">
        <h2 id={headingId}>{column.title}</h2>
        <span className="count" data-testid="card-count">
          {column.cards.length}
        </span>
      </header>
      <ul className="card-list">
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
