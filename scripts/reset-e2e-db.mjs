// E2E 用の DB を削除し、Playwright の実行ごとに空のボードから始める。
// webServer のコマンド内で実行する（Playwright は globalSetup より先に webServer を起動するので、globalSetup で消すと起動中のサーバの DB が壊れる）。
import { rmSync } from "node:fs";

for (const suffix of ["", "-wal", "-shm", "-journal"]) {
  rmSync(`data/e2e.db${suffix}`, { force: true });
}
