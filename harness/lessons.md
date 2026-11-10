# 教訓（プロジェクトの記憶）

過去のセッションで学んだ禁止事項・必須事項・注意点です。`CLAUDE.md` がこのファイルを取り込むので、毎セッション読み込まれます。**ここにある教訓にはすべて従ってください。** 依頼と教訓が矛盾する場合は、作業する前にそのことを伝えてください。

このファイルの管理方法（詳細は `/learn`）:

- ユーザーに指摘されたとき、フックに覚えておくべき理由でブロックされたとき、分かりにくい落とし穴で時間を失ったときに追加する。1エントリに1つの教訓を、命令形で具体的に書く。
- 編集は Edit ツールだけで行う。ユーザーの承認なしに教訓を削除しない。不要になったら `status: retired (<理由>)` にして理由を書く。
- 200 行以内に保つ。特定のファイルに結びついた安定した教訓は `.claude/rules/*.md` に昇格させ、`status: promoted -> <ルールファイル>` にする。

エントリの形式（キーは英語のまま、値は日本語）:

```
## L<NNN>: <命令形のルール>
- type: prohibition | requirement | gotcha
- why: <何が起きたか / なぜ重要か>
- source: <user correction | hook block | issue #N | discovered> (<YYYY-MM-DD>)
- status: active | retired (<理由>) | promoted -> <path>
```

---

