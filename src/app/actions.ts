"use server";

import { revalidatePath } from "next/cache";
import {
  createCard,
  createColumn,
  deleteCard,
  deleteColumn,
  moveCard,
  renameColumn,
  reorderCard,
  updateCard,
} from "@/lib/boardRepository";
import { getDb } from "@/lib/db";
import { parseCardInput, parseColumnTitle, parseId, parseOptionalId } from "@/lib/validation";

/** フォーム送信の結果。`error` が `null` なら成功。 */
export type FormState = { error: string | null };

/**
 * カードを作成する Server Action。
 * @param _prev 直前の状態（useActionState 用、未使用）
 * @param formData `columnId`, `title`, `description`, `priority`
 * @returns 成功なら `{ error: null }`、失敗ならユーザー向けメッセージ
 */
export async function createCardAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const columnId = parseId(formData.get("columnId"));
  if (columnId === null) return { error: "列が不正です" };

  const parsed = parseCardInput(
    formData.get("title"),
    formData.get("description"),
    formData.get("priority"),
  );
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
 * カードのタイトル・説明・優先度を更新する Server Action。
 * @param _prev 直前の状態（useActionState 用、未使用）
 * @param formData `id`, `title`, `description`, `priority`
 * @returns 成功なら `{ error: null }`、失敗ならユーザー向けメッセージ
 */
export async function updateCardAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = parseId(formData.get("id"));
  if (id === null) return { error: "カードが不正です" };

  const parsed = parseCardInput(
    formData.get("title"),
    formData.get("description"),
    formData.get("priority"),
  );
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

/**
 * カードを同じ列内で並べ替える Server Action。失敗しても例外を投げず、ユーザー向けメッセージを返す。
 */
export async function reorderCardAction(formData: FormData): Promise<FormState> {
  const id = parseId(formData.get("id"));
  const beforeCardId = parseOptionalId(formData.get("beforeCardId"));
  if (id === null || beforeCardId === undefined) return { error: "並べ替えの指定が不正です" };

  try {
    if (!reorderCard(getDb(), id, beforeCardId)) return { error: "カードが見つかりません" };
  } catch (error) {
    console.error("reorderCardAction failed", error);
    return { error: "カードを並べ替えられませんでした" };
  }
  revalidatePath("/");
  return { error: null };
}

/**
 * ボードの右端に列を追加する Server Action。
 */
export async function createColumnAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseColumnTitle(formData.get("title"));
  if (!parsed.ok) return { error: parsed.error };

  try {
    createColumn(getDb(), parsed.value);
  } catch (error) {
    console.error("createColumnAction failed", error);
    return { error: "列を追加できませんでした" };
  }
  revalidatePath("/");
  return { error: null };
}

/**
 * 列のタイトルを変更する Server Action。
 */
export async function renameColumnAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = parseId(formData.get("id"));
  if (id === null) return { error: "列が不正です" };

  const parsed = parseColumnTitle(formData.get("title"));
  if (!parsed.ok) return { error: parsed.error };

  if (!renameColumn(getDb(), id, parsed.value)) return { error: "列が見つかりません" };
  revalidatePath("/");
  return { error: null };
}

/**
 * 列とその中のカードを削除する Server Action。不正な ID は無視する。
 */
export async function deleteColumnAction(formData: FormData): Promise<void> {
  const id = parseId(formData.get("id"));
  if (id === null) return;
  deleteColumn(getDb(), id);
  revalidatePath("/");
}
