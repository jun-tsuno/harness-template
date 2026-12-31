import { describe, expect, it } from "vitest";
import { beforeIdForDrop, reorderIds } from "@/lib/cardOrder";

describe("reorderIds", () => {
  it("指定したカードの直前に移動する", () => {
    expect(reorderIds([1, 2, 3], 3, 1)).toEqual([3, 1, 2]);
    expect(reorderIds([1, 2, 3], 1, 3)).toEqual([2, 1, 3]);
  });

  it("移動先が null なら末尾に移動する", () => {
    expect(reorderIds([1, 2, 3], 1, null)).toEqual([2, 3, 1]);
  });

  it("並びにないカードや自分自身の前への移動では並びを変えない", () => {
    expect(reorderIds([1, 2, 3], 9, 1)).toEqual([1, 2, 3]);
    expect(reorderIds([1, 2, 3], 2, 2)).toEqual([1, 2, 3]);
  });
});

describe("beforeIdForDrop", () => {
  it("挿入位置にあるカードの ID を返す", () => {
    expect(beforeIdForDrop([1, 2, 3], 3, 0)).toBe(1);
    expect(beforeIdForDrop([1, 2, 3], 1, 3)).toBeNull();
    expect(beforeIdForDrop([1, 2, 3], 1, 2)).toBe(3);
  });

  it("元の位置の前後にドロップした場合は undefined を返す", () => {
    expect(beforeIdForDrop([1, 2, 3], 2, 1)).toBeUndefined();
    expect(beforeIdForDrop([1, 2, 3], 2, 2)).toBeUndefined();
  });

  it("並びにないカードは undefined を返す", () => {
    expect(beforeIdForDrop([1, 2, 3], 9, 0)).toBeUndefined();
  });
});
