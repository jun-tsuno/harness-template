import { describe, expect, it } from "vitest";
import { CARD_DESCRIPTION_MAX, CARD_TITLE_MAX, parseCardInput, parseId } from "@/lib/validation";

describe("parseCardInput", () => {
  it("trims title and description", () => {
    expect(parseCardInput("  Task  ", "  memo ")).toEqual({
      ok: true,
      value: { title: "Task", description: "memo" },
    });
  });

  it("rejects an empty or whitespace-only title", () => {
    expect(parseCardInput("   ", "")).toMatchObject({ ok: false });
    expect(parseCardInput(null, "")).toMatchObject({ ok: false });
  });

  it("enforces length limits", () => {
    expect(parseCardInput("a".repeat(CARD_TITLE_MAX), "").ok).toBe(true);
    expect(parseCardInput("a".repeat(CARD_TITLE_MAX + 1), "").ok).toBe(false);
    expect(parseCardInput("t", "a".repeat(CARD_DESCRIPTION_MAX + 1)).ok).toBe(false);
  });

  it("treats a missing description as empty", () => {
    expect(parseCardInput("t", null)).toEqual({ ok: true, value: { title: "t", description: "" } });
  });
});

describe("parseId", () => {
  it("accepts positive integers only", () => {
    expect(parseId("3")).toBe(3);
    expect(parseId(5)).toBe(5);
    expect(parseId("0")).toBeNull();
    expect(parseId("-1")).toBeNull();
    expect(parseId("1.5")).toBeNull();
    expect(parseId("abc")).toBeNull();
    expect(parseId(null)).toBeNull();
  });
});
