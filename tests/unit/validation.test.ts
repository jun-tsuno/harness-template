import { describe, expect, it } from "vitest";
import {
  CARD_DESCRIPTION_MAX,
  CARD_TITLE_MAX,
  COLUMN_TITLE_MAX,
  parseCardInput,
  parseColumnTitle,
  parseId,
  parseOptionalId,
} from "@/lib/validation";

describe("parseCardInput", () => {
  it("タイトルと説明の前後の空白を取り除く", () => {
    expect(parseCardInput("  Task  ", "  memo ")).toEqual({
      ok: true,
      value: { title: "Task", description: "memo" },
    });
  });

  it("空または空白だけのタイトルを拒否する", () => {
    expect(parseCardInput("   ", "")).toMatchObject({ ok: false });
    expect(parseCardInput(null, "")).toMatchObject({ ok: false });
  });

  it("文字数の上限ちょうどは受け付け、超えると拒否する", () => {
    expect(parseCardInput("a".repeat(CARD_TITLE_MAX), "").ok).toBe(true);
    expect(parseCardInput("a".repeat(CARD_TITLE_MAX + 1), "").ok).toBe(false);
    expect(parseCardInput("t", "a".repeat(CARD_DESCRIPTION_MAX + 1)).ok).toBe(false);
  });

  it("説明がなければ空文字として扱う", () => {
    expect(parseCardInput("t", null)).toEqual({ ok: true, value: { title: "t", description: "" } });
  });
});

describe("parseId", () => {
  it("正の整数だけを受け付ける", () => {
    expect(parseId("3")).toBe(3);
    expect(parseId(5)).toBe(5);
    expect(parseId("0")).toBeNull();
    expect(parseId("-1")).toBeNull();
    expect(parseId("1.5")).toBeNull();
    expect(parseId("abc")).toBeNull();
    expect(parseId(null)).toBeNull();
  });
});

describe("parseColumnTitle", () => {
  it("前後の空白を取り除いたタイトルを返す", () => {
    expect(parseColumnTitle("  Review ")).toEqual({ ok: true, value: "Review" });
  });

  it("空・空白だけ・文字列以外のタイトルを拒否する", () => {
    expect(parseColumnTitle("   ")).toEqual({ ok: false, error: "列のタイトルを入力してください" });
    expect(parseColumnTitle(null)).toMatchObject({ ok: false });
  });

  it("文字数の上限ちょうどは受け付け、超えると拒否する", () => {
    expect(parseColumnTitle("a".repeat(COLUMN_TITLE_MAX)).ok).toBe(true);
    expect(parseColumnTitle("a".repeat(COLUMN_TITLE_MAX + 1)).ok).toBe(false);
  });
});

describe("parseOptionalId", () => {
  it("空文字や未指定は null を返す", () => {
    expect(parseOptionalId("")).toBeNull();
    expect(parseOptionalId(null)).toBeNull();
  });

  it("正の整数は数値を、不正な値は undefined を返す", () => {
    expect(parseOptionalId("3")).toBe(3);
    expect(parseOptionalId("abc")).toBeUndefined();
    expect(parseOptionalId("-1")).toBeUndefined();
  });
});
