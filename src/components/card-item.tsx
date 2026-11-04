"use client";

import { useActionState, useState } from "react";
import { deleteCardAction, type FormState, moveCardAction, updateCardAction } from "@/app/actions";
import type { Card } from "@/lib/types";

type Props = { card: Card; canMoveLeft: boolean; canMoveRight: boolean };

const initialState: FormState = { error: null };

export function CardItem({ card, canMoveLeft, canMoveRight }: Props) {
  const [editing, setEditing] = useState(false);
  const [state, formAction, pending] = useActionState(
    async (prev: FormState, formData: FormData) => {
      const result = await updateCardAction(prev, formData);
      if (result.error === null) setEditing(false);
      return result;
    },
    initialState,
  );

  if (editing) {
    return (
      <article className="card editing" aria-label={`${card.title}を編集中`}>
        <form action={formAction}>
          <input type="hidden" name="id" value={card.id} />
          <label>
            タイトル
            <input name="title" defaultValue={card.title} autoComplete="off" />
          </label>
          <label>
            説明
            <textarea name="description" defaultValue={card.description} rows={3} />
          </label>
          {state.error && (
            <p role="alert" className="error">
              {state.error}
            </p>
          )}
          <div className="card-actions">
            <button type="submit" disabled={pending}>
              保存
            </button>
            <button type="button" onClick={() => setEditing(false)}>
              キャンセル
            </button>
          </div>
        </form>
      </article>
    );
  }

  return (
    <article className="card" aria-label={card.title} data-testid="card">
      <h3 className="card-title">{card.title}</h3>
      {card.description && <p className="card-description">{card.description}</p>}
      <div className="card-actions">
        <form action={moveCardAction}>
          <input type="hidden" name="id" value={card.id} />
          <input type="hidden" name="direction" value="left" />
          <button type="submit" disabled={!canMoveLeft} aria-label="左の列へ移動">
            ←
          </button>
        </form>
        <form action={moveCardAction}>
          <input type="hidden" name="id" value={card.id} />
          <input type="hidden" name="direction" value="right" />
          <button type="submit" disabled={!canMoveRight} aria-label="右の列へ移動">
            →
          </button>
        </form>
        <button type="button" onClick={() => setEditing(true)}>
          編集
        </button>
        <form action={deleteCardAction}>
          <input type="hidden" name="id" value={card.id} />
          <button type="submit" className="danger">
            削除
          </button>
        </form>
      </div>
    </article>
  );
}
