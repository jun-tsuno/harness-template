"use server";

import { revalidatePath } from "next/cache";
import { createCard, deleteCard, moveCard, updateCard } from "@/lib/board-repository";
import { getDb } from "@/lib/db";
import { parseCardInput, parseId } from "@/lib/validation";

export type FormState = { error: string | null };

export async function createCardAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const columnId = parseId(formData.get("columnId"));
  if (columnId === null) return { error: "列が不正です" };

  const parsed = parseCardInput(formData.get("title"), formData.get("description"));
  if (!parsed.ok) return { error: parsed.error };

  try {
    createCard(getDb(), { columnId, ...parsed.value });
  } catch (error) {
    console.error("createCardAction failed", error);
    return { error: "カードを作成できませんでした" };
  }
  revalidatePath("/");
  return { error: null };
}

export async function updateCardAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = parseId(formData.get("id"));
  if (id === null) return { error: "カードが不正です" };

  const parsed = parseCardInput(formData.get("title"), formData.get("description"));
  if (!parsed.ok) return { error: parsed.error };

  const card = updateCard(getDb(), id, parsed.value);
  if (!card) return { error: "カードが見つかりません" };
  revalidatePath("/");
  return { error: null };
}

export async function deleteCardAction(formData: FormData): Promise<void> {
  const id = parseId(formData.get("id"));
  if (id === null) return;
  deleteCard(getDb(), id);
  revalidatePath("/");
}

export async function moveCardAction(formData: FormData): Promise<void> {
  const id = parseId(formData.get("id"));
  const direction = formData.get("direction");
  if (id === null || (direction !== "left" && direction !== "right")) return;
  moveCard(getDb(), id, direction);
  revalidatePath("/");
}
