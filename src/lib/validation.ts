export const CARD_TITLE_MAX = 100;
export const CARD_DESCRIPTION_MAX = 1000;

export type CardInput = { title: string; description: string };

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

export function parseCardInput(
  rawTitle: unknown,
  rawDescription: unknown,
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
  return { ok: true, value: { title, description } };
}

export function parseId(raw: unknown): number | null {
  const n = typeof raw === "string" ? Number(raw) : typeof raw === "number" ? raw : Number.NaN;
  return Number.isInteger(n) && n > 0 ? n : null;
}
