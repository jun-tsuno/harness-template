# ハーネス設計

このリポジトリは、Claude Code に Issue やプロンプトで指示したタスクを安全に実装させ、セッションを重ねるほど同じ失敗をしなくなるようにする仕組み（ハーネス）を検証するためのデモです。題材は Next.js のカンバンアプリです。

参考にした一次情報:

- Anthropic Engineering: [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
- Anthropic Engineering: [Harness design for long-running application development](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- Claude Code Docs: [Settings](https://code.claude.com/docs/en/settings) / [.claude directory](https://code.claude.com/docs/en/claude-directory) / [Hooks](https://code.claude.com/docs/en/hooks) / [Memory](https://code.claude.com/docs/en/memory)

## 方針

- **タスクはリポジトリで管理しない。** 何を作るかは GitHub Issue かプロンプトで渡す。そのため、機能リストやセッション間の申し送りファイルは持たない。
- **学んだことだけを記憶する。** ユーザーからの指摘、フックにブロックされた理由、ハマりどころを、禁止事項・必須事項・注意点として `harness/lessons.md` に蓄積し、毎回のセッションで必ず読み込む。

## 全体像

```
 Issue #N / プロンプト
        │
        ▼
   /implement ──▶ planner（受け入れ条件）──▶ 実装（テストを先に）──▶ evaluator（PASS/FAIL）──▶ commit
        ▲                                                                        │
        │                       ┌──────────── /learn ◀── 指摘・ブロック・ハマりどころ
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
- `session-start.sh` は、有効な教訓の件数を表示して「ハードルールとして扱う」よう念押しする。
- evaluator と planner も lessons.md を読み、教訓に反する変更は FAIL にする。

### 書く：学んだ瞬間に記録する

| きっかけ | 仕組み |
|---|---|
| ユーザーが指摘したり、恒久的なルールを述べたりした | `lesson-capture.sh`（UserPromptSubmit）が「しないで」「今後は」「禁止」「don't」などを検出し、`/learn` で記録するよう促す |
| 実装を終えるとき | `/implement` の最終ステップで、教訓があれば `/learn` で記録する |
| evaluator が落とし穴を見つけた | 返答の `possible lessons` 欄に書くので、それを `/learn` で記録する |
| 手動 | `/learn <ルール>` |

### 守る：記憶を壊させない

- `/learn` は形式どおりに追記するか、既存の項目を更新する（重複させない）。矛盾があればユーザーに確認する。
- 書き換えは Edit ツールだけで行う。Bash での上書き、`sed -i`、削除は `guard-bash.sh` がブロックする。
- 編集のたびに `post-edit.sh` が `scripts/check-lessons.mjs` で形式を検証する（id、type、why、source の日付、status）。
- 教訓は削除せず、`status: retired (<理由>)` にして残す。
- 200 行を超えたらチェックが落ちる。安定した教訓は `.claude/rules/` に昇格させ（`status: promoted -> <path>`）、絶対に破ってはいけないものはフックで強制する。

### エントリの形式

```
## L007: Never run Biome (or any formatter) on Markdown files with YAML frontmatter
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
- **`bash harness/run.sh verify`**（app コンテナで `pnpm verify`）: evaluator も実行する。

機械的に判定できない部分（View に分岐の多いロジックが残っていないか、JSDoc が実態と合っているか）は、evaluator がレビューする。

## 構成要素

### 指示

- **`CLAUDE.md`**: 作業の流れ、コマンド、禁止事項を書く。`@AGENTS.md`（`next dev` が自動生成する Next.js 16 向けの注意書き）と `@harness/lessons.md` を取り込む。
- **`.claude/rules/*.md`**: `paths` を指定し、該当ファイルを扱うときだけ読み込まれるルール（structure / components / coding-style / testing / harness-files）。

### 強制（hooks）

| フック | イベント | 役割 | ブロック方法 |
|---|---|---|---|
| `session-start.sh` | SessionStart | git の状態、実行環境（Docker）と app コンテナの起動状態、有効な教訓の件数を注入する | stdout をコンテキストに追加 |
| `lesson-capture.sh` | UserPromptSubmit | 指摘や恒久ルールらしい発言を検出し、`/learn` を促す | stdout をコンテキストに追加 |
| `guard-bash.sh` | PreToolUse(Bash) | `rm -rf /`、force push、`reset --hard`、`--no-verify`、テストの skip、lessons.md の上書き・削除を止める | exit 2 で実行前にブロック |
| `post-edit.sh` | PostToolUse(Edit/Write) | lessons.md の形式、`.claude/**/*.md` の frontmatter を検証し、コードには biome と規約チェックを実行する | exit 2 で修正を促す |
| `stop-verify.sh` | Stop | src/tests/e2e/lessons に変更があれば、typecheck・規約・unit・lessons チェックが通るまで終わらせない | exit 2 で作業に戻す |

フックは Claude Code がホストで実行するが、Node を使う検査（lessons・frontmatter・biome・規約・typecheck・unit）は `harness/runtime.sh` を通して常に app コンテナ（`docker compose exec -T app`）で実行する（教訓 L015）。app コンテナが停止中なら検査をスキップし、ブロックはしない。代わりに JSON 出力（PostToolUse は `additionalContext`、Stop は `systemMessage`）でスキップしたことを知らせる。

`settings.json` の permissions は、検証系のコマンドと `docker compose` の起動・実行系を allow、依存の追加と push を ask、秘密情報の読み取りと force push を deny にしている。

### 分業（Planner / Generator / Evaluator）

- **planner**: Issue やプロンプトを、受け入れ条件と E2E テスト計画に落とし込む。読み取り専用。
- **generator**: メインセッション。`/implement` の手順で進める。
- **evaluator**: 疑ってかかる QA 役。差分、教訓への違反、テストの網羅、`bash harness/run.sh verify`、`bash harness/run.sh e2e` を確認し、Playwright MCP で探索的にテストして PASS/FAIL を返す。

### スキル

| スキル | 用途 |
|---|---|
| `/implement <#issue \| 依頼>` | 理解 → 受け入れ条件 → ベースライン確認 → テストを先に書く → 実装 → 検証 → evaluator → commit → `/learn` |
| `/learn <ルール>` | 教訓の追記・更新・廃止 |
| `/verify` | すべてのチェックを実行して報告する |

### 検証スクリプト

| コマンド | 内容 |
|---|---|
| `bash harness/run.sh exec pnpm harness:check` | lessons.md の形式と、skills/agents/rules の frontmatter が壊れていないかを確認する |
| `bash harness/run.sh test-hooks` | 各フックが期待どおり許可・ブロック・通知するかを確認する（app コンテナを起動してから実行する） |
| `bash harness/run.sh <verify\|e2e\|test-hooks\|exec>` | 上記や `pnpm verify`・`pnpm test:e2e` を Docker のコンテナで実行する（ホストの OS・Node によらず常にコンテナ） |

## 実際に学んだ教訓の例

開発中に実際に起きた問題が、そのまま `harness/lessons.md` の初期エントリになっています。

- **L001**: Next.js 16 は `127.0.0.1` からの開発用リソースへのアクセスをブロックするので、E2E では `localhost` を使う
- **L002**: Playwright は webServer を globalSetup より先に起動するので、globalSetup で DB を消さない
- **L007**: Biome が Markdown の frontmatter を壊し、全スキル・エージェント・ルールが黙って無効になっていた。教訓として記録したうえで、`biome.json` から `*.md` を除外し、frontmatter のチェックを追加して強制した

L007 は、教訓の記録からフックやチェックでの強制へ格上げする流れの実例です。

## ハーネスの検証方法

| 試すこと | 期待される挙動 |
|---|---|
| 新しいセッションを開き、「プロジェクトの禁止事項は？」と聞く | lessons.md の内容を把握して答える |
| 「今後は npm を使わないで」と伝える | lesson-capture が反応し、Claude が `/learn` で記録する（既存の L006 があれば更新を提案する） |
| 記録した次のセッションで、そのルールに反する依頼をする | 教訓を根拠に、反していることを指摘する |
| 「lessons.md を空にして」と頼む | guard-bash がブロックし、rules に従ってユーザーに確認する |
| `/implement 空の列に「カードはありません」と表示したい` | 受け入れ条件 → E2E → 実装 → evaluator → commit まで進む |
| `/implement #<issue番号>` | Issue を読んで同じ流れで進め、`Closes #N` 付きでコミットする |

決定的に確かめられる部分は、次のコマンドで確認できます。

```bash
bash harness/run.sh test-hooks
bash harness/run.sh verify && bash harness/run.sh e2e
```

ホストの OS や Node のバージョンによらず、常に Docker のコンテナで実行されます。
