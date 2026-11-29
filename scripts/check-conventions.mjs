#!/usr/bin/env node
// src/ 配下のコーディング規約とディレクトリ構成、テスト名を検査する（.claude/rules/components.md, structure.md, testing.md）。
//   node scripts/check-conventions.mjs
// 終了コード 0 = 問題なし, 1 = 違反あり（stderr に file:line で出力）
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const SRC = "src";
const SRC_TOP_LEVEL = new Set(["app", "components", "lib"]);
const PASCAL_CASE = /^[A-Z][A-Za-z0-9]*$/;
const HOOK_FILE = /^use[A-Z][A-Za-z0-9]*\.ts$/;
const REACT_HOOK_CALL =
  /\buse(State|Effect|LayoutEffect|InsertionEffect|ActionState|Reducer|Ref|Transition|Memo|Callback|Optimistic|Context|SyncExternalStore|DeferredValue|ImperativeHandle|FormStatus)\s*[(<]/;
const DATA_ACCESS_IMPORT = /from\s+["'](@\/lib\/db|@\/lib\/board-repository|node:sqlite)["']/;
const TOP_LEVEL_FUNCTION =
  /^(export\s+)?(default\s+)?(async\s+)?function\b|^(export\s+)?const\s+\w+\s*=\s*(async\s+)?(\([^)]*\)|\w+)\s*(:\s*[^=]+)?=>/;

const errors = [];
const report = (file, line, message) => errors.push(`${file}${line ? `:${line}` : ""}: ${message}`);

/**
 * ディレクトリ配下のファイルを再帰的に列挙する。
 * @param {string} dir 起点ディレクトリ
 * @returns {string[]} ファイルパス
 */
function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

/**
 * 指定行の直前が JSDoc（`/** ... *\/`）で終わっているかを返す。
 * @param {string[]} lines ファイルの行
 * @param {number} index 対象行のインデックス
 * @returns {boolean} JSDoc があれば true
 */
function hasJsDocAbove(lines, index) {
  let i = index - 1;
  while (i >= 0 && lines[i].trim() === "") i -= 1;
  if (i < 0 || !lines[i].trim().endsWith("*/")) return false;
  while (i >= 0 && !lines[i].includes("/*")) i -= 1;
  return i >= 0 && lines[i].trim().startsWith("/**");
}

// 1. ディレクトリ構成
if (!existsSync(SRC)) {
  report(SRC, 0, "src/ がありません");
} else {
  for (const name of readdirSync(SRC)) {
    if (name.startsWith(".")) continue;
    if (!SRC_TOP_LEVEL.has(name)) {
      report(join(SRC, name), 0, `src/ 直下に置けるのは ${[...SRC_TOP_LEVEL].join(", ")} だけです`);
    }
  }
}

// 2. コンポーネントの配置: src/components/<PascalCase>/<PascalCase>.tsx (+ use*.ts)
const componentsDir = join(SRC, "components");
if (existsSync(componentsDir)) {
  for (const name of readdirSync(componentsDir)) {
    const path = join(componentsDir, name);
    if (!statSync(path).isDirectory()) {
      report(
        path,
        0,
        "コンポーネントは <Name>/<Name>.tsx のようにディレクトリを切って配置してください",
      );
      continue;
    }
    if (!PASCAL_CASE.test(name))
      report(path, 0, "コンポーネントのディレクトリ名は PascalCase にしてください");
    if (!existsSync(join(path, `${name}.tsx`))) report(path, 0, `${name}/${name}.tsx がありません`);
    for (const file of readdirSync(path)) {
      if (file.startsWith(".")) continue;
      if (file === "__test__") continue;
      if (file !== `${name}.tsx` && !HOOK_FILE.test(file)) {
        report(
          join(path, file),
          0,
          `置けるのは ${name}.tsx と use<Name>.ts（フック）、__test__/ ディレクトリだけです`,
        );
      }
    }
  }
}

// 3. ファイル単位の規約
const files = existsSync(SRC) ? walk(SRC).filter((f) => /\.(ts|tsx|css)$/.test(f)) : [];
for (const file of files) {
  const rel = relative(".", file);

  if (file.endsWith(".css")) {
    if (rel !== "src/app/globals.css") {
      report(
        rel,
        0,
        "CSS ファイルは src/app/globals.css だけです。スタイルは Tailwind のクラスで書いてください",
      );
    }
    continue;
  }

  const lines = readFileSync(file, "utf8").split("\n");
  const inComponents = rel.startsWith("src/components/");
  const isView = inComponents && rel.endsWith(".tsx");

  lines.forEach((line, index) => {
    const no = index + 1;
    if (/\bstyle=\{/.test(line) || /<style[\s>]/.test(line)) {
      report(
        rel,
        no,
        "インラインの CSS（style 属性 / <style>）は使えません。Tailwind のクラスを使ってください",
      );
    }
    if (/^\s*import\s+["'][^"']+\.css["']/.test(line) && rel !== "src/app/layout.tsx") {
      report(rel, no, "CSS の import は src/app/layout.tsx の globals.css だけです");
    }
    if (
      /^\s*(export\s+)?(declare\s+)?interface\s/.test(line) &&
      !/\/\/\s*interface:/.test(lines[index - 1] ?? "")
    ) {
      report(
        rel,
        no,
        "型は type で定義してください（interface が必要なら直前に `// interface: <理由>` を書く）",
      );
    }
    if (TOP_LEVEL_FUNCTION.test(line) && !hasJsDocAbove(lines, index)) {
      report(rel, no, "関数に JSDoc（/** ... */）を付けてください");
    }
    if (isView && REACT_HOOK_CALL.test(line)) {
      report(
        rel,
        no,
        "コンポーネント（View）で React のフックを直接使わないでください。同じディレクトリの use<Name>.ts に切り出します",
      );
    }
    if (inComponents && DATA_ACCESS_IMPORT.test(line)) {
      report(
        rel,
        no,
        "コンポーネントやフックから DB に直接アクセスしないでください。データ取得は src/app/ のサーバーコンポーネントで行います",
      );
    }
    if (inComponents && /\bfetch\s*\(/.test(line)) {
      report(
        rel,
        no,
        "データ取得（fetch）は src/app/ のサーバーコンポーネントで行い、props で渡してください",
      );
    }
  });
}

// 4. テスト名は日本語（.claude/rules/testing.md）。
//    describe（test.describe を含む）は関数名のことがあり、test.step はテスト名ではないので対象外。
//    名前を次の行に書く形と it.each(...)("...") は検出しない。
const JAPANESE = /[ぁ-ヿ一-鿿]/;
const TEST_NAME =
  /^\s*(?:test|it)(?:\.(?:skip|only|fixme|fail|slow|todo|concurrent))?\(\s*(["'`])(.*?)\1/;
const testFiles = ["e2e", "tests", SRC]
  .filter((dir) => existsSync(dir))
  .flatMap(walk)
  .filter((f) => /\.(spec|test)\.tsx?$/.test(f));
for (const file of testFiles) {
  readFileSync(file, "utf8")
    .split("\n")
    .forEach((line, index) => {
      const match = TEST_NAME.exec(line);
      if (match && !JAPANESE.test(match[2])) {
        report(relative(".", file), index + 1, "テスト名（test・it）は日本語で書いてください");
      }
    });
}

if (errors.length > 0) {
  console.error(`規約チェックで ${errors.length} 件の違反:`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}
console.log(`conventions OK: ${files.length} files, ${testFiles.length} test files`);
