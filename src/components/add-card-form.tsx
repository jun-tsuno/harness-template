"use client";

import { useActionState } from "react";
import { createCardAction, type FormState } from "@/app/actions";

const initialState: FormState = { error: null };

export function AddCardForm({ columnId, columnTitle }: { columnId: number; columnTitle: string }) {
  const [state, formAction, pending] = useActionState(createCardAction, initialState);

  return (
    <form action={formAction} className="add-card-form">
      <input type="hidden" name="columnId" value={columnId} />
      <label className="visually-hidden" htmlFor={`new-card-${columnId}`}>
        {columnTitle}に追加するカードのタイトル
      </label>
      <input
        id={`new-card-${columnId}`}
        name="title"
        placeholder="カードを追加"
        autoComplete="off"
      />
      <button type="submit" disabled={pending}>
        追加
      </button>
      {state.error && (
        <p role="alert" className="error">
          {state.error}
        </p>
      )}
    </form>
  );
}
