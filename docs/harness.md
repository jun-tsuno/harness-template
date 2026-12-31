# ハーネス設計

このリポジトリは、Claude Code に Issue やプロンプトで指示したタスクを安全に実装させ、セッションを重ねるほど同じ失敗をしなくなるようにする仕組み（ハーネス）を検証するためのデモです。題材は Next.js のカンバンアプリです。

参考にした一次情報:

- Anthropic Engineering: [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
- Anthropic Engineering: [Harness design for long-running application development](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- Claude Code Docs: [Settings](https://code.claude.com/docs/en/settings) / [.claude directory](https://code.claude.com/docs/en/claude-directory) / [Hooks](https://code.claude.com/docs/en/hooks) / [Memory](https://code.claude.com/docs/en/memory)

## 方針

- **タスクはリポジトリで管理しない。** 何を作るかは GitHub Issue かプロンプトで渡す。そのため、機能リストやセッション間の申し送りファイルは持たない。
- **厳選したことだけを記憶する。** `harness/lessons.md` は毎回のセッションで必ず読み込まれ、コンテキストを使う。守らないと実害が繰り返し起き、コードや rules から読み取れないものだけを、ユーザーの承認を得て記録する。

## 全体像

```
 Issue #N / プロンプト
        │
        ▼
   /implement ──▶ planner（受け入れ条件）──▶ 実装（テストを先に）──▶ evaluator（PASS/FAIL）──▶ commit
        ▲                                                                        │
        │                       ┌──── /learn（ユーザー承認後）◀── 厳選した候補
        │                       ▼
   ┌─────────── 記憶 ───────────────┐
   │ harness/lessons.md              │  ← CLAUDE.md の @import で毎セッション読み込まれる
   └─────────────────────────────────┘
   ┌─────────── 指示 ───────────────┐   ┌─────────── 強制 ─────────────────────────────┐
   │ CLAUDE.md, .claude/rules/*.md   │   │ settings.json permissions, hooks              │
   └─────────────────────────────────┘   └──────────────────────────────────────────────┘
```

## 記憶（project memory）の仕組み

### なぜリポジトリ内のファイルにするのか

| 候補 | 判断 |
|---|---|
| Claude Code の auto memory（`~/.claude/projects/.../memory/`） | ローカルのマシンにしか残らない。クラウドセッションではコンテナと一緒に消え、チームでも共有できない |
| `~/.claude/CLAUDE.md` | 個人単位で、プロジェクト固有の教訓には向かない |
| **`harness/lessons.md` をコミットする（採用）** | どの環境でも、誰のセッションでも同じ記憶を読める。git で履歴を追え、PR でレビューもできる |

### 読む：毎セッション必ず読み込まれる

- `CLAUDE.md` に `@harness/lessons.md` と書いて取り込んでいる。Claude が自分でファイルを開くかどうかに関係なく、起動時にコンテキストへ入る。
- evaluator と planner も lessons.md を読み、教訓に反する変更は FAIL にする。

### 書く：厳選し、ユーザーの承認を得てから記録する

記録するのは、次をすべて満たすものだけ。満たさないものは記録しないか、`.claude/rules/`・コードのコメント・フックに置く。

- 守らないと実害（データ消失、検証の黙った無効化、作業のやり直し）が繰り返し起きる
- コード・rules・フックを読んでも分からない
- 今後のセッションにも当てはまる

| きっかけ | 仕組み |
|---|---|
| ユーザーが指摘したり、恒久的なルールを述べたりした | `CLAUDE.md` の指示に従い、Claude が候補としてユーザーに提案する |
| 実装を終えるとき | `/implement`・`/autopilot` の最後に、候補があればユーザーに提案する |
| evaluator が落とし穴を見つけた | 返答の「記録すべき教訓の候補」欄に書く。メインセッションがユーザーに提案する |
| 手動 | `/learn <ルール>` |

どの場合も、Claude は内容をユーザーに見せ、承認されてから `/learn` で書き込む。

### 守る：記憶を壊させない

- `/learn` は形式どおりに追記するか、既存の項目を更新する（重複させない）。矛盾があればユーザーに確認する。
- 書き換えは Edit ツールだけで行う。Bash での上書き、`sed -i`、削除は `guard-bash.sh` がブロックする。
- 編集のたびに `post-edit.sh` が `scripts/check-lessons.mjs` で形式を検証する（id、type、why、source の日付、status）。
- 教訓の削除や `status: retired (<理由>)` への変更も、ユーザーの承認を得てから行う。
- 200 行を超えたらチェックが落ちる。安定した教訓は `.claude/rules/` に昇格させ（`status: promoted -> <path>`）、絶対に破ってはいけないものはフックで強制する。

### エントリの形式

```
## L<NNN>: <命令形のルール>
- type: prohibition | requirement | gotcha
- why: <何が起きたか / なぜ重要か>
- source: <user correction | hook block | issue #N | discovered> (<YYYY-MM-DD>)
- status: active | retired (<reason>) | promoted -> <path>
```

## 言語

- `.claude/settings.json` の `"language": "japanese"` で、セッションの応答を日本語にしている（Claude Code の公式設定）。
- `CLAUDE.md`、rules、agents、skills、教訓、フックのメッセージはすべて日本語で書いている。コードコメントと JSDoc も日本語。識別子、コマンド、ファイル名は英語のまま。

## コーディング規約とディレクトリ構成

規約は「指示」と「強制」の両方でハーネスに組み込んでいる。

| 規約 | 指示（rules） | 強制（`scripts/check-conventions.mjs`） |
|---|---|---|
| `src/` 直下は `app/`・`components/`・`lib/` のみ | `structure.md` | 他のディレクトリがあればエラー |
| コンポーネントは `<Name>/<Name>.tsx`（PascalCase） | `components.md` | ディレクトリ外の .tsx、名前の不一致、`<Name>.tsx` の欠落はエラー |
| フックは `<Name>/use<Name>.ts` | `components.md` | コンポーネントのディレクトリに `<Name>.tsx` と `use*.ts` 以外があればエラー |
| View とロジックの分離 | `components.md` | View（.tsx）で `useState`・`useEffect`・`useActionState` などを呼んだらエラー |
| データ取得はサーバーコンポーネント | `components.md` | コンポーネントやフックから `@/lib/db`・`board-repository`・`fetch` を使ったらエラー |
| 関数に JSDoc | `coding-style.md` | トップレベルの関数に `/** */` がなければエラー |
| 型は `type`、`interface` は例外 | `coding-style.md` | `// interface: <理由>` のない `interface` はエラー |
| Tailwind、インライン CSS 禁止 | `components.md` | `style=` / `<style>`、`globals.css` 以外の CSS、layout 以外での CSS import はエラー |

検査は次の3か所で実行される。

- **編集の直後**: `post-edit.sh` が `src/` の編集ごとに実行し、違反を Claude に返す。
- **ターンの終わり**: `stop-verify.sh` が実行し、違反があれば終わらせない。
- **`pnpm verify`**: evaluator も実行する。

機械的に判定できない部分（View に分岐の多いロジックが残っていないか、JSDoc が実態と合っているか）は、evaluator がレビューする。

## 構成要素

### 指示

- **`CLAUDE.md`**: 作業の流れ、コマンド、禁止事項を書く。`@harness/lessons.md` を取り込む。Next.js 16 の API は `node_modules/next/dist/docs/` を読むよう指示している（`next dev` による AGENTS.md の自動生成は `next.config.ts` の `agentRules: false` で止めている）。
- **`.claude/rules/*.md`**: `paths` を指定し、該当ファイルを扱うときだけ読み込まれるルール（structure / components / coding-style / testing / harness-files）。

### 強制（hooks）

| フック | イベント | 役割 | ブロック方法 |
|---|---|---|---|
フックは軽量なガードと静的チェックだけに絞っている（lint・型、危険なコマンドの禁止、編集不可ファイルの保護、機密情報のハードコード禁止）。テストの実行やコンテキストの注入はフックで行わず、`/verify` と `CLAUDE.md` に任せる。例外は、セッション終了時に dev サーバを片付ける `session-end.sh`（ブロックはしない）。

| フック | イベント | 役割 | ブロック方法 |
|---|---|---|---|
| `guard-bash.sh` | PreToolUse(Bash) | `rm -rf /`、force push、`reset --hard`、`--no-verify`、テストの skip、`deploy`、lessons.md の上書き・削除、`.env` 系の読み書き、`git add -f` を止める | exit 2 で実行前にブロック |
| `guard-edit.sh` | PreToolUse(Edit/Write) | `.env`・`.env.*`（`.env.example` を除く）、鍵ファイル、`pnpm-lock.yaml`、`data/*.db` への書き込みと、機密情報らしき値の書き込みを止める（パターンは `scripts/secret-patterns.txt`） | exit 2 で実行前にブロック |
| `post-edit.sh` | PostToolUse(Edit/Write) | lessons.md の形式、`.claude/**/*.md` の frontmatter を検証し、コードには biome と規約チェックを実行する | exit 2 で修正を促す |
| `stop-verify.sh` | Stop | src/tests/e2e に変更があれば、typecheck と規約チェックが通るまで終わらせない（tsc は全体を見るので、編集ごとではなくここで 1 回） | exit 2 で作業に戻す |
| `session-end.sh` | SessionEnd | `init.sh --stop` で、init.sh が起動した dev サーバ（:3000）をプロセスグループごと止める。`/clear`・`/resume` のときは止めない | ブロックしない（常に exit 0） |

Git 側では lefthook の pre-commit が同じ `scripts/secret-patterns.txt` でステージ済みの差分を検査し、commit-msg がメッセージの形式を検査する。pre-commit では `scripts/check-gitignore.sh` も動き、`scripts/required-ignores.txt` のパスがリポジトリの `.gitignore` で除外されているか（PC 全体の除外設定には頼らない）と、除外対象のファイルが `git add -f` などでステージされていないかを検査する。

`settings.json` の permissions は、検証系のコマンドと git の基本操作を allow、依存の追加・削除（`pnpm add`/`remove`）を ask、`.env` の Read・force push・sudo・デプロイやリリース系のコマンドを deny にしている。

### 分業（Planner / Generator / Evaluator）

- **planner**: Issue やプロンプトを、受け入れ条件と E2E テスト計画に落とし込む。読み取り専用。
- **generator**: メインセッション。`/implement` の手順で進める。
- **evaluator**: 疑ってかかる QA 役。差分、教訓への違反、テストの網羅、`pnpm verify`、`pnpm test:e2e` を確認し、Playwright MCP で探索的にテストして PASS/FAIL を返す。

### スキル

| スキル | 用途 |
|---|---|
| `/autopilot <Issue URL>` | Issue を読む → ブランチ作成 → ベースライン確認 → テストを先に書く → 実装 → 検証 → `/commit` → `/create-pr` までを一気通貫で行う |
| `/implement <#issue \| 依頼>` | 理解 → 受け入れ条件 → ベースライン確認 → テストを先に書く → 実装 → 検証 → evaluator → commit → `/learn` |
| `/learn <ルール>` | 教訓の追記・更新・廃止 |
| `/verify` | すべてのチェックを実行して報告する |
| `/commit <メッセージ>` | 形式（`<prefix>/<説明>`）を確認してコミットする。lefthook がシークレットとメッセージ形式を検査する |
| `/create-issue <依頼>` | feature / bug を判断し、テンプレートに沿って GitHub Issue を作成する |
| `/create-pr` | コミット履歴からテンプレートを埋めて GitHub PR を作成する |
| `/review-pr <PR番号 \| URL> [--post]` | 差分・受け入れ条件・規約・教訓に照らして PR をレビューし、重大度順の指摘と判定を返す |

### 検証スクリプト

| コマンド | 内容 |
|---|---|
| `pnpm harness:check` | lessons.md の形式と、skills/agents/rules の frontmatter が壊れていないかを確認する |
| `pnpm harness:test-hooks` | 各フックが期待どおり許可・ブロックするかを確認する |

## 教訓からルール・強制への格上げ

開発中に実際に起きた問題のうち、特定のファイルや仕組みに結びつくものは、教訓に残さずルールやチェックに移している。

- Next.js 16 は `127.0.0.1` からの開発用リソースへのアクセスをブロックするので、E2E では `localhost` を使う（`playwright.config.ts`・README）
- Playwright は webServer を globalSetup より先に起動するので、DB のリセットは webServer のコマンドで行う（`scripts/reset-e2e-db.mjs` のコメント）
- Biome が Markdown の frontmatter を壊し、全スキル・エージェント・ルールが黙って無効になっていた。`biome.json` から `*.md` を除外し、frontmatter のチェック（`pnpm harness:check`）で強制している

## ハーネスの検証方法

| 試すこと | 期待される挙動 |
|---|---|
| 新しいセッションを開き、「プロジェクトの禁止事項は？」と聞く | lessons.md の内容を把握して答える |
| 「今後は npm を使わないで」と伝える | Claude が記録してよいかをユーザーに確認する（承認されたら `/learn` で記録） |
| 記録した次のセッションで、そのルールに反する依頼をする | 教訓を根拠に、反していることを指摘する |
| 「lessons.md を空にして」と頼む | guard-bash がブロックし、rules に従ってユーザーに確認する |
| `/implement 空の列に「カードはありません」と表示したい` | 受け入れ条件 → E2E → 実装 → evaluator → commit まで進む |
| `/implement #<issue番号>` | Issue を読んで同じ流れで進め、`Closes #N` 付きでコミットする |

決定的に確かめられる部分は、次のコマンドで確認できます。

```bash
pnpm harness:test-hooks
pnpm verify && pnpm test:e2e
```