## L001: E2E とブラウザ確認では dev サーバに http://localhost でアクセスする（127.0.0.1 は使わない）
- type: gotcha
- why: Next.js 16 は localhost 以外のオリジンからの開発用リソース（/_next/*）をブロックする。ページがハイドレーションされず、クリックが黙って何も起こさなくなる。
- source: discovered (2026-11-04)
- status: active

## L002: Playwright の globalSetup で E2E 用 DB を消さない
- type: prohibition
- why: Playwright は globalSetup より先に webServer を起動する。起動中のサーバの下で DB を消すと書き込みがすべて失敗する。リセットは webServer のコマンド内（scripts/reset-e2e-db.mjs）で行う。
- source: discovered (2026-11-04)
- status: active

## L003: E2E では操作の前にハイドレーションを待つ（gotoBoard / html[data-hydrated="true"]）
- type: requirement
- why: ハイドレーション前にクリックすると、クライアントのハンドラが動かないか、フォームが二重送信される。
- source: discovered (2026-11-04)
- status: active

## L004: AGENTS.md は next dev が書き出したままコミットし、削除や編集をしない
- type: prohibition
- why: next dev が実行のたびに再生成するので、消しても差分が残るだけ。CLAUDE.md が取り込んでいる。
- source: discovered (2026-11-04)
- status: active

## L005: `biome migrate` の後は、lint ルールが有効なままか確認する
- type: gotcha
- why: `"recommended": true` を移行すると `"preset": "none"` になり、lint ルールがすべて黙って無効になった。
- source: discovered (2026-11-04)
- status: active

## L006: パッケージ操作はすべて pnpm で行う（npm・yarn は使わない）
- type: requirement
- why: プロジェクトは pnpm に固定されている（packageManager、pnpm-lock.yaml）。他のクライアントは競合するロックファイルを作る。
- source: user correction (2026-11-04)
- status: active

## L007: YAML frontmatter を持つ Markdown に Biome（や他のフォーマッタ）をかけない
- type: prohibition
- why: Biome の Markdown フォーマッタが `---` の後に空行を入れ、`paths:` をリストに変えたため、skills・agents・rules がすべて黙って無効になった。biome.json で `*.md` を除外し、`pnpm harness:check` で frontmatter を検証している。
- source: discovered (2026-11-07)
- status: active

## L008: 環境変数・シークレット・個人情報をコードに直書きしない
- type: prohibition
- why: シークレットがコードに混入するとリポジトリ履歴に残り続ける。lefthook の pre-commit フック（scripts/check-secrets.sh）が common パターンを検出してブロックする。
- source: user correction (2026-11-07)
- status: active

## L009: コミットメッセージは `<prefix>/<説明>` 形式にする（プレフィックスは feat/chore/fix/refactor のみ）
- type: requirement
- why: コミット履歴の一貫性を保つため。lefthook の commit-msg フック（scripts/check-commit-msg.sh）が形式を検証してブロックする。
- source: user correction (2026-11-07)
- status: active

## L010: ファイル名は lowerCamelCase にする（コンポーネントは PascalCase のまま）
- type: requirement
- why: ファイル名の命名規則を統一する。ケバブケース（例: board-repository.ts）は使わない。コンポーネントのディレクトリ・ファイル名（CardItem/CardItem.tsx）は PascalCase のまま。
- source: user correction (2026-11-07)
- status: active

## L011: コンポーネントの単体テストは `<Name>/__test__/<name>.test.ts` に置く
- type: requirement
- why: テストをコンポーネントと同じディレクトリに置くことで関連性を明示する。vitest.config.ts が `src/components/**/__test__/**/*.test.ts` を自動検出する。
- source: user correction (2026-11-07)
- status: active

## L012: JSDoc に @param・@returns・@throws は原則付けない
- type: requirement
- why: 型情報は TypeScript の型定義から読み取れる。タグを省略して「何をするか」を1文書くだけにする。ユーザーから明示的に指示された場合のみ付ける。
- source: user correction (2026-11-07)
- status: active

## L013: デプロイ・特権操作のガードレールは settings.json の deny と guard-bash.sh の二段構えにする
- type: requirement
- why: settings.json の deny は先頭マッチの glob のみで、「任意ツール + deploy サブコマンド」のようなプラットフォーム非依存のパターンを捕捉できない。guard-bash.sh の正規表現でこの隙間を埋める。sudo・kubectl・terraform 等の先頭固定パターンは settings.json に、deploy サブコマンド検出は guard-bash.sh に分けて書く。CLAUDE.md の絶対ルールにも文書化する。
- source: user correction (2026-11-07)
- status: active

## L014: Docker でソースを `.:/app` にバインドマウントするときは、pnpm のストアを `npm_config_store_dir=/app/node_modules/.pnpm-store` でボリューム内に置く
- type: gotcha
- why: node_modules を別ボリュームにすると、pnpm はストアを既定でバインドマウント先の `/app/.pnpm-store`（ホストのリポジトリ直下）に作る。Biome がそれを lint して `pnpm verify` が失敗した。profile 付きサービス（e2e）のボリュームは `docker compose --profile e2e down -v` でないと消えず、ストアの場所を変えた後に古いボリュームが残ると pnpm が ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY で止まる。
- source: issue #6 (2026-11-08)
- status: active

## L015: アプリ・検証・E2E はホストの OS や Node のバージョンによらず常に Docker で実行する（`bash harness/init.sh`・`bash harness/run.sh verify|e2e|test-hooks|exec`）
- type: requirement
- why: 実行環境をコンテナにそろえるため。ホストで `pnpm verify`・`pnpm test:e2e`・`pnpm dev` を直接呼ばない。ホストの Node のバージョンで host / docker を自動判定する方式は採らない。
- source: user correction (2026-11-08)
- status: retired (#11 でハーネスをホスト実行に戻し、Node は .node-version と engine-strict でそろえる方針に変えたため。ユーザー承認済み 2026-11-10)

## L016: フックで「ブロックはしないが知らせたい」ときは stderr ではなく stdout に JSON（PostToolUse は `hookSpecificOutput.additionalContext`、Stop は `systemMessage`）を出す
- type: gotcha
- why: Claude Code は exit 0 のフックの stderr を Claude にもユーザーにも見せないので、コンテナ停止中に検査をスキップした警告が黙って消えていた（#7 で evaluator が指摘。その仕組みは #11 で削除したが、フックで通知するときの注意として残す）。
- source: issue #7 (2026-11-08)
- status: active

## L017: :3000 の dev サーバと Playwright の webServer を同時に動かすときは distDir を分ける（`NEXT_DIST_DIR=.next-e2e`）
- type: gotcha
- why: Next 16 は同じ distDir で `next dev` を2つ起動させず、`init.sh` の起動中に `pnpm test:e2e` を実行すると webServer が「Another next dev server is already running」で失敗した。next.config.ts の distDir を環境変数で切り替え、Next が tsconfig.json に追記する `.next-e2e/**` の include もコミットしておく。
- source: issue #11 (2026-11-10)
- status: active

## L018: `nohup pnpm exec next dev &` で起動したサーバは、PID ではなくプロセスグループごと止める（`set -m` で起動し `kill -- -PGID`）
- type: gotcha
- why: 先頭の pnpm の PID に SIGTERM を送っても、子の next / next-server が残って :3000 が応答し続け、`init.sh --stop` が「stopped」と嘘をついていた。止めたあとは :3000 が応答しないことも確かめる。
- source: issue #11 (2026-11-10)
- status: active
