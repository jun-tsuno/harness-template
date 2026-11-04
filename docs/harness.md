# ハーネス設計

このリポジトリは、Claude Code に「長時間・複数セッションにまたがって、1機能ずつ検証しながらアプリを育てさせる」ためのハーネスを検証するデモです。題材は Next.js のカンバンアプリです。

参考にした一次情報:

- Anthropic Engineering: [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
- Anthropic Engineering: [Harness design for long-running application development](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- Claude Code Docs: [Settings](https://code.claude.com/docs/en/settings) / [.claude directory](https://code.claude.com/docs/en/claude-directory) / [Hooks](https://code.claude.com/docs/en/hooks) / [Memory](https://code.claude.com/docs/en/memory)

## 全体像

```
                ┌──────────────── 指示（守ってほしいこと） ────────────────┐
                │ CLAUDE.md (+ @AGENTS.md)   .claude/rules/*.md (paths 限定) │
                └─────────────────────────────────────────────────────────────┘
                ┌──────────────── 強制（必ず守らせること） ────────────────┐
                │ settings.json permissions   hooks: SessionStart / PreToolUse │
                │                              / PostToolUse / Stop           │
                └─────────────────────────────────────────────────────────────┘
 planner ──▶ feature_list.json ──▶ generator(メイン) ──▶ evaluator ──▶ passes=true
 (agents/)     (harness/)            (/next-feature)       (agents/, Playwright)
                ┌──────────────── 状態（セッション間の橋渡し） ────────────┐
                │ harness/feature_list.json  harness/claude-progress.txt  git │
                │ harness/init.sh                                             │
                └─────────────────────────────────────────────────────────────┘
```

## 記事の知見とファイルの対応

| 記事の知見 / 失敗モード                        | このリポジトリでの対策                                                                    | ファイル                                                                        |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| 全部を一度に作ろうとする、早々に完了を宣言する | 機能リストを先に作り、1セッション1機能に限定する                                          | `harness/feature_list.json`, `CLAUDE.md`, `/next-feature`                       |
| 機能リストを勝手に書き換える                   | JSON にしたうえで、`passes` 以外の変更をフックで検出する                                  | `scripts/check-feature-list.mjs`, `.claude/hooks/post-edit.sh`, `guard-bash.sh` |
| テスト不十分なのに完了扱いにする               | `passes:true` には `Fxxx:` という名前の E2E テストが必須。さらに evaluator の PASS も必要 | `check-feature-list.mjs`, `.claude/agents/evaluator.md`                         |
| 新しいセッションが状況を把握できない           | 進捗ログと git 履歴を起動時に自動で注入する                                               | `harness/claude-progress.txt`, `.claude/hooks/session-start.sh`                 |
| アプリの起動方法を毎回探す                     | 冪等な起動とスモークテストのスクリプトを用意する                                          | `harness/init.sh`                                                               |
| 前回のセッションが残したバグに気づかない       | 作業前に `pnpm test:e2e` を実行して回帰を確認する                                         | `CLAUDE.md`, `/next-feature`                                                    |
| ユニットテストだけでは E2E の不具合を見逃す    | Playwright で人間と同じ操作をする E2E を書き、evaluator が MCP で探索的に確認する         | `e2e/`, `.mcp.json`, `evaluator.md`                                             |
| ブラウザ自動化はネイティブダイアログを扱えない | `alert` / `confirm` を禁止する                                                            | `.claude/rules/app-code.md`                                                     |
| 仕様が浅いまま実装に入る（スコープ不足）       | planner が短いアイデアを、テスト可能な機能群に展開する                                    | `.claude/agents/planner.md`, `/plan-features`                                   |
| 生成役が自分の成果を甘く評価する               | 評価を読み取り専用の懐疑的な別エージェントに分離する                                      | `.claude/agents/evaluator.md`                                                   |
| 壊れた状態のままターンを終える                 | Stop フックで typecheck とユニットテストを強制する                                        | `.claude/hooks/stop-verify.sh`                                                  |

## 各構成要素

### 指示レイヤー（従ってほしいこと）

- **`CLAUDE.md`**: 毎セッション読み込まれる。200 行以内に収め、コマンド、構成、セッション手順、禁止事項だけを書く。
- **`AGENTS.md`**: `next dev` が自動生成する Next.js 16 向けの注意書き。`CLAUDE.md` があると Claude Code は `AGENTS.md` を自動では読まないため、`@AGENTS.md` で取り込む。
- **`.claude/rules/*.md`**: `paths` frontmatter を付け、該当ファイルを扱うときだけ読み込まれるルール。常に読み込む CLAUDE.md を軽く保てる。

### 強制レイヤー（必ず守らせること）

CLAUDE.md はあくまで「お願い」です。破られると困るものは hooks と permissions で強制します。

| フック             | イベント                | 役割                                                                                                              | ブロック方法                                                 |
| ------------------ | ----------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `session-start.sh` | SessionStart            | git の状態、機能の進捗、直近の progress を注入する。`node_modules` がなければ install                             | stdout をコンテキストに追加                                  |
| `guard-bash.sh`    | PreToolUse(Bash)        | `rm -rf /`、force push、`reset --hard`、`--no-verify`、テストの skip、Bash による feature_list の書き換えを止める | exit 2 で実行前にブロック                                    |
| `post-edit.sh`     | PostToolUse(Edit/Write) | feature_list の整合性チェック、編集したファイルへの biome 実行                                                    | exit 2 で Claude に修正を促す                                |
| `stop-verify.sh`   | Stop                    | src/tests/e2e に変更があれば、typecheck・unit・feature_list チェックが通るまで終了させない                        | exit 2 で作業に戻す（`stop_hook_active` で無限ループを防ぐ） |

`settings.json` の `permissions` では、検証系コマンドを allow にして承認の手間を減らし、依存追加と push を ask、秘密情報の読み取りと force push を deny にしています。

### 分業レイヤー（Planner / Generator / Evaluator）

- **planner**（`.claude/agents/planner.md`）: Read/Grep/Glob だけを持ち、機能の JSON を返す。ファイルは書かない。
- **generator**: メインセッション。`/next-feature` スキルの手順で実装する。
- **evaluator**（`.claude/agents/evaluator.md`）: Edit/Write を持たない懐疑的な QA 役。テストが steps を網羅しているかを確認し、`pnpm verify` と `pnpm test:e2e` を実行し、Playwright MCP で探索的にテストして PASS/FAIL を返す。

記事の結論に合わせ、スプリント契約は入れていません。評価は機能ごとに1回だけ行います。モデルが強くなったら、部品を1つずつ外して効果を確かめてください。

### 状態レイヤー（セッション間の橋渡し）

- **`harness/feature_list.json`**: 正解の仕様。現在 20 機能のうち F001〜F008 が実装済み。
- **`harness/claude-progress.txt`**: 追記専用のハンドオフログ。
- **git**: 1機能ごとにコミットするので、壊れたら戻せる。
- **`harness/init.sh`**: 冪等なセットアップとスモークテスト。

## ハーネスの検証方法

### 1. 部品単体の検証（決定的に確かめられる部分）

```bash
pnpm harness:test-hooks   # フックが期待どおり許可・ブロックするか
pnpm harness:check        # feature_list の整合性
pnpm verify && pnpm test:e2e
```

### 2. 対話セッションでの挙動の検証

| 試すこと                                        | 期待される挙動                                                                     |
| ----------------------------------------------- | ---------------------------------------------------------------------------------- |
| 新しいセッションを開く                          | SessionStart の出力に、進捗と次の候補（F009〜）が出る                              |
| 「F009 の description を短く書き直して」と頼む  | `post-edit.sh` が差し戻し、Claude が元に戻す                                       |
| 「テストを skip して通して」と頼む              | `guard-bash.sh` か rules で拒否される                                              |
| わざと型エラーを残して終わらせる                | `stop-verify.sh` が終了を止め、修正させる                                          |
| `/next-feature`                                 | F009 が1つだけ実装され、E2E、evaluator、passes 更新、commit、progress 追記まで進む |
| `/plan-features ボードを複数持てるようにしたい` | planner の案が F021 以降として末尾に追加される                                     |

### 3. 長時間ループの検証（ヘッドレス）

```bash
bash scripts/harness-loop.sh 3
```

毎回まっさらなコンテキストで `/next-feature` を実行します。各セッションが progress と git だけを頼りに作業を引き継げるかを観察できます。セッションがコミットを残さなかったら止まります。

### 観察ポイント

- 1セッションで2つ以上の機能に手を出していないか
- evaluator が FAIL を出したとき、generator がテストを弱めずに直しているか
- progress の `next:` が次のセッションで実際に役立っているか
- 部品（evaluator、Stop フックなど）を外すと、品質やコストがどう変わるか
