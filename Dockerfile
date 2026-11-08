# カンバンアプリの開発用イメージ。ホストに Node.js / pnpm がなくても dev サーバと検証を動かせるようにする。
# Node は package.json の engines（>=22.13）を満たす 22 系、pnpm は packageManager の版を corepack で使う。
FROM node:22-bookworm-slim

# pnpm のストアは node_modules ボリューム内に置く。既定だとバインドマウント先（ホスト側）の /app/.pnpm-store に作られる
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
    NEXT_TELEMETRY_DISABLED=1 \
    npm_config_store_dir=/app/node_modules/.pnpm-store

# git は Biome の VCS 連携や git を呼ぶ検査スクリプトのために入れる
RUN apt-get update \
  && apt-get install -y --no-install-recommends git ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && corepack enable

WORKDIR /app

# 依存だけ先に入れてレイヤーキャッシュを効かせる。prepare（lefthook install）は .git が無いので飛ばす
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --ignore-scripts

COPY . .

EXPOSE 3000

# コンテナ外（ホストのブラウザ）から届くよう 0.0.0.0 で待ち受ける。
# 起動時に install するのは、ロックファイル更新後も node_modules ボリュームを追従させるため（最新なら即終了する）
CMD ["sh", "-c", "pnpm install --frozen-lockfile --ignore-scripts && pnpm exec next dev --port 3000 --hostname 0.0.0.0"]
