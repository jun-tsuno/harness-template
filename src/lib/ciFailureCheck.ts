// CI が失敗することを確かめるための検証用ファイル（#27）。マージしない。

/** 型エラーを含む関数。 */
export function typeError(): number {
  const value: number = "文字列";
  return value;
}

/** リント違反（== と var）を含む関数。 */
export function lintViolation(input: number): boolean {
  var result = input == 1;
  return result;
}
