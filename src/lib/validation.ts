import { CARD_PRIORITIES, type CardPriority, DEFAULT_CARD_PRIORITY } from "./types";

/** カードタイトルの最大文字数 */
export const CARD_TITLE_MAX = 100;
/** カード説明の最大文字数 */
export const CARD_DESCRIPTION_MAX = 1000;

/** 列タイトルの最大文字数 */
export const COLUMN_TITLE_MAX = 50;

/** 検証済みのカード入力 */
export type CardInput = { title: string; description: string; priority: CardPriority };

/** 検証結果。成功時は値、失敗時はユーザー向けメッセージを持つ。 */
export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

/**
 * フォーム入力をカード入力として検証する。前後の空白は除去し、優先度が未指定なら既定値にする。
 * @param rawTitle タイトル（FormData の値）
 * @param rawDescription 説明（FormData の値）
 * @param rawPriority 優先度（FormData の値）
 * @returns 検証結果
 */
export function parseCardInput(
  rawTitle: unknown,
  rawDescription: unknown,
  rawPriority: unknown = null,
): ValidationResult<CardInput> {
  const title = typeof rawTitle === "string" ? rawTitle.trim() : "";
  const description = typeof rawDescription === "string" ? rawDescription.trim() : "";

  if (title.length === 0) {
    return { ok: false, error: "タイトルを入力してください" };
  }
  if (title.length > CARD_TITLE_MAX) {
    return { ok: false, error: `タイトルは${CARD_TITLE_MAX}文字以内で入力してください` };
  }
  if (description.length > CARD_DESCRIPTION_MAX) {
    return { ok: false, error: `説明は${CARD_DESCRIPTION_MAX}文字以内で入力してください` };
  }
  const priority = parseCardPriority(rawPriority);
  if (priority === null) {
    return { ok: false, error: "優先度は高・中・低から選んでください" };
  }
  return { ok: true, value: { title, description, priority } };
}

/**
 * フォーム入力を優先度として取り出す。未指定・空文字は既定値、不正な値は `null` を返す。
 */
export function parseCardPriority(raw: unknown): CardPriority | null {
  if (raw === null || raw === undefined || raw === "") return DEFAULT_CARD_PRIORITY;
  return CARD_PRIORITIES.find((priority) => priority === raw) ?? null;
}

/**
 * 正の整数 ID を取り出す。
 * @param raw FormData の値または数値
 * @returns ID。不正なら `null`
 */
export function parseId(raw: unknown): number | null {
  const n = typeof raw === "string" ? Number(raw) : typeof raw === "number" ? raw : Number.NaN;
  return Number.isInteger(n) && n > 0 ? n : null;
}

/**
 * フォーム入力を列タイトルとして検証し、前後の空白を除いて返す。
 */
export function parseColumnTitle(raw: unknown): ValidationResult<string> {
  const title = typeof raw === "string" ? raw.trim() : "";
  if (title.length === 0) {
    return { ok: false, error: "列のタイトルを入力してください" };
  }
  if (title.length > COLUMN_TITLE_MAX) {
    return { ok: false, error: `列のタイトルは${COLUMN_TITLE_MAX}文字以内で入力してください` };
  }
  return { ok: true, value: title };
}

/**
 * 省略可能な ID を取り出す。空文字や未指定は `null`（指定なし）、不正な値は `undefined` を返す。
 */
export function parseOptionalId(raw: unknown): number | null | undefined {
  if (raw === null || raw === "") return null;
  return parseId(raw) ?? undefined;
}
