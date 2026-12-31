// CI が失敗することを確かめるための検証用テスト（#27）。マージしない。
import { describe, expect, it } from "vitest";

describe("CI の失敗確認", () => {
  it("必ず失敗する", () => {
    expect(1 + 1).toBe(3);
  });
});
