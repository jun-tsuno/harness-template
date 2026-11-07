"use server";

import { revalidatePath } from "next/cache";
import { createCard, deleteCard, moveCard, updateCard } from "@/lib/board-repository";
import { getDb } from "@/lib/db";
import { parseCardInput, parseId } from "@/lib/validation";

/** フォーム送信の結果。`error` が `null` なら成功。 */
export type FormState = { error: string | null };

/**
 * カードを作成する Server Action。
 * @param _prev 直前の状態（useActionState 用、未使用）
 * @param formData `columnId`, `title`, `description`
 * @returns 成功なら `{ error: null }`、失敗ならユーザー向けメッセージ
 */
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

/**
 * カードのタイトルと説明を更新する Server Action。
 * @param _prev 直前の状態（useActionState 用、未使用）
 * @param formData `id`, `title`, `description`
 * @returns 成功なら `{ error: null }`、失敗ならユーザー向けメッセージ
 */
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

/**
 * カードを削除する Server Action。不正な ID は無視する。
 * @param formData `id`
 */
export async function deleteCardAction(formData: FormData): Promise<void> {
  const id = parseId(formData.get("id"));
  if (id === null) return;
  deleteCard(getDb(), id);
  revalidatePath("/");
}

/**
 * カードを隣の列へ移動する Server Action。不正な入力は無視する。
 * @param formData `id`, `direction`（`left` | `right`）
 */
export async function moveCardAction(formData: FormData): Promise<void> {
  const id = parseId(formData.get("id"));
  const direction = formData.get("direction");
  if (id === null || (direction !== "left" && direction !== "right")) return;
  moveCard(getDb(), id, direction);
  revalidatePath("/");
}
